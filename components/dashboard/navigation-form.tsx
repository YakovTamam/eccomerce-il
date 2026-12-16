"use client";

import { useActionState, useState } from "react";
import {
  saveLayoutAction,
  type DesignState,
} from "@/app/%5Fdashboard/stores/[storeId]/design-actions";
import {
  NAV_ICON_LABELS,
  NAV_ICONS,
  SOCIAL_LABELS,
  SOCIAL_NETWORKS,
  type NavItem,
  type SocialNetwork,
  type StoreLayout,
} from "@/lib/theme/layout";

const input = "w-full rounded-md border border-neutral-400 px-3 py-2";

const KIND_LABELS: Record<NavItem["kind"], string> = {
  home: "דף הבית",
  all_categories: "כל הקטגוריות",
  category: "קטגוריה אחת",
  link: "קישור (עמוד או אתר)",
  cart: "עגלה",
  menu: "פתיחת תפריט הצד",
  whatsapp: "וואטסאפ",
};

type Cat = { id: string; name: string };
type Where = "header" | "side" | "bottom" | "footer";

function blank(kind: NavItem["kind"], cats: Cat[]): NavItem {
  switch (kind) {
    case "category":
      return { kind, categoryId: cats[0]?.id ?? "" };
    case "link":
      return { kind, label: "", href: "/" };
    case "whatsapp":
      return { kind, phone: "+972" };
    default:
      return { kind } as NavItem;
  }
}

