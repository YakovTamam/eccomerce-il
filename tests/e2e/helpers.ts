import { expect, type Browser } from "@playwright/test";
import { Client } from "pg";

export const APP = "http://app.localhost:3000";
export const PNG = Buffer.from(
  // 64×64 (a 1×1 image reports naturalWidth 0 once srcset declares widths)
  "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAn0lEQVRoge2SQQkAQRDD6roWTlxErYh7hIFCBKSh4etpohuwAdUrsgv1LtEN2IDqFdmFepfoBmxA9YrsQr1LdAM2oHpFdqHeJboBG1C9IrtQ7xLdgA2oXpFdqHeJbsAGVK/ILtS7RDdgA6pXZBfqXaIbsAHVK7IL9S7RDdiA6hXZhXqX6AZsQPWK7EK9S3QDNqB6RXah3iW6ARtQveIfHhA8saWGAb76AAAAAElFTkSuQmCC",
  "base64",
);

export async function newOwner(browser: Browser, label: string, run: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${APP}/sign-up`);
  await page.getByLabel("שם מלא").fill(`Owner ${label}`);
  await page.getByLabel("אימייל").fill(`${label}-${run}@example.com`);
  await page.getByLabel("סיסמה").fill("correct-horse-9");
  await page.getByRole("button", { name: "הרשמה" }).click();
  await expect(
    page.getByRole("heading", { name: /שלום,? Owner/ }),
  ).toBeVisible();
  const slug = `${label}${run}`;
  await page.getByLabel("שם העסק").fill(`חנות ${label}`);
  await page.getByLabel("כתובת החנות").fill(slug);
  await page.getByRole("button", { name: "יצירת חנות" }).click();
  // a new store opens on its home page (setup checklist)
  await expect(page).toHaveURL(/\/stores\/[0-9a-f-]{36}$/);
  const storeId = page.url().match(/\/stores\/([0-9a-f-]{36})/)![1];
  await page.goto(`${APP}/stores/${storeId}/products`);
  await expect(page.getByRole("heading", { name: "מוצרים" })).toBeVisible();
  return {
    ctx,
    page,
    slug,
    storeId,
    email: `${label}-${run}@example.com`,
    base: `${APP}/stores/${storeId}`,
  };
}

/** The newest link in a mail from the dev mailbox (console e-mail provider; /api/* skips the host proxy). */
export async function mailLink(to: string, subject: RegExp): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const res = await fetch(
        `http://localhost:3000/api/dev/mail?to=${encodeURIComponent(to)}`,
      );
      const mails = (await res.json()) as { subject: string; text: string }[];
      const m = mails.find((x) => subject.test(x.subject));
      link = m?.text.match(/https?:\/\/\S+/)?.[0];
      return link;
    })
    .toBeTruthy();
  return link!;
}

/** Seed an active product straight into the DB (owner connection; bypasses RLS on purpose for fixtures). */
export async function seedProduct(
  storeId: string,
  title: string,
  slug: string,
  priceAgorot: number,
) {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    const { rows } = await c.query(
      `insert into products (store_id, title, slug, status, images) values ($1,$2,$3,'active','[]') returning id`,
      [storeId, title, slug],
    );
    await c.query(
      `insert into product_variants (store_id, product_id, title, price_agorot, stock_qty) values ($1,$2,'רגיל',$3,5)`,
      [storeId, rows[0].id, priceAgorot],
    );
    return rows[0].id as string;
  } finally {
    await c.end();
  }
}
