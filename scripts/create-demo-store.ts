/**
 * Creates ONE complete demo store (bakery) owned by an existing user — safe to run against production
 * (spec §13 phase 7: "a full demo store works in production"). It never touches other stores.
 *   pnpm demo:store owner@example.com [slug=demo]
 * The owner must have signed up first. Payments in the demo use the mock provider only if
 * ALLOW_MOCK_PAYMENTS=1 is set on the deployment.
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "../lib/db/client";
import { stores, users } from "../lib/db/schema";
import { withStore } from "../lib/db/with-store";
import { createStoreForUser, findStoreIdByKey } from "../lib/tenancy/stores";
import { createCategory, createProduct } from "../lib/catalog/service";
import { productSchema } from "../lib/catalog/schemas";
import { createPage, publishVersion, savePage } from "../lib/pages/service";
import { pageInputSchema } from "../lib/blocks/schemas";
import { saveImage, sniffImage } from "../lib/storage/images";
import { legalSettingsSchema } from "../lib/legal/templates";

const [email, slugArg] = process.argv.slice(2);
if (!email?.includes("@")) {
  console.error("usage: pnpm demo:store <owner-email> [slug]");
  process.exit(1);
}
const slug = slugArg ?? "demo";
const db = getDb();

const [owner] = await db
  .select()
  .from(users)
  .where(eq(users.email, email.toLowerCase()));
if (!owner) {
  console.error(`No user ${email}. Sign up first, then run this again.`);
  process.exit(1);
}
if (await findStoreIdByKey(slug)) {
  console.error(
    `A store with slug "${slug}" already exists. Pick another slug.`,
  );
  process.exit(1);
}

const store = await createStoreForUser(owner.id, {
  name: "מאפיית הכפר (דמו)",
  slug,
});
const storeId = store.id;

async function image(file: string, alt: string) {
  const bytes = new Uint8Array(
    await readFile(path.join(process.cwd(), "public", "landing", file)),
  );
  const kind = sniffImage(bytes);
  if (!kind) throw new Error(`not an image: ${file}`);
  return { url: await saveImage(storeId, bytes, kind), alt };
}
const bakeryImg = await image(
  "store-bakery.webp",
  "קרואסונים ולחמי מחמצת טריים על קרש עץ",
);
const coffeeImg = await image(
  "store-coffee.webp",
  "כוס לאטה ליד פולי קפה קלויים",
);

const breads = await createCategory(storeId, "לחמים וחלות");
const sweets = await createCategory(storeId, "מתוקים");
const drinks = await createCategory(storeId, "קפה");

const P = (p: object) => productSchema.parse({ status: "active", ...p });
const products = [
  P({
    title: "חלה לשבת",
    descriptionMd: "חלה קלועה רכה, נאפית כל שישי בבוקר.",
    categoryId: breads.id,
    images: [bakeryImg],
    variants: [
      { title: "רגיל", priceAgorot: 2000, stockQty: 40 },
      { title: "גדולה", priceAgorot: 3200, stockQty: 20 },
    ],
  }),
  P({
    title: "לחם מחמצת",
    descriptionMd: "מחמצת טבעית, 24 שעות התפחה, קרום פריך.",
    categoryId: breads.id,
    images: [bakeryImg],
    variants: [{ title: "רגיל", priceAgorot: 2800, stockQty: 25 }],
  }),
  P({
    title: "קרואסון חמאה",
    descriptionMd: "חמאה צרפתית, 27 שכבות.",
    categoryId: sweets.id,
    images: [bakeryImg],
    variants: [
      { title: "יחידה", priceAgorot: 1200, stockQty: 60 },
      {
        title: "מארז 6",
        priceAgorot: 6500,
        compareAtAgorot: 7200,
        stockQty: 15,
      },
    ],
  }),
  P({
    title: "עוגיות שוקולד צ׳יפס",
    descriptionMd: "שקית 250 גרם.",
    categoryId: sweets.id,
    images: [bakeryImg],
    variants: [{ title: "רגיל", priceAgorot: 3500, stockQty: 30 }],
  }),
  P({
    title: "קפה טחון, קלייה בינונית",
    descriptionMd: "250 גרם, נקלה השבוע.",
    categoryId: drinks.id,
    images: [coffeeImg],
    variants: [{ title: "250 גרם", priceAgorot: 4500, stockQty: 50 }],
  }),
];
const created = [];
for (const p of products) created.push(await createProduct(storeId, p));

const home = await createPage(storeId, { slug: "home", title: "דף הבית" });
const v = await savePage(
  storeId,
  home.id,
  pageInputSchema.parse({
    title: "דף הבית",
    blocks: [
      {
        id: "hero",
        type: "hero",
        heading: "לחם טרי, כל בוקר",
        subheading:
          "מאפייה שכונתית עם משלוחים ואיסוף עצמי. זו חנות דמו של איקומרס.ישראל.",
        image: bakeryImg,
        cta: { label: "להזמנה", href: `/category/${breads.slug}` },
      },
      {
        id: "grid",
        type: "product_grid",
        heading: "הכי מוזמנים",
        source: { by: "all" },
        limit: 8,
      },
      {
        id: "banner",
        type: "banner",
        text: "חלה לשבת: מזמינים עד חמישי ב-20:00",
        cta: null,
      },
      {
        id: "reviews",
        type: "testimonials",
        items: [
          { quote: "החלה הכי טובה בעיר.", author: "דנה, רמת גן" },
          { quote: "הזמנתי בוואטסאפ תוך דקה.", author: "יוסי, גבעתיים" },
        ],
      },
      {
        id: "faq",
        type: "faq",
        items: [
          {
            question: "עד מתי מזמינים לשישי?",
            answer: "עד יום חמישי ב-20:00.",
          },
          { question: "יש משלוחים?", answer: "כן, ומעל 250 ₪ המשלוח בחינם." },
        ],
      },
    ],
  }),
  "user",
);
await publishVersion(storeId, home.id, v.id);

await withStore(storeId, async (tx) => {
  const [s] = await tx
    .select({ settings: stores.settings })
    .from(stores)
    .where(eq(stores.id, storeId));
  await tx
    .update(stores)
    .set({
      settings: {
        ...((s?.settings as Record<string, unknown>) ?? {}),
        shipping: {
          pickupEnabled: true,
          pickupAddress: "רחוב הדמו 1, תל אביב",
          deliveryEnabled: true,
          flatRateAgorot: 3000,
          freeOverAgorot: 25000,
        },
        ai: {
          tone: "חם ומשפחתי",
          hours: "א׳–ה׳ 7:00–19:00, ו׳ 7:00–14:00",
          policies: "",
        },
        legal: legalSettingsSchema.parse({
          businessName: "מאפיית הכפר (דמו)",
          email,
          accessibilityContactName: "צוות הדמו",
          accessibilityContactEmail: email,
        }),
      },
    })
    .where(eq(stores.id, storeId));
});

console.log(
  `Demo store created: slug "${slug}", ${created.length} products, home page published (id ${storeId}).`,
);
process.exit(0);
