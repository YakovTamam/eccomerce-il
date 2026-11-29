import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray, sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import {
  createStoreForUser,
  verifiedPrimaryDomain,
} from "@/lib/tenancy/stores";
import {
  addStoreDomain,
  checkStoreDomain,
  isApex,
  listStoreDomains,
  removeStoreDomain,
  requiredRecords,
  setStorePrimaryDomain,
  type Dns,
} from "@/lib/domains/service";
import { VercelHost, type DomainHost } from "@/lib/domains/hosting";

const url = process.env.TEST_DATABASE_URL;

describe("DNS instructions", () => {
  it("apex gets an A record, subdomains a CNAME, plus the ownership TXT", () => {
    expect(isApex("example.co.il")).toBe(true);
    expect(isApex("shop.example.co.il")).toBe(false);
    expect(isApex("example.com")).toBe(true);
    expect(isApex("www.example.com")).toBe(false);
    expect(requiredRecords("example.co.il", "t1", {})).toEqual([
      expect.objectContaining({
        type: "A",
        name: "example.co.il",
        value: "76.76.21.21",
      }),
      expect.objectContaining({
        type: "TXT",
        name: "_ecomil-verify.example.co.il",
        value: "ecomil-verify=t1",
      }),
    ]);
    expect(requiredRecords("shop.example.com", null, {})).toEqual([
      expect.objectContaining({ type: "CNAME", value: "cname.vercel-dns.com" }),
    ]);
  });
});

