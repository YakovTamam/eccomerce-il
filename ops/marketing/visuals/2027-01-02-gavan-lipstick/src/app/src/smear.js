// lipstick on glass. Two things are kept for every point of the mirror: how thick the lipstick is, and its colour. The light is worked out from the thickness, so every ridge the lipstick left is seen.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
// the mirror is a map of shades: cool to warm from side to side (u), light to deep from top to bottom (v)
export function shade(u, v) {
  const L = mix(0.755, 0.3, v ** 0.92), h = (mix(2, 47, u) * Math.PI) / 180, C = (0.095 + 0.092 * Math.sin(Math.PI * clamp(v * 0.84 + 0.04))) * (1 - 0.46 * u ** 2.4) * (1 - 0.3 * u * v), a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
}
export const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join()})`;
const hash = (i, j) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const FINISH = { matte: { spec: 0.05, pow: 5, bump: 1.25, lift: 0.02 }, satin: { spec: 0.3, pow: 16, bump: 1, lift: 0 }, gloss: { spec: 1, pow: 34, bump: 0.8, lift: 0 } };
export class Glass {
  constructor(canvas, w, h, wide = 78) { canvas.width = w; canvas.height = h; this.w = w; this.h = h; this.R = wide / 2; this.x = canvas.getContext("2d"); this.t = new Float32Array(w * h); this.a = new Float32Array(w * h); this.b = new Float32Array(w * h); this.c = new Float32Array(w * h * 3); this.fin = FINISH.satin; this.n = 0; this.ink = 0; }
  clear() { this.t.fill(0); this.b.fill(0); this.a.fill(0); this.x.clearRect(0, 0, this.w, this.h); this.ink = 0; }
  start(x, y) { this.p = [x, y]; this.d = null; this.len = 0; this.n += 97; }
  to(x, y, rgb) { // the lipstick is pulled from where it was to here
    const [x0, y0] = this.p, D = Math.hypot(x - x0, y - y0); if (D < 1.5) return; const want = [(x - x0) / D, (y - y0) / D], was = this.d || want, n = Math.ceil(D / 0.8); let q = [x0, y0]; const c0 = this.rgb || rgb; if (!this.d) this.rgb = rgb; const from = this.d ? c0 : rgb;
    for (let i = 1; i <= n; i++) { const k = i / n, s = clamp((i * 0.8) / 14); let dx = mix(was[0], want[0], s), dy = mix(was[1], want[1], s); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const px = mix(x0, x, k), py = mix(y0, y, k); this.len += D / n; this.row(px, py, dx, dy, [0, 1, 2].map((j) => mix(from[j], rgb[j], k))); this.d = [dx, dy]; q = [px, py]; }
    this.p = q; this.rgb = rgb; const m = this.R + 6; this.paint(Math.min(x0, x) - m, Math.min(y0, y) - m, Math.max(x0, x) + m, Math.max(y0, y) + m);
  }
  row(px, py, dx, dy, rgb) { // one line across: what each hair's breadth of the lipstick leaves
    const R = this.R, { w, h, t, a, c, n, len } = this, soft = clamp(len / 26);
    for (let s = -R; s <= R; s += 0.62) {
      const e = s / R, E = Math.abs(e), ends = 1 - soft, bow = 5 * (1 - e * e), X = px - dy * s + dx * bow, Y = py + dx * s + dy * bow, x = Math.round(X), y = Math.round(Y); if (x < 0 || y < 0 || x >= w || y >= h || (ends > 0 && E > Math.sqrt(soft) * 0.96 + 0.16 * noise(s * 0.3 + n, 3))) continue;
      const hair = noise(s * 0.5 + n, len * 0.006), wide = noise(s * 0.16 + n, len * 0.012), dry = noise(s * 0.55 + n * 3, len * 0.028), edge = Math.exp(-(((E - 0.9) / 0.085) ** 2)), press = 0.52 + 0.3 * hair + 0.42 * wide - 0.34 * dry + 0.42 * edge + 0.7 * ends * (1 - ends), cover = clamp((press - 0.3) * 5) * clamp((1.0 - E) * R * 0.9) , i = y * w + x; if (cover <= 0.02) continue;
      const k = Math.max(cover, 0.25); t[i] = mix(t[i], clamp(press, 0.1, 1.6) * 4.2 + t[i] * 0.12, k); a[i] = Math.max(a[i], cover); const q = i * 3, tone = 0.95 + 0.1 * hair; for (let j = 0; j < 3; j++) c[q + j] = mix(c[q + j], rgb[j] * tone, k); this.ink++;
    }
  }
  paint(x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) { // the light comes from the bulbs, above and on the left
    const { w, h, t, a, c, fin } = this; x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return; const im = this.x.createImageData(x1 - x0, y1 - y0), o = im.data, b = this.b, T = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : b[y * w + x]), al = (i) => (4 * a[i] + 2 * (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) / 16;
    for (let y = Math.max(1, y0 - 3); y < Math.min(h - 1, y1 + 3); y++) for (let x = Math.max(1, x0 - 3); x < Math.min(w - 1, x1 + 3); x++) { const i = y * w + x; b[i] = (4 * t[i] + 2 * (t[i - 1] + t[i + 1] + t[i - w] + t[i + w]) + t[i - w - 1] + t[i - w + 1] + t[i + w - 1] + t[i + w + 1]) / 16; }
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * w + x; if (!x || !y || x === w - 1 || y === h - 1 || a[i] < 0.02) continue; const B = 0.5 * fin.bump, gx = (T(x + 1, y) - T(x - 1, y) + 0.5 * (T(x + 2, y) - T(x - 2, y))) * B, gy = (T(x, y + 1) - T(x, y - 1) + 0.5 * (T(x, y + 2) - T(x, y - 2))) * B, l = 1 / Math.hypot(gx, gy, 1), d = (0.42 * gx + 0.5 * gy + 0.76) * l, sp = fin.spec * clamp((0.24 * gx + 0.29 * gy + 0.927) * l) ** fin.pow * clamp(0.25 + Math.hypot(gx, gy) * 1.6), f = 0.36 + 0.84 * clamp(d, 0.1, 1.15) + fin.lift, q = i * 3, p = ((y - y0) * (x1 - x0) + x - x0) * 4;
      o[p] = (c[q] * f + sp) * 255; o[p + 1] = (c[q + 1] * f + sp * 0.93) * 255; o[p + 2] = (c[q + 2] * f + sp * 0.84) * 255; o[p + 3] = al(i) * 255;
    }
    this.x.putImageData(im, x0, y0);
  }
}
