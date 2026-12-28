# 0040 — Seeing a watch on your own wrist: camera on one page, everything on the device

- **Context:** the founder asked that visitors of the `/the-safe` watch concept can open the camera and see the watch on their wrist. The whole site forbids the camera (`Permissions-Policy: camera=()`), and a picture of someone's hand and room is private.
- **Decision:** the camera is allowed on `/the-safe` only, on our own host (`tryOnHeaders` in `lib/security/headers.ts`). The hand is found on the device with MediaPipe Hand Landmarker, served from our own site (`public/demo/the-safe/ar`, about 22 MB before compression, loaded only when the visitor opens the camera or picks a photo). No picture is sent or stored.
- **Enforced, not only promised:** the page's CSP has `connect-src 'self'` with no pixels, and the tracker's usage reports to Google are switched off in our copy. The camera stops when the visitor leaves the view or hides the tab.
- **How it is placed (second version, after the founder's first test on a phone):** the forearm itself is measured in every frame: cuts across it behind the wrist find both edges of the skin, which gives place, direction and width. The hand points give how far the arm is turned and a first size, assuming an average palm. The strap is built for the measured wrist and closes underneath with a clasp, so the watch stays on when the hand turns over. Size is an estimate; the page says so and has plus and minus.
- **When the hand is partly out of the picture:** the forearm measure carries on by itself; without an arm the watch fades out and we ask for the hand.
- **Without a camera or permission:** the visitor picks a photo and can drag, resize and turn the watch.
- **Not included:** this is a marketing page, not a storefront block. iPhones use the slower processor path on purpose.

## Loading (added 2026-12-28)

- **The page:** only the first watch is built before the page is usable; the others are built a few milliseconds per frame, the neighbours first, and never while something moves. A watch the visitor jumps to is finished at once.
- **The tracker files:** fetched when a watch is opened, not on the collection page, and not ahead of time when the visitor saves data or is on a 2G line. They are packed ahead of time with Brotli (21.6 MB unpacked, 8.0 MB on the line); if the packed copy arrives wrong, the plain file is used.
- **Kept in the browser:** the two big files go into Cache Storage under a name made from their contents, so a new version never mixes with an old one and the old one is deleted. If storage is off or full, the ordinary browser cache (30 days) does the work. Safari may delete it after about a week without a visit.
- **No service worker:** it would save about 0.3 s on the page itself and could show an old page after an update.
