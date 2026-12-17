"use client";

import { useActionState, useState } from "react";
import {
  savePageAction,
  type PageFormState,
} from "@/app/%5Fdashboard/stores/[storeId]/page-actions";
import {
  BLOCK_LABELS,
  BLOCK_TYPES,
  FEATURE_ICONS,
  FEATURE_ICON_LABELS,
  WEEKDAYS_HE,
  type BlockType,
} from "@/lib/blocks/schemas";

/* Loose editing model (all strings); normalised + validated by Zod on the server. */
type ArchiveRow = {
  number: string;
  title: string;
  date: string;
  note: string;
  href: string | null;
  image: Img | null;
};
type FitRow = {
  image: Img | null;
  name: string;
  height: string;
  size: string;
  note: string;
  href: string | null;
};
type Img = { url: string; alt: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EBlock = { id: string; type: BlockType } & Record<string, any>;
type Slide = {
  image: Img;
  heading: string;
  subheading: string;
  cta: { label: string; href: string } | null;
};
type Spot = { productId: string; x: number | string; y: number | string };
type Ctx = {
  storeId: string;
  products: { id: string; title: string }[];
  categories: { id: string; name: string }[];
};

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

export function newBlock(type: BlockType): EBlock {
  const id = crypto.randomUUID();
  switch (type) {
    case "order_deadline":
      return {
        id,
        type,
        eyebrow: "",
        heading: "ההזמנות לשישי נסגרות בעוד",
        body: "",
        day: 4,
        time: "20:00",
        closedHours: 0,
        closedText: "",
        cta: { label: "", href: "" },
      };
    case "drop_countdown": {
      // default: a week from today at 20:00 (Israel time is what the owner types)
      const d = new Date(Date.now() + 7 * 86_400_000);
      const p2 = (n: number) => String(n).padStart(2, "0");
      return {
        id,
        type,
        eyebrow: "",
        heading: "הדרופ הבא עולה בעוד",
        body: "",
        at: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T20:00`,
        liveHeading: "הדרופ באוויר",
        liveBody: "",
        cta: { label: "", href: "" },
      };
    }
    case "marquee":
      return { id, type, items: [""], tone: "brand" };
    case "drop_archive":
      return {
        id,
        type,
        eyebrow: "",
        heading: "",
        items: [
          { number: "", title: "", date: "", note: "", href: "", image: null },
        ],
      };
    case "store_visit": {
      const day = { open: "10:00", close: "19:00" };
      return {
        id,
        type,
        eyebrow: "",
        heading: "בואו לבקר",
        body: "",
        image: null,
        address: "",
        mapUrl: "",
        // Sunday–Thursday 10–19, Friday 9–14, Saturday closed
        hours: [
          day,
          day,
          day,
          day,
          day,
          { open: "09:00", close: "14:00" },
          null,
        ],
        note: "",
        whatsapp: { label: "לתיאום ביקור בוואטסאפ", phone: "", message: "" },
      };
    }
    case "fit_guide":
      return {
        id,
        type,
        eyebrow: "",
        heading: "איך זה יושב",
        intro: "",
        items: [],
      };
    case "process_timeline":
      return {
        id,
        type,
        eyebrow: "",
        heading: "",
        intro: "",
        steps: [
          { time: "", title: "", text: "", image: null },
          { time: "", title: "", text: "", image: null },
        ],
      };
    case "hero":
      return {
        id,
        type,
        heading: "",
        subheading: "",
        image: null,
        cta: { label: "", href: "" },
      };
    case "hero_carousel":
      return { id, type, interval: 6, slides: [] };
    case "editorial_hero":
      return {
        id,
        type,
        eyebrow: "",
        heading: "",
        subheading: "",
        image: null,
        focalX: 50,
        textTone: "light",
        cta: { label: "", href: "" },
        secondaryCta: { label: "", href: "" },
      };
    case "statement":
      return { id, type, eyebrow: "", text: "", cta: { label: "", href: "" } };
    case "lookbook":
      return { id, type, eyebrow: "", heading: "", image: null, hotspots: [] };
    case "mosaic":
      return {
        id,
        type,
        eyebrow: "",
        heading: "",
        body: "",
        images: [],
        cta: { label: "", href: "" },
      };
    case "product_tabs":
      return {
        id,
        type,
        heading: "המוצרים החמים",
        limit: 8,
        tabs: [{ label: "הכל", categoryId: null }],
      };
    case "category_tiles":
      return { id, type, heading: "", items: [] };
    case "image_text":
      return {
        id,
        type,
        eyebrow: "",
        heading: "",
        body: "",
        image: null,
        imageSide: "start",
        cta: { label: "", href: "" },
      };
    case "features":
      return {
        id,
        type,
        items: [{ icon: "truck", title: "", text: "" }],
      };
    case "rich_text":
      return { id, type, markdown: "" };
    case "image":
      return { id, type, url: "", alt: "", caption: "" };
    case "gallery":
      return { id, type, images: [] };
    case "product_grid":
      return { id, type, heading: "", source: { by: "all" }, limit: 8 };
    case "featured_product":
      return { id, type, productId: "" };
    case "banner":
      return { id, type, text: "", cta: { label: "", href: "" }, endsAt: "" };
    case "testimonials":
      return { id, type, items: [{ quote: "", author: "" }] };
    case "faq":
      return { id, type, items: [{ question: "", answer: "" }] };
    case "cta_whatsapp":
      return { id, type, label: "להזמנה בוואטסאפ", phone: "", message: "" };
    case "contact":
      return {
        id,
        type,
        heading: "יצירת קשר",
        phone: "",
        email: "",
        address: "",
        hours: "",
      };
    case "spacer":
      return { id, type, size: "md" };
  }
}

/** Editing model → API shape (empty optional groups become null). */
export function normalizeBlock(b: EBlock): unknown {
  const cta = (c: { label?: string; href?: string } | null | undefined) =>
    c && (c.label?.trim() || c.href?.trim())
      ? { label: c.label ?? "", href: c.href ?? "" }
      : null;
  const img = (i: Img | null | undefined) =>
    i && i.url ? { url: i.url, alt: i.alt } : null;
  const nn = (s?: string) => (s && s.trim() ? s.trim() : null);
  switch (b.type) {
    case "order_deadline":
      return {
        ...b,
        day: Number(b.day),
        closedHours: Number(b.closedHours) || 0,
        cta: cta(b.cta),
      };
    case "drop_countdown":
      return { ...b, cta: cta(b.cta) };
    case "marquee":
      return {
        ...b,
        items: (b.items as string[]).map((t) => t.trim()).filter(Boolean),
      };
    case "drop_archive":
      return {
        ...b,
        items: (b.items as ArchiveRow[]).map((it) => ({
          ...it,
          href: nn(it.href ?? undefined),
          image: img(it.image),
        })),
      };
    case "store_visit":
      return {
        ...b,
        image: img(b.image),
        mapUrl: nn(b.mapUrl ?? undefined),
        whatsapp: b.whatsapp?.phone?.trim()
          ? { ...b.whatsapp, phone: b.whatsapp.phone.trim() }
          : null,
      };
    case "fit_guide":
      return {
        ...b,
        items: (b.items as FitRow[]).map((it) => ({
          ...it,
          href: nn(it.href ?? undefined),
          image: img(it.image),
        })),
      };
    case "process_timeline":
      return {
        ...b,
        steps: (
          b.steps as {
            time: string;
            title: string;
            text: string;
            image: Img | null;
          }[]
        ).map((st) => ({ ...st, image: img(st.image) })),
      };
    case "hero":
      return { ...b, image: img(b.image), cta: cta(b.cta) };
    case "banner":
      return {
        ...b,
        cta: cta(b.cta),
        endsAt: b.endsAt ? new Date(b.endsAt).toISOString() : null,
      };
    case "contact":
      return { ...b, phone: nn(b.phone), email: nn(b.email) };
    case "product_grid":
    case "product_tabs":
      return { ...b, limit: Number(b.limit) };
    case "hero_carousel":
      return {
        ...b,
        interval: Number(b.interval),
        slides: (b.slides as Slide[]).map((s) => ({ ...s, cta: cta(s.cta) })),
      };
    case "image_text":
    case "statement":
    case "mosaic":
      return { ...b, cta: cta(b.cta) };
    case "editorial_hero":
      return {
        ...b,
        focalX: Number(b.focalX),
        cta: cta(b.cta),
        secondaryCta: cta(b.secondaryCta),
      };
    case "lookbook":
      return {
        ...b,
        hotspots: (b.hotspots as Spot[]).map((h) => ({
          productId: h.productId,
          x: Number(h.x),
          y: Number(h.y),
        })),
      };
    default:
      return b;
  }
}

export type PageEditorValues = {
  title: string;
  seoTitle: string;
  seoDescription: string;
  blocks: EBlock[];
};

export function PageEditor({
  ctx,
  pageId,
  initial,
}: {
  ctx: Ctx;
  pageId: string;
  initial: PageEditorValues;
}) {
  const [state, action, pending] = useActionState<PageFormState, FormData>(
    savePageAction,
    {},
  );
  const [v, setV] = useState(initial);
  const [adding, setAdding] = useState<BlockType>("hero");

  const setBlock = (i: number, b: EBlock) =>
    setV((p) => ({ ...p, blocks: p.blocks.map((x, j) => (j === i ? b : x)) }));
  const move = (i: number, d: -1 | 1) =>
    setV((p) => {
      const j = i + d;
      if (j < 0 || j >= p.blocks.length) return p;
      const blocks = [...p.blocks];
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      return { ...p, blocks };
    });

  const payload = JSON.stringify({
    title: v.title,
    seo: {
      title: v.seoTitle || undefined,
      description: v.seoDescription || undefined,
    },
    blocks: v.blocks.map(normalizeBlock),
  });

  return (
    <form action={action} className="flex max-w-3xl flex-col gap-6">
      <input type="hidden" name="storeId" value={ctx.storeId} />
      <input type="hidden" name="pageId" value={pageId} />
      <input type="hidden" name="payload" value={payload} />

      <label className="flex flex-col gap-1">
        שם העמוד
        <input
          value={v.title}
          onChange={(e) => setV({ ...v, title: e.target.value })}
          required
          className={input}
        />
      </label>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="font-semibold">SEO</legend>
        <label className="flex flex-col gap-1">
          כותרת לגוגל (עד 70 תווים)
          <input
            value={v.seoTitle}
            maxLength={70}
            onChange={(e) => setV({ ...v, seoTitle: e.target.value })}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1">
          תיאור לגוגל (עד 200 תווים)
          <input
            value={v.seoDescription}
            maxLength={200}
            onChange={(e) => setV({ ...v, seoDescription: e.target.value })}
            className={input}
          />
        </label>
      </fieldset>

      <section aria-label="בלוקים" className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">בלוקים</h2>
        {v.blocks.length === 0 && <p>העמוד ריק. הוסיפו בלוק ראשון.</p>}
        <ol className="flex flex-col gap-4">
          {v.blocks.map((b, i) => (
            <li key={b.id} className="rounded-md border border-neutral-400">
              <details open={v.blocks.length <= 3 || b.type !== "spacer"}>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 p-3 font-semibold">
                  <span>
                    {i + 1}. {BLOCK_LABELS[b.type]}
                  </span>
                </summary>
                <div className="flex flex-col gap-3 border-t border-neutral-300 p-3">
                  <BlockForm
                    b={b}
                    onChange={(nb) => setBlock(i, nb)}
                    ctx={ctx}
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      className="underline disabled:opacity-40"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`העברת בלוק ${i + 1} למעלה`}
                    >
                      ↑ למעלה
                    </button>
                    <button
                      type="button"
                      className="underline disabled:opacity-40"
                      disabled={i === v.blocks.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`העברת בלוק ${i + 1} למטה`}
                    >
                      ↓ למטה
                    </button>
                    <button
                      type="button"
                      className="underline"
                      onClick={() =>
                        setV((p) => ({
                          ...p,
                          blocks: p.blocks.filter((_, j) => j !== i),
                        }))
                      }
                      aria-label={`מחיקת בלוק ${i + 1}`}
                    >
                      מחיקה
                    </button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            סוג בלוק
            <select
              value={adding}
              onChange={(e) => setAdding(e.target.value as BlockType)}
              className={input}
            >
              {BLOCK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BLOCK_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="rounded-md border border-black px-3 py-2"
            onClick={() =>
              setV((p) => ({ ...p, blocks: [...p.blocks, newBlock(adding)] }))
            }
          >
            הוספת בלוק
          </button>
        </div>
      </section>

      <p
        role="alert"
        aria-live="polite"
        className={`min-h-6 ${state.error ? "text-red-700" : "text-green-800"}`}
      >
        {state.error ?? state.ok}
      </p>
      <div className="flex gap-3">
        <button
          name="intent"
          value="save"
          disabled={pending}
          className="rounded-md border border-black px-6 py-2 disabled:opacity-60"
        >
          שמירת טיוטה
        </button>
        <button
          name="intent"
          value="publish"
          disabled={pending}
          className="rounded-md bg-black px-6 py-2 text-white disabled:opacity-60"
        >
          שמירה ופרסום
        </button>
      </div>
    </form>
  );
}

/* ───────────── field helpers ───────────── */

function Text({
  label,
  value,
  onChange,
  multiline,
  dir,
  required,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  dir?: "ltr";
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      {label}
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={5}
          required={required}
          className={input}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          dir={dir}
          required={required}
          className={input}
        />
      )}
      {hint && <span className="text-sm text-neutral-700">{hint}</span>}
    </label>
  );
}

function ImageField({
  label,
  value,
  onChange,
  storeId,
  optional,
}: {
  label: string;
  value: Img | null;
  onChange: (v: Img | null) => void;
  storeId: string;
  optional?: boolean;
}) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function upload(file: File) {
    setErr(null);
    setBusy(true);
    const fd = new FormData();
    fd.set("storeId", storeId);
    fd.set("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    setBusy(false);
    if (!res.ok)
      return setErr(
        res.status === 413
          ? "הקובץ גדול מדי (עד 5MB)"
          : res.status === 415
            ? "סוג קובץ לא נתמך"
            : "העלאה נכשלה",
      );
    const { url } = (await res.json()) as { url: string };
    onChange({ url, alt: value?.alt ?? "" });
  }
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </label>
      {value?.url && (
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value.url}
            alt={value.alt || "תמונה ללא תיאור"}
            className="size-16 rounded-md object-cover"
          />
          <label className="flex flex-1 flex-col gap-1">
            תיאור התמונה (alt) — חובה
            <input
              value={value.alt}
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
              required
              className={input}
            />
          </label>
          {optional && (
            <button
              type="button"
              className="underline"
              onClick={() => onChange(null)}
            >
              הסרה
            </button>
          )}
        </div>
      )}
      <p role="alert" className="text-red-700">
        {err}
      </p>
    </div>
  );
}

function Cta({
  value,
  onChange,
}: {
  value: { label: string; href: string } | null;
  onChange: (v: { label: string; href: string }) => void;
}) {
  const c = value ?? { label: "", href: "" };
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="font-semibold">כפתור (אופציונלי)</legend>
      <Text
        label="טקסט הכפתור"
        value={c.label}
        onChange={(label) => onChange({ ...c, label })}
      />
      <Text
        label="קישור (/… או https://…)"
        value={c.href}
        onChange={(href) => onChange({ ...c, href })}
        dir="ltr"
      />
    </fieldset>
  );
}

function BlockForm({
  b,
  onChange,
  ctx,
}: {
  b: EBlock;
  onChange: (b: EBlock) => void;
  ctx: Ctx;
}) {
  const set = (patch: Record<string, unknown>) => onChange({ ...b, ...patch });
  switch (b.type) {
    case "order_deadline":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
            hint="למשל: חלות לשישי"
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט (אופציונלי)"
            value={b.body}
            onChange={(body) => set({ body })}
            multiline
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              ההזמנות נסגרות בכל יום
              <select
                value={b.day}
                onChange={(e) => set({ day: e.target.value })}
                className={input}
              >
                {WEEKDAYS_HE.map((d, i) => (
                  <option key={i} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              בשעה (שעון ישראל)
              <input
                type="time"
                value={b.time}
                onChange={(e) => set({ time: e.target.value })}
                required
                dir="ltr"
                className={input}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            כמה שעות אחרי הסגירה להציג הודעת &quot;נסגר&quot; (0 = לעבור מיד
            לשבוע הבא)
            <input
              type="number"
              min={0}
              max={144}
              value={b.closedHours}
              onChange={(e) => set({ closedHours: e.target.value })}
              className={input}
            />
          </label>
          <Text
            label="הודעה כשההזמנות סגורות (אופציונלי)"
            value={b.closedText}
            onChange={(closedText) => set({ closedText })}
            hint="למשל: ההזמנות לשישי הזה נסגרו. אפשר כבר להזמין לשבוע הבא."
          />
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "drop_countdown":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
            hint="למשל: DROP 05"
          />
          <Text
            label="כותרת עד ההשקה"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט (אופציונלי)"
            value={b.body}
            onChange={(body) => set({ body })}
            multiline
          />
          <label className="flex flex-col gap-1">
            מועד ההשקה (שעון ישראל)
            <input
              type="datetime-local"
              value={b.at}
              onChange={(e) => set({ at: e.target.value })}
              required
              dir="ltr"
              className={input}
            />
          </label>
          <Text
            label="כותרת אחרי ההשקה (אופציונלי)"
            value={b.liveHeading}
            onChange={(liveHeading) => set({ liveHeading })}
            hint="למשל: הדרופ באוויר"
          />
          <Text
            label="טקסט אחרי ההשקה (אופציונלי)"
            value={b.liveBody}
            onChange={(liveBody) => set({ liveBody })}
            multiline
          />
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "marquee":
      return (
        <>
          <ListEditor
            items={b.items as string[]}
            onChange={(items) => set({ items })}
            itemLabel="משפט"
            max={8}
            newItem=""
            render={(t, upd) => (
              <Text
                label="טקסט קצר"
                value={t}
                onChange={upd}
                required
                hint="למשל: משלוח חינם מעל 300 ₪"
              />
            )}
          />
          <label className="flex flex-col gap-1">
            צבע הפס
            <select
              value={b.tone}
              onChange={(e) => set({ tone: e.target.value })}
              className={input}
            >
              <option value="brand">צבע ראשי</option>
              <option value="light">צבע משני</option>
              <option value="dark">שחור</option>
            </select>
          </label>
          <p className="text-sm text-neutral-600">
            יש כפתור עצירה, ומי שביקש במכשיר להפחית תנועה יראה את הפס בלי תנועה.
          </p>
        </>
      );
    case "drop_archive":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת (אופציונלי)"
            value={b.heading}
            onChange={(heading) => set({ heading })}
          />
          <ListEditor
            items={b.items as ArchiveRow[]}
            onChange={(items) => set({ items })}
            itemLabel="שורה"
            max={12}
            newItem={{
              number: "",
              title: "",
              date: "",
              note: "",
              href: "",
              image: null,
            }}
            render={(it, upd) => (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text
                    label="מספר (אופציונלי)"
                    value={it.number}
                    onChange={(number) => upd({ ...it, number })}
                    hint="למשל 04"
                  />
                  <Text
                    label="תאריך (אופציונלי)"
                    value={it.date}
                    onChange={(date) => upd({ ...it, date })}
                    hint="למשל 03.2026"
                  />
                  <Text
                    label="תווית (אופציונלי)"
                    value={it.note}
                    onChange={(note) => upd({ ...it, note })}
                    hint="SOLD OUT, באוויר, בקרוב"
                  />
                </div>
                <Text
                  label="שם"
                  value={it.title}
                  onChange={(title) => upd({ ...it, title })}
                  required
                />
                <Text
                  label="קישור (אופציונלי)"
                  value={it.href ?? ""}
                  onChange={(href) => upd({ ...it, href })}
                  dir="ltr"
                  hint="למשל /category/drop-04"
                />
                <ImageField
                  label="תמונה (אופציונלי, מופיעה במעבר עכבר)"
                  value={it.image}
                  onChange={(image) => upd({ ...it, image })}
                  storeId={ctx.storeId}
                  optional
                />
              </>
            )}
          />
        </>
      );
    case "store_visit": {
      const hours = b.hours as ({ open: string; close: string } | null)[];
      const setDay = (i: number, v: { open: string; close: string } | null) =>
        set({ hours: hours.map((h, j) => (j === i ? v : h)) });
      const wa = (b.whatsapp ?? { label: "", phone: "", message: "" }) as {
        label: string;
        phone: string;
        message: string;
      };
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט (אופציונלי)"
            value={b.body}
            onChange={(body) => set({ body })}
            multiline
          />
          <ImageField
            label="תמונה של החנות"
            value={b.image}
            onChange={(image) => set({ image })}
            storeId={ctx.storeId}
          />
          <Text
            label="כתובת"
            value={b.address}
            onChange={(address) => set({ address })}
            required
          />
          <Text
            label="קישור לניווט (אופציונלי)"
            value={b.mapUrl ?? ""}
            onChange={(mapUrl) => set({ mapUrl })}
            dir="ltr"
            hint="קישור מ-Waze או מגוגל מפות. בלי קישור, הכפתור יחפש את הכתובת בגוגל מפות."
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1">שעות פתיחה (שעון ישראל)</legend>
            {WEEKDAYS_HE.map((name, i) => {
              const h = hours[i];
              return (
                <div key={name} className="flex flex-wrap items-center gap-3">
                  <label className="flex w-28 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!h}
                      onChange={(e) =>
                        setDay(
                          i,
                          e.target.checked
                            ? { open: "10:00", close: "19:00" }
                            : null,
                        )
                      }
                    />
                    {name}
                  </label>
                  {h ? (
                    <>
                      <label className="flex items-center gap-1">
                        <span className="sr-only">{`${name}: פתיחה`}</span>
                        <input
                          type="time"
                          value={h.open}
                          onChange={(e) =>
                            setDay(i, { ...h, open: e.target.value })
                          }
                          dir="ltr"
                          className={`${input} w-32`}
                        />
                      </label>
                      <span aria-hidden="true">–</span>
                      <label className="flex items-center gap-1">
                        <span className="sr-only">{`${name}: סגירה`}</span>
                        <input
                          type="time"
                          value={h.close}
                          onChange={(e) =>
                            setDay(i, { ...h, close: e.target.value })
                          }
                          dir="ltr"
                          className={`${input} w-32`}
                        />
                      </label>
                    </>
                  ) : (
                    <span className="text-sm text-neutral-600">סגור</span>
                  )}
                </div>
              );
            })}
          </fieldset>
          <Text
            label="הערה (אופציונלי)"
            value={b.note}
            onChange={(note) => set({ note })}
            hint="למשל: מדידות ערב בתיאום מראש"
          />
          <Text
            label="מספר וואטסאפ לתיאום (אופציונלי)"
            value={wa.phone}
            onChange={(phone) => set({ whatsapp: { ...wa, phone } })}
            dir="ltr"
            hint="בפורמט בינלאומי, למשל +972501234567. בלי מספר אין כפתור."
          />
          {wa.phone.trim() && (
            <>
              <Text
                label="טקסט הכפתור"
                value={wa.label}
                onChange={(label) => set({ whatsapp: { ...wa, label } })}
                required
              />
              <Text
                label="הודעה מוכנה (אופציונלי)"
                value={wa.message}
                onChange={(message) => set({ whatsapp: { ...wa, message } })}
                hint="למשל: היי, אשמח לתאם מדידה"
              />
            </>
          )}
        </>
      );
    }
    case "fit_guide":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="פתיח (אופציונלי)"
            value={b.intro}
            onChange={(intro) => set({ intro })}
            multiline
          />
          <ListEditor
            items={b.items as FitRow[]}
            onChange={(items) => set({ items })}
            itemLabel="אדם"
            max={6}
            newItem={{
              image: null,
              name: "",
              height: "",
              size: "",
              note: "",
              href: "",
            }}
            render={(it, upd) => (
              <>
                <ImageField
                  label="תמונה (לאורך)"
                  value={it.image}
                  onChange={(image) => upd({ ...it, image })}
                  storeId={ctx.storeId}
                />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text
                    label="שם"
                    value={it.name}
                    onChange={(name) => upd({ ...it, name })}
                    required
                  />
                  <Text
                    label="גובה (אופציונלי)"
                    value={it.height}
                    onChange={(height) => upd({ ...it, height })}
                    hint="למשל 1.82 מ׳"
                  />
                  <Text
                    label="מידה"
                    value={it.size}
                    onChange={(size) => upd({ ...it, size })}
                    required
                  />
                </div>
                <Text
                  label="הערה (אופציונלי)"
                  value={it.note}
                  onChange={(note) => upd({ ...it, note })}
                  hint="למשל: אוהב רחב, לקח מידה אחת מעל"
                />
                <Text
                  label="קישור למוצר (אופציונלי)"
                  value={it.href ?? ""}
                  onChange={(href) => upd({ ...it, href })}
                  dir="ltr"
                />
              </>
            )}
          />
        </>
      );
    case "process_timeline":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="פתיח (אופציונלי)"
            value={b.intro}
            onChange={(intro) => set({ intro })}
            multiline
          />
          <ListEditor
            items={
              b.steps as {
                time: string;
                title: string;
                text: string;
                image: Img | null;
              }[]
            }
            onChange={(steps) => set({ steps })}
            itemLabel="שלב"
            max={8}
            newItem={{ time: "", title: "", text: "", image: null }}
            render={(st, upd) => (
              <>
                <Text
                  label="שעה / מספר (אופציונלי)"
                  value={st.time}
                  onChange={(time) => upd({ ...st, time })}
                  hint="למשל 04:00, שלב 1, יום 2"
                />
                <Text
                  label="כותרת השלב"
                  value={st.title}
                  onChange={(title) => upd({ ...st, title })}
                  required
                />
                <Text
                  label="שורת הסבר (אופציונלי)"
                  value={st.text}
                  onChange={(text) => upd({ ...st, text })}
                />
                <ImageField
                  label="תמונה (אופציונלי, לאורך)"
                  value={st.image}
                  onChange={(image) => upd({ ...st, image })}
                  storeId={ctx.storeId}
                  optional
                />
              </>
            )}
          />
        </>
      );
    case "hero":
      return (
        <>
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="תת-כותרת"
            value={b.subheading}
            onChange={(subheading) => set({ subheading })}
          />
          <ImageField
            label="תמונת רקע (אופציונלי)"
            value={b.image}
            onChange={(image) => set({ image })}
            storeId={ctx.storeId}
            optional
          />
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "hero_carousel":
      return <CarouselForm b={b} set={set} ctx={ctx} />;
    case "editorial_hero":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת גדולה (קצרה: 2–5 מילים)"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט משנה (אופציונלי)"
            value={b.subheading}
            onChange={(subheading) => set({ subheading })}
          />
          <ImageField
            label="תמונה (רחבה, מומלץ 2400×1350 לפחות)"
            value={b.image}
            onChange={(image) => set({ image })}
            storeId={ctx.storeId}
          />
          <label className="flex flex-col gap-1">
            איפה הנושא בתמונה (כדי שלא ייחתך בטלפון): {b.focalX}% משמאל
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={b.focalX}
              onChange={(e) => set({ focalX: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1">
            צבע הטקסט על התמונה (במחשב)
            <select
              value={b.textTone}
              onChange={(e) => set({ textTone: e.target.value })}
              className={input}
            >
              <option value="light">לבן (לתמונה כהה)</option>
              <option value="dark">כהה (לתמונה בהירה)</option>
            </select>
          </label>
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="font-semibold">קישור משני (אופציונלי)</legend>
            <Text
              label="טקסט הקישור"
              value={b.secondaryCta?.label ?? ""}
              onChange={(label) =>
                set({ secondaryCta: { ...b.secondaryCta, label } })
              }
            />
            <Text
              label="קישור (/… או https://…)"
              value={b.secondaryCta?.href ?? ""}
              onChange={(href) =>
                set({ secondaryCta: { ...b.secondaryCta, href } })
              }
              dir="ltr"
            />
          </fieldset>
        </>
      );
    case "statement":
      return (
        <>
          <Text
            label="שורה קטנה מעל (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="המשפט (עד 280 תווים)"
            value={b.text}
            onChange={(text) => set({ text })}
            multiline
            required
          />
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "lookbook":
      return <LookbookForm b={b} set={set} ctx={ctx} />;
    case "mosaic":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט (שורה ריקה = פסקה חדשה)"
            value={b.body}
            onChange={(body) => set({ body })}
            multiline
          />
          <p className="text-sm text-neutral-700">
            2–3 תמונות. הראשונה היא הגדולה (לאורך), השאר קטנות ומרובעות.
          </p>
          <ListEditor
            items={b.images as Img[]}
            onChange={(images) => set({ images })}
            itemLabel="תמונה"
            max={3}
            newItem={null}
            addImageLabel="הוספת תמונה"
            storeId={ctx.storeId}
            fromImage={(image) => image}
            render={(im, upd) => (
              <ImageField
                label="החלפת התמונה"
                value={im}
                onChange={(n) => n && upd(n)}
                storeId={ctx.storeId}
              />
            )}
          />
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "product_tabs":
      return <TabsForm b={b} set={set} ctx={ctx} />;
    case "category_tiles":
      return (
        <>
          <Text
            label="כותרת (אופציונלי)"
            value={b.heading}
            onChange={(heading) => set({ heading })}
          />
          <ListEditor
            items={b.items as { label: string; href: string; image: Img }[]}
            onChange={(items) => set({ items })}
            itemLabel="אריח"
            max={8}
            render={(it, upd) => (
              <>
                <Text
                  label="כותרת"
                  value={it.label}
                  onChange={(label) => upd({ ...it, label })}
                  required
                />
                <Text
                  label="קישור (למשל /category/rings)"
                  value={it.href}
                  onChange={(href) => upd({ ...it, href })}
                  dir="ltr"
                  required
                  hint={
                    ctx.categories.length
                      ? `קטגוריות: ${ctx.categories.map((c) => c.name).join(", ")}`
                      : undefined
                  }
                />
                <ImageField
                  label="תמונה"
                  value={it.image}
                  onChange={(image) => image && upd({ ...it, image })}
                  storeId={ctx.storeId}
                />
              </>
            )}
            newItem={null}
            addImageLabel="הוספת אריח (העלאת תמונה)"
            storeId={ctx.storeId}
            fromImage={(image) => ({ label: "", href: "/", image })}
          />
        </>
      );
    case "image_text":
      return (
        <>
          <Text
            label="שורה קטנה מעל הכותרת (אופציונלי)"
            value={b.eyebrow}
            onChange={(eyebrow) => set({ eyebrow })}
          />
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
            required
          />
          <Text
            label="טקסט (שורה ריקה = פסקה חדשה)"
            value={b.body}
            onChange={(body) => set({ body })}
            multiline
          />
          <ImageField
            label="תמונה"
            value={b.image}
            onChange={(image) => set({ image })}
            storeId={ctx.storeId}
          />
          <label className="flex flex-col gap-1">
            מיקום התמונה
            <select
              value={b.imageSide}
              onChange={(e) => set({ imageSide: e.target.value })}
              className={input}
            >
              <option value="start">מימין לטקסט</option>
              <option value="end">משמאל לטקסט</option>
            </select>
          </label>
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "features":
      return (
        <ListEditor
          items={b.items as { icon: string; title: string; text: string }[]}
          onChange={(items) => set({ items })}
          itemLabel="יתרון"
          max={6}
          newItem={{ icon: "sparkle", title: "", text: "" }}
          render={(it, upd) => (
            <>
              <label className="flex flex-col gap-1">
                אייקון
                <select
                  value={it.icon}
                  onChange={(e) => upd({ ...it, icon: e.target.value })}
                  className={input}
                >
                  {FEATURE_ICONS.map((k) => (
                    <option key={k} value={k}>
                      {FEATURE_ICON_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <Text
                label="כותרת"
                value={it.title}
                onChange={(title) => upd({ ...it, title })}
                required
              />
              <Text
                label="טקסט קצר (אופציונלי)"
                value={it.text}
                onChange={(text) => upd({ ...it, text })}
              />
            </>
          )}
        />
      );
    case "rich_text":
      return (
        <Text
          label="טקסט (Markdown מוגבל: ## כותרת, - רשימה, **מודגש**, *נטוי*, [קישור](https://…))"
          value={b.markdown}
          onChange={(markdown) => set({ markdown })}
          multiline
        />
      );
    case "image":
      return (
        <>
          <ImageField
            label="תמונה"
            value={b.url ? { url: b.url, alt: b.alt } : null}
            onChange={(i) => set({ url: i?.url ?? "", alt: i?.alt ?? "" })}
            storeId={ctx.storeId}
          />
          <Text
            label="כיתוב (אופציונלי)"
            value={b.caption}
            onChange={(caption) => set({ caption })}
          />
        </>
      );
    case "gallery":
      return (
        <>
          {(b.images as Img[]).map((im, i) => (
            <div key={i} className="rounded-md border border-neutral-300 p-2">
              <ImageField
                label={`תמונה ${i + 1}`}
                value={im}
                onChange={(n) =>
                  set({
                    images: n
                      ? (b.images as Img[]).map((x, j) => (j === i ? n : x))
                      : (b.images as Img[]).filter((_, j) => j !== i),
                  })
                }
                storeId={ctx.storeId}
                optional
              />
            </div>
          ))}
          <ImageField
            label="הוספת תמונה לגלריה"
            value={null}
            onChange={(n) => n && set({ images: [...(b.images as Img[]), n] })}
            storeId={ctx.storeId}
          />
        </>
      );
    case "product_grid":
      return (
        <>
          <Text
            label="כותרת (אופציונלי)"
            value={b.heading}
            onChange={(heading) => set({ heading })}
          />
          <label className="flex flex-col gap-1">
            מקור המוצרים
            <select
              value={b.source.by}
              onChange={(e) =>
                set({
                  source:
                    e.target.value === "all"
                      ? { by: "all" }
                      : e.target.value === "category"
                        ? {
                            by: "category",
                            categoryId: ctx.categories[0]?.id ?? "",
                          }
                        : { by: "products", productIds: [] },
                })
              }
              className={input}
            >
              <option value="all">כל המוצרים הפעילים</option>
              <option value="category">קטגוריה</option>
              <option value="products">מוצרים נבחרים</option>
            </select>
          </label>
          {b.source.by === "category" && (
            <label className="flex flex-col gap-1">
              קטגוריה
              <select
                value={b.source.categoryId}
                onChange={(e) =>
                  set({
                    source: { by: "category", categoryId: e.target.value },
                  })
                }
                className={input}
              >
                {ctx.categories.length === 0 && (
                  <option value="">אין קטגוריות</option>
                )}
                {ctx.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {b.source.by === "products" && (
            <fieldset className="flex flex-col gap-1">
              <legend className="font-semibold">בחירת מוצרים</legend>
              {ctx.products.map((p) => (
                <label key={p.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={(b.source.productIds as string[]).includes(p.id)}
                    onChange={(e) =>
                      set({
                        source: {
                          by: "products",
                          productIds: e.target.checked
                            ? [...b.source.productIds, p.id]
                            : (b.source.productIds as string[]).filter(
                                (x) => x !== p.id,
                              ),
                        },
                      })
                    }
                  />
                  {p.title}
                </label>
              ))}
            </fieldset>
          )}
          <label className="flex flex-col gap-1">
            כמות מקסימלית
            <input
              type="number"
              min={1}
              max={24}
              value={b.limit}
              onChange={(e) => set({ limit: e.target.value })}
              className={input}
            />
          </label>
        </>
      );
    case "featured_product":
      return (
        <label className="flex flex-col gap-1">
          מוצר
          <select
            value={b.productId}
            onChange={(e) => set({ productId: e.target.value })}
            required
            className={input}
          >
            <option value="">בחרו מוצר</option>
            {ctx.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      );
    case "banner":
      return (
        <>
          <Text
            label="טקסט המבצע"
            value={b.text}
            onChange={(text) => set({ text })}
            required
          />
          <label className="flex flex-col gap-1">
            סיום המבצע — ספירה לאחור (אופציונלי)
            <input
              type="datetime-local"
              value={b.endsAt}
              onChange={(e) => set({ endsAt: e.target.value })}
              dir="ltr"
              className={input}
            />
          </label>
          <Cta value={b.cta} onChange={(cta) => set({ cta })} />
        </>
      );
    case "testimonials":
      return (
        <>
          {(b.items as { quote: string; author: string }[]).map((it, i) => (
            <fieldset
              key={i}
              className="grid gap-2 rounded-md border border-neutral-300 p-2"
            >
              <legend>המלצה {i + 1}</legend>
              <Text
                label="ציטוט"
                value={it.quote}
                onChange={(quote) =>
                  set({
                    items: b.items.map((x: typeof it, j: number) =>
                      j === i ? { ...x, quote } : x,
                    ),
                  })
                }
                multiline
              />
              <Text
                label="שם"
                value={it.author}
                onChange={(author) =>
                  set({
                    items: b.items.map((x: typeof it, j: number) =>
                      j === i ? { ...x, author } : x,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="justify-self-start underline"
                onClick={() =>
                  set({
                    items: b.items.filter((_: unknown, j: number) => j !== i),
                  })
                }
              >
                הסרה
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="justify-self-start underline"
            onClick={() =>
              set({ items: [...b.items, { quote: "", author: "" }] })
            }
          >
            הוספת המלצה
          </button>
        </>
      );
    case "faq":
      return (
        <>
          {(b.items as { question: string; answer: string }[]).map((it, i) => (
            <fieldset
              key={i}
              className="grid gap-2 rounded-md border border-neutral-300 p-2"
            >
              <legend>שאלה {i + 1}</legend>
              <Text
                label="שאלה"
                value={it.question}
                onChange={(question) =>
                  set({
                    items: b.items.map((x: typeof it, j: number) =>
                      j === i ? { ...x, question } : x,
                    ),
                  })
                }
              />
              <Text
                label="תשובה"
                value={it.answer}
                onChange={(answer) =>
                  set({
                    items: b.items.map((x: typeof it, j: number) =>
                      j === i ? { ...x, answer } : x,
                    ),
                  })
                }
                multiline
              />
              <button
                type="button"
                className="justify-self-start underline"
                onClick={() =>
                  set({
                    items: b.items.filter((_: unknown, j: number) => j !== i),
                  })
                }
              >
                הסרה
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="justify-self-start underline"
            onClick={() =>
              set({ items: [...b.items, { question: "", answer: "" }] })
            }
          >
            הוספת שאלה
          </button>
        </>
      );
    case "cta_whatsapp":
      return (
        <>
          <Text
            label="טקסט הכפתור"
            value={b.label}
            onChange={(label) => set({ label })}
          />
          <Text
            label="מספר וואטסאפ בפורמט בינלאומי (+972501234567)"
            value={b.phone}
            onChange={(phone) => set({ phone })}
            dir="ltr"
            required
          />
          <Text
            label="הודעה מוכנה מראש (אופציונלי)"
            value={b.message}
            onChange={(message) => set({ message })}
          />
        </>
      );
    case "contact":
      return (
        <>
          <Text
            label="כותרת"
            value={b.heading}
            onChange={(heading) => set({ heading })}
          />
          <Text
            label="טלפון"
            value={b.phone}
            onChange={(phone) => set({ phone })}
            dir="ltr"
          />
          <Text
            label="אימייל"
            value={b.email}
            onChange={(email) => set({ email })}
            dir="ltr"
          />
          <Text
            label="כתובת"
            value={b.address}
            onChange={(address) => set({ address })}
          />
          <Text
            label="שעות פעילות"
            value={b.hours}
            onChange={(hours) => set({ hours })}
          />
        </>
      );
    case "spacer":
      return (
        <label className="flex flex-col gap-1">
          גודל הרווח
          <select
            value={b.size}
            onChange={(e) => set({ size: e.target.value })}
            className={input}
          >
            <option value="sm">קטן</option>
            <option value="md">בינוני</option>
            <option value="lg">גדול</option>
          </select>
        </label>
      );
  }
}

/* ───────────── list helpers for the richer blocks ───────────── */

function ListEditor<T>({
  items,
  onChange,
  itemLabel,
  max,
  render,
  newItem,
  addImageLabel,
  storeId,
  fromImage,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  itemLabel: string;
  max: number;
  render: (it: T, update: (n: T) => void) => React.ReactNode;
  /** Plain "add" button item; null when items are added by uploading an image. */
  newItem: T | null;
  addImageLabel?: string;
  storeId?: string;
  fromImage?: (image: Img) => T;
}) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <>
      {items.map((it, i) => (
        <fieldset
          key={i}
          className="grid gap-2 rounded-md border border-neutral-300 p-2"
        >
          <legend>
            {itemLabel} {i + 1}
          </legend>
          {render(it, (n) => onChange(items.map((x, j) => (j === i ? n : x))))}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="underline disabled:opacity-40"
              disabled={i === 0}
              onClick={() => move(i, -1)}
              aria-label={`העברת ${itemLabel} ${i + 1} קדימה`}
            >
              ↑ קודם
            </button>
            <button
              type="button"
              className="underline disabled:opacity-40"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
              aria-label={`העברת ${itemLabel} ${i + 1} אחורה`}
            >
              ↓ אחר כך
            </button>
            <button
              type="button"
              className="underline"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label={`הסרת ${itemLabel} ${i + 1}`}
            >
              הסרה
            </button>
          </div>
        </fieldset>
      ))}
      {items.length < max &&
        (newItem !== null ? (
          <button
            type="button"
            className="justify-self-start underline"
            onClick={() => onChange([...items, newItem])}
          >
            הוספת {itemLabel}
          </button>
        ) : (
          fromImage &&
          storeId && (
            <ImageField
              label={addImageLabel ?? `הוספת ${itemLabel}`}
              value={null}
              onChange={(n) => n && onChange([...items, fromImage(n)])}
              storeId={storeId}
            />
          )
        ))}
    </>
  );
}

function CarouselForm({
  b,
  set,
  ctx,
}: {
  b: EBlock;
  set: (patch: Record<string, unknown>) => void;
  ctx: Ctx;
}) {
  return (
    <>
      <p className="text-sm text-neutral-700">
        כל שקופית: תמונת רקע רחבה (מומלץ 2400×1350 לפחות), כותרת, טקסט וכפתור.
        הטקסט מופיע בצד ימין, אז כדאי תמונה שהנושא שלה בצד שמאל.
      </p>
      <ListEditor
        items={b.slides as Slide[]}
        onChange={(slides) => set({ slides })}
        itemLabel="שקופית"
        max={6}
        newItem={null}
        addImageLabel="הוספת שקופית (העלאת תמונת רקע)"
        storeId={ctx.storeId}
        fromImage={(image) => ({
          image,
          heading: "",
          subheading: "",
          cta: { label: "", href: "" },
        })}
        render={(s, upd) => (
          <>
            <ImageField
              label="תמונת רקע (החלפה)"
              value={s.image}
              onChange={(image) => image && upd({ ...s, image })}
              storeId={ctx.storeId}
            />
            <Text
              label="כותרת (אופציונלי)"
              value={s.heading}
              onChange={(heading) => upd({ ...s, heading })}
            />
            <Text
              label="טקסט משנה (אופציונלי)"
              value={s.subheading}
              onChange={(subheading) => upd({ ...s, subheading })}
            />
            <Cta value={s.cta} onChange={(cta) => upd({ ...s, cta })} />
          </>
        )}
      />
      <label className="flex flex-col gap-1">
        החלפה אוטומטית
        <select
          value={String(b.interval)}
          onChange={(e) => set({ interval: e.target.value })}
          className={input}
        >
          <option value="0">בלי החלפה אוטומטית</option>
          <option value="4">כל 4 שניות</option>
          <option value="6">כל 6 שניות</option>
          <option value="8">כל 8 שניות</option>
          <option value="12">כל 12 שניות</option>
        </select>
      </label>
    </>
  );
}

function TabsForm({
  b,
  set,
  ctx,
}: {
  b: EBlock;
  set: (patch: Record<string, unknown>) => void;
  ctx: Ctx;
}) {
  type Tab = { label: string; categoryId: string | null };
  return (
    <>
      <Text
        label="כותרת"
        value={b.heading}
        onChange={(heading) => set({ heading })}
      />
      <ListEditor
        items={b.tabs as Tab[]}
        onChange={(tabs) => set({ tabs })}
        itemLabel="לשונית"
        max={8}
        newItem={{
          label: ctx.categories[0]?.name ?? "",
          categoryId: ctx.categories[0]?.id ?? null,
        }}
        render={(t, upd) => (
          <>
            <label className="flex flex-col gap-1">
              מה מוצג בלשונית
              <select
                value={t.categoryId ?? ""}
                onChange={(e) => {
                  const c = ctx.categories.find((x) => x.id === e.target.value);
                  upd({ label: c?.name ?? "הכל", categoryId: c?.id ?? null });
                }}
                className={input}
              >
                <option value="">כל המוצרים</option>
                {ctx.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <Text
              label="שם הלשונית"
              value={t.label}
              onChange={(label) => upd({ ...t, label })}
              required
            />
          </>
        )}
      />
      <label className="flex flex-col gap-1">
        כמה מוצרים בכל לשונית
        <input
          type="number"
          min={1}
          max={24}
          value={b.limit}
          onChange={(e) => set({ limit: e.target.value })}
          className={input}
        />
      </label>
    </>
  );
}

function LookbookForm({
  b,
  set,
  ctx,
}: {
  b: EBlock;
  set: (patch: Record<string, unknown>) => void;
  ctx: Ctx;
}) {
  const spots = b.hotspots as Spot[];
  const [active, setActive] = useState(0);
  const update = (i: number, patch: Partial<Spot>) =>
    set({ hotspots: spots.map((h, j) => (j === i ? { ...h, ...patch } : h)) });
  return (
    <>
      <Text
        label="שורה קטנה מעל הכותרת (אופציונלי)"
        value={b.eyebrow}
        onChange={(eyebrow) => set({ eyebrow })}
      />
      <Text
        label="כותרת (אופציונלי)"
        value={b.heading}
        onChange={(heading) => set({ heading })}
      />
      <ImageField
        label="תמונת הלוקבוק"
        value={b.image}
        onChange={(image) => set({ image })}
        storeId={ctx.storeId}
      />
      {b.image?.url && spots.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-neutral-700">
            לחיצה על התמונה ממקמת את נקודה {active + 1}. אפשר גם להקליד את
            המיקום באחוזים למטה.
          </p>
          {/* Mouse shortcut only; the numeric fields below are the accessible way to place points. */}
          <div
            className="relative max-w-md cursor-crosshair"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              update(active, {
                x: Math.round(((e.clientX - r.left) / r.width) * 100),
                y: Math.round(((e.clientY - r.top) / r.height) * 100),
              });
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image.url} alt="" className="w-full rounded-md" />
            {spots.map((h, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs ${i === active ? "bg-black text-white" : "bg-white text-black"}`}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      )}
      {spots.map((h, i) => (
        <fieldset
          key={i}
          className="grid gap-2 rounded-md border border-neutral-300 p-2 sm:grid-cols-[1fr_6rem_6rem]"
          onFocus={() => setActive(i)}
        >
          <legend>נקודה {i + 1}</legend>
          <label className="flex flex-col gap-1">
            מוצר
            <select
              value={h.productId}
              onChange={(e) => update(i, { productId: e.target.value })}
              required
              className={input}
            >
              <option value="">בחרו מוצר</option>
              {ctx.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            % משמאל
            <input
              type="number"
              min={0}
              max={100}
              value={h.x}
              onChange={(e) => update(i, { x: e.target.value })}
              className={input}
            />
          </label>
          <label className="flex flex-col gap-1">
            % מלמעלה
            <input
              type="number"
              min={0}
              max={100}
              value={h.y}
              onChange={(e) => update(i, { y: e.target.value })}
              className={input}
            />
          </label>
          <button
            type="button"
            className="justify-self-start underline"
            onClick={() => {
              set({ hotspots: spots.filter((_, j) => j !== i) });
              setActive(0);
            }}
          >
            הסרת נקודה {i + 1}
          </button>
        </fieldset>
      ))}
      {spots.length < 8 && (
        <button
          type="button"
          className="justify-self-start underline"
          onClick={() => {
            set({ hotspots: [...spots, { productId: "", x: 50, y: 50 }] });
            setActive(spots.length);
          }}
        >
          הוספת נקודה (מוצר בתמונה)
        </button>
      )}
    </>
  );
}
