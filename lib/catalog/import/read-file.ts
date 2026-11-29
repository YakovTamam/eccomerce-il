"use client";

import Papa from "papaparse";
import { unzipSync } from "fflate";
import type { Cell } from "./normalize";

/** Hebrew CSVs saved by Excel are often Windows-1255, not UTF-8. */
function decode(buf: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(buf)
      .replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1255").decode(buf);
  }
}

/** First sheet of an .xlsx, or a .csv/.txt, as rows of cells (row 0 = header). */
export async function readSpreadsheet(file: File): Promise<Cell[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    return (await readSheet(file)) as Cell[][];
  }
  if (name.endsWith(".csv") || name.endsWith(".txt")) {
    const parsed = Papa.parse<string[]>(decode(await file.arrayBuffer()), {
      skipEmptyLines: "greedy",
    });
    return parsed.data;
  }
  if (name.endsWith(".xls"))
    throw new Error("קובץ XLS ישן: שמרו אותו מאקסל כ-XLSX או CSV ונסו שוב");
  throw new Error("נא לבחור קובץ XLSX או CSV");
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;

/**
 * Images from a ZIP, keyed by the file name without extension and without a trailing
 * "_2" (so "CEM-25.jpg" and "CEM-25_2.jpg" both belong to SKU CEM-25), lower-case.
 */
export async function readImageZip(file: File) {
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) =>
      IMAGE_EXT.test(f.name) &&
      !f.name.startsWith("__MACOSX") &&
      f.originalSize < 15_000_000,
  });
  const byKey = new Map<string, { name: string; bytes: Uint8Array }[]>();
  for (const [path, bytes] of Object.entries(files)) {
    const base = path.split("/").pop()!.replace(IMAGE_EXT, "");
    const keys = new Set([
      base.toLowerCase(),
      base.replace(/_\d{1,2}$/, "").toLowerCase(),
    ]);
    for (const k of keys) {
      const list = byKey.get(k) ?? [];
      list.push({ name: path.split("/").pop()!, bytes });
      byKey.set(k, list);
    }
  }
  for (const list of byKey.values())
    list.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  return byKey;
}
