import { z } from "zod";
import { CardcomPaymentProvider } from "./cardcom";
import type { PaymentProvider } from "./provider";

/**
 * Payment providers a store can connect (ADR 0016). Adding one = a client implementing PaymentProvider
 * plus an entry here: the dashboard form, validation, encrypted storage, checkout, refunds and the
 * per-store webhook route (/api/webhooks/payments/<id>/<storeId>) all work from this definition.
 */
export type CredentialField = {
  name: string;
  label: string;
  /** Secret fields are stored encrypted, never shown again; left empty on update = keep the saved value. */
  secret: boolean;
  required: boolean;
  help?: string;
  inputMode?: "numeric" | "text";
};

export type ProviderEnv = { CARDCOM_BASE_URL: string };

export type ProviderDef = {
  id: string;
  label: string;
  /** One line for the dashboard: what the business needs and where to find it. */
  intro: string;
  fields: CredentialField[];
  schema: z.ZodType<Record<string, string>>;
  /** Non-secret identifier shown in the dashboard. */
  publicRef(c: Record<string, string>): string;
  publicRefLabel: string;
  canRefund(c: Record<string, string>): boolean;
  create(c: Record<string, string>, env: ProviderEnv): PaymentProvider;
};

const cardcomSchema = z.object({
  terminalNumber: z
    .string()
    .trim()
    .regex(/^\d{3,10}$/, "מספר מסוף הוא מספר בן 3–10 ספרות"),
  apiName: z.string().trim().min(3, "נא להזין שם משתמש API").max(100),
  apiPassword: z.string().trim().max(200).default(""),
});

const cardcom: ProviderDef = {
  id: "cardcom",
  label: "קארדקום",
  intro:
    "הלקוחות משלמים בדף התשלום המאובטח של קארדקום, והכסף נכנס לחשבון העסק דרך המסוף שלכם.",
  fields: [
    {
      name: "terminalNumber",
      label: "מספר מסוף",
      secret: false,
      required: true,
      inputMode: "numeric",
    },
    {
      name: "apiName",
      label: "שם משתמש API",
      secret: true,
      required: true,
      help: "מקבלים מקארדקום: בממשק הניהול של המסוף ← הגדרות ← ממשקים (API). נשמר מוצפן ולא מוצג שוב.",
    },
    {
      name: "apiPassword",
      label: "סיסמת API (לביצוע החזרים)",
      secret: true,
      required: false,
    },
  ],
  schema: cardcomSchema,
  publicRef: (c) => c.terminalNumber,
  publicRefLabel: "מסוף",
  canRefund: (c) => !!c.apiPassword,
  create: (c, env) =>
    new CardcomPaymentProvider({
      terminalNumber: c.terminalNumber,
      apiName: c.apiName,
      apiPassword: c.apiPassword ?? "",
      baseUrl: env.CARDCOM_BASE_URL,
    }),
};

export const PROVIDERS: ProviderDef[] = [cardcom];

export function providerDef(id: string): ProviderDef | null {
  return PROVIDERS.find((p) => p.id === id) ?? null;
}

/** What a client component may see (no functions, no schema). */
export function publicProviderList() {
  return PROVIDERS.map(({ id, label, intro, fields, publicRefLabel }) => ({
    id,
    label,
    intro,
    fields,
    publicRefLabel,
  }));
}
export type PublicProvider = ReturnType<typeof publicProviderList>[number];
