// Tranh truyện (assets/pixel/story/00..41.png), tranh của bốn hành tinh mới nằm ở story2.mjs, của Phần 2 ở story3.mjs. Rồng lấy từ các tấm hình của dragon-bake.mjs; sticker làm riêng ở sticker-bake.mjs.
// node tools/art/pixel/story.mjs [số trang...] [--sheet]   không ghi số thì vẽ hết; --sheet: ghi thêm bảng xem nhanh vào .e2e-shots
import { fileURLToPath } from "node:url";
import { C, INK, Px, hash, mix } from "../../../js/pixel/px.js";
import { shadeAt, shades } from "../../../js/pixel/sky.js";
import { THEMES } from "../../../js/pixel/scene.js";
import { DECOR, starPoints, swirl } from "../../../js/pixel/decorArt.js";
import { nearest, place, sheetName } from "../../../js/pixel/dragonSheet.js";
import { asker, babySnail, chirp, granny, pip, puffy, sprout, starling, tica, uncle } from "./cast.mjs";
import { readSheet, savePng } from "./png.mjs";
import { LIGHTHOUSE } from "./story3.mjs"; // Phần 2
import { GARDEN, WORLDS } from "./story2.mjs"; // story2 mượn lại bộ dụng cụ dưới đây, chỉ dùng khi vẽ nên hai file gọi vòng nhau được

export const W = 208, H = 112, NIGHT = "#2a1a5a", LIGHT = "#fff8e2", { meadow, hill, forest, night, season, bell, ring, garden, mystery } = THEMES;
// Mây lúc hoàng hôn, và các cặp màu [rìa, lõi] của ánh sáng.
export const DAWN = [LIGHT, hill.sky.at(-1), hill.sky.at(-2)], GOLD = [mystery.sky[2], C.yellow[0]], ROSE = [mystery.sky[1], C.yellow[0]], MINT = [forest.sky.at(-2), hill.sky.at(-1)];

/* ================= dụng cụ ================= */
const memo = new Map();
export const blend = (a, b, t) => { if (t <= 0) return a; const k = a + b + t.toFixed(3); if (!memo.has(k)) memo.set(k, mix(a, b, Math.min(1, t))); return memo.get(k); };
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (DOTS[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// Đưa một số 0..1 về n nấc, chỗ giáp nấc pha chấm.
export const step = (t, n, x, y) => Math.max(0, Math.min(n, Math.floor(t * n + bayer(x, y)))) / n;
// Phủ ánh sáng. c = [màu rìa, màu lõi] thì rìa ngả màu ấm trước rồi mới sáng dần, nhờ vậy vàng trên tím không ra xám.
export const lay = (a, c, t) => (typeof c === "string" ? blend(a, c, t) : blend(blend(a, c[0], t * 0.9), c[1], t * t));
export const each = (p, x0, y0, x1, y1, fn) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(p.h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(p.w, x1); x++) fn(x, y, y * p.w + x); };
export const flip = (o) => { const q = new Px(o.w, o.h); each(o, 0, 0, o.w, o.h, (x, y, i) => { q.a[i] = o.a[y * o.w + o.w - 1 - x]; }); return q; };
export const upside = (o) => { const q = new Px(o.w, o.h); each(o, 0, 0, o.w, o.h, (x, y, i) => { q.a[i] = o.a[(o.h - 1 - y) * o.w + x]; }); return q; };
export const recolor = (o, fn) => { const q = new Px(o.w, o.h); each(o, 0, 0, o.w, o.h, (x, y, i) => { if (o.a[i]) q.a[i] = fn(o.a[i], x, y); }); return q; };
export const tint = (o, c, t) => recolor(o, (a) => blend(a, c, t));
// Viền sáng ở phía (dx, dy), để nhân vật tách khỏi nền tối.
export const rim = (o, c, dx, dy, t = 0.6) => recolor(o, (a, x, y) => (a !== INK && (!o.get(x + dx, y + dy) || (o.get(x + dx, y + dy) === INK && !o.get(x + 2 * dx, y + 2 * dy))) ? blend(a, c, t) : a));
// Hình vẽ bằng ánh sáng: nét tối thành vàng, còn lại thành kem.
export const golden = (o) => recolor(o, (a, x, y) => (a === INK ? C.yellow[1] : parseInt(a.slice(3, 5), 16) > 170 ? "#ffffff" : C.yellow[0]));

export const sky = (p, stops, top = 0, bottom = H) => { const c = shades(stops); each(p, 0, top, W, bottom, (x, y, i) => { p.a[i] = c[shadeAt(x, y - top, bottom - top)]; }); return p; };
// Quầng sáng pha chấm quanh (cx, cy).
export const glow = (p, cx, cy, rx, ry, c, k = 0.7, pow = 1, n = 10) => { each(p, cx - rx, cy - ry, cx + rx + 1, cy + ry + 1, (x, y, i) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1 && p.a[i]) p.a[i] = lay(p.a[i], c, step(k * (1 - d) ** pow, n, x, y)); }); return p; };
export const rays = (p, cx, cy, n, r, c, k = 0.4, turn = 0) => { each(p, cx - r, cy - r, cx + r, cy + r, (x, y, i) => { const d = Math.hypot(x - cx, y - cy) / r, a = ((Math.atan2(y - cy, x - cx) / 6.2832 + 1) * n + turn) % 1; if (d < 1 && a < 0.5 && p.a[i]) p.a[i] = lay(p.a[i], c, step(k * (1 - d), 8, x, y)); }); return p; };
export const shadow = (p, x, y, r, k = 0.34) => { const h = Math.max(1.5, r * 0.28); each(p, x - r, y - h, x + r + 1, y + h + 1, (i, j, n) => { const d = Math.hypot((i - x) / r, (j - y) / h); if (d < 1 && p.a[n]) p.a[n] = blend(p.a[n], NIGHT, d > 0.75 && (i + j) % 2 ? 0 : k); }); return p; };
// Đặt hình theo điểm giữa chân, bỏ qua các hàng trống dưới đáy khung.
export const base = (o) => { for (let i = o.a.length - 1; i >= 0; i--) if (o.a[i]) return Math.floor(i / o.w) + 1; return o.h; };
export const put = (p, o, x, y, r = 0) => { if (r) shadow(p, x, y - 1, r); return p.draw(o, Math.round(x - o.w / 2), Math.round(y - base(o) + 1)); };
// Đặt hình theo tâm (hoặc theo tâm đầu của Tí Tách).
export const mid = (p, o, x, y) => p.draw(o, Math.round(x - (o.head?.x ?? o.w / 2)), Math.round(y - (o.head?.y ?? o.h / 2)));

export const spark = (p, x, y, n = 1, c = "#ffffff") => { x = Math.round(x); y = Math.round(y); for (let i = -n; i <= n; i++) p.set(x + i, y, c).set(x, y + i, c); if (n > 2) p.rect(x - 1, y - 1, 3, 3, c); return p; };
export const line = (p, x0, y0, x1, y1, w, c) => p.line([[x0, y0], [x1, y1]], w, c);
// Sao rơi hoặc bay: đuôi thuôn về phía (dx, dy).
export const comet = (p, x, y, r, dx, dy, len, c = [C.coral[0], C.yellow[0]]) => { const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n; each(p, Math.min(x, x + ux * len) - r, Math.min(y, y + uy * len) - r, Math.max(x, x + ux * len) + r, Math.max(y, y + uy * len) + r, (i, j, k) => { const t = ((i - x) * ux + (j - y) * uy) / len, off = Math.abs((i - x) * -uy + (j - y) * ux); if (t > 0 && t < 1 && off < r * 0.8 * (1 - t) && p.a[k]) p.a[k] = lay(p.a[k], c, step((1 - t) * 0.95, 8, i, j)); }); return r < 3 ? spark(p, x, y, Math.max(1, Math.round(r)), LIGHT) : mid(p, DECOR.star((r * 2) / 24), x, y); };
export const spots = (n, seed, h = H) => Array.from({ length: n }, (_, i) => [Math.floor(hash(i, seed) * W), Math.floor(hash(i, seed + 1) ** 1.3 * h), hash(i, seed + 2)]);
export const HUES = [C.white[0], C.yellow[0], C.blue[0], C.pink[0]];
export const stars = (p, n, seed, h, k = 1) => { for (const [x, y, v] of spots(n, seed, h)) { const c = blend(p.get(x, y), HUES[Math.floor(v * 40) % 4], k); if (v > 0.92) spark(p, x, y, 2, c); else if (v > 0.8) spark(p, x, y, 1, c); else p.set(x, y, c); } return p; };

