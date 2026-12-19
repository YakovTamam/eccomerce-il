import type Anthropic from "@anthropic-ai/sdk";
import { and, asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import {
  addToCart,
  applyCartDiscount,
  CartError,
  getCartView,
  setCartQty,
  setCartShipping,
  type CartView,
} from "@/lib/cart/service";
import { formatAgorot } from "@/lib/catalog/money";
import type { Db } from "@/lib/db/client";
import {
  customers,
  orders,
  products,
  productVariants,
  stores,
} from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { enqueue } from "@/lib/outbox/enqueue";
import {
  checkoutInputSchema,
  CheckoutError,
  createOrderFromCart,
  startPayment,
} from "@/lib/orders/checkout";
import { STATUS_LABELS } from "@/lib/orders/status";
import {
  cardPaymentsAvailable,
  PaymentsNotConfigured,
} from "@/lib/payments/store";
import {
  OFFLINE_METHODS,
  PAYMENT_METHOD_LABELS,
  readOfflinePayment,
  type PaymentMethod,
} from "@/lib/payments/offline";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { verifiedPrimaryDomain } from "@/lib/tenancy/stores";
import {
  getConversation,
  readState,
  updateConversation,
  type ConversationState,
} from "./service";

/**
 * The ONLY things the ordering agent can do (spec §8). Every input is validated with Zod, every
 * price/stock/total comes from the server, and the store is fixed by the conversation (never an input).
 */
type Ctx = {
  storeId: string;
  conversationId: string;
  db?: Db;
  /** Set by tools when the reply should offer Telegram's "share phone" button. */
  flags: { requestPhone: boolean; handedOff: boolean };
};

const str = (d: string, max = 200) =>
  ({ type: "string", description: d, maxLength: max }) as const;
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object" as const,
  properties,
  required,
  additionalProperties: false,
});

export const AGENT_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "search_products",
    description:
      "Search the store's active products by words in the name or description (Hebrew; try the singular form too). Returns products with their variants, prices and stock. The ONLY source of products and prices.",
    input_schema: obj({ query: str("Search words, e.g. 'חלה'", 100) }, [
      "query",
    ]),
    strict: true,
  },
  {
    name: "get_product",
    description:
      "Full details of one product (description, variants, prices, stock).",
    input_schema: obj(
      { product_id: str("Product id from search_products", 40) },
      ["product_id"],
    ),
    strict: true,
  },
  {
    name: "add_to_cart",
    description:
      "Add a quantity of a variant to the customer's cart. Returns the updated cart.",
    input_schema: obj(
      {
        variant_id: str("Variant id from search_products / get_product", 40),
        qty: { type: "integer", minimum: 1, maximum: 9999 },
      },
      ["variant_id", "qty"],
    ),
    strict: true,
  },
  {
    name: "update_cart_item",
    description:
      "Set the quantity of a cart line (0 removes it). Returns the updated cart.",
    input_schema: obj(
      {
        variant_id: str("Variant id in the cart", 40),
        qty: { type: "integer", minimum: 0, maximum: 9999 },
      },
      ["variant_id", "qty"],
    ),
    strict: true,
  },
  {
    name: "remove_from_cart",
    description: "Remove a line from the cart. Returns the updated cart.",
    input_schema: obj({ variant_id: str("Variant id in the cart", 40) }, [
      "variant_id",
    ]),
    strict: true,
  },
  {
    name: "view_cart",
    description:
      "The cart with server-calculated prices, discount, shipping and total (VAT included).",
    input_schema: obj({}),
    strict: true,
  },
  {
    name: "apply_discount",
    description:
      "Apply a coupon code the customer gave. Returns the updated cart or why it failed.",
    input_schema: obj({ code: str("Coupon code", 32) }, ["code"]),
    strict: true,
  },
  {
    name: "set_fulfillment",
    description:
      "Choose pickup or delivery. For delivery, street and city are required (ask the customer). Returns the updated cart.",
    input_schema: obj(
      {
        method: { type: "string", enum: ["pickup", "delivery"] },
        street: str("Street and number (delivery)", 150),
        city: str("City (delivery)", 80),
        notes: str("Delivery notes (optional)", 200),
      },
      ["method"],
    ),
    strict: true,
  },
  {
    name: "create_checkout_link",
    description:
      "When the customer confirmed the cart and fulfillment: creates the order. Card: returns a secure payment link to send. Cash / bank transfer / Bit (only if the store offers them): the order is placed and the store's own payment instructions come back. Needs the customer's name (ask if unknown); email is optional.",
    input_schema: obj(
      {
        name: str("Customer's full name, if they gave it", 100),
        email: str("Customer's email, only if they gave it", 200),
        payment_method: {
          type: "string",
          enum: ["card", "cash", "bank_transfer", "bit"],
          description:
            "Only when the customer chose one of the methods this tool said the store offers; omit otherwise",
        },
      },
      [],
    ),
    strict: true,
  },
  {
    name: "get_order_status",
    description: "Status of one of THIS customer's orders by its number.",
    input_schema: obj({ order_number: { type: "integer", minimum: 1 } }, [
      "order_number",
    ]),
    strict: true,
  },
  {
    name: "handoff_to_human",
    description:
      "Pass the conversation to a person from the business (complaints, refunds, special requests, anything you cannot do with these tools, or when the customer asks for a human). After this you stop answering.",
    input_schema: obj({ reason: str("Short reason in Hebrew", 200) }, [
      "reason",
    ]),
    strict: true,
  },
];

