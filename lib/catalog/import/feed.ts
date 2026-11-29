import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import { getDb, type Db } from "@/lib/db/client";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { log } from "@/lib/log";
import { fetchRemoteFile, RemoteFetchError } from "@/lib/storage/remote";
import { guessMapping, IMPORT_FIELDS, type Mapping } from "./columns";
import { normalizeRows, type Cell } from "./normalize";
import { parseSpreadsheetBytes } from "./server-parse";
import {
  appendImportItems,
  createImport,
  ImportError,
  startImport,
} from "./service";

/**
 * Supplier / ERP feed (ADR 0022): a public https link to a CSV or XLSX the supplier keeps up to date.
 * Checked once a day by the cron (and on demand). Same rules as a manual import; by default it only
 * updates existing SKUs (price, stock), it never creates products unless the owner allowed it.
 */
export class FeedError extends Error {}

const mappingSchema = z.record(z.string(), z.number().int().min(0).max(500));
export const feedSchema = z.object({
  url: z.string().url().max(2000),
  enabled: z.boolean().default(true),
  createNew: z.boolean().default(false),
  updateDetails: z.boolean().default(false),
  mapping: mappingSchema,
  header: z.array(z.string().max(200)).max(500),
  lastRunAt: z.string().nullable().default(null),
  lastImportId: z.string().uuid().nullable().default(null),
  lastError: z.string().max(500).nullable().default(null),
});
export type Feed = z.infer<typeof feedSchema>;

export function readFeed(settings: unknown): Feed | null {
  const r = feedSchema.safeParse(
    (settings as { catalogFeed?: unknown } | null)?.catalogFeed,
  );
  return r.success ? r.data : null;
}

type Fetcher = typeof fetchRemoteFile;

async function download(url: string, fetcher: Fetcher): Promise<Cell[][]> {
  try {
    const { bytes } = await fetcher(url);
    const rows = await parseSpreadsheetBytes(bytes);
    if (rows.length < 2) throw new FeedError("הקובץ ריק");
    return rows;
  } catch (e) {
    if (e instanceof FeedError) throw e;
    if (e instanceof RemoteFetchError) throw new FeedError(e.message);
    throw new FeedError(
      e instanceof Error && /[א-ת]/.test(e.message)
        ? e.message
        : "לא הצלחנו לקרוא את הקובץ בכתובת",
    );
  }
}

async function writeFeed(storeId: string, feed: Feed | null, db?: Db) {
  await withStore(
    storeId,
    async (tx) => {
      const [s] = await tx
        .select({ settings: stores.settings })
        .from(stores)
        .where(eq(stores.id, storeId));
      const next = { ...((s?.settings as Record<string, unknown>) ?? {}) };
      if (feed) next.catalogFeed = feed;
      else delete next.catalogFeed;
      await tx
        .update(stores)
        .set({ settings: next })
        .where(eq(stores.id, storeId));
    },
    db,
  );
}

const labelOf = (k: string) =>
  IMPORT_FIELDS.find((f) => f.key === k)?.label ?? k;

