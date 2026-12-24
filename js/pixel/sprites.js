// js/pixel/sprites.js
// Mọi hình trong cảnh, vẽ bằng khối cơ bản nên phóng to vẫn đúng một cỡ pixel. s: hệ số cỡ.
import { C, INK, Px, cached, hash, mix } from "./px.js";

const FLIP = (p) => { const q = new Px(p.w, p.h); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) q.a[y * p.w + x] = p.a[y * p.w + p.w - 1 - x]; return q; };

/* ---------- rồng con: 34 x 36 đơn vị, chân chạm y = 35 ---------- */
// view: 0 lưng, 1 nhìn trái, 2 mặt, 3 nhìn phải. pose: idle, blink, happy, air.
function dragonPx(view, s, pose = "idle") {
  if (view === 3) return FLIP(dragonPx(1, s, pose));
  const p = new Px(34 * s, 36 * s), u = (n) => n * s, pts = (l) => l.map(([x, y]) => [u(x), u(y)]);
  const E = (q, x, y, rx, ry, c) => q.ell(u(x), u(y), u(rx), u(ry), c), G = (q, l, c) => q.poly(pts(l), c);
  const air = pose === "air", up = pose === "happy" || air, wing = up ? -4 : 0, foot = air ? -1.2 : 0;
  const wings = (l) => p.part((q) => { for (const k of l) G(q, [[17 + k * 5, 22], [17 + k * 15, 15 + wing], [17 + k * 14, 20 + wing * 0.6], [17 + k * 15.5, 23 + wing * 0.4], [17 + k * 11, 24], [17 + k * 10, 27], [17 + k * 5, 27]], C.cream); });
  const eye = (x, y) => {
    if (pose === "blink") return p.rect(u(x - 1.6), u(y + 0.6), u(3.4), Math.max(1, u(0.9)), INK);
    if (pose === "happy") return p.line(pts([[x - 1.8, y + 1], [x, y - 1], [x + 1.8, y + 1]]), Math.max(1, u(1)), INK);
    E(p, x, y, 2, 2.7, INK);
    p.rect(u(x - 1.2), u(y - 1.9), Math.max(1, u(1.3)), Math.max(1, u(1.3)), "#ffffff");
  };
  if (view === 1) {
    p.part((q) => G(q, [[21, 27], [29, 28], [33, 22], [33, 29], [28, 33], [19, 33]], C.coral));
    p.part((q) => { for (const [x, y] of [[23, 9], [24.5, 14], [23, 19]]) G(q, [[x - 3, y - 2.5], [x + 3, y - 1.5], [x - 2, y + 3]], C.teal); });
    p.part((q) => G(q, [[16, 7], [21, 0.8], [23, 3], [20, 9]], C.white));
    p.part((q) => { E(q, 14.5, 33 + foot, 3.4, 2, C.coral); E(q, 21, 33, 3.4, 2, C.coral); });
    p.part((q) => { E(q, 18, 26, 6.6, 7, C.coral); E(q, 14.4, 27, 3, 5, C.cream); });
    p.part((q) => { E(q, 14, 13, 9.3, 8.2, C.coral); E(q, 6.6, 16, 5, 3.9, C.coral); E(q, 7, 18.2, 4.3, 1.7, C.cream[1]); });
    p.rect(u(3.4), u(14.2), Math.max(1, u(1)), Math.max(1, u(1)), C.coral[2]);
    eye(10.5, 11.5);
    E(p, 14.5, 16, 1.7, 1.1, C.pink[1]);
    p.part((q) => G(q, [[19, 21], [27, 14 + wing], [31, 17 + wing], [29, 21 + wing * 0.5], [30, 25 + wing * 0.4], [21, 27]], C.cream));
    p.part((q) => E(q, 14.5, 25, 1.8, 2.8, C.coral));
    return p;
  }
  if (view === 2) p.part((q) => G(q, [[22, 28], [29, 29], [31, 25], [32, 30], [27, 33], [20, 33]], C.coral));
  if (view === 2) wings([-1, 1]);
  p.part((q) => { for (const k of [-1, 1]) G(q, [[17 + k * 5, 7], [17 + k * 8, 0.8], [17 + k * 10.4, 2.2], [17 + k * 9.4, 9]], C.white); });
  p.part((q) => G(q, [[14.4, 6], [17, 0.6], [19.6, 6]], C.teal));
  p.part((q) => { for (const k of [-1, 1]) E(q, 17 + k * 4.4, 33 + (k > 0 ? foot : 0), 3.4, 2, C.coral); });
  p.part((q) => { E(q, 17, 26, 7.4, 7, C.coral); if (view === 2) E(q, 17, 27, 4.7, 5.6, C.cream); });
  p.part((q) => { for (const k of [-1, 1]) E(q, 17 + k * 7.6, 25 - (up ? 3 : 0), 1.8, 3, C.coral); });
  if (view === 0) wings([-1, 1]);
  p.part((q) => { E(q, 17, 13, 10.6, 8.3, C.coral); if (view === 2) E(q, 17, 17.2, 6.6, 3.4, C.cream); });
  if (view === 2) {
    eye(11.3, 12); eye(22.7, 12);
    for (const k of [-1, 1]) { E(p, 17 + k * 8.2, 16, 1.6, 1, C.pink[1]); p.rect(u(17 + k * 1.9 - 0.5), u(15.4), Math.max(1, u(1)), Math.max(1, u(1)), C.coral[2]); }
    if (pose === "happy") E(p, 17, 18.2, 2.4, 1.5, C.red[2]); else p.line(pts([[14.4, 18], [16, 19], [18, 19], [19.6, 18]]), Math.max(1, u(0.8)), C.coral[2]);
  } else {
    p.part((q) => { for (const [y, r] of [[7, 2.6], [12, 3], [17, 2.8]]) G(q, [[17 - r, y + 2], [17, y - 2.4], [17 + r, y + 2]], C.teal); });
    p.part((q) => { E(q, 17, 28, 2.8, 4.6, C.coral); E(q, 17, 32.5, 1.8, 2, C.teal); });
  }
  return p;
}
export const dragon = cached(dragonPx);

