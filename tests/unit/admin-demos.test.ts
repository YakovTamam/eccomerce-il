import { promises as fs } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIVATE_DEMOS, PUBLIC_DEMOS, readDemoFile } from "@/lib/admin/demos";

describe("private demo sites", () => {
  it("serves every private site's page and cover with the right type", async () => {
    for (const d of PRIVATE_DEMOS) {
      expect((await readDemoFile([d.id, "index.html"]))?.type).toMatch(
        "text/html",
      );
      expect((await readDemoFile([d.id, "cover.jpg"]))?.type).toBe(
        "image/jpeg",
      );
      if (d.extra)
        expect(await readDemoFile([d.id, d.extra.file])).not.toBeNull();
    }
    expect(
      (await readDemoFile(["the-cover-hall", "lite", "bolide.glb"]))?.type,
    ).toBe("model/gltf-binary");
  });

  it("refuses anything outside the listed sites", async () => {
    for (const p of [
      ["the-house"],
      ["the-house", ".."],
      ["the-house", "..", "..", "package.json"],
      ["the-house", "../../../package.json"],
      ["..", "demos", "the-house", "index.html"],
      ["other", "index.html"],
      ["the-house", ".env"],
      ["the-house", "missing.jpg"],
      ["the-house", "i"],
      "the-house/index.html",
    ])
      expect(await readDemoFile(p)).toBeNull();
  });

  it("keeps private sites out of public/ and public covers in it", async () => {
    const open = await fs.readdir(path.join(process.cwd(), "public", "demo"));
    for (const d of PRIVATE_DEMOS) expect(open).not.toContain(d.id);
    for (const d of PUBLIC_DEMOS)
      await expect(
        fs.access(path.join("public", "demo", d.id, "og.jpg")),
      ).resolves.toBeUndefined();
  });

  it("loads nothing from other hosts (our CSP would block it)", async () => {
    for (const d of PRIVATE_DEMOS) {
      const html = await fs.readFile(
        path.join("private", "demos", d.id, "index.html"),
        "utf8",
      );
      expect(html).not.toMatch(/(?:src|href)="https?:|url\(https?:/);
    }
  });
});
