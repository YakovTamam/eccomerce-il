import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// ADR 0026: custom domains are managed only from the platform admin panel.
describe("custom domains are admin-only", () => {
  it("has no merchant-callable domain server actions", () => {
    expect(
      existsSync("app/%5Fdashboard/stores/[storeId]/domain-actions.ts"),
    ).toBe(false);
    const page = readFileSync(
      "app/%5Fdashboard/stores/[storeId]/domain/page.tsx",
      "utf8",
    );
    expect(page).not.toMatch(/<form|Action\b|"use server"/);
  });

  it("guards every admin domain action with requirePlatformAdmin", () => {
    const src = readFileSync("app/%5Fdashboard/admin/actions.ts", "utf8");
    expect(src).toMatch(/checkDomainAction[\s\S]*?requirePlatformAdmin\(\)/);
    expect(src).toMatch(/addDomainAction[\s\S]*?requirePlatformAdmin\(\)/);
    expect(src).toMatch(/function domainOp[\s\S]*?requirePlatformAdmin\(\)/);
  });
});
