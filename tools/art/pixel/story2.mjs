// Tranh truyện của bốn hành tinh mới: Hai Mùa, Chuông, Vành Đai (trang 13 tới 24) và Vườn Sao (trang 28 tới 31).
// Dụng cụ vẽ mượn của story.mjs. Chạy bằng story.mjs, không chạy riêng file này.
import { C, INK, Px, hash } from "../../../js/pixel/px.js";
import { THEMES } from "../../../js/pixel/scene.js";
import { DECOR, starPoints } from "../../../js/pixel/decorArt.js";
import { babySnail, bellShape, chirp, granny, pip, puffy, sprout, starling, tica, uncle } from "./cast.mjs";
import { DAWN, GOLD, H, HUES, LIGHT, NIGHT, W, arc, bayer, blend, comet, curve, dragon, each, flip, flowers, glow, land, lay, line, mid, mounts, note, orb, page, puff, put, rays, rim, road, shadow, sky, spark, spikes, spots, stars, step, sun, tint, trail } from "./story.mjs";

const { season, bell, ring, garden, night, hill } = THEMES;
const ICE = ["#ffffff", "#e2eefc", "#b4cdf0"], TAU = Math.PI * 2;

/* ================= dụng cụ riêng ================= */
// Cây mọc nghiêng theo mặt cong của hành tinh: gốc ở (x, y), ngả một góc a.
const lean = (x, y, a, s) => (u, v) => [x + (u * Math.cos(a) + v * Math.sin(a)) * s, y + (u * Math.sin(a) - v * Math.cos(a)) * s];
const pineAt = (p, x, y, a, s, c) => { const k = lean(x, y, a, s); p.part((q) => q.line([k(0, 0), k(0, 6)], 2.4 * s, C.wood[1])); for (const [v, r, h] of [[3, 8.4, 12], [10, 6.8, 11], [17, 5, 11]]) p.part((q) => q.poly([k(-r, v), k(0, v + 1.4), k(r, v), k(0, v + h)], c)); return p; };
const treeAt = (p, x, y, a, s, c) => { const k = lean(x, y, a, s); p.part((q) => q.line([k(0, 0), k(0, 12)], 3 * s, C.wood[1])); return p.part((q) => { for (const [u, v, r] of [[-4.6, 14, 5], [4.6, 14, 5], [5, 20, 5.4], [-5, 20, 5.4], [0, 25, 6], [0, 18, 5.4]]) q.ell(...k(u, v), r * s, r * s, c); }); };
// Mặt đất chia đôi: bên trái đường ranh là a, bên phải là b.
const halves = (p, seam, a, b) => { const l = new Px(W, H), r = new Px(W, H); a(l); b(r); each(p, 0, 0, W, H, (x, y, i) => { const c = (x + bayer(x, y) * 3 < seam(y) ? l : r).a[i]; if (c) p.a[i] = c; }); return p; };
const snowfall = (p, n, seed, inside, h = H) => { for (const [x, y, v] of spots(n, seed, h)) if (inside(x, y)) (v > 0.75 ? spark(p, x, y, 1) : p.rect(x, y, v > 0.4 ? 2 : 1, v > 0.4 ? 2 : 1, "#ffffff")); return p; };
const petals = (p, n, seed, inside, h = H) => { for (const [x, y, v] of spots(n, seed, h)) if (inside(x, y)) p.rect(x, y, 2, 1, C.pink[v > 0.5 ? 0 : 1]).set(x + (v > 0.5 ? 0 : 1), y + 1, C.pink[1]); return p; };
export const bubble = (p, x, y, rx, ry, tx, ty) => p.part((q) => { const k = Math.sign(tx - x) * rx * 0.3; q.ell(x, y, rx, ry, ["#ffffff", LIGHT, C.cream[1]]); q.poly([[x + k - 5, y + ry * 0.7], [x + k + 5, y + ry * 0.7], [tx, ty]], C.cream[1]); });
// Mũi tên theo các điểm pts, đầu nhọn ở điểm cuối.
export const arrow = (p, pts, w, c, ink = INK) => p.part((q) => { const [[a, b], [x, y]] = pts.slice(-2), n = Math.hypot(x - a, y - b), u = ((x - a) / n) * w, v = ((y - b) / n) * w; q.line(pts, w, c[1]); q.poly([[x + u * 1.7, y + v * 1.7], [x - v * 1.7 - u * 0.4, y + u * 1.7 - v * 0.4], [x + v * 1.7 - u * 0.4, y - u * 1.7 - v * 0.4]], c); }, ink);
// Chuông lớn: thân bóng có hai đai, nơ trên đỉnh, quả lắc.
const bigBell = (r) => {
  const p = new Px(r * 2.3, r * 2.5), x = r * 1.15, y = r * 1.24;
  p.part((q) => q.ell(x, y + r * 0.98, r * 0.24, r * 0.24, C.yellow));
  p.part((q) => { q.ell(x, y - r * 1.02, r * 0.18, r * 0.2, C.yellow[2]); q.ell(x, y - r * 1.02, r * 0.07, r * 0.09, INK); });
  p.part((q) => { bellShape(q, x, y, r, "#000000"); each(q, 0, 0, q.w, q.h, (i, j, n) => { if (!q.a[n]) return; const v = (j - y) / r, half = v > 0.36 ? 0.72 + (Math.min(v, 0.72) - 0.36) * 0.78 : 0.6 + 0.12 * v, u = (i + 0.5 - x) / r / half, e = (bayer(i, j) - 0.5) * 0.16; q.a[n] = Math.abs(v - 0.42) < 0.05 || Math.abs(v + 0.36) < 0.03 ? C.yellow[2] : u + e < -0.62 ? C.yellow[1] : u + e < -0.36 ? C.yellow[0] : u + e < -0.24 ? "#ffffff" : u + e < -0.1 ? C.yellow[0] : u + e < 0.42 ? C.yellow[1] : u + e < 0.78 ? C.yellow[2] : C.wood[0]; }); });
  return p.part((q) => q.poly(starPoints(x + r * 0.08, y + r * 0.04, r * 0.24), C.yellow[0]), C.yellow[2]);
};
const waves = (p, x, y, rs, c, half = 0.6, sides = [0, Math.PI]) => { rs.forEach((r, i) => { for (const a of sides) for (const o of [0, 0.6]) arc(p, x, y, r + o, a - half, a + half, c, 1 - i * 0.2); }); return p; };
// Sao đội mũ ngủ.
const sleepy = (r, mood = "sleep", dx = 1) => { const s = starling(r, mood), p = new Px(s.w + r, s.h + r * 0.8), x = p.w / 2, y = r * 0.8; p.draw(s, r / 2, y); p.part((q) => q.poly([[x - r * 0.52, y + r * 0.62], [x - r * 0.1 * dx, y - r * 0.24], [x + r * 0.62 * dx, y - r * 0.5], [x + r * 0.96 * dx, y + r * 0.1], [x + r * 0.5 * dx, y - r * 0.02], [x + r * 0.52, y + r * 0.62]], C.blue)); p.part((q) => q.rect(x - r * 0.6, y + r * 0.46, r * 1.2, r * 0.26, ICE[1])); return p.part((q) => q.ell(x + r * 0.98 * dx, y + r * 0.22, r * 0.22, r * 0.22, ICE)); };
// Túi hạt sao: miếng vá tròn có n chấm đếm số, hot là chấm vừa thêm.
const DICE = [[], [[0, 0]], [[-1, 0], [1, 0]], [[-1, 0.8], [1, 0.8], [0, -0.9]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]];
const bag = (s, n, hot) => {
  const p = new Px(38 * s, 40 * s), x = 19 * s, S = (l) => l.map(([a, b]) => [a * s, b * s]);
  p.part((q) => q.ell(x, 8.6 * s, 10 * s, 3.8 * s, C.wood[2])); p.ell(x, 9 * s, 8 * s, 2.6 * s, C.yellow[1]);
  for (const [a, b] of [[14, 6.4], [23.6, 6.4], [19, 5]]) p.part((q) => q.poly(starPoints(a * s, b * s, 4.4 * s), C.yellow));
  p.part((q) => q.poly(S([[8.6, 8.4], [13, 10.6], [19, 11.4], [25, 10.6], [29.4, 8.4], [27.6, 14.4], [33.6, 20], [36, 29], [32.6, 36], [26, 38.6], [12, 38.6], [5.4, 36], [2, 29], [4.4, 20], [10.4, 14.4]]), C.wood));
  p.part((q) => { q.line(S([[10.4, 14.6], [19, 16], [27.6, 14.6]]), Math.max(2, 1.8 * s), C.red[1]); q.ell(26 * s, 17 * s, 2.4 * s, 2 * s, C.red); q.line(S([[26, 18], [28.4, 23]]), Math.max(1, 1.2 * s), C.red[1]); });
  p.part((q) => q.ell(x, 27.4 * s, 9.4 * s, 8.8 * s, [LIGHT, LIGHT, C.cream[1]]), C.wood[2]);
  DICE[n].forEach(([a, b], i) => p.part((q) => q.ell(x + a * 4 * s, (27.4 + b * 3.6) * s, (hot && i === n - 1 ? 2.8 : 2) * s, (hot && i === n - 1 ? 2.8 : 2) * s, hot && i === n - 1 ? C.yellow : C.coral), hot && i === n - 1 ? INK : C.coral[2]));
  return p;
};
// Mầm sao: thân, hai lá, trên ngọn là một ngôi sao.
const bud = (s) => { const p = new Px(16 * s, 24 * s), x = 8 * s; p.part((q) => { q.line([[x, 23 * s], [x, 10 * s]], Math.max(1, 1.4 * s), C.green[2]); for (const k of [-1, 1]) q.poly([[x, 20 * s], [x + k * 3 * s, 15.6 * s], [x + k * 7 * s, 15 * s], [x + k * 5 * s, 19.6 * s]], k < 0 ? C.green[0] : C.green[1]); }); return p.part((q) => q.poly(starPoints(x, 7.4 * s, 6.6 * s), C.yellow)); };
const chime = (s) => { const p = new Px(30 * s, 34 * s), P = (fn, k) => p.part(fn, k); P((q) => q.line([[15 * s, 0], [15 * s, 6 * s]], 1, C.wood[2])); for (const [x, h] of [[6, 13], [24, 13], [15, 8]]) p.line([[x * s, 8 * s], [x * s, (30 - h) * s]], 1, C.wood[2]); [[6, 15, C.teal], [24, 13, C.coral]].forEach(([x, h, c]) => P((q) => q.rect((x - 2) * s, 13 * s, 4 * s, h * s, (u) => c[u < -0.3 ? 0 : u > 0.4 ? 2 : 1]))); P((q) => q.poly(starPoints(15 * s, 21 * s, 6 * s), C.yellow)); return P((q) => q.poly([[15, 3], [27, 8], [27, 10.6], [3, 10.6], [3, 8]].map(([x, y]) => [x * s, y * s]), C.wood)); };
// Vành đai khổng lồ trên trời: bands là [từ, tới, màu] theo bán kính, tilt là độ nghiêng.
const halo = (p, cx, cy, rx, ry, bands, tilt = 0, k = 1, show = () => true) => each(p, 0, 0, W, H, (x, y, i) => { const u = x + 0.5 - cx, v = y + 0.5 - cy - u * tilt, d = Math.hypot(u / rx, v / ry), b = bands.find(([a, z]) => d >= a && d < z); if (b && p.a[i] && show(u, v, x, y)) p.a[i] = blend(p.a[i], hash(Math.round(d * 160), 7) > 0.8 ? "#ffffff" : b[2], (b[3] ?? 0.85) * k * (hash(x, y) > 0.94 ? 0.6 : 1)); });
const RINGS = [[0.66, 0.72, ring.leaf[0], 0.45], [0.73, 0.83, ring.grass[0]], [0.83, 0.86, ring.grass[2]], [0.875, 0.96, C.pink[0]], [0.96, 0.985, C.pink[1]], [1, 1.03, "#ffffff", 0.6]];

