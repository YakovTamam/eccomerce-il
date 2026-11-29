"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import {
  appendImportItems,
  cancelImport,
  createImport,
  getImport,
  ImportError,
  processImportStep,
  startImport,
} from "@/lib/catalog/import/service";
import { limitAction, TOO_MANY } from "@/lib/ratelimit";
import { invalidateStore } from "@/lib/storefront/revalidate";

type R<T> = { ok: true; data: T } | { ok: false; error: string };
const uuid = z.string().uuid();

async function wrap<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof ImportError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: "קלט לא תקין" };
    throw e;
  }
}

export async function createImportAction(
  storeId: string,
  fileName: string,
  options: { createNew: boolean; updateDetails: boolean; publish: boolean },
) {
  const { user } = await requireStoreAccess(storeId);
  if (!(await limitAction("products:import", 20, 3600)))
    return { ok: false as const, error: TOO_MANY };
  return wrap(() =>
    createImport(storeId, user.id, String(fileName), {
      createNew: !!options?.createNew,
      updateDetails: !!options?.updateDetails,
      publish: !!options?.publish,
    }),
  );
}

export async function appendImportItemsAction(
  storeId: string,
  importId: string,
  groups: unknown[],
) {
  await requireStoreAccess(storeId);
  return wrap(() => appendImportItems(storeId, uuid.parse(importId), groups));
}

export async function startImportAction(storeId: string, importId: string) {
  const { user } = await requireStoreAccess(storeId);
  return wrap(() => startImport(storeId, uuid.parse(importId), user.id));
}

/** Called in a loop by the open page; each call processes a small batch. */
export async function runImportStepAction(storeId: string, importId: string) {
  await requireStoreAccess(storeId);
  const id = uuid.parse(importId);
  const { more } = await processImportStep(storeId, id, { limit: 8 });
  const imp = await getImport(storeId, id);
  if (!more) {
    invalidateStore(storeId);
    revalidatePath(`/stores/${storeId}/products`);
  }
  return imp
    ? {
        more,
        status: imp.status,
        total: imp.total,
        processed: imp.processed,
        created: imp.created,
        updated: imp.updated,
        failed: imp.failed,
        problems: more ? [] : imp.problems,
      }
    : null;
}

export async function cancelImportAction(storeId: string, importId: string) {
  await requireStoreAccess(storeId);
  await cancelImport(storeId, uuid.parse(importId));
  revalidatePath(`/stores/${storeId}/products/import`);
}