/** Saves a feed after downloading it once and detecting its columns. Returns what was detected. */
export async function saveFeed(
  storeId: string,
  actorId: string,
  input: { url: string; createNew: boolean; updateDetails: boolean },
  o: { db?: Db; fetcher?: Fetcher } = {},
) {
  const url = input.url.trim();
  if (!/^https:\/\//i.test(url))
    throw new FeedError("הקישור חייב להתחיל ב-https://");
  const rows = await download(url, o.fetcher ?? fetchRemoteFile);
  const header = rows[0].map((h) => String(h ?? "").slice(0, 200));
  const mapping = guessMapping(header);
  if (mapping.sku === undefined)
    throw new FeedError(
      'לא מצאנו עמודת מק"ט בקובץ. בעדכון אוטומטי ההתאמה היא לפי מק"ט.',
    );
  if (mapping.price === undefined && mapping.stock === undefined)
    throw new FeedError("לא מצאנו עמודת מחיר או מלאי בקובץ");
  const feed = feedSchema.parse({
    url,
    enabled: true,
    createNew: input.createNew,
    updateDetails: input.updateDetails,
    mapping,
    header,
  });
  await writeFeed(storeId, feed, o.db);
  await withStore(
    storeId,
    (tx) =>
      audit(
        tx,
        storeId,
        { type: "user", id: actorId },
        {
          action: "products.feed_save",
          entity: "store",
          entityId: storeId,
          after: {
            host: new URL(url).host,
            createNew: feed.createNew,
            updateDetails: feed.updateDetails,
          },
        },
      ),
    o.db,
  );
  const n = normalizeRows(rows, mapping as Mapping);
  return {
    columns: Object.entries(mapping).map(
      ([k, i]) =>
        `${labelOf(k)} ← ${header[i as number] || `עמודה ${(i as number) + 1}`}`,
    ),
    products: n.groups.length,
    errors: n.errors.length,
  };
}

export async function removeFeed(storeId: string, db?: Db) {
  await writeFeed(storeId, null, db);
}

/** Downloads the feed and starts an import (processed by the outbox). Records the outcome on the feed. */
export async function runFeed(
  storeId: string,
  actorId: string | null,
  o: { db?: Db; fetcher?: Fetcher } = {},
) {
  const [s] = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ settings: stores.settings })
        .from(stores)
        .where(eq(stores.id, storeId)),
    o.db,
  );
  const feed = readFeed(s?.settings);
  if (!feed) throw new FeedError("לא הוגדר עדכון אוטומטי");
  const done = (patch: Partial<Feed>) =>
    writeFeed(
      storeId,
      { ...feed, lastRunAt: new Date().toISOString(), ...patch },
      o.db,
    );
  try {
    const rows = await download(feed.url, o.fetcher ?? fetchRemoteFile);
    const header = rows[0].map((h) => String(h ?? "").slice(0, 200));
    if (JSON.stringify(header) !== JSON.stringify(feed.header))
      throw new FeedError(
        "מבנה העמודות בקובץ של הספק השתנה. שמרו את הקישור שוב כדי לזהות את העמודות מחדש.",
      );
    const n = normalizeRows(rows, feed.mapping as Mapping);
    if (!n.groups.length) throw new FeedError("אין בקובץ שורות תקינות");
    const id = await createImport(
      storeId,
      actorId,
      `עדכון אוטומטי: ${new URL(feed.url).host}`,
      {
        createNew: feed.createNew,
        updateDetails: feed.updateDetails,
        publish: false,
      },
      o.db,
    );
    for (let i = 0; i < n.groups.length; i += 400)
      await appendImportItems(storeId, id, n.groups.slice(i, i + 400), o.db);
    await startImport(storeId, id, actorId, o.db);
    await done({
      lastImportId: id,
      lastError: n.errors.length
        ? `${n.errors.length} שורות עם בעיה בקובץ`
        : null,
    });
    return { importId: id, products: n.groups.length };
  } catch (e) {
    const msg =
      e instanceof FeedError || e instanceof ImportError
        ? e.message
        : "העדכון נכשל";
    if (!(e instanceof FeedError || e instanceof ImportError))
      log.error("feed.run_failed", e, { storeId });
    await done({ lastError: msg });
    throw new FeedError(msg);
  }
}

/** Cron: runs feeds not run in the last ~day (a few stores per call to stay within the time limit). */
export async function sweepFeeds(
  db: Db = getDb(),
  limit = 5,
  fetcher?: Fetcher,
) {
  const due = await db.execute<{ id: string }>(sql`
    select id from stores
    where status = 'active' and (settings -> 'catalogFeed' ->> 'enabled') = 'true'
      and coalesce((settings -> 'catalogFeed' ->> 'lastRunAt')::timestamptz, 'epoch') < now() - interval '23 hours'
    order by coalesce((settings -> 'catalogFeed' ->> 'lastRunAt')::timestamptz, 'epoch')
    limit ${limit}`);
  let ran = 0;
  for (const { id } of due.rows) {
    try {
      await runFeed(id, null, { db, fetcher });
      ran++;
    } catch {
      // recorded on the feed (lastError)
    }
  }
  return { ran, due: due.rows.length };
}
