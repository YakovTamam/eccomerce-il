/* eslint-disable @typescript-eslint/no-require-imports */
// Far-away version of every car: colours baked into the corners, five draw calls, no cabin.
const { NodeIO, Document } = require("@gltf-transform/core"),
  { ALL_EXTENSIONS } = require("@gltf-transform/extensions"),
  F = require("@gltf-transform/functions"),
  X = require("meshoptimizer"),
  fs = require("fs");
const src = fs.readFileSync("site/app.js", "utf8"),
  base = {},
  INNER = /^(alcb?|stitch|veneer|cabin|screen|piano|seat|leather|darkm)$/;
for (const m of src.matchAll(/^\s+(\w+): (?:P|new T\.\w+)\(\{([^}]*)\}/gm)) {
  const c = /color: 0x([0-9a-f]{6})/.exec(m[2]);
  if (c)
    base[m[1]] = [0, 2, 4].map((i) => {
      const v = parseInt(c[1].slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
}
const kind = (n) =>
  /^(paint2?|gloss|blue2?|red|white)$/.test(n)
    ? "shell"
    : n === "glass"
      ? "glass"
      : n === "lamp"
        ? "lamp"
        : n === "tail"
          ? "tail"
          : /^(rim|metal|titan|disc)$/.test(n)
            ? "metal"
            : "dull";
(async () => {
  await X.MeshoptDecoder.ready;
  await X.MeshoptEncoder.ready;
  await X.MeshoptSimplifier.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "meshopt.decoder": X.MeshoptDecoder,
      "meshopt.encoder": X.MeshoptEncoder,
    });
  for (const car of JSON.parse(fs.readFileSync("site/cars.json"))) {
    const d = await io.read(`site/cars/${car.id}.glb`),
      out = {};
    await d.transform(F.dequantize());
    let was = 0;
    for (const node of d.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const W = node.getWorldMatrix();
      for (const p of mesh.listPrimitives()) {
        const n = p.getMaterial().getName().split(".")[0].split("_")[0];
        if (INNER.test(n)) continue;
        if (!base[n] && !car.mats[n]) console.log("?", car.id, n);
        const c = car.mats[n]?.c ?? base[n] ?? [0.02, 0.02, 0.02],
          a = p.getAttribute("POSITION"),
          P = new Float32Array(a.getCount() * 3),
          v = [];
        for (let i = 0; i < a.getCount(); i++) {
          a.getElement(i, v);
          for (let k = 0; k < 3; k++)
            P[i * 3 + k] =
              W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k];
        }
        const I = new Uint32Array(p.getIndices().getArray()),
          remap = X.MeshoptSimplifier.generatePositionRemap
            ? X.MeshoptSimplifier.generatePositionRemap(P, 3)
            : null,
          J = remap ? I.map((i) => remap[i]) : I;
        was += I.length / 3;
        const big = /^(paint2?|glass)$/.test(n),
          [S] = X.MeshoptSimplifier.simplify(
            J,
            P,
            3,
            Math.min(
              J.length,
              Math.max(
                36,
                Math.floor((I.length / 3) * (big ? 0.12 : 0.03)) * 3,
              ),
            ),
            big ? 0.008 : 0.03,
            big ? ["ErrorAbsolute"] : ["ErrorAbsolute", "Prune"],
          );
        const N = new Float32Array(P.length);
        for (let t = 0; t < S.length; t += 3) {
          const q = [S[t], S[t + 1], S[t + 2]].map((i) => [
              P[i * 3],
              P[i * 3 + 1],
              P[i * 3 + 2],
            ]),
            e = [0, 1, 2].map((k) => q[1][k] - q[0][k]),
            f = [0, 1, 2].map((k) => q[2][k] - q[0][k]),
            g = [
              e[1] * f[2] - e[2] * f[1],
              e[2] * f[0] - e[0] * f[2],
              e[0] * f[1] - e[1] * f[0],
            ];
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < 3; k++) N[S[t + j] * 3 + k] += g[k];
        }
        const o = (out[kind(n)] ??= { p: [], n: [], c: [], i: [] }),
          map = new Map();
        for (const i of S) {
          let j = map.get(i);
          if (j === undefined) {
            j = o.p.length / 3;
            map.set(i, j);
            const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
            for (let k = 0; k < 3; k++) {
              o.p.push(P[i * 3 + k]);
              o.n.push(N[i * 3 + k] / l);
              o.c.push(Math.round(Math.sqrt(Math.min(1, c[k])) * 255));
            }
          }
          o.i.push(j);
        }
      }
    }
    const D = new Document(),
      b = D.createBuffer(),
      sc = D.createScene();
    let tr = 0;
    for (const [k, o] of Object.entries(out).filter(([, o]) => o.i.length)) {
      tr += o.i.length / 3;
      const pr = D.createPrimitive()
        .setMaterial(D.createMaterial(k))
        .setIndices(
          D.createAccessor()
            .setType("SCALAR")
            .setArray(new Uint32Array(o.i))
            .setBuffer(b),
        )
        .setAttribute(
          "POSITION",
          D.createAccessor()
            .setType("VEC3")
            .setArray(new Float32Array(o.p))
            .setBuffer(b),
        )
        .setAttribute(
          "NORMAL",
          D.createAccessor()
            .setType("VEC3")
            .setArray(new Float32Array(o.n))
            .setBuffer(b),
        )
        .setAttribute(
          "COLOR_0",
          D.createAccessor()
            .setType("VEC3")
            .setNormalized(true)
            .setArray(new Uint8Array(o.c))
            .setBuffer(b),
        );
      sc.addChild(D.createNode(k).setMesh(D.createMesh(k).addPrimitive(pr)));
    }
    await D.transform(
      F.meshopt({ encoder: X.MeshoptEncoder, level: "medium" }),
    );
    fs.mkdirSync("hall/lite", { recursive: true });
    await io.write(`hall/lite/${car.id}.glb`, D);
    console.log(
      car.id,
      was,
      "->",
      tr,
      Object.keys(out).join(),
      fs.statSync(`hall/lite/${car.id}.glb`).size,
    );
  }
})();
