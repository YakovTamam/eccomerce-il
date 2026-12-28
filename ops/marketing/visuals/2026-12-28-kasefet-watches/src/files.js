// The hand tracker's two big files: fetched ahead of time, well packed, and kept in the browser's storage for the next visit.
/* global __TRACKER__ -- written by the build: { v: a name that changes with the files, wasm, task: their unpacked sizes } */
export const BASE = "/demo/the-safe/ar/";
export const V = `?v=${__TRACKER__.v}`;
const BIG = { wasm: "vision_wasm_internal.wasm", task: "hand_landmarker.task" },
  TOTAL = __TRACKER__.wasm + __TRACKER__.task,
  BOX = "the-safe-tracker-";
let all = null;
const got = { wasm: 0, task: 0 };

/** The visitor asked to save data, or is on a very slow line: nothing is fetched before it is needed. */
export const thrifty = () => {
  const c = navigator.connection;
  return !!c && (c.saveData || /2g/.test(c.effectiveType ?? ""));
};
/** How much has arrived, 0 to 100. */
export const percent = () => Math.floor(((got.wasm + got.task) / TOTAL) * 100);

async function read(res, k) {
  // counts what arrives; a file of the wrong size is refused
  if (!res.ok || !res.body) throw Error(`tracker file: ${res.status}`);
  const n = __TRACKER__[k],
    out = new Uint8Array(n),
    r = res.body.getReader();
  let at = 0;
  got[k] = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    if (at + value.length > n) {
      r.cancel().catch(() => {});
      throw Error("tracker file: too long");
    }
    out.set(value, at);
    got[k] = at += value.length;
  }
  if (at !== n) throw Error("tracker file: cut short");
  return out;
}
async function box() {
  // storage can be off (private window) or full: then the browser's ordinary cache does the work
  try {
    for (const n of await caches.keys())
      if (n.startsWith(BOX) && n !== BOX + __TRACKER__.v)
        await caches.delete(n);
    return await caches.open(BOX + __TRACKER__.v);
  } catch {
    return null;
  }
}
async function one(k, store) {
  const url = BASE + BIG[k];
  try {
    const kept = await store?.match(url + V);
    if (kept) return await read(kept, k);
  } catch {
    /* fetch it again */
  }
  let bad;
  for (const u of [`${url}.br${V}`, url + V])
    try {
      const b = await read(await fetch(u, { priority: "low" }), k);
      store
        ?.put(
          url + V,
          new Response(b, {
            headers: { "content-type": "application/octet-stream" },
          }),
        )
        .catch(() => {});
      return b;
    } catch (e) {
      bad = e;
    } // the packed copy first, the plain one if that fails
  throw bad;
}
/** Both files, from storage or from our site. Asking twice does not fetch twice; after a failure it can be asked again. */
export function fetchTracker() {
  return (all ??= (async () => {
    const store = await box();
    for (const f of ["vision_bundle.mjs", "vision_wasm_internal.js"])
      fetch(BASE + f + V, { priority: "low" }).catch(() => {});
    const [wasm, task] = await Promise.all([
      one("wasm", store),
      one("task", store),
    ]);
    return { wasm, task };
  })().catch((e) => {
    all = null;
    throw e;
  }));
}
/** The tracker is running: the copies in memory can go. */
export const release = () => {
  all = null;
};
