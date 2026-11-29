import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { rm } from "node:fs/promises";
import path from "node:path";
import {
  checkRemoteUrl,
  fetchRemoteImage,
  guardedLookup,
  isBlockedAddress,
  RemoteFetchError,
} from "@/lib/storage/remote";
import { importRemoteImages } from "@/lib/catalog/import-images";

const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof RemoteFetchError ? e.code : String(e);
  }
};

describe("SSRF protection for image import", () => {
  it("blocks private, loopback, link-local, metadata, CGNAT, multicast and v6 equivalents", () => {
    for (const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "255.255.255.255",
      "::1",
      "::",
      "fe80::1",
      "fc00::1",
      "fd12:3456::1",
      "::ffff:127.0.0.1",
      "::ffff:7f00:1",
      "64:ff9b::a00:1",
      "2002::1",
      "not-an-ip",
    ])
      expect(isBlockedAddress(ip), ip).toBe(true);
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700::1111"])
      expect(isBlockedAddress(ip), ip).toBe(false);
  });

  it("only plain https URLs to public hosts", () => {
    const bad = [
      "http://example.com/a.jpg",
      "ftp://example.com/a.jpg",
      "file:///etc/passwd",
      "https://user:pw@example.com/a.jpg",
      "https://example.com:8443/a.jpg",
      "https://127.0.0.1/a.jpg",
      "https://[::1]/a.jpg",
      "https://169.254.169.254/latest/meta-data",
      "https://localhost/a.jpg",
      "https://intranet/a.jpg",
      "not a url",
    ];
    for (const u of bad)
      expect(() => checkRemoteUrl(u), u).toThrow(RemoteFetchError);
    expect(checkRemoteUrl("https://cdn.example.com/x.png").hostname).toBe(
      "cdn.example.com",
    );
  });

  it("the socket lookup itself refuses private answers (DNS rebinding)", async () => {
    const lookup = guardedLookup((_h, cb) =>
      cb(null, [
        { address: "93.184.216.34", family: 4 },
        { address: "10.0.0.5", family: 4 },
      ]),
    );
    const err = await new Promise((resolve) =>
      lookup("evil.example", {}, (e) => resolve(e)),
    );
    expect(err).toBeInstanceOf(RemoteFetchError);
    const okAddr = await new Promise((resolve) =>
      guardedLookup((_h, cb) =>
        cb(null, [{ address: "93.184.216.34", family: 4 }]),
      )("good.example", {}, (_e, a) => resolve(a)),
    );
    expect(okAddr).toBe("93.184.216.34");
  });

  it("a public-looking hostname that resolves privately is never contacted", async () => {
    expect(
      await code(
        fetchRemoteImage("https://rebind.example/a.png", {
          resolver: (_h, cb) => cb(null, [{ address: "127.0.0.1", family: 4 }]),
        }),
      ),
    ).toBe("blocked_address");
  });

  it("import reports failures per image and keeps the good ones", async () => {
    const png = new Uint8Array(
      await sharp({
        create: { width: 8, height: 8, channels: 3, background: "#c80" },
      })
        .png()
        .toBuffer(),
    );
    const storeId = "00000000-0000-4000-8000-00000000abcd";
    const r = await importRemoteImages(
      storeId,
      [
        { url: "https://ok.example/a.png", alt: "תמונה" },
        { url: "https://bad.example/b.png", alt: "שבורה" },
      ],
      async (u) => {
        if (u.includes("bad"))
          throw new RemoteFetchError(
            "not_image",
            "הקובץ בכתובת אינו תמונה נתמכת",
          );
        return { bytes: png, kind: { ext: "png", mime: "image/png" } };
      },
    );
    expect(r.imported).toHaveLength(1);
    expect(r.imported[0].url).toMatch(
      new RegExp(`^/uploads/${storeId}/[0-9a-f]+\\.webp$`), // re-encoded on upload
    );
    expect(r.failed).toEqual([
      {
        source: "https://bad.example/b.png",
        error: "הקובץ בכתובת אינו תמונה נתמכת",
      },
    ]);
    await rm(path.join(process.cwd(), "public", "uploads", storeId), {
      recursive: true,
      force: true,
    });
  });
});
