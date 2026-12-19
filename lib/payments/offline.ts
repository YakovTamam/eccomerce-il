import { z } from "zod";

/**
 * Payment outside the system (ADR 0038): cash on pickup/delivery, bank transfer, Bit/PayBox.
 * Lets a store take orders before it has its own card terminal. The order is reserved at checkout
 * and the store marks it paid by hand once the money arrives. No payment data passes through us.
 */
export const OFFLINE_METHODS = ["cash", "bank_transfer", "bit"] as const;
export type OfflineMethod = (typeof OFFLINE_METHODS)[number];
export type PaymentMethod = "card" | OfflineMethod;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "כרטיס אשראי",
  cash: "מזומן באיסוף או במסירה",
  bank_transfer: "העברה בנקאית",
  bit: "ביט / פייבוקס",
};

export const isOffline = (m: string): m is OfflineMethod =>
  (OFFLINE_METHODS as readonly string[]).includes(m);

export const offlinePaymentSchema = z
  .object({
    methods: z
      .array(z.enum(OFFLINE_METHODS))
      .max(OFFLINE_METHODS.length)
      .default([])
      .transform((m) => OFFLINE_METHODS.filter((x) => m.includes(x))),
    /** Shown to the shopper after ordering: account details, Bit number, when to pay. Public text. */
    instructions: z
      .string()
      .trim()
      .max(600, "ההנחיות ארוכות מדי (עד 600 תווים)")
      .default(""),
  })
  .superRefine((v, ctx) => {
    if (
      (v.methods.includes("bank_transfer") || v.methods.includes("bit")) &&
      v.instructions.length < 5
    )
      ctx.addIssue({
        code: "custom",
        path: ["instructions"],
        message:
          "בהעברה או בביט צריך לכתוב ללקוחות לאן לשלם (פרטי חשבון או מספר טלפון)",
      });
  });
export type OfflinePayment = z.infer<typeof offlinePaymentSchema>;

/** settings.offlinePayment is untrusted JSON: re-validate on every read; invalid → off. */
export function readOfflinePayment(settings: unknown): OfflinePayment {
  const raw = (settings as { offlinePayment?: unknown } | null)?.offlinePayment;
  const r = offlinePaymentSchema.safeParse(raw ?? {});
  return r.success ? r.data : { methods: [], instructions: "" };
}

/** Offline order still waiting for its money → the method's label, else undefined. */
export const unpaidMethodLabel = (o: {
  status: string;
  paymentMethod: PaymentMethod;
}) =>
  o.status === "pending_payment" && o.paymentMethod !== "card"
    ? PAYMENT_METHOD_LABELS[o.paymentMethod]
    : undefined;
