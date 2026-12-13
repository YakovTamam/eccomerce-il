"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { log } from "@/lib/log";
import {
  CalendarFileError,
  loadCalendarFile,
} from "@/lib/marketing/calendar/files";
import { lines, parseVideoClips } from "@/lib/marketing/calendar/schemas";
import {
  addAsset,
  importCalendar,
  MarketingError,
  removeAsset,
  toggleAssetSelected,
  updatePost,
} from "@/lib/marketing/calendar/service";
import type { AState } from "../actions";

/** Platform marketing calendar (ADR 0027). Every action checks requirePlatformAdmin() first; every write is audited. */

const uuid = z.string().uuid();
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

async function run(fn: () => Promise<string>): Promise<AState> {
  try {
    return { ok: await fn() };
  } catch (e) {
    if (e instanceof MarketingError || e instanceof CalendarFileError)
      return { error: e.message };
    if (e instanceof z.ZodError) {
      const i = e.issues[0];
      return {
        error: i ? `${i.path.join(".") || "קלט"}: ${i.message}` : "קלט לא תקין",
      };
    }
    log.error("admin.marketing_action_failed", e);
    return { error: `שגיאה: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function importCalendarAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const r = await run(async () => {
    const campaign = str(fd, "campaign");
    const posts = await loadCalendarFile(campaign);
    const res = await importCalendar(admin.id, campaign, posts, {
      force: fd.get("force") === "on",
    });
    return `יובאו ${posts.length} פוסטים: ${res.created} חדשים, ${res.updated} עודכנו${
      res.skipped.length
        ? `, ${res.skipped.length} דולגו כי כבר אושרו (${res.skipped.join(", ")})`
        : ""
    }`;
  });
  revalidatePath("/admin/marketing");
  return r;
}

export async function updatePostAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const postId = uuid.parse(fd.get("postId"));
  const r = await run(async () => {
    const { changed } = await updatePost(admin.id, postId, {
      date: str(fd, "date"),
      week: str(fd, "week"),
      channel: str(fd, "channel"),
      format: str(fd, "format"),
      goal: str(fd, "goal"),
      audience: str(fd, "audience"),
      title: str(fd, "title"),
      hook: str(fd, "hook"),
      text: str(fd, "text"),
      cta: str(fd, "cta"),
      metricName: str(fd, "metricName"),
      metricTarget: str(fd, "metricTarget"),
      metricActual: str(fd, "metricActual"),
      visual: {
        type: str(fd, "visualType"),
        prompts: lines(str(fd, "visualPrompts")),
        videoClips: parseVideoClips(str(fd, "videoClips")),
        overlay: str(fd, "overlay").trim() || null,
      },
      notes: str(fd, "notes"),
      status: str(fd, "status"),
      publishedUrl: str(fd, "publishedUrl"),
    });
    return changed.length ? "הפוסט נשמר" : "אין שינויים לשמירה";
  });
  revalidatePath("/admin/marketing");
  revalidatePath(`/admin/marketing/${postId}`);
  return r;
}

export async function addAssetAction(
  _p: AState,
  fd: FormData,
): Promise<AState> {
  const admin = await requirePlatformAdmin();
  const postId = uuid.parse(fd.get("postId"));
  const r = await run(async () => {
    await addAsset(admin.id, postId, {
      kind: str(fd, "kind"),
      url: str(fd, "url"),
      source: str(fd, "source").trim() || "manual",
      sourceRef: str(fd, "sourceRef"),
      prompt: str(fd, "prompt"),
    });
    return "הקובץ צורף";
  });
  revalidatePath(`/admin/marketing/${postId}`);
  return r;
}

export async function toggleAssetAction(fd: FormData) {
  const admin = await requirePlatformAdmin();
  const row = await toggleAssetSelected(
    admin.id,
    uuid.parse(fd.get("assetId")),
  );
  revalidatePath(`/admin/marketing/${row.postId}`);
}

export async function removeAssetAction(fd: FormData) {
  const admin = await requirePlatformAdmin();
  const row = await removeAsset(admin.id, uuid.parse(fd.get("assetId")));
  revalidatePath(`/admin/marketing/${row.postId}`);
}
