import { describe, expect, it } from "vitest";
import { parseFounderTasks } from "@/lib/admin/team";

describe("parseFounderTasks", () => {
  it("reads top-level checkboxes only", () => {
    const md = [
      "- [x] **1. done** `x`",
      "  - [ ] sub step",
      "- [ ] **2. open**",
      "text",
    ].join("\n");
    expect(parseFounderTasks(md)).toEqual([
      { done: true, text: "1. done x" },
      { done: false, text: "2. open" },
    ]);
  });
});

import { appOrigin } from "@/lib/payments";
describe("appOrigin", () => {
  it("prefers APP_URL", () => {
    expect(appOrigin({ APP_URL: "https://app.x.com/y" })).toBe(
      "https://app.x.com",
    );
  });
  it("derives from ROOT_DOMAIN in production, never localhost", () => {
    expect(appOrigin({ NODE_ENV: "production", ROOT_DOMAIN: "x.com" })).toBe(
      "https://app.x.com",
    );
    expect(appOrigin({ NODE_ENV: "production" })).toBe(
      "https://app.xn--4dbklvp7aj.xn--4dbrk0ce",
    );
  });
  it("uses localhost in dev", () => {
    expect(appOrigin({})).toBe("http://app.localhost:3000");
  });
});
