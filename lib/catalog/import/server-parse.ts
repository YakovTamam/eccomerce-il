import Papa from "papaparse";
import type { Cell } from "./normalize";

/** Supplier files on the server: XLSX (a ZIP: starts with "PK") or CSV (UTF-8, else Windows-1255). */
export async function parseSpreadsheetBytes(
  bytes: Uint8Array,
): Promise<Cell[][]> {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const { readSheet } = await import("read-excel-file/node");
    return (await readSheet(Buffer.from(bytes))) as Cell[][];
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true })
      .decode(bytes)
      .replace(/^\uFEFF/, "");
  } catch {
    text = new TextDecoder("windows-1255").decode(bytes);
  }
  if (/^\s*</.test(text))
    throw new Error("הכתובת מחזירה דף אינטרנט ולא קובץ CSV/XLSX");
  return Papa.parse<string[]>(text, { skipEmptyLines: "greedy" }).data;
}
