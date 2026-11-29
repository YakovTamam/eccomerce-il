"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import {
  addStoreDomain,
  checkStoreDomain,
  DomainError,
  removeStoreDomain,
  setStorePrimaryDomain,
} from "@/lib/domains/service";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";
import { invalidateStore } from "@/lib/storefront/revalidate";

export type DState = { error?: string; ok?: string; value?: string };
const uuid = z.string().uuid();

async function manager(storeId: string) {
  const { user, role } = await requireStoreAccess(storeId);
  if (role === "staff")
    throw new DomainError("רק בעלים או מנהלים יכולים לנהל דומיינים");
  return user;
}

async function run(
  storeId: string,
  fn: () => Promise<string>,
  value?: string,
): Promise<DState> {
  try {
    const ok = await fn();
    invalidateStore(storeId);
    revalidatePath(`/stores/${storeId}/domain`);
    return { ok };
  } catch (e) {
    if (e instanceof DomainError) return { error: e.message, value };
    throw e;
  }
}

export async function addDomainAction(
  _p: DState,
  fd: FormData,
): Promise<DState> {
  const storeId = String(fd.get("storeId") ?? "");
  const value = String(fd.get("hostname") ?? "");
  if (!(await limitAction("domain:add", 10, 3600)))
    return { error: TOO_MANY, value };
  return run(
    storeId,
    async () => {
      const user = await manager(storeId);
      const r = await addStoreDomain(storeId, user.id, value);
      return `${r.hostname} נוסף. עכשיו מוסיפים את רשומות ה-DNS שמופיעות למטה.`;
    },
    value,
  );
}

export async function checkDomainAction(
  _p: DState,
  fd: FormData,
): Promise<DState> {
  const storeId = String(fd.get("storeId") ?? "");
  if (!(await limitAction("domain:check", 30, 60))) return { error: TOO_MANY };
  return run(storeId, async () => {
    const user = await manager(storeId);
    const r = await checkStoreDomain(
      storeId,
      user.id,
      uuid.parse(fd.get("domainId")),
    );
    if (!r.verified)
      throw new DomainError(
        `עוד לא: ${r.problems.join(" · ")}. שינויי DNS לוקחים לפעמים עד כמה שעות.`,
      );
    return "הדומיין אומת ומחובר לחנות";
  });
}

export async function primaryDomainAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  await run(storeId, async () => {
    const user = await manager(storeId);
    await setStorePrimaryDomain(
      storeId,
      user.id,
      uuid.parse(fd.get("domainId")),
    );
    return "";
  });
}

export async function removeDomainAction(fd: FormData) {
  const storeId = String(fd.get("storeId") ?? "");
  await run(storeId, async () => {
    const user = await manager(storeId);
    await removeStoreDomain(storeId, user.id, uuid.parse(fd.get("domainId")));
    return "";
  });
}
