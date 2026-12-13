import { promises as fs } from "node:fs";
import path from "node:path";
import {
  calendarFileSchema,
  campaignSchema,
  type CalendarPost,
} from "./schemas";

/**
 * Calendar files live in the repo (`ops/marketing/calendar/<campaign>.json`, written by the marketing agent)
 * and are read from disk at request time. next.config `outputFileTracingIncludes` ships them with the build
 * (hence `turbopackIgnore`: the dir is a parameter, which would otherwise trace the whole project).
 */
export const CALENDAR_DIR = path.join(
  process.cwd(),
  "ops",
  "marketing",
  "calendar",
);
const MAX_BYTES = 2_000_000;

/** Campaign names (file names without .json), newest first. */
export async function listCalendarFiles(dir = CALENDAR_DIR): Promise<string[]> {
  try {
    return (await fs.readdir(/* turbopackIgnore: true */ dir))
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.slice(0, -".json".length))
      .filter((c) => campaignSchema.safeParse(c).success)
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export class CalendarFileError extends Error {}

export async function loadCalendarFile(
  campaign: string,
  dir = CALENDAR_DIR,
): Promise<CalendarPost[]> {
  const name = campaignSchema.parse(campaign);
  let raw: string;
  try {
    const file = path.join(dir, `${name}.json`);
    if ((await fs.stat(/* turbopackIgnore: true */ file)).size > MAX_BYTES)
      throw new CalendarFileError("הקובץ גדול מדי");
    raw = await fs.readFile(/* turbopackIgnore: true */ file, "utf8");
  } catch (e) {
    if (e instanceof CalendarFileError) throw e;
    throw new CalendarFileError(`הקובץ ${name}.json לא נמצא`);
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new CalendarFileError(`הקובץ ${name}.json אינו JSON תקין`);
  }
  const r = calendarFileSchema.safeParse(json);
  if (!r.success) {
    const i = r.error.issues[0];
    throw new CalendarFileError(
      `הקובץ ${name}.json לא תקין: ${i?.path.join(".") || "שורש"} — ${i?.message ?? ""}`,
    );
  }
  return r.data;
}
