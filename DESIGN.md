# DESIGN.md — איקומרס.ישראל platform site

Scope: the marketing site (`app/(marketing)`). Merchant stores have their own per-store theme
(`lib/storefront/theme.ts`) and never use these colors. Brand source: `ops/design/brand.md`.
Tokens live in `app/(marketing)/landing.css` on `.lp-root`. Pages use the token names, never raw values.

Direction: **dark, calm, practical.** The logo and the violet stay. The decoration goes: no glass, no glow
behind every block, no gradient text. Its readers are small-shop owners, not developers. The page should
feel like a tool they can trust, so numbers and real screenshots matter more than effects. The direction
is not based on comparing real sites: the UXKIN library did not connect.

## Color

Dark only (`color-scheme: dark`). Contrast is measured on `--lp-bg`.

| Token            | Value                         | Role                                            |
| ---------------- | ----------------------------- | ----------------------------------------------- |
| `--lp-bg`        | `#06050f`                     | page background                                 |
| `--lp-surface`   | `#0e0b20`                     | cards, nav, inputs                              |
| `--lp-surface-2` | `#15112b`                     | raised or hovered surface, selected state       |
| `--lp-line`      | `rgba(255,255,255,.11)`       | borders and dividers                            |
| `--lp-text`      | `#f5f3ff`                     | body text and headings (18:1)                   |
| `--lp-muted`     | `#b4aed4`                     | secondary text (9:1)                            |
| `--lp-primary`   | `#7c3aed`                     | primary action color; white text on it is 5.7:1 |
| `--lp-grad-btn`  | `#6d28d9 → #9333ea → #c026d3` | primary button fill only (brand book)           |
| `--lp-link`      | `#22d3ee`                     | inline links and small highlights (11:1)        |
| `--lp-focus`     | `#67e8f9`                     | focus ring on every control, 2px, 3px offset    |
| `--lp-success`   | `#34d399`                     | success messages, "on" states                   |
| `--lp-warning`   | `#fbbf24`                     | warnings                                        |
| `--lp-error`     | `#f87171`                     | errors and destructive actions                  |

Rules:

- **One gradient on the page:** the primary button. The wordmark ".ישראל" keeps its gradient because it is
  part of the logo. No gradient on headings and no gradient washes behind sections.
- Magenta (`#d946ef`) appears only inside the logo and the button gradient.
- Meaning is never shown by color alone: an icon or a word goes with it.

## Typography

Heebo for everything (Hebrew and Latin), loaded once in `app/layout.tsx`. Weights: 400 body, 600 labels,
800 headings. Never 900.

| Token             | Size / line height               | Use                           |
| ----------------- | -------------------------------- | ----------------------------- |
| `--lp-fs-display` | `clamp(40px, 6vw, 80px)` / 1.0   | the H1 only                   |
| `--lp-fs-h2`      | `clamp(30px, 4.2vw, 48px)` / 1.1 | section headings              |
| `--lp-fs-h3`      | `22px` / 1.3                     | card and step titles          |
| `--lp-fs-lead`    | `19px` / 1.6                     | the paragraph under a heading |
| `--lp-fs-body`    | `17px` / 1.6                     | body text                     |
| `--lp-fs-small`   | `15px` / 1.5                     | captions, labels, footer      |
| `--lp-fs-xs`      | `13px` / 1.4                     | badges only                   |

- Body lines are at most 65ch (`max-width: 65ch`). The lead text is at most 56ch.
- Headings are tight (`letter-spacing: -0.02em`). Hebrew text is never all caps or tracked wide.
- A small "eyebrow" label above a heading is the exception, not a pattern: at most once on the page.

## Spacing

8px base: `--lp-s-1` 4 · `--lp-s-2` 8 · `--lp-s-3` 12 · `--lp-s-4` 16 · `--lp-s-5` 24 · `--lp-s-6` 32 ·
`--lp-s-7` 48 · `--lp-s-8` 64 · `--lp-s-9` 96.

- Section spacing: `--lp-s-9` on desktop, `--lp-s-8` on tablet, `--lp-s-7` on phone.
- Content width: `min(1180px, 100% - 48px)`, and a 16px side gutter on phones.
- Sections alternate text alignment and layout (text beside an image, a full-width table, a list). Not
  every section is centered.

## Shape and depth

- Radius: `--lp-r-sm` 10px (inputs, small chips) · `--lp-r-md` 14px (buttons, cards) · `--lp-r-lg` 20px
  (large panels, the final call to action) · `--lp-r-pill` 999px (badges).
- Two shadows only:
  - `--lp-shadow-1` for floating things (the nav, menus);
  - `--lp-shadow-btn` for the primary button.
  - Cards get a border, not a shadow.
- No `backdrop-filter` blur except on the sticky nav.

## Components

- **Primary button:** `--lp-grad-btn`, white 700 text, `--lp-r-md`, height 46px (56px for large).
  - Hover: brighter shadow. Disabled: 60% opacity and no shadow. Focus: the `--lp-focus` ring.
  - The label says exactly what happens ("פתחו חנות", "שליחה בווטסאפ").
  - At most one primary button per screen view.
- **Secondary button:** transparent fill, `--lp-line` border, text color. Hover: `--lp-surface-2`.
- **Quiet / link:** `--lp-link`, underlined on hover and focus.
- **Input:** `--lp-surface` fill, `--lp-line` border, `--lp-r-sm`, 46px tall, a visible label above it.
  - Focus: the `--lp-focus` ring.
  - Error: `--lp-error` border and a message under the field (`role="alert"`).
- **Card:** `--lp-surface`, 1px `--lp-line` border, `--lp-r-md`, `--lp-s-5` padding.
  - Cards in one row differ in content and size. No three identical cards with an icon on top.
- **Nav:** sticky. Logo on the start side, up to 3 links, one primary button. On phones only the logo and
  the primary button show.
- **FAQ:** native `<details>`; the summary row is at least 44px tall.
- **Footer:** logo, one line about the company, and legal links (accessibility statement, privacy).

## Imagery and icons

- Icons: lucide-react, 1.75 stroke, 20–24px, always `aria-hidden` next to text. No emoji as icons.
- Images: real screenshots of the platform's own example stores and dashboard, never invented customer
  logos, reviews or numbers.
  - Screenshots are served at 2× their displayed width (`sizes` matches the real width).
  - Every image has `alt`.
- Motion: optional and slow, and off under `prefers-reduced-motion`. Nothing moves behind body text.

## Migration status

The tokens are defined in `landing.css`, and radius and focus already use them. The landing page still has
some raw font sizes and the AI tells that this file forbids (gradient text, glass, glow). These get cleaned
up when the page is rebuilt.
