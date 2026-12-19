import { formatAgorot } from "@/lib/catalog/money";
import { STATUS_LABELS, type OrderStatus } from "@/lib/orders/status";
import type { EmailMessage } from "./provider";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type OrderMail = {
  storeName: string;
  number: number;
  totalAgorot: number;
  items: { title: string; qty: number; unitPriceAgorot: number }[];
  customerName: string;
};

export function orderConfirmationEmail(
  to: string,
  o: OrderMail,
  invoiceUrl?: string,
): EmailMessage {
  const lines = o.items.map(
    (i) => `${i.title} × ${i.qty} — ${formatAgorot(i.unitPriceAgorot * i.qty)}`,
  );
  const text = [
    `שלום ${o.customerName},`,
    `תודה! התשלום על הזמנה #${o.number} ב-${o.storeName} התקבל.`,
    "",
    ...lines,
    "",
    `סה״כ: ${formatAgorot(o.totalAgorot)} (כולל מע״מ)`,
    invoiceUrl ? `חשבונית: ${invoiceUrl}` : "",
  ].join("\n");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif"><p>שלום ${esc(o.customerName)},</p><p>תודה! התשלום על הזמנה #${o.number} ב-${esc(o.storeName)} התקבל.</p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><p><strong>סה״כ: ${formatAgorot(o.totalAgorot)}</strong> (כולל מע״מ)</p>${invoiceUrl ? `<p><a href="${esc(invoiceUrl)}">חשבונית</a></p>` : ""}</div>`;
  return {
    to,
    subject: `אישור הזמנה #${o.number} — ${o.storeName}`,
    text,
    html,
  };
}

/** Offline order (ADR 0038): received, not paid yet. Carries the store's own payment instructions. */
export function orderPlacedEmail(
  to: string,
  o: OrderMail,
  pay: { methodLabel: string; instructions: string },
): EmailMessage {
  const lines = o.items.map(
    (i) => `${i.title} × ${i.qty} — ${formatAgorot(i.unitPriceAgorot * i.qty)}`,
  );
  const text = [
    `שלום ${o.customerName},`,
    `הזמנה #${o.number} ב-${o.storeName} התקבלה.`,
    `תשלום: ${pay.methodLabel} · סכום לתשלום: ${formatAgorot(o.totalAgorot)}`,
    pay.instructions ? `\n${pay.instructions}` : "",
    "",
    ...lines,
  ].join("\n");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif"><p>שלום ${esc(o.customerName)},</p><p>הזמנה #${o.number} ב-${esc(o.storeName)} התקבלה.</p><p><strong>תשלום: ${esc(pay.methodLabel)} · סכום לתשלום: ${formatAgorot(o.totalAgorot)}</strong></p>${pay.instructions ? `<p style="white-space:pre-line">${esc(pay.instructions)}</p>` : ""}<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>`;
  return {
    to,
    subject: `הזמנה #${o.number} התקבלה — ${o.storeName}`,
    text,
    html,
  };
}

export function orderStatusEmail(
  to: string,
  o: OrderMail,
  status: OrderStatus,
): EmailMessage {
  const label = STATUS_LABELS[status];
  return {
    to,
    subject: `עדכון להזמנה #${o.number}: ${label}`,
    text: `שלום ${o.customerName}, ההזמנה #${o.number} ב-${o.storeName} עודכנה: ${label}.`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>שלום ${esc(o.customerName)},</p><p>ההזמנה #${o.number} ב-${esc(o.storeName)} עודכנה: <strong>${esc(label)}</strong>.</p></div>`,
  };
}

const CHANNEL_LABEL: Record<string, string> = {
  web: "האתר",
  whatsapp: "וואטסאפ",
  telegram: "טלגרם",
  mcp: "Claude",
};

/** To the business: a paid order is waiting. No customer contact details in the mail (they are in the dashboard). */
export function merchantNewOrderEmail(
  to: string,
  o: OrderMail & {
    channel: string;
    fulfillment: "pickup" | "delivery";
    link: string;
    /** Offline order not paid yet (ADR 0038): the method's label, e.g. "העברה בנקאית". */
    unpaidMethod?: string;
  },
): EmailMessage {
  const lines = o.items.map((i) => `${i.title} × ${i.qty}`);
  const how = o.fulfillment === "pickup" ? "איסוף עצמי" : "משלוח";
  const state = o.unpaidMethod
    ? `התקבלה (תשלום ב${o.unpaidMethod}, טרם שולמה)`
    : "שולמה";
  const text = [
    `הזמנה חדשה #${o.number} ${state} ב-${o.storeName}.`,
    `לקוח/ה: ${o.customerName} · ${how} · דרך ${CHANNEL_LABEL[o.channel] ?? o.channel}`,
    "",
    ...lines,
    "",
    `סה״כ: ${formatAgorot(o.totalAgorot)}`,
    `לפרטי ההזמנה: ${o.link}`,
  ].join("\n");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif"><p><strong>הזמנה חדשה #${o.number}</strong> ${esc(state)} ב-${esc(o.storeName)}.</p><p>לקוח/ה: ${esc(o.customerName)} · ${how} · דרך ${esc(CHANNEL_LABEL[o.channel] ?? o.channel)}</p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><p><strong>סה״כ: ${formatAgorot(o.totalAgorot)}</strong></p><p><a href="${esc(o.link)}">לפרטי ההזמנה ולטיפול בה</a></p></div>`;
  return {
    to,
    subject: `הזמנה חדשה #${o.number} · ${formatAgorot(o.totalAgorot)} · ${o.storeName}`,
    text,
    html,
  };
}

