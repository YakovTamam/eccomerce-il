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
  },
): EmailMessage {
  const lines = o.items.map((i) => `${i.title} × ${i.qty}`);
  const how = o.fulfillment === "pickup" ? "איסוף עצמי" : "משלוח";
  const text = [
    `הזמנה חדשה #${o.number} שולמה ב-${o.storeName}.`,
    `לקוח/ה: ${o.customerName} · ${how} · דרך ${CHANNEL_LABEL[o.channel] ?? o.channel}`,
    "",
    ...lines,
    "",
    `סה״כ: ${formatAgorot(o.totalAgorot)}`,
    `לפרטי ההזמנה: ${o.link}`,
  ].join("\n");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif"><p><strong>הזמנה חדשה #${o.number}</strong> שולמה ב-${esc(o.storeName)}.</p><p>לקוח/ה: ${esc(o.customerName)} · ${how} · דרך ${esc(CHANNEL_LABEL[o.channel] ?? o.channel)}</p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><p><strong>סה״כ: ${formatAgorot(o.totalAgorot)}</strong></p><p><a href="${esc(o.link)}">לפרטי ההזמנה ולטיפול בה</a></p></div>`;
  return {
    to,
    subject: `הזמנה חדשה #${o.number} · ${formatAgorot(o.totalAgorot)} · ${o.storeName}`,
    text,
    html,
  };
}
