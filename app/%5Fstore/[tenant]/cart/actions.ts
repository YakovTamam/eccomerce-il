"use server";

import { log } from "@/lib/log";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  addToCart,
  applyCartDiscount,
  CartError,
  clearCartDiscount,
  setCartQty,
  setCartShipping,
} from "@/lib/cart/service";
import { cookies } from "next/headers";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";
import { PaymentsNotConfigured } from "@/lib/payments/store";
import { OFFLINE_METHODS } from "@/lib/payments/offline";
import {
  ATTRIBUTION_COOKIE,
  CONSENT_COOKIE,
  orderAttribution,
} from "@/lib/marketing/attribution";
import {
  checkoutInputSchema,
  CheckoutError,
  createOrderFromCart,
  startPayment,
} from "@/lib/orders/checkout";
import {
  currentBaseUrl,
  currentStore,
  readCartId,
  writeCartId,
} from "@/lib/storefront/tenant";

export type CartState = { error?: string };

const uuid = z.string().uuid();

export async function addToCartAction(
  _p: CartState,
  fd: FormData,
): Promise<CartState> {
  const store = await currentStore();
  if (!(await limitAction("cart:add", 60, 60))) return { error: TOO_MANY };
  const variantId = uuid.safeParse(fd.get("variantId"));
  const qty = z.coerce.number().int().safeParse(fd.get("qty"));
  if (!variantId.success || !qty.success)
    return { error: "נא לבחור אפשרות וכמות" };
  try {
    const id = await addToCart(
      store.id,
      await readCartId(),
      variantId.data,
      qty.data,
    );
    await writeCartId(id);
  } catch (e) {
    if (e instanceof CartError) return { error: e.message };
    throw e;
  }
  redirect("/cart");
}

async function withCart(
  fn: (storeId: string, cartId: string) => Promise<void>,
) {
  const store = await currentStore();
  const cartId = await readCartId();
  if (cartId) await fn(store.id, cartId);
}

export async function updateQtyAction(fd: FormData) {
  const variantId = uuid.safeParse(fd.get("variantId"));
  const qty = z.coerce.number().int().safeParse(fd.get("qty"));
  if (!variantId.success || !qty.success) return;
  await withCart(async (s, c) => {
    try {
      await setCartQty(s, c, variantId.data, qty.data);
    } catch (e) {
      if (!(e instanceof CartError)) throw e;
    }
  });
  redirect("/cart");
}

export async function applyCouponAction(
  _p: CartState,
  fd: FormData,
): Promise<CartState> {
  const code = z.string().trim().min(1).max(40).safeParse(fd.get("code"));
  if (!code.success) return { error: "נא להזין קוד קופון" };
  const store = await currentStore();
  if (!(await limitAction("cart:coupon", 10, 60))) return { error: TOO_MANY };
  const cartId = await readCartId();
  if (!cartId) return { error: "העגלה ריקה" };
  try {
    await applyCartDiscount(store.id, cartId, code.data);
  } catch (e) {
    if (e instanceof CartError) return { error: e.message };
    throw e;
  }
  redirect("/cart");
}

export async function removeCouponAction() {
  await withCart((s, c) => clearCartDiscount(s, c));
  redirect("/cart");
}

export async function setShippingAction(fd: FormData) {
  const m = z.enum(["pickup", "delivery"]).safeParse(fd.get("shippingMethod"));
  if (m.success) await withCart((s, c) => setCartShipping(s, c, m.data));
  redirect("/cart");
}

export async function checkoutAction(
  _p: CartState,
  fd: FormData,
): Promise<CartState> {
  const store = await currentStore();
  if (!(await limitAction("checkout", 10, 60))) return { error: TOO_MANY };
  const cartId = await readCartId();
  if (!cartId) return { error: "העגלה ריקה" };

  const parsed = checkoutInputSchema.safeParse({
    name: fd.get("name"),
    phone: fd.get("phone"),
    email: fd.get("email") ?? "",
    marketingOptIn: fd.get("marketingOptIn") === "on",
    shippingMethod: fd.get("shippingMethod"),
    address:
      fd.get("shippingMethod") === "delivery"
        ? {
            street: fd.get("street") ?? "",
            city: fd.get("city") ?? "",
            zip: fd.get("zip") || undefined,
            notes: fd.get("addressNotes") || undefined,
          }
        : null,
    notes: fd.get("notes") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const method = z
    .enum(["card", ...OFFLINE_METHODS])
    .safeParse(fd.get("paymentMethod") ?? "card");
  if (!method.success) return { error: "נא לבחור אמצעי תשלום" };

  let payUrl: string;
  try {
    const jar = await cookies();
    const attribution = orderAttribution({
      cookie: jar.get(ATTRIBUTION_COOKIE)?.value,
      consent: jar.get(CONSENT_COOKIE)?.value,
      fbp: jar.get("_fbp")?.value,
      fbc: jar.get("_fbc")?.value,
    });
    const order = await createOrderFromCart(
      store.id,
      cartId,
      parsed.data,
      undefined,
      { attribution, paymentMethod: method.data },
    );
    payUrl =
      order.paymentMethod === "card"
        ? await startPayment(store.id, order, await currentBaseUrl(store))
        : `/checkout/success?order=${order.orderId}`; // paid outside the system (ADR 0038)
  } catch (e) {
    if (e instanceof CheckoutError)
      return { error: [e.message, ...e.issues].join(" · ") };
    if (e instanceof PaymentsNotConfigured) return { error: e.message };
    log.error("checkout.failed", e, { storeId: store.id });
    return { error: "לא הצלחנו להתחיל את התשלום. נסו שוב בעוד רגע." };
  }
  redirect(payUrl); // provider-hosted payment page (card details never touch our servers) or the order page
}
