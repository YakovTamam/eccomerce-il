import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  approvalCommand,
  assistantMonthlyLimit,
  canUseAssistant,
  linkCodeIn,
} from "@/lib/assistant/quota";
import { collectDraftIds } from "@/lib/assistant/agent";
import { buildStoreTools } from "@/lib/mcp/server";

describe("in-house assistant (pure)", () => {
  it("limits by plan, with an admin override", () => {
    expect(assistantMonthlyLimit("basic", {})).toBe(0);
    expect(assistantMonthlyLimit("pro", {})).toBe(500);
    expect(assistantMonthlyLimit("growth", null)).toBe(2000);
    expect(
      assistantMonthlyLimit("basic", { assistant: { monthlyLimit: 50 } }),
    ).toBe(50);
    expect(
      assistantMonthlyLimit("pro", { assistant: { monthlyLimit: null } }),
    ).toBe(500);
    expect(
      assistantMonthlyLimit("pro", { assistant: { monthlyLimit: -3 } }),
    ).toBe(500);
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