const uuid = z.string().uuid();
const inputs = {
  search_products: z.object({ query: z.string().trim().min(1).max(100) }),
  get_product: z.object({ product_id: uuid }),
  add_to_cart: z.object({
    variant_id: uuid,
    qty: z.number().int().min(1).max(9999),
  }),
  update_cart_item: z.object({
    variant_id: uuid,
    qty: z.number().int().min(0).max(9999),
  }),
  remove_from_cart: z.object({ variant_id: uuid }),
  view_cart: z.object({}),
  apply_discount: z.object({ code: z.string().trim().min(1).max(32) }),
  set_fulfillment: z.object({
    method: z.enum(["pickup", "delivery"]),
    street: z.string().trim().max(150).optional(),
    city: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(200).optional(),
  }),
  create_checkout_link: z.object({
    name: z.string().trim().max(100).optional(),
    email: z.string().trim().max(200).optional(),
    payment_method: z.enum(["card", ...OFFLINE_METHODS]).optional(),
  }),
  get_order_status: z.object({ order_number: z.number().int().min(1) }),
  handoff_to_human: z.object({ reason: z.string().trim().min(1).max(200) }),
} as const;
export type ToolName = keyof typeof inputs;

/** Hebrew-friendly search terms: the word, and simple singular forms (חלות→חלה, עוגיות→עוגיה, בגדים→בגד). */
export function searchTerms(query: string) {
  const words = query
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 6);
  const out = new Set<string>();
  for (const w of words) {
    out.add(w);
    if (w.length > 3 && w.endsWith("ות")) out.add(`${w.slice(0, -2)}ה`);
    if (w.length > 3 && w.endsWith("יות")) out.add(`${w.slice(0, -3)}יה`);
    if (w.length > 3 && w.endsWith("ים")) out.add(w.slice(0, -2));
  }
  return [...out];
}

const money = (a: number) => ({ agorot: a, display: formatAgorot(a) });

export function cartSummary(v: CartView | null) {
  if (!v || v.lines.length === 0)
    return { empty: true, lines: [], total: money(0) };
  return {
    empty: false,
    lines: v.lines.map((l) => ({
      variant_id: l.variantId,
      product: l.productTitle,
      variant: l.variantTitle,
      qty: l.qty,
      unit_price: money(l.unitPriceAgorot),
      line_total: money(l.lineTotalAgorot),
    })),
    discount: v.discount
      ? { code: v.discount.code, amount: money(v.totals.discountAgorot) }
      : null,
    discount_message: v.discountMessage,
    fulfillment: v.shippingMethod,
    shipping: money(v.totals.shippingAgorot),
    subtotal: money(v.totals.subtotalAgorot),
    total: money(v.totals.totalAgorot),
    vat_included: true,
    problems: v.issues,
    pickup_address: v.shippingSettings.pickupEnabled
      ? v.shippingSettings.pickupAddress || null
      : null,
    options: {
      pickup: v.shippingSettings.pickupEnabled,
      delivery: v.shippingSettings.deliveryEnabled,
    },
  };
}