/* ---------- cảnh nền: xa thì phẳng và nhạt, gần mới có viền mực ---------- */
// Núi hai mặt sáng tối. peaks: [x, y đỉnh].
export const mounts = (p, peaks, light, dark, slope = 0.62, to = H) => { each(p, 0, 0, W, to, (x, y, i) => { let best = 1e9, side = 0; for (const [px, py, s = slope] of peaks) { const t = py + Math.abs(x - px) * s; if (t < best) { best = t; side = x < px; } } if (y >= best) { const v = hash(x * 1.7, y * 3.1); p.a[i] = v > 0.985 ? blend(light, "#ffffff", 0.3) : v < 0.02 ? dark : side ? light : dark; } }); return p; };
export const fir = (p, x, y, h, light, dark) => { for (let j = 0; j < h; j++) { const w = Math.round(1 + (j / h) * h * 0.36 - (j % 4 === 3 ? 0 : (3 - (j % 4)) * 0.4)); for (let i = -w; i <= w; i++) p.set(x + i, y - h + j, i < 0 ? light : dark); } return p.rect(x - 0.5, y, 1, 2, C.wood[2]); };
export const land = (p, f, [hi, main, lo], { seed = 1, deep = 0.5, to = H } = {}) => { each(p, 0, 0, W, to, (x, y, i) => { const top = Math.round(f(x)), d = y - top; if (d < 0) return; const v = hash(x + seed * 7, y * 1.3), base = blend(main, lo, step((deep * d) / Math.max(20, to - top), 4, x, y)); p.a[i] = d < 1 ? hi : d > 2 && v > 0.975 ? hi : d > 2 && v < 0.035 ? lo : base; }); return p; };
// Đường đất nhìn theo phối cảnh. cx, hw: tâm và nửa bề rộng theo t từ xa (0) tới gần (1).
export const road = (p, y0, y1, cx, hw, [hi, main, lo]) => { for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0), c = cx(t), w = hw(t); for (let x = Math.round(c - w); x <= Math.round(c + w); x++) { const v = hash(x * 1.1, y * 2.3); p.set(x, y, x < c - w + 1 ? hi : x > c + w - 1.5 ? lo : v > 0.96 ? hi : v < 0.04 ? lo : main); } } return p; };
export const puff = (p, x, y, w, seed = 0, [a, b, c] = ["#ffffff", "#dbe8ff", "#bcd0fa"]) => { const h = w * 0.36, lobes = Array.from({ length: 5 }, (_, k) => [w * (0.16 + 0.17 * k), w * (0.09 + 0.1 * hash(k, seed + 3)) * (k % 4 ? 1.2 : 0.8)]); each(p, x - w / 2, y - h, x + w / 2, y, (i, j) => { const u = i + 0.5 - x + w / 2, v = j + 0.5 - y; if (lobes.some(([lx, r]) => ((u - lx) / (r * 1.25)) ** 2 + ((v + r * 0.35) / r) ** 2 < 1)) p.set(i, j, v > -h * 0.14 ? c : v > -h * 0.36 ? b : a); }); return p; };
export const sun = (p, x, y, r, c = LIGHT) => { glow(p, x, y, r * 4, r * 4, C.yellow[0], 0.55, 1.4); for (const [k, t] of [[1.7, 0.35], [1.35, 0.55]]) each(p, x - r * k, y - r * k, x + r * k + 1, y + r * k + 1, (i, j, n) => { if (Math.hypot(i - x, j - y) < r * k) p.a[n] = blend(p.a[n], c, t); }); return p.ell(x, y, r, r, c); };
// Hành tinh nhỏ trên trời: colors là các dải màu.
export const orb = (p, x, y, r, colors, ring) => { const loop = (front) => p.part((q) => q._paint(x - r * 2, y - r * 2, x + r * 2, y + r * 2, (i, j) => { const dx = (i - x) / (r * 1.8), dy = (j - y + dx * r * 0.5) / (r * 0.4), d = dx * dx + dy * dy; return d <= 1 && d > 0.55 && front === dy > 0; }, ring)); if (ring) loop(false); p.part((q) => q.ell(x, y, r, r, (u, v, i, j) => { const c = colors[Math.max(0, Math.min(colors.length - 1, Math.floor(((v + 0.2 * u + 1) / 2) * colors.length)))], t = u * 0.6 + v * 0.7; return t > 0.4 && (t > 0.58 || (i + j) % 2) ? blend(c, NIGHT, 0.3) : t < -0.6 ? blend(c, "#ffffff", 0.4) : c; })); if (ring) loop(true); return p; };
export const ORBS = [(p, x, y, r) => orb(p, x, y, r, [meadow.grass[1], meadow.sky[2], meadow.grass[1], meadow.grass[2], meadow.sky[2]]), (p, x, y, r) => orb(p, x, y, r, [hill.grass[1], hill.sky[1], hill.grass[0], hill.sky[1]], hill.grass[0]), (p, x, y, r) => orb(p, x, y, r, [forest.grass[0], forest.leaf[1], forest.grass[1], forest.soil[0], forest.leaf[1]]), (p, x, y, r) => orb(p, x, y, r, [night.grass[1], night.soil[0], night.grass[0], night.soil[1]]), (p, x, y, r) => orb(p, x, y, r, ["#ffffff", season.sky[2], season.leaf[0], season.grass[1]]), (p, x, y, r) => orb(p, x, y, r, [bell.leaf[0], bell.leaf[1], bell.sky[2], bell.leaf[1]]), (p, x, y, r) => orb(p, x, y, r, [ring.sky[3], ring.sky[2], ring.sky[3]], ring.grass[0]), (p, x, y, r) => orb(p, x, y, r, [garden.leaf[0], garden.grass[1], garden.leaf[1], garden.grass[2]])];
// Đường mòn uốn lượn: đóng dấu bầu dục dọc theo list [x, y, bề rộng], hai lượt để có mép.
export const trail = (p, list, [edge, main, dot], flat = 0.42) => { const pts = []; for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) pts.push(a.map((v, j) => v + ((b[j] - v) * k) / n)); } for (const [x, y, w] of pts) p.ell(x, y + 1, w + 1, w * flat + 1, edge); for (const [x, y, w] of pts) p.ell(x, y, w, w * flat, (u, v, i, j) => (hash(i * 1.3, j * 2.1) > 0.95 ? dot : main)); return p; };
export const curve = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
export const arc = (p, cx, cy, r, a, b, c, k = 1, flat = 1, dash = 0) => { for (let t = a; t < b; t += 0.5 / r) { if (dash && Math.floor((t * r) / dash) % 2) continue; const x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r * flat); if (p.get(x, y)) p.set(x, y, blend(p.get(x, y), c, k)); } return p; };
export const flowers = (p, list) => { for (const [x, y, c] of list) p.draw(DECOR.flower(1, c), x - 3, y - 9); return p; };
export const tufts = (p, list, c) => { for (const [x, y] of list) p.put(["..g..", "g.g.g", ".ggg."], x, y, { g: c }); return p; };

/* ---------- đạo cụ ---------- */
export const note = (p, x, y, c, two) => p.part((q) => q.put(two ? ["..#####", "..#...#", "..#...#", "###.###", "###.###"] : ["..##.", "..#.#", "..#..", "###..", "###.."], Math.round(x), Math.round(y), { "#": c }));
export const heart = (p, x, y, k = 1) => p.part((q) => q.put([".##.##.", "#o#####", "#######", ".#####.", "..###..", "...#..."], Math.round(x), Math.round(y), { "#": C.pink[1], o: LIGHT }, k));
export const swirlShell = (s) => { const p = new Px(26 * s, 24 * s).part((q) => { q.poly([[18, 6], [25, 11], [20, 21]].map(([x, y]) => [x * s, y * s]), C.cream); q.ell(11.4 * s, 12.4 * s, 10 * s, 9.8 * s, C.yellow); }); return swirl(p, 11.4 * s, 12.6 * s, 7.4 * s, Math.max(1, Math.round(1.8 * s))); };
// Cụm pha lê nhọn, chân giữa ở (x, y), dùng làm tường.
export const spikes = (x, y, w, h, c, seed = 0) => (q) => { const n = Math.max(3, Math.round(w / 11)); for (let i = 0; i < n; i++) { const order = i % 2 ? i : n - 1 - i, cx = x - w / 2 + ((order + 0.5) * w) / n, t = h * (0.68 + 0.32 * hash(order, seed)), r = (w / n) * 0.72, lean = (hash(order, seed + 5) - 0.5) * 6; q.part((o) => o.poly([[cx - r, y], [cx - r + lean, y - t + r * 1.5], [cx + lean, y - t], [cx + r + lean, y - t + r * 1.5], [cx + r, y]], (u, v) => (v < -1 + 3 * (r / t) && u < 0.2 ? LIGHT : u < -0.3 ? c[0] : u > 0.32 ? c[2] : c[1]))); } };
// Sách mở nhìn từ trước. Trang có hình vẽ đường đi, không có chữ.
export const openBook = (s, cover = C.blue) => { const p = new Px(60 * s, 26 * s), S = (l) => l.map(([x, y]) => [x * s, y * s]); p.part((q) => q.poly(S([[2, 6], [30, 11], [58, 6], [59, 21], [30, 25], [1, 21]]), cover)); p.part((q) => { q.poly(S([[30, 9], [18, 3], [5, 3.6], [4, 18], [18, 18.4], [30, 23]]), LIGHT); q.poly(S([[30, 9], [42, 3], [55, 3.6], [56, 18], [42, 18.4], [30, 23]]), C.cream[1]); }, C.wood[2]); line(p, 30 * s, 9 * s, 30 * s, 22 * s, 1, C.cream[2]); return p; };
const sheets = new Map();
export const dragon = (view, s, act = "idle", i = 0) => { const size = nearest(s); if (!sheets.has(size)) sheets.set(size, readSheet(new URL(`../../../assets/pixel/dragon/${sheetName(size)}`, import.meta.url))); return sheets.get(size)(place(size, view, act, i, false)); };

