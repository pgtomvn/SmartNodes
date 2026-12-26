// js/pixel/sprites.js
// Mọi hình trong cảnh, vẽ bằng khối cơ bản nên phóng to vẫn đúng một cỡ pixel. s: hệ số cỡ.
import { INK, Px, cached, hash, mix } from "./px.js";
import { DECOR } from "./decorArt.js";
export { FRAMES, starPoints, swirl } from "./decorArt.js";
export { ACTS, dragon, loadDragon } from "./dragonSheet.js";

export const decor = cached((name, s = 1, ...rest) => DECOR[name](s, ...rest));

/* ---------- hành tinh trên trời ---------- */
export const planet = cached((r, colors, ring, craters) => {
  const m = ring ? r * 0.95 : 2, w = 2 * (r + m) + 2, cx = w / 2, cy = r + 3, p = new Px(w, 2 * r + 6);
  const half = (front) => (x, y) => { const dx = (x - cx) / (r * 1.85), dy = (y - cy - dx * -r * 0.5) / (r * 0.42), d = dx * dx + dy * dy; return d <= 1 && d >= 0.58 && (front ? dy > 0 : dy <= 0); };
  const ringPart = (front) => { const q = new Px(p.w, p.h); q._paint(0, 0, p.w, p.h, half(front), (u, v, x, y) => ring[(Math.abs(x - cx) / r) % 0.5 > 0.25 ? 1 : 0]); p.draw(q.outline()); };
  if (ring) ringPart(false);
  p.part((q) => q.ell(cx, cy, r, r, (u, v, x, y) => {
    const n = colors.length, stripe = Math.min(n - 1, Math.floor(((v + 0.16 * u + 1) / 2) * n)), c = colors[Math.max(0, stripe)], t = u * 0.6 + v * 0.7;
    if (t > 0.42 && (t > 0.55 || (x + y) % 2)) return mix(c, "#4a2a7a", 0.28);
    return t < -0.62 ? mix(c, "#ffffff", 0.45) : c;
  }));
  if (craters) for (const [a, b, k] of [[-0.35, -0.3, 0.22], [0.3, 0.05, 0.28], [-0.2, 0.45, 0.18], [0.35, -0.55, 0.13]]) p.ell(cx + a * r, cy + b * r, k * r, k * r * 0.85, mix(colors[0], "#4a2a7a", 0.25));
  if (ring) ringPart(true);
  return p;
});
// Mây: các cụm tròn chồng nhau, đỉnh trắng, bụng xanh nhạt, đáy hơi phẳng.
export const cloud = cached((w, i = 0) => {
  const h = Math.round(w * 0.44), p = new Px(w, h), puffs = Array.from({ length: 6 }, (_, k) => { const q = k / 5, r = w * (0.085 + 0.1 * Math.sin(Math.PI * (0.12 + 0.76 * q)) + 0.035 * hash(k, i)); return { x: w * 0.12 + w * 0.76 * q, y: h * 0.8 - r * 0.72, r }; });
  p._paint(0, 0, w, h * 0.86, (x, y) => puffs.some((c) => ((x - c.x) / c.r) ** 2 + ((y - c.y) / c.r) ** 2 <= 1) || (y > h * 0.62 && Math.abs(x - w / 2) < w * 0.44 - (y - h * 0.62) * 0.6 && y < h * 0.84), (u, v, x, y) => {
    const lit = Math.max(...puffs.map((c) => { const a = (x - c.x) / c.r, b = (y - c.y) / c.r; return a * a + b * b <= 1.05 ? -0.45 * a - 0.9 * b : -1; })), t = lit - (y / h) * 0.5 + (((x + y) & 1) ? 0.09 : -0.09);
    return t > 0.05 ? "#ffffff" : t > -0.55 ? "#e8f0ff" : "#c6d8fb";
  });
  return p;
});

/* ---------- nửa hành tinh nổi: mặt trên có cỏ, phía dưới là đất đá chia lớp ---------- */
// rx, ry: mặt trên. deep: phần chìm. Tâm mặt trên nằm tại (rx + 3, ry + 3).
export const isle = cached((rx, ry, deep, grass, soil, seed = 0) => {
  const cx = rx + 3, cy = ry + 3, p = new Px(cx * 2, cy + ry + deep + 6), wob = (x) => 1.6 * Math.sin(x * 0.23 + seed) + 1.2 * Math.sin(x * 0.61 + seed * 2);
  const lip = (x) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  p.part((q) => {
    q._paint(0, cy, p.w, p.h, (x, y) => { const k = 1 - ((x - cx) / (rx * 0.985)) ** 2; return k > 0 && y < cy + lip(x) + deep * k ** 0.62 + wob(x) * k; }, (u, v, x, y) => {
      const d = (y - cy - lip(x)) / deep + 0.05 * Math.sin(x * 0.4 + seed), c = soil[d < 0.3 ? 0 : d < 0.62 ? 1 : 2];
      if (hash(Math.floor(x / 3), Math.floor(y / 2) + seed) > 0.93) return mix(c, "#ffffff", 0.25);
      return u > 0.45 && (u > 0.62 || (x + y) % 2) ? mix(c, "#2a1a5a", 0.25) : c;
    });
    q.ell(cx, cy, rx, ry, (u, v, x, y) => { const n = Math.sin(x * 0.047 + seed + Math.sin(y * 0.09) * 1.4) + Math.sin(y * 0.11 + x * 0.031 + seed * 3) + 0.4 * Math.sin(x * 0.21 + y * 0.33); return grass[n > 1.3 ? 0 : n < -1.35 ? 2 : 1]; });
    // Mép cỏ rủ xuống so le.
    for (let x = 0; x < p.w; x++) { const l = lip(x + 0.5), h = 2 + Math.floor(3 * hash(Math.floor(x / 2), seed)); if (l > 0) for (let k = -1; k < h; k++) q.set(x, cy + l + k, k < h - 1 ? grass[1] : grass[2]); }
  });
  for (let i = 0; i < rx * ry * 0.03; i++) { const a = hash(i, seed) * 6.28, r = Math.sqrt(hash(i, seed + 9)) * 0.9; const x = Math.round(cx + Math.cos(a) * r * rx), y = Math.round(cy + Math.sin(a) * r * ry); p.set(x, y, grass[2]).set(x + 1, y - 1, grass[2]).set(x - 1, y - 1, grass[2]); }
  return p;
});

/* ---------- phiến gạch: mặt trên và vách trước ---------- */
export const slab = cached((w, h, face, top, side) => new Px(w, h + face)
  .part((q) => { q.rect(1, 1, w - 2, h + face - 2, side[1]); q.rect(1, h + face - 3, w - 2, 2, side[2]); q.rect(1, 1, w - 2, h - 2, top[1]); q.rect(1, 1, w - 2, 1, top[0]); q.rect(1, 1, 1, h - 2, top[0]); q.rect(w - 2, 2, 1, h - 3, top[2]); for (const [x, y] of [[1, 1], [w - 2, 1], [1, h + face - 2], [w - 2, h + face - 2]]) q.set(x, y, null); }));
