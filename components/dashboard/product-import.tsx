"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  appendImportItemsAction,
  createImportAction,
  runImportStepAction,
  startImportAction,
} from "@/app/%5Fdashboard/stores/[storeId]/products/import-actions";
import {
  guessMapping,
  IMPORT_FIELDS,
  type FieldKey,
  type Mapping,
} from "@/lib/catalog/import/columns";
import {
  normalizeRows,
  type Cell,
  type ImportGroup,
} from "@/lib/catalog/import/normalize";
import { readImageZip, readSpreadsheet } from "@/lib/catalog/import/read-file";

type Progress = Awaited<ReturnType<typeof runImportStepAction>>;
const btn =
  "rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white disabled:opacity-60";
const sel = "rounded-md border border-neutral-400 px-2 py-1.5";
const fmt = (n: number) => n.toLocaleString("he-IL");

/** Groups → chunks under the server-action body limit (~1MB). */
function chunks(groups: ImportGroup[]) {
  const out: ImportGroup[][] = [];
  let cur: ImportGroup[] = [];
  let size = 0;
  for (const g of groups) {
    const s = JSON.stringify(g).length;
    if (cur.length && (cur.length >= 400 || size + s > 600_000)) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(g);
    size += s;
  }
  if (cur.length) out.push(cur);
  return out;
}

