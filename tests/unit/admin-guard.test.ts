import { promises as fs } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Next renders a page alongside its layout: with a guard in the layout alone, a signed-out visitor
// still received the page's content (store names, owners' e-mails) in the HTML.
describe("platform admin guard", () => {
  it("is called by every admin page and route itself, before anything else", async () => {
    const roots = ["app/%5Fdashboard/admin", "app/api/admin"];
    const files = (
      await Promise.all(
        roots.map(async (r) =>
          (await fs.readdir(r, { recursive: true })).map((f) =>
            path.join(r, f),
          ),
        ),
      )
    )
      .flat()
      .filter((f) => /(?:page\.tsx|route\.ts)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      const src = await fs.readFile(f, "utf8");
      const body = src.slice(
        src.search(
          /export (?:default async function|async function (?:GET|POST))\b/,
        ),
      );
      const guard = body.indexOf("await requirePlatformAdmin()");
      expect(guard, f).toBeGreaterThan(-1);
      const firstAwait = body.indexOf("await ");
      expect(firstAwait, f).toBe(guard);
    }
  });
});
