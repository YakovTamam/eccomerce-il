import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
// Freezes a source model in its rest pose: plain triangles in car space (x forward, y up, z right, metres), one lump per part and material.
window.bake = async (id, file, c) => {
  const re = (s) => s && new RegExp(s),
    drop = re(c.drop),
    wheel = re(c.wheel),
    g = await new GLTFLoader().loadAsync(file),
    o = g.scene,
    v = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Vector3();
  o.updateMatrixWorld(true);
  for (const w of ["WheelFrontL", "WheelFrontR", "WheelRearL"]) {
    const x = o.getObjectByName(w);
    if (x) {
      console.log(
        w,
        x.position.toArray().map((a) => a.toFixed(2)),
        x.rotation
          .toArray()
          .slice(0, 3)
          .map((a) => +a.toFixed(2)) + "",
      );
      if (/Front/.test(w))
        x.quaternion.copy(o.getObjectByName("WheelRearL").quaternion);
    }
  }
  o.updateMatrixWorld(true);
  const lumps = {},
    b = new T.Box3(),
    doorOf = (m, bone) => {
      if (c.doors === "nodes") {
        let x = m;
        while (x) {
          if (x.name === "BodyDoorLColor1") return "doorA";
          if (x.name === "BodyDoorRColor1") return "doorB";
          x = x.parent;
        }
      }
      if (c.doors === "bones" && bone)
        return (
          {
            Bone001_02: "doorA",
            Bone003_04: "doorB",
            Bone002_03: "doorC",
            Bone004_05: "doorD",
          }[bone] ?? "body"
        );
      return "body";
    };
  o.traverse((m) => {
    if (!m.isMesh) return;
    const mat = m.material.name;
    if (drop?.test(mat)) return;
    const a = m.geometry.attributes,
      ix = m.geometry.index,
      N = a.position.count,
      P = new Float32Array(N * 3),
      Q = new Float32Array(N * 3),
      part = Array(N),
      nm = new T.Matrix3().getNormalMatrix(m.matrixWorld),
      fl = m.matrixWorld.determinant() < 0;
    for (let i = 0; i < N; i++) {
      m.getVertexPosition(i, v);
      v.applyMatrix4(m.matrixWorld).toArray(P, i * 3);
      n.fromBufferAttribute(a.normal, i);
      if (m.isSkinnedMesh) {
        q.fromBufferAttribute(a.position, i).addScaledVector(n, 0.001);
        m.applyBoneTransform(i, q);
        const p0 = m.getVertexPosition(i, new T.Vector3());
        n.copy(q.applyMatrix4(m.matrixWorld))
          .sub(p0.applyMatrix4(m.matrixWorld))
          .normalize();
      } else n.applyMatrix3(nm).normalize();
      n.toArray(Q, i * 3);
      let bone = null;
      if (m.isSkinnedMesh) {
        let w = -1;
        for (let k = 0; k < 4; k++)
          if (a.skinWeight.getComponent(i, k) > w) {
            w = a.skinWeight.getComponent(i, k);
            bone = m.skeleton.bones[a.skinIndex.getComponent(i, k)].name;
          }
      }
      part[i] = doorOf(m, bone);
    }
    const isW = wheel.test(mat);
    let far = 0;
    for (let t = 0; t < ix.count; t += 3) {
      const i = ix.getX(t),
        j = ix.getX(t + 1),
        k = ix.getX(t + 2),
        cx = (P[i * 3] + P[j * 3] + P[k * 3]) / 3,
        cz = (P[i * 3 + 2] + P[j * 3 + 2] + P[k * 3 + 2]) / 3;
      if (
        Math.abs(cx) > 1.6 ||
        Math.abs(cz) > 9 ||
        (P[i * 3 + 1] + P[j * 3 + 1] + P[k * 3 + 1]) / 3 > 2.4
      ) {
        far++;
        continue;
      }
      const key = (isW ? "wheel" : part[i]) + "|" + mat,
        L = (lumps[key] ??= { p: [], n: [] });
      for (const s of fl ? [i, k, j] : [i, j, k]) {
        L.p.push(P[s * 3], P[s * 3 + 1], P[s * 3 + 2]);
        L.n.push(Q[s * 3], Q[s * 3 + 1], Q[s * 3 + 2]);
        if (
          /paint|body|silver|Material.005|tire|rubber|Tire|Material.002/i.test(
            mat,
          )
        )
          b.expandByPoint(v.fromArray(P, s * 3));
      }
    }
    if (far) console.log("strays", mat, far);
  });
  const z = b.getSize(new T.Vector3()),
    m0 = b.getCenter(new T.Vector3()),
    k = c.len / z.z,
    out = (x, y, zz) => [(zz - m0.z) * k, (y - b.min.y) * k, -(x - m0.x) * k];
  console.log(id, "size", z.toArray().map((a) => +(a * k).toFixed(2)) + "");
  const doors = {};
  if (c.doors === "nodes")
    for (const [d, w] of [
      ["doorA", "BodyDoorLColor1"],
      ["doorB", "BodyDoorRColor1"],
    ])
      doors[d] = {
        at: out(...o.getObjectByName(w).getWorldPosition(v).toArray()),
      };
  if (c.doors === "bones")
    for (const [d, w] of [
      ["doorA", "Bone001_02"],
      ["doorB", "Bone003_04"],
      ["doorC", "Bone002_03"],
      ["doorD", "Bone004_05"],
    ]) {
      const x = o.getObjectByName(w),
        t = g.animations[0].tracks.find((t) => t.name === w + ".quaternion"),
        q0 = new T.Quaternion().fromArray(t.values, 0);
      let best = 0,
        qb = q0;
      for (let i = 0; i < t.times.length; i++) {
        const q1 = new T.Quaternion().fromArray(t.values, i * 4),
          a = q0.angleTo(q1);
        if (a > best) {
          best = a;
          qb = q1.clone();
        }
      }
      const A = x.matrixWorld.clone(),
        at = x.getWorldPosition(new T.Vector3());
      x.quaternion.copy(q0);
      x.updateWorldMatrix(true, false);
      const W0 = x.getWorldQuaternion(new T.Quaternion());
      x.quaternion.copy(qb);
      x.updateWorldMatrix(true, false);
      const D = x.getWorldQuaternion(new T.Quaternion()).multiply(W0.invert());
      if (D.w < 0) D.set(-D.x, -D.y, -D.z, -D.w);
      const s = Math.sqrt(1 - D.w * D.w);
      doors[d] = {
        at: out(...at.toArray()),
        axis: [D.z / s, D.y / s, -D.x / s],
        angle: 2 * Math.acos(D.w),
      };
    }
  const meta = [],
    bufs = [];
  let at = 0;
  for (const [key, L] of Object.entries(lumps)) {
    const n = L.p.length / 3,
      F = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      F.set(out(L.p[i * 3], L.p[i * 3 + 1], L.p[i * 3 + 2]), i * 6);
      F.set([L.n[i * 3 + 2], L.n[i * 3 + 1], -L.n[i * 3]], i * 6 + 3);
    }
    meta.push({ key, n, at });
    bufs.push(F);
    at += n * 6;
  }
  await fetch(`/raw/${id}.bin`, { method: "POST", body: new Blob(bufs) });
  await fetch(`/raw/${id}.json`, {
    method: "POST",
    body: JSON.stringify({ meta, doors }),
  });
  return doors;
};
