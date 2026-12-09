/**
 * Brand mark "2א" (2026-12-09): a striped shop awning over a chat bubble with three dots —
 * a local shop you run by chatting. Single source for files, icons and OG images.
 */
export const BRAND_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="איקומרס.ישראל"><defs><linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d28d9"/><stop offset=".55" stop-color="#9333ea"/><stop offset="1" stop-color="#c026d3"/></linearGradient><linearGradient id="bm-g2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d946ef"/><stop offset=".5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><path d="M10 8h44l4 14H6z" fill="url(#bm-g)"/><path d="M21 8h11v14H18zM43 8h11l4 14H46z" fill="#fff" opacity=".28"/><path d="M6 22a6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0 6.5 6.5 0 0 0 13 0z" fill="url(#bm-g)"/><path d="M14 34h36a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H31l-10 7v-7h-7a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5z" fill="url(#bm-g2)"/><circle cx="24" cy="43.5" r="2.8" fill="#fff"/><circle cx="32" cy="43.5" r="2.8" fill="#fff"/><circle cx="40" cy="43.5" r="2.8" fill="#fff"/></svg>`;

export const BRAND_MARK_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(BRAND_MARK_SVG).toString("base64")}`;