export function ProductImport({ storeId }: { storeId: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<Cell[][] | null>(null);
  const [fileName, setFileName] = useState("");
  const [zip, setZip] = useState<File | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [opts, setOpts] = useState({
    createNew: true,
    updateDetails: false,
    publish: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<
    "pick" | "map" | "upload" | "run" | "done"
  >("pick");
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<Progress>(null);
  const stop = useRef(false);

  const header = useMemo(
    () => (rows?.[0] ?? []).map((h) => String(h ?? "")),
    [rows],
  );
  const preview = useMemo(
    () => (rows ? normalizeRows(rows, mapping) : null),
    [rows, mapping],
  );

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      const r = await readSpreadsheet(f);
      if (r.length < 2)
        throw new Error("הקובץ ריק או שאין בו שורות מתחת לכותרות");
      setRows(r);
      setFileName(f.name);
      setMapping(guessMapping(r[0].map((h) => String(h ?? ""))));
      setPhase("map");
    } catch (e) {
      setError(e instanceof Error ? e.message : "לא הצלחנו לקרוא את הקובץ");
    }
  }

  /** Uploads ZIP images matched by SKU / product group and puts their URLs first on each product. */
  async function attachZipImages(groups: ImportGroup[]) {
    if (!zip) return 0;
    setNote("קורא את קובץ התמונות...");
    const byKey = await readImageZip(zip);
    const jobs: {
      g: ImportGroup;
      files: { name: string; bytes: Uint8Array }[];
    }[] = [];
    for (const g of groups) {
      const keys = [
        ...g.variants.map((v) => v.sku?.toLowerCase()),
        g.key,
      ].filter(Boolean) as string[];
      const files = keys.flatMap((k) => byKey.get(k) ?? []);
      const uniq = [...new Map(files.map((f) => [f.name, f])).values()].slice(
        0,
        10,
      );
      if (uniq.length) jobs.push({ g, files: uniq });
    }
    let done = 0;
    const total = jobs.reduce((n, j) => n + j.files.length, 0);
    const queue = [...jobs];
    async function worker() {
      for (let j = queue.shift(); j; j = queue.shift()) {
        const urls: string[] = [];
        for (const f of j.files) {
          const fd = new FormData();
          fd.set("storeId", storeId);
          fd.set("file", new File([f.bytes as BlobPart], f.name));
          const res = await fetch("/api/uploads", { method: "POST", body: fd });
          if (res.ok) urls.push((await res.json()).url);
          setNote(`מעלה תמונות: ${fmt(++done)} מתוך ${fmt(total)}`);
        }
        j.g.imageUrls = [
          ...urls,
          ...j.g.imageUrls.filter((u) => !urls.includes(u)),
        ].slice(0, 10);
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
    return jobs.length;
  }

  async function start() {
    if (!preview || preview.groups.length === 0) return;
    setError(null);
    stop.current = false;
    setPhase("upload");
    try {
      const groups = structuredClone(preview.groups);
      await attachZipImages(groups);
      setNote("שולח את המוצרים...");
      const c = await createImportAction(storeId, fileName, opts);
      if (!c.ok) throw new Error(c.error);
      const parts = chunks(groups);
      for (const [i, part] of parts.entries()) {
        setNote(`שולח את המוצרים... ${i + 1}/${parts.length}`);
        const a = await appendImportItemsAction(storeId, c.data, part);
        if (!a.ok) throw new Error(a.error);
      }
      const s = await startImportAction(storeId, c.data);
      if (!s.ok) throw new Error(s.error);
      setPhase("run");
      let p: Progress = null;
      do {
        p = await runImportStepAction(storeId, c.data);
        setProgress(p);
      } while (p?.more && !stop.current);
      setPhase("done");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "הייבוא נכשל");
      setPhase("map");
    }
  }

  function downloadProblems() {
    if (!progress?.problems.length) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      'שורות,מק"ט,מוצר,בעיה',
      ...progress.problems.map((p) =>
        [p.rows.join(" "), p.sku, p.title, p.error].map(esc).join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "import-problems.csv";
    a.click();
  }

  return (
    <div className="flex flex-col gap-6">
      {(phase === "pick" || phase === "map") && (
        <section
          aria-labelledby="f-h"
          className="flex max-w-3xl flex-col gap-3"
        >
          <h2 id="f-h" className="text-xl font-semibold">
            1. קובץ המוצרים
          </h2>
          <p>
            קובץ אקסל (XLSX) או CSV, שורה לכל מוצר או אפשרות. אפשר את הקובץ שכבר
            יש לכם מהספק או ממערכת המלאי, ואפשר להתחיל מ
            <a
              href="/templates/products-template.csv"
              className="underline"
              download
            >
              קובץ התבנית
            </a>
            .
          </p>
          <label className="flex flex-col gap-1">
            קובץ מוצרים
            <input
              type="file"
              accept=".xlsx,.csv,.txt"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          <label className="flex flex-col gap-1">
            תמונות בקובץ ZIP (לא חובה)
            <input
              type="file"
              accept=".zip"
              onChange={(e) => setZip(e.target.files?.[0] ?? null)}
              aria-describedby="zip-help"
            />
            <span id="zip-help" className="text-sm text-neutral-700">
              שם כל תמונה הוא המק״ט, למשל CEM-25.jpg. לכמה תמונות: CEM-25_2.jpg,
              CEM-25_3.jpg.
            </span>
          </label>
        </section>
      )}

      {phase === "map" && rows && preview && (
        <>
          <section
            aria-labelledby="m-h"
            className="flex max-w-4xl flex-col gap-3"
          >
            <h2 id="m-h" className="text-xl font-semibold">
              2. התאמת עמודות
            </h2>
            <p>זיהינו את העמודות אוטומטית. בדקו ותקנו אם צריך.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {IMPORT_FIELDS.map((f) => (
                <label key={f.key} className="flex flex-col gap-1">
                  <span>
                    {f.label}
                    {f.hint && (
                      <span className="text-sm text-neutral-600">
                        {" "}
                        · {f.hint}
                      </span>
                    )}
                  </span>
                  <select
                    className={sel}
                    value={mapping[f.key] ?? ""}
                    onChange={(e) =>
                      setMapping((m) => {
                        const next = { ...m };
                        if (e.target.value === "")
                          delete next[f.key as FieldKey];
                        else next[f.key as FieldKey] = Number(e.target.value);
                        return next;
                      })
                    }
                  >
                    <option value="">— לא בקובץ —</option>
                    {header.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `עמודה ${i + 1}`}
                        {rows[1]?.[i] != null && rows[1][i] !== ""
                          ? ` (למשל: ${String(rows[1][i]).slice(0, 30)})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="o-h"
            className="flex max-w-3xl flex-col gap-2"
          >
            <h2 id="o-h" className="text-xl font-semibold">
              3. אפשרויות
            </h2>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={opts.createNew}
                onChange={(e) =>
                  setOpts({ ...opts, createNew: e.target.checked })
                }
              />
              ליצור מוצרים חדשים (מק״ט שלא קיים בחנות)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={opts.updateDetails}
                onChange={(e) =>
                  setOpts({ ...opts, updateDetails: e.target.checked })
                }
              />
              במוצרים קיימים לעדכן גם שם, תיאור, קטגוריה ותמונות (מחיר ומלאי
              מתעדכנים תמיד)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={opts.publish}
                onChange={(e) =>
                  setOpts({ ...opts, publish: e.target.checked })
                }
              />
              לפרסם מיד מוצרים חדשים שיש להם תמונה (אחרת הם נשמרים כטיוטה)
            </label>
          </section>

          <section
            aria-labelledby="p-h"
            className="flex max-w-4xl flex-col gap-3"
          >
            <h2 id="p-h" className="text-xl font-semibold">
              4. בדיקה לפני ייבוא
            </h2>
            {mapping.title === undefined && mapping.sku === undefined ? (
              <p role="alert" className="text-red-700">
                צריך לבחור לפחות עמודת שם מוצר או מק״ט.
              </p>
            ) : (
              <>
                <p role="status">
                  {fmt(preview.rows)} שורות →{" "}
                  <strong>{fmt(preview.groups.length)} מוצרים</strong> (
                  {fmt(
                    preview.groups.reduce((n, g) => n + g.variants.length, 0),
                  )}{" "}
                  אפשרויות)
                  {preview.errors.length > 0 && (
                    <>
                      {" "}
                      ·{" "}
                      <span className="text-red-700">
                        {fmt(preview.errors.length)} שורות עם בעיה
                      </span>
                    </>
                  )}
                </p>
                {preview.withoutSku > 0 && (
                  <p className="text-amber-900">
                    {fmt(preview.withoutSku)} שורות בלי מק״ט: הן ייווצרו כמוצרים
                    חדשים בכל ייבוא, ולא יעודכנו בייבוא הבא.
                  </p>
                )}
                {preview.errors.length > 0 && (
                  <ul className="max-h-40 list-disc overflow-auto ps-6 text-sm text-red-800">
                    {preview.errors.slice(0, 50).map((e, i) => (
                      <li key={i}>
                        שורה {e.row}: {e.message}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-start text-sm">
                    <caption className="sr-only">
                      תצוגה מקדימה של המוצרים הראשונים
                    </caption>
                    <thead>
                      <tr className="border-b border-neutral-400">
                        <th scope="col" className="p-2 text-start">
                          מוצר
                        </th>
                        <th scope="col" className="p-2 text-start">
                          מק״ט
                        </th>
                        <th scope="col" className="p-2 text-start">
                          מחיר
                        </th>
                        <th scope="col" className="p-2 text-start">
                          מלאי
                        </th>
                        <th scope="col" className="p-2 text-start">
                          קטגוריה
                        </th>
                        <th scope="col" className="p-2 text-start">
                          תמונות
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.groups.slice(0, 8).flatMap((g) =>
                        g.variants.map((v, i) => (
                          <tr
                            key={g.key + v.row}
                            className="border-b border-neutral-200"
                          >
                            <td className="p-2">
                              {i === 0 ? (
                                g.title
                              ) : (
                                <span className="text-neutral-600">
                                  ↳ {v.title}
                                </span>
                              )}
                              {i === 0 && g.variants.length > 1
                                ? ` · ${v.title}`
                                : ""}
                            </td>
                            <td className="p-2" dir="ltr">
                              {v.sku ?? "—"}
                            </td>
                            <td className="p-2">
                              {v.priceAgorot === null
                                ? "—"
                                : `₪${(v.priceAgorot / 100).toFixed(2)}`}
                            </td>
                            <td className="p-2">{v.stockQty ?? "—"}</td>
                            <td className="p-2">
                              {i === 0 ? (g.category ?? "—") : ""}
                            </td>
                            <td className="p-2">
                              {i === 0 ? g.imageUrls.length : ""}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
                <button
                  className={`${btn} self-start`}
                  onClick={start}
                  disabled={preview.groups.length === 0}
                >
                  ייבוא {fmt(preview.groups.length)} מוצרים
                </button>
              </>
            )}
          </section>
        </>
      )}

      {(phase === "upload" || phase === "run") && (
        <section
          aria-labelledby="r-h"
          className="flex max-w-2xl flex-col gap-3"
        >
          <h2 id="r-h" className="text-xl font-semibold">
            מייבא...
          </h2>
          {phase === "upload" ? (
            <p role="status">{note}</p>
          ) : (
            <>
              <p role="status">
                {fmt(progress?.processed ?? 0)} מתוך {fmt(progress?.total ?? 0)}{" "}
                מוצרים
              </p>
              <progress
                className="w-full"
                max={progress?.total || 1}
                value={progress?.processed ?? 0}
                aria-label="התקדמות הייבוא"
              />
              <p className="text-sm text-neutral-700">
                אפשר לסגור את הדף: הייבוא ימשיך ברקע ויופיע ברשימת הייבואים.
              </p>
              <button
                type="button"
                className="self-start underline"
                onClick={() => (stop.current = true)}
              >
                להפסיק לעקוב (הייבוא ממשיך ברקע)
              </button>
            </>
          )}
        </section>
      )}

      {phase === "done" && progress && (
        <section
          aria-labelledby="d-h"
          className="flex max-w-3xl flex-col gap-3"
        >
          <h2 id="d-h" className="text-xl font-semibold">
            {progress.more ? "הייבוא ממשיך ברקע" : "הייבוא הסתיים"}
          </h2>
          <p role="status">
            נוצרו {fmt(progress.created)} · עודכנו {fmt(progress.updated)} · לא
            יובאו {fmt(progress.failed)}
          </p>
          {preview && preview.errors.length > 0 && (
            <p className="text-amber-900">
              ועוד {fmt(preview.errors.length)} שורות שלא נשלחו בגלל בעיות בקובץ
              (פירוט בבדיקה לפני הייבוא).
            </p>
          )}
          {progress.problems.length > 0 && (
            <>
              <ul className="max-h-60 list-disc overflow-auto ps-6 text-sm">
                {progress.problems.slice(0, 100).map((p, i) => (
                  <li key={i}>
                    שורה {p.rows.join(", ")}
                    {p.sku ? ` (${p.sku})` : ""}: {p.error}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="self-start underline"
                onClick={downloadProblems}
              >
                הורדת רשימת הבעיות (CSV)
              </button>
            </>
          )}
          <a
            href={`/stores/${storeId}/products`}
            className={`${btn} self-start`}
          >
            למוצרים
          </a>
        </section>
      )}

      {error && (
        <p role="alert" className="max-w-3xl text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
