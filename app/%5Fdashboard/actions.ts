"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { log } from "@/lib/log";
import { TEMPLATE_KEYS } from "@/lib/demo/catalog";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createStoreForUser, SlugTakenError } from "@/lib/tenancy/stores";
import { slugSchema } from "@/lib/tenancy/slug";

const createStoreSchema = z.object({
  name: z.string().trim().min(2, "נא להזין שם עסק").max(80),
  slug: slugSchema,
  template: z.enum(["blank", ...TEMPLATE_KEYS]).catch("blank"),
});

export type CreateStoreState = { error?: string };

export async function createStoreAction(
  _prev: CreateStoreState,
  formData: FormData,
): Promise<CreateStoreState> {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const parsed = createStoreSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    template: formData.get("template"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let storeId: string;
  try {
    storeId = (
      await createStoreForUser(session.user.id, {
        name: parsed.data.name,
        slug: parsed.data.slug,
      })
    ).id;
  } catch (e) {
    if (e instanceof SlugTakenError)
      return { error: "הכתובת כבר תפוסה, נסו כתובת אחרת" };
    throw e;
  }
  if (parsed.data.template !== "blank") {
    // The store exists either way; a failed template fill just leaves it empty.
    try {
      const { applyTemplate, DEMO_TEMPLATES, imageLoader } =
        await import("@/lib/demo/stores");
      const t = DEMO_TEMPLATES.find((x) => x.key === parsed.data.template)!;
      const h = await headers();
      const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
      const proto =
        h.get("x-forwarded-proto") ??
        (host.includes("localhost") ? "http" : "https");
      await applyTemplate(storeId, t, imageLoader(`${proto}://${host}`), {
        demo: false,
        storeName: parsed.data.name,
        ownerEmail: session.user.email,
      });
    } catch (e) {
      log.error("store.template_failed", e, { storeId });
    }
  }
  redirect(`/stores/${storeId}`);
}