/* ================= trang 13 tới 24 ================= */
export const WORLDS = [
  // 13. Cả hành tinh nửa tuyết nửa hoa, Bông và Mầm đứng trên đỉnh đón Tí Tách dẫn bạn tới
  () => {
    const p = sky(page(), [season.sky[0], season.sky[0], season.sky[1], season.sky[2], season.sky[3]]), c = [142, 128], R = 76, at = (a, r = R) => [c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r];
    glow(p, c[0], 60, 110, 90, "#ffffff", 0.5); snowfall(p, 60, 311, (x) => x < 138, 90); petals(p, 46, 323, (x) => x > 146, 90);
    puff(p, 206, 22, 40, 3, ["#ffffff", season.sky[3], season.leaf[0]]);
    for (const [a, s] of [[-0.98, 0.8], [-0.56, 0.62], [-0.76, 1]]) pineAt(p, ...at(a, R - 2), a, s, ICE);
    for (const [a, s] of [[0.6, 0.72], [1.08, 0.8], [0.82, 1]]) treeAt(p, ...at(a, R - 2), a, s, season.leaf);
    const seam = (y) => c[0] + 4 * Math.sin(y * 0.16);
    p.part((q) => q.ell(...c, R, R, (u, v, x, y) => { const g = x < seam(y) ? ICE : season.grass, d = Math.hypot(u, v), n = hash(x * 1.3, y * 2.1); return d > 0.965 ? g[0] : u * 0.4 + v * 0.8 + bayer(x, y) * 0.2 > 0.42 || n < 0.03 ? g[2] : n > 0.97 ? g[0] : g[1]; }));
    flowers(p, [[160, 74, C.pink[1]], [176, 88, C.yellow[1]], [152, 96, C.coral[1]], [190, 104, C.pink[1]], [168, 108, C.white[1]], [196, 88, C.violet[1]]]);
    for (const [x, y, w] of [[116, 78, 10], [98, 96, 14], [124, 104, 9]]) p.ell(x, y, w, w * 0.34, ICE[0]).ell(x + 1, y + 2, w * 0.8, w * 0.2, ICE[2]);
    put(p, puffy(1.4, "cheer"), ...at(-0.29), 13); put(p, sprout(1.35, "cheer"), ...at(0.27), 12);
    for (let k = 0; k < 7; k++) for (let t = 0; t < 1; t += 0.004) p.rect(-6 + 70 * t, 112 - 78 * t ** 1.4 + (k - 3) * (1.7 - 0.7 * t), 1, 2, [C.violet[0], C.violet[0], C.pink[0], C.yellow[0], "#ffffff", C.yellow[0], C.pink[0]][k]);
    mid(p, tica(1.2, "happy", [-20, 12], -5), 82, 24);
    put(p, pip(1.15, "fly"), 20, 44); put(p, dragon(3, 1.45, "hop", 4), 46, 98);
    return p;
  },
  // 14. Cận cảnh hai ô gạch: ô tuyết của Bông, ô hoa của Mầm, mỗi ô đúng một việc
  () => {
    const p = page(), slab = (x, y, w, h, d, top, l, r) => p.part((q) => { q.poly([[x - w, y], [x, y + h], [x, y + h + d], [x - w, y + d]], l); q.poly([[x + w, y], [x, y + h], [x, y + h + d], [x + w, y + d]], r); q.poly([[x, y - h], [x + w, y], [x, y + h], [x - w, y]], top); });
    const mottle = (g) => (u, v, x, y) => { const n = hash(x * 1.3, y * 2.1), e = Math.abs(u) + Math.abs(v); return e > 0.93 && v > 0 ? g[0] : n < 0.05 || (e > 0.84 && v < 0) ? g[2] : n > 0.93 ? g[0] : g[1]; };
    halves(p, (y) => 104 + 3 * Math.sin(y * 0.2), (q) => { sky(q, [season.sky[0], season.sky[1], season.sky[2]], 0, 70); mounts(q, [[8, 34], [52, 42], [96, 36]], ICE[1], ICE[2], 0.5, 80); land(q, (x) => 60 + 3 * Math.sin(x * 0.06), [ICE[0], blend(ICE[1], ICE[2], 0.45), ICE[2]], { deep: 0.6 }); }, (q) => { sky(q, [season.leaf[1], season.leaf[0], season.sky[4]], 0, 70); mounts(q, [[122, 40], [168, 34], [206, 42]], season.grass[0], season.grass[1], 0.5, 80); land(q, (x) => 60 + 3 * Math.sin(x * 0.06), [season.grass[0], blend(season.grass[1], season.grass[2], 0.4), season.grass[2]], { deep: 0.6 }); });
    snowfall(p, 50, 401, (x) => x < 100); petals(p, 40, 411, (x) => x > 110);
    for (const [x, h] of [[60, 18], [74, 13]]) pineAt(p, x, 64, 0, h / 28, ICE); for (const [x, s] of [[134, 0.5], [150, 0.66]]) treeAt(p, x, 65, 0, s, season.leaf);
    put(p, dragon(2, 1.16, "think", 3), 104, 70, 15);
    put(p, puffy(1.75, "happy"), 25, 92, 22); put(p, sprout(1.6, "happy"), 183, 92, 20);
    slab(65, 88, 39, 14, 9, mottle(ICE), ICE[2], blend(ICE[2], C.blue[1], 0.4)); slab(143, 88, 39, 14, 9, mottle(season.grass), season.soil[0], season.soil[1]);
    for (let i = 0; i < 6; i++) { p.poly([[29 + i * 6, 91 + i * 2.2], [34 + i * 6, 92.8 + i * 2.2], [31.6 + i * 6, 97 + i * 2.2 + (i % 2) * 2]], ICE[0]); p.poly([[146 + i * 6, 103 - i * 2.2], [152 + i * 6, 101 - i * 2.2], [149 + i * 6, 107 - i * 2.2 + (i % 2) * 2]], season.grass[1]); }
    // hai bước nhảy có thể xảy ra, mỗi lần chỉ một
    for (const [x, c] of [[72, "#ffffff"], [136, C.pink[1]]]) for (let k = 0; k <= 8; k++) { const t = k / 8; p.part((q) => q.rect(Math.round(104 + Math.sign(x - 104) * 9 + (x - 104 - Math.sign(x - 104) * 9) * t), Math.round(70 + 14 * t - Math.sin(t * 3.14) * 8), 2, 2, c), blend(NIGHT, c, 0.2)); }
    flowers(p, [[120, 92, C.pink[1]], [143, 84, C.yellow[1]], [164, 92, C.coral[1]], [143, 101, C.pink[1]], [131, 83, C.white[1]], [156, 84, C.violet[1]]]);
    for (const [x, y, n] of [[50, 86, 1], [70, 80, 2], [82, 91, 1], [62, 96, 2]]) spark(p, x, y, n, "#ffffff");
    bubble(p, 62, 17, 17, 13, 42, 38); arrow(p, [[70, 24], [70, 15], [62, 11.6], [57, 14], [56, 18]], 3, C.blue);
    bubble(p, 146, 17, 17, 13, 166, 38); arrow(p, [[146, 26], [146, 14]], 3.4, C.coral);
    return p;
  },
  // 15. Cây to nửa tuyết nửa hoa, sao mắc trên ngọn, bóng mờ kể lại đường trượt và đường trèo
  () => {
    const p = page(), X = 104, floor = (x) => 94 + 3 * Math.sin(x * 0.05);
    halves(p, (y) => X + 3 * Math.sin(y * 0.15), (q) => { sky(q, [blend(season.sky[0], NIGHT, 0.2), season.sky[0], season.sky[1], season.sky[2]]); land(q, floor, ICE, { deep: 0.8 }); }, (q) => { sky(q, [blend(season.leaf[2], NIGHT, 0.2), season.leaf[1], season.leaf[0], season.sky[4]]); land(q, floor, season.grass, { deep: 0.8 }); });
    rays(p, X, 18, 13, 90, C.yellow[0], 0.7, 0.2); glow(p, X, 18, 60, 48, LIGHT, 0.9);
    p.part((q) => { q.poly([[84, 108], [94, 98], [97, 60], [111, 60], [114, 98], [124, 108]], (u) => (u < -0.02 ? C.wood[u > -0.5 ? 1 : 0] : u > 0.4 ? C.wood[2] : C.wood[1])); q.poly([[84, 108], [94, 98], [96, 82], [100, 82], [98, 100], [93, 108]], ICE); });
    p.part((q) => { for (const [x, y, r] of [[56, 62, 17], [66, 76, 11], [22, 74, 12], [38, 72, 15], [40, 54, 16], [16, 58, 15], [22, 46, 14], [6, 44, 14]]) for (const k of [-1, 1]) q.ell(X + k * x, y, r, r * 0.94, k < 0 ? ICE : season.leaf); });
    each(p, X, 30, W, 90, (x, y, i) => { if (season.leaf.includes(p.a[i]) && hash(x >> 1, y >> 1) > 0.95) p.a[i] = "#ffffff"; });
    for (const [x, y, h] of [[34, 87, 7], [46, 87, 5], [60, 88, 8], [72, 87, 6], [84, 86, 7]]) p.part((q) => q.poly([[x - 2.6, y - 2], [x + 2.6, y - 2], [x, y + h]], [ICE[0], ICE[0], ICE[2]]), C.blue[2]);
    // đường trượt phía tuyết, bậc hoa phía bên kia
    trail(p, curve(60, (t) => [88 - 74 * t ** 0.8, 38 + 66 * t ** 1.5, 3.4 + 3 * t]), [C.blue[1], C.blue[0], "#ffffff"]);
    for (const [x, y] of [[186, 84], [170, 70], [152, 58]]) p.part((q) => q.ell(x, y + 1, 8, 3.4, season.grass));
    put(p, tint(dragon(1, 0.88, "hop", 4), ICE[0], 0.5), 26, 92); put(p, tint(dragon(1, 0.88, "hop", 2), season.leaf[0], 0.5), 176, 70);
    for (let i = 0; i < 9; i++) spark(p, 168 - i * 4.4, 40 - i * 0.8 - Math.sin(i * 0.4) * 5, 0, "#ffffff");
    put(p, dragon(1, 1.02, "cheer", 1), 130, 50);
    mid(p, starling(13, "happy"), X, 20);
    put(p, puffy(0.95, "cheer"), 62, 110, 9); put(p, sprout(0.95, "cheer"), 146, 110, 9);
    snowfall(p, 34, 431, (x, y) => x < 98 && y < 100); petals(p, 34, 443, (x) => x > 110);
    return p;
  },
  // 16. Bông đổ mồ hôi giữa hoa, Mầm run giữa tuyết, Rồng Con đổi chỗ hai bạn, chuông gió reo trên đầu
  () => {
    const p = page(), X = 104;
    halves(p, (y) => X + 4 * Math.sin(y * 0.13), (q) => { sky(q, [blend(C.blue[2], NIGHT, 0.4), blend(season.sky[0], NIGHT, 0.15), season.sky[1]], 0, 72); mounts(q, [[16, 34], [62, 44], [100, 34]], ICE[1], ICE[2], 0.6, 80); land(q, (x) => 62 + 4 * Math.sin(x * 0.05), ICE, { deep: 0.9 }); }, (q) => { sky(q, [hill.sky[2], hill.sky[3], hill.sky[4]], 0, 72); sun(q, 188, 18, 9); mounts(q, [[118, 44], [160, 38], [206, 46]], season.grass[0], season.grass[1], 0.5, 80); land(q, (x) => 62 + 4 * Math.sin(x * 0.05), season.grass, { deep: 0.9 }); });
    for (const [x, s] of [[14, 0.7], [72, 0.6]]) pineAt(p, x, 66, 0, s, ICE); for (const [x, s] of [[136, 0.66], [200, 0.8]]) treeAt(p, x, 66, 0, s, season.leaf);
    snowfall(p, 110, 503, (x) => x < 98); petals(p, 24, 511, (x) => x > 112);
    const at = (a, rx = 64, ry = 13) => [X + Math.cos(a) * rx, 94 + Math.sin(a) * ry], loop = (from, to) => curve(24, (t) => at(from + (to - from) * t));
    arrow(p, loop(-0.5, -2.5), 3, C.blue);
    glow(p, X, 24, 60, 50, C.yellow[0], 0.8);
    put(p, sprout(1.6, "cold"), 38, 98, 20); put(p, puffy(1.7, "hot"), 170, 98, 20);
    put(p, dragon(2, 1.45, "cheer", 1), X, 100, 18); mid(p, chime(0.9), X, 17);
    arrow(p, loop(2.5, 0.6), 3, C.green);
    for (const [x, y, two] of [[74, 10], [130, 14, true], [80, 30, true]]) note(p, x, y, C.yellow[1], two);
    flowers(p, [[134, 104, C.pink[1]], [196, 110, C.coral[1]], [150, 84, C.yellow[1]], [190, 82, C.violet[1]], [200, 92, C.pink[1]], [126, 82, C.white[1]]]);
    return p;
  },
  // 17. Phố nhỏ ban đêm: Rồng Con giẫm lên viên gạch, chuông tháp rung, nhà này tới nhà kia mở mắt
  () => {
    const p = sky(page(), [NIGHT, bell.sky[0], bell.sky[1], bell.sky[2], bell.sky[3]], 0, 74), T = [122, 26];
    stars(p, 40, 601, 40, 0.9); puff(p, 60, 26, 36, 4, [bell.sky[3], bell.sky[2], bell.sky[2]]); puff(p, 196, 16, 34, 6, [bell.sky[3], bell.sky[2], bell.sky[2]]);
    land(p, () => 64, bell.grass.map((c) => blend(c, NIGHT, 0.3)), { deep: 0.8 });
    glow(p, ...T, 90, 64, GOLD, 1);
    const cx = (t) => 122 - 34 * t ** 1.4, hw = (t) => 5 + 46 * t;
    road(p, 64, H, cx, hw, bell.soil);
    for (let k = 0; k < 9; k++) { const t = (k / 9) ** 1.7, y = Math.round(64 + 48 * t), n = ((k + 1) / 9) ** 1.7, y2 = Math.round(64 + 48 * n); for (let x = cx(t) - hw(t); x < cx(t) + hw(t); x++) p.set(x, y, bell.soil[2]); for (let i = -3; i <= 3; i++) for (let j = y; j < y2; j++) { const u = (j - 64) / 48; p.set(cx(u) + ((i + (k % 2) / 2) / 3.5) * hw(u), j, bell.soil[2]); } }
    const house = (x, y, w, h, roof, awake) => {
      const k = awake ? 0 : 0.42, R = roof.map((c) => blend(c, NIGHT, k)), A = bell.grass.map((c) => blend(c, NIGHT, k * 1.1)), r = w * 0.13, big = w > 24;
      p.part((q) => q.rect(x - w / 2, y - h, w, h, (u) => A[u < -0.7 ? 0 : u > 0.5 ? 2 : 1]));
      p.part((q) => q.poly([[x - w * 0.62, y - h], [x - w * 0.3, y - h - w * 0.46], [x + w * 0.3, y - h - w * 0.46], [x + w * 0.62, y - h]], R));
      if (big) p.part((q) => { q.ell(x, y - h * 0.3, w * 0.13, w * 0.13, C.wood[awake ? 1 : 2]); q.rect(x - w * 0.13, y - h * 0.3, w * 0.26, h * 0.3, C.wood[awake ? 1 : 2]); });
      for (const m of [-1, 1]) { const X = x + m * w * 0.27, Y = y - h * 0.66; if (awake) glow(p, X, Y, r * 4, r * 4, C.yellow[0], 0.6); if (!big) { p.rect(X - 1.5, Y - 1, 3, 4, awake ? C.yellow[0] : INK); continue; } p.part((q) => q.rect(X - r, Y - r, r * 2, r * 2.3, awake ? C.yellow[0] : A[2])); if (awake) { p.ell(X, Y + 1, r * 0.5, r * 0.8, INK); p.rect(X - r * 0.3, Y - r * 0.3, 1.5, 1.5, "#ffffff"); } else p.line([[X - r * 0.7, Y], [X, Y + r * 0.7], [X + r * 0.7, Y]], 1, INK); }
    };
    house(146, 70, 15, 16, C.teal, true); house(100, 70, 14, 15, C.coral, true); house(164, 78, 27, 26, C.violet, true); house(80, 77, 24, 24, C.blue, false);
    // tháp chuông
    p.part((q) => q.rect(T[0] - 9, 20, 18, 48, (u) => bell.grass[u < -0.5 ? 0 : u > 0.4 ? 2 : 1])); p.part((q) => q.rect(T[0] - 6.5, 17, 13, 21, bell.sky[0])); p.part((q) => q.poly([[T[0] - 13, 17], [T[0], 2], [T[0] + 13, 17]], C.red));
    p.part((q) => { q.ell(T[0], 60, 3.4, 3.4, C.wood[2]); q.rect(T[0] - 3.4, 60, 7, 8, C.wood[2]); });
    mid(p, bigBell(6.6), T[0], 27); waves(p, ...T, [17, 23, 29], "#ffffff", 0.55);
    house(192, 100, 46, 46, C.coral, true); house(26, 96, 44, 42, C.teal, false);
    for (const [x, y, r] of [[34, 24, 1.4], [41, 17, 2.2], [50, 9, 3.2]]) p.part((q) => q.ell(x, y, r, r, ["#ffffff", LIGHT, bell.sky[3]]), bell.sky[0]);
    // viên gạch phát sáng dưới chân
    glow(p, 92, 104, 46, 18, C.yellow[0], 1); for (const r of [20, 28, 37]) arc(p, 92, 104, r, 0, 6.3, LIGHT, 1.2 - r * 0.02, 0.3);
    p.part((q) => q.poly([[78, 101], [108, 101], [111, 108], [76, 108]], C.yellow));
    put(p, rim(dragon(3, 1.45, "hop", 0), C.yellow[0], 1, 0, 0.6), 90, 106);
    for (let i = 0; i < 6; i++) spark(p, 112 + i * 2.4 - i * i * 0.2, 98 - i * 9, i % 2, LIGHT);
    note(p, 148, 8, C.yellow[1], true); note(p, 90, 12, C.yellow[1]); note(p, 154, 34, C.pink[1]);
    return p;
  },
  // 18. Bé Cú đứng trên bục dặn cả nhóm: hễ nghe chuông là đọc thần chú; sau lưng là tường pha lê và chuông
  () => {
    const p = sky(page(), [bell.sky[0], bell.sky[1], bell.sky[2], bell.sky[3], bell.sky[4]], 0, 84), O = [92, 88];
    stars(p, 16, 641, 30, 0.7); puff(p, 24, 30, 40, 2, [LIGHT, bell.sky[3], bell.sky[2]]);
    mounts(p, [[10, 62], [48, 54], [92, 64]], blend(bell.sky[1], bell.sky[2], 0.6), bell.sky[1], 0.5);
    land(p, (x) => 76 + 2 * Math.sin(x * 0.06), bell.grass, { deep: 0.9 });
    spikes(168, 88, 92, 84, C.violet, 3)(p); spikes(160, 91, 86, 44, C.pink, 12)(p); shadow(p, 164, 92, 48, 0.3);
    glow(p, 92, 54, 52, 46, C.yellow[0], 0.5);
    // chuông treo trên cột
    p.part((q) => { q.rect(196, 46, 4, 60, C.wood); q.rect(172, 44, 30, 4, C.wood); q.ell(198, 106, 6, 2.6, C.wood); }); line(p, 180, 48, 180, 54, 1, INK); mid(p, bigBell(12), 180, 66); waves(p, 180, 66, [17, 22], C.yellow[0], 0.5, [Math.PI, 0]);
    shadow(p, O[0], 95, 22); p.part((q) => { q.ell(O[0], 92, 18, 5, C.stone); q.rect(O[0] - 18, 84, 36, 8, C.stone); q.ell(O[0], 84, 18, 5, [C.stone[0], C.stone[0], C.stone[1]]); });
    put(p, pip(1.6, "cheer"), O[0], 86);
    bubble(p, 52, 17, 34, 14, 78, 40);
    mid(p, bigBell(6.4), 32, 16); waves(p, 32, 15, [10], C.coral[1], 0.6); arrow(p, [[46, 17], [53, 17]], 3, C.coral); mid(p, DECOR.star(0.7), 69, 17); for (const [x, y] of [[60, 10], [78, 22], [79, 10]]) spark(p, x, y, 1, C.violet[1]);
    put(p, dragon(3, 1.6, "think", 3), 36, 108, 20); shadow(p, 136, 108, 12); mid(p, tica(1.35, "wow", [22, -8], -5), 134, 90);
    return p;
  },
  // 19. Chuông khổng lồ, Dế Reng gác bên cạnh, Rồng Con yên tâm đi đường của mình
  () => {
    const p = sky(page(), [bell.sky[1], bell.sky[2], bell.sky[3], bell.sky[4]], 0, 90), B = [114, 47];
    rays(p, ...B, 14, 130, LIGHT, 0.95, 0.1); glow(p, ...B, 90, 70, C.yellow[0], 0.8);
    mounts(p, [[10, 74], [60, 80], [160, 78], [204, 70]], bell.sky[2], blend(bell.sky[1], bell.sky[2], 0.6), 0.4);
    land(p, (x) => 86 + 2 * Math.sin(x * 0.05), bell.grass, { deep: 0.8 });
    trail(p, curve(60, (t) => [-10 + 230 * t, 108 - 4 * Math.sin(t * 3.1), 9]), [bell.soil[1], bell.soil[0], bell.grass[0]], 0.5);
    // khung treo
    for (const x of [60, 168]) p.part((q) => { q.rect(x - 5, 6, 10, 88, (u) => C.wood[u < -0.4 ? 0 : u > 0.4 ? 2 : 1]); q.rect(x - 8, 90, 16, 6, C.stone); });
    p.part((q) => q.poly([[46, 0], [182, 0], [178, 8], [50, 8]], C.wood)); shadow(p, B[0], 96, 44, 0.35);
    mid(p, bigBell(38), ...B); waves(p, ...B, [47, 53], "#ffffff", 0.36);
    p.part((q) => { q.ell(34, 100, 19, 5, C.red); q.rect(15, 95, 38, 5, C.red); q.ell(34, 95, 19, 5, C.red[0]); });
    put(p, chirp(1.4, "cheer"), 34, 96);
    put(p, dragon(3, 1.3, "hop", 2), 178, 106, 15);
    return p;
  },
  // 20. Chuông ngân vang, đám sao đội mũ ngủ bật khỏi giường mây
  () => {
    const p = sky(page(), [NIGHT, bell.sky[0], bell.sky[0], bell.sky[1], bell.sky[2]]), B = [104, 26];
    stars(p, 50, 701, 90, 0.8); rays(p, ...B, 12, 130, GOLD, 0.8, 0.15); glow(p, ...B, 80, 60, GOLD, 1);
    for (const r of [32, 46, 62, 80]) for (const o of [0, 0.7]) arc(p, ...B, r + o, 0, TAU, "#ffffff", 0.75 - r * 0.007, 0.86);
    p.part((q) => q.rect(B[0] - 1, 0, 3, 8, C.wood[1])); mid(p, bigBell(18), ...B);
    [[90, 1], [100, 0]].forEach(([y, k]) => { for (let i = 0; i < 12; i++) p.ell(i * 19 + 9 * k, y + 14 + 4 * hash(i, k), 14 + 5 * hash(i, k + 4), 13, [bell.sky[2], bell.sky[3]][1 - k]); });
    const bed = (x, y, w) => p.part((q) => { q.ell(x - w * 0.6, y + 1, w * 0.5, w * 0.26, DAWN); q.ell(x + w * 0.6, y + 1, w * 0.5, w * 0.26, DAWN); q.ell(x, y + 2, w * 0.8, w * 0.34, DAWN); });
    for (const [x, y, r, up, m, dx] of [[24, 40, 11, 12, "wow", -1], [184, 38, 11, 12, "wow", 1], [52, 70, 13, 14, "wow", -1], [158, 72, 14, 14, "wow", 1], [18, 86, 12, 10, "happy", -1], [192, 90, 12, 10, "happy", 1]]) { bed(x, y + r + up, r * 1.2); for (const k of [-0.6, 0, 0.6]) line(p, x + k * r, y + r + 2, x + k * r, y + r + up - 5, 1, "#ffffff"); mid(p, sleepy(r, m, dx), x, y - 2); }
    put(p, dragon(2, 1.16, "cheer", 1), 92, 110, 14); put(p, chirp(0.95, "cheer"), 126, 110, 10);
    return p;
  },
  // 21. Bác Ốc Vàng cõng Ốc Con dưới vành đai khổng lồ: vòng nhỏ của bé nằm trong vòng lớn của bác
  () => {
    const p = sky(page(), [ring.sky[0], ring.sky[1], ring.sky[2], ring.sky[3], ring.sky[4]], 0, 90);
    stars(p, 60, 751, 50, 0.9);
    halo(p, 70, 112, 190, 104, RINGS, -0.12);
    mounts(p, [[14, 74], [60, 80], [206, 66]], blend(ring.sky[3], ring.grass[0], 0.4), blend(ring.sky[2], ring.grass[2], 0.4), 0.42);
    land(p, (x) => 82 + 2 * Math.sin(x * 0.05), ring.grass, { deep: 0.8 });
    const G = [118, 98]; for (const o of [0, 1]) arc(p, ...G, 84 + o, 0, TAU, "#ffffff", 1, 0.15, 5);
    put(p, uncle(1.75, "happy"), 112, 104, 42);
    put(p, babySnail(1.3, "happy"), 98, 40);
    arrow(p, curve(20, (t) => [98 - Math.cos(0.5 + t * 2.3) * 27, 26 - Math.sin(0.5 + t * 2.3) * 20]), 2, C.pink);
    put(p, dragon(3, 1.16, "wave", 2), 28, 104, 13); put(p, pip(0.95, "cheer"), 188, 104, 10);
    return p;
  },
  // 22. Cầu thang xoắn lên vành đai: Ốc Con đi hết từng bậc, Bác Ốc Vàng đứng dưới đếm số bậc
  () => {
    const p = sky(page(), [ring.sky[0], ring.sky[1], ring.sky[2], ring.sky[3]]), X = 150;
    stars(p, 60, 801, 80, 0.8); halo(p, 104, -30, 210, 60, RINGS, 0.06); glow(p, X, 6, 70, 40, ring.sky[4], 0.8);
    mounts(p, [[10, 84], [60, 90], [112, 86], [200, 82]], blend(ring.sky[3], ring.grass[0], 0.4), blend(ring.sky[2], ring.grass[2], 0.4), 0.4);
    land(p, (x) => 95 + 2 * Math.sin(x * 0.06), ring.grass, { deep: 0.6 }); shadow(p, X, 105, 56, 0.3);
    const slabs = Array.from({ length: 12 }, (_, k) => ({ a: 2.1 - k * 1.047, y: 96 - k * 9.4 })), top = [ring.soil[1], blend(ring.soil[0], "#ffffff", 0.32)], side = [blend(ring.soil[2], NIGHT, 0.35), ring.soil[2]];
    const wedge = (q, a, y, c) => q.poly([...curve(10, (t) => [X + Math.cos(a - 0.52 + t * 1.04) * 54, y + Math.sin(a - 0.52 + t * 1.04) * 15]), ...curve(4, (t) => [X + Math.cos(a + 0.5 - t) * 6, y + Math.sin(a + 0.5 - t) * 2])], c);
    const draw = (front) => { for (const { a, y } of slabs) if (Math.sin(a) >= -0.05 === front) p.part((q) => { for (let d = 5; d >= 1; d--) wedge(q, a, y + d, side[+front]); wedge(q, a, y, top[+front]); }); };
    draw(false); p.part((q) => q.rect(X - 6, -4, 12, 108, (u) => C.cream[u < -0.3 ? 0 : u > 0.4 ? 2 : 1])); draw(true);
    put(p, dragon(3, 1.02, "hop", 3), 170, 95, 12); put(p, babySnail(1.2, "happy"), 142, 48, 13);
    put(p, uncle(1.5, "happy"), 44, 107, 38);
    // bong bóng: ba bậc đã đếm, bậc thứ tư đang đếm
    bubble(p, 46, 19, 36, 17, 62, 48);
    for (let i = 0; i < 4; i++) { const x = 24 + i * 14.6, y = 28 - i * 4; p.part((q) => { q.ell(x, y + 1.6, 7, 2.6, i < 3 ? ring.soil[1] : C.yellow[2]); q.ell(x, y, 7, 2.6, i < 3 ? top[1] : C.yellow[0]); }); if (i < 3) p.ell(x, y - 7, 1.6, 1.6, C.coral[1]); }
    return p;
  },
  // 23. Tấm thảm dệt từng hàng tinh thể trải lên trời, sao đi trên đó về nhà
  () => {
    const p = sky(page(), [ring.sky[0], ring.sky[0], ring.sky[1], ring.sky[2], ring.sky[3]]), home = [62, 8], y0 = 8, y1 = 100, cx = (t) => 104 + 44 * Math.sin((1 - t) * 4.4) * (1 - t) ** 0.6, hw = (t) => 3 + 45 * t;
    stars(p, 110, 851, 100, 0.9); halo(p, 190, 116, 150, 100, RINGS, 0.1, 0.45); glow(p, ...home, 90, 60, GOLD, 1); rays(p, ...home, 12, 80, GOLD, 0.6, 0.1);
    const cols = 6, hues = [C.teal, C.violet];
    each(p, 0, y0, W, y1 + 5, (x, y, i) => {
      const t = Math.min(1, (y - y0) / (y1 - y0)), u = (x + 0.5 - cx(t)) / hw(t), e = 1 + 2.5 / hw(t); if (Math.abs(u) > e) return;
      if (y >= y1) { p.a[i] = Math.abs(u) > 1 || Math.floor((u + 1) * 26) % 2 ? C.yellow[2] : C.wood[2]; return; }
      if (Math.abs(u) > 1) { p.a[i] = Math.abs(u) > 1 + 1.4 / hw(t) ? INK : C.yellow[1]; return; }
      const c = ((u + 1) / 2) * cols, r = 17 * (1 - t ** 0.6), ci = Math.floor(c), ri = Math.floor(r), du = Math.abs(c - ci - 0.5) * 2, dv = Math.abs(r - ri - 0.5) * 2, h = hues[ri % 2], left = c - ci < 0.5;
      p.a[i] = ri === 0 && ci > 3 ? (Math.floor(c * 4) % 2 ? C.cream[1] : NIGHT) : du + dv > 1.25 && t > 0.16 ? C.cream[0] : r - ri > 0.5 ? h[left ? 0 : 1] : h[left ? 1 : 2];
    });
    for (const [t, off, r] of [[0.05, 0, 3.6], [0.14, 0.2, 5], [0.27, -0.2, 7], [0.46, 0.25, 10], [0.74, -0.3, 13]]) { const x = cx(t) + off * hw(t), y = y0 + t * (y1 - y0); shadow(p, x, y, r * 0.9, 0.4); for (const k of [-1, 1]) line(p, x + k * r * 0.3, y - r * 0.5, x + k * r * 0.3, y - (k > 0 ? 2 : 0), 1, INK).rect(x + k * r * 0.3 - 1, y - (k > 0 ? 2 : 0), r > 6 ? 3 : 2, r > 6 ? 2 : 1, C.coral[1]); mid(p, r > 5 ? starling(r) : DECOR.star(r / 11), x, y - r); }
    const cloud = [LIGHT, ring.sky[4], ring.sky[3]]; for (const [x, w] of [[30, 44], [190, 32]]) p.part((q) => { for (const [k, r] of [[-0.8, 0.5], [0.8, 0.5], [0, 0.66]]) q.ell(x + k * w, 113, w * r, 10, cloud); }, ring.sky[1]);
    put(p, uncle(1.3, "happy"), 32, 108); put(p, babySnail(1.45, "happy", true), 186, 108); mid(p, DECOR.gem(0.8), 156, 90); spark(p, 162, 80, 2);
    return p;
  },
  // 24. Đồng hồ hành tinh: kim dài đi trọn vòng ngoài thì kim ngắn mới nhích một chấm ở vòng trong
  () => {
    const p = sky(page(), [ring.sky[0], ring.sky[1], ring.sky[1], ring.sky[2]]), O = [128, 56], at = (a, r) => [O[0] + Math.sin(a * TAU) * r, O[1] - Math.cos(a * TAU) * r];
    stars(p, 70, 881, 112, 0.8); glow(p, ...O, 96, 80, ring.sky[3], 0.8);
    const dial = (r0, r1, c, n, d) => { p.part((q) => q._paint(O[0] - r1, O[1] - r1, O[0] + r1, O[1] + r1, (x, y) => { const k = Math.hypot(x - O[0], y - O[1]); return k <= r1 && k > r0; }, (u, v) => { const k = Math.hypot(u, v) * r1; return k > r1 - 1.6 || k < r0 + 1.2 ? c[2] : u + v < -0.7 ? c[0] : c[1]; })); for (let i = 0; i < n; i++) { const [x, y] = at(i / n, (r0 + r1) / 2); p.ell(x, y, i % 3 ? d * 0.7 : d, i % 3 ? d * 0.7 : d, i % 3 ? c[2] : C.coral[1]); } };
    dial(40, 54, C.cream, 12, 3); dial(22, 34, ring.leaf, 12, 2.6);
    orb(p, ...O, 14, [ring.grass[0], ring.grass[1], C.pink[0], ring.grass[1], ring.grass[2]]);
    const hand = (a, r, w, c) => { const [x, y] = at(a, r), [i, j] = at(a + 0.25, w), [u, v] = [i - O[0], j - O[1]]; p.part((q) => q.poly([[O[0] + u, O[1] + v], at(a, r * 0.72).map((k, n) => k + [u, v][n]), at(a, r * 0.72).map((k, n) => k + [u, v][n] * 2.4), [x, y], at(a, r * 0.72).map((k, n) => k - [u, v][n] * 2.4), at(a, r * 0.72).map((k, n) => k - [u, v][n]), [O[0] - u, O[1] - v]], c)); };
    // vệt mờ: kim dài vừa quét qua, kim ngắn vừa nhích từ chấm trước
    each(p, 0, 0, W, H, (x, y, i) => { const r = Math.hypot(x - O[0], y - O[1]), a = (Math.atan2(x - O[0], O[1] - y) / TAU + 1) % 1; for (const [end, len, r0, r1] of [[0.68, 0.36, 40, 53], [1 / 12, 1 / 12, 22, 33]]) { const t = 1 - (end - a) / len; if (r > r0 + 1 && r < r1 && t > 0 && t < 1) p.a[i] = lay(p.a[i], r0 > 30 ? [C.coral[0], C.yellow[1]] : [C.violet[0], "#ffffff"], step(t * 0.8, 8, x, y)); } });
    hand(1 / 12, 30, 1.8, C.violet); hand(0.68, 50, 2, C.red); p.part((q) => q.ell(...O, 4.4, 4.4, C.yellow));
    p.part((q) => { for (const [x, y, r] of [[34, 110, 15], [84, 111, 14], [58, 109, 20]]) q.ell(x, y, r, r * 0.5, [LIGHT, ring.sky[4], ring.sky[3]]); }, ring.sky[1]);
    put(p, dragon(3, 1.45, "cast", 4), 63, 103, 16); put(p, pip(0.95, "cheer"), 190, 108);
    return p;
  },
];