function actionEmail(
  to: string,
  subject: string,
  name: string,
  body: string,
  cta: string,
  url: string,
  footer: string,
): EmailMessage {
  return {
    to,
    subject,
    text: [
      name ? `שלום ${name},` : "שלום,",
      body,
      "",
      `${cta}: ${url}`,
      "",
      footer,
    ].join("\n"),
    html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>${name ? `שלום ${esc(name)},` : "שלום,"}</p><p>${esc(body)}</p><p><a href="${esc(url)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${esc(cta)}</a></p><p style="color:#555;font-size:13px">${esc(footer)}</p></div>`,
  };
}

export function passwordResetEmail(
  to: string,
  name: string,
  url: string,
): EmailMessage {
  return actionEmail(
    to,
    "איפוס סיסמה · איקומרס.ישראל",
    name,
    "קיבלנו בקשה לאיפוס הסיסמה לחשבון שלך.",
    "בחירת סיסמה חדשה",
    url,
    "הקישור תקף לשעה אחת. אם לא ביקשת לאפס סיסמה, אפשר להתעלם מההודעה. הסיסמה לא תשתנה.",
  );
}

export function verifyEmailEmail(
  to: string,
  name: string,
  url: string,
): EmailMessage {
  return actionEmail(
    to,
    "אימות כתובת האימייל · איקומרס.ישראל",
    name,
    "כדי לאשר שהכתובת הזו שלך, לחצו על הכפתור.",
    "אימות האימייל",
    url,
    "הקישור תקף ל-24 שעות. אם לא נרשמת לאיקומרס.ישראל, אפשר להתעלם מההודעה.",
  );
}

/** Abandoned-checkout reminder (marketing: only to opted-in customers, always with an unsubscribe link). */
export function abandonedCartEmail(
  to: string,
  m: {
    storeName: string;
    customerName: string;
    items: { title: string; qty: number; unitPriceAgorot: number }[];
    totalAgorot: number;
    recoverUrl: string;
    unsubscribeUrl: string;
    coupon: { code: string; label: string } | null;
  },
): EmailMessage {
  const lines = m.items.map(
    (i) => `${i.title} × ${i.qty} — ${formatAgorot(i.unitPriceAgorot * i.qty)}`,
  );
  const couponLine = m.coupon
    ? `ועוד משהו קטן: קוד ${m.coupon.code} (${m.coupon.label}) כבר מחכה בעגלה.`
    : "";
  const footer = `קיבלת את ההודעה כי אישרת לקבל עדכונים מ-${m.storeName}. להסרה מרשימת התפוצה: ${m.unsubscribeUrl}`;
  return {
    to,
    subject: `שכחת משהו בעגלה ב-${m.storeName}`,
    text: [
      `שלום ${m.customerName},`,
      "ראינו שהתחלת הזמנה ולא סיימת. שמרנו לך את העגלה:",
      "",
      ...lines,
      "",
      `סה״כ: ${formatAgorot(m.totalAgorot)} (המחיר הסופי יחושב שוב בעגלה)`,
      couponLine,
      `להשלמת ההזמנה: ${m.recoverUrl}`,
      "",
      footer,
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n"),
    html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>שלום ${esc(m.customerName)},</p><p>ראינו שהתחלת הזמנה ב-${esc(m.storeName)} ולא סיימת. שמרנו לך את העגלה:</p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><p><strong>סה״כ: ${formatAgorot(m.totalAgorot)}</strong> <span style="color:#555">(המחיר הסופי יחושב שוב בעגלה)</span></p>${couponLine ? `<p>${esc(couponLine)}</p>` : ""}<p><a href="${esc(m.recoverUrl)}" style="display:inline-block;background:#111;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">להשלמת ההזמנה</a></p><p style="color:#555;font-size:13px">קיבלת את ההודעה כי אישרת לקבל עדכונים מ-${esc(m.storeName)}. <a href="${esc(m.unsubscribeUrl)}">להסרה מרשימת התפוצה</a></p></div>`,
  };
}

export const ROLE_LABELS = {
  owner: "בעלים",
  admin: "מנהל/ת",
  staff: "עובד/ת",
} as const;

export function teamInviteEmail(
  to: string,
  m: {
    storeName: string;
    inviter: string;
    role: "admin" | "staff";
    url: string;
  },
): EmailMessage {
  return {
    ...actionEmail(
      to,
      `הוזמנת לצוות של ${m.storeName}`,
      "",
      `${m.inviter} הזמין/ה אותך לנהל את ${m.storeName} באיקומרס.ישראל, בתפקיד ${ROLE_LABELS[m.role]}.`,
      "הצטרפות לצוות",
      m.url,
      "ההזמנה תקפה ל-7 ימים. אם לא ציפית לה, אפשר להתעלם מההודעה.",
    ),
  };
}
