import { randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import { getDb, type Db } from "@/lib/db/client";
import { storeDomains } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { log } from "@/lib/log";
import { AdminError, validateCustomHostname } from "@/lib/admin/service";
import { getDomainHost, targets, type DomainHost } from "./hosting";

/**
 * Self-serve custom domains (ADR 0019). A domain is verified when the TXT ownership record matches AND
 * it points to the platform (A/CNAME, or the hosting provider reports it configured). Unverified claims
 * expire after 7 days so nobody can squat someone else's domain.
 */
export class DomainError extends Error {}
const CLAIM_DAYS = 7;
const TXT_PREFIX = "_ecomil-verify";

/** Second-level public suffixes common for Israeli/international businesses (apex detection). */
const TWO_LEVEL = new Set([
  "co.il",
  "org.il",
  "net.il",
  "ac.il",
  "gov.il",
  "muni.il",
  "k12.il",
  "idf.il",
  "co.uk",
  "org.uk",
  "com.au",
  "co.nz",
  "com.br",
  "co.za",
]);
export function isApex(hostname: string) {
  const parts = hostname.split(".");
  const suffix2 = parts.slice(-2).join(".");
  return parts.length === (TWO_LEVEL.has(suffix2) ? 3 : 2);
}

export type DnsRecord = {
  type: "A" | "CNAME" | "TXT";
  name: string;
  value: string;
  purpose: string;
};

/** Exactly what the owner adds at their DNS provider. */
export function requiredRecords(
  hostname: string,
  token: string | null,
  env: Record<string, string | undefined> = process.env,
): DnsRecord[] {
  const t = targets(env);
  const recs: DnsRecord[] = [
    isApex(hostname)
      ? {
          type: "A",
          name: hostname,
          value: t.a,
          purpose: "מפנה את הדומיין לחנות",
        }
      : {
          type: "CNAME",
          name: hostname,
          value: t.cname,
          purpose: "מפנה את הדומיין לחנות",
        },
  ];
  if (token)
    recs.push({
      type: "TXT",
      name: `${TXT_PREFIX}.${hostname}`,
      value: `ecomil-verify=${token}`,
      purpose: "מוכיח שהדומיין שלכם",
    });
  return recs;
}

export type Dns = {
  txt(name: string): Promise<string[]>;
  a(name: string): Promise<string[]>;
  cname(name: string): Promise<string[]>;
};

const swallow = async (p: Promise<string[]>) => {
  try {
    return await p;
  } catch {
    return [];
  }
};
export function systemDns(): Dns {
  const r = new Resolver({ timeout: 4000, tries: 2 });
  return {
    txt: (n) => swallow(r.resolveTxt(n).then((x) => x.map((c) => c.join("")))),
    a: (n) => swallow(r.resolve4(n)),
    cname: (n) => swallow(r.resolveCname(n)),
  };
}

const mapAdminError = (e: unknown) =>
  e instanceof AdminError ? new DomainError(e.message) : e;

export async function addStoreDomain(
  storeId: string,
  actorId: string,
  input: string,
  o: { db?: Db; host?: DomainHost } = {},
) {
  let hostname: string;
  try {
    hostname = validateCustomHostname(input.trim());
  } catch (e) {
    throw mapAdminError(e);
  }
  const db = o.db ?? getDb();
  // Release stale unverified claims of this hostname (any store) — platform-level cleanup by exact name.
  await db
    .delete(storeDomains)
    .where(
      and(
        eq(storeDomains.hostname, hostname),
        isNull(storeDomains.verifiedAt),
        lt(
          storeDomains.createdAt,
          new Date(Date.now() - CLAIM_DAYS * 86_400_000),
        ),
      ),
    );
  const token = randomBytes(12).toString("hex");
  try {
    await withStore(
      storeId,
      async (tx) => {
        const [row] = await tx
          .insert(storeDomains)
          .values({ storeId, hostname, verificationToken: token })
          .returning();
        await audit(
          tx,
          storeId,
          { type: "user", id: actorId },
          {
            action: "domain.add",
            entity: "store_domain",
            entityId: row.id,
            after: { hostname },
          },
        );
      },
      o.db,
    );
  } catch (e) {
    const pg = e as { code?: string; cause?: { code?: string } };
    if (pg.code === "23505" || pg.cause?.code === "23505")
      throw new DomainError("הדומיין כבר מחובר לחנות אחרת במערכת");
    throw e;
  }
  try {
    await (o.host ?? getDomainHost()).attach(hostname);
  } catch (e) {
    log.error("domain.attach_failed", e, { storeId });
  }
  return { hostname, records: requiredRecords(hostname, token) };
}

export async function listStoreDomains(storeId: string, db?: Db) {
  const rows = await withStore(
    storeId,
    (tx) => tx.select().from(storeDomains),
    db,
  );
  return rows
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .map((d) => ({
      id: d.id,
      hostname: d.hostname,
      isPrimary: d.isPrimary,
      verified: !!d.verifiedAt,
      lastCheckedAt: d.lastCheckedAt,
      lastError: d.lastError,
      records: requiredRecords(d.hostname, d.verificationToken),
    }));
}

/** Checks DNS (and the host) now; marks verified and primary-if-first on success. */
export async function checkStoreDomain(
  storeId: string,
  actorId: string,
  domainId: string,
  o: {
    db?: Db;
    dns?: Dns;
    host?: DomainHost;
    env?: Record<string, string | undefined>;
  } = {},
) {
  const env = o.env ?? process.env;
  const dns = o.dns ?? systemDns();
  const host = o.host ?? getDomainHost(env);
  const [d] = await withStore(
    storeId,
    (tx) => tx.select().from(storeDomains).where(eq(storeDomains.id, domainId)),
    o.db,
  );
  if (!d) throw new DomainError("הדומיין לא נמצא");
  if (d.verifiedAt) return { verified: true, problems: [] as string[] };

  const problems: string[] = [];
  if (d.verificationToken) {
    const txt = await dns.txt(`${TXT_PREFIX}.${d.hostname}`);
    if (!txt.includes(`ecomil-verify=${d.verificationToken}`))
      problems.push("רשומת ה-TXT לאימות בעלות לא נמצאה עדיין");
  }
  const t = targets(env);
  const hostReady = await host.ready(d.hostname).catch(() => false);
  let pointing: boolean;
  if (hostReady !== null) pointing = hostReady;
  else {
    const [a, cname] = await Promise.all([
      dns.a(d.hostname),
      dns.cname(d.hostname),
    ]);
    pointing =
      a.includes(t.a) ||
      cname.map((c) => c.toLowerCase().replace(/\.$/, "")).includes(t.cname);
  }
  if (!pointing)
    problems.push(
      isApex(d.hostname)
        ? `רשומת A עדיין לא מפנה אל ${t.a}`
        : `רשומת CNAME עדיין לא מפנה אל ${t.cname}`,
    );

  const verified = problems.length === 0;
  await withStore(
    storeId,
    async (tx) => {
      const [hasPrimary] = await tx
        .select({ id: storeDomains.id })
        .from(storeDomains)
        .where(eq(storeDomains.isPrimary, true));
      await tx
        .update(storeDomains)
        .set({
          lastCheckedAt: new Date(),
          lastError: verified ? null : problems.join(" · "),
          ...(verified
            ? { verifiedAt: new Date(), isPrimary: !hasPrimary }
            : {}),
        })
        .where(eq(storeDomains.id, d.id));
      if (verified)
        await audit(
          tx,
          storeId,
          { type: "user", id: actorId },
          {
            action: "domain.verify",
            entity: "store_domain",
            entityId: d.id,
            after: { hostname: d.hostname, primary: !hasPrimary },
          },
        );
    },
    o.db,
  );
  return { verified, problems };
}

export async function setStorePrimaryDomain(
  storeId: string,
  actorId: string,
  domainId: string,
  db?: Db,
) {
  await withStore(
    storeId,
    async (tx) => {
      const [d] = await tx
        .select()
        .from(storeDomains)
        .where(eq(storeDomains.id, domainId));
      if (!d) throw new DomainError("הדומיין לא נמצא");
      if (!d.verifiedAt) throw new DomainError("קודם צריך לאמת את הדומיין");
      await tx.update(storeDomains).set({ isPrimary: sql`id = ${domainId}` });
      await audit(
        tx,
        storeId,
        { type: "user", id: actorId },
        {
          action: "domain.set_primary",
          entity: "store_domain",
          entityId: d.id,
          after: { hostname: d.hostname },
        },
      );
    },
    db,
  );
}

export async function removeStoreDomain(
  storeId: string,
  actorId: string,
  domainId: string,
  o: { db?: Db; host?: DomainHost } = {},
) {
  const d = await withStore(
    storeId,
    async (tx) => {
      const [row] = await tx
        .select()
        .from(storeDomains)
        .where(eq(storeDomains.id, domainId));
      if (!row) return null;
      await tx.delete(storeDomains).where(eq(storeDomains.id, domainId));
      await audit(
        tx,
        storeId,
        { type: "user", id: actorId },
        {
          action: "domain.remove",
          entity: "store_domain",
          entityId: row.id,
          before: { hostname: row.hostname, primary: row.isPrimary },
        },
      );
      return row;
    },
    o.db,
  );
  if (d)
    try {
      await (o.host ?? getDomainHost()).detach(d.hostname);
    } catch (e) {
      log.error("domain.detach_failed", e, { storeId });
    }
}