/* ================= trang 28 tới 31 ================= */
export const GARDEN = [
  // 28. Trời đã đầy sao, nhưng trong ống kính một góc trời vẫn tối
  () => {
    const p = sky(page(), [NIGHT, night.sky[0], night.sky[1], night.sky[2], night.sky[3]]), L = [160, 38], R = 32;
    stars(p, 210, 901, 100, 1); for (const [x, y, v] of spots(16, 911, 80)) spark(p, x, y, v > 0.5 ? 3 : 2, HUES[Math.floor(v * 40) % 4]);
    mounts(p, [[14, 84], [60, 78], [120, 86], [190, 76]], night.sky[2], night.sky[1], 0.5);
    land(p, (x) => 94 + 2 * Math.sin(x * 0.05), night.grass, { deep: 0.8 });
    put(p, DECOR.observatory(1.1), 20, 98, 22); put(p, dragon(3, 1.45), 63, 108, 18);
    // tia nhìn từ đầu kính tới ống kính phóng to: khoảng trời tối, chỗ thiếu sao chỉ còn viền
    const eye = [76, 62], tip = [108, 45]; each(p, tip[0], 0, L[0], H, (x, y, i) => { const t = (x - tip[0]) / (L[0] - tip[0]), c = tip[1] + (L[1] - tip[1]) * t; if (Math.abs(y - c) < 5 + (R - 2) * t) p.a[i] = lay(p.a[i], GOLD, step(0.55 - 0.3 * t, 8, x, y)); });
    for (const x of [84, 94, 106]) p.part((q) => q.line([[94, 54], [x, x === 94 ? 100 : 105]], 2, C.wood[1])); shadow(p, 95, 106, 14);
    const tube = (a, b, w, c) => p.part((q) => { const [x, y] = [a, b].map((t) => [eye[0] + (tip[0] - eye[0]) * t, eye[1] + (tip[1] - eye[1]) * t]), u = 0.47 * w, v = 0.88 * w; q.poly([[x[0] - u, x[1] - v], [y[0] - u, y[1] - v], [y[0] + u, y[1] + v], [x[0] + u, x[1] + v]], c); }); tube(0.05, 0.36, 2.6, C.yellow); tube(0.3, 0.92, 4.4, C.white); tube(0.86, 1.06, 6, C.yellow);
    p.part((q) => q.ell(...L, R + 4, R + 4, C.yellow)); p.part((q) => q.ell(...L, R, R, NIGHT));
    each(p, L[0] - R, L[1] - R, L[0] + R, L[1] + R, (x, y, i) => { const u = x - L[0], v = y - L[1]; if (Math.hypot(u, v) > R - 0.5) return; const k = step(Math.max(0, (v - u) / 40 - 0.25), 6, x, y), n = hash(x, y * 1.7); p.a[i] = k > 0 && n > 0.95 ? HUES[Math.floor(n * 400) % 4] : blend(NIGHT, night.sky[3], Math.min(1, k) * 0.9); });
    for (const [x, y, n] of [[142, 48, 2], [150, 60, 1], [162, 64, 2], [136, 38, 1], [148, 36, 1]]) spark(p, x, y, n, LIGHT);
    for (const [x, y, r] of [[160, 20, 6], [178, 30, 7.4], [165, 40, 5], [181, 48, 5.6]]) p.part((q) => q.poly(starPoints(x, y, r), blend(NIGHT, night.sky[2], 0.25)), night.sky[4]);
    put(p, pip(1.2, "wow"), 142, 109, 13);
    return p;
  },
  // 29. Bà Nhím trao chiếc túi có chấm đếm cho Rồng Con trước cổng vườn
  () => {
    const p = sky(page(), garden.sky, 0, 78);
    sun(p, 106, 30, 11); rays(p, 106, 30, 14, 110, LIGHT, 0.6, 0.1);
    land(p, (x) => 62 + 6 * Math.sin(x * 0.04 + 1), [garden.grass[0], blend(garden.grass[1], garden.sky[3], 0.3), garden.grass[1]], { deep: 0.6 });
    land(p, (x) => 84 + 2 * Math.sin(x * 0.05), garden.grass, { deep: 0.8 });
    // cổng vòm kết lá và hoa sao
    p.part((q) => { for (const x of [12, 198]) q.rect(x - 3, 40, 6, 60, C.wood); }); for (let i = 0; i <= 16; i++) { const a = Math.PI * (1 + i / 16), x = 105 + Math.cos(a) * 94, y = 46 + Math.sin(a) * 40; p.part((q) => q.ell(x, y, 9, 8, C.green), C.green[2]); } for (let i = 1; i < 16; i += 2) { const a = Math.PI * (1 + i / 16); mid(p, DECOR.star(0.42), 105 + Math.cos(a) * 94, 46 + Math.sin(a) * 40); }
    for (const [x, s] of [[24, 0.8], [186, 0.8]]) put(p, bud(s), x, 100);
    glow(p, 108, 80, 40, 40, LIGHT, 0.9); put(p, dragon(1, 1.6, "cast", 4), 146, 107, 20); shadow(p, 107, 105, 18, 0.25); mid(p, bag(1.2, 4), 107, 80); put(p, flip(granny(1.75, "happy", true)), 60, 106, 28);
    for (const [x, y, n] of [[92, 52, 1], [118, 48, 2], [106, 42, 1]]) spark(p, x, y, n);
    return p;
  },
  // 30. Thêm một hạt vào túi, chấm đếm mới hiện ra ngay
  () => {
    const p = sky(page(), [garden.sky[1], garden.sky[2], garden.sky[3], garden.sky[4]], 0, 50);
    land(p, (x) => 44 + 3 * Math.sin(x * 0.05), garden.grass, { deep: 0.9 });
    for (const [x, s] of [[104, 0.6], [146, 0.7], [200, 0.8]]) put(p, DECOR.tree(s, garden.leaf), x, 52, 8 * s);
    const bx = (t) => 56 - 30 * t, bw = (t) => 5 + 22 * t; road(p, 50, H, (t) => 14 - 60 * t, bw, garden.soil); road(p, 50, H, bx, bw, garden.soil);
    for (const t of [0.05, 0.16, 0.3, 0.48]) for (const x of [bx(t), 14 - 60 * t]) put(p, bud(0.35 + t * 1.2), x, 50 + 62 * t + 2);
    p.ell(bx(0.84), 102, 12, 4.6, garden.soil[2]); arc(p, bx(0.84), 102, 14, 0, TAU, C.yellow[0], 1, 0.42, 4);
    put(p, granny(1.4, "happy"), 78, 90, 22);
    put(p, dragon(1, 1.8, "cast", 4), 180, 110, 22);
    // hạt sao rơi vào túi
    glow(p, 126, 30, 32, 32, C.yellow[0], 0.8); put(p, bag(1.6, 5, true), 126, 110, 30); comet(p, 126, 32, 8, 1, -0.8, 30, [C.coral[0], C.yellow[1]]);
    flowers(p, [[60, 110, C.pink[1]], [92, 108, C.white[1]]]);
    return p;
  },
  // 31. Nhìn từ trên cao: lối đi cuộn như vỏ ốc, hạt sao nảy mầm dọc đường
  () => {
    const p = page(), O = [104, 57], deep = garden.sky[0], G = [0.3, 0.62, 0.85].map((k) => blend(garden.grass[1], deep, k)), at = (t, off = 0) => { const a = t * 3 * TAU + 0.75, r = 12 + 104 * t + off; return [O[0] + Math.cos(a) * r, O[1] + Math.sin(a) * r * 0.54]; };
    each(p, 0, 0, W, H, (x, y, i) => { const v = hash(x + 3, y * 1.3); p.a[i] = blend(v > 0.97 ? G[0] : v < 0.04 ? G[2] : G[1], blend(deep, NIGHT, 0.55), step(Math.hypot((x - O[0]) / 130, (y - O[1]) / 80) ** 2 * 0.8, 8, x, y)); });
    glow(p, ...O, 100, 56, garden.sky[3], 0.75);
    trail(p, curve(330, (t) => [...at(t * 1.12), 4 + 2.4 * t]), [garden.soil[1], C.cream[1], LIGHT], 0.6);
    const list = Array.from({ length: 27 }, (_, i) => at(((i + 3) / 31) ** 0.66, 16)).filter(([x, y]) => y > 13 && y < 111 && Math.hypot(x - 178, y - 26) > 22).sort((a, b) => a[1] - b[1]);
    for (const [x, y] of list) { glow(p, x, y - 7, 14, 12, C.yellow[0], 0.9); put(p, bud(0.62), x, y); }
    for (const [x, y, v] of spots(46, 951)) spark(p, x, y, v > 0.7 ? 1 : 0, LIGHT);
    shadow(p, 186, 48, 10, 0.5); put(p, pip(0.95, "fly"), 178, 34); put(p, dragon(2, 0.88, "cheer", 1), O[0], O[1] + 11, 11);
    return p;
  },
];
