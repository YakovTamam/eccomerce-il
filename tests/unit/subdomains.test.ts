import { describe, expect, it, vi } from "vitest";
import { attachStoreSubdomain, storeSubdomain } from "@/lib/domains/subdomains";
import type { DomainHost } from "@/lib/domains/hosting";

const host = (attach: DomainHost["attach"]): DomainHost => ({
  automatic: true,
  attach,
  detach: async () => {},
  ready: async () => null,
});

describe("store subdomains (ADR 0028)", () => {
  it("builds <slug>.<root> in punycode, and nothing for localhost", () => {
    expect(storeSubdomain("Kfar-Bakery", {})).toBe(
      "kfar-bakery.xn--4dbklvp7aj.xn--4dbrk0ce",
    );
    expect(storeSubdomain("a", { ROOT_DOMAIN: "shop.example.co.il" })).toBe(
      "a.shop.example.co.il",
    );
    expect(storeSubdomain("a", { ROOT_DOMAIN: "localhost" })).toBeNull();
  });

  it("attaches through the host and never throws", async () => {
    const ok = vi.fn(async () => {});
    expect(await attachStoreSubdomain("noa", { host: host(ok), env: {} })).toBe(
      true,
    );
    expect(ok).toHaveBeenCalledWith("noa.xn--4dbklvp7aj.xn--4dbrk0ce");

    const down = vi.fn(async () => {
      throw new Error("Vercel attach HTTP 500");
    });
    expect(
      await attachStoreSubdomain("noa", { host: host(down), env: {} }),
    ).toBe(false);
  });

  it("does nothing without the hosting API (manual setup)", async () => {
    const attach = vi.fn(async () => {});
    expect(
      await attachStoreSubdomain("noa", {
        host: { ...host(attach), automatic: false },
        env: {},
      }),
    ).toBe(false);
    expect(attach).not.toHaveBeenCalled();
  });
});
