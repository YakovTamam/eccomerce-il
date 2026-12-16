import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  approvalCommand,
  canUseAssistant,
  DEFAULT_FUEL,
  fuelCost,
  linkCodeIn,
  monthlyIncluded,
  readFuelConfig,
  splitCharge,
} from "@/lib/assistant/quota";
import { fuelRef, parseFuelRef } from "@/lib/assistant/fuel";
import { orderNotice } from "@/lib/assistant/service";
import { collectDraftIds } from "@/lib/assistant/agent";
import { buildStoreTools } from "@/lib/mcp/server";

describe("in-house assistant (pure)", () => {
  it("charges fuel by tokens, rounded up, monthly fuel first", () => {
    const r = DEFAULT_FUEL.rates;
    expect(
      fuelCost({ input: 0, cacheWrite: 0, cacheRead: 0, output: 0 }, r),
    ).toBe(0);
    // 1M input = ₪30, 1M output = ₪150
    expect(
      fuelCost({ input: 1_000_000, cacheWrite: 0, cacheRead: 0, output: 0 }, r),
    ).toBe(3000);
    expect(
      fuelCost({ input: 0, cacheWrite: 0, cacheRead: 0, output: 1_000_000 }, r),
    ).toBe(15000);
    // cache reads are much cheaper than fresh input
    expect(
      fuelCost({ input: 0, cacheWrite: 0, cacheRead: 1_000_000, output: 0 }, r),
    ).toBe(150);
    // a tiny answer still costs at least one agora
    expect(
      fuelCost({ input: 10, cacheWrite: 0, cacheRead: 0, output: 5 }, r),
    ).toBe(1);
    expect(splitCharge(30, 100)).toEqual({ included: 30, wallet: 0 });
    expect(splitCharge(30, 10)).toEqual({ included: 10, wallet: 20 });
    expect(splitCharge(30, -5)).toEqual({ included: 0, wallet: 30 });
  });

  it("monthly fuel by plan, with an admin override; bad config falls back", () => {
    expect(monthlyIncluded("basic", {}, DEFAULT_FUEL)).toBe(0);
    expect(monthlyIncluded("pro", null, DEFAULT_FUEL)).toBe(2000);
    expect(monthlyIncluded("growth", {}, DEFAULT_FUEL)).toBe(8000);
    expect(
      monthlyIncluded(
        "basic",
        { assistant: { monthlyFuelAgorot: 500 } },
        DEFAULT_FUEL,
      ),
    ).toBe(500);
    expect(
      monthlyIncluded(
        "pro",
        { assistant: { monthlyFuelAgorot: -3 } },
        DEFAULT_FUEL,
      ),
    ).toBe(2000);
    expect(readFuelConfig(undefined)).toEqual(DEFAULT_FUEL);
    expect(readFuelConfig({ rates: { inputPerM: 1.5 } })).toEqual(DEFAULT_FUEL);
    expect(parseFuelRef("fuel:x:y")).toBeNull();
    const id = "00000000-0000-4000-8000-000000000000";
    expect(parseFuelRef(fuelRef(id, id))).toEqual({ storeId: id, topupId: id });
  });

  it("new-order Telegram message: what to prepare, where, and a link", () => {
    const base = {
      number: 7,
      totalAgorot: 6450,
      channel: "whatsapp",
      shippingMethod: "delivery",
      shippingAddress: { street: "הרצל 1", city: "חיפה" },
      notes: "",
      customerName: "דנה",
      items: [{ title: "חלה", qty: 3 }],
    };
    const t = orderNotice(base, "https://app.x/o/7");
    expect(t).toContain("הזמנה חדשה #7 · ₪64.50");
    expect(t).toContain("מוואטסאפ");
    expect(t).toContain("3 × חלה");
    expect(t).toContain("משלוח: הרצל 1, חיפה");
    expect(t).toContain("לקוח/ה: דנה");
    expect(t).not.toContain("הערות");
    expect(t.endsWith("https://app.x/o/7")).toBe(true);
    const many = orderNotice(
      {
        ...base,
        items: Array.from({ length: 20 }, (_, i) => ({
          title: `p${i}`,
          qty: 1,
        })),
      },
      "l",
    );
    expect(many).toContain("ועוד 5 פריטים");
    expect(many).not.toContain("p15");
  });

  it("is for owners and admins only", () => {
    expect(canUseAssistant("owner")).toBe(true);
    expect(canUseAssistant("admin")).toBe(true);
    expect(canUseAssistant("staff")).toBe(false);
  });

  it("recognizes approve / reject replies, and nothing longer", () => {
    expect(approvalCommand("אישור")).toBe("approve");
    expect(approvalCommand(" מאשר! ")).toBe("approve");
    expect(approvalCommand("ביטול")).toBe("reject");
    expect(approvalCommand("אישור אבל תשנה את המחיר")).toBeNull();
    expect(approvalCommand("מה המכירות?")).toBeNull();
  });

  it("finds a link code only in a message that is just the code", () => {
    expect(linkCodeIn("קישור 123456")).toBe("123456");
    expect(linkCodeIn("קישור: 004211")).toBe("004211");
    expect(linkCodeIn("link 999999")).toBe("999999");
    expect(linkCodeIn("קישור 12345")).toBeNull();
    expect(linkCodeIn("אני רוצה קישור 123456 לתשלום")).toBeNull();
  });

  it("collects draft ids from single and campaign results", () => {
    const ids = collectDraftIds({
      draft_id: "p",
      children: [{ draft_id: "c1" }, { draft_id: "c2", x: { y: 1 } }],
    });
    expect([...ids].sort()).toEqual(["c1", "c2", "p"]);
  });

  it("every store tool converts to a JSON schema for the model", () => {
    const tools = buildStoreTools({
      storeId: "00000000-0000-0000-0000-000000000000",
      scopes: ["read", "write"],
      via: "assistant",
      ref: "u",
    });
    expect(tools.length).toBeGreaterThan(25);
    for (const t of tools) {
      const s = z.toJSONSchema(z.object(t.input), {
        io: "input",
        unrepresentable: "any",
      }) as { type?: string };
      expect(s.type, t.name).toBe("object");
    }
    expect(tools.map((t) => t.name)).toContain("approve_draft"); // hidden from the model by the agent, not here
  });
});
