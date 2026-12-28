# 0040 — Seeing a watch on your own wrist: camera on one page, everything on the device

- **Context:** the founder asked that visitors of the `/the-safe` watch concept can open the camera and see the watch on their wrist. The whole site forbids the camera (`Permissions-Policy: camera=()`), and a picture of someone's hand and room is private.
- **Decision:** the camera is allowed on `/the-safe` only, on our own host (`tryOnHeaders` in `lib/security/headers.ts`). The hand is found on the device with MediaPipe Hand Landmarker, served from our own site (`public/demo/the-safe/ar`, about 22 MB before compression, loaded only when the visitor opens the camera or picks a photo). No picture is sent or stored.
- **Enforced, not only promised:** the page's CSP has `connect-src 'self'` with no pixels, and the tracker's usage reports to Google are switched off in our copy. The camera stops when the visitor leaves the view or hides the tab.
- **How it is placed:** position, direction and size come from the wrist and knuckles, assuming an average palm (88 mm wrist to knuckles). So the watch size on the wrist is an estimate; the page says so and has plus and minus. When half the hand is out of the picture we ask for the whole hand and do not guess.
- **Without a camera or permission:** the visitor picks a photo and can drag, resize and turn the watch.
- **Not included:** this is a marketing page, not a storefront block. No real phone was available for testing; iPhones use the slower processor path on purpose.
