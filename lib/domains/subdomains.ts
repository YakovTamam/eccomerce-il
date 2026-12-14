import { asc } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { stores } from "@/lib/db/schema";
import { log } from "@/lib/log";
import { DEFAULT_ROOT_DOMAIN } from "@/lib/tenancy/resolve-host";
import { getDomainHost, type DomainHost } from "./hosting";

/**
 * Store subdomains (<slug>.<ROOT_DOMAIN>) are attached to the hosting project one by one (ADR 0028).
 * The root domain's DNS lives on Cloudflare (needed for the R2 image domain), so Vercel cannot issue a
 * wildcard certificate; a hostname attached on its own gets its own certificate via HTTP validation,
 * and the existing `*` CNAME already routes it to Vercel.
 */
export function storeSubdomain(
  slug: string,
  env: Record<string, string | undefined> = process.env,
): string | null {
  const root = (env.ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN).toLowerCase();
  if (root === "localhost" || root.endsWith(".localhost")) return null;
  return `${slug.toLowerCase()}.${root}`;
}

/** Best effort: a store must never fail to open because the hosting API is down. */
export async function attachStoreSubdomain(
  slug: string,
  o: { host?: DomainHost; env?: Record<string, string | undefined> } = {},
): Promise<boolean> {
  const host = o.host ?? getDomainHost(o.env);
  const hostname = storeSubdomain(slug, o.env);
  if (!host.automatic || !hostname) return false;
  try {
    await host.attach(hostname);
    return true;
  } catch (e) {
    log.error("subdomain.attach_failed", e, { hostname });
    return false;
  }
}

/** Attaches every store's subdomain (idempotent: already-attached hosts are fine). */
export async function attachAllStoreSubdomains(
  o: {
    host?: DomainHost;
    env?: Record<string, string | undefined>;
    db?: Db;
  } = {},
): Promise<{ automatic: boolean; attached: number; failed: string[] }> {
  const host = o.host ?? getDomainHost(o.env);
  if (!host.automatic) return { automatic: false, attached: 0, failed: [] };
  const rows = await (o.db ?? getDb())
    .select({ slug: stores.slug })
    .from(stores)
    .orderBy(asc(stores.createdAt));
  let attached = 0;
  const failed: string[] = [];
  for (const { slug } of rows) {
    if (await attachStoreSubdomain(slug, { host, env: o.env })) attached++;
    else failed.push(slug);
  }
  return { automatic: true, attached, failed };
}
