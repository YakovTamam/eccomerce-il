Hand tracker for the "see it on your wrist" part of /the-safe. Loaded only when a visitor opens it.
- vision_bundle.mjs, vision_wasm_internal.js, vision_wasm_internal.wasm: @mediapipe/tasks-vision 1.5.0, Apache-2.0 (LICENSE.txt).
- hand_landmarker.task: Google's hand landmark model (float16), Apache-2.0.
CHANGED FILE: in vision_bundle.mjs the usage reports to Google are switched off (search for "usage reports").
The page's content rules (lib/security/headers.ts, tryOnHeaders) also block any request outside our own site.
See docs/decisions/0040-watch-try-on-camera.md.
