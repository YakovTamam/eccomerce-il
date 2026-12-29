# "אם האתר שלכם היה חנות אמיתית"

פריים הפתיחה של סדרת הסרטונים (נדחה על ידי המייסד בגלל רמת הדמויות, לא לשימוש). התסריט: `ops/marketing/drafts/2026-12-29-3d-viral-series.md`.

- `opening.jpg`: הפריים עם הכותרת. `opening-clean.jpg`: בלי כותרת.
- `src/`: הכול נבנה בקוד, בלי מודלים קנויים ובלי כלי תמונות בתשלום. הדמויות, השמות והחנות אינם אמיתיים.

Render: `python shop.py out.png 1080 1920 40` (needs `bpy`, `scipy`, `scikit-image`), then `node title.cjs out.png opening.jpg`.
