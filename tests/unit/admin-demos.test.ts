import { promises as fs } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRIVATE_DEMOS, PUBLIC_DEMOS, readDemoFile } from "@/lib/admin/demos";

/**
 * Every folder in ops/marketing/visuals is either a concept site on /admin/demos or not a site, with the reason.
 * A new folder fails this test until someone decides (ops/reports/dev/2026-12-31-demos-review.md).
 */
const SITES: Record<string, string[]> = {
  "2026-12-28-kasefet-watches": ["the-safe"],
  "2026-12-28-shaot-perfume": ["shaot"], // the newer "Sense" waits: real brands, public repo
  "2026-12-28-shutter-rail": ["darom"],
  "2026-12-28-the-cover-cars": ["the-cover", "the-cover-hall"],
  "2026-12-28-the-house": ["the-house"],
  "2027-01-01-the-velvet": ["the-velvet"],
  "2026-12-30-arena-tickets": ["tickets"],
  "2026-12-30-sakura-knives": ["sakura"],
  "2026-12-31-kaluy-coffee": ["kaluy"],
  "2026-12-31-tishim-pizza": ["tishim"],
  "2027-01-01-magash-bakery": ["magash"],
  "2027-01-01-names-gelato": ["names"],
  "2027-01-01-chalon-plants": ["chalon"],
  "2027-01-01-rega-watch": ["rega"],
  "2027-01-01-bis-sushi": ["bis"],
  "2027-01-01-tzatz-toys": ["tzatz"],
  "2027-01-02-perek-books": ["perek"],
  "2027-01-02-givol-flowers": ["givol"],
  "2027-01-02-davsha-bikes": ["davsha"],
  "2027-01-02-kubia-chocolate": ["kubia"],
  "2027-01-02-sinvur-sunglasses": ["sinvur"],
  "2027-01-02-gavan-lipstick": ["gavan"],
  "2027-01-02-sense-perfume": ["sense"],
  "2027-01-02-ptil-candles": ["ptil"],
  "2027-01-02-lgima-wine": ["lgima"],
  "2027-01-01-kis-bags": ["kis"],
};
const NOT_LISTED: Record<string, string> = {
  "2026-12-28-the-velvet": "first sketch, replaced by the site of 2027-01-01",
  "2026-12-24-fb-entrepreneurs": "post",
  "2026-12-26-ig-brand": "posts",
  "2026-12-26-ig-brand-clothing": "posts",
  "2026-12-26-ig-reel-7-employees": "video",
  "2026-12-26-ig-reels": "videos",
  "2026-12-27-ad-screen-to-screen": "video",
  "2026-12-27-ad-screen-to-screen-male": "video",
  "2026-12-29-real-shop": "3D characters",
  "2026-12-30-gamer-set": "video set",
  "2026-12-31-30-sites": "videos of the series",
};

describe("private demo sites", () => {
  it("lists every concept site we built", async () => {
    const dirs = (
      await fs.readdir("ops/marketing/visuals", { withFileTypes: true })
    )
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(
      dirs.filter((d) => !SITES[d] && !NOT_LISTED[d]),
      "new folder: add the site to /admin/demos, or say here why not",
    ).toEqual([]);
    const listed = [...PRIVATE_DEMOS, ...PUBLIC_DEMOS].map((d) => d.id);
    expect(Object.values(SITES).flat().sort()).toEqual(listed.sort());
  });

  it("keeps every file small enough for the host to answer", async () => {
    const files = await fs.readdir("private/demos", {
      recursive: true,
      withFileTypes: true,
    });
    for (const f of files)
      if (f.isFile())
        expect(
          (await fs.stat(path.join(f.parentPath, f.name))).size,
          f.name,
        ).toBeLessThan(4_500_000);
  });

  it("leaves room in the function that serves the light sites", async () => {
    const view = "app/%5Fdashboard/admin/demos/view"; // a site with a folder here has a function of its own
    const own = await fs.readdir(view);
    let bytes = 0;
    for (const f of await fs.readdir("private/demos", {
      recursive: true,
      withFileTypes: true,
    }))
      if (
        f.isFile() &&
        !own.some((id) => `${f.parentPath}/`.startsWith(`private/demos/${id}/`))
      )
        bytes += (await fs.stat(path.join(f.parentPath, f.name))).size;
    expect(own).toContain("the-house");
    expect(bytes, "move a heavy site to its own route (ADR 0042)").toBeLessThan(
      200_000_000,
    );
  });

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
    expect(
      (await readDemoFile(["kaluy", "turn", "t_home_a00.avif"]))?.type,
    ).toBe("image/avif");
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
