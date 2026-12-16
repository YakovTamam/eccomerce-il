"use server";

import { adjustFuel, setFuelConfig } from "@/lib/assistant/fuel";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { log } from "@/lib/log";
import { headers } from "next/headers";
import {
  AdminError,
  createExampleStores,
  logAdminAction,
  removeDomain,
  retryJob,
  revokeAllConnections,
  saveWhatsappAccount,
  setDomainVerified,
  setPrimaryDomain,
  setStorePlan,
  setMonthlyFuel,
  setStoreStatus,
} from "@/lib/admin/service";
import { invalidateStore } from "@/lib/storefront/revalidate";
import {
  addStoreDomain,
  checkStoreDomain,
  DomainError,
} from "@/lib/domains/service";
import { getDomainHost } from "@/lib/domains/hosting";

export type AState = { error?: string; ok?: string };
const uuid = z.string().uuid();
const id = (fd: FormData, k: string) => uuid.parse(fd.get(k));

async function run(fn: () => Promise<string | void>): Promise<AState> {
  try {
    return { ok: (await fn()) || "נשמר" };
  } catch (e) {
    if (e instanceof AdminError || e instanceof DomainError)
      return { error: e.message };
    if (e instanceof z.ZodError)
      return { error: e.issues[0]?.message ?? "קלט לא תקין" };
    // Admin-only screen: show the cause instead of a silent failure (and keep it in the logs).
    log.error("admin.action_failed", e);
    return { error: `שגיאה: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function suspendStoreAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    await setStoreStatus(
      admin.id,
      storeId,
      "suspended",
      String(fd.get("reason") ?? ""),
    );
    return "החנות הושעתה";
  });
  if (r.ok) invalidateStore(storeId); // storefront stops serving immediately
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}

export async function activateStoreAction(fd: FormData) {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  await setStoreStatus(admin.id, storeId, "active", "");
  invalidateStore(storeId);
  revalidatePath(`/admin/stores/${storeId}`);
}

export async function planAction(_p: AState, fd: FormData): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    await setStorePlan(admin.id, storeId, fd.get("plan") as "basic");
    return "התוכנית עודכנה";
  });
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}

/** "12.50" (₪) → 1250 agorot; "" → null. */
const shekels = (raw: FormDataEntryValue | null, allowNegative = false) => {
  const t = String(raw ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n) || (!allowNegative && n < 0))
    throw new AdminError("סכום לא תקין");
  return Math.round(n * 100);
};

export async function monthlyFuelAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    const v = shekels(fd.get("monthly"));
    await setMonthlyFuel(admin.id, storeId, v);
    return v === null ? "חזרה לדלק החודשי של התוכנית" : "הדלק החודשי עודכן";
  });
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}

export async function adjustFuelAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    const v = shekels(fd.get("amount"), true);
    if (!v) throw new AdminError("כתבו סכום בשקלים");
    const note = String(fd.get("note") ?? "");
    await adjustFuel(admin.id, storeId, v, note);
    await logAdminAction(admin.id, "store.fuel_adjust", storeId, {
      amountAgorot: v,
      note,
    });
    return v > 0 ? "הדלק נוסף" : "הדלק הופחת";
  });
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}

export async function fuelConfigAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const r = await run(async () => {
    const ag = (k: string) => {
      const v = shekels(fd.get(k));
      if (v === null) throw new AdminError("יש למלא את כל השדות");
      return v;
    };
    const packages = String(fd.get("packages") ?? "")
      .split(/[,\s]+/)
      .filter(Boolean)
      .map((x) => shekels(x) ?? 0);
    await setFuelConfig(admin.id, {
      rates: {
        inputPerM: ag("inputPerM"),
        cacheWritePerM: ag("cacheWritePerM"),
        cacheReadPerM: ag("cacheReadPerM"),
        outputPerM: ag("outputPerM"),
      },
      monthly: { basic: ag("basic"), pro: ag("pro"), growth: ag("growth") },
      packages,
      minToStart: ag("minToStart"),
    });
    await logAdminAction(admin.id, "platform.fuel_config", null, {});
    return "התמחור נשמר";
  });
  revalidatePath("/admin/system");
  return r;
}

export async function addDomainAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    // Same path as ADR 0019 (token + hosting attach), but only a platform admin may call it (ADR 0026).
    const { hostname } = await addStoreDomain(
      storeId,
      admin.id,
      String(fd.get("hostname") ?? ""),
    );
    await logAdminAction(admin.id, "domain.add", storeId, { hostname });
    return `${hostname} נוסף. שלחו ללקוח את רשומות ה-DNS ואז לחצו "בדיקת DNS"`;
  });
  revalidatePath(`/admin/stores/${storeId}`);
  revalidatePath("/admin/domains");
  return r;
}

async function domainOp(
  fd: FormData,
  op: (adminId: string, domainId: string) => Promise<string>,
) {
  const admin = await requirePlatformAdmin();
  const storeId = await op(admin.id, id(fd, "domainId"));
  invalidateStore(storeId); // canonical URLs / host resolution changed
  revalidatePath("/admin/domains");
  revalidatePath(`/admin/stores/${storeId}`);
}
export async function checkDomainAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const domainId = id(fd, "domainId");
  const r = await run(async () => {
    const res = await checkStoreDomain(storeId, admin.id, domainId);
    if (!res.verified)
      throw new AdminError(`עוד לא: ${res.problems.join(" · ")}`);
    return "הדומיין אומת ומחובר";
  });
  if (r.ok) invalidateStore(storeId);
  revalidatePath("/admin/domains");
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}
export async function verifyDomainAction(fd: FormData) {
  await domainOp(fd, (a, d) => setDomainVerified(a, d, true));
}
export async function unverifyDomainAction(fd: FormData) {
  await domainOp(fd, (a, d) => setDomainVerified(a, d, false));
}
export async function primaryDomainAction(fd: FormData) {
  await domainOp(fd, (a, d) => setPrimaryDomain(a, d));
}
export async function removeDomainAction(fd: FormData) {
  await domainOp(fd, async (a, d) => {
    const { storeId, hostname } = await removeDomain(a, d);
    try {
      await getDomainHost().detach(hostname);
    } catch (e) {
      log.error("domain.detach_failed", e, { storeId });
    }
    return storeId;
  });
}

export async function whatsappAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  const r = await run(async () => {
    await saveWhatsappAccount(admin.id, storeId, {
      phoneNumberId: fd.get("phoneNumberId"),
      wabaId: fd.get("wabaId"),
      displayPhone: fd.get("displayPhone"),
      accessToken: String(fd.get("accessToken") ?? "").trim() || undefined,
      status: fd.get("status"),
    });
    return "חשבון הוואטסאפ נשמר";
  });
  revalidatePath(`/admin/stores/${storeId}`);
  return r;
}

export async function retryJobAction(fd: FormData) {
  const admin = await requirePlatformAdmin();
  await retryJob(admin.id, id(fd, "jobId")).catch((e) => {
    if (!(e instanceof AdminError)) throw e;
  });
  revalidatePath("/admin/system");
}

export async function revokeAllAction(fd: FormData) {
  const admin = await requirePlatformAdmin();
  const storeId = id(fd, "storeId");
  await revokeAllConnections(admin.id, storeId);
  revalidatePath(`/admin/stores/${storeId}`);
}

export async function createExampleStoresAction(
  _p: AState,
  _fd: FormData,
): Promise<AState> {
  void _p; // signature required by useActionState
  void _fd;
  const admin = await requirePlatformAdmin();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.includes("localhost") ? "http" : "https");
  return run(async () => {
    const r = await createExampleStores(admin, `${proto}://${host}`);
    revalidatePath("/admin");
    revalidatePath("/admin/stores");
    if (!r.created.length) return "כל חנויות הדוגמה כבר קיימות";
    return `נוצרו ${r.created.length} חנויות: ${r.created.map((s) => s.name).join(", ")}`;
  });
}