describe("Vercel domain host", () => {
  it("attaches to the project and reads verification + DNS config", async () => {
    const calls: string[] = [];
    const f = vi.fn(async (u: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? "GET"} ${u}`);
      if (u.includes("/config")) return Response.json({ misconfigured: false });
      if (init?.method === "POST") return new Response("{}", { status: 409 });
      return Response.json({ verified: true });
    });
    const h = new VercelHost(
      "tok",
      "prj_1",
      "team_1",
      f as unknown as typeof fetch,
    );
    await h.attach("shop.example.com");
    expect(await h.ready("shop.example.com")).toBe(true);
    expect(calls[0]).toBe(
      "POST https://api.vercel.com/v10/projects/prj_1/domains?teamId=team_1",
    );
    expect(calls).toContain(
      "GET https://api.vercel.com/v6/domains/shop.example.com/config?teamId=team_1",
    );
    expect(
      (f.mock.calls[0] as unknown as [string, RequestInit])[1].headers,
    ).toMatchObject({
      authorization: "Bearer tok",
    });
  });
});

describe.skipIf(!url)("self-serve custom domains", () => {
  const pool = new Pool({ connectionString: url, max: 4 });
  const db = drizzle(pool, { schema });
  const sfx = Math.random().toString(36).slice(2, 8);
  const host = `shop-${sfx}.example.co.il`;
  let A: string, B: string, uid: string;
  const manual: DomainHost = {
    automatic: false,
    attach: vi.fn(async () => {}),
    detach: vi.fn(async () => {}),
    ready: async () => null,
  };
  const fakeDns = (records: Record<string, string[]>): Dns => ({
    txt: async (n) => records[`TXT ${n}`] ?? [],
    a: async (n) => records[`A ${n}`] ?? [],
    cname: async (n) => records[`CNAME ${n}`] ?? [],
  });

  beforeAll(async () => {
    const [u] = await db
      .insert(schema.users)
      .values({ email: `dm-${sfx}@t.test`, name: "d" })
      .returning();
    uid = u.id;
    A = (await createStoreForUser(uid, { name: "A", slug: `dma-${sfx}` }, db))
      .id;
    B = (await createStoreForUser(uid, { name: "B", slug: `dmb-${sfx}` }, db))
      .id;
  });
  afterAll(async () => {
    await db.delete(schema.stores).where(sql`id in (${A}, ${B})`);
    await db.delete(schema.users).where(inArray(schema.users.id, [uid]));
    await pool.end();
  });

  it("verifies only with the ownership TXT and the right CNAME; first verified domain becomes primary", async () => {
    const r = await addStoreDomain(
      A,
      uid,
      ` HTTPS://${host.toUpperCase()}/path `,
      { db, host: manual },
    );
    expect(r.hostname).toBe(host);
    expect(manual.attach).toHaveBeenCalledWith(host);
    await expect(
      addStoreDomain(B, uid, host, { db, host: manual }),
    ).rejects.toThrow("כבר מחובר לחנות אחרת");
    await expect(
      addStoreDomain(A, uid, "localhost", { db, host: manual }),
    ).rejects.toThrow();

    const [d] = await listStoreDomains(A, db);
    const txt = d.records.find((x) => x.type === "TXT")!;
    expect(await listStoreDomains(B, db)).toEqual([]);

    // pointing but no TXT → not verified
    let res = await checkStoreDomain(A, uid, d.id, {
      db,
      host: manual,
      env: {},
      dns: fakeDns({ [`CNAME ${host}`]: ["cname.vercel-dns.com."] }),
    });
    expect(res.verified).toBe(false);
    expect(res.problems).toEqual(["רשומת ה-TXT לאימות בעלות לא נמצאה עדיין"]);
    // TXT but pointing elsewhere → not verified
    res = await checkStoreDomain(A, uid, d.id, {
      db,
      host: manual,
      env: {},
      dns: fakeDns({
        [`TXT ${txt.name}`]: [txt.value],
        [`CNAME ${host}`]: ["other.host.com"],
      }),
    });
    expect(res.problems).toEqual([
      "רשומת CNAME עדיין לא מפנה אל cname.vercel-dns.com",
    ]);
    expect((await listStoreDomains(A, db))[0].lastError).toContain("CNAME");
    expect(await verifiedPrimaryDomain(A, db)).toBeNull();

    res = await checkStoreDomain(A, uid, d.id, {
      db,
      host: manual,
      env: {},
      dns: fakeDns({
        [`TXT ${txt.name}`]: [txt.value],
        [`CNAME ${host}`]: ["CNAME.VERCEL-DNS.COM."],
      }),
    });
    expect(res.verified).toBe(true);
    expect(await verifiedPrimaryDomain(A, db)).toBe(host);
    const log = await withStore(
      A,
      (tx) => tx.select().from(schema.auditLog),
      db,
    );
    expect(log.map((l) => l.action)).toEqual(
      expect.arrayContaining(["domain.add", "domain.verify"]),
    );
  });

  it("primary switching, removal, and stale unverified claims expire", async () => {
    const second = `www-${sfx}.example.co.il`;
    await addStoreDomain(A, uid, second, { db, host: manual });
    const ds = await listStoreDomains(A, db);
    const d2 = ds.find((x) => x.hostname === second)!;
    await expect(setStorePrimaryDomain(A, uid, d2.id, db)).rejects.toThrow(
      "קודם צריך לאמת",
    );
    await withStore(
      A,
      (tx) =>
        tx
          .update(schema.storeDomains)
          .set({ verifiedAt: new Date() })
          .where(eq(schema.storeDomains.id, d2.id)),
      db,
    );
    await setStorePrimaryDomain(A, uid, d2.id, db);
    expect(await verifiedPrimaryDomain(A, db)).toBe(second);
    await removeStoreDomain(A, uid, d2.id, { db, host: manual });
    expect(manual.detach).toHaveBeenCalledWith(second);

    // B claims a domain and never verifies; after 7 days A may take it
    const squat = `squat-${sfx}.example.com`;
    await addStoreDomain(B, uid, squat, { db, host: manual });
    await expect(
      addStoreDomain(A, uid, squat, { db, host: manual }),
    ).rejects.toThrow("כבר מחובר");
    await db.execute(
      sql`update store_domains set created_at = now() - interval '8 days' where hostname = ${squat}`,
    );
    await addStoreDomain(A, uid, squat, { db, host: manual });
    expect(
      (await listStoreDomains(B, db)).map((x) => x.hostname),
    ).not.toContain(squat);
  });
});
