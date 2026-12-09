import { readFile } from "node:fs/promises";
import path from "node:path";

/** Heebo (OFL) bundled in assets/fonts: next/og needs a TTF with Hebrew glyphs. Read at build time. */
export async function heebo(weight: 500 | 800) {
  const file = weight === 800 ? "Heebo-ExtraBold.ttf" : "Heebo-Medium.ttf";
  const data = await readFile(path.join(process.cwd(), "assets/fonts", file));
  return { name: "Heebo", data, weight, style: "normal" as const };
}