function ItemEditor({
  it,
  onChange,
  cats,
  where,
  n,
}: {
  it: NavItem;
  onChange: (n: NavItem) => void;
  cats: Cat[];
  where: Where;
  n: number;
}) {
  const kinds = (Object.keys(KIND_LABELS) as NavItem["kind"][]).filter(
    (k) =>
      (k !== "menu" || where === "bottom") &&
      (k !== "all_categories" || where !== "bottom") &&
      (k !== "cart" || where !== "header"),
  );
  const set = (patch: Partial<NavItem>) =>
    onChange({ ...it, ...patch } as NavItem);
  const lbl = "label" in it ? (it.label ?? "") : "";
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="flex flex-col gap-1">
        סוג
        <select
          value={it.kind}
          onChange={(e) =>
            onChange(blank(e.target.value as NavItem["kind"], cats))
          }
          className={input}
          aria-label={`סוג פריט ${n}`}
        >
          {kinds.map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </label>
      {it.kind === "category" && (
        <label className="flex flex-col gap-1">
          קטגוריה
          <select
            value={it.categoryId}
            onChange={(e) => set({ categoryId: e.target.value })}
            className={input}
          >
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {it.kind !== "all_categories" && (
        <label className="flex flex-col gap-1">
          {it.kind === "link" ? "תווית" : "תווית (אופציונלי)"}
          <input
            value={lbl}
            onChange={(e) =>
              set({
                label:
                  it.kind === "link"
                    ? e.target.value
                    : e.target.value || undefined,
              } as Partial<NavItem>)
            }
            required={it.kind === "link"}
            className={input}
          />
        </label>
      )}
      {it.kind === "link" && (
        <label className="flex flex-col gap-1">
          קישור (/… או https://…)
          <input
            value={it.href}
            onChange={(e) => set({ href: e.target.value })}
            dir="ltr"
            required
            className={input}
          />
        </label>
      )}
      {it.kind === "whatsapp" && (
        <>
          <label className="flex flex-col gap-1">
            מספר וואטסאפ (+972…)
            <input
              value={it.phone}
              onChange={(e) => set({ phone: e.target.value })}
              dir="ltr"
              required
              className={input}
            />
          </label>
          <label className="flex flex-col gap-1">
            הודעה מוכנה (אופציונלי)
            <input
              value={it.message ?? ""}
              onChange={(e) => set({ message: e.target.value || undefined })}
              className={input}
            />
          </label>
        </>
      )}
      {where === "bottom" && (
        <label className="flex flex-col gap-1">
          אייקון
          <select
            value={it.icon ?? ""}
            onChange={(e) =>
              set({
                icon: (e.target.value || undefined) as NavItem["icon"],
              })
            }
            className={input}
          >
            <option value="">ברירת מחדל</option>
            {NAV_ICONS.map((k) => (
              <option key={k} value={k}>
                {NAV_ICON_LABELS[k]}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function ItemList({
  title,
  items,
  onChange,
  cats,
  where,
  max,
}: {
  title: string;
  items: NavItem[];
  onChange: (i: NavItem[]) => void;
  cats: Cat[];
  where: Where;
  max: number;
}) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 font-semibold">{title}</legend>
      {items.length === 0 && <p className="text-neutral-700">אין פריטים.</p>}
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className="rounded-md border border-neutral-300 p-3">
            <ItemEditor
              it={it}
              cats={cats}
              where={where}
              n={i + 1}
              onChange={(n) => onChange(items.map((x, j) => (j === i ? n : x)))}
            />
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              <button
                type="button"
                className="underline disabled:opacity-40"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                aria-label={`${title}: הזזת פריט ${i + 1} קדימה`}
              >
                ↑ קודם
              </button>
              <button
                type="button"
                className="underline disabled:opacity-40"
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
                aria-label={`${title}: הזזת פריט ${i + 1} אחורה`}
              >
                ↓ אחר כך
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                aria-label={`${title}: הסרת פריט ${i + 1}`}
              >
                הסרה
              </button>
            </div>
          </li>
        ))}
      </ol>
      {items.length < max && (
        <button
          type="button"
          className="self-start rounded-md border border-black px-3 py-1.5"
          onClick={() =>
            onChange([
              ...items,
              blank(where === "bottom" ? "home" : "link", cats),
            ])
          }
        >
          הוספת פריט ל{title}
        </button>
      )}
    </fieldset>
  );
}

export function NavigationForm({
  storeId,
  layout,
  categories,
}: {
  storeId: string;
  layout: StoreLayout;
  categories: Cat[];
}) {
  const [state, action, pending] = useActionState<DesignState, FormData>(
    saveLayoutAction,
    {},
  );
  const [l, setL] = useState(layout);
  const a = l.announcement;
  const setA = (p: Partial<StoreLayout["announcement"]>) =>
    setL({ ...l, announcement: { ...a, ...p } });
  const f = l.footer;
  const setF = (p: Partial<StoreLayout["footer"]>) =>
    setL({ ...l, footer: { ...f, ...p } });
  const check = (label: string, checked: boolean, on: (v: boolean) => void) => (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => on(e.target.checked)}
        className="size-4"
      />
      {label}
    </label>
  );

  return (
    <form action={action} className="flex max-w-3xl flex-col gap-8">
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="layout" value={JSON.stringify(l)} />
      <p className="text-neutral-700">
        אפשר לשנות כאן, או פשוט לבקש מ־Claude בהודעה (למשל: ״תוסיף וואטסאפ
        לתפריט התחתון״). Claude יכין טיוטה, והיא תעלה לאוויר רק אחרי אישור.
      </p>

      <section className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4">
        <h3 className="text-lg font-semibold">פס הודעה עליון</h3>
        {check("פס הודעה פעיל", a.enabled, (v) => setA({ enabled: v }))}
        {a.enabled && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 sm:col-span-2">
              טקסט ההודעה (עד 120 תווים)
              <input
                value={a.text}
                onChange={(e) => setA({ text: e.target.value })}
                maxLength={120}
                required
                placeholder="משלוח חינם בקנייה מעל 300 ₪"
                className={input}
              />
            </label>
            <label className="flex flex-col gap-1">
              טקסט הקישור (אופציונלי)
              <input
                value={a.link?.label ?? ""}
                onChange={(e) =>
                  setA({
                    link:
                      e.target.value || a.link?.href
                        ? { label: e.target.value, href: a.link?.href ?? "/" }
                        : null,
                  })
                }
                className={input}
              />
            </label>
            {a.link && (
              <label className="flex flex-col gap-1">
                לאן הקישור מוביל (/… או https://…)
                <input
                  value={a.link.href}
                  onChange={(e) =>
                    setA({
                      link: {
                        label: a.link?.label ?? "",
                        href: e.target.value,
                      },
                    })
                  }
                  dir="ltr"
                  required
                  className={input}
                />
              </label>
            )}
            <label className="flex flex-col gap-1">
              צבע
              <select
                value={a.tone}
                onChange={(e) =>
                  setA({ tone: e.target.value as typeof a.tone })
                }
                className={input}
              >
                <option value="brand">צבע המותג</option>
                <option value="dark">כהה</option>
                <option value="light">בהיר</option>
              </select>
            </label>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4">
        <h3 className="text-lg font-semibold">כותרת עליונה</h3>
        {check("כפתור ☰ לפתיחת תפריט הצד", l.header.menuButton, (v) =>
          setL({ ...l, header: { ...l.header, menuButton: v } }),
        )}
        <ItemList
          title="קישורים בכותרת (במחשב)"
          items={l.header.links}
          onChange={(links) => setL({ ...l, header: { ...l.header, links } })}
          cats={categories}
          where="header"
          max={8}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4">
        <h3 className="text-lg font-semibold">תפריט צד</h3>
        {check("תפריט צד פעיל", l.sideMenu.enabled, (v) =>
          setL({ ...l, sideMenu: { ...l.sideMenu, enabled: v } }),
        )}
        {l.sideMenu.enabled && (
          <>
            {check(
              "להציג למטה את עמודי המידע (נגישות, פרטיות, החזרות)",
              l.sideMenu.showLegal,
              (v) => setL({ ...l, sideMenu: { ...l.sideMenu, showLegal: v } }),
            )}
            <ItemList
              title="פריטים בתפריט הצד"
              items={l.sideMenu.items}
              onChange={(items) =>
                setL({ ...l, sideMenu: { ...l.sideMenu, items } })
              }
              cats={categories}
              where="side"
              max={20}
            />
          </>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4">
        <h3 className="text-lg font-semibold">תפריט תחתון (בנייד)</h3>
        {check("תפריט תחתון פעיל", l.bottomBar.enabled, (v) =>
          setL({ ...l, bottomBar: { ...l.bottomBar, enabled: v } }),
        )}
        {l.bottomBar.enabled && (
          <ItemList
            title="כפתורים בתפריט התחתון (2–5)"
            items={l.bottomBar.items}
            onChange={(items) =>
              setL({ ...l, bottomBar: { ...l.bottomBar, items } })
            }
            cats={categories}
            where="bottom"
            max={5}
          />
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-md border border-neutral-300 p-4">
        <h3 className="text-lg font-semibold">פוטר (תחתית האתר)</h3>
        <p className="text-sm text-neutral-700">
          הקישורים להצהרת הנגישות, לפרטיות ולהחזרות מופיעים בפוטר תמיד (חובה לפי
          החוק).
        </p>
        <label className="flex flex-col gap-1">
          כמה מילים על העסק (אופציונלי)
          <textarea
            value={f.about}
            onChange={(e) => setF({ about: e.target.value })}
            maxLength={400}
            rows={3}
            className={input}
          />
        </label>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 font-semibold">עמודות קישורים (עד 3)</legend>
          {f.columns.map((col, ci) => (
            <div
              key={ci}
              className="flex flex-col gap-3 rounded-md border border-neutral-300 p-3"
            >
              <label className="flex flex-col gap-1">
                {`כותרת עמודה ${ci + 1}`}
                <input
                  value={col.title}
                  onChange={(e) =>
                    setF({
                      columns: f.columns.map((c, j) =>
                        j === ci ? { ...c, title: e.target.value } : c,
                      ),
                    })
                  }
                  required
                  className={input}
                />
              </label>
              <ItemList
                title={`קישורים בעמודה ${ci + 1}`}
                items={col.items}
                onChange={(items) =>
                  setF({
                    columns: f.columns.map((c, j) =>
                      j === ci ? { ...c, items } : c,
                    ),
                  })
                }
                cats={categories}
                where="footer"
                max={8}
              />
              <button
                type="button"
                className="self-start text-sm underline"
                onClick={() =>
                  setF({ columns: f.columns.filter((_, j) => j !== ci) })
                }
              >
                {`הסרת עמודה ${ci + 1}`}
              </button>
            </div>
          ))}
          {f.columns.length < 3 && (
            <button
              type="button"
              className="self-start rounded-md border border-black px-3 py-1.5"
              onClick={() =>
                setF({
                  columns: [
                    ...f.columns,
                    {
                      title: f.columns.length === 0 ? "קטגוריות" : "",
                      items: [{ kind: "all_categories" }],
                    },
                  ],
                })
              }
            >
              הוספת עמודת קישורים
            </button>
          )}
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">פרטי קשר (אופציונלי)</legend>
          {(
            [
              ["phone", "טלפון", "ltr"],
              ["email", "מייל", "ltr"],
              ["address", "כתובת", undefined],
            ] as const
          ).map(([k, lbl, dir]) => (
            <label key={k} className="flex flex-col gap-1">
              {lbl}
              <input
                value={f.contact[k] ?? ""}
                onChange={(e) =>
                  setF({
                    contact: { ...f.contact, [k]: e.target.value || undefined },
                  })
                }
                type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
                dir={dir}
                className={input}
              />
            </label>
          ))}
          <label className="flex flex-col gap-1 sm:col-span-2">
            שעות פעילות
            <textarea
              value={f.contact.hours ?? ""}
              onChange={(e) =>
                setF({
                  contact: { ...f.contact, hours: e.target.value || undefined },
                })
              }
              rows={2}
              maxLength={300}
              placeholder={"א׳–ה׳ 10:00–19:00\nו׳ 9:00–13:00"}
              className={input}
            />
          </label>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 font-semibold">רשתות חברתיות</legend>
          {f.social.map((s, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">
                {`רשת ${i + 1}`}
                <select
                  value={s.network}
                  onChange={(e) =>
                    setF({
                      social: f.social.map((x, j) =>
                        j === i
                          ? { ...x, network: e.target.value as SocialNetwork }
                          : x,
                      ),
                    })
                  }
                  className={input}
                >
                  {SOCIAL_NETWORKS.map((n) => (
                    <option key={n} value={n}>
                      {SOCIAL_LABELS[n]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-60 flex-1 flex-col gap-1">
                {`קישור לרשת ${i + 1} (https://…)`}
                <input
                  value={s.url}
                  onChange={(e) =>
                    setF({
                      social: f.social.map((x, j) =>
                        j === i ? { ...x, url: e.target.value } : x,
                      ),
                    })
                  }
                  dir="ltr"
                  required
                  className={input}
                />
              </label>
              <button
                type="button"
                className="py-2 text-sm underline"
                onClick={() =>
                  setF({ social: f.social.filter((_, j) => j !== i) })
                }
              >
                {`הסרת רשת ${i + 1}`}
              </button>
            </div>
          ))}
          {f.social.length < 6 && (
            <button
              type="button"
              className="self-start rounded-md border border-black px-3 py-1.5"
              onClick={() =>
                setF({
                  social: [
                    ...f.social,
                    { network: "instagram", url: "https://instagram.com/" },
                  ],
                })
              }
            >
              הוספת רשת חברתית
            </button>
          )}
        </fieldset>
      </section>

      <p
        role="alert"
        aria-live="polite"
        className={`min-h-6 ${state.error ? "text-red-700" : "text-green-800"}`}
      >
        {state.error ?? state.ok}
      </p>
      <button
        disabled={pending}
        className="self-start rounded-md bg-black px-6 py-2 text-white disabled:opacity-60"
      >
        שמירת הניווט
      </button>
    </form>
  );
}