/* ---------- mèo đọc sách, lấy từ trang GitHub Profile của tác giả ---------- */
const CAT = ["...........................K....", "....K.....................KK....", "...KPK...................KPK....", "...KPPK.................KPPK....", "..KWPPPK..............KPPPWK....", "..KWPPPPK............KPPPPWK....", "..KWPPPPWKKKKKKKKKKKKWPPPPWK....", ".KWWPPPWHHHHHHHHHHHHHHWPPPWWK...", ".KWWWPPHHHHHHHHHHHHHHHHPPWWWK...", ".KWWWWHHHHhHHHHHHhHHHHHHWWWWK...", "KWWWWWWHHHWHHHHWHHHHWHHWWWWWWK..", "KWWWWWWWHWWHHWWWHWWHHWWHWWWWWWK.", "KWWWWKKKKKKWWWWWWWWWKKKKKKWWWWK.", "KWWWWKEeeEKWWWWWWWWWWKeeKWWWWWK.", "KWWWWWKKKKWWWWWWWWWWWWKKWWWWWWK.", "KWWWBBBWWWWWWWWWWWWWWWWBBBWWWWK.", "KWWBBBWWWWWWWNNNNNNWWWWWBBBWWWK.", "KWWWWWWWWWWWNNnNNnNNWWWWWWWWWWK.", "KWWWWWWWWWWWWNNNNNNWWWWWWWWWWWK.", "KWWWWWWWWWWKKKKKKKKKKWWWWWWWWWK.", "KWWWWWWWWWKMMMMMMMMMMKWWWWWWWWK.", "KWgggWWWWKMMMMMMMMMMMMKWWWgggWK.", ".KWWWWWWWKMMMTTTTTTMMMKWWWWWWK..", ".KWgggWWWKMMTTTTTTTTMMKWWgggWK..", "..KWWWWWWKMTTTTtTTTTMKWWWWWK....", "...KWWWWWWKTTTTtTTTKWWWWK.......", "....KKWWWWKTTTtTTTTKWWKK........", "......KKKKKKTTTtTTTKKKK.........", ".......WWWWKTTTtTTKWWWWDDD......", "......KWWWWKTTtTTKWWWDDDDDK.....", ".....KWWWWWWKTTTKWWDDDDDDDK.....", ".....KWWWWWWWKKKWWDDDDDDDDK.....",
  "....KWWWWWWWWWWWWWWDDDDDDDDDK...", "...KWWWWWWWWWWWWWWWDDDDDDDDDDK..", "..KWOOOOOOOOOOOOOOOOOOOOOOOOWK..", "..KWOQQQQQQQQQQOOQQQQQQQQQQOWK..", "..KWOQqqqqqqqQQOOQQqqqqqqqQOWK..", "..KWOQQQQQQQQQQOOQQQQQQQQQQOWK..", "..KWOQqqqqqQQQQOOQQqqqqqqqQOWK..", "..KWOQQQQQQQQQQOOQQQQQQQQQQOWK..", "..KWOQqqqqqqqQQOOQQqqqqQQQQOWK..", "..KWOOOOOOOOOOOOOOOOOOOOOOOOWK..", "..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..", "...KWWWK................KWWWK...", "...KKKKK................KKKKK..."];