export class ToolInputError extends Error {}

/** Runs one tool call. Returns JSON-serialisable data; throws ToolInputError for bad input. */
export async function runTool(
  ctx: Ctx,
  name: string,
  rawInput: unknown,
): Promise<unknown> {
  if (!(name in inputs)) throw new ToolInputError(`unknown tool ${name}`);
  const parsed = inputs[name as ToolName].safeParse(rawInput);
  if (!parsed.success)
    throw new ToolInputError(
      parsed.error.issues[0]?.message ?? "invalid input",
    );
  const a = parsed.data as Record<string, unknown>;
  const { storeId, db } = ctx;
  const conv = await getConversation(storeId, ctx.conversationId, db);
  if (!conv) throw new Error("conversation gone");
  const state = readState(conv.state);
  const saveState = (s: ConversationState) =>
    updateConversation(storeId, conv.id, { state: { ...state, ...s } }, db);
  const cart = async () =>
    cartSummary(
      conv.cartId ? await getCartView(storeId, conv.cartId, db) : null,
    );
  const cartError = (e: unknown) => {
    if (e instanceof CartError) return { error: e.message, cart: null };
    throw e;
  };

  switch (name as ToolName) {
    case "search_products": {
      const terms = searchTerms(String(a.query));
      if (!terms.length) return { products: [] };
      return withStore(
        storeId,
        async (tx) => {
          const conds = terms.flatMap((t) => {
            const p = `%${t.replace(/[%_\\]/g, "\\$&")}%`;
            return [ilike(products.title, p), ilike(products.descriptionMd, p)];
          });
          const ps = await tx
            .select({ id: products.id, title: products.title })
            .from(products)
            .where(and(eq(products.status, "active"), or(...conds)))
            .orderBy(asc(products.title))
            .limit(8);
          if (!ps.length)
            return {
              products: [],
              note: "No matching product. Do not offer or invent one.",
            };
          const vs = await tx
            .select({
              id: productVariants.id,
              productId: productVariants.productId,
              title: productVariants.title,
              priceAgorot: productVariants.priceAgorot,
              inStock: sql<boolean>`(not ${productVariants.trackStock} or ${productVariants.stockQty} > 0)`,
              left: sql<
                number | null
              >`case when ${productVariants.trackStock} then ${productVariants.stockQty} end`,
            })
            .from(productVariants)
            .where(
              inArray(
                productVariants.productId,
                ps.map((p) => p.id),
              ),
            )
            .orderBy(asc(productVariants.position));
          return {
            products: ps.map((p) => ({
              product_id: p.id,
              title: p.title,
              variants: vs
                .filter((v) => v.productId === p.id)
                .map((v) => ({
                  variant_id: v.id,
                  title: v.title,
                  price: money(v.priceAgorot),
                  in_stock: v.inStock,
                  stock_left: v.left,
                })),
            })),
          };
        },
        db,
      );
    }
    case "get_product":
      return withStore(
        storeId,
        async (tx) => {
          const [p] = await tx
            .select()
            .from(products)
            .where(
              and(
                eq(products.id, String(a.product_id)),
                eq(products.status, "active"),
              ),
            );
          if (!p) return { error: "המוצר לא קיים או לא זמין" };
          const vs = await tx
            .select()
            .from(productVariants)
            .where(eq(productVariants.productId, p.id))
            .orderBy(asc(productVariants.position));
          return {
            product_id: p.id,
            title: p.title,
            description: p.descriptionMd.slice(0, 1500),
            variants: vs.map((v) => ({
              variant_id: v.id,
              title: v.title,
              price: money(v.priceAgorot),
              compare_at: v.compareAtAgorot ? money(v.compareAtAgorot) : null,
              in_stock: !v.trackStock || v.stockQty > 0,
            })),
          };
        },
        db,
      );
    case "add_to_cart":
      try {
        const id = await addToCart(
          storeId,
          conv.cartId,
          String(a.variant_id),
          Number(a.qty),
          db,
          conv.channel,
        );
        if (id !== conv.cartId)
          await updateConversation(storeId, conv.id, { cartId: id }, db);
        return {
          ok: true,
          cart: cartSummary(await getCartView(storeId, id, db)),
        };
      } catch (e) {
        return cartError(e);
      }
    case "update_cart_item":
    case "remove_from_cart": {
      if (!conv.cartId) return { error: "העגלה ריקה", cart: await cart() };
      try {
        await setCartQty(
          storeId,
          conv.cartId,
          String(a.variant_id),
          name === "remove_from_cart" ? 0 : Number(a.qty),
          db,
        );
        return { ok: true, cart: await cart() };
      } catch (e) {
        return cartError(e);
      }
    }
    case "view_cart":
      return await cart();
    case "apply_discount": {
      if (!conv.cartId) return { error: "העגלה ריקה. קודם מוסיפים מוצרים." };
      try {
        await applyCartDiscount(storeId, conv.cartId, String(a.code), db);
        return { ok: true, cart: await cart() };
      } catch (e) {
        return cartError(e);
      }
    }
    case "set_fulfillment": {
      if (!conv.cartId) return { error: "העגלה ריקה. קודם מוסיפים מוצרים." };
      const method = a.method as "pickup" | "delivery";
      if (
        method === "delivery" &&
        (!a.street ||
          String(a.street).length < 2 ||
          !a.city ||
          String(a.city).length < 2)
      )
        return { error: "למשלוח צריך רחוב ומספר ועיר. שאלו את הלקוח." };
      const view = await getCartView(storeId, conv.cartId, db);
      if (view && method === "pickup" && !view.shippingSettings.pickupEnabled)
        return { error: "איסוף עצמי אינו זמין בחנות הזו" };
      if (
        view &&
        method === "delivery" &&
        !view.shippingSettings.deliveryEnabled
      )
        return { error: "משלוח אינו זמין בחנות הזו" };
      await setCartShipping(storeId, conv.cartId, method, db);
      await saveState({
        fulfillment: method,
        ...(method === "delivery"
          ? {
              address: {
                street: String(a.street),
                city: String(a.city),
                notes: a.notes ? String(a.notes) : undefined,
              },
            }
          : {}),
      });
      return { ok: true, cart: await cart() };
    }
    case "create_checkout_link": {
      if (!conv.cartId) return { error: "העגלה ריקה" };
      const view = await getCartView(storeId, conv.cartId, db);
      if (!view || !view.lines.length) return { error: "העגלה ריקה" };
      if (view.issues.length)
        return { error: "יש בעיה בעגלה", problems: view.issues };
      const fulfillment = state.fulfillment;
      if (!fulfillment)
        return { error: "צריך לבחור איסוף עצמי או משלוח (set_fulfillment)" };
      if (!conv.phoneE164) {
        ctx.flags.requestPhone = true;
        return {
          error: "need_phone",
          instruction:
            "Ask the customer to share their phone number with the button below the message (needed for the order and the receipt).",
        };
      }
      const name =
        (a.name ? String(a.name) : undefined) ?? state.name ?? conv.displayName;
      if (!name || name.trim().length < 2)
        return {
          error: "need_name",
          instruction: "Ask for the customer's full name.",
        };
      const input = checkoutInputSchema.safeParse({
        name,
        phone: conv.phoneE164,
        email: (a.email ? String(a.email) : undefined) ?? state.email ?? "",
        shippingMethod: fulfillment,
        address: fulfillment === "delivery" ? (state.address ?? null) : null,
      });
      if (!input.success) return { error: input.error.issues[0].message };
      // Which ways to pay this store offers (ADR 0038). The agent never makes one up.
      const [st] = await withStore(
        storeId,
        (tx) => tx.select({ settings: stores.settings }).from(stores),
        db,
      );
      const offline = readOfflinePayment(st?.settings);
      const offered = [
        ...((await cardPaymentsAvailable(storeId, db))
          ? (["card"] as const)
          : []),
        ...offline.methods,
      ];
      const chosen = (a as { payment_method?: PaymentMethod }).payment_method;
      if (offered.length > 1 && !chosen)
        return {
          error: "choose_payment_method",
          offered: offered.map((m) => ({
            payment_method: m,
            label: PAYMENT_METHOD_LABELS[m],
          })),
          instruction:
            "Ask the customer how they want to pay, listing only these labels, then call again with payment_method.",
        };
      const paymentMethod = chosen ?? offered[0] ?? "card";
      if (paymentMethod !== "card" && !offline.methods.includes(paymentMethod))
        return { error: "אמצעי התשלום הזה אינו זמין בחנות" };
      try {
        const order = await createOrderFromCart(
          storeId,
          conv.cartId,
          input.data,
          db,
          { channel: conv.channel, paymentMethod },
        );
        const [s] = await withStore(
          storeId,
          (tx) => tx.select({ slug: stores.slug }).from(stores),
          db,
        );
        const base = storeBaseUrl({
          slug: s.slug,
          primaryDomain: await verifiedPrimaryDomain(storeId, db),
        });
        const url =
          paymentMethod === "card"
            ? await startPayment(storeId, order, base, db)
            : null;
        await saveState({
          name: input.data.name,
          email: input.data.email ?? undefined,
          lastOrderId: order.orderId,
        });
        await withStore(
          storeId,
          (tx) =>
            audit(
              tx,
              storeId,
              { type: "ai_agent", id: conv.id },
              {
                action: "order.create_from_chat",
                entity: "order",
                entityId: order.orderId,
                after: {
                  number: order.number,
                  total_agorot: order.totalAgorot,
                  channel: conv.channel,
                  payment_method: paymentMethod,
                },
              },
            ),
          db,
        );
        if (!url)
          return {
            ok: true,
            order_number: order.number,
            total: money(order.totalAgorot),
            payment_method: PAYMENT_METHOD_LABELS[paymentMethod],
            payment_instructions: offline.instructions,
            note: "The order is placed and not paid yet. Tell the customer the order number, the total and the payment method, and copy payment_instructions exactly as written (never change account or phone numbers). The business confirms when the money arrives.",
          };
        return {
          ok: true,
          order_number: order.number,
          total: money(order.totalAgorot),
          payment_url: url,
          note: "Send the payment_url as is. Card details are entered only on that secure page, never in the chat.",
        };
      } catch (e) {
        if (e instanceof CheckoutError)
          return { error: [e.message, ...e.issues].join(" · ") };
        if (e instanceof PaymentsNotConfigured)
          return {
            error: "payments_not_connected",
            instruction:
              "Tell the customer that online payment is not available yet and offer to pass the order to a person (handoff_to_human).",
          };
        throw e;
      }
    }
    case "get_order_status": {
      if (!conv.phoneE164)
        return { error: "לא ניתן לזהות את הלקוח (אין מספר טלפון בשיחה)" };
      return withStore(
        storeId,
        async (tx) => {
          const [o] = await tx
            .select({
              number: orders.number,
              status: orders.status,
              total: orders.totalAgorot,
              createdAt: orders.createdAt,
            })
            .from(orders)
            .innerJoin(customers, eq(customers.id, orders.customerId))
            .where(
              and(
                eq(orders.number, Number(a.order_number)),
                eq(customers.phoneE164, conv.phoneE164!),
              ),
            );
          if (!o) return { error: "לא נמצאה הזמנה כזו עבור הלקוח הזה" };
          return {
            order_number: o.number,
            status: STATUS_LABELS[o.status],
            total: money(o.total),
            created: o.createdAt.toLocaleDateString("he-IL", {
              timeZone: "Asia/Jerusalem",
            }),
          };
        },
        db,
      );
    }
    case "handoff_to_human": {
      await handoff(storeId, conv.id, String(a.reason), db);
      ctx.flags.handedOff = true;
      return {
        ok: true,
        instruction:
          "Tell the customer briefly that a person from the business will continue the conversation.",
      };
    }
  }
}

/** Marks a conversation for a human and notifies the business (outbox). Audited as an AI action. */
export async function handoff(
  storeId: string,
  conversationId: string,
  reason: string,
  db?: Db,
) {
  await withStore(
    storeId,
    async (tx) => {
      await updateConversation(
        storeId,
        conversationId,
        { mode: "human", handoffReason: reason.slice(0, 200) },
        db,
      );
      await enqueue(
        tx,
        storeId,
        "chat_handoff_notify",
        { conversationId, reason },
        `handoff:${conversationId}:${Date.now()}`,
      );
      await audit(
        tx,
        storeId,
        { type: "ai_agent", id: conversationId },
        {
          action: "chat.handoff",
          entity: "conversation",
          entityId: conversationId,
          after: { reason: reason.slice(0, 200) },
        },
      );
    },
    db,
  );
}
