import { describe, expect, it } from "vitest";
import {
  defaultLayout,
  describeLayout,
  layoutSchema,
  readLayout,
  resolveNav,
} from "@/lib/theme/layout";

const cats = [
  { id: "00000000-0000-4000-8000-000000000001", slug: "rings", name: "טבעות" },
  {
    id: "00000000-0000-4000-8000-000000000002",
    slug: "earrings",
    name: "עגילים",
  },
];

describe("store layout (navigation as data)", () => {
  it("defaults: header categories + ☰, side menu, bottom bar home · categories · cart", () => {
    expect(readLayout({})).toEqual(defaultLayout);
    expect(readLayout(null)).toEqual(defaultLayout);
    expect(
      resolveNav(defaultLayout.bottomBar.items, cats).map((r) => r.label),
    ).toEqual(["דף הבית", "קטגוריות", "עגלה"]);
    expect(
      resolveNav(defaultLayout.header.links, cats).map((r) => r.label),
    ).toEqual(["טבעות", "עגילים"]);
  });

  it("broken stored JSON falls back to the defaults instead of breaking the store", () => {
    expect(readLayout({ layout: { bottomBar: { items: "x" } } })).toEqual(
      defaultLayout,
    );
  });

  it("resolves every kind; deleted categories are dropped; whatsapp builds a wa.me link", () => {
    const r = resolveNav(
      [
        { kind: "category", categoryId: cats[1].id },
        {
          kind: "category",
          categoryId: "00000000-0000-4000-8000-000000000009",
        },
        { kind: "link", label: "מבצעים", href: "/pages/sale" },
        { kind: "whatsapp", phone: "+972501234567", message: "שלום" },
        { kind: "menu", label: "עוד" },
        { kind: "cart" },
      ],
      cats,
    );
    expect(r).toEqual([
      {
        type: "link",
        href: "/category/earrings",
        label: "עגילים",
        icon: "tag",
      },
      {
        type: "link",
        href: "/pages/sale",
        label: "מבצעים",
        icon: "info",
        external: false,
      },
      {
        type: "link",
        href: "https://wa.me/972501234567?text=%D7%A9%D7%9C%D7%95%D7%9D",
        label: "וואטסאפ",
        icon: "chat",
        external: true,
      },
      { type: "menu", label: "עוד", icon: "menu" },
      { type: "cart", href: "/cart", label: "עגלה", icon: "cart" },
    ]);
  });

  it("validates: 2–5 bottom buttons, safe links only, phone format", () => {
    const bottom = (items: unknown[]) =>
      layoutSchema.safeParse({ bottomBar: { enabled: true, items } }).success;
    expect(bottom([{ kind: "home" }])).toBe(false);
    expect(bottom(Array(6).fill({ kind: "home" }))).toBe(false);
    expect(bottom([{ kind: "home" }, { kind: "cart" }])).toBe(true);
    expect(
      bottom([
        { kind: "home" },
        { kind: "link", label: "x", href: "javascript:alert(1)" },
      ]),
    ).toBe(false);
    expect(
      bottom([{ kind: "home" }, { kind: "whatsapp", phone: "050-1234567" }]),
    ).toBe(false);
    expect(
      bottom([{ kind: "home" }, { kind: "category", categoryId: "rings" }]),
    ).toBe(false);
  });

  it("describes a layout in Hebrew for draft summaries", () => {
    const lines = describeLayout(
      layoutSchema.parse({
        bottomBar: {
          enabled: false,
          items: [{ kind: "home" }, { kind: "cart" }],
        },
      }),
      cats,
    );
    expect(lines).toEqual([
      "כותרת עליונה: טבעות · עגילים + כפתור ☰",
      "תפריט צד: דף הבית · טבעות · עגילים · עגלת קניות + עמודי מידע משפטי",
      "תפריט תחתון: כבוי",
    ]);
  });
});