export const cat = cached((blink) => {
  const p = new Px(32, 45).put(CAT, 0, 0, { K: "#2a2230", W: "#ffffff", P: "#f59ac0", H: "#2a2230", h: "#4a4058", E: "#ffffff", e: "#4a3426", B: "#ffb3cb", N: "#f59ac0", n: "#8f2f4a", M: "#8f1f3a", T: "#ff7aa8", t: "#d64f82", g: "#a9a4bd", D: "#2a2230", O: C.wood[2], Q: C.cream[0], q: C.wood[1] });
  if (blink) for (const x of [6, 7, 8, 9, 22, 23]) p.set(x, 13, "#2a2230");
  return p;
});

/* ---------- đồ trang trí. Mỗi hình đứng trên đáy khung ---------- */
const DECOR = {
  tree: (s, g = C.green) => new Px(26 * s, 34 * s).part((q) => q.rect(11 * s, 22 * s, 4 * s, 11 * s, C.wood)).part((q) => q.ell(13 * s, 13 * s, 11 * s, 11.5 * s, g)),
  pine: (s, g = C.green) => { const p = new Px(24 * s, 36 * s).part((q) => q.rect(10 * s, 29 * s, 4 * s, 6 * s, C.wood)); return [[20, 11, 11], [12, 9, 10], [4, 7, 9]].reduce((o, [y, r, h]) => o.part((q) => q.poly([[(12 - r) * s, (y + h) * s], [12 * s, (y - 3) * s], [(12 + r) * s, (y + h) * s]], g)), p); },
  bush: (s, g = C.green) => new Px(22 * s, 15 * s).part((q) => { q.ell(6 * s, 9.5 * s, 5 * s, 4.5 * s, g); q.ell(16 * s, 9.5 * s, 5 * s, 4.5 * s, g); q.ell(11 * s, 7.5 * s, 6.5 * s, 6.5 * s, g); }),
  mushroom: (s) => { const p = new Px(24 * s, 26 * s).part((q) => q.ell(12 * s, 19 * s, 4.6 * s, 6 * s, C.cream)).part((q) => { q.ell(12 * s, 11 * s, 11 * s, 9.5 * s, C.red); for (let y = Math.floor(13.5 * s); y < q.h; y++) for (let x = 0; x < q.w; x++) q.a[y * q.w + x] = null; }); for (const [x, y, r] of [[7, 8, 2.2], [15, 5, 2], [18, 10.5, 1.7], [11, 11.4, 1.4]]) p.ell(x * s, y * s, r * s, r * s, "#fff8e2"); return p; },
  crystal: (s, a = C.pink) => { const p = new Px(28 * s, 32 * s); for (const [x, w, h] of [[7, 5, 17], [21, 5, 20], [14, 6.5, 29]]) p.part((q) => { const t = 31 - h, l = [[x - w, t + 7], [x, t], [x + w, t + 7], [x + w * 0.8, 31], [x - w * 0.8, 31]].map(([i, j]) => [i * s, j * s]); q.poly(l, (u, v) => (v < -1 + 8 / h ? a[0] : u < -0.35 ? a[0] : u > 0.35 ? a[2] : a[1])); }); return p; },
  rock: (s, i = 0) => { const p = new Px(26 * s, 24 * s).part((q) => q.ell(13 * s, 12.5 * s, 11.5 * s, 10.5 * s, C.stone)); for (const [x, y, r] of i ? [[9, 9, 3], [17, 14, 3.4], [10, 17, 1.8]] : [[15, 8, 3], [8, 13, 2.6], [17, 16, 2.2]]) { p.ell(x * s, y * s, r * s, r * 0.8 * s, C.stone[2]); p.ell((x + 0.5) * s, (y + 0.7) * s, r * 0.7 * s, r * 0.5 * s, mix(C.stone[2], C.stone[1], 0.45)); } return p; },
  gem: (s, w = 1) => new Px(18 * s, 20 * s).part((q) => q.poly([[(9 - 4 * w) * s, 2 * s], [(9 + 4 * w) * s, 2 * s], [(9 + 7.6 * w) * s, 7 * s], [9 * s, 18.5 * s], [(9 - 7.6 * w) * s, 7 * s]], (u, v) => (v < -0.4 ? "#d9fff6" : u < -0.25 ? C.teal[0] : u > 0.3 ? C.teal[2] : C.teal[1]))),
  flower: (s, c = "#ff8fb8") => new Px(7, 10).put(["..c..", ".cyc.", "..c..", "..g..", ".gg..", "..g.."], 1, 2, { c, y: C.yellow[1], g: C.green[2] }),
  tuft: () => new Px(6, 5).put(["..g..", "g.g.g", ".ggg."], 0, 1, { g: C.green[2] }),
  lamp: (s) => new Px(14 * s, 32 * s).part((q) => q.rect(6 * s, 12 * s, 2.4 * s, 19 * s, C.wood)).part((q) => q.ell(7 * s, 7 * s, 5.4 * s, 5.8 * s, C.yellow)),
  snail: (s) => { const p = new Px(36 * s, 28 * s).part((q) => { q.ell(17 * s, 24 * s, 15 * s, 3.2 * s, C.cream); q.ell(30 * s, 16.5 * s, 4 * s, 6 * s, C.cream); q.line([[29 * s, 11 * s], [28 * s, 5 * s]], 1.6 * s, C.cream[1]); q.line([[32 * s, 11 * s], [33.5 * s, 5 * s]], 1.6 * s, C.cream[1]); }).part((q) => q.ell(14 * s, 13 * s, 10.5 * s, 10.5 * s, C.yellow)); swirl(p, 14 * s, 13 * s, 7.6 * s, 2 * s); p.ell(28 * s, 4.6 * s, 1.5 * s, 1.5 * s, INK); p.ell(33.5 * s, 4.6 * s, 1.5 * s, 1.5 * s, INK); return p; },
  rocket: (s, flame = 0) => { const p = new Px(32 * s, 54 * s), S = (l) => l.map(([x, y]) => [x * s, y * s]);
    if (flame) p.part((q) => q.ell(16 * s, 46 * s, 3.6 * s, (5 + flame) * s, C.yellow), C.red[1]);
    p.part((q) => { q.poly(S([[8, 27], [1.5, 38], [1.5, 46], [9, 41]]), C.coral); q.poly(S([[24, 27], [30.5, 38], [30.5, 46], [23, 41]]), C.coral); });
    p.part((q) => q.rect(11.5 * s, 41 * s, 9 * s, 4 * s, C.stone));
    p.part((q) => { q.ell(16 * s, 24 * s, 9.4 * s, 22 * s, C.white); for (let y = Math.floor(42 * s); y < q.h; y++) for (let x = 0; x < q.w; x++) q.a[y * q.w + x] = null; for (let y = 0; y < 13 * s; y++) for (let x = 0; x < q.w; x++) if (q.get(x, y)) q.set(x, y, x < 14 * s ? C.coral[0] : x > 19 * s ? C.coral[2] : C.coral[1]); });
    p.part((q) => q.ell(16 * s, 23 * s, 5 * s, 5 * s, C.yellow)).part((q) => q.ell(16 * s, 23 * s, 3 * s, 3 * s, C.blue));
    return p; },
  star: (s, w = 1) => new Px(26 * s, 26 * s).part((q) => q.poly(starPoints(13 * s, 13.6 * s, 11.6 * s, w), C.yellow)),
};
export function starPoints(cx, cy, r, w = 1) { return Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; return [cx + Math.sin(a) * q * w, cy - Math.cos(a) * q]; }); }
export function swirl(p, cx, cy, r, w, color = C.coral[1]) { p.line(Array.from({ length: 34 }, (_, i) => { const a = i * 0.36, q = r * (1 - i / 36); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), w, color); return p; }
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
export const cloud = cached((w, i = 0) => { const p = new Px(w, w * 0.42), h = p.h; for (const [y, c] of [[0, "#ffffff"], [h * 0.3, "#dbe8ff"]]) for (let k = 0; k < 5; k++) { const x = w * (0.18 + 0.16 * k), r = w * (0.1 + 0.09 * hash(k, i)); p._paint(0, y, w, h * 0.86, (a, b) => ((a - x) / (r * 1.3)) ** 2 + ((b - h * 0.68) / r) ** 2 <= 1, c); } return p; });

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
