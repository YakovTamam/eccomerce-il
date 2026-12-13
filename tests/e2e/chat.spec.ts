import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newOwner } from "./helpers";

const run = Math.random().toString(36).slice(2, 8);
const BASE = "http://localhost:3000";

async function axe(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => v.id);
}

test("chat: connect Telegram, customer message lands in the shared inbox, staff takes over", async ({
  browser,
}) => {
  const o = await newOwner(browser, "ch", run);
  const { page } = o;

  // ── connect a Telegram bot (dev transport: Telegram itself is not contacted)
  await page.goto(`${o.base}/channels`);
  await expect(
    page.getByRole("heading", { name: "ערוצי צ׳אט וסוכן ההזמנות" }),
  ).toBeVisible();
  await page.getByLabel("טוקן הבוט מ-@BotFather").fill("not-a-token");
  await page.getByRole("button", { name: "חיבור הבוט" }).click();
  await expect(page.getByText("הטוקן לא תקין")).toBeVisible();
  const botNum = String(Date.now()).slice(-9);
  await page
    .getByLabel("טוקן הבוט מ-@BotFather")
    .fill(`${botNum}:${"x".repeat(35)}`);
  await page.getByRole("button", { name: "חיבור הבוט" }).click();
  await expect(
    page.getByRole("link", { name: `@dev_${botNum}_bot` }),
  ).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // agent settings are saved
  await page.getByLabel("הטון של העסק").fill("חם ומשפחתי");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("נשמר")).toBeVisible();

  // ── a customer writes on Telegram (simulator → real webhook, real secret check)
  await page.goto(`${o.base}/inbox`);
  await expect(page.getByText("אין עדיין שיחות")).toBeVisible();
  await page.getByLabel("מזהה לקוח (טלפון / chat id)").fill("4242001");
  await page.getByLabel("שם", { exact: true }).fill("יוסי");
  await page.getByLabel("הודעת הלקוח").fill("שלום, אפשר להזמין?");
  await page.getByRole("button", { name: "שליחה כלקוח" }).click();
  await expect(page.getByText("נשלח. התשובה תופיע")).toBeVisible();

  // no ANTHROPIC_API_KEY in this environment → the agent hands off to a person instead of guessing
  const row = page.getByRole("link", { name: /יוסי/ });
  await expect(row).toBeVisible();
  await expect(row).toContainText("טלגרם");
  await expect(row).toContainText("ממתין לצוות");
  await expect(
    page.getByRole("link", { name: /^שיחות \d+ ממתינים$/ }),
  ).toBeVisible();
  expect(await axe(page)).toEqual([]);

  await row.click();
  await expect(page.getByRole("heading", { name: "יוסי" })).toBeVisible();
  const thread = page.getByRole("list", { name: "הודעות" });
  await expect(thread).toContainText("שלום, אפשר להזמין?");
  await expect(thread).toContainText("מישהו מהצוות יחזור");
  await expect(page.getByText("ממתין לצוות.")).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // staff replies from the inbox
  await page
    .getByLabel("תשובה מהצוות")
    .fill("היי יוסי, כאן דני. מה תרצה להזמין?");
  await page.getByRole("button", { name: "שליחה" }).click();
  await expect(thread).toContainText("היי יוסי, כאן דני");
  await expect(thread.getByText(/^צוות ·/)).toBeVisible();

  // hand the conversation back to the agent
  await page.getByRole("button", { name: "החזרה לסוכן" }).click();
  await expect(page.getByText("הסוכן עונה בשיחה הזו.")).toBeVisible();

  await o.ctx.close();
});

test("chat webhooks reject unsigned or wrongly-signed requests", async () => {
  // WhatsApp: signature required on every POST
  const unsigned = await fetch(`${BASE}/api/webhooks/whatsapp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ object: "whatsapp_business_account", entry: [] }),
  });
  expect(unsigned.status).toBe(401);
  const forged = await fetch(`${BASE}/api/webhooks/whatsapp`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-hub-signature-256": "sha256=" + "0".repeat(64),
    },
    body: "{}",
  });
  expect(forged.status).toBe(401);

  // WhatsApp verification handshake
  const token = process.env.WHATSAPP_VERIFY_TOKEN ?? "e2e-verify";
  const ok = await fetch(
    `${BASE}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=42`,
  );
  expect(ok.status).toBe(200);
  expect(await ok.text()).toBe("42");
  const bad = await fetch(
    `${BASE}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=42`,
  );
  expect(bad.status).toBe(403);

  // Telegram: unknown bot → 404; no/wrong secret → never processed
  const unknown = await fetch(
    `${BASE}/api/webhooks/telegram/00000000-0000-4000-8000-000000000000`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    },
  );
  expect(unknown.status).toBe(404);
  const notUuid = await fetch(`${BASE}/api/webhooks/telegram/abc`, {
    method: "POST",
    body: "{}",
  });
  expect(notUuid.status).toBe(404);
});