/** Attaches <slug>.<root> of every store to the hosting project so each gets its own certificate (ADR 0028). */
export async function attachSubdomainsAction(
  _p: AState,
  _fd: FormData,
): Promise<AState> {
  void _p;
  void _fd;
  const admin = await requirePlatformAdmin();
  return run(async () => {
    const { attachAllStoreSubdomains } =
      await import("@/lib/domains/subdomains");
    const r = await attachAllStoreSubdomains();
    if (!r.automatic)
      throw new AdminError(
        "החיבור ל-Vercel לא מוגדר: חסרים VERCEL_TOKEN ו-VERCEL_PROJECT_ID",
      );
    await logAdminAction(admin.id, "subdomains.attach", null, {
      attached: r.attached,
      failed: r.failed,
    });
    return r.failed.length
      ? `חוברו ${r.attached} חנויות. נכשלו: ${r.failed.join(", ")} (פרטים ביומן השגיאות)`
      : `חוברו ${r.attached} חנויות. התעודות מונפקות תוך כמה דקות.`;
  });
}

/** Sends a real test mail through the configured provider and reports the provider's answer. */
export async function testEmailAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  await requirePlatformAdmin();
  const to = z
    .string()
    .trim()
    .email("כתובת אימייל לא תקינה")
    .safeParse(fd.get("to"));
  if (!to.success) return { error: to.error.issues[0].message };
  const { getEmailProvider } = await import("@/lib/email");
  try {
    await getEmailProvider().send({
      to: to.data,
      subject: "בדיקת מייל · איקומרס.ישראל",
      text: "אם קיבלת את ההודעה הזו, שליחת המיילים מהמערכת עובדת.",
      html: '<div dir="rtl" style="font-family:Arial,sans-serif"><p>אם קיבלת את ההודעה הזו, שליחת המיילים מהמערכת עובדת.</p></div>',
      fromName: "איקומרס.ישראל",
    });
  } catch (e) {
    return {
      error: `השליחה נכשלה: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
  return {
    ok: process.env.RESEND_API_KEY
      ? `נשלח דרך Resend אל ${to.data}. בדקו את התיבה (וגם ספאם).`
      : "אין RESEND_API_KEY: המייל נכתב רק ליומן השרת ולא נשלח באמת.",
  };
}
