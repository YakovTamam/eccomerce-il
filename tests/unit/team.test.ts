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
