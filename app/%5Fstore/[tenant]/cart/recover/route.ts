import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { applyCartDiscount } from "@/lib/cart/service";
import { carts, stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { log } from "@/lib/log";
import {
  readAbandoned,
  usableCoupon,
  verifyLink,
} from "@/lib/marketing/abandoned";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { getStorefrontStore } from "@/lib/storefront/data";
import { writeCartId } from "@/lib/storefront/tenant";

/** Link from the abandoned-checkout e-mail: restores the cart on this device (and the store's reminder coupon). */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ tenant: string }> },
) {
  await connection();
  if (!(await rateLimit(`recover:${clientIp(req)}`, 30, 60)))
    return new Response("Too many requests", { status: 429 });
  const store = await getStorefrontStore(
    decodeURIComponent((await params).tenant),
  );
  if (!store) return new Response("Not found", { status: 404 });
  const cartId = verifyLink(
    "recover",
    store.id,
    new URL(req.url).searchParams.get("t"),
  );
  if (!cartId) redirect("/cart?recover=expired");

  const ctx = await withStore(store.id, async (tx) => {
    const [cart] = await tx
      .select({ status: carts.status, discountCode: carts.discountCode })
      .from(carts)
      .where(eq(carts.id, cartId));
    const [s] = await tx.select({ settings: stores.settings }).from(stores);
    const coupon = await usableCoupon(
      tx,
      readAbandoned(s?.settings).couponCode,
    );
    return { cart, coupon };
  });
  if (ctx.cart?.status !== "open") redirect("/cart?recover=done");
  await writeCartId(cartId);
  if (ctx.coupon && !ctx.cart.discountCode) {
    try {
      await applyCartDiscount(store.id, cartId, ctx.coupon.code);
    } catch (e) {
      log.warn("abandoned.coupon_not_applied", {
        storeId: store.id,
        error: String(e),
      });
    }
  }
  // UTM tags let the proxy attribute the sale to the reminder in the marketing report.
  redirect(
    "/cart?utm_source=reminder&utm_medium=email&utm_campaign=abandoned_cart",
  );
}