/* ================= các bức tranh ================= */
export const page = () => new Px(W, H);
// Ngọn đồi đêm dùng chung cho trang đầu và trang cuối.
const HOLES = spots(74, 41, 92);
const knoll = (x) => 92 - 13 * Math.exp(-(((x - 46) / 44) ** 2)) + 5 * Math.sin(x * 0.03 + 1.2);
const nightHill = (p, k, far) => {
  mounts(p, [[14, 70], [70, 78], [116, 72], [168, 66], [204, 74]], far[0], far[1], 0.5);
  land(p, knoll, meadow.grass.map((c) => blend(blend(c, forest.sky[0], 0.5), NIGHT, k * 0.85)), { seed: 3, deep: 0.9 });
  for (const [x, h] of [[196, 40], [180, 28], [6, 30]]) fir(p, x, Math.round(knoll(x)) + 1, h, blend(C.green[2], NIGHT, k * 0.9), blend(C.green[2], NIGHT, Math.min(0.95, k * 1.35)));
  return tufts(p, [[84, 100], [120, 103], [150, 98], [12, 98], [100, 94]], blend(blend(meadow.grass[0], forest.sky[0], 0.4), NIGHT, k * 0.6));
};

const PAGES = [
  // 0. Tí Tách ngủ gật va vào trời, sao rơi xuống tám hành tinh, Rồng Con nhìn từ sau lưng
  () => {
    const p = sky(page(), [NIGHT, NIGHT, night.soil[2], night.soil[1], night.sky[2]]), hit = [98, 34];
    for (const [x, y, v] of HOLES) (v > 0.8 ? spark(p, x, y, 1, blend(p.get(x, y), NIGHT, 0.7)) : p.set(x, y, blend(p.get(x, y), NIGHT, 0.7)));
    glow(p, ...hit, 60, 44, C.violet[0], 0.5, 1.5); rays(p, ...hit, 11, 52, [C.violet[1], C.yellow[0]], 0.8, 0.2);
    for (const [r, k] of [[27, 0.8], [35, 0.45]]) for (let i = 0; i < 6; i++) arc(p, ...hit, r, i * 1.047 + 0.1, i * 1.047 + 0.75, C.violet[0], k);
    ORBS[0](p, 24, 24, 9); ORBS[1](p, 158, 62, 9); ORBS[2](p, 188, 22, 10); ORBS[3](p, 128, 66, 7);
    ORBS[4](p, 60, 8, 5); ORBS[5](p, 8, 50, 6); ORBS[6](p, 198, 50, 5); ORBS[7](p, 146, 8, 6);
    for (const [x, y, r, dx, dy, l] of [[42, 26, 4, 5, 1, 32], [33, 38, 2, 6, -1, 26], [58, 12, 4, 4, 2, 24], [140, 52, 5, -4, -2, 30], [150, 40, 2, -6, 0, 24], [168, 26, 4, -6, 1, 38], [172, 44, 2, -6, -1.4, 28], [116, 58, 4, -2, -3, 24], [102, 72, 4, -0.2, -3, 30], [82, 64, 3, 1, -2, 24], [136, 18, 3, -5, 2, 20], [110, 80, 2, -0.8, -3, 18]]) comet(p, x, y, r, dx, dy, l);
    mid(p, rim(tica(1.35, "sleepy", [24, -12], 5), "#ffffff", -1, -1, 0.5), ...hit);
    nightHill(p, 0.66, [blend(night.soil[2], NIGHT, 0.4), blend(night.soil[2], NIGHT, 0.65)]);
    glow(p, 46, 82, 40, 24, C.violet[0], 0.25);
    put(p, rim(tint(dragon(0, 1.5), NIGHT, 0.2), C.yellow[0], 1, -1, 0.7), 46, 100, 17);
    return p;
  },
  // 1. Cận cảnh: ngôi sao đầu tiên thì thầm với Rồng Con
  () => {
    const p = sky(page(), [...meadow.sky, LIGHT]), at = [146, 56];
    sun(p, 24, 20, 8); puff(p, 196, 24, 46, 5); puff(p, 92, 18, 34, 2);
    mounts(p, [[6, 56], [52, 46], [96, 58], [150, 48], [200, 54]], blend(meadow.sky[2], meadow.grass[1], 0.35), blend(meadow.sky[1], meadow.grass[2], 0.35));
    land(p, (x) => 72 + 4 * Math.sin(x * 0.04), [meadow.grass[0], blend(meadow.grass[1], meadow.sky[3], 0.25), meadow.grass[2]], { deep: 0.3 });
    for (const [x, h] of [[8, 24], [22, 32], [180, 26], [194, 36], [206, 26]]) fir(p, x, 78, h, C.green[1], C.green[2]);
    land(p, (x) => 92 + 3 * Math.sin(x * 0.05 + 2), meadow.grass, { seed: 5 });
    rays(p, ...at, 13, 100, C.yellow[0], 0.8, 0.3); glow(p, ...at, 80, 66, C.yellow[0], 0.95, 1.1); glow(p, ...at, 32, 30, "#ffffff", 0.8);
    p.draw(rim(dragon(3, 2.5, "cast", 5), C.yellow[0], 1, 0, 0.8), Math.round(72 - dragon(3, 2.5, "cast", 5).w / 2), 20);
    mid(p, starling(18), ...at);
    for (const [r, a] of [[24, 0.3], [28, 0.36], [32, 0.42]]) for (const o of [0, 0.7]) arc(p, ...at, r + o, 3.14 - a, 3.14 + a, "#ffffff", 1.4 - r * 0.02);
    heart(p, 114, 26);
    for (const [x, y, n] of [[122, 86, 2], [176, 40, 3], [172, 80, 1], [120, 44, 1], [160, 92, 2], [146, 26, 1], [186, 62, 1]]) spark(p, x, y, n, "#ffffff");
    p.part((q) => { q.ell(-6, 114, 24, 15, C.green); q.ell(204, 116, 24, 16, C.green); });
    return flowers(p, [[26, 109, C.pink[1]], [178, 108, C.yellow[1]], [164, 111, C.white[1]], [150, 107, C.coral[1]]]);
  },
  // 2. Bé Cú đọc sách dưới gốc cây, Rồng Con ló ra ở góc đường
  () => {
    const p = sky(page(), meadow.sky);
    puff(p, 48, 24, 52, 1); puff(p, 112, 38, 34, 4);
    mounts(p, [[20, 46], [74, 34], [128, 48]], blend(meadow.sky[2], meadow.grass[1], 0.4), blend(meadow.sky[1], meadow.grass[2], 0.4));
    land(p, (x) => 62 + 5 * Math.sin(x * 0.035 + 0.6), meadow.grass, { deep: 0.6 });
    for (const [x, h] of [[64, 22], [78, 30], [94, 18]]) fir(p, x, 64, h, C.green[1], C.green[2]);
    road(p, 66, H, (t) => 104 - 78 * (1 - t) ** 2 * Math.cos(t * 1.4) + 10 * t, (t) => 5 + 34 * t, meadow.soil);
    // tán cây lớn che nửa phải
    p.part((q) => { q.poly([[160, 0], [186, 0], [184, 60], [196, 92], [150, 92], [162, 58]], C.wood); });
    for (const [x, y, h] of [[168, 20, 14], [176, 40, 18], [170, 64, 12]]) line(p, x, y, x - 1, y + h, 1, C.wood[2]);
    p.part((q) => { for (const [x, y, r] of [[128, 8, 18], [204, 14, 24], [150, 2, 24], [178, 4, 26]]) q.ell(x, y, r, r * 0.84, C.green); });
    each(p, 104, 0, W, 34, (x, y, i) => { if ([C.green[1], C.green[0]].includes(p.a[i]) && hash(Math.floor(x / 2), y) > 0.93) p.a[i] = C.green[2]; });
    shadow(p, 158, 92, 46, 0.3);
    p.part((q) => { q.ell(142, 98, 21, 6, C.wood[2]); q.rect(121, 86, 42, 12, C.wood); q.ell(142, 86, 21, 6, [C.cream[1], C.wood[0], C.wood[0]]); }); p.ell(142, 86, 13, 3.4, C.wood[1]); p.ell(142, 86, 10, 2.4, C.wood[0]);
    glow(p, 142, 66, 40, 34, C.yellow[0], 0.45);
    put(p, pip(1.8, "read"), 142, 89);
    for (const [x, y, n] of [[122, 44, 1], [160, 38, 2], [142, 28, 1], [110, 60, 1], [170, 56, 1]]) spark(p, x, y, n, C.yellow[0]);
    put(p, dragon(3, 1.5), 40, 100, 18);
    p.part((q) => { q.ell(4, 106, 18, 15, C.green); q.ell(26, 112, 15, 11, C.green); });
    flowers(p, [[96, 110, C.pink[1]], [188, 106, C.yellow[1]], [200, 110, C.white[1]], [108, 82, C.coral[1]]]);
    return tufts(p, [[70, 104], [176, 104]], C.green[2]);
  },
  // 3. Tinh thể ngân nga lơ lửng trên đầu Rồng Con, Bé Cú bay về phía tên lửa
  () => {
    const p = sky(page(), [meadow.sky[0], meadow.sky[1], meadow.sky[2], hill.sky[3], hill.grass[0]]), g = [52, 24];
    puff(p, 196, 24, 44, 7, DAWN);
    mounts(p, [[96, 66], [140, 58], [200, 64]], blend(meadow.sky[1], hill.sky[1], 0.3), blend(meadow.sky[0], hill.sky[1], 0.3));
    glow(p, ...g, 96, 78, C.teal[0], 0.85, 1.1); glow(p, ...g, 30, 28, "#ffffff", 0.7);
    [22, 32, 43, 55, 68, 82].forEach((r, i) => { for (const o of [0, 1]) arc(p, ...g, r + o, -0.45, 1.15 - i * 0.07, "#ffffff", 0.95 - i * 0.14); });
    land(p, (x) => 84 - 12 * Math.exp(-(((x - 178) / 34) ** 2)) + 3 * Math.sin(x * 0.05), meadow.grass, { deep: 0.7 });
    put(p, DECOR.rocket(1.2), 178, 80, 16);
    put(p, dragon(2, 1.6, "cheer"), 52, 105, 20);
    mid(p, DECOR.gem(1.6), ...g); for (const [dx, dy, n] of [[-6, -8, 2], [5, -2, 1]]) spark(p, g[0] + dx, g[1] + dy, n, "#ffffff");
    shadow(p, 122, 99, 13); put(p, pip(1.5, "fly"), 122, 80);
    note(p, 78, 8, C.pink[1], true); note(p, 92, 40, C.yellow[1]); note(p, 112, 16, C.violet[1]); note(p, 18, 10, C.yellow[1]); note(p, 8, 40, C.pink[1], true); note(p, 148, 36, C.coral[1]);
    for (const [x, y, n] of [[30, 5, 1], [28, 34, 2], [140, 14, 1], [102, 66, 1]]) spark(p, x, y, n, "#ffffff");
    flowers(p, [[12, 106, C.pink[1]], [90, 108, C.white[1]], [142, 104, C.yellow[1]], [198, 108, C.coral[1]]]);
    return tufts(p, [[24, 106], [150, 106], [104, 104]], C.green[2]);
  },
  // 4. Truyện tranh hai ô: tên lửa cắm đầu xuống đất, rồi vút lên trời
  () => {
    const a = sky(page(), [meadow.sky[1], meadow.sky[2], meadow.sky[3]]), p = sky(page(), [NIGHT, meadow.sky[0], meadow.sky[1], hill.sky[2], hill.sky[3]]);
    land(a, (x) => 86 + 2 * Math.sin(x * 0.1), meadow.grass);
    a.part((q) => q.ell(22, 90, 17, 5, meadow.soil));
    const nose = upside(DECOR.rocket(1.15)), cut = new Px(nose.w, nose.h - 6).draw(nose);
    put(a, cut, 22, 90); a.part((q) => { q.ell(10, 91, 6, 3.4, meadow.soil); q.ell(33, 92, 7, 3.4, meadow.soil); q.ell(22, 94, 6, 3, meadow.soil); });
    put(a, dragon(1, 1.05, "think", 3), 53, 105, 12);
    for (const [x, y] of [[6, 26], [46, 22], [48, 40]]) spark(a, x, y, 1, C.yellow[1]);
    // ô phải
    stars(p, 26, 9, 46); ORBS[1](p, 188, 20, 10);
    mounts(p, [[84, 96], [128, 100], [190, 90]], hill.sky[1], hill.sky[0], 0.5);
    glow(p, 142, 92, 74, 40, C.yellow[0], 0.9);
    for (const [x, y, l] of [[104, 12, 26], [114, 44, 18], [172, 40, 26], [184, 60, 16], [98, 56, 14]]) for (let i = 0; i < l; i++) p.set(x, y + i, blend(p.get(x, y + i), "#ffffff", 0.7 * (1 - i / l)));
    for (const [x, y, r] of [[84, 106, 13], [202, 102, 15], [104, 104, 17], [178, 107, 19], [122, 110, 14], [160, 112, 15], [92, 116, 17], [192, 118, 18], [141, 116, 20], [116, 121, 15], [168, 122, 14]]) p.part((q) => q.ell(x, y, r, r * 0.86, DAWN), hill.sky[1]);
    p.part((q) => q.poly([[134, 72], [150, 72], [153, 86], [146, 92], [142, 104], [138, 92], [131, 86]], C.yellow), C.red[1]); p.poly([[138, 72], [146, 72], [146, 84], [142, 92], [138, 84]], "#ffffff");
    put(p, dragon(3, 1.25, "cheer"), 113, 60);
    put(p, DECOR.rocket(1.5), 142, 76);
    put(p, pip(1.1, "cheer"), 172, 46);
    each(p, 0, 0, W, H, (x, y, i) => { const e = 80 - y * 0.12, d = x - e; if (d < 0) p.a[i] = a.a[i]; if (Math.abs(d) < 3.5) p.a[i] = Math.abs(d) > 2.3 ? INK : LIGHT; });
    return p;
  },
  // 5. Bác Ốc Vàng to như ngọn đồi, con đường dài hút tầm mắt
  () => {
    const p = sky(page(), hill.sky);
    sun(p, 26, 18, 8); puff(p, 92, 20, 44, 3, DAWN);
    mounts(p, [[8, 46], [56, 38], [104, 46], [190, 34]], blend(hill.sky[2], hill.sky[1], 0.5), blend(hill.sky[1], hill.soil[1], 0.3));
    land(p, (x) => 52 + 3 * Math.sin(x * 0.05), [hill.grass[0], blend(hill.grass[1], hill.sky[3], 0.35), hill.grass[1]], { deep: 0.5 });
    // đường gấp khúc: càng xa càng hẹp và càng sát nhau
    trail(p, curve(160, (t) => { const d = 1 - t, y = 52 + 66 * d ** 1.7; return [52 + 10 * d + (4 + 62 * d) * Math.sin(t * 15.2 + 1.2), y, 1 + 11 * d ** 1.6]; }), [hill.soil[1], blend(hill.sky[3], hill.soil[0], 0.3), hill.soil[0]]);
    for (const [x, y, s] of [[8, 64, 0.45], [98, 58, 0.4], [112, 66, 0.55], [12, 84, 0.8]]) put(p, DECOR.tree(s, hill.leaf), x, y, 9 * s);
    put(p, uncle(2.05, "wow", true), 150, 105, 50);
    put(p, pip(1.05, "cheer"), 173, 33);
    put(p, dragon(3, 1.45, "wave"), 56, 107, 17);
    flowers(p, [[92, 110, C.coral[1]], [22, 108, C.pink[1]], [202, 110, C.white[1]]]);
    return tufts(p, [[30, 100], [84, 98], [196, 104]], hill.leaf[2]);
  },
  // 6. Bậc mây giống hệt nhau, bóng mờ lặp lại điệu bước, sao ngủ trên đỉnh
  () => {
    const p = sky(page(), [hill.sky[0], ...hill.sky, LIGHT]), pink = DAWN;
    stars(p, 22, 15, 40, 0.8); orb(p, 44, 24, 12, [hill.sky[2], hill.sky[1], hill.grass[1], hill.sky[1]], hill.grass[0]);
    glow(p, 174, 32, 64, 50, GOLD, 0.95);
    // biển mây ba lớp
    [[90, DAWN[2]], [98, blend(DAWN[2], DAWN[1], 0.6)], [106, LIGHT]].forEach(([y, c], k) => { for (let i = 0; i < 12; i++) p.ell(i * 19 + 9 * (k % 2), y + 14 + 4 * hash(i, k), 13 + 5 * hash(i, k + 4), 14, c); });
    const at = (i) => [19 + 27 * i, 98 - 12.4 * i], cloudStep = (q, x, y, w) => { q.ell(x - w * 0.62, y + 1, w * 0.5, 4.6, pink); q.ell(x + w * 0.62, y + 1, w * 0.5, 4.6, pink); q.ell(x, y + 2.4, w * 0.8, 6, pink); q.rect(x - w * 0.9, y - 3, w * 1.8, 4, LIGHT); };
    for (let i = 0; i < 5; i++) { const [x, y] = at(i); p.part((q) => cloudStep(q, x, y + 4, 13)); }
    p.part((q) => { cloudStep(q, 174, 48, 26); q.ell(174, 52, 24, 8, pink); });
    for (let i = 0; i < 4; i++) { const [x, y] = at(i); for (let k = 0; k <= 9; k++) { const t = k / 9; p.set(x + 6 + 21 * t, y - 14 - 12.4 * t - Math.sin(t * 3.14) * 9, LIGHT); } }
    for (let i = 0; i < 3; i++) { const [x, y] = at(i); put(p, tint(dragon(3, 1.2, "hop", [0, 4, 0][i]), [hill.sky[3], hill.sky[2], hill.sky[2]][i], 0.76 - i * 0.16), x, y + 1 - (i === 1 ? 5 : 0)); }
    shadow(p, at(3)[0] + 4, at(3)[1] + 3, 11); put(p, dragon(3, 1.4, "hop", 4), at(3)[0] + 4, at(3)[1] - 6);
    mid(p, starling(14, "sleep"), 174, 32); p.part((q) => { q.ell(163, 46, 10, 4.6, pink); q.ell(184, 46, 11, 4.8, pink); });
    for (const [x, y, r] of [[190, 20, 1.4], [195, 13, 2.2], [201, 5, 3]]) p.part((q) => q.ell(x, y, r, r, ["#ffffff", LIGHT, hill.sky[3]]), hill.sky[0]);
    return p;
  },
  // 7. Mặt hồ sáng thành bản đồ các hành tinh
  () => {
    const p = sky(page(), [hill.sky[0], hill.sky[1], hill.sky[2], hill.sky[3]], 0, 34), deep = blend(C.blue[2], NIGHT, 0.45);
    mounts(p, [[30, 14], [96, 20], [160, 10], [206, 18]], hill.sky[1], hill.sky[0], 0.45, 34);
    land(p, (x) => 28 + 2 * Math.sin(x * 0.06), hill.grass, { deep: 0.6 });
    for (const [x, s] of [[12, 0.8], [30, 0.6], [196, 0.85], [178, 0.6]]) put(p, DECOR.tree(s, hill.leaf), x, 40, 6);
    const cx = 104, cy = 76, rx = 92, ry = 33;
    p.part((q) => q.ell(cx, cy + 2, rx + 5, ry + 4, hill.soil)); p.ell(cx, cy, rx + 1, ry + 1, hill.sky[3]);
    const lake = shades([hill.sky[1], mystery.soil[1], C.blue[2], deep, deep]);
    each(p, 0, cy - ry, W, cy + ry, (x, y, i) => { if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) < 1) p.a[i] = lake[shadeAt(x, Math.floor(y - cy + ry), 2 * ry)]; });
    // bóng hai bạn dưới nước
    const wet = (o, x, y) => { const q = tint(upside(o), C.blue[2], 0.5); each(q, 0, 0, q.w, q.h, (i, j, n) => { const X = Math.round(x - q.w / 2) + i + (j % 6 < 2 ? 1 : 0), Y = y + j; if (q.a[n] && j < q.h * 0.72 && Math.hypot((X - cx) / rx, (Y - cy) / ry) < 0.97 && j % 5 !== 4) p.set(X, Y, q.a[n]); }); };
    const hero = dragon(2, 1.4), owl = pip(1.3, "wow");
    wet(hero, 62, 53); wet(owl, 98, 50);
    glow(p, 128, 82, 78, 30, C.teal[0], 0.55, 1.2);
    const dots = [[40, 92], [82, 98], [124, 80], [168, 72]], bend = [[60, 101], [104, 94], [146, 84]];
    for (let i = 0; i < 3; i++) for (let t = 0.08; t < 1; t += 0.045) { const [a, b, c] = [dots[i], bend[i], dots[i + 1]], m = 1 - t; if (Math.round(t / 0.045) % 2) { const x = m * m * a[0] + 2 * m * t * b[0] + t * t * c[0], y = m * m * a[1] + 2 * m * t * b[1] + t * t * c[1]; p.rect(Math.round(x), Math.round(y), 2, 1, LIGHT); } }
    ORBS[0](p, ...dots[0], 6); ORBS[1](p, ...dots[1], 6); glow(p, ...dots[2], 26, 18, C.yellow[0], 0.8); ORBS[2](p, ...dots[2], 9); ORBS[3](p, ...dots[3], 6);
    for (const [x, y, n] of [[106, 72, 1], [142, 70, 2], [112, 92, 1], [146, 96, 1], [60, 84, 1], [184, 82, 1], [92, 84, 1]]) spark(p, x, y, n, LIGHT);
    for (const [x, y, w] of [[34, 70, 14], [150, 58, 20], [120, 54, 10], [44, 80, 8], [168, 90, 16], [96, 105, 18]]) p.rect(x, y, w, 1, blend(C.teal[0], "#ffffff", 0.4));
    put(p, hero, 62, 52, 15); put(p, owl, 98, 49, 11);
    for (const [x, y, s, c] of [[14, 62, 0.7, C.pink], [194, 66, 0.8, C.violet], [150, 46, 0.6, C.teal], [8, 104, 0.9, C.teal], [200, 110, 1, C.pink]]) put(p, DECOR.crystal(s, c), x, y, 8 * s);
    put(p, DECOR.gem(0.7), 80, 46); spark(p, 80, 30, 2, "#ffffff");
    return p;
  },
  // 8. Đếm từng phiến đá cùng Ốc Con, vỏ ốc rọi tia sáng chỉ đường
  () => {
    const p = sky(page(), [blend(hill.sky[0], NIGHT, 0.55), blend(hill.sky[0], NIGHT, 0.25), hill.sky[0], hill.sky[1], hill.sky[2]]), g = [132, 28];
    stars(p, 24, 21, 44, 0.8);
    each(p, 0, 0, W, 60, (x, y, i) => { const t = (x - g[0]) / (190 - g[0]), c = g[1] + (17 - g[1]) * t, w = 3 + 9 * t; if (t > 0 && t < 1 && Math.abs(y - c) < w) p.a[i] = lay(p.a[i], GOLD, step(0.95 - 0.25 * Math.abs(y - c) / w, 5, x, y)); });
    ORBS[2](p, 190, 17, 12); 
    mounts(p, [[30, 62], [90, 70], [150, 60], [204, 68]], blend(hill.sky[0], hill.soil[2], 0.4), hill.soil[2], 0.5);
    land(p, (x) => 80 + 3 * Math.sin(x * 0.04), hill.grass, { deep: 0.8 });
    put(p, DECOR.tree(0.9, hill.leaf), 196, 86, 9);
    glow(p, ...g, 64, 54, GOLD, 0.9, 1.1); rays(p, ...g, 12, 58, GOLD, 0.75, 0.1);
    put(p, uncle(1.9, "happy"), 44, 96, 40);
    put(p, dragon(2, 1.6, "cheer"), 132, 98, 20);
    mid(p, swirlShell(1), ...g);
    put(p, pip(1.15, "cheer"), 176, 98, 11);
    // bốn phiến đá, mỗi phiến có số chấm đếm được
    [[70, 1], [96, 2], [122, 3], [148, 4]].forEach(([x, n]) => { p.part((q) => { q.ell(x, 107, 11, 4, hill.soil[2]); q.ell(x, 105, 11, 4, [LIGHT, C.cream[1], C.cream[2]]); }); for (let i = 0; i < n; i++) p.rect(Math.round(x - (n * 4 - 2) / 2 + i * 4), 104, 2, 2, C.coral[1]); });
    put(p, babySnail(1.35, "happy"), 96, 103);
    for (const [x, y, n] of [[112, 14, 1], [152, 10, 2], [156, 42, 1], [108, 40, 2], [166, 30, 1]]) spark(p, x, y, n, LIGHT);
    flowers(p, [[14, 110, C.pink[1]], [186, 110, C.white[1]]]);
    return p;
  },
  // 9. Rừng nấm lúc chạng vạng nhìn từ sau lưng: lối đi trôi nổi, ngôi sao sáng cuối đường
  () => {
    const p = sky(page(), [blend(forest.sky[0], NIGHT, 0.7), blend(forest.sky[0], NIGHT, 0.4), forest.sky[1], hill.sky[2], hill.sky[3]], 0, 84), goal = [120, 38], fog = blend(forest.leaf[2], NIGHT, 0.3);
    stars(p, 22, 61, 30, 0.7); glow(p, ...goal, 104, 72, MINT, 0.95, 1.1);
    const far = (x, y, h, w, c) => { p.rect(x - w * 0.12, y - h, w * 0.24, h, c); each(p, x - w / 2, y - h - w * 0.32, x + w / 2 + 1, y - h + 1, (i, j) => { if (((i - x) / (w / 2)) ** 2 + ((j - y + h) / (w * 0.32)) ** 2 < 1) p.set(i, j, c); }); };
    for (const [x, h, w] of [[58, 34, 30], [84, 22, 20], [156, 26, 24], [178, 40, 34], [28, 24, 24]]) far(x, 72, h, w, blend(forest.leaf[1], hill.sky[2], 0.35));
    for (const [x, h, w] of [[40, 40, 40], [168, 34, 34], [100, 14, 14], [140, 16, 16]]) far(x, 78, h, w, blend(forest.leaf[2], forest.sky[1], 0.3));
    land(p, (x) => 68 + 5 * Math.cos((x - 120) * 0.03 + 3.1), [forest.grass[1], forest.grass[2], fog], { deep: 0.9 });
    glow(p, 120, 66, 60, 22, C.yellow[0], 0.7);
    // phiến đường: vài phiến đang bay đi, để lại viền nét đứt
    const tile = (x, y, w, lift = 0) => { if (lift) { arc(p, x, y, w, 0, 6.28, LIGHT, 0.9, 0.36, 3); shadow(p, x, y, w * 0.8, 0.3); } p.part((q) => { q.ell(x + lift * 0.5, y - lift + w * 0.16, w, w * 0.36, forest.soil[2]); q.ell(x + lift * 0.5, y - lift, w, w * 0.36, [LIGHT, night.grass[0], forest.soil[0]]); }); };
    for (const [x, y, w, l] of [[121, 61, 4], [112, 67, 6], [125, 75, 8, 5], [107, 81, 11], [130, 95, 12, 9], [106, 106, 19]]) tile(x, y, w, l);
    glow(p, ...goal, 30, 28, "#ffffff", 0.9); mid(p, starling(8), ...goal);
    const dark = (o, k) => rim(tint(o, NIGHT, k), C.yellow[0], 1, 0, 0.35);
    put(p, dark(DECOR.mushroom(4), 0.42), 6, 112); put(p, flip(dark(flip(DECOR.mushroom(4.4)), 0.5)), 204, 116);
    put(p, rim(tint(dragon(0, 1.75, "wave", 2), NIGHT, 0.1), C.yellow[0], 1, -1, 0.8), 58, 110, 22);
    put(p, rim(tint(pip(1.45, "back"), NIGHT, 0.14), C.yellow[0], -1, -1, 0.6), 164, 109, 15);
    for (const [x, y, n] of [[128, 58, 1], [104, 80, 1], [140, 72, 1], [108, 30, 1], [134, 28, 2], [48, 24, 1], [186, 30, 1]]) spark(p, x, y, n, C.yellow[0]);
    return p;
  },
  // 10. Nấm nhỏ hỏi đường có bị chặn không, Rồng Con rẽ đúng ở mọi góc
  () => {
    const p = sky(page(), [blend(forest.sky[0], NIGHT, 0.35), forest.sky[0], forest.sky[2], hill.sky[3]], 0, 40), way = [blend(forest.soil[2], NIGHT, 0.2), forest.soil[0], LIGHT];
    mounts(p, [[96, 22], [134, 27], [206, 14]], blend(forest.sky[1], forest.leaf[2], 0.35), blend(forest.sky[0], forest.leaf[2], 0.4), 0.4, 40);
    land(p, (x) => 32 + 2 * Math.sin(x * 0.07), forest.grass, { deep: 0.9 });
    for (const [x, y, s, w] of [[108, 36, 0.6, 5], [84, 40, 0.8, 7], [134, 35, 0.5, 4], [202, 84, 1.1, 12]]) put(p, DECOR.mushroom(s), x, y, w);
    trail(p, [[40, 122, 13], [130, 96, 11], [96, 66, 8.5], [176, 52, 6.5], [158, 36, 4]], way);
    // mũi tên chấm vàng ở mỗi góc rẽ
    const dots = (list) => { for (const [x, y] of list) p.part((q) => q.ell(x, y, 1.6, 1.3, C.yellow[0]), C.wood[2]); };
    dots([[112, 80], [104, 73]]); dots([[116, 62], [130, 59.6], [144, 57]]); dots([[170, 46], [165, 41]]);
    for (const [x, y, s, i] of [[176, 98, 1.25, 0], [70, 60, 0.85, 1], [196, 53, 0.65, 0]]) put(p, DECOR.rock(s, i), x, y, 12 * s);
    glow(p, 156, 26, 38, 28, [forest.sky.at(-2), C.yellow[0]], 1); mid(p, starling(8), 156, 26);
    put(p, dragon(3, 1.5, "think", 3), 132, 100, 18);
    put(p, asker(2.2), 36, 106, 26);
    // bong bóng câu hỏi: lối đi và tảng đá chắn
    p.part((q) => { q.ell(48, 20, 30, 16, ["#ffffff", LIGHT, C.cream[1]]); q.poly([[38, 32], [50, 34], [40, 42]], C.cream[1]); });
    trail(p, [[28, 27, 5], [52, 25, 5]], [forest.soil[1], forest.soil[0], LIGHT]); mid(p, DECOR.rock(0.75), 61, 19);
    dots([[30, 25], [37, 24.4], [44, 23.8]]);
    for (const [x, y] of [[12, 12], [88, 14]]) spark(p, x, y, 1, LIGHT);
    return tufts(p, [[90, 88], [156, 108], [152, 76], [70, 84]], forest.grass[2]);
  },
  // 11. Câu thần chú đầu tiên: tường pha lê vỡ tung thành cửa sáng
  () => {
    const p = sky(page(), [NIGHT, blend(forest.sky[0], NIGHT, 0.6), blend(mystery.sky[0], NIGHT, 0.25), mystery.sky[1], hill.sky[2]]), star = [104, 44], gap = [170, 62];
    stars(p, 26, 77, 50, 0.7);
    mounts(p, [[20, 72], [70, 64], [120, 74]], blend(forest.leaf[2], NIGHT, 0.3), blend(forest.leaf[2], NIGHT, 0.5), 0.5);
    land(p, (x) => 84 + 2 * Math.sin(x * 0.06), forest.grass.map((c) => blend(c, NIGHT, 0.32)), { deep: 0.9 });
    put(p, tint(DECOR.mushroom(0.8), NIGHT, 0.4), 12, 86, 8); put(p, tint(DECOR.mushroom(0.6), NIGHT, 0.4), 116, 87, 6);
    glow(p, ...gap, 100, 84, [mystery.sky[2], "#ffffff"], 1, 1.1); rays(p, ...gap, 15, 116, [mystery.sky[2], C.yellow[0]], 0.9, 0.2);
    spikes(140, 104, 28, 50, C.pink, 4)(p); spikes(200, 106, 34, 100, C.violet, 8)(p); spikes(150, 108, 22, 26, C.violet, 3)(p); spikes(188, 109, 26, 40, C.pink, 6)(p);
    glow(p, ...gap, 26, 52, "#ffffff", 1.6);
    // mảnh vỡ bay ra từ khe
    for (let i = 0; i < 20; i++) { const a = i * 2.4 + 0.6, r = 26 + 40 * hash(i, 5), x = gap[0] + Math.cos(a) * r * 1.1, y = gap[1] - 6 + Math.sin(a) * r * 0.9, s = 2 + 3.4 * hash(i, 9), t = a * 3; if (y < 100 && x > 112) p.part((q) => q.poly([[x + Math.cos(t) * s * 1.6, y + Math.sin(t) * s * 1.6], [x + Math.cos(t + 2) * s, y + Math.sin(t + 2) * s], [x + Math.cos(t + 3.6) * s, y + Math.sin(t + 3.6) * s]], [C.pink, C.violet, C.teal][i % 3])); }
    // dải phép từ ngôi sao tới khe tường
    for (let t = 0; t < 1; t += 0.004) { const x = star[0] + (gap[0] - star[0]) * t, y = star[1] + (gap[1] - star[1]) * t + Math.sin(t * 6.28) * 7, w = 1.5 + 4 * t; for (let k = -w; k <= w; k++) p.set(x, y + k, Math.abs(k) > w - 1.2 ? C.yellow[0] : "#ffffff"); }
    put(p, rim(dragon(3, 1.85, "cast", 4), C.yellow[0], 1, 0, 0.7), 58, 108, 23);
    // túi mở miệng dưới đất, còn vương vệt sáng của ngôi sao vừa bay ra
    shadow(p, 17, 107, 15); p.part((q) => q.ell(17, 97, 9.4, 4, C.wood[2])); p.ell(17, 97, 7, 2.4, C.yellow[0]); p.part((q) => { q.poly([[7.6, 97], [12, 99.6], [22, 99.6], [26.4, 97], [28, 105], [24, 108], [10, 108], [6, 105]], C.wood); }); p.part((q) => q.rect(15, 102, 4, 3, C.yellow));
    each(p, 6, 70, 30, 98, (x, y, i) => { const t = (98 - y) / 28, d = Math.abs(x - 17) / (6 + 5 * t); if (d < 1) p.a[i] = lay(p.a[i], GOLD, step((1 - d) * (1 - t) * 1.2, 10, x, y)); });
    for (const [x, y] of [[18, 84], [21, 68], [29, 53], [42, 41], [60, 34], [80, 34]]) spark(p, x, y, 1, C.yellow[0]);
    glow(p, ...star, 32, 32, GOLD, 1); mid(p, starling(11), ...star);
    for (const [x, y, n] of [[128, 36, 2], [146, 30, 3], [186, 40, 2], [122, 78, 1], [160, 16, 1], [92, 62, 1]]) spark(p, x, y, n, "#ffffff");
    return p;
  },
  // 12. Rồng Con ôm Tí Tách đang khóc giữa vệt sáng chạy vòng tròn
  () => {
    const p = sky(page(), [blend(mystery.sky[0], NIGHT, 0.6), blend(mystery.sky[0], NIGHT, 0.3), mystery.sky[0], mystery.sky[1], hill.sky[2]], 0, 84), c = [106, 87], loop = (from, to) => { for (let k = 0; k < 7; k++) arc(p, c[0], c[1] + (k - 3) * 0.7, 92 - Math.abs(k - 3) * 1.2, from, to, [C.violet[0], C.pink[0], C.yellow[0], "#ffffff", C.yellow[0], C.pink[0], C.violet[0]][k], 0.95, 0.25); };
    stars(p, 14, 91, 40, 0.6);
    for (const [x, y, s, k] of [[20, 78, 2.2, 0.5], [58, 74, 1.2, 0.6], [186, 78, 2.6, 0.5], [148, 74, 1.1, 0.6]]) put(p, tint(DECOR.mushroom(s), blend(mystery.sky[0], NIGHT, 0.5), k), x, y);
    land(p, (x) => 72 + 3 * Math.sin(x * 0.05 + 1), forest.grass.map((a) => blend(a, NIGHT, 0.28)), { deep: 0.8 });
    glow(p, 108, 60, 96, 66, C.pink[0], 0.75); glow(p, 112, 60, 56, 48, LIGHT, 0.6);
    loop(3.3, 6.2);
    put(p, dragon(3, 2.1, "wave", 2), 84, 107, 34);
    mid(p, tica(1.75, "cry", [25, 7], -5), 112, 81);
    // cánh tay vòng qua vai bạn
    p.part((q) => { q.line([[88, 86], [95, 92], [102, 96]], 6, C.coral[1]); q.line([[88, 84], [95, 90]], 2, C.coral[0]); q.ell(104, 97, 4.4, 4, C.coral); });
    loop(0.12, 2.9);
    heart(p, 134, 26, 1); heart(p, 146, 14, 1);
    put(p, pip(1.25, "wow"), 28, 96, 13);
    for (const [x, y, n] of [[10, 84, 1], [198, 80, 2], [172, 104, 1], [54, 108, 1], [166, 56, 1], [40, 26, 1], [158, 34, 2]]) spark(p, x, y, n, LIGHT);
    return p;
  },
  // 13 tới 24: hành tinh Hai Mùa, Chuông, Vành Đai
  ...WORLDS,
  // 25. Cuốn sách phép mở ra giữa đêm tối, điệu bước hiện lên bằng ánh sáng
  () => {
    const p = sky(page(), [NIGHT, NIGHT, blend(night.soil[2], NIGHT, 0.4), night.soil[2]]), book = [104, 88];
    stars(p, 20, 33, 50, 0.4);
    const far = [blend(night.soil[2], NIGHT, 0.1), blend(night.soil[2], NIGHT, 0.45), blend(night.soil[2], NIGHT, 0.7)], dusk = new Px(W, H);
    for (const [x, w, h, s] of [[10, 40, 84, 1], [200, 36, 92, 2]]) spikes(x, 100, w, h, far, s)(dusk);
    p.draw(recolor(dusk, (a) => (a === LIGHT ? night.soil[1] : a === INK ? NIGHT : a)));
    land(p, () => 92, night.grass.map((a) => blend(a, NIGHT, 0.6)), { deep: 0.8 });
    // chùm sáng xoè từ trang sách
    each(p, 0, 0, W, 92, (x, y, i) => { const t = (92 - y) / 92, w = 34 + 44 * t, d = Math.abs(x - book[0]) / w; if (d < 1) p.a[i] = lay(p.a[i], ROSE, step(1.25 * (1 - d) ** 0.7 * (1 - t * 0.8), 10, x, y)); });
    glow(p, ...book, 104, 64, ROSE, 0.8, 1.2);
    // ba nhịp của một điệu bước, nối nhau bằng vệt sáng
    for (let t = 0; t <= 1.001; t += 0.05) spark(p, 58 + 92 * t, 58 - Math.sin(t * 3.14) * 15, Math.round(t / 0.05) % 4 ? 0 : 1, "#ffffff");
    for (const [x, y, view, act, i] of [[68, 50, 3, "hop", 2], [104, 38, 2, "cheer", 2], [141, 50, 3, "hop", 5]]) put(p, golden(dragon(view, 0.88, act, i)), x, y);
    put(p, rim(tint(dragon(3, 1.7, "idle", 0), NIGHT, 0.12), C.yellow[0], 1, 0, 0.85), 34, 107, 20);
    put(p, rim(tint(pip(1.75, "wow"), NIGHT, 0.1), C.yellow[0], -1, 0, 0.85), 172, 107, 20);
    shadow(p, 104, 106, 58, 0.4); mid(p, openBook(1.6), 104, 94); glow(p, 104, 82, 46, 20, "#ffffff", 0.7);
    trail(p, [[68, 97, 3], [79, 91, 3], [92, 99, 3]], [C.teal[1], C.teal[0], C.teal[0]]); mid(p, DECOR.star(0.5), 78, 85);
    trail(p, [[116, 99, 3], [130, 91, 3], [141, 97, 3]], [C.coral[1], C.coral[0], C.coral[0]]); mid(p, DECOR.gem(0.5), 131, 85);
    for (const [x, y, n] of [[46, 20, 1], [160, 18, 2], [86, 66, 1], [122, 68, 1], [104, 58, 2], [82, 8, 1], [128, 12, 1]]) spark(p, x, y, n, LIGHT);
    return p;
  },
  // 26. Ba bạn, ba bức tường, một dải phép: tường tan dần thành bụi sao
  () => {
    const p = sky(page(), [NIGHT, night.soil[2], night.sky[1], mystery.sky[1], mystery.sky[2]]), dust = [LIGHT, C.yellow[0], C.pink[0], C.teal[0], "#ffffff"];
    stars(p, 30, 13, 50, 0.7); ORBS[2](p, 20, 16, 7);
    land(p, (x) => 74 + 2 * Math.sin(x * 0.05), night.grass.map((a) => blend(a, NIGHT, 0.18)), { deep: 0.9 });
    [[38, 0.12, C.teal, 2], [104, 0.5, C.pink, 5], [170, 0.86, C.violet, 9]].forEach(([x, keep, c, seed]) => {
      const wall = new Px(W, H), top = 14, foot = 88;
      shadow(p, x, foot, 34, 0.35); spikes(x, foot, 60, foot - top, c, seed)(wall);
      each(wall, 0, 0, W, H, (i, j, n) => { if (!wall.a[n]) return; const v = (foot - j) / (foot - top), gone = (v - keep) / 0.4 + 0.5; if (hash(i >> 1, (j >> 1) + seed) < gone) wall.a[n] = null; else if (gone > 0.2 && wall.a[n] === INK) wall.a[n] = c[0]; });
      glow(p, x, 60, 46, 60, [mystery.sky[2], LIGHT], 0.85 - keep * 0.4); p.draw(wall);
      for (let i = 0; i < 70 * (1.1 - keep); i++) { const v = hash(i, seed), y = foot - (keep * 70 + v * 84), dx = (hash(i, seed + 1) - 0.5) * (56 + 20 * v); if (y > 0) spark(p, x + dx, y, hash(i, seed + 2) > 0.86 ? 1 : 0, dust[i % 5]); }
    });
    // cùng một dải phép đi qua cả ba
    const y = (x) => 62 + 9 * Math.sin(x * 0.095 + 0.6);
    for (let x = 0; x < W; x++) { p.rect(x, Math.round(y(x)) - 1, 1, 4, C.yellow[0]); p.rect(x, Math.round(y(x)), 1, 2, "#ffffff"); }
    for (const x of [10, 72, 136, 200]) mid(p, DECOR.star(0.5), x, y(x));
    put(p, dragon(2, 1.6, "cheer", 1), 38, 107, 20); put(p, pip(1.6, "cheer"), 104, 107, 17); shadow(p, 168, 107, 14); mid(p, tica(1.65, "happy", [22, -8], -5), 164, 86);
    return p;
  },
  // 27. Nhìn từ trên cao: Bác Ốc cõng sách đi quanh, vòng pha lê khổng lồ bừng sáng
  () => {
    const p = sky(page(), [NIGHT, NIGHT, night.soil[2], night.soil[1]], 0, 30), c = [110, 70], rx = 82, ry = 30;
    stars(p, 14, 55, 22, 0.5);
    mounts(p, [[20, 14], [64, 20], [150, 18], [192, 12]], blend(night.soil[2], NIGHT, 0.2), blend(night.soil[2], NIGHT, 0.6), 0.4, 40);
    land(p, (x) => 28 + 2 * Math.sin(x * 0.05), night.grass.map((a) => blend(a, NIGHT, 0.62)), { deep: 0.9 });
    const spot = (a, k = 1) => [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k], gems = Array.from({ length: 14 }, (_, i) => (i * 6.283) / 14 + 0.1);
    each(p, 0, 0, W, H, (x, y, i) => { const d = Math.hypot((x - c[0]) / rx, (y - c[1]) / ry), k = d < 1 ? 0.42 + 0.48 * d ** 4 : 0.9 * (1 - (d - 1) / 0.5); if (k > 0) p.a[i] = lay(p.a[i], ROSE, step(k, 10, x, y)); });
    // cột sáng dựng lên từ mỗi viên tinh thể
    const beam = (a) => { const [x, y] = spot(a), w = 5 + 3 * ((y - 40) / 60); each(p, x - w, 0, x + w + 1, y, (i, j, n) => { const u = 1 - Math.abs(i - x) / w; p.a[n] = lay(p.a[n], GOLD, step(u * (0.2 + 0.8 * (j / y) ** 1.4), 10, i, j)); }); };
    gems.filter((a) => Math.sin(a) < 0.2 && Math.abs(a - 3.3) > 0.5).forEach(beam);
    for (const [w, col] of [[4, C.yellow[2]], [3, C.yellow[1]], [1, "#ffffff"]]) for (let k = -w; k <= w; k++) for (const o of [0, 0.5]) arc(p, c[0], c[1] + k * 0.6 + o, rx - Math.abs(k) * 0.5, 0, 6.3, col, 1, ry / rx);
    const gem = (a) => { const [x, y] = spot(a, 1.03), s = 0.55 + 0.3 * ((y - 36) / 66); put(p, DECOR.crystal(s, [C.pink, C.teal, C.violet][Math.round(a * 2.2) % 3]), x, y + 4 * s); };
    gems.filter((a) => Math.sin(a) < 0.2 && Math.abs(a - 3.3) > 0.5).forEach(gem);
    put(p, dragon(2, 1.2, "cheer", 1), 104, 84, 14); put(p, pip(1.1, "cheer"), 142, 84, 11); mid(p, tica(1.05, "happy", [-21, 9], 5), 130, 25);
    gems.filter((a) => Math.sin(a) >= 0.2 && a < 1.5).forEach(gem);
    put(p, uncle(1.35, "happy"), 48, 108, 32); glow(p, 37, 50, 34, 26, GOLD, 1); mid(p, openBook(0.6, C.blue), 37, 54);
    for (const [x, y] of [[8, 92], [14, 84], [10, 76]]) spark(p, x, y, 1, LIGHT);
    for (const [x, y, r] of [[66, 24, 3], [158, 40, 4], [174, 16, 3], [90, 8, 2], [150, 8, 2], [192, 42, 2], [78, 52, 2]]) comet(p, x, y, r, 0, 1, 12 + r * 3, C.yellow[0]);
    return p;
  },
  // 28 tới 31: góc trời tối và hành tinh Vườn Sao
  ...GARDEN,
  // 32. Soi lại trang đầu: vẫn ngọn đồi ấy, trời đầy sao và vệt sáng hình rồng
  () => {
    const p = sky(page(), [NIGHT, night.soil[2], night.sky[1], mystery.sky[1], hill.sky[2], hill.sky[3]]);
    stars(p, 210, 141, 92, 0.8);
    HOLES.forEach(([x, y, v], i) => spark(p, x, y, v > 0.72 ? 3 : v > 0.35 ? 1 : 0, HUES[i % 4]));
    ORBS[0](p, 24, 24, 9); ORBS[1](p, 70, 18, 6); ORBS[2](p, 192, 14, 9); ORBS[3](p, 76, 50, 5); ORBS[4](p, 46, 30, 4); ORBS[5](p, 8, 52, 5); ORBS[6](p, 156, 8, 4); ORBS[7](p, 92, 26, 5);
    for (const [x, y, r, l] of [[12, 52, 4, 26], [52, 36, 3, 20], [166, 10, 3, 18], [88, 8, 2, 14], [202, 44, 4, 24], [36, 8, 2, 12], [94, 34, 3, 18]]) comet(p, x, y, r, 0, 1, l);
    // vệt sáng: nét của chính Rồng Con, viết bằng sao
    nightHill(p, 0.42, [blend(mystery.sky[0], NIGHT, 0.25), blend(mystery.sky[0], NIGHT, 0.5)]);
    const art = dragon(2, 1.75, "wave", 2), X = 126 - Math.round(art.w / 2), Y = 84 - base(art), at = (x, y) => art.get(x - X, y - Y), on = (x, y) => at(x, y) === INK;
    glow(p, 126, 46, 60, 56, [C.violet[1], C.pink[0]], 0.85);
    each(p, 0, 0, W, 92, (x, y, i) => { if (on(x, y)) return; if (at(x, y)) p.a[i] = blend(p.a[i], blend(at(x, y), LIGHT, 0.25), 0.42); if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) p.a[i] = blend(p.a[i], C.yellow[0], at(x, y) ? 0.35 : 0.85); });
    each(p, 0, 0, W, 92, (x, y, i) => { if (on(x, y)) p.a[i] = "#ffffff"; });
    trail(p, curve(70, (t) => [154 + 27 * Math.sin(t * 2.1), 80 - 34 * t ** 1.5, 0.6 + 2 * t]), [C.pink[0], "#ffffff", C.yellow[0]], 1);
    mid(p, tica(1.3, "happy", [-5, 18], -5), 180, 34);
    glow(p, 70, 84, 80, 30, hill.sky[3], 0.35);
    put(p, rim(tint(dragon(0, 1.5, "cheer", 1), NIGHT, 0.06), C.yellow[0], 1, -1, 0.7), 46, 100, 17);
    put(p, rim(pip(1.05, "back"), C.yellow[0], 1, -1, 0.6), 78, 100, 11);
    put(p, puffy(0.8, "cheer"), 17, 110, 9); put(p, sprout(0.76, "cheer"), 98, 110, 9); put(p, granny(0.86, "happy"), 124, 110, 13); put(p, chirp(0.72, "happy"), 152, 110, 9);
    put(p, uncle(0.8, "happy", true), 186, 110, 20); put(p, babySnail(0.75, "happy", true), 193, 84);
    return p;
  },
  // 33 tới 41: Phần 2, ngọn đèn cuối trời
  ...LIGHTHOUSE,
];

/* ================= ghi file ================= */
const root = fileURLToPath(new URL("../../../", import.meta.url)), picked = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number), list = picked.length ? picked : PAGES.map((_, i) => i), pages = list.map((i) => PAGES[i]());
pages.forEach((p, i) => savePng(p, `${root}assets/pixel/story/${String(list[i]).padStart(2, "0")}.png`));
if (process.argv.includes("--sheet")) {
  const cols = 3, sheet = new Px(cols * (W + 4), Math.ceil(pages.length / cols) * (H + 4));
  pages.forEach((p, i) => sheet.draw(p, (i % cols) * (W + 4), Math.floor(i / cols) * (H + 4)));
  savePng(sheet, `${root}.e2e-shots/art-story.png`, { scale: 2, back: INK });
}
