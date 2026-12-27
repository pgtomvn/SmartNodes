// Phong cảnh toàn màn hình của các hành tinh: assets/pixel/land/<id>-{far,mid,near,left,right}.png.
// node tools/art/pixel/lands.mjs [id...] [--sheet] [--size=342x256]   --sheet: ghép thử cả cảnh vào .e2e-shots/art-land-<id>.png, --size: khổ màn hình khác
import { fileURLToPath } from "node:url";
import { C, INK, Px, hash, mix } from "../../../js/pixel/px.js";
import { shadeAt, shades } from "../../../js/pixel/sky.js";
import { THEMES } from "../../../js/pixel/scene.js";
import { DECOR } from "../../../js/pixel/decorArt.js";
import { BLOOM, BLUSH, CLAY, CRAG, FROST, GOLD, GOURD, LILAC, MOSS, REEF, ROSE, SAND, SEA, SLATE, SNOW, TILE, bell, cog, fluff, gable, pen, shard, starlet, win } from "../../../js/pixel/landmarkArt.js";
import { LANDS } from "../../../js/pixel/lands.js";
import { STOPS } from "../../../js/pixel/stopArt.js";
import { board, savePng } from "./png.mjs";

// Gốc toạ độ của mọi hàm: giữa đáy màn hình, x sang phải, y đi lên.
const W = 680, H = 330, CX = 340, GY = 320, page = () => new Px(W, H);
const STONES = [[-118, 66], [-42, 104], [44, 70], [112, 112]];

/* ================= dụng cụ ================= */
const memo = new Map(), blend = (a, b, t) => { if (t <= 0) return a; const k = a + b + t.toFixed(2); if (!memo.has(k)) memo.set(k, mix(a, b, Math.min(1, +t.toFixed(2)))); return memo.get(k); };
const fade = (cs, c, t) => cs.map((a) => blend(a, c, t));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bayer = (x, y) => (DOTS[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// Nhiễu mượt 0..1, và gợn sóng quanh 0 cho đường đồi.
const noise = (x, y = 0, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j), h = (a, b) => hash(i + a + s * 17.3, j + b + s * 5.1); return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v); };
const wob = (x, seed, size, amp) => amp * ((noise(x / size, seed) - 0.5) * 1.5 + (noise((x / size) * 2.7, seed + 9) - 0.5) * 0.6);
const pick = (cs, t) => cs[clamp(Math.floor(t * cs.length), 0, cs.length - 1)];
const each = (p, x0, x1, y0, y1, fn) => { for (let y = Math.max(GY - H + 1, Math.floor(y0)); y <= Math.min(GY, y1); y++) for (let x = Math.max(-CX, Math.floor(x0)); x <= Math.min(W - CX - 1, x1); x++) { const i = (GY - y) * W + x + CX, c = fn(x, y, p.a[i]); if (c) p.a[i] = c; } return p; };
const dot = (p, x, y, c) => p.set(CX + Math.round(x), GY - Math.round(y), c), peek = (p, x, y) => p.get(CX + Math.round(x), GY - Math.round(y));
// Đường cong mượt đi qua mọi điểm; điểm có bao nhiêu số cũng được.
const spline = (P, n = 24) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } return [...out, P.at(-1)]; };
// Đường đồi gấp khúc mềm từ các mốc [x, y].
const hills = (P) => (x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]]; return lerp(a[1], b[1], soft(clamp((x - a[0]) / (b[0] - a[0])))); };
// Đặt hình rời (Px hoặc bút Pen) đứng tại (x, y).
const stamp = (p, k, x, y, flip = false) => { const q = k.q ?? k, cx = k.cx ?? q.w / 2, gy = k.gy ?? q.h - 1, X = Math.round(CX + x - cx), Y = Math.round(GY - y - gy); for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { const c = q.a[j * q.w + (flip ? q.w - 1 - i : i)]; if (c) p.set(X + i, Y + j, c); } return p; };
const tint = (k, c, t) => { const q = k.q ?? k; q.a = q.a.map((a) => a && blend(a, c, t)); return k; };
// Bầu dục nghiêng một góc a (độ), vẽ bằng bút Pen. color(u, v) theo trục của chính nó.
const tilt = (k, x, y, rx, ry, a, color) => { const c = Math.cos(a * 0.01745), s = Math.sin(a * 0.01745), r = Math.max(rx, ry) + 1, X = k.cx + x * k.s, Y = k.gy - y * k.s, at = (i, j) => { const dx = i - X, dy = Y - j; return [(dx * c + dy * s) / (rx * k.s), (dy * c - dx * s) / (ry * k.s)]; }; k.q._paint(X - r * k.s, Y - r * k.s, X + r * k.s, Y + r * k.s, (i, j) => { const [u, v] = at(i, j); return u * u + v * v <= 1; }, (_, __, i, j) => (typeof color === "function" ? color(...at(i + 0.5, j + 0.5)) : color)); return k; };

/* ---------- trời và ánh sáng ---------- */
// Sương chân trời: mép trên rắc hạt rồi đặc dần, nên trời của trò chơi ở dưới lộ ra mượt.
const haze = (p, y1, y0, stops, veil = 26) => { const cs = shades(stops); return each(p, -CX, CX, -9, y1, (x, y) => ((y1 - y) / veil > bayer(x, y) ? cs[clamp(shadeAt(x + CX, Math.max(0, y1 - y), y1 - y0), 0, cs.length - 1)] : null)); };
// Quầng sáng chỉ phủ lên chỗ đã có màu. grain: rắc hạt cho mượt, dùng khi quầng to và ở xa.
const glow = (p, cx, cy, rx, ry, c, k = 0.6, pow = 1.2, n = 6, grain = 0) => each(p, cx - rx, cx + rx, cy - ry, cy + ry, (x, y, a) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return a && d < 1 ? blend(a, c, Math.floor(k * (1 - d) ** pow * n + (grain ? bayer(x, y) : 0.5)) / n) : null; });
// Tia sáng toả đều từ (cx, cy).
const rays = (p, cx, cy, r, n, c, k, turn = 0) => each(p, cx - r, cx + r, cy - r, cy + r, (x, y, a) => { const d = Math.hypot(x - cx, y - cy) / r, w = ((Math.atan2(y - cy, x - cx) / 6.2832 + 1) * n + turn) % 1; return a && d < 1 && w < 0.46 ? blend(a, c, Math.ceil((1 - d) * 4) * 0.25 * k * clamp((206 - y) / 14)) : null; });
// Phủ màu sương lên phần chân của một lớp, theo từng nấc có mép gợn.
const mist = (p, y1, y0, c, k = 0.8, n = 5, seed = 0) => each(p, -CX, CX, -9, y1, (x, y, a) => (a ? blend(a, c, k * clamp(Math.floor(((y1 - y) / (y1 - y0)) * n + (noise(x / 26, y / 5, seed + 40) - 0.5) * 1.4) / n)) : null));

/* ---------- mây, núi, đồi, cây ---------- */
// Dải mây: puffs là [x, y, r]; phần dưới cùng được lấp kín tới y = floor.
const bank = (p, puffs, cs, floor = null) => { const x0 = Math.min(...puffs.map(([x, , r]) => x - r * 1.3)), x1 = Math.max(...puffs.map(([x, , r]) => x + r * 1.3)), y1 = Math.max(...puffs.map(([, y, r]) => y + r)), y0 = floor ?? Math.min(...puffs.map(([, y]) => y)); return each(p, x0, x1, y0, y1, (x, y) => { let lit = -9, low = true; for (const [a, b, r] of puffs) { const u = (x - a) / (r * 1.25), v = (y - b) / r; if (u * u + v * v <= 1) { lit = Math.max(lit, -0.42 * u + 0.88 * v - 0.1 * (1 - r / 24)); } else if (Math.abs(u) < 1 && v < 0) low = false; } if (lit === -9) return low || floor === null ? null : cs.at(-1); return cs[lit > 0.52 ? 0 : lit > 0.02 ? 1 : lit > -0.42 ? 2 : cs.length - 1]; }); };
const puffs = (x0, x1, y, r, seed, gap = 0.95) => { const out = []; for (let x = x0, i = 0; x <= x1; i++) { const k = r * (0.6 + 0.7 * hash(i, seed)); out.push([x, y + (hash(i, seed + 1) - 0.5) * r * 0.7, k]); x += k * gap * 1.25; } return out; };
// Núi: mặt trái hứng sáng, mặt phải khuất, chóp tuyết chảy so le. peaks: [x, y đỉnh, dốc trái, dốc phải], ngọn sau đè lên ngọn trước.
const alps = (p, peaks, [snow, shade, rock, dark], { cap = 26, seed = 1, to = 60 } = {}) => { peaks.forEach(([px, py, l = 0.8, r = l], n) => each(p, px - 180, px + 180, to, py, (x, y) => {
  const jag = wob(x, seed + n, 9, 5) * clamp(Math.abs(x - px) / 8), d = py + jag - y; if (py - Math.abs(x - px) * (x < px ? l : r) + jag < y) return null;
  const z = (Math.abs(((d / 13 + hash(n, seed)) % 1) - 0.5) * 4 - 1) * Math.min(5, d * 0.3), v = (x - px - z) / Math.max(4, d), left = v < 0, side = noise(v * 5.5 + n * 7, d / 22, seed + 3), lit = left ? side < 0.62 : side > 0.76 && d > 8;
  return d < cap * (0.55 + 0.8 * noise(x / 4.5, n, seed + 5)) + (left ? 3 : -2) ? (lit ? snow : shade) : lit ? rock : dark;
})); return p; };
const land = (p, top, color) => { for (let x = -CX; x < CX; x++) { const t = Math.round(top(x)); for (let y = t; y > GY - H; y--) { const c = color(t - y, x, y); if (c) dot(p, x, y, c); } } return p; };
// Đồi ở xa: sườn quay về bên trái sáng hơn, chân đồi chìm dần. cs từ sáng tới tối.
const knoll = (p, top, cs, seed = 1, deep = 34) => land(p, top, (d, x, y) => (d < 1 ? cs[0] : pick(cs, 0.3 + (d / deep) * 0.5 - (top(x + 4) - top(x - 4)) * 0.045 + (noise(x / 17, y / 6, seed) - 0.5) * 0.55)));
const fir = (p, x, y, h, [a, b, c]) => { for (let j = 0; j < h; j++) { const t = j / h, w = Math.round(0.4 + t * h * 0.3 - (3 - (j % 4)) * 0.45 * Math.min(1, h / 16)); for (let i = -w; i <= w; i++) dot(p, x + i, y + h - j, i < -w * 0.2 ? a : i > w * 0.45 ? c : b); } return p; };
const firs = (p, top, n, x0, x1, h0, h1, cs, seed = 1) => { const list = Array.from({ length: n }, (_, i) => [lerp(x0, x1, hash(i, seed)), lerp(h0, h1, hash(i, seed + 1) ** 1.6), hash(i, seed + 2)]).sort((a, b) => b[1] - a[1]); for (const [x, h, v] of list) fir(p, Math.round(x), Math.round(top(x)) - 2 - Math.round(v * 3), Math.round(h), cs); return p; };
// Vách đá: các thớ dọc, bậc ngang so le. top, foot: hàm của x.
const cliff = (p, x0, x1, top, foot, cs, seed = 1) => each(p, x0, x1, -9, 320, (x, y) => { const d = top(x) - y; if (d < 0 || y < foot(x)) return null; const s = noise(x / 5 + Math.floor((y + wob(x, seed, 8, 6)) / 9) * 0.37, 0, seed); return d < 1 ? cs[0] : pick(cs, 0.1 + s * 0.85 + (d < 4 ? 0.2 : 0)); });
// Thác: vệt nước dọc và bọt dưới chân.
const falls = (p, x0, x1, y1, y0, [a, b, c], seed = 1) => { each(p, x0, x1, y0, y1, (x, y) => (x === x0 || x === x1 ? c : hash(x, seed + Math.floor((y + hash(x, seed) * 14) / 7)) > 0.55 ? a : b)); return bank(p, puffs(x0 - 3, x1 + 3, y0 + 1, 3.4, seed + 5, 0.8), [a, a, b, b]); };

/* ---------- mặt đất gần ---------- */
// Mảng màu trên cỏ dẹt dần về phía chân trời. cs: năm nấc từ sáng tới tối.
// folds: các gợn đồi [mốc...] nằm trong mặt đất: đỉnh gợn sáng lên, chỗ trũng ngay sau nó tối đi.
const ground = (p, top, cs, seed = 1, folds = [], rough = 0.5) => { const F = folds.map((P) => [hills(P), P[0][0], P.at(-1)[0]]); return land(p, top, (d, x, y) => {
  if (d < 1) return cs[0];
  const z = 60 / (190 - y), n = noise((x * z) / 15 + seed * 9, z * 24, seed) * 0.7 + noise((x * z) / 5, z * 66, seed + 3) * 0.3; let k = d < 3 ? -0.2 : 0;
  F.forEach(([f, a, b], i) => { if (x < a || x > b) return; const e = f(x) + wob(x, seed + i * 3, 18, 3) - y, near = Math.min(1, (x - a) / 40, (b - x) / 40), deep = 10 + (150 - y) * 0.12; if (e >= 0 && e < deep) k -= (0.34 * (1 - e / deep) + (e < 1 ? 0.2 : 0)) * near; else if (e < 0 && e > -deep) k += 0.26 * (1 + e / deep) * near; });
  return pick(cs, 0.2 + clamp((150 - y) / 260) + (n - 0.5) * rough + k);
}); };
const wide = (y) => 9 + Math.max(0, 135 - y) * 0.1; // nửa bề ngang con đường
// Khoảng cách tới giữa đường, 1 là mép. list: [x, y]; quanh mỗi ô chơi đường nở ra thành sân nhỏ.
const way = (list, stones = STONES, flat = 0.46) => { const pts = [...spline(list, 30).map(([x, y, w = 1]) => [x, y, wide(y) * w]), ...stones.map(([x, y]) => [x, y - 1, 25])], D = new Float32Array(W * H).fill(9); for (const [x, y, w] of pts) each({ a: D }, x - w * 1.6, x + w * 1.6, y - w * flat * 1.6, y + w * flat * 1.6, (i, j) => { const n = (GY - j) * W + i + CX, d = Math.hypot((i - x) / w, (j - y) / (w * flat)); if (d < D[n]) D[n] = d; }); return (x, y) => (Math.abs(x) >= CX || y > GY || y <= GY - H ? 9 : D[(GY - Math.round(y)) * W + Math.round(x) + CX]); };
const ROAD = [[-320, -40], [-230, 2], [-168, 42], [-122, 66], [-80, 90], [-46, 104], [-14, 97], [18, 74], [46, 68], [76, 86], [104, 109], [124, 124], [134, 142, 0.8]];
// Đường đất lõm: mép xa có bóng cỏ đổ xuống, mép gần có gờ sáng. cs: [sáng, chính, tối, bóng], lip: gờ cỏ.
const road = (p, D, [hi, main, lo, deep], lip, seed = 1) => { const on = (x, y) => D(x, y) + (noise(x / 5, y / 3, seed) - 0.5) * 0.24 < 1; return each(p, -CX, CX, -9, 175, (x, y, a) => { if (!a) return null; if (!on(x, y)) return on(x, y + 1) ? lip : null; const e = y < 80 ? 2 : 1; if (!on(x, y + e)) return deep; if (!on(x, y + e + 2)) return lo; const n = noise(x / 11, y / 3.4, seed + 2), d = D(x, y); return n > 0.66 - (d < 0.5 ? 0.14 : 0) ? hi : n < 0.24 ? lo : main; }); };
// Ô đá lát quanh một điểm: [khoảng cách tới khe, số riêng của viên đá]. even: viên gần viên xa đều tròn như nhau.
const cobble = (size, seed, even = false) => (i, j) => { const z = 60 / (190 - j), u = (i * z) / (size * 0.62), v = even ? (-190 / size) * Math.log(190 - j) : (z * 60) / (size * 0.62) * 1.5; let b = 9, c = 9, id = 0; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const X = Math.floor(u) + m, Y = Math.floor(v) + n, d = Math.hypot(u - X - 0.5 - (hash(X, Y + seed) - 0.5) * 0.7, v - Y - 0.5 - (hash(X + 50, Y + seed) - 0.5) * 0.7); if (d < b) { c = b; b = d; id = hash(X * 3.1, Y * 1.7 + seed); } else if (d < c) c = d; } return [c - b, id]; };
// Đường lát phiến: ô nào một sắc, khe tối giữa các ô, phiến xa thì dẹt và nhỏ. glint: màu mép trên của phiến.
const pave = (p, D, [hi, main, lo, gap], lip, seed = 1, size = 9) => each(p, -CX, CX, -9, 175, (x, y, a) => {
  if (!a) return null; const on = (i, j) => D(i, j) + (noise(i / 5, j / 3, seed) - 0.5) * 0.16 < 1; if (!on(x, y)) return on(x, y + 1) || on(x, y + 2) ? (on(x, y + 1) ? lip : null) : null; if (!on(x, y + 1)) return gap;
  const cell = cobble(size, seed), [e, id] = cell(x, y); return e < 0.09 ? gap : e < 0.2 && cell(x, y + 1)[0] < 0.09 ? "#ffffff" === hi ? main : hi : id > 0.66 ? hi : id < 0.3 ? lo : main;
});
// Rải hình nhỏ trên cỏ, tránh đường và chỗ đặt ô chơi. fn(x, y, ngẫu nhiên, cỡ 0..2).
const strew = (n, seed, top, D, fn, gap = 1.25, stones = STONES) => { const out = []; for (let i = 0; i < n; i++) { const x = Math.round((hash(i, seed) - 0.5) * 660), t = hash(i, seed + 1), y = Math.round(lerp(4, top(x) - 3, t ** 0.8)); if (D(x, y) > gap && !stones.some(([a, b]) => Math.abs(x - a) < 32 && y < b + 12 && y > b - 40)) out.push([x, y, hash(i, seed + 2)]); } for (const [x, y, v] of out.sort((a, b) => b[1] - a[1])) fn(x, y, v, y > 105 ? 0 : y > 55 ? 1 : 2); };
const TUFT = [["a.a", "bab"], ["..a..", "a.a.a", "bab.b", ".bbb."], ["...a...", "a..a..a", ".a.ab.a", ".babab.", "..bbb.."]];
const sprig = (p, x, y, rows, colors) => p.put(rows, CX + x - (rows[0].length >> 1), GY - y - rows.length + 1, colors);
const tufts = (p, n, seed, top, D, a, b, stones) => { strew(n, seed, top, D, (x, y, v, k) => sprig(p, x, y, TUFT[k], { a, b }), 1.12, stones); return p; };
const bloom = (p, x, y, k, c, stem = C.green[2]) => sprig(p, x, y, [[".c.", "cyc", ".g."], ["..c..", ".cyc.", "..c..", "..g..", ".gg.."], ["..cc..", ".clcc.", "ccyycc", ".cyyc.", "..cc..", "..g...", ".gg.g.", "..gg.."]][k], { c, l: blend(c, "#ffffff", 0.5), y: C.yellow[1], g: stem });

/* ---------- khung lá sát màn hình ---------- */
const corner = () => new Px(120, 170);
// Lá phiến dài: ba điểm uốn, bề rộng nhất ở một phần ba. Nửa trên gân sáng hơn nửa dưới.
const blade = (q, a, b, c, w, [hi, main, lo], ink = INK, veins = 5) => q.part((o) => { const n = 220; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t, x = m * m * a[0] + 2 * m * t * b[0] + t * t * c[0], y = m * m * a[1] + 2 * m * t * b[1] + t * t * c[1], dx = m * (b[0] - a[0]) + t * (c[0] - b[0]), dy = m * (b[1] - a[1]) + t * (c[1] - b[1]), l = Math.hypot(dx, dy) || 1, r = w * Math.sin(Math.PI * t ** 0.75); for (let k = -r; k <= r; k += 0.4) { const X = x - (dy / l) * k, Y = y + (dx / l) * k, e = Math.abs(k), up = dx >= 0 ? k > 0 : k < 0; o.set(X, 169 - Y, e < 0.7 ? lo : e > 1.5 && veins && (t * veins - (e / w) * 0.5 + 9) % 1 < 0.6 / (w * 0.8) + 0.03 ? (up ? main : lo) : up ? hi : main); } } }, ink);
// Ngọn cuộn tròn như vòi ốc: thân đi qua các điểm P rồi cuộn thành xoắn bán kính r. m: chiều cuộn.
const curl = (q, P, r, w, [hi, main, lo], ink, m = 1, turns = 1.5) => q.part((o) => { const [ex, ey] = P.at(-1), n = 90, pts = [...spline(P, 40).map(([x, y], i, l) => [x, y, w * (1.15 - (0.25 * i) / l.length)]), ...Array.from({ length: n }, (_, i) => { const t = i / n, a = Math.PI * (m > 0 ? 1 : 0) - m * t * turns * 6.2832, k = r * (1 - t * 0.86); return [ex + m * r + Math.cos(a) * k, ey + Math.sin(a) * k, w * (0.9 - 0.5 * t)]; })]; for (const [d, z, c] of [[0, 1, lo], [0.22, 0.74, main], [0.42, 0.36, hi]]) for (const [x, y, b] of pts) o.ell(x - b * d, 169 - y - b * d, Math.max(0.6, b * z), Math.max(0.6, b * z), c); }, ink);
// list: [gốc, uốn, ngọn, bề rộng, 1 nếu là lá sáng].
const leaves = (q, a, b, ink, list) => { for (const [p0, p1, p2, w, lit] of list) blade(q, p0, p1, p2, w, lit ? a : b, ink); return q; };
const flipped = (o) => { const q = new Px(o.w, o.h); o.a.forEach((c, i) => { q.a[i - (i % o.w) + o.w - 1 - (i % o.w)] = c; }); return q; };

/* ================= từng hành tinh ================= */
// Chảo thu sóng ngửa lên trời bên trái.
const dish = (s, ink, [a, b, c] = C.white) => { const k = pen(44, 44, s); k.part((d) => d.poly([[-8, 0], [-2, 18], [4, 18], [10, 0], [6, 0], [1, 12], [-4, 0]], C.stone), ink).part((d) => d.box(-7, 15, 9, 19, C.stone), ink);
  k.part((d) => tilt(d, 3, 25, 17, 13, 45, (u, v) => (u + v * 0.6 < -0.3 ? b : c)), ink).part((d) => tilt(d, 0.6, 27.4, 17.4, 9, 45, (u, v) => (Math.hypot(u, v) > 0.88 ? a : v < -0.25 - u * 0.2 ? a : v > 0.42 ? blend(c, C.blue[1], 0.25) : b)), ink);
  k.line([[-6, 17], [-11, 38], [7, 36]], 1, ink); return k.part((d) => d.ball(-11.4, 38.6, 2.6, C.coral), ink); };
// Nhà vòm trắng có dải màu và cửa sổ sáng.
const dome = (s, ink, band = C.coral) => { const k = pen(34, 24, s); k.part((d) => d.ell(0, 7, 15, 14, C.white).cut((x, y) => y < 7), ink).part((d) => d.box(-16, 0, 16, 8, C.white).box(-16, 5, 16, 7, band[1]), ink); for (const x of [-10, -3, 4, 11]) k.part((d) => d.box(x - 1.6, 1, x + 1.6, 4, C.yellow[1]), null); return k.line([[0, 21], [0, 24]], 1, ink); };

const meadow = {
  far() {
    const p = haze(page(), 196, 126, ["#4390e2", "#74bcf2", "#b4e0fa", "#eefaf4"]);
    // Hành tinh khổng lồ đang mọc, nửa khuất tan vào trời.
    const [cx, cy, r] = [112, 170, 56], pale = ["#fff6ea", "#fbe9e0", "#efdce9", "#d8d2f2", "#b4ccf4"];
    const ring = (front) => each(p, cx - 130, cx + 130, cy - 60, cy + 60, (x, y) => { const u = (x - cx) * 0.95 + (y - cy) * 0.31, v = (y - cy) * 0.95 - (x - cx) * 0.31, d = Math.hypot(u / (r * 1.8), v / (r * 0.4)); return d < 1 && d > 0.7 && front === v < 0 ? (Math.abs(d - 0.86) < 0.02 ? null : d > 0.88 ? "#ffe3c2" : d > 0.78 ? "#fff3dc" : "#f1cfc0") : null; });
    ring(false);
    each(p, cx - r, cx + r, cy - r, cy + r, (x, y) => { const u = (x + 0.5 - cx) / r, v = (y - 0.5 - cy) / r, d = u * u + v * v; if (d > 1) return null; const l = Math.hypot(u + 0.42, v - 0.5) * 0.66, k = (v * 0.95 - u * 0.31) / Math.sqrt(1.15 - (u * 0.95 + v * 0.31) ** 2 * 0.3), band = [0, 0.12, 0, 0.2, 0.06, 0.18, 0, 0.1][Math.floor((k + 1.3) * 3.6) & 7]; return l > 0.92 && (l - 0.92) * 9 > bayer(x, y) ? null : pick(pale, l * 0.9 + band); });
    ring(true);
    bank(p, [...puffs(-330, -240, 176, 22, 3), ...puffs(-120, 20, 150, 13, 8), ...puffs(190, 340, 158, 20, 12)], ["#ffffff", "#e9f6ff", "#cfe8fb", "#b9dcf8"], 110);
    alps(p, [[-300, 176, 0.7], [-262, 188], [-20, 152, 0.4], [84, 144, 0.4], [30, 156, 0.45], [-68, 168, 0.55], [-128, 176, 0.6], [286, 186, 0.7], [338, 176], [214, 168, 0.6]], ["#f4fbff", "#cfe6fa", "#a6d0f3", "#90c0ec"], { cap: 14, seed: 4 });
    alps(p, [[-332, 214, 0.9], [-214, 220, 0.95, 0.85], [-160, 194, 0.9, 0.75], [-100, 170, 0.7, 0.7], [316, 216, 0.85], [246, 188, 0.75]], ["#ffffff", "#b9d8f6", "#7fb2e6", "#5f95d4"], { cap: 30, seed: 7 });
    return mist(p, 172, 132, "#c9ecfb", 0.85, 6, 2);
  },
  mid() {
    const p = page(), ink = "#3d6f97", leaf = ["#7fd0a0", "#4fae8b", "#34887d"], turf = ["#c4ecb0", "#98d8a0", "#74c39a", "#5aac96"], stone = ["#d5cfe0", "#aeaecf", "#8a90bd", "#6e7aad"];
    const back = (x) => hills([[-340, 160], [-60, 146], [20, 143], [90, 150], [200, 164], [340, 170]])(x) + wob(x, 3, 40, 5);
    knoll(p, back, ["#c9efd2", "#a5dfcb", "#8ad0c8", "#79c2c8"], 3); firs(p, back, 90, -340, 340, 5, 10, ["#8fd3c6", "#6fbdbd", "#5dabb6"], 4);
    // Hồ và bóng thác.
    each(p, -110, 90, 90, 143, (x, y) => (noise(x / 13, y / 1.6, 6) > 0.7 - (y > 139 ? 0.2 : 0) ? "#ffffff" : pick(["#c6f0fb", "#9fdcf6", "#7ec6ef", "#65b2e6"], (143 - y) / 24 + (noise(x / 22, y / 3, 8) - 0.5) * 0.5)));
    // Cao nguyên bên trái, vách đá đổ xuống hồ.
    const table = (x) => hills([[-340, 186], [-230, 176], [-150, 173], [-84, 171], [-58, 167], [-54, 100]])(x) + wob(x, 5, 24, 3), foot = (x) => 138 + (x > -70 ? 2 : 0) + wob(x, 8, 12, 3);
    cliff(p, -200, -56, (x) => table(x) - 5, foot, stone, 4); land(p, (x) => (x < -56 ? table(x) : -99), (d, x) => (d > 5 + wob(x, 6, 5, 5) ? null : d < 1 ? turf[0] : d < 3 ? turf[1] : turf[2]));
    falls(p, -96, -84, 170, 139, ["#ffffff", "#c8efff", "#93d2f5"], 2);
    firs(p, table, 34, -340, -160, 9, 20, leaf, 6); firs(p, table, 7, -108, -98, 7, 13, leaf, 9); firs(p, table, 5, -80, -62, 6, 11, leaf, 2);
    stamp(p, tint(dish(1, ink), "#bfe4f7", 0.14), -130, 168); stamp(p, tint(dish(0.62, ink), "#bfe4f7", 0.26), -186, 176);
    // Đồi bên phải với khu nhà vòm.
    const right = (x) => hills([[44, 100], [84, 146], [150, 158], [230, 172], [340, 184]])(x) + wob(x, 12, 30, 3);
    land(p, (x) => (x > 44 ? right(x) : -99), (d, x, y) => (d < 1 ? turf[0] : pick(turf, 0.25 + d / 50 - (right(x + 4) - right(x - 4)) * 0.03 + (noise(x / 14, y / 5, 7) - 0.5) * 0.5)));
    firs(p, right, 36, 176, 340, 9, 20, leaf, 13); stamp(p, tint(dome(1, ink, C.teal), "#bfe4f7", 0.14), 196, 158); stamp(p, tint(dome(0.72, ink), "#bfe4f7", 0.18), 82, 142);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), ink = "#2f5a34", top = (x) => hills([[-340, 162], [-240, 156], [-120, 142], [-20, 128], [60, 134], [120, 153], [240, 154], [340, 164]])(x) + wob(x, 21, 30, 2.4);
    ground(p, top, ["#c6f08a", "#a3de66", "#86cf55", "#6abb4c", "#4fa347"], 2, [[[-340, 124], [-200, 120], [-90, 116], [0, 98]], [[-20, 86], [70, 116], [190, 128], [340, 132]], [[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-60, 26], [60, 44], [180, 74], [340, 92]]]);
    // Sân phóng lát đá.
    each(p, 84, 190, 130, 152, (x, y) => { const d = Math.hypot((x - 136) / 47, (y - 142) / 9.4); return d > 1.05 ? null : d > 0.94 ? (y < 142 ? "#7f86b4" : "#eef0fb") : d > 0.8 && d < 0.88 ? ((Math.atan2((y - 142) * 5, x - 136) * 5 + 40) % 2 < 1 ? "#f2c14a" : "#aab0d6") : "#b9bfe0"; });
    road(p, D, ["#dcab72", "#c98f58", "#b27845", "#8d5832"], "#c6f08a", 3);
    tufts(p, 260, 31, top, D, "#c0ee80", "#4d9a42"); strew(64, 77, top, D, (x, y, v, k) => bloom(p, x, y, k, [C.pink[1], "#ffffff", C.yellow[1], C.coral[0]][Math.floor(v * 4)]), 1.35);
    for (const [x, y, r] of [[-236, 146, 1.2], [-262, 150, 1.5], [-292, 150, 1.8], [-326, 154, 2.1], [246, 148, 1.1], [270, 150, 1.5], [302, 152, 1.9], [334, 156, 2.1]]) stamp(p, DECOR.tree(r), x, y);
    for (const [x, y, r] of [[-206, 88, 1.3], [-222, 80, 1], [196, 112, 1.2], [214, 104, 1.5]]) stamp(p, DECOR.bush(r), x, y);
    // Đèn dẫn đường dọc mép xa của lối đi.
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(6, 13, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 8, C.stone)).part((d) => d.ball(0, 10, 2.2, C.yellow)); stamp(p, k, x, y); }
    return p;
  },
  left: () => leaves(corner(), ["#358a5e", "#277355", "#1c594a"], ["#277355", "#1f604d", "#184b43"], "#0f3131", [[[-8, 20], [-2, 110], [26, 166], 13], [[-6, 0], [2, 84], [40, 116], 13, 1], [[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [10, 52], [50, 66], 13], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]),
  right: () => flipped(leaves(corner(), ["#358a5e", "#277355", "#1c594a"], ["#277355", "#1f604d", "#184b43"], "#0f3131", [[[2, 30], [4, 120], [10, 168], 6], [[8, 10], [16, 90], [44, 134], 6, 1], [[-4, 40], [0, 100], [28, 158], 7, 1], [[2, 40], [14, 84], [46, 92], 8], [[0, -8], [36, 22], [104, 14], 9], [[-6, 10], [12, 60], [38, 74], 10, 1], [[-4, -10], [30, 34], [78, 30], 11, 1]])),
};

// Vỏ ốc xoắn theo hàm mũ, mỗi vòng tròn căng như một cái ống. cs: tám nấc của thân vỏ, band: của dải màu sát rãnh.
const SPIN = (cx, cy, R, b, turn) => (a, f) => { const r = R * Math.exp(-b * (a + 6.2832 * f)); return [cx + Math.cos(turn - a) * r, cy + Math.sin(turn - a) * r]; };
const shell = (p, cx, cy, R, cs, band, { b = 0.075, turn = -2.3, rib = 11, low = -9, ink = null, edge = null } = {}) => {
  const whorl = (x, y) => { const u = (x - cx) / R, v = (y - cy) / R, r = Math.max(0.02, Math.hypot(u, v)), a = (((turn - Math.atan2(v, u)) % 6.2832) + 6.2832) % 6.2832; return [(-Math.log(r) / b - a) / 6.2832, a, u, v, r]; };
  return each(p, cx - R - 1, cx + R + 1, Math.max(low, cy - R - 1), cy + R + 1, (x, y) => {
    const [w, a, u, v, r] = whorl(x, y); if (w < 0) return ink && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => whorl(x + i, y + j)[0] >= 0) ? ink : null;
    if (r < 0.13) return pick(cs, 0.22 + Math.hypot(u + 0.05, v - 0.06) * 3.4); const f = w % 1, k = 1 - 2 * f, l = (k * 0.95 * (-0.6 * u + 0.72 * v)) / r + Math.sqrt(1 - k * k * 0.9) * 0.42 + (-0.5 * u + 0.6 * v) * 0.34, groove = f < 0.05 && w > 1;
    if (edge && w < 1 && (whorl(x - 1, y + 1)[0] < 0 || whorl(x, y + 1)[0] < 0) && v - u * 0.8 > 0) return edge;
    return groove ? cs.at(-1) : pick(f > 0.66 ? band : cs, 0.56 - l * 0.5 + (((a + 6.2832 * Math.floor(w)) * rib) / 6.2832 % 1 < 0.09 && r > 0.34 ? 0.09 : 0) + (f > 0.92 ? 0.12 : 0));
  });
};
// Ruộng bậc thang: các tầng tròn xếp chồng, tầng thấp vẽ trước. flat: [sáng, chính], wall: [sáng, tối].
const terrace = (p, cx, py, n, dw, dh, [hi, main, lo], [w0, w1], seed = 1) => { for (let k = n; k >= 0; k--) { const R = dw * (k + 0.55) ** 0.92, cy = py - k * dh, bend = (x, y) => Math.hypot((x - cx) / R, (y - cy) / (R * 0.22)) + (noise(((x - cx) / R) * 3 + 9, k, seed) - 0.5) * 0.3; each(p, cx - R * 1.3, cx + R * 1.3, cy - R * 0.3 - dh, cy + R * 0.3, (x, y) => { const d = bend(x, y); if (d < 1) return d > 0.93 && y < cy ? hi : noise(x / 9, y / 1.7, seed + k) > 0.64 ? hi : y > cy + R * 0.1 ? lo : main; for (let j = 1; j <= dh; j++) if (bend(x, y + j) < 1) return y < cy + 1 ? ((x - cx) / R < -0.1 + 0.3 * noise(x / 4, k, seed) ? w0 : w1) : null; return null; }); } return p; };
const sunny = (p, cx, cy, r, [core, h1, h2]) => { for (const [k, c, t] of [[1.9, h2, 0.35], [1.55, h2, 0.5], [1.24, h1, 0.7]]) each(p, cx - r * k, cx + r * k, cy - r * k, cy + r * k, (x, y, a) => (a && Math.hypot(x - cx, y - cy) < r * k ? blend(a, c, t) : null)); return each(p, cx - r, cx + r, cy - r, cy + r, (x, y) => (Math.hypot(x - cx, y - cy) < r ? core : null)); };
// Vệt mây hoàng hôn dẹt: [x, y, dài].
const wisps = (p, list, [hi, lo], seed = 1) => { list.forEach(([cx, cy, w], n) => each(p, cx - w, cx + w, cy - 6, cy + 6, (x, y) => { const t = Math.abs(x - cx) / w, h = (1 - t ** 1.6) * (1.6 + 3.4 * noise(x / 9, n, seed)); return y - cy < h && cy - y < h * 0.45 ? (y >= cy + h * 0.2 ? hi : lo) : null; })); return p; };

const hill = {
  far() {
    const p = haze(page(), 210, 128, ["#ac5495", "#d6688f", "#f59180", "#ffc48c", "#ffe9b8"], 18), dusk = ["#f7a48c", "#ee9089", "#e07f88", "#d27089", "#c2638b", "#b0588c", "#9f4f8d", "#8d488c"];
    sunny(p, -92, 154, 20, ["#fffbe4", "#ffeeb4", "#ffd68f"]);
    wisps(p, [[-150, 182, 60], [-30, 174, 46], [-196, 164, 50], [20, 188, 34], [250, 196, 70], [-300, 194, 60], [-60, 150, 40]], ["#ffe3a8", "#f7947f"], 3);
    // Những ngọn đồi vỏ ốc nối nhau tới chân trời.
    for (const [x, y, R, t] of [[-20, 122, 34, 0.35], [30, 128, 46, 0.2], [-262, 150, 62, 0], [-178, 134, 44, 0.1], [226, 158, 66, 0], [306, 164, 56, 0.05]]) shell(p, x, y, R, fade(dusk, "#ffc792", t), fade(dusk.slice(2), "#ffc792", t), { turn: -1.9, rib: 0, low: 90 });
    return mist(p, 166, 126, "#ffd9a0", 0.8, 5, 3);
  },
  mid() {
    const p = page(), ink = "#7c3553", t = THEMES.hill, field = ["#ffe9a0", "#f9c765", "#eeae55"], wall = ["#d98a55", "#b46250"];
    terrace(p, 262, 184, 8, 15, 6, fade(field, "#f7a48c", 0.3), fade(wall, "#e07f88", 0.35), 6);
    terrace(p, -196, 188, 9, 14, 6, field, wall, 2); terrace(p, -86, 164, 7, 13, 5.4, fade(field, "#ffd49b", 0.2), fade(wall, "#f0997f", 0.3), 4);
    for (const [x, y, z] of [[-196, 186, 0.8], [-178, 176, 0.6], [-86, 162, 0.55], [262, 183, 0.8], [-214, 174, 0.6]]) stamp(p, tint(DECOR.spiraltree(z), "#f7a48c", 0.22), x, y);
    // Bác Ốc khổng lồ: vỏ là cả một ngọn núi.
    const flesh = ["#fff3d6", "#fbdcb0", "#eeb98f", "#cf8b78"], gold = ["#fff6c8", "#ffe894", "#fbd062", "#f2b346", "#df9238", "#c57337", "#a5573c", "#844242"], coral = ["#ffc08a", "#fb9a62", "#ee7747", "#d85c3e", "#b9473d", "#96383f", "#7a3040"];
    const k = pen(200, 110, 1), at = (x, y) => [x - 100, y - 120];
    k.part((d) => { d.poly([[52, 120], [44, 150], [30, 168], [28, 182], [50, 186], [60, 172], [78, 156], [90, 120]].map(([x, y]) => at(x, y)), flesh[1]).ell(...at(39, 177), 15, 12.5, flesh[1]).ell(...at(120, 128), 92, 15, flesh[1]); d.over((o) => { o.poly([[66, 120], [58, 154], [54, 172], [54, 190], [100, 190], [110, 120]].map(([x, y]) => at(x, y)), flesh[2]); o.poly([[20, 120], [38, 120], [36, 154], [27, 168], [25, 190], [20, 190]].map(([x, y]) => at(x, y)), flesh[0]); }); }, ink);
    for (const [x0, y0, x1, y1] of [[45, 186, 51, 203], [32, 186, 28, 201]]) k.part((d) => d.line([at(x0, y0), at((x0 + x1) / 2, (y0 + y1) / 2 + 1), at(x1, y1)], 4, flesh[1]), ink).part((d) => d.ball(...at(x1, y1 + 3), 6, ["#ffffff", "#fffaf0", "#ead3cf"]), ink);
    for (const [x, y] of [[27, 203], [50, 205]]) k.part((d) => d.ell(...at(x - 1, y), 2.6, 3.4, "#4a2238"), null).dot(x - 102, y - 118, "#ffffff", 2);
    k.line([at(29, 173), at(33, 170), at(38, 170), at(42, 173)], 1.4, ink).ell(...at(45, 176), 3.4, 2, "#f79a8c").ell(...at(26, 176), 1.6, 1.6, "#f79a8c");
    stamp(p, k, 100, 120);
    shell(p, 116, 160, 58, gold, coral, { ink, low: 100, edge: "#fffbe0", turn: -2.5, b: 0.072 });
    // Trên vỏ có làng nhỏ: cây mọc theo vòng, cửa sổ sáng đèn, cổng tròn ở chân.
    const at2 = SPIN(116, 160, 58, 0.072, -2.5), spot = (deg, f) => at2((((-2.5 - deg * 0.01745) % 6.2832) + 6.2832) % 6.2832, f);
    for (const [deg, z] of [[128, 0.42], [116, 0.55], [106, 0.38], [62, 0.46], [50, 0.34]]) { const [x, y] = spot(deg, 0); stamp(p, tint(DECOR.tree(z, t.leaf), "#f7a48c", 0.1), x, y - 2); }
    for (const [deg, f] of [[172, 0.34], [154, 0.36], [136, 0.36], [92, 0.36], [78, 0.36], [28, 0.36], [10, 0.36], [150, 1.36], [122, 1.36], [60, 1.36], [30, 1.36]]) { const [x, y] = spot(deg, f); stamp(p, pen(6, 7, 1).part((d) => d.box(-2, 0, 2, 4, "#ffb43c").box(-1, 3, 1, 5, "#ffb43c").box(-1, 1, 0, 4, "#fff6b8"), "#8a4038"), x, y - 2); }
    const arch = (r, h) => (n) => r * Math.sqrt(1 - Math.max(0, (n - h) / (1 - h)) ** 2);
    stamp(p, pen(26, 27, 1).part((d) => d.turn(0, 0, 25, arch(12, 0.5), ["#fff3d6", "#f3cd95", "#c98058"]), ink).part((d) => d.turn(0, 0, 20, arch(8, 0.5), (u, n) => (n > 0.8 || Math.abs(u) > 0.7 ? "#f5a93c" : Math.abs(u) > 0.35 ? "#ffd766" : "#fffbe0")), ink), 134, 138);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), top = (x) => hills([[-340, 160], [-220, 152], [-120, 140], [-10, 128], [70, 136], [130, 144], [240, 152], [340, 162]])(x) + wob(x, 21, 30, 2.4);
    ground(p, top, ["#fff0ac", "#ffdc7c", "#f8c458", "#e6a543", "#cb8638"], 4, [[[-340, 122], [-200, 124], [-90, 116], [0, 98]], [[-20, 86], [70, 114], [190, 122], [340, 130]], [[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-60, 26], [60, 44], [180, 74], [340, 92]]]);
    road(p, D, ["#ee9f78", "#dc835f", "#c26c52", "#944943"], "#fff0ac", 5);
    tufts(p, 260, 41, top, D, "#ffeb9c", "#bf7730"); strew(46, 87, top, D, (x, y, v, k) => bloom(p, x, y, k, [C.coral[1], "#fffbe8", C.pink[1]][Math.floor(v * 3)], "#a0702c"), 1.35);
    for (const [x, y, r] of [[-236, 144, 1.3], [-266, 150, 1.6], [-300, 150, 1.9], [246, 146, 1.2], [274, 150, 1.6], [308, 152, 2]]) stamp(p, DECOR.spiraltree(r), x, y);
    for (const [x, y, r] of [[-206, 88, 1.3], [-222, 80, 1], [196, 110, 1.2], [214, 102, 1.5]]) stamp(p, DECOR.bush(r, THEMES.hill.leaf), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(8, 14, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 7, C.wood)).part((d) => d.ball(0, 10, 3.6, C.coral)).dot(-1, 11, C.yellow[0], 2); stamp(p, k, x, y); }
    return p;
  },
  // Vòi dương xỉ cuộn tròn như vỏ ốc.
  left() { const q = corner(), a = ["#a9503d", "#873b3c", "#662b39"], b = ["#873b3c", "#6e323e", "#532539"], ink = "#331327"; curl(q, [[2, 0], [4, 60], [6, 112], [8, 134]], 16, 6, b, ink); curl(q, [[14, 0], [18, 40], [22, 74], [22, 84]], 11, 5, a, ink); return leaves(q, a, b, ink, [[[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [6, 40], [46, 54], 12], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  right() { const q = corner(), a = ["#a9503d", "#873b3c", "#662b39"], b = ["#873b3c", "#6e323e", "#532539"], ink = "#331327"; curl(q, [[0, 0], [2, 60], [2, 118], [4, 146]], 13, 5, b, ink); curl(q, [[10, 0], [14, 50], [14, 92], [15, 104]], 13, 5.6, a, ink); return flipped(leaves(q, a, b, ink, [[[-6, 10], [6, 54], [42, 74], 11], [[0, -8], [40, 24], [108, 12], 9], [[-4, -10], [30, 30], [80, 30], 11, 1]])); },
};

// Nấm khổng lồ nhìn từ dưới lên: thấy cả phiến nấm dưới mũ. cap: năm nấc, stem: ba nấc, gill: [sáng quanh thân, giữa, tối ở vành].
const toad = (k, { w, up, base, down = w * 0.16, top, foot, cap, stem, gill, spots = [], dots, ink = null }) => {
  k.part((d) => { d.ell(0, base, w, up, (u, v) => pick(cap, Math.hypot(u + 0.42, v + 0.72) * 0.62)).over((o) => { for (const [u, v, r] of spots) o.ell(u * w, base + v * up, r * w * Math.sqrt(1 - u * u * 0.85), r * up * (1.25 - v * 0.5), (a, b) => dots[a + b > 0.5 ? 1 : 0]); }).cut((x, y) => y < base); if (gill) d.ell(0, base, w, down, (u, v) => (Math.hypot(u, v) > 0.94 ? gill[2] : Math.floor(Math.atan2(v, u) * 9 + 40) % 2 ? gill[2] : pick(gill, Math.hypot(u, v) * 0.9))); }, ink);
  return k.part((d) => d.turn(0, 0, base, (t) => lerp(foot, top, t ** 0.6) + (t > 0.86 ? (t - 0.86) * top * 1.6 : 0), (u) => stem[u < -0.45 ? 0 : u > 0.35 ? 2 : 1]), ink);
};
const lantern = (p, x, y, drop, ink, s = 1) => { for (let i = 0; i < drop; i++) dot(p, x, y - i, ink); const k = pen(7, 9, s); k.part((d) => d.box(-2, 1, 2, 6, C.yellow[1]).box(-1, 2, 1, 5, "#fffbe0").box(-1.4, 6, 1.4, 7.4, C.coral[1]), ink); stamp(p, k, x, y - drop - Math.round(8 * s)); return [x, y - drop - 5]; };
const pane = (p, x, y, s, ink, on = C.yellow) => stamp(p, pen(8, 10, s).part((d) => d.box(-2.6, 0, 2.6, 6, on[1]).box(-1.6, 5, 1.6, 8, on[1]).box(-1.4, 1, 0.2, 6, on[0]), ink), x, y);

const FERN = [["#2f7f74", "#23665f", "#1a4f52"], ["#23665f", "#1c5555", "#163f48"], "#14283c"];
// Nấm tối sát ống kính, tâm mũ ở (x, y) của khung góc.
const shroom = (q, x, y, w, up, foot) => { const k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }), ink = FERN[2]; k.part((d) => d.turn(x + 6, 0, y + 6, (t) => foot * (1.1 - 0.35 * t), ["#75657c", "#5a4f6c", "#423c5b"]), ink); k.part((d) => d.ell(x, y, w, up, (u, v) => pick(["#9b475f", "#7e3757", "#622d4c", "#4a2644"], Math.hypot(u + 0.1, v + 0.75) * 0.7)).cut((a, b) => b < y).over((o) => { for (const [u, v, r] of [[0.54, 0.4, 0.12], [0.22, 0.76, 0.1], [0.82, 0.16, 0.07]]) o.ell(x + u * w, y + v * up, r * w, r * w * 0.8, "#b98a98"); }).ell(x, y, w, w * 0.14, (u, v) => (Math.floor(Math.atan2(v, u) * 9 + 40) % 2 ? "#3d2440" : "#5d3a52")), ink); };
const forest = {
  far() {
    const p = haze(page(), 214, 124, ["#2b879d", "#45a5a9", "#74cab8", "#b4e9c6", "#eefbd2"]);
    glow(p, -150, 166, 180, 56, "#f4ffd8", 0.55, 1, 10, 1);
    const caps = (c, t) => fade(["#c4efd2", "#93d9c4", "#74c6bd", "#5db3b4", "#4b9fa9"], c, t), row = (list, c, t) => { for (const [x, w, base] of list) { const k = pen(w * 2 + 4, base - 90 + w, 1), cs = caps(c, t); toad(k, { w, up: w * 0.62, base: base - 100, top: w * 0.13 + 1, foot: w * 0.2 + 2, cap: cs, stem: [cs[1], cs[2], cs[3]], gill: [cs[1], cs[3], cs[4]] }); stamp(p, k, x, 100); } };
    row([[-64, 15, 160], [-20, 20, 170], [22, 12, 156], [-238, 26, 176], [176, 18, 168], [250, 24, 176], [-110, 12, 152]], "#cdf1cf", 0.62); mist(p, 176, 128, "#d6f5cf", 0.75, 5, 2);
    row([[-216, 44, 196], [18, 28, 180], [208, 46, 198], [-300, 38, 184], [300, 40, 188], [-72, 24, 172]], "#a6e2c8", 0.36); mist(p, 168, 126, "#c2efcb", 0.8, 5, 5);
    // Vệt nắng xiên xuống từ góc trên bên trái.
    return each(p, -CX, CX, 100, 212, (x, y, a) => { const s = x - y * 0.62 + 205, b = [[-20, 26], [36, 14], [82, 34], [150, 18], [206, 10]].some(([m, w]) => s > m && s < m + w + (212 - y) * 0.1); return a && b ? blend(a, "#fbffdf", Math.round(clamp((y - 116) / 90) * clamp((214 - y) / 30) * 4) * 0.09) : null; });
  },
  mid() {
    const p = page(), ink = "#28505f", stem = ["#fff6dc", "#f0dfc0", "#c9b3a8"], gill = ["#ffe9a0", "#f3b06a", "#a85d58"];
    const red = ["#ffc09a", "#fb8463", "#e8543f", "#c03c45", "#8f3150"], lilac = ["#e8d2ff", "#c3a1f2", "#9c7adb", "#7758b8", "#573f92"], mint = ["#d6f7d0", "#96e0b8", "#5fc3a3", "#3fa392", "#2c8083"];
    const back = (x) => hills([[-340, 164], [-200, 152], [-90, 142], [20, 138], [110, 148], [220, 158], [340, 168]])(x) + wob(x, 3, 30, 4);
    const tree = (x, y, o, t, z = 1) => { const k = pen(o.w * 2 + 8, o.base + o.up + 6, 1); toad(k, { stem, ink, gill, dots: ["#fff8e2", "#e9cfc0"], ...o }); stamp(p, t ? tint(k, "#9fdfc6", t) : k, x, y); };
    const S = [[-0.56, 0.5, 0.13], [-0.06, 0.76, 0.12], [0.42, 0.44, 0.14], [-0.2, 0.3, 0.09], [0.76, 0.34, 0.09], [-0.86, 0.26, 0.07]];
    tree(-28, 126, { w: 27, up: 18, base: 46, top: 5, foot: 8, cap: mint, spots: S }, 0.34); tree(34, 126, { w: 18, up: 12, base: 32, top: 4, foot: 6, cap: lilac, spots: S.slice(0, 4) }, 0.4); tree(232, 134, { w: 40, up: 27, base: 58, top: 8, foot: 12, cap: mint, spots: S }, 0.2); tree(-250, 136, { w: 44, up: 28, base: 62, top: 9, foot: 13, cap: red, spots: S }, 0.2);
    knoll(p, back, ["#aeeac4", "#7fd3ae", "#5fbd9f", "#4aa793"], 3, 24);
    // Cầu dây nối hai toà nấm.
    const rope = (y0, sag) => (x) => y0 + sag * (((x + 21) / 118) ** 2 - 1), deck = rope(160, 13), rail = rope(169, 11);
    for (let x = -139; x <= 97; x++) { const y = Math.round(deck(x)), r = Math.round(rail(x)); dot(p, x, r, ink); for (let j = 0; j < 3; j++) dot(p, x, y - j, j > 1 || x % 5 === 0 ? ink : j ? "#b3763f" : "#e0aa70"); if ((x + 500) % 10 === 0) for (let j = y; j < r; j++) dot(p, x, j, ink); }
    tree(-152, 128, { w: 47, up: 30, base: 48, top: 11, foot: 15, cap: lilac, spots: S }); tree(112, 128, { w: 63, up: 38, base: 56, top: 15, foot: 21, cap: red, spots: [...S, [0.16, 0.62, 0.08], [-0.42, 0.78, 0.06]] });
    // Ban công, cửa sổ và đèn treo.
    for (const [x, y, w] of [[-152, 157, 17], [112, 157, 23]]) stamp(p, pen(w * 2 + 4, 12, 1).part((d) => { d.box(-w, 0, w, 3, C.wood); for (let i = -w; i < w; i += 5) d.box(i, 3, i + 1, 8, C.wood[1]); d.box(-w, 8, w, 9.4, C.wood[0]); }, ink), x, y);
    for (const [x, y, z] of [[-152, 143, 0.9], [-152, 166, 0.8], [104, 168, 1], [120, 168, 1], [103, 146, 1]]) pane(p, x, y, z, ink);
    stamp(p, pen(18, 22, 1).part((d) => d.turn(0, 0, 17, (t) => 7 * Math.sqrt(1 - Math.max(0, t - 0.4) ** 2 * 2.4), C.teal).over((o) => o.box(-2, 0, -1, 17, C.teal[2]).box(2, 0, 3, 17, C.teal[2])).dot(4, 7, C.yellow[0], 2), ink), 124, 136);
    const lit = [[58, 183, 9], [72, 180, 20], [90, 177, 11], [140, 177, 15], [155, 180, 7], [168, 184, 20], [-192, 175, 14], [-178, 171, 7], [-122, 171, 12], [-108, 175, 5], [-70, 150, 5], [-21, 146, 5], [28, 150, 5], [-46, 147, 4], [4, 147, 4]].map(([x, y, n]) => lantern(p, x, y, n, ink, n > 5 ? 1 : 0.8));
    for (const [x, y] of lit) glow(p, x, y, 13, 12, C.yellow[0], 0.5, 1.2, 4);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), top = (x) => hills([[-340, 158], [-220, 150], [-120, 138], [-10, 126], [70, 132], [130, 141], [240, 150], [340, 160]])(x) + wob(x, 21, 30, 2.4);
    ground(p, top, ["#aef0c2", "#78d8a4", "#56c08e", "#3da57c", "#2c886c"], 6, [[[-340, 122], [-200, 120], [-90, 114], [0, 98]], [[-20, 86], [70, 112], [190, 120], [340, 130]], [[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-60, 26], [60, 44], [180, 74], [340, 92]]]);
    road(p, D, ["#c9b2e8", "#ad92d6", "#9074c0", "#5f4a94"], "#aef0c2", 7);
    tufts(p, 280, 51, top, D, "#a4ecbc", "#23765f"); strew(40, 97, top, D, (x, y, v, k) => bloom(p, x, y, k, ["#ffffff", "#ffd9f0", "#fff0a0"][Math.floor(v * 3)], "#23765f"), 1.35);
    for (const [x, y, r] of [[-236, 142, 1.5], [-276, 146, 2], [-320, 146, 2.3], [246, 142, 1.4], [282, 146, 1.9], [324, 148, 2.3]]) stamp(p, DECOR.mushroom(r), x, y);
    for (const [x, y, r] of [[-206, 88, 1.3], [-222, 80, 1], [196, 108, 1.2], [214, 100, 1.5]]) stamp(p, DECOR.bush(r, THEMES.forest.leaf), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(12, 14, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 7, C.cream)).part((d) => d.ell(0, 6, 5, 6, C.yellow).cut((a, b) => b < 6)); stamp(p, k, x, y); }
    return p;
  },
  left: () => { const q = corner(); shroom(q, -6, 118, 52, 42, 13); return leaves(q, ...FERN, [[[-8, 0], [8, 50], [46, 78], 11], [[0, -8], [40, 24], [112, 12], 9], [[-4, -10], [30, 34], [84, 28], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  right: () => { const q = corner(); shroom(q, 0, 142, 34, 24, 8); shroom(q, -8, 92, 50, 32, 12); return flipped(leaves(q, ...FERN, [[[-6, 0], [4, 44], [36, 66], 11], [[0, -8], [36, 22], [104, 14], 9], [[-4, -10], [30, 34], [78, 30], 11, 1]])); },
};

// Pha lê khổng lồ: gốc (x, y), nghiêng a độ so với phương đứng, dài l, nửa bề rộng w. cs: [loé, sáng, chính, tối, sâu].
const spire = (p, x, y, a, l, w, cs, ink = null) => { const s = Math.sin(a * 0.01745), c = Math.cos(a * 0.01745), inside = (i, j) => { const u = (i - x) * c - (j - y) * s, v = (i - x) * s + (j - y) * c, r = v > l - w * 1.9 ? ((l - v) / (w * 1.9)) * w : w * (0.8 + (0.2 * v) / l); return [v >= 0 && Math.abs(u) <= r && r > 0, u / w, v, r / w]; }; return each(p, x - Math.abs(s) * l - w * 2, x + Math.abs(s) * l + w * 2, y - w, y + l + 2, (i, j) => {
  const [on, u, v, r] = inside(i, j); if (!on) return ink && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([m, n]) => inside(i + m, j + n)[0]) ? ink : null;
  if (v > l - w * 1.9 && r < 0.98) return u < -0.1 * r ? cs[0] : u < 0.45 * r ? cs[1] : cs[3];
  return u < -0.62 ? cs[1] : u < -0.5 && v > l * 0.35 ? cs[0] : u < 0.18 ? (v < l * 0.3 && u + v / l > 0.1 ? cs[3] : cs[2]) : u < 0.62 ? cs[3] : cs[4];
}); };
const ICY = ["#ffffff", "#c8f4ff", "#86c9fb", "#5a8fe6", "#4465bd"], ROSY = ["#ffffff", "#ffd3ee", "#f79ad6", "#cf6cc0", "#94499f"], VIOLA = ["#ffffff", "#e0ccff", "#af8ef5", "#825fd8", "#5b43ae"], MINTY = ["#ffffff", "#c9ffee", "#74ecd2", "#3fbdb8", "#2c86a0"];

// Cụm pha lê tối ở góc: [x, nửa rộng, cao, ngả, 0 nếu là khối sáng hơn].
const shards = (list) => { const k = Object.assign(pen(120, 168, 1), { cx: 0, q: corner(), gy: 170 }); for (const [x, w, h, l, c] of list) shard(k, x, w, h, c ? ["#5a50b4", "#41398f", "#2d276c"] : ["#7467cc", "#5046a4", "#352f7c"], l, -2, null); k.q.a = k.q.a.map((c) => (c === INK ? "#181440" : c)); return k.q; };

const night = {
  far() {
    const p = page(), t = THEMES.night.sky, sky = shades(t), at = (y) => sky[clamp(Math.round((256 - y) / 256 * (sky.length - 1)), 0, sky.length - 1)];
    // Cực quang: mỗi cột một chiều cao, chân sáng xanh, lên cao ngả tím rồi tan vào trời.
    const wave = (x) => 168 + 11 * Math.sin(x * 0.019 + 0.4) + 6 * Math.sin(x * 0.047 + 1);
    for (const [base, h, lo, hi, seed, k] of [[(x) => wave(x) + 15 + 6 * Math.sin(x * 0.03 + 2), 38, "#69b4f2", "#6a4fc6", 3, 0.6], [wave, 40, "#86f7d0", "#5b62dc", 8, 0.9]]) for (let x = -CX; x < CX; x++) {
      const b = Math.round(base(x)), top = h * (0.62 + 0.5 * noise(x / 4, 0, seed) + 0.3 * noise(x / 19, 2, seed)), ray = [0.62, 0.8, 1][Math.floor(noise(x / 3, 5, seed) * 3)];
      for (let j = -9; j < top; j++) { const v = Math.floor((Math.max(0, j) / top) * 7) / 7, y = b + j, z = k * ray * (1 - v) ** 0.8 * (j < 0 ? Math.ceil((j + 10) / 3) * 0.24 : 1); if (z > 0.1 && (z > 0.2 || (x + y) % 2)) dot(p, x, y, blend(peek(p, x, y) ?? at(y), blend(lo, hi, v), z)); }
    }
    haze(p, 176, 124, ["#40359a", "#6a56c4", "#a184e6", "#dcb4f3", "#ffd9ee"], 30);
    const far = (cs, k) => fade(cs, "#a184e6", k);
    for (const [x, a, l, w, cs, k] of [[-300, -8, 104, 13, VIOLA, 0.62], [-262, 6, 84, 10, ICY, 0.66], [-226, -4, 116, 14, VIOLA, 0.6], [-196, 9, 74, 9, ROSY, 0.7], [-88, -6, 48, 6, VIOLA, 0.74], [-72, 4, 62, 8, ICY, 0.72], [-54, 10, 42, 5, ROSY, 0.76], [6, -5, 50, 7, VIOLA, 0.74], [24, 5, 66, 8, ROSY, 0.74], [42, 12, 40, 5, ICY, 0.76], [226, -6, 92, 12, ICY, 0.64], [256, 5, 118, 14, VIOLA, 0.6], [296, 8, 88, 11, ROSY, 0.66], [328, -3, 108, 13, VIOLA, 0.6]]) spire(p, x, 112, a, l, w, far(cs, k));
    return mist(p, 168, 124, "#dcb4f3", 0.75, 5, 4);
  },
  mid() {
    const p = page(), ink = "#3a2f86", dim = (cs, k) => fade(cs, "#6d5ac8", k);
    // Vòng cung pha lê bên trái: hai khối nghiêng vào nhau.
    spire(p, -196, 118, 24, 98, 13, dim(VIOLA, 0.16), ink); spire(p, -118, 118, -27, 92, 12, dim(ICY, 0.16), ink); spire(p, -212, 118, -6, 56, 9, dim(ROSY, 0.2), ink); spire(p, -104, 118, 10, 46, 7, dim(VIOLA, 0.2), ink); spire(p, -184, 118, 40, 36, 6, dim(ROSY, 0.2), ink);
    // Vương miện: chùm pha lê xoè như mặt trời mọc sau đài thiên văn.
    for (const [a, l, w, cs] of [[-74, 74, 8, ROSY], [74, 74, 8, MINTY], [-60, 82, 10, VIOLA], [60, 82, 10, ICY], [-45, 88, 11, ROSY], [45, 88, 11, MINTY], [-30, 94, 12, ICY], [30, 94, 12, VIOLA], [-15, 98, 12, VIOLA], [15, 98, 12, ROSY], [0, 104, 13, ICY]]) spire(p, 128, 120, a, l, w, dim(cs, 0.1 + Math.abs(a) * 0.002), ink);
    glow(p, 128, 136, 90, 70, "#fff4ff", 0.55, 1.2, 5);
    const back = (x) => hills([[-340, 160], [-200, 150], [-60, 134], [40, 136], [130, 146], [240, 152], [340, 162]])(x) + wob(x, 3, 26, 5);
    knoll(p, back, ["#c0aaff", "#8f7be8", "#7463d4", "#5e50bd"], 5, 26);
    for (const [x, y, a, l, w, cs] of [[-60, 132, -10, 26, 5, MINTY], [-50, 132, 12, 18, 4, ICY], [36, 134, -8, 30, 5, ROSY], [48, 134, 14, 20, 4, VIOLA], [214, 146, -8, 40, 7, VIOLA], [230, 146, 12, 28, 5, MINTY], [-252, 148, 6, 44, 8, MINTY]]) spire(p, x, y, a, l, w, dim(cs, 0.12), ink);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), sky = night.mid(), top = (x) => hills([[-340, 156], [-220, 148], [-120, 138], [-10, 126], [70, 134], [130, 143], [240, 150], [340, 158]])(x) + wob(x, 21, 30, 2);
    ground(p, top, ["#a595f4", "#6f62cf", "#5c50ba", "#4b42a2", "#3c358a"], 8, [[[-340, 118], [-200, 116], [-90, 112], [0, 98]], [[-20, 86], [70, 108], [190, 116], [340, 126]], [[-340, 66], [-230, 58], [-80, 50], [40, 24]], [[-60, 26], [60, 42], [180, 70], [340, 86]]]);
    // Mặt đất bóng như gương: soi lại pha lê và cực quang phía sau, đứt quãng theo gợn.
    each(p, -CX, CX, 20, 160, (x, y, a) => { const d = top(x) - y; if (!a || d < 2) return null; const r = Math.round(2 * Math.sin(y * 0.9 + noise(x / 9, y / 2, 3) * 3)), c = peek(sky, x + r, top(x) + d * 1.15 - 4), k = clamp(1 - d / 74); if (noise(x / 16, y / 1.3, 12) > 0.68) return null; return c && c !== "#3a2f86" ? blend(a, c, Math.round(k * 5) * 0.1) : d < 60 && noise(x / 30, y / 2, 14) > 0.5 ? blend(a, "#6fe6cf", Math.round(k * 3) * 0.07) : null; });
    pave(p, D, ["#dccfff", "#bfaef8", "#a190ea", "#6656c4"], "#9ff5ee", 3, 10);
    strew(120, 61, top, D, (x, y, v, k) => sprig(p, x, y, [["w"], [".w.", "wcw", ".w."], [".w.", "wcw", ".w."]][v > 0.8 ? k : 0], { w: v > 0.5 ? "#c9f7ff" : "#d9c4ff", c: "#ffffff" }), 1.2);
    for (const [x, y, z, c] of [[-232, 140, 1.5, C.violet], [-262, 144, 2, C.pink], [-300, 146, 2.3, C.teal], [246, 140, 1.5, C.pink], [276, 146, 2, C.violet], [316, 146, 2.4, C.teal], [-212, 84, 1.1, C.violet], [208, 104, 1.3, C.teal]]) stamp(p, DECOR.crystal(z, c), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(12, 15, y < 70 ? 1.2 : 1); shard(k, -2.6, 2, 7, C.teal, -0.8); shard(k, 0.6, 2.6, 13, C.teal, 0.4); stamp(p, k, x, y); }
    return p;
  },
  left: () => shards([[34, 7, 74, 8, 1], [4, 15, 158, 4, 0], [23, 10, 104, 7, 1], [92, 6, 17, 8, 1], [66, 8, 27, 9, 1], [46, 9, 44, 9, 0], [80, 6, 13, 3, 0], [16, 9, 58, -2, 1], [57, 7, 16, -3, 1], [32, 8, 28, 1, 0]]),
  right: () => flipped(shards([[26, 8, 92, 9, 1], [2, 14, 134, 2, 1], [14, 10, 156, 5, 0], [96, 6, 14, 7, 1], [70, 8, 24, 9, 0], [46, 9, 40, 8, 1], [84, 6, 12, -2, 1], [18, 9, 66, 3, 0], [60, 7, 18, -3, 1], [34, 8, 30, 1, 1]])),
};

// Đảo nổi: mặt cỏ, bụng đá nhọn dần. rock: bốn nấc, turf: ba nấc.
const isle = (p, x, y, w, deep, seed, rock, turf, ink) => { const k = pen(w * 2 + 6, deep + 14, 1), gy = deep; k.part((d) => { for (let i = -w; i < w; i++) { const e = 1 - (Math.abs(i + 0.5) / w) ** 1.7, h = deep * e * (0.62 + 0.6 * noise(i / 5, 0, seed)); for (let j = 0; j < h; j++) { const s = noise(i / 4 + Math.floor((j + wob(i, seed, 7, 4)) / 8) * 0.4, 1, seed); d.dot(i, gy - j, pick(rock, s * 0.7 + (i / w) * 0.18 + 0.16)); } } d.ell(0, gy, w, Math.max(3, w * 0.16), (u, v, X, Y) => (v < -0.4 ? turf[0] : v > 0.45 ? turf[2] : turf[1])); }, ink); return stamp(p, k, x, y - gy); };
const TRIO = [[-84, 74], [0, 104], [84, 74]]; // ba ô chơi của hành tinh bí ẩn
const mystery = {
  far() {
    const p = haze(page(), 214, 122, ["#a94aa9", "#dd74b6", "#f7a3c6", "#fdcbd4", "#fff0e2"], 16);
    // Mặt trăng khổng lồ sau cánh cửa, tia sáng toả ra hai bên.
    rays(p, 0, 166, 170, 14, "#fff3e6", 0.4, 0.27);
    each(p, -57, 57, 100, 224, (x, y) => { const u = x / 56, v = (y - 166) / 56, d = Math.hypot(u, v); if (d > 1) return null; const hole = [[-0.62, 0.42, 0.17], [-0.44, 0.76, 0.1], [0.62, 0.5, 0.2], [0.42, 0.82, 0.08], [-0.74, 0, 0.12], [0.8, 0.06, 0.1]].some(([a, b, r]) => Math.hypot(u - a, v - b) < r); return pick(["#fffdf6", "#fff6ea", "#ffece2", "#ffdfe0", "#fbd0dc"], Math.hypot(u + 0.4, v - 0.5) * 0.52 + (hole ? 0.2 : 0)); });
    bank(p, [...puffs(-330, -170, 168, 24, 3), ...puffs(-170, -80, 144, 17, 9), ...puffs(90, 180, 146, 17, 14), ...puffs(180, 340, 170, 25, 21)], ["#fff6ee", "#ffdfe2", "#fcc4d6", "#f3aacb"], 100);
    return mist(p, 160, 120, "#ffe4de", 0.7, 5, 6);
  },
  mid() {
    const p = page(), ink = "#8a4f9c", rock = ["#d9b6ee", "#b98bdc", "#9a6cc8", "#7c51ae"], turf = ["#ffe3ee", "#ffc2da", "#ee93bd"], step = ["#fff6ea", "#ffe0dc", "#d79ccb"];
    const stairs = (x, y, n, dir, sw = 7, sh = 5, wd = 12) => { for (let i = n - 1; i >= 0; i--) { const k = pen(wd + 6, sh + 8, 1); k.part((d) => { d.box(-wd / 2, 0, wd / 2, sh, [step[1], step[2], step[2]]); d.box(-wd / 2, sh, wd / 2, sh + 3, step[0]); }, ink); stamp(p, k, x + dir * i * sw, y + i * sh); } };
    for (const d of [[-128, 172, 38, 34, 3], [132, 178, 34, 32, 5]]) isle(p, ...d, rock, turf, ink); stairs(-128, 174, 7, -1); stairs(118, 180, 6, 1);
    for (const d of [[-70, 158, 13, 14, 7], [76, 200, 11, 12, 8], [-74, 196, 9, 10, 2], [80, 154, 15, 16, 9], [214, 164, 30, 30, 12], [-222, 184, 32, 30, 13]]) isle(p, ...d, rock, turf, ink);
    stairs(222, 166, 8, 1);
    stamp(p, tint(DECOR.tree(0.8, THEMES.mystery.leaf), "#fbb9cf", 0.15), -108, 174); stamp(p, tint(DECOR.tree(0.6, THEMES.mystery.leaf), "#fbb9cf", 0.15), 110, 180); stamp(p, tint(DECOR.mushroom(0.6), "#fbb9cf", 0.15), 80, 155); stamp(p, tint(DECOR.tree(1, THEMES.mystery.leaf), "#fbb9cf", 0.15), -222, 185);
    for (const [x, y] of [[-190, 226], [-168, 240], [-146, 218], [152, 234], [172, 220], [196, 242], [-250, 232], [252, 226]]) { for (let j = y + 6; j <= GY; j++) dot(p, x, j, j % 3 ? "#e9a6dc" : null); stamp(p, DECOR.star(0.5), x, y - 6); }
    return p;
  },
  near() {
    const p = page(), arch = way([[-290, -40], [-214, 6], [-146, 46], [-84, 73], [-44, 94], [0, 105], [44, 94], [84, 73], [146, 46], [214, 6], [290, -40]], TRIO), stem = way([[0, 104, 1.2], [0, 116, 1.3], [0, 130, 1.4]], []), D = (x, y) => Math.min(arch(x, y), stem(x, y)), ink = "#6d3a78", top = (x) => hills([[-340, 146], [-150, 134], [-60, 130], [60, 130], [150, 134], [340, 146]])(x) + wob(x, 21, 30, 2);
    ground(p, top, ["#fff0f4", "#ffd0e0", "#fbb3cf", "#ee95bd", "#d67cb0"], 5, [[[-340, 104], [-150, 98], [-40, 108]], [[40, 108], [150, 100], [340, 108]], [[-200, 60], [-90, 66], [-24, 40]], [[20, 40], [100, 64], [220, 58]]], 0.34);
    pave(p, D, ["#f3e4ff", "#dcc2fb", "#c2a2ee", "#8d68c4"], "#fff0f4", 6, 9);
    // Hồ sao: mặt nước tím giữ lại cả bầu trời đêm, bờ kê đá trắng.
    const pond = (x, y, r = 1) => Math.hypot(x / (50 * r), (y - 38) / (19 * r)) + (noise(x / 11, y / 6, 8) - 0.5) * 0.1, night2 = shades(["#ffc3e4", "#c583e0", "#7a58c8", "#4c3a9e"]);
    each(p, -62, 62, 10, 64, (x, y, a) => { const d = pond(x, y); if (d > 1.16) return a && pond(x, y + 3) < 1.16 ? blend(a, "#8d68c4", 0.45) : null; if (d > 1) { const t = Math.floor((Math.atan2((y - 38) * 2.6, x) / 6.2832 + 0.5) * 26 * 3) % 3; return t === 0 ? "#c2a2ee" : pond(x, y - 2) < 1.02 && y > 38 ? "#c2a2ee" : "#f7ecff"; } if (pond(x, y + 4) > 1) return "#5b3f9e"; const n = noise(x / 13, y / 2, 5); return blend(night2[clamp(shadeAt(x + CX, 58 - y, 42), 0, night2.length - 1)], "#ffe4f4", n > 0.76 ? 0.4 : 0); });
    for (const [x, y, k] of [[-30, 40, 1], [-12, 48, 0], [-4, 32, 2], [14, 42, 1], [30, 36, 0], [26, 47, 0], [-20, 29, 0], [8, 26, 0], [-38, 36, 0]]) sprig(p, x, y, [["w"], [".w.", "wyw", ".w."], ["..w..", "..w..", "wwyww", "..w..", "..w.."]][k], { w: "#ffffff", y: "#fff0a0" });
    const open = (x, y) => pond(x, y) > 1.3 && pond(x, y + 6) > 1.3;
    strew(150, 71, top, D, (x, y, v, k) => open(x, y) && sprig(p, x, y, TUFT[k], { a: "#fff0f6", b: "#c267a0" }), 1.12, TRIO); strew(60, 107, top, D, (x, y, v, k) => open(x, y) && bloom(p, x, y, k, ["#ffffff", C.yellow[0], C.violet[0]][Math.floor(v * 3)], "#a0559a"), 1.3, TRIO);
    // Bậc thềm và cánh cửa ánh sáng.
    for (let i = 0; i < 6; i++) { const y = 116 + i * 5, w = 36 - i * 2; stamp(p, pen(w * 2 + 4, 9, 1).part((d) => d.box(-w, 0, w, 5, ["#e3c3f3", "#c79be4", "#a377cb"]).box(-w, 5, w, 8, "#fff4ea").over((o) => o.poly([[-w * 0.5 - 4, 0], [-w * 0.5, 5], [w * 0.5, 5], [w * 0.5 + 4, 0]], "#fbe3d6").box(-w * 0.5, 5, w * 0.5, 8, "#ffffff")), ink), 0, y); }
    const vault = (r, h) => (n) => r * Math.sqrt(1 - Math.max(0, (n - h) / (1 - h)) ** 2);
    stamp(p, pen(54, 66, 1).part((d) => d.turn(0, 0, 60, vault(24, 0.58), C.violet), ink).part((d) => d.turn(0, 0, 56, vault(20, 0.58), C.yellow), ink).part((d) => d.turn(0, 0, 53, vault(17, 0.58), (u, n) => { const r = Math.hypot(u, (n - 0.4) * 1.7); return r < 0.42 ? "#ffffff" : r < 0.72 ? "#fffbe0" : r < 1 ? "#fff0a0" : "#ffd98a"; }), ink), 0, 146);
    stamp(p, DECOR.star(0.62), 0, 202);
    // Mây hồng cuộn thành bờ ở hai bên, lớp gần đè lớp xa.
    for (const m of [-1, 1]) for (const [x, y, r] of [[212, 136, 22], [202, 116, 19], [196, 96, 19], [190, 76, 18], [184, 56, 18], [176, 36, 18], [166, 16, 18], [150, -2, 17]]) bank(p, puffs(x + 8, 356, y, r, 30 + y, 0.9).map(([a, b, c], i) => (i ? [a * m, b, c] : [(x + 8) * m, y - 2, r * 0.8])), ["#fffaf4", "#ffe6e8", "#fcc9da", "#efa9ca"], y - 26);
    return p;
  },
  left() { const q = corner(), ink = "#3d1c52", a = ["#a565b4", "#844a9c", "#63367f"], b = ["#844a9c", "#6b3b88", "#502b6c"];
    curl(q, [[4, 0], [2, 50], [8, 100], [6, 140]], 14, 6, b, ink, 1); curl(q, [[14, 0], [20, 30], [18, 62]], 11, 5, a, ink, 1); curl(q, [[40, 0], [44, 14], [42, 26]], 8, 4, b, ink, 1);
    for (const [x, y, r] of [[0, 14, 30], [30, 4, 20], [56, 0, 18], [82, -4, 15], [104, -5, 11]]) q.part((o) => o.ell(x, 169 - y, r * 1.2, r, (u, v) => a[Math.hypot(u + 0.3, v + 0.5) < 0.62 ? 0 : Math.hypot(u + 0.2, v + 0.3) < 1 ? 1 : 2]), ink); return q; },
  right() { return flipped(mystery.left()); },
};

/* ---------- Hai Mùa: nửa trái tuyết, nửa phải hoa ---------- */
// Ghép hai tranh: bên trái đường edge(y) lấy a, bên phải lấy b, chỗ giáp loang lổ rộng chừng soft.
const join = (a, b, edge, soft, seed = 1) => { const p = page(); p.a = a.a.map((c, i) => { const x = (i % W) - CX, y = GY - Math.floor(i / W); return (x - edge(y)) / soft + (noise(x / 13, y / 5, seed) - 0.5) * 2 > 0 ? b.a[i] : c; }); return p; };
const igloo = (s, ink) => { const k = pen(44, 24, s), c = ["#ffffff", "#e2ecfd", "#b4c8ee"]; k.part((d) => { d.ell(-3, 0, 17, 21, c).cut((x, y) => y < 0); d.over((o) => { for (const [y, n] of [[5, 0], [10, 1], [15, 0]]) { o.line([[-20, y], [15, y]], 0.8, c[2]); for (let x = -18 + n * 3; x < 14; x += 6) o.box(x, y - 5, x + 0.8, y, c[2]); } }); }, ink); k.part((d) => d.ell(13, 0, 8.4, 11.6, c).cut((x, y) => y < 0), ink).part((d) => d.ell(14, 0, 5, 7.6, (u, v) => (Math.hypot(u, v - 1) < 0.9 ? "#fff3b0" : "#f7b95a")).cut((x, y) => y < 0), ink); return k; };
// Nhà của Mầm: mái là một tán hoa.
const nook = (s, ink) => { const k = pen(46, 42, s); k.part((d) => d.box(9, 22, 13.4, 34, C.stone).box(8.2, 33, 14.2, 35.4, C.stone), ink); k.part((d) => d.turn(0, 0, 20, (t) => 15 - 1.4 * t, C.cream), ink);
  k.part((d) => { for (const [x, y, r, c] of [[-15, 18, 6, 1], [15, 18, 6, 1], [-6, 17.4, 6, 1], [6, 17.4, 6, 1], [-11, 24, 7, 0], [11, 24, 7, 1], [0, 23.6, 7.4, 0], [-5, 30, 6.4, 0], [5.4, 30, 6, 0], [0, 34, 5, 0]]) d.ball(x, y, r, c ? [BLOOM[1], ROSE[0], ROSE[1]] : BLOOM); d.over((o) => { for (const [x, y] of [[-14, 22], [-7, 27], [2, 21], [9, 27], [15, 20], [1, 33], [-2, 16]]) o.ball(x, y, 0.9, "#ffffff"); }); }, ink);
  k.part((d) => d.ell(0, 6, 5.4, 6.4, C.teal).box(-5.4, 0, 5.4, 6, C.teal[1]).over((o) => o.box(-5.4, 0, -3.8, 9, C.teal[0]).box(3.8, 0, 5.4, 9, C.teal[2])).dot(2.4, 6, C.yellow[0], 2), ink); for (const x of [-10.4, 10.4]) k.part((d) => d.box(x - 2.4, 4, x + 2.4, 10, C.yellow[1]).box(x - 2.4, 4, x - 0.2, 10, C.yellow[0]), ink); return k; };
const season = {
  far() {
    const cold = haze(page(), 206, 126, ["#6aa5e0", "#a3cff2", "#d8ecfb", "#f6fbff"]), warm = haze(page(), 206, 126, ["#7fb6ea", "#c3dcf6", "#ffdcea", "#fff2dc"]);
    alps(cold, [[-300, 206, 0.8], [-250, 190], [-60, 158, 0.5], [-110, 178, 0.6], [-10, 152, 0.4], [40, 150, 0.4]], ["#f7fbff", "#d3e5f9", "#aecbee", "#9abbe6"], { cap: 20, seed: 4 });
    alps(cold, [[-330, 226, 0.95], [-206, 222, 1, 0.9], [-268, 200, 0.9], [-150, 196, 0.85, 0.8], [-100, 166, 0.6]], ["#ffffff", "#c2d9f6", "#8fb0e2", "#7296d2"], { cap: 40, seed: 7 }); mist(cold, 172, 130, "#e4f2fd", 0.85, 6, 2);
    sunny(warm, 214, 186, 15, ["#fffbe4", "#fff0c4", "#ffe3cf"]);
    // Rừng anh đào ở xa như những đám mây hồng.
    for (const [y, r, seed, cs] of [[168, 17, 3, ["#ffeef4", "#ffdce9", "#fbcbde", "#f5bdd6"]], [150, 14, 9, ["#ffe0ec", "#ffc8dc", "#f8b3cf", "#eea3c4"]]]) bank(warm, puffs(-60, 350, y, r, seed), cs, 110);
    mist(warm, 156, 124, "#fff0e4", 0.7, 5, 3); return join(cold, warm, () => 10, 60, 6);
  },
  mid() {
    const cold = page(), warm = page(), ink = "#3f5f96", snow = ["#ffffff", "#e9f1fe", "#cfdef7", "#b3c8ee"], leaf = ["#e9f4ff", "#5f9fb4", "#3b7793"];
    const west = (x) => hills([[-340, 190], [-230, 178], [-160, 166], [-90, 150], [-30, 142], [60, 138]])(x) + wob(x, 5, 30, 4), east = (x) => hills([[-60, 138], [40, 142], [90, 150], [170, 166], [250, 172], [340, 184]])(x) + wob(x, 12, 34, 4);
    knoll(cold, west, snow, 3, 40);
    // Sông băng chảy từ núi xuống hồ.
    const flow = spline([[-262, 186, 5], [-226, 172, 7], [-236, 160, 10], [-190, 150, 13], [-120, 143, 17], [-40, 136, 24]], 40); each(cold, -300, 40, 110, 200, (x, y, a) => { if (!a) return null; let d = 9; for (const [i, j, w] of flow) d = Math.min(d, Math.hypot((x - i) / w, (y - j) / (w * 0.42))); return d > 1 ? null : d > 0.82 ? "#ffffff" : noise(x / 14 + y / 3, y / 2, 5) > 0.68 ? "#e6fbff" : noise(x / 3, y / 5, 8) > 0.8 ? "#7cc0e4" : "#a9def3"; });
    firs(cold, west, 60, -340, -40, 8, 19, leaf, 6); stamp(cold, tint(igloo(0.86, ink), "#cfe4fa", 0.08), -122, 146);
    each(warm, -60, 90, 90, 143, (x, y) => (noise(x / 13, y / 1.6, 6) > 0.72 ? "#ffffff" : noise(x / 5, y / 1.4, 9) > 0.82 ? "#ffc1d9" : pick(["#c6f0fb", "#9fdcf6", "#7ec6ef"], (143 - y) / 20)));
    knoll(warm, (x) => (x > 46 ? east(x) : -99), ["#e4f7b4", "#c5e88c", "#a4d674", "#84c068"], 5, 40);
    // Vườn anh đào trên đồi.
    for (const [i, x] of [64, 78, 92, 168, 186, 200, 216, 236, 252, 270, 290, 312, 330, 176, 226, 282].entries()) stamp(warm, tint(DECOR.blossom(0.44 + 0.3 * hash(i, 3)), "#ffe3ea", 0.22), x, east(x) - 2 - (i % 3) * 5);
    return join(cold, warm, () => 0, 10, 6);
  },
  near() {
    const D = way(ROAD), top = (x) => hills([[-340, 160], [-240, 154], [-120, 141], [-20, 128], [60, 134], [120, 152], [240, 153], [340, 162]])(x) + wob(x, 21, 30, 2.4), folds = [[[-340, 124], [-200, 120], [-90, 116], [0, 98]], [[-20, 86], [70, 116], [190, 128], [340, 132]], [[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-60, 26], [60, 44], [180, 74], [340, 92]]];
    const cold = ground(page(), top, ["#ffffff", "#f2f7ff", "#dde8fb", "#c3d3f2", "#a6b9e4"], 2, folds, 0.4), warm = ground(page(), top, ["#e0f6a4", "#c3e97e", "#a5d86a", "#87c457", "#69aa49"], 2, folds);
    road(cold, D, ["#c9d0f0", "#aeb6e2", "#949dd0", "#6c76b0"], "#ffffff", 3); road(warm, D, ["#edc095", "#d9a47a", "#bf8763", "#8c5b48"], "#e0f6a4", 3);
    strew(90, 61, top, D, (x, y, v, k) => sprig(cold, x, y, v > 0.7 ? [["w"], [".w.", "wcw", ".w."], [".w.", "wcw", ".w."]][k] : [["bb"], [".bb.", "b..b"], [".bbb.", "b...b"]][k], { w: "#ffffff", c: "#d8f6ff", b: "#9db3e2" }), 1.2);
    tufts(warm, 240, 31, top, D, "#d8f59a", "#5f9f45"); strew(150, 77, top, D, (x, y, v, k) => bloom(warm, x, y, k, [C.pink[1], "#ffffff", C.pink[0], C.yellow[1], C.violet[0]][Math.floor(v * 5)]), 1.3);
    const p = join(cold, warm, (y) => 4 + (y - 90) * 0.12, 16, 11);
    // Tuyết dày một lớp: mép giáp cỏ có bóng.
    each(p, -80, 90, -9, 150, (x, y, a) => (a && a === peek(warm, x, y) && a !== peek(cold, x, y) && peek(p, x, y + 1) === peek(cold, x, y + 1) && peek(p, x, y + 1) !== peek(warm, x, y + 1) ? "#7d9fc4" : null));
    for (const [x, y, r] of [[-232, 146, 1.2], [-258, 150, 1.5], [-292, 150, 1.8], [-326, 154, 2.1], [-214, 84, 1]]) stamp(p, DECOR.snowpine(r), x, y);
    for (const [x, y, r] of [[246, 148, 1.2], [274, 150, 1.5], [308, 152, 1.9]]) stamp(p, DECOR.blossom(r), x, y); for (const [x, y, r] of [[196, 112, 1.2], [214, 104, 1.5]]) stamp(p, DECOR.bush(r, THEMES.season.leaf), x, y);
    stamp(p, nook(1.32, INK), 138, 142);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [66, 102]]) { const k = pen(8, 14, y < 70 ? 1.2 : 1), c = x < 0; k.part((d) => d.box(-1, 0, 1, 8, C.wood)).part((d) => d.ball(0, 10, 2.8, c ? [C.white[0], "#bfeaff", "#7fbfe8"] : C.pink)); if (c) k.part((d) => d.ell(0, 12.4, 2.4, 1.2, "#ffffff"), null); stamp(p, k, x, y); }
    return p;
  },
  // Cành lá phủ tuyết bên trái, cành anh đào bên phải.
  left() { const q = corner(), a = ["#4d8fae", "#34708f", "#26546f"], b = ["#34708f", "#285a78", "#1e435d"], ink = "#142a45"; leaves(q, a, b, ink, [[[-8, 20], [-2, 110], [26, 166], 13], [[-6, 0], [2, 84], [40, 116], 13, 1], [[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [10, 52], [50, 66], 13], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); return q; },
  right() { const q = corner(), a = ["#8d5a9c", "#6f4384", "#55306b"], b = ["#6f4384", "#583470", "#432757"], ink = "#2b1440"; return flipped(leaves(q, a, b, ink, [[[2, 30], [4, 120], [10, 168], 6], [[8, 10], [16, 90], [44, 134], 6, 1], [[-4, 40], [0, 100], [28, 158], 7, 1], [[2, 40], [14, 84], [46, 92], 8], [[0, -8], [36, 22], [104, 14], 9], [[-6, 10], [12, 60], [38, 74], 10, 1], [[-4, -10], [30, 34], [78, 30], 11, 1]])); },
};

/* ---------- Chuông: thị trấn mái đỏ lúc bình minh ---------- */
// Nhà mái ngói, w nửa rộng, h cao tường, r cao mái. kind: 0 mái đầu hồi, 1 mái ngang có ống khói, 2 tháp mái nhọn.
const villa = (s, { w = 10, h = 13, r = 10, roof = TILE, wall = ["#fff4dc", "#f3d9b4", "#cfa287"], kind = 0, door = C.teal } = {}) => {
  const k = pen(w * 2 + 8, h + r + 8, s), side = (u) => wall[u < -0.6 ? 0 : u > 0.45 ? 2 : 1];
  if (kind === 1) k.part((d) => d.box(w * 0.4, h + r * 0.4, w * 0.4 + 3.4, h + r + 4, wall).box(w * 0.4 - 0.6, h + r + 3, w * 0.4 + 4, h + r + 4.6, roof));
  k.part((d) => d.box(-w, 0, w, h + 1, side).over((o) => { o.box(-w, 0, w, 1.4, wall[2]); for (const [x, y] of [[-0.8, 0.45], [0.35, 0.7], [-0.3, 0.86], [0.6, 0.2]]) o.box(x * w, y * h, x * w + 2.4, y * h + 1, wall[2]); }));
  if (kind === 1) k.part((d) => { d.poly([[-w - 2.4, h], [-w + 1.4, h + r], [w - 1.4, h + r], [w + 2.4, h]], roof[1]); d.over((o) => { for (let j = 2.6, i = 0; j < r; j += 2.8, i++) o.line([[-w - 3, h + j], [w + 3, h + j]], 0.8, (t) => (Math.floor(t * w * 1.1 + i * 0.5) % 2 ? roof[2] : null)); o.box(-w - 3, h + r - 1, w + 3, h + r, roof[0]).box(-w - 3, h, w + 3, h + 1, roof[2]); }); });
  else if (kind === 2) k.part((d) => d.turn(0, h, h + r, (t) => (w + 2) * (1 - t) ** 1.15 + 0.4, (u, t) => (u < -0.3 ? roof[0] : u > 0.35 ? roof[2] : Math.floor(t * r * 0.5) % 2 ? roof[1] : mix(roof[1], roof[2], 0.4)))).part((d) => d.ball(0, h + r + 1, 1.4, GOLD));
  else gable(k, 0, h, w + 2.6, r, roof);
  if (kind === 2) return (win(k, 0, h * 0.62, 1.6, 2.8), win(k, 0, h * 0.24, 1.6, 2.8), k);
  k.part((d) => d.box(-2.4, 0, 2.4, 5, door[1]).ell(0, 5, 2.4, 2.4, door[1]).over((o) => o.box(-2.4, 0, -1, 8, door[0]))); for (const m of [-1, 1]) win(k, m * w * 0.64, h * 0.3, 1.5, 2.8); if (h > 15) for (const m of [-1, 0, 1]) win(k, m * w * 0.6, h * 0.68, 1.5, 2.4); if (!kind) win(k, 0, h + r * 0.22, 1.3, 1.6);
  return k;
};
// Dây cờ tam giác võng xuống giữa hai đầu.
const bunting = (p, [x0, y0], [x1, y1], sag, size = 7, ink = INK) => { const at = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - sag * 4 * t * (1 - t)], n = Math.max(2, Math.round((x1 - x0) / (size * 1.5))); for (let x = x0; x <= x1; x++) dot(p, x, at((x - x0) / (x1 - x0))[1], ink); for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), c = [C.red, C.yellow, C.teal, C.pink][i % 4], w = size / 2; stamp(p, pen(size + 1, size + 1, 1).part((d) => d.poly([[-w, size], [w, size], [0, 0]], (u) => c[u < -0.1 ? 0 : 1]), ink), Math.round(x), Math.round(y) - size - 1); } return p; };
const bellTown = {
  far() {
    const p = haze(page(), 212, 124, ["#8a72cc", "#c58fd6", "#f5afc0", "#ffcfae", "#fff0c9"], 20);
    glow(p, -18, 146, 210, 84, "#fff2c4", 0.6, 1, 10, 1); rays(p, -18, 146, 190, 15, "#fff3cf", 0.34, 0.2); sunny(p, -18, 146, 25, ["#fffdf0", "#fff3c8", "#ffe2ae"]);
    wisps(p, [[-170, 188, 66], [70, 184, 50], [-70, 194, 40], [200, 192, 60], [-280, 176, 60], [290, 178, 50]], ["#ffe9c8", "#e8a0c4"], 5);
    bank(p, [...puffs(-340, -150, 150, 18, 3), ...puffs(130, 340, 150, 18, 12)], ["#fff0dc", "#ffd3c4", "#f3b0c2", "#dd9ac8"], 110);
    // Phố xá xa mờ sau màn sương.
    const row = (n, y, z, c, t, seed) => { for (let i = 0; i < n; i++) { const x = Math.round(lerp(-330, 330, (i + 0.4 * hash(i, seed)) / n)), kind = hash(i, seed + 1) > 0.76 ? 2 : i % 2; if (Math.abs(x + 18) > 40) stamp(p, tint(villa(z, { kind, w: kind === 2 ? 5 : 9, h: kind === 2 ? 26 : 10 + 8 * hash(i, seed + 2), r: kind === 2 ? 15 : 9 }), c, t), x, y + Math.round(Math.abs(x) * 0.05)); } };
    row(26, 132, 0.66, "#f3b6c6", 0.76, 3); mist(p, 164, 126, "#ffe0c0", 0.8, 5, 4); return p;
  },
  mid() {
    const p = page(), ink = "#7b4a78", wall = ["#fff0dc", "#f0cfc0", "#c795a8", "#a87598"];
    // Kênh nước soi nắng dưới cầu.
    each(p, -130, 110, 90, 142, (x, y) => { const s = Math.abs(x + 18) < 9 + (142 - y) * 0.7; return noise(x / 12, y / 1.5, 6) > (s ? 0.42 : 0.72) ? "#fffbe4" : pick(s ? ["#ffeebc", "#ffd9a4"] : ["#f7bfc6", "#dfa0cc", "#b88ad2"], (142 - y) / 20 + (noise(x / 20, y / 3, 8) - 0.5) * 0.6); });
    // Cầu vòm: vòm nào cũng treo một quả chuông.
    const span = 31, x0 = -158, x1 = 121, crown = 156;
    each(p, x0, x1, 134, 167, (x, y) => { const u = ((x - x0) % span) - span / 2, open = Math.abs(u) < 12 && y < crown - 12 + Math.sqrt(Math.max(0, 144 - u * u)); if (open) return null; const e = Math.abs(u) < 13.5 && y < crown - 12 + Math.sqrt(Math.max(0, 182 - u * u)); return y > 165 ? wall[0] : y > 163 ? wall[3] : e ? (u < 0 ? wall[2] : wall[0]) : (y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 4) % 8 === 0) && hash(x >> 2, y >> 1) > 0.45 ? wall[2] : wall[1]; });
    // Lan can, đèn trên trụ và dây cờ kết theo từng nhịp.
    each(p, x0, x1, 168, 172, (x, y) => (y > 170 ? (y > 171 ? wall[0] : wall[2]) : (x - x0) % 4 < 2 ? wall[2] : null));
    for (let i = 0; i < 9; i++) { const x = x0 + span * i; bunting(p, [x, 163], [x + span, 163], 3, 4, "#a4577a"); stamp(p, pen(6, 9, 1).part((d) => d.box(-1, 0, 1, 4, wall[2])).part((d) => d.ball(0, 6, 2.2, C.yellow)), x, 170); }
    for (let i = 0; i < 9; i++) { const x = Math.round(x0 + span * (i + 0.5)), k = pen(18, 17, 1); bell(k, 0, 13, 10.4, [8, -6, 5, -4, 0, 6, -8, 4, -4][i], GOLD, "#8a4b3a"); for (let y = 152; y < crown; y++) dot(p, x, y, ink); stamp(p, k, x, 139); }
    // Hai sườn đồi chen chúc nhà mái đỏ.
    const west = (x) => hills([[-340, 178], [-250, 172], [-180, 158], [-130, 142], [-96, 128], [-80, 90]])(x) + wob(x, 5, 26, 3), east = (x) => hills([[40, 90], [64, 126], [110, 142], [180, 158], [250, 170], [340, 178]])(x) + wob(x, 12, 26, 3), turf = ["#d9e6a8", "#a9cc95", "#7fb08f", "#66958c"];
    for (const [f, a, b, m] of [[west, -340, -82, -1], [east, 44, 340, 1]]) {
      const list = [[322, 1.2, 0], [288, 1.1, 1], [262, 1, 2], [236, 1.05, 0], [208, 0.95, 1], [184, 0.9, 2], [160, 0.86, 0], [136, 0.8, 1]];
      for (const [x, z, kind] of list) stamp(p, tint(villa(z, { kind, w: kind === 2 ? 6 : 10, h: kind === 2 ? 30 : 15, r: kind === 2 ? 17 : 10, roof: x % 4 ? TILE : [C.violet[0], "#8f6fc0", "#65488f"] }), "#f3b6b0", 0.3), m * x, f(m * x) - 1);
      land(p, (x) => (x > a && x < b ? f(x) : -99), (d, x, y) => (d < 1 ? turf[0] : pick(turf, 0.25 + d / 44 + (noise(x / 14, y / 5, 7) - 0.5) * 0.6)));
      firs(p, f, 26, m < 0 ? -330 : 120, m < 0 ? -120 : 330, 9, 17, ["#a4c79a", "#6ea08e", "#547f86"], 6 + m);
      for (const [x, z, kind, dy] of [[304, 1.3, 1, 14], [270, 1.2, 0, 13], [234, 1.1, 1, 12], [202, 1.05, 0, 11], [174, 0.95, 1, 10], [146, 0.9, 0, 9]]) stamp(p, tint(villa(z, { kind, wall: x % 3 ? undefined : ["#ffe3dc", "#f2b8b0", "#c4808c"] }), "#f5bfae", 0.16), m * x, f(m * x) - dy);
    }
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), top = (x) => hills([[-340, 158], [-240, 152], [-120, 139], [-20, 128], [60, 134], [120, 150], [240, 152], [340, 160]])(x) + wob(x, 21, 30, 2), cs = ["#fff4dc", "#f6e0c6", "#e6c8b4", "#cda9a6", "#ad8a9c"], stone = cobble(11, 5, true);
    ground(p, top, cs, 4, [[[-340, 118], [-200, 116], [-90, 110], [0, 98]], [[-20, 26], [70, 40], [190, 66], [340, 84]]], 0.3);
    // Sân lát đá: từng mảng lộ viên, chỗ khác nhẵn cho đỡ rối.
    each(p, -CX, CX, -9, 146, (x, y, a) => { if (!a || a === cs[0] || y > top(x) - 6 || noise(x / 40, y / 15, 23) < 0.36) return null; const [e, id] = stone(x, y), i = cs.indexOf(a); return i < 0 ? null : e < 0.12 ? cs[Math.min(4, i + 1)] : id > 0.72 ? cs[Math.max(1, i - 1)] : null; });
    pave(p, D, ["#f2a78c", "#dc8672", "#c26c62", "#8a4650"], "#fff4dc", 3, 8);
    for (const [x, y, z, o] of [[-196, 141, 1.05, { kind: 1 }], [-232, 144, 1.4, { h: 18 }], [-276, 146, 1.6, { kind: 1, h: 17 }], [-322, 148, 1.8, { h: 19 }], [196, 148, 1.15, { h: 17 }], [236, 148, 1.4, { kind: 1, h: 16 }], [282, 150, 1.6, { h: 19, wall: ["#ffe3dc", "#f2b8b0", "#c4808c"] }], [326, 152, 1.8, { kind: 1, h: 18 }]]) stamp(p, villa(z, o), x, y);
    // Cây cắt tròn trong chậu, rồi cột chuông nhỏ dẫn đường.
    const tub = (z) => pen(16, 24, z).part((d) => d.box(-0.8, 4, 0.8, 12, C.wood)).part((d) => d.ball(0, 15.4, 6.4, ["#b6df8e", "#6fb37a", "#3f7f6c"])).part((d) => d.turn(0, 0, 6, (t) => 3.4 + t, CLAY));
    for (const [x, y, z] of [[-212, 136, 1], [-170, 136, 0.8], [174, 143, 0.8], [216, 142, 1], [-206, 84, 1.2], [208, 104, 1.2], [226, 94, 1.4]]) stamp(p, tub(z), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(12, 18, y < 70 ? 1.2 : 1); k.part((d) => d.box(-3, 0, -1.6, 13, C.wood).box(-3, 12, 4, 13.4, C.wood)); bell(k, 2.4, 11.4, 6.4); stamp(p, k, x, y); }
    bunting(p, [152, 198], [232, 188], 7, 7);
    // Bồ câu nhặt thóc trên sân.
    const dove = new Px(10, 8).put(["..iii.....", ".iwiwi....", "ooiwwiiii.", "..iwwwggwi", "..iwwwwgi.", "...iwwii..", "....oo...."], 0, 0, { w: "#ffffff", g: "#b9c3ea", i: "#5a3f6e", o: C.coral[1] });
    for (const [x, y, m] of [[62, 38, 0], [77, 33, 1], [140, 66, 1], [-164, 88, 0], [-148, 84, 1], [-22, 74, 0], [-120, 26, 0], [96, 14, 0]]) stamp(p, dove, x, y, m);
    return p;
  },
  // Cột sắt uốn cong treo chuông, dưới chân là lá tím.
  left() { const q = corner(), a = ["#8a4a80", "#6b356c", "#4d2656"], b = ["#6b356c", "#532a5c", "#3c1f48"], ink = "#26123a", k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }); curl(q, [[8, 0], [8, 60], [8, 118], [12, 142]], 13, 5, b, ink); bell(k, 38, 128, 27, 5, ["#e6a45c", "#b8703f", "#824338"], ink); k.line([[36, 140], [38, 129]], 2, ink); return leaves(q, a, b, ink, [[[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [10, 46], [44, 62], 12], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  right() { const q = corner(), a = ["#8a4a80", "#6b356c", "#4d2656"], b = ["#6b356c", "#532a5c", "#3c1f48"], ink = "#26123a", k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }); curl(q, [[4, 0], [4, 40], [4, 78], [7, 96]], 11, 4.4, b, ink); bell(k, 30, 84, 20, -5, ["#e6a45c", "#b8703f", "#824338"], ink); k.line([[28, 95], [30, 85]], 2, ink); return flipped(leaves(q, a, b, ink, [[[2, 30], [4, 120], [10, 168], 6], [[-4, 60], [8, 120], [34, 150], 7, 1], [[0, -8], [36, 22], [104, 14], 9], [[-6, 4], [10, 40], [36, 56], 10], [[-4, -10], [30, 34], [78, 30], 11, 1]])); },
};

/* ---------- Vành Đai: vòng trong vòng ---------- */
// Cây vòng, bánh răng và đảo bay dùng chung một bảng đá tím, cát cam, lá xanh ngọc.
const DUSK = "#4f86c4", BED = ["#cfc3ff", "#a48fe6", "#7c69c8", "#594a9e"];
// Dòng bụi sao: đặc ở trên, xuống dưới thì toả ra và thưa dần.
const dustfall = (p, cx, w, y1, y0, seed = 1) => each(p, cx - w * 2.4, cx + w * 2.4, y0, y1, (x, y, a) => { const t = (y1 - y) / (y1 - y0), r = Math.abs(x - cx) / (w * (1 + 1.3 * t * t)); if (r > 1) return null; const v = hash(x, seed + Math.floor((y + hash(x, seed) * 16) / 6)); return v > 0.9 && t > 0.1 ? "#fff0a0" : v < (1 - t * 0.75) * (1.1 - r * r * 0.7) ? (v > 0.5 ? "#ffffff" : v > 0.24 ? "#c5f6f2" : a ? blend(a, "#7fdfe6", 0.7) : "#8ddfea") : null; });
// Bánh răng khổng lồ có các vòng đồng tâm chạm nổi, chôn nửa mình dưới cát.
const wheel = (p, x, y, r, n, q, cs, ink, t = 0) => { const k = pen(r * 2 + 4, r * 2 + 4, 1), Y = r; k.part((d) => { cog(d, 0, Y, r, n, q, cs); d.over((o) => { for (const [e, up] of [[0.82, 1], [0.76, 0], [0.56, 1], [0.5, 0], [0.3, 1]]) o.ell(0, Y, r * e, r * e, (u, v) => { const l = u * 0.6 + v * 0.8, s = Math.floor(noise(u * 4 + 9, v * 4 + 9, n) * 2.4); return up ? (l < 0 ? cs[2] : cs[0]) : s > 1 ? blend(cs[1], cs[2], 0.35) : cs[1]; }); }); }, ink); k.part((d) => d.ball(0, Y, r * 0.17, [cs[2], blend(cs[2], INK, 0.3), blend(cs[2], INK, 0.45)]), ink); if (t) tint(k, DUSK, t); return stamp(p, k, x, y - r); };
const ring = {
  far() {
    const p = page(), sky = shades(THEMES.ring.sky), at = (y) => sky[clamp(Math.round((256 - y) / 256 * (sky.length - 1)), 0, sky.length - 1)];
    // Vành đai của chính hành tinh, nhìn từ mặt đất: vòng trong mỏng hơn vòng ngoài, có khúc chìm trong bóng tối.
    const cos = Math.cos(-0.2), sin = Math.sin(-0.2), bands = [[0, 0.1, "#5fb6e6", 0.7], [0.14, 0.32, "#f79a8c", 0.95], [0.32, 0.46, "#ffc08a", 1], [0.51, 0.55, "#fff3d6", 1], [0.59, 0.78, "#ffd9a8", 1], [0.78, 0.86, "#f58fa8", 0.95], [0.9, 1, "#9a7bea", 0.9]];
    each(p, -CX, CX, 112, 240, (x, y) => { const X = (x + 40) * cos + (y - 70) * sin, Y = (y - 70) * cos - (x + 40) * sin, a = Math.hypot(X / 372, Y / 132), b = Math.hypot(X / 318, Y / 94); if (a > 1 || b < 1) return null; const t = (b - 1) / (b - 1 + 1 - a), band = bands.find(([lo, hi]) => t >= lo && t < hi); if (!band) return null;
      const grain = Math.sin(t * 60) > 0.5 ? 0.14 : 0, dark = clamp(1.5 - Math.abs(X - 205) / 34), k = (band[3] - grain) * (1 - 0.8 * Math.ceil(dark * 4 - bayer(x, y)) / 4); return k > 0.08 ? blend(at(y), band[2], Math.round(k * 10) / 10) : null; });
    // Một hành tinh bạn có vành, và hai mặt trăng.
    const [cx, cy, r] = [-104, 188, 15], hoop2 = (front) => each(p, cx - 40, cx + 40, cy - 20, cy + 20, (x, y) => { const u = (x - cx) * 0.94 + (y - cy) * 0.34, v = (y - cy) * 0.94 - (x - cx) * 0.34, d = Math.hypot(u / 29, v / 7); return d < 1 && d > 0.7 && front === v < 0 ? (d > 0.86 ? "#fff0d0" : "#ffc48f") : null; });
    const orb = (cx, cy, r, cs) => each(p, cx - r, cx + r, cy - r, cy + r, (x, y) => { const u = (x + 0.5 - cx) / r, v = (y - 0.5 - cy) / r; return u * u + v * v > 1 ? null : pick(cs, Math.hypot(u + 0.45, v - 0.5) * 0.6 + (bayer(x, y) - 0.5) * 0.12); });
    hoop2(false); orb(cx, cy, r, ["#ffd9ea", "#f79ac0", "#d56fae", "#9a56a8", "#6a4798"]); hoop2(true); orb(64, 160, 6, ["#fff6e2", "#ffdca8", "#e9a878"]); orb(-214, 214, 8, ["#eafcff", "#a9e3ee", "#5fa9cf"]);
    haze(p, 158, 122, ["#4aa3cf", "#7fd0e4", "#c5f1ec", "#f3fbe6"], 30);
    // Dãy núi đá vòng ở chân trời: những cổng tròn lồng nhau.
    const far = page(), arcs = (x, y, r, t) => { for (const [e, i] of [[1, 1], [0.8, 0], [0.76, 2], [0.56, 0], [0.52, 1], [0.34, 3]]) each(far, x - r, x + r, y, y + r, (i2, j) => (Math.hypot(i2 - x, j - y) < r * e ? blend(BED[Math.min(3, i + (i2 - x > r * e * 0.45 ? 1 : 0))], "#7cc4e4", t) : null)); };
    for (const [x, y, r, t] of [[-300, 118, 62, 0.55], [-120, 116, 40, 0.66], [-14, 118, 30, 0.72], [70, 118, 34, 0.7], [214, 118, 56, 0.6], [310, 118, 66, 0.55]]) arcs(x, y, r, t);
    mist(far, 160, 122, "#c9f1ec", 0.85, 5, 3); return p.draw(far);
  },
  mid() {
    const p = page(), ink = "#2f3f86", turf = [REEF[0], REEF[1], REEF[2]], sand = ["#ffe2b8", "#f7c08e", "#e39e74", "#c57f6c"];
    // Cặp bánh răng cổ xưa ăn khớp nhau sau đồi cát.
    wheel(p, -214, 146, 56, 14, 4, SLATE, ink, 0.12); wheel(p, -134, 140, 32, 8, 12, SAND, ink, 0.14);
    // Đảo bay chở vườn cây vòng, bụi sao rơi từ mép đảo.
    for (const [x, w, y1, y0, s] of [[-22, 6, 181, 130, 3], [222, 7, 186, 140, 5], [64, 3, 200, 158, 8]]) dustfall(p, x, w, y1, y0, s);
    isle(p, -22, 184, 38, 30, 3, BED, turf, ink); isle(p, 226, 190, 36, 34, 12, BED, turf, ink); isle(p, 64, 202, 15, 15, 9, BED, turf, ink); isle(p, 42, 168, 10, 10, 5, BED, turf, ink); isle(p, 178, 208, 10, 11, 2, BED, turf, ink);
    for (const [x, y, z] of [[-40, 185, 0.62], [-6, 185, 0.8], [66, 203, 0.4], [210, 191, 0.7], [240, 191, 0.95]]) stamp(p, tint(DECOR.hooptree(z), DUSK, 0.12), x, y); stamp(p, tint(DECOR.bush(0.7, REEF), DUSK, 0.12), -24, 185); stamp(p, tint(DECOR.bush(0.7, REEF), DUSK, 0.12), 226, 191);
    const back = (x) => hills([[-340, 160], [-230, 150], [-130, 140], [-40, 132], [60, 134], [150, 146], [240, 154], [340, 164]])(x) + wob(x, 3, 34, 5); knoll(p, back, sand, 3, 24);
    for (const [x, z] of [[-66, 0.5], [-52, 0.36], [78, 0.44], [206, 0.6], [-286, 0.7]]) stamp(p, tint(DECOR.rock(z), DUSK, 0.2), x, back(x) - 3);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), top = (x) => hills([[-340, 158], [-240, 152], [-120, 140], [-20, 127], [60, 133], [120, 151], [240, 152], [340, 160]])(x) + wob(x, 21, 30, 2), cs = ["#ffe9c8", "#ffd3a2", "#f8b981", "#e59c6b", "#c97c60"];
    ground(p, top, cs, 6, [[[-340, 122], [-200, 120], [-90, 114], [0, 98]], [[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-20, 32], [60, 44], [180, 72], [340, 90]]], 0.26);
    // Cát cào thành vòng đồng tâm quanh mỗi tảng đá, như vườn thiền.
    const RAKE = [[-162, 110, 64], [-2, 32, 58], [176, 46, 84], [-104, 128, 46], [22, 131, 44], [-240, 96, 56], [-104, 6, 60], [196, 122, 50]];
    each(p, -CX, CX, -9, 158, (x, y, a) => { const i = cs.indexOf(a); if (i < 1) return null; for (const [cx, cy, r] of RAKE) { const f = 0.3 + 0.1 * clamp((130 - cy) / 100), d = Math.hypot(x - cx, (y - cy) / f), step = 5 + (130 - cy) * 0.035; if (d > r || d < step * 1.6) continue; const w = (d + wob(x + y, cx, 20, 1.6)) / step % 1; return w < 0.26 ? cs[Math.min(4, i + 1)] : w < 0.52 ? cs[i - 1] : null; } return null; });
    pave(p, D, ["#d3c6ff", "#b09cec", "#9280d6", "#5d4ca4"], "#ffe9c8", 5, 9);
    for (const [x, y, z] of [[-236, 142, 1.3], [-268, 146, 1.7], [-310, 148, 2.1], [246, 144, 1.3], [280, 148, 1.8], [322, 150, 2.1]]) stamp(p, DECOR.hooptree(z), x, y);
    for (const [x, y, z] of [[-206, 88, 1.3], [-222, 80, 1], [204, 110, 1.1], [220, 102, 1.4]]) stamp(p, DECOR.bush(z, REEF), x, y); for (const [x, y, z, i] of [[176, 44, 1.1, 0], [192, 40, 0.7, 1], [-104, 6, 0.9, 1], [-240, 94, 0.8, 0]]) stamp(p, DECOR.rock(z, i), x, y);
    strew(70, 61, top, D, (x, y, v, k) => sprig(p, x, y, v > 0.5 ? [["w"], [".w.", "wcw", ".w."], [".w.", "wcw", ".w."]][k] : TUFT[k], v > 0.5 ? { w: "#fff6d8", c: "#ffffff" } : { a: REEF[0], b: REEF[2] }), 1.2);
    // Cọc dẫn đường: mỗi cọc đội một cái vòng.
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [4, 104], [66, 102]]) { const k = pen(12, 18, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 8, SLATE)).part((d) => d.ball(0, 12, 4.4, GOLD).cut((a, b) => Math.hypot(a, b - 12) < 2.2)); stamp(p, k, x, y); }
    return p;
  },
  // Góc bánh răng đá sẫm và lá san hô.
  left() { const q = corner(), a = ["#2f86a0", "#23688a", "#1b4d70"], b = ["#23688a", "#1c5075", "#163c5e"], ink = "#111d45", cs = ["#6a5cc0", "#4f439e", "#392f7c"], k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }); curl(q, [[4, 0], [4, 60], [4, 116], [7, 140]], 13, 5.4, b, ink); k.part((d) => cog(d, -4, 62, 44, 12, 8, cs), ink).part((d) => d.ball(-4, 62, 17, cs), ink).part((d) => d.ball(-4, 62, 7, "#221c55"), ink); return leaves(q, a, b, ink, [[[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [10, 36], [44, 50], 11], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  right() { const q = corner(), a = ["#2f86a0", "#23688a", "#1b4d70"], b = ["#23688a", "#1c5075", "#163c5e"], ink = "#111d45"; curl(q, [[0, 0], [2, 60], [2, 118], [4, 146]], 13, 5, b, ink); curl(q, [[12, 0], [16, 40], [16, 74], [18, 88]], 14, 5.6, a, ink); return flipped(leaves(q, a, b, ink, [[[-6, 4], [6, 44], [40, 62], 11], [[0, -8], [40, 24], [108, 12], 9], [[-4, -10], [30, 30], [80, 30], 11, 1]])); },
};

/* ---------- Vườn Sao: sao mọc thành luống ---------- */
// Cây sao ba cỡ, cỡ lớn có viền.
const STARLING = [["..s..", ".sls.", "..g..", ".gg.."], ["...s...", "..sls..", "ssllsss", ".sslss.", ".ss.ss.", "...g...", ".gggg..", "...ggg."], null], sprout = [0.86, 1].map((r) => pen(14, 18, 1).part((d) => d.box(-0.8, 0, 0.8, 7, C.green[1]).ell(-3, 3, 3, 1.6, C.green).ell(3, 4, 3, 1.6, C.green)).part((d) => starlet(d, 0, 11 * r + 0.6, 6.4 * r)));
const starling = (p, x, y, k, v) => (k === 2 ? stamp(p, sprout[v > 0.5 ? 1 : 0], x, y) : sprig(p, x, y, STARLING[k], { s: C.yellow[1], l: C.yellow[0], g: C.green[2] }));
// Thửa ruộng: luống chạy về điểm tụ (vx, 196). in(x, y) là hình thửa, gap: khoảng cách hai luống, hoa mọc trên lưng luống.
const plot = (p, box, inside, vx, gap, [hi, main, lo, deep], grow, seed = 1) => {
  const u = (x, y) => ((x - vx) * 100) / (196 - y) / gap, edge = (x, y) => inside(x + wob(y, seed, 7, 2), y + wob(x, seed + 4, 16, 2));
  each(p, ...box, (x, y, a) => { if (!a) return null; if (!edge(x, y)) return edge(x, y + 1) || edge(x, y + 2) ? "#f2f8b0" : null; const f = u(x, y) - Math.floor(u(x, y)); if (!edge(x, y + 2)) return deep; return f < 0.16 ? deep : f < 0.34 ? lo : f < 0.56 ? (noise(x / 3, y / 2, seed) > 0.7 ? main : hi) : f < 0.84 ? main : lo; });
  if (!grow) return p; const list = [];
  for (let j = 0; j < 60; j++) { const y = 192 - 128 * 1.1 ** -j * 1.6; if (y < box[2] || y > box[3]) continue; for (let i = -40; i < 40; i++) { const x = vx + ((i + 0.52) * gap * (196 - y)) / 100; if (x > box[0] && x < box[1] && inside(x, y - 1) && inside(x, y + 3)) list.push([Math.round(x), Math.round(y), hash(i, j + seed)]); } }
  for (const [x, y, v] of list.sort((a, b) => b[1] - a[1])) grow(p, x, y, y > 108 ? 0 : y > 66 ? 1 : 2, v); return p;
};
const SOIL = ["#c98a5a", "#a96a48", "#8c5139", "#6b3b30"], quad = (P) => { const q = P.map(([x, y]) => [x, y]); return (x, y) => { let odd = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; } return odd; }; };
const boxOf = (P) => [Math.min(...P.map((q) => q[0])) - 3, Math.max(...P.map((q) => q[0])) + 3, Math.min(...P.map((q) => q[1])) - 3, Math.max(...P.map((q) => q[1])) + 3];
// Hàng rào gỗ thấp đi qua các điểm.
const fence = (p, P, s = 1) => { const at = spline(P, 40), step = 11 * s; for (const h of [3.4, 7]) for (const [x, y] of at) for (let j = 0; j < 4; j++) dot(p, x, y + h * s + j - 1, j === 0 || j === 3 ? INK : j === 2 ? C.wood[0] : C.wood[1]); let run = step; for (let i = 1; i < at.length; i++) { run += Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]); if (run < step) continue; run = 0; stamp(p, pen(4, 11, s).part((d) => d.box(-1.3, 0, 1.3, 9, C.wood).box(-0.6, 9, 0.6, 10, C.wood[0])), at[i][0], at[i][1]); } return p; };
// Giàn bí: khung gỗ phủ lá, quả treo lủng lẳng.
const arbor = (s) => { const k = pen(50, 36, s); for (const x of [-20, -6.6, 6.6, 20]) k.part((d) => d.box(x - 1.2, 0, x + 1.2, 25, C.wood)); k.part((d) => d.box(-23, 23, 23, 26, C.wood)); for (const [x, y, r, c] of [[-13.4, 14, 3.6, GOURD], [0, 12.4, 4.2, GOURD], [13.4, 15, 3.4, ["#e6f08a", "#a9cc4c", "#6f9a3c"]]]) { k.line([[x, 23], [x, y + r]], 1, C.green[2]); k.part((d) => d.ball(x, y, r, c).ball(x, y + r * 0.9, r * 0.6, c)); }
  return k.part((d) => { for (let i = 0; i < 13; i++) d.ell(-22 + i * 3.7, 27 + (i % 3) * 1.8, 3.8, 3, i % 2 ? C.green : ["#c9ef86", "#74c24e", "#3f8f42"]); d.ell(-22, 21, 2.4, 3, C.green).ell(22, 20, 2.4, 3.6, C.green); d.over((o) => { for (const [x, y] of [[-16, 29], [-4, 31], [9, 28], [18, 30]]) o.ball(x, y, 1.2, C.yellow[1]); }); }); };
const garden = {
  far() {
    const p = haze(page(), 214, 124, ["#5fae6d", "#93cd78", "#d3ea8c", "#f8f2a8", "#fffbe0"], 18), [cx, cy] = [-46, 160];
    glow(p, cx, cy, 230, 96, "#fffbd0", 0.6, 1, 10, 1); rays(p, cx, cy, 210, 16, "#fff9c4", 0.4, 0.3); sunny(p, cx, cy, 23, ["#fffef0", "#fff6bc", "#ffe98e"]);
    bank(p, [...puffs(-340, -190, 166, 18, 3), ...puffs(100, 200, 152, 13, 9), ...puffs(200, 340, 168, 19, 12)], ["#fffef0", "#fdf6c4", "#e9eda4", "#cfe093"], 110);
    knoll(p, (x) => hills([[-340, 160], [-200, 152], [-80, 140], [30, 143], [150, 154], [340, 162]])(x) + wob(x, 4, 40, 6), ["#eef3a4", "#d8e88f", "#c0da84", "#a9cc80"], 4, 26); return mist(p, 156, 124, "#fbf6b8", 0.6, 5, 3);
  },
  mid() {
    const p = page(), ink = "#4d6b3c", t = "#e9efa0";
    // Đồi khảm: mỗi thửa một màu, luống chạy một hướng, bờ cây ngăn ở giữa.
    const quilt = (top, a, b, seed, fog) => { const cell = cobble(34, seed), paint = [["#dcef84", "#c2df66"], ["#ffe27a", "#f2c44c"], ["#c0895c", "#a26c49"], ["#a9d763", "#8cc254"], ["#ffd0a0", "#efa869"]]; land(p, (x) => (x > a && x < b ? top(x) : -99), (d, x, y) => { if (d < 1) return blend("#f4f7b0", t, fog); const [e, id] = cell(x * 0.62, y - top(x) + 128), [c0, c1] = paint[Math.floor(id * 4.99)], q = hash(id * 91, seed) * 3.14, s = Math.floor((x * Math.cos(q) + (y - top(x)) * 2.2 * Math.sin(q)) / 3); return blend(e < 0.13 ? (e < 0.06 ? "#4f8b47" : "#6fa952") : s % 2 ? c0 : c1, t, fog + clamp(0.3 - d / 90)); }); };
    const back = (x) => hills([[-340, 178], [-250, 172], [-150, 156], [-60, 141], [30, 138], [120, 150], [220, 166], [340, 176]])(x) + wob(x, 5, 40, 4); quilt(back, -341, 341, 5, 0.3);
    firs(p, back, 26, -340, -120, 6, 11, ["#a8cc78", "#7eb068", "#62995f"], 4); firs(p, back, 26, 110, 340, 6, 11, ["#a8cc78", "#7eb068", "#62995f"], 8);
    // Cây sao cổ thụ: vòm lá vàng xanh treo đầy sao chín.
    const k = pen(120, 96, 0.86), leaf = ["#e4f28a", "#9fd257", "#5fa648", "#3d7f42"];
    k.part((d) => { d.line([[-3, 26], [-20, 44], [-32, 52]], 6, C.wood[1]).line([[3, 28], [18, 42], [32, 50]], 6, C.wood[2]).turn((q) => Math.sin(q * 3) * 1.6, 0, 48, (q) => 6 + 9 * (1 - q) ** 4, C.wood).over((o) => { for (const [x, a, b] of [[-3, 4, 24], [1.4, 10, 34], [4.6, 3, 18]]) o.line([[x * 1.6, a], [x, b]], 1, C.wood[2]); }); }, ink);
    k.part((d) => { const list = [[-34, 50, 14], [34, 49, 14], [-14, 46, 13], [14, 46, 13], [-40, 62, 13], [40, 61, 13], [-24, 62, 15], [22, 62, 15], [0, 60, 15], [-26, 76, 13], [25, 76, 13], [-2, 78, 15]]; for (const [x, y, r] of list) d.ball(x, y, r, leaf[y < 52 ? 2 : 1]).ell(x - r * 0.12, y + r * 0.22, r * 0.86, r * 0.74, y < 52 ? leaf[1] : blend(leaf[0], leaf[1], 0.45)).ell(x - r * 0.3, y + r * 0.42, r * 0.46, r * 0.36, y < 52 ? blend(leaf[0], leaf[1], 0.6) : leaf[0]); d.over((o) => { for (let i = 0; i < 46; i++) o.box((hash(i, 1) - 0.5) * 96, 36 + hash(i, 2) * 52, (hash(i, 1) - 0.5) * 96 + 2, 37 + hash(i, 2) * 52, leaf[i % 2 ? 2 : 0]); }); }, ink);
    for (const [x, y, r, n] of [[-36, 46, 5, 6], [-20, 58, 5.6, 0], [-4, 44, 5, 7], [14, 58, 5.4, 0], [35, 45, 5, 7], [-32, 72, 5, 0], [4, 74, 6, 0], [28, 72, 5, 0], [-44, 58, 4.4, 0], [44, 59, 4.4, 0], [18, 40, 4.6, 6]]) { if (n) k.line([[x, y + r], [x, y + r + n]], 1, ink); k.part((d) => starlet(d, x, y, r), "#a8652a"); }
    stamp(p, tint(k, t, 0.12), -196, 140);
    // Nông trại nhỏ trên sườn đồi.
    for (const [x, z, name] of [[-86, 0.46, "greenhouse"], [-62, 0.4, "greenhouse"], [-20, 0.5, "windmill"], [214, 0.62, "windmill"]]) stamp(p, tint(DECOR[name](z), t, 0.2), x, back(x) - 3);
    return p;
  },
  near() {
    const p = page(), D = way(ROAD), top = (x) => hills([[-340, 158], [-240, 152], [-120, 140], [-20, 127], [60, 133], [120, 151], [240, 153], [340, 161]])(x) + wob(x, 21, 30, 2);
    ground(p, top, ["#eef9a4", "#cfe974", "#b4dc55", "#93c445", "#74aa3e"], 6, [[[-340, 70], [-230, 60], [-80, 52], [40, 22]], [[-60, 26], [60, 44], [180, 74], [340, 92]]], 0.4);
    const fields = [[[[-330, 86], [-330, 132], [-206, 132], [-128, 118], [-150, 88], [-196, 78]], -40, 13, 3], [[[-88, -12], [-74, 52], [10, 52], [26, -12]], -32, 14, 5], [[[88, 4], [98, 66], [150, 88], [330, 96], [330, 4]], 40, 14, 7], [[[-16, 112], [-10, 126], [62, 129], [78, 114], [40, 104]], 30, 11, 9]];
    for (const [P, vx, gap, seed] of fields) plot(p, boxOf(P), quad(P), vx, gap, SOIL, null, seed);
    road(p, D, ["#f6dca0", "#e6c07e", "#cfa066", "#9a6c48"], "#eef9a4", 3);
    const clear = (x, y) => D(x, y) > 1.15 && !STONES.some(([a, b]) => Math.abs(x - a) < 30 && y < b + 6 && y > b - 26) && !STONES.some(([a, b]) => Math.abs(x - a + 37) < 15 && Math.abs(y - b + 8) < 9);
    const grown = page(); // bản nháp: chỉ lấy chỗ mọc cây, luống đã vẽ ở trên
    for (const [P, vx, gap, seed] of fields) plot(grown, boxOf(P), (x, y) => quad(P)(x, y) && clear(x, y), vx, gap, SOIL, (_, x, y, k, v) => v > 0.12 && starling(p, x, y, k, v), seed);
    const grass = (x, y) => fields.every(([P]) => !quad(P)(x - 5, y + 3) && !quad(P)(x + 5, y - 2));
    strew(200, 31, top, D, (x, y, v, k) => grass(x, y) && sprig(p, x, y, TUFT[k], { a: "#eefaa0", b: "#6f9c38" }), 1.12); strew(70, 77, top, D, (x, y, v, k) => grass(x, y) && bloom(p, x, y, k, ["#ffffff", C.pink[1], C.coral[0]][Math.floor(v * 3)]), 1.35);
    fence(p, [[-330, 134], [-206, 135], [-122, 121]], 1); fence(p, [[92, 68], [150, 91], [240, 98], [330, 99]], 1);
    stamp(p, arbor(1), 66, 130);
    for (const [x, y, z] of [[-232, 142, 1.2], [-258, 146, 1.6], [-296, 146, 1.9], [246, 148, 1.3], [276, 150, 1.7], [312, 152, 2]]) stamp(p, DECOR.sunstar(z), x, y);
    for (const [x, y, z] of [[196, 116, 0.9], [216, 110, 1.2], [-222, 72, 0.9]]) stamp(p, DECOR.pumpkin(z), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [66, 102]]) { const k = pen(12, 16, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 8, C.wood)).part((d) => starlet(d, 0, 10.6, 5)); stamp(p, k, x, y); }
    return p;
  },
  // Dây leo cuộn vòi và lá to của giàn bí.
  left() { const q = corner(), a = ["#5c9440", "#437a3c", "#2f5f38"], b = ["#437a3c", "#336538", "#254d32"], ink = "#17341f"; curl(q, [[2, 0], [4, 60], [6, 116], [9, 140]], 13, 4.6, b, ink); return leaves(q, a, b, ink, [[[2, 60], [16, 96], [48, 100], 10, 1], [[0, 0], [2, 84], [34, 128], 12], [[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [10, 42], [48, 58], 12], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  right() { const q = corner(), a = ["#5c9440", "#437a3c", "#2f5f38"], b = ["#437a3c", "#336538", "#254d32"], ink = "#17341f"; curl(q, [[4, 0], [6, 40], [8, 84], [10, 108]], 13, 4.6, b, ink); return flipped(leaves(q, a, b, ink, [[[-4, 40], [0, 110], [16, 164], 8], [[-4, 30], [10, 70], [42, 84], 9, 1], [[0, -8], [36, 22], [104, 14], 9], [[-6, 4], [12, 46], [38, 60], 10], [[-4, -10], [30, 34], [78, 30], 11, 1]])); },
};

/* ---------- Mây Trôi: đảo mây nổi giữa trời bình minh, cầu ván nối đảo này sang đảo kia ---------- */
// Như way nhưng nhớ thêm quãng đường đã đi, để lát ván ngang lối.
const plank = (y) => 4 + Math.max(0, 130 - y) * 0.04; // tấm ván ở gần thì rộng hơn
const track = (list, stones = STONES, flat = 0.46, bow = 25) => { const pts = []; let run = 0; spline(list, 110).forEach(([x, y, w = 1], i, l) => { if (i) run += Math.hypot(x - l[i - 1][0], (y - l[i - 1][1]) * 1.6) / plank(y); pts.push([x, y, wide(y) * w, run]); }); pts.forEach((q, i) => { const [a, b] = [pts[Math.max(0, i - 4)], pts[Math.min(pts.length - 1, i + 4)]], u = b[0] - a[0], v = (b[1] - a[1]) * 1.6, m = Math.hypot(u, v) || 1; q.push(u / m, v / m); }); const road = [...pts]; for (const [x, y] of stones) { const c = road.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a)); pts.push([x, y - 1, bow, c[3], c[4], c[5]]); }
  const D = new Float32Array(W * H).fill(9), N = new Float32Array(W * H).fill(9), R = new Float32Array(W * H); for (const [x, y, w, run, u, v] of pts) each({ a: D }, x - w * 1.6, x + w * 1.6, y - w * flat * 1.6, y + w * flat * 1.6, (i, j) => { const n = (GY - j) * W + i + CX, e = Math.hypot(i - x, (j - y) * 1.6), d = Math.hypot((i - x) / w, (j - y) / (w * flat)); if (d < D[n]) D[n] = d; if (d < 1.4 && e < N[n] * 40) { N[n] = e / 40; R[n] = run + ((i - x) * u + (j - y) * 1.6 * v) / plank(y); } });
  const at = (A, no) => (x, y) => (Math.abs(x) >= CX || y > GY || y <= GY - H ? no : A[(GY - Math.round(y)) * W + Math.round(x) + CX]); return { D: at(D, 9), run: at(R, 0), pts: road }; };
// Cầu ván: tấm ván ngang lối, mép gần dày mấy pixel, bóng đổ xuống dưới. cs: [sáng, chính, tối, cạnh, khe].
const boards = (p, { D, run }, [hi, main, lo, side, gap], shade, seed = 1) => { const on = (x, y) => D(x, y) < 1, thick = (y) => (y < 60 ? 5 : y < 95 ? 4 : 3); return each(p, -CX, CX, -9, 175, (x, y, a) => {
  if (!a) return null; if (on(x, y)) { const L = plank(y), s = run(x, y), id = hash(Math.floor(s), seed), f = s - Math.floor(s); return !on(x, y - 1) || !on(x, y + 1) ? (on(x, y - 1) ? hi : lo) : f < 1.3 / L ? gap : id > 0.68 ? hi : id < 0.26 ? lo : noise(x / 5, y / 1.4, seed) > 0.78 ? lo : main; }
  const t = thick(y); for (let j = 1; j <= t; j++) if (on(x, y + j)) return j === t ? gap : (x + 999) % 7 === 0 ? gap : side; for (let j = t + 1; j < t + 7; j++) if (on(x - 2, y + j)) return blend(a, shade, j < t + 4 ? 0.5 : 0.28); return null; }); };
// Đảo mây: mặt trên phẳng viền gợn, bụng là các búi mây rủ xuống. w: nửa bề ngang, f: độ dẹt, deep: bụng dày bao nhiêu.
const SKYTOP = ["#ffffff", "#fbf6ff", "#efe7fd", "#dfd2f8"], SKYLOW = ["#f3dcf4", "#d9bdf0", "#b79be2", "#9379cd", "#7862ba"];
const drifter = (p, cx, cy, w, { f = 0.32, deep = w * 0.34, seed = 1, top = SKYTOP, low = SKYLOW, n = Math.max(5, Math.round(w / 9)) } = {}) => {
  for (const [row, k, drop] of [[0, 0.66, 1], [1, 0.98, 0.42]]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1 + (hash(i, seed + row) - 0.5) * 0.12, r = (w / n) * (1.25 + 0.5 * hash(i, seed + 3 + row)) * (row ? 1 : 1.15), x = cx + t * w * k, y = cy - w * f * Math.sqrt(Math.max(0, 1 - t * t)) * k * 0.9 - deep * drop * Math.sqrt(Math.max(0, 1 - t * t)) + r * 0.3;
    each(p, x - r * 1.2, x + r * 1.2, y - r, y + r, (a, b) => { const u = (a - x) / (r * 1.15), v = (b - y) / r, d = u * u + v * v; return d > 1 ? null : pick(low, 0.42 - 0.3 * v + 0.16 * u + (row ? 0 : 0.2) + (d > 0.8 && v < 0 ? 0.14 : 0)); }); }
  return each(p, cx - w * 1.1, cx + w * 1.1, cy - w * f * 1.2, cy + w * f * 1.2, (x, y) => { const u = (x - cx) / w, v = (y - cy) / (w * f), a = Math.atan2(v, u), r = Math.hypot(u, v) / (0.95 + 0.07 * Math.abs(Math.sin(a * n * 0.62 + seed))); if (r > 1) return null; const z = 60 / (190 - y), g = noise((x * z) / 15 + seed * 7, z * 22, seed); return r > 0.93 ? (v > 0 ? top[2] : top[0]) : pick(top, 0.1 + g * 0.72 + (v < -0.4 ? 0 : 0.06) + (r > 0.8 && v < 0 ? -0.2 : 0)); });
};
// Khinh khí cầu đã nhổ neo: bỏ cái cọc ở đáy hình.
const aloft = (s) => { const q = DECOR.balloon(s, 0), cut = Math.ceil(6 * s) + 1, o = new Px(q.w, q.h - cut); return o.draw(q); };
// Nhà gỗ nhỏ mái tròn đội mây.
const cote = (s, ink, roof = LILAC) => { const k = pen(24, 26, s); k.part((d) => d.box(-7, 0, 7, 11, ["#fff6e6", "#f0dcd6", "#c7a4c0"]), ink).part((d) => d.box(-2, 0, 2, 6, C.teal), ink); k.part((d) => d.turn(0, 10, 22, (t) => 9.6 * (1 - t) ** 0.7 + 0.5, (u, t) => roof[u < -0.3 ? 0 : u > 0.34 ? 2 : 1]), ink).part((d) => fluff(d, [[-8, 10.6, 2.4], [-2.8, 10, 2.6], [2.8, 10, 2.6], [8, 10.6, 2.4]]), ink); return k.part((d) => d.ball(0, 23, 1.4, GOLD), ink); };
const cloud = {
  far() {
    const p = haze(page(), 218, 122, ["#8d7fdc", "#c79fe8", "#f3b9dd", "#ffd4cd", "#fff1dc"], 22), [cx, cy] = [34, 150];
    glow(p, cx, cy, 240, 100, "#fff2cf", 0.6, 1, 10, 1); rays(p, cx, cy, 220, 17, "#fff6dc", 0.36, 0.1); sunny(p, cx, cy, 21, ["#fffef4", "#fff4cc", "#ffe6b8"]);
    wisps(p, [[-120, 206, 60], [120, 200, 66], [-240, 190, 60], [250, 212, 50], [-20, 188, 36]], ["#fff0e0", "#eeb0dc"], 9);
    // Những tháp mây ở chân trời: búi to ở dưới, búi nhỏ chồng lên cao.
    const tower = (x, y, w, h, seed, cs) => { const list = []; for (let i = 0; i < 6; i++) { const t = i / 5, n = i < 2 ? 3 : i < 4 ? 2 : 1, r = w * (0.44 - 0.22 * t); for (let j = 0; j < n; j++) list.push([x + (n > 1 ? (j / (n - 1) - 0.5) * 2 : 0) * w * 0.62 * (1 - t * 0.5) + (hash(i, j + seed) - 0.5) * w * 0.3, y + h * t, r * (0.85 + 0.3 * hash(j, i + seed))]); } bank(p, list.sort((a, b) => b[1] - a[1]), cs, 104); };
    const pale = ["#fff6ea", "#ffe3df", "#f8c9dc", "#e8b3de"], rosy = ["#fff3ee", "#ffd6de", "#f2b5da", "#d79fdf"];
    for (const [x, y, w, h, s] of [[-196, 128, 40, 74, 3], [-60, 126, 26, 38, 8], [118, 126, 30, 48, 5], [292, 130, 44, 72, 9], [-330, 128, 44, 60, 12]]) tower(x, y, w, h, s, pale); mist(p, 178, 126, "#ffe9da", 0.7, 5, 2);
    for (const [x, y, w, h, s] of [[-262, 122, 46, 62, 4], [222, 122, 44, 56, 7], [-128, 120, 28, 30, 2], [66, 118, 26, 20, 6]]) tower(x, y, w, h, s, rosy); mist(p, 158, 122, "#ffdfe0", 0.75, 5, 5);
    for (const [x, y, z] of [[-10, 196, 0.42], [92, 182, 0.34]]) stamp(p, tint(aloft(z), "#fbc9d8", 0.42), x, y); return p;
  },
  mid() {
    const p = page(), ink = "#7c5fae", pale = (k, t = 0.16) => tint(k, "#f6c4dd", t), whale = page();
    // Cá voi mây ngủ gật, trên lưng là cả một xóm nhỏ.
    const flesh = ["#ffffff", "#fdf0f8", "#ead6f6", "#cdb4ec"]; for (const [x, y, r] of [[-190, 214, 8.5], [-166, 215, 8], [-177, 206, 7], [-168, 196, 9.5], [-156, 188, 13], [-141, 183, 17], [-122, 180, 22], [-100, 179, 26], [-54, 178, 24], [-77, 179, 27]]) each(whale, x - r * 1.3, x + r * 1.3, y - r, y + r, (i, j, a) => { const u = (i - x) / (r * 1.25), v = (j - y) / r; return u * u + v * v > 1 ? null : pick(flesh, 0.4 - 0.36 * v + 0.1 * u + (bayer(i, j) - 0.5) * 0.06); });
    each(whale, -150, -20, 148, 172, (x, y, a) => { const belly = 168 - ((x + 66) / 40) ** 2 * 3.4, d = belly - y; return a && d > 0 ? (d < 1 ? "#cdb4ec" : Math.floor(d) % 5 === 4 ? "#e2a6cf" : d > 10 ? "#f7c5dc" : "#ffdfe8") : null; });
    const line = (pts, c, w = 1) => { for (const [x, y] of spline(pts, 30)) for (let i = 0; i < w; i++) dot(whale, x, y + i, c); };
    line([[-50, 184], [-46, 181.4], [-41, 181.4], [-37, 184]], "#5a3f86", 2); line([[-58, 170], [-46, 169], [-36, 171.4], [-30, 176]], "#8a62ae", 2); for (const [x, y] of [[-52, 175], [-33, 178]]) stamp(whale, pen(10, 6, 1).ell(0, 2, 3.4, 1.8, "#ff9fc0"), x, y);
    whale.outline(ink); p.draw(whale);
    stamp(p, pen(34, 24, 1).part((d) => tilt(d, 0, 12, 14, 6, 34, (u, v) => (v > 0.2 ? "#ffffff" : v > -0.4 ? "#ead6f6" : "#c9b0ea")), ink), -96, 144);
    for (const [x, y, z, r] of [[-112, 202, 0.86, BLUSH], [-84, 204, 1.05, LILAC], [-58, 201, 0.72, TILE]]) stamp(p, pale(cote(z, ink, r)), x, y); stamp(p, pale(DECOR.cloudtree(0.56)), -132, 199); bunting(p, [-112, 218], [-84, 228], 5, 5, ink); bunting(p, [-84, 228], [-58, 214], 5, 5, ink);
    // Vòi nước phun ra những giọt sao.
    for (const [x, y, n] of [[-40, 206, 0], [-41, 211, 1], [-46, 216, 0], [-35, 217, 1], [-51, 212, 0], [-30, 212, 0], [-41, 221, 0]]) sprig(p, x, y, n ? [".w.", "wcw", ".w."] : ["cc", "cc"], { w: "#ffffff", c: "#a9d6ff" });
    // Đảo nhỏ ở hai bên và khinh khí cầu.
    const hang = (x, y, w, seed) => { const q = page(); drifter(q, x, y, w, { seed, deep: w * 0.5, f: 0.24 }); q.outline(ink); p.draw(pale(q, 0.12)); };
    hang(214, 178, 36, 4); hang(72, 172, 21, 7); hang(-252, 172, 38, 9); hang(296, 200, 26, 3); hang(16, 160, 12, 5);
    for (const [x, y, z, r] of [[198, 182, 0.9, BLUSH], [226, 180, 1.1, TILE], [-262, 176, 1.1, LILAC], [72, 174, 0.74, BLUSH]]) stamp(p, pale(cote(z, ink, r)), x, y); for (const [x, y, z] of [[-234, 173, 0.7], [300, 201, 0.7], [246, 178, 0.5], [286, 200, 0.5]]) stamp(p, pale(DECOR.cloudtree(z)), x, y);
    for (const [x, y, z, t] of [[40, 192, 0.86, 0.12], [268, 222, 0.7, 0.2], [-214, 218, 0.72, 0.2]]) stamp(p, tint(aloft(z), "#f6c4dd", t), x, y);
    return p;
  },
  near() {
    const p = page(), way0 = track(ROAD), D = way0.D, ink = "#6a4a86", deep = shades(["#ffe2cf", "#ffc6d2", "#e9a9e0", "#b795ea", "#8c86e4", "#7277d6"]);
    // Khoảng trời bên dưới các đảo, có mây mỏng lững lờ.
    each(p, -CX, CX, -9, 146, (x, y) => (y > 138 + wob(x, 3, 30, 5) ? null : deep[clamp(shadeAt(x + CX, 140 - Math.min(140, y), 146), 0, deep.length - 1)]));
    bank(p, puffs(-350, 350, 136, 7, 11, 0.9), ["#fff6ee", "#ffe1e2", "#f7c6df", "#e3b1e2"], 128);
    wisps(p, [[-60, 122, 50], [4, 90, 36], [-250, 100, 50], [110, 38, 54], [-90, 48, 44], [160, 70, 40], [-140, 14, 50], [60, 8, 40], [30, 112, 30]], ["#ffe4ee", "#c9a6ec"], 13);
    // Đảo xa trước, đảo gần sau. Bốn đảo giữa đỡ bốn ô chơi.
    const ISLES = [[-250, 136, 96, 5], [250, 134, 92, 8], [16, 129, 34, 2], [160, 126, 82, 3], [-44, 102, 50, 6], [-166, 74, 98, 4], [262, 78, 74, 12], [54, 67, 60, 7], [-262, 14, 116, 9], [-34, 22, 72, 10], [222, 18, 122, 11]], tops = [];
    for (const [x, y, w, s] of ISLES) { const q = page(); drifter(q, x, y, w, { seed: s, f: w > 90 ? 0.28 : 0.34 }); p.draw(q); tops.push((i, j) => Math.hypot((i - x) / w, (j - y) / (w * (w > 90 ? 0.28 : 0.34)))); }
    boards(p, way0, ["#f0c48e", "#d9a066", "#bf8450", "#8f5a38", "#6d4030"], "#8f79cf", 3);
    // Cọc và dây thừng dọc mép xa của cầu.
    const post = []; let next = 0; way0.pts.forEach(([x, y, w, run], i, l) => { if (run < next || y < -6 || y > 138) return; next = run + 3.6; const [a, b] = l[Math.min(i + 9, l.length - 5)], m = Math.atan2(b - y, a - x), px = x - Math.sin(m) * w * 0.98, py = y + Math.cos(m) * w * 0.5; if (!STONES.some(([u, v]) => Math.hypot(px - u, (py - v) * 1.7) < 30)) post.push([Math.round(px), Math.round(py), run]); });
    for (let i = 1; i < post.length; i++) { const [a, b, r] = post[i - 1], [c, d, e] = post[i]; if (e - r > 5) continue; for (let k = 0; k <= 30; k++) { const t = k / 30; dot(p, lerp(a, c, t), lerp(b, d, t) + 8 - 10 * t * (1 - t), "#fff3da"); dot(p, lerp(a, c, t), lerp(b, d, t) + 7 - 10 * t * (1 - t), "#a9744e"); } }
    for (const [x, y] of post) stamp(p, pen(4, 11, y < 70 ? 1.1 : 0.9).part((d) => d.box(-1, 0, 1, 9, C.wood)), x, y);
    // Lọn mây xoắn và hoa nhỏ mọc trên mặt đảo.
    const free = (x, y) => D(x, y) > 1.25 && tops.some((t) => t(x, y) < 0.8), top = () => 140;
    strew(210, 31, top, D, (x, y, v, k) => free(x, y) && free(x, y + 6) && sprig(p, x, y, v > 0.5 ? [["hh.", ".s."], [".hh.", "h..s", ".ss."], ["..hh..", ".h..s.", "s.ss.s", ".s..s.", "..ss.."]][k] : [["ss"], ["ss..ss", ".ss..."], [".sss..", "s...sss"]][k], { h: "#ffffff", s: "#c5b2ee" }), 1.25);
    strew(90, 77, top, D, (x, y, v, k) => free(x, y) && bloom(p, x, y, k, [C.pink[1], C.yellow[0], "#a9c8ff"][Math.floor(v * 3)], "#8f79cf"), 1.4);
    for (const [x, y, z] of [[-232, 140, 1.2], [-264, 142, 1.6], [-306, 144, 1.9], [240, 142, 1.3], [272, 144, 1.7], [310, 146, 2]]) stamp(p, DECOR.cloudtree(z), x, y);
    return p;
  },
  // Cột buồm sẫm có đèn bão và dây cờ, dưới chân là mây tím.
  left() { const q = corner(), a = ["#8a68b8", "#6b4c9c", "#4e367d"], ink = "#291a4c", k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }); k.part((d) => d.box(4, 0, 13, 164, ["#8a5f94", "#6a4579", "#4b2f5c"]), ink).part((d) => d.box(2, 160, 15, 165, a), ink); k.part((d) => d.box(8, 136, 46, 142, ["#8a5f94", "#6a4579", "#4b2f5c"]), ink).line([[12, 118], [30, 136]], 4, "#4b2f5c"); k.line([[40, 136], [40, 126]], 2, ink); k.part((d) => d.box(33, 106, 47, 122, ["#ffd98a", "#e89a5a", "#a65a56"]).box(36, 108, 40, 120, "#fff0b8"), ink).part((d) => d.box(31, 121, 49, 125, a).box(31, 103, 49, 107, a), ink); for (const y of [40, 58, 76, 94]) k.part((d) => d.box(3, y, 14, y + 3, ["#c9a4c8", "#a883b0", "#7d5a8c"]), ink);
    for (const [x, y, r] of [[0, 12, 30], [32, 2, 21], [60, -3, 18], [86, -5, 14], [106, -7, 11]]) q.part((o) => o.ell(x, 169 - y, r * 1.2, r, (u, v) => a[Math.hypot(u + 0.3, v + 0.5) < 0.6 ? 0 : Math.hypot(u + 0.2, v + 0.3) < 1 ? 1 : 2]), ink); return q; },
  right() { const q = corner(), a = ["#8a68b8", "#6b4c9c", "#4e367d"], ink = "#291a4c", k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }); k.part((d) => d.box(12, 0, 19, 118, ["#8a5f94", "#6a4579", "#4b2f5c"]), ink);
    for (let i = 0; i < 4; i++) { const t = i * 1.5708 + 0.42, at = (r, e) => [15.5 + Math.cos(t) * r - Math.sin(t) * e, 118 + Math.sin(t) * r + Math.cos(t) * e], c = [["#c77ab4", "#9a5596", "#6f3b78"], ["#7f7ad2", "#5a55ae", "#413c86"]][i % 2]; k.part((d) => d.poly([at(0, -2), at(36, -2), at(30, 24), at(16, 20), at(0, 5)], c[1]).over((o) => o.poly([at(-2, -4), at(40, -4), at(33, 12), at(12, 6)], c[0])), ink); } k.part((d) => d.ball(15.5, 118, 6, ["#ffd98a", "#e89a5a", "#a65a56"]), ink);
    for (const [x, y, r] of [[0, 12, 28], [30, 2, 20], [56, -3, 17], [80, -5, 14], [100, -7, 11]]) q.part((o) => o.ell(x, 169 - y, r * 1.2, r, (u, v) => a[Math.hypot(u + 0.3, v + 0.5) < 0.6 ? 0 : Math.hypot(u + 0.2, v + 0.3) < 1 ? 1 : 2]), ink); return flipped(q); },
};

/* ---------- Hải Đăng: vịnh nhỏ lúc mặt trời chạm nước ---------- */
const BRINE = ["#ffd3a0", "#e8bfa0", "#a9cdb4", "#6cc3bb", "#45aeb4", "#34a0ae", "#2c8ea5", "#277d9a", "#246e91"], SUNX = -26;
// Một điểm trên mặt nước: xa thì ngả màu trời chiều, gần thì xanh sâu, có gợn sáng và vệt nắng dưới mặt trời.
const brine = (x, y, seed = 1) => { const n = noise(x / (10 + (143 - y) * 0.16), y / (1.3 + (143 - y) * 0.012), seed), lane = Math.abs(x - SUNX) < 10 + (143 - y) * 0.34 + 14 * noise(x / 9, y / 1.5, seed + 4) - 7; if (lane && n > 0.4 + (143 - y) * 0.0035) return n > 0.62 ? "#fff3cf" : "#ffd9a0"; const c = pick(BRINE, clamp((144 - y) / 122) ** 0.62 + (noise(x / 40, y / 5, seed + 2) - 0.5) * 0.13); return n > 0.7 ? blend(c, "#d6fff2", n > 0.8 ? 0.6 : 0.36) : n < 0.2 ? blend(c, "#1c4c78", 0.2) : c; };
// Chim biển bay xa: hai nét cánh.
const gulls = (p, list, c, lo) => { for (const [x, y, k] of list) sprig(p, x, y, [["a.a", ".b."], ["aa.aa", "..b.."], ["aa...aa", "..aba..", "...b..."]][k], { a: c, b: lo }); return p; };
// Dây đèn võng giữa hai cột, bóng nào cũng có quầng sáng nhỏ.
const festoon = (p, [x0, y0], [x1, y1], sag, ink, gap = 9) => { const at = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - sag * 4 * t * (1 - t)], n = Math.max(2, Math.round(Math.abs(x1 - x0) / gap)); for (let i = 0; i <= 200; i++) dot(p, ...at(i / 200), ink); for (let i = 1; i < n; i++) { const [x, y] = at(i / n).map(Math.round); glow(p, x, y - 3, 6, 6, "#ffe9a0", 0.5, 1, 3); for (const [a, b, c] of [[0, -1, ink], [-1, -2, "#ffc84a"], [0, -2, "#fff3b8"], [1, -2, "#ffc84a"], [-1, -3, "#ffb23c"], [0, -3, "#ffe07a"], [1, -3, "#ffb23c"], [0, -4, "#f0983a"]]) dot(p, x + a, y + b, c); } return p; };
// Nhà chài đứng trên cọc.
const shack = (s, ink, roof = C.teal, wall = C.cream, tall = 11) => { const k = pen(28, 34, s); for (const x of [-7, 0, 7]) k.part((d) => d.box(x - 1, 0, x + 1, 8, C.wood[2]), ink); k.part((d) => d.box(-11, 6.4, 11, 8.6, C.wood), ink); k.part((d) => d.box(-8, 8, 8, 8 + tall, (u) => wall[u < -0.6 ? 0 : u > 0.45 ? 2 : 1]), ink); gable(k, 0, 7.4 + tall, 10.4, 8.6, roof); for (const x of [-4, 4]) k.part((d) => d.box(x - 1.7, 11.4, x + 1.7, 15.4, C.yellow[1]).box(x - 1.7, 11.4, x - 0.2, 15.4, C.yellow[0]), ink); return k; };
const beacon = {
  far() {
    const p = haze(page(), 214, 122, ["#2c6a9b", "#5f9fb6", "#eda596", "#ffc58f", "#ffeac2"], 20), cy = 148;
    glow(p, SUNX, cy, 250, 96, "#ffe2a6", 0.62, 1, 10, 1); rays(p, SUNX, cy, 210, 15, "#fff0c4", 0.32, 0.25); sunny(p, SUNX, cy, 27, ["#fffbe6", "#fff0b8", "#ffd992"]);
    wisps(p, [[-150, 196, 70], [70, 204, 60], [180, 186, 66], [-250, 178, 64], [-60, 184, 36], [280, 206, 50], [30, 176, 44], [-330, 202, 40]], ["#ffe6b4", "#e98f8c"], 7);
    bank(p, [...puffs(-340, -210, 148, 15, 3), ...puffs(210, 340, 150, 16, 12)], ["#ffe3bd", "#f9b9a2", "#e594a0", "#c884a8"], 116);
    // Những dải đảo mờ, trên một mũi đất có ngọn đèn biển của ai đó.
    const isles = (y, c, seed, amp) => land(p, (x) => { const n = noise(x / 52, 1, seed) - 0.5; return n < 0 ? y - 30 : y - 4 + amp * soft(Math.min(1, n * 2.6)) + wob(x, seed, 7, 2); }, (d) => (d < 1 ? blend(c, "#ffffff", 0.3) : c)); isles(144, "#e6a9a0", 5, 20); isles(143, "#bf8fa8", 9, 13);
    gulls(p, [[-92, 178, 1], [-78, 186, 0], [-106, 188, 0], [62, 168, 1], [78, 174, 0], [174, 210, 1]], "#7c5a86", "#5e4272"); return p;
  },
  mid() {
    const p = page(), ink = "#54477a", crag = ["#f3c4ae", "#c79bae", "#9280a8", "#696693"], turf = ["#cfe6a4", "#92c593", "#639f8c"];
    each(p, -CX, CX, 80, 143, (x, y) => brine(x, y, 6)); for (let x = -CX; x < CX; x++) if (noise(x / 20, 3, 5) > 0.35) dot(p, x, 143, "#ffe8bd");
    // Vòm đá khổng lồ sóng khoét, trên lưng có nhà và cọ.
    const rocks = page(), crown = (x) => hills([[-300, 120], [-282, 168], [-252, 186], [-196, 194], [-150, 188], [-124, 172], [-108, 142], [-104, 100]])(x) + wob(x, 4, 14, 5), hole = (x, y) => Math.hypot((x + 188 + wob(y, 3, 12, 6)) / 29, (y - 120) / 50) < 1;
    cliff(rocks, -298, -104, (x) => crown(x) - 3, () => 118, crag, 5); each(rocks, -298, -104, 112, 200, (x, y, a) => { if (a && hole(x, y)) rocks.a[(GY - y) * W + x + CX] = null; else if (a && hole(x + 3, y - 3)) return "#5f5f8f"; else if (a && hole(x - 3, y - 2)) return "#f8d2b4"; return null; });
    land(rocks, (x) => (x > -292 && x < -110 ? crown(x) : -99), (d, x, y) => (d > 6 + wob(x, 6, 5, 6) || (hole(x, y) && d > 3) ? null : d < 1 ? turf[0] : d < 4 ? turf[1] : turf[2])); rocks.outline(ink); p.draw(rocks);
    // Hai cột đá lẻ, chân đá có bọt sóng.
    const stack = (cx, w, h, seed) => { const q = page(), top = (x) => 124 + h * (1 - Math.abs((x - cx) / w) ** 2.6) + wob(x, seed, 8, 4); cliff(q, cx - w, cx + w, top, () => 120, crag, seed); land(q, (x) => (Math.abs(x - cx) < w - 2 ? top(x) + 1 : -99), (d, x) => (d > 4 + wob(x, seed, 5, 4) ? null : d < 1 ? turf[0] : turf[1])); p.draw(q.outline(ink)); }; stack(-88, 9, 34, 3); stack(-72, 5, 14, 8); stack(80, 6, 16, 6);
    for (const [x0, x1] of [[-302, -214], [-160, -100], [-100, -64], [72, 90]]) bank(p, puffs(x0, x1, 119, 2.6, x0, 0.9), ["#ffffff", "#ffffff", "#d9f7ee", "#a8dcd4"], 116);
    for (const [x, z, r] of [[-232, 0.9, TILE], [-206, 1.1, C.teal], [-178, 0.86, BLUSH]]) stamp(p, tint(villa(z, { w: 8, h: 11, r: 9, roof: r, kind: x === -206 ? 1 : 0 }), "#f4b8a0", 0.2), x, crown(x) - 4); for (const [x, z] of [[-256, 0.72], [-154, 0.66], [-142, 0.5]]) stamp(p, tint(DECOR.palm(z), "#f4b8a0", 0.2), x, crown(x) - 4);
    // Xóm chài bên phải và cầu tàu mắc đèn.
    const shore = (x) => hills([[84, 116], [130, 138], [200, 152], [270, 166], [340, 176]])(x) + wob(x, 12, 24, 3); land(p, (x) => (x > 92 ? shore(x) : -99), (d, x, y) => (d < 1 ? turf[0] : pick([...turf, "#4f8a86"], 0.2 + d / 50 + (noise(x / 14, y / 5, 7) - 0.5) * 0.6)));
    for (const [x, z, r, w] of [[322, 1.2, TILE], [286, 1.1, C.teal, ["#ffe3dc", "#f2b8b0", "#c4808c"]], [252, 1.05, TILE], [222, 0.95, C.violet]]) stamp(p, tint(villa(z, { roof: r, wall: w, kind: x % 4 ? 1 : 0, h: 14 }), "#f4b8a0", 0.16), x, shore(x) - 6);
    for (const [x, z, r] of [[196, 0.92, C.teal], [92, 0.8, TILE]]) stamp(p, tint(shack(z, ink, r), "#f4b8a0", 0.14), x, x > 150 ? 144 : 125); for (const [x, y] of [[-126, 168], [-88, 157]]) stamp(p, pen(4, 14, 1).part((d) => d.box(-1, 0, 1, 12, C.wood), ink), x, y); festoon(p, [-126, 179], [-88, 168], 5, ink, 7); festoon(p, [222, 178], [286, 192], 6, ink); festoon(p, [286, 192], [336, 190], 5, ink);
    for (const [x, y, z, t] of [[-46, 134, 0.42, 0.34]]) stamp(p, tint(DECOR.sailboat(z), "#f4b8a0", t), x, y);
    return gulls(p, [[-116, 206, 2], [-60, 194, 1], [186, 200, 2], [206, 208, 1]], "#ffffff", "#8a78a8");
  },
  near() {
    const p = page(), D = way(ROAD), moss = ["#d0f2ae", "#a3dc9a", "#7ec78c", "#5bab83", "#418c79"], top = (x) => hills([[-340, 150], [-220, 146], [-130, 134], [-80, 122], [-30, 119], [30, 100], [66, 104], [96, 132], [140, 147], [230, 146], [340, 152]])(x) + wob(x, 21, 26, 3);
    ground(p, top, moss, 5, [[[-340, 118], [-200, 116], [-100, 108]], [[-340, 70], [-230, 60], [-140, 48]], [[90, 108], [190, 122], [340, 128]]], 0.42);
    // Vịnh trước mặt và lạch nước bên phải, bờ nước lượn không đều.
    const bay = [[4, 6, 96, 36], [62, -6, 84, 32], [266, 54, 142, 31], [206, 62, 62, 17]], wet = (x, y) => bay.some(([a, b, u, v]) => Math.hypot((x - a) / u, (y - b) / v) + (noise(x / 19, y / 14, 4) - 0.5) * 0.3 < 1), crag = ["#b4bfe2", "#8391bd", "#626fa2", "#4a5688"];
    each(p, -170, CX, -9, 110, (x, y, a) => {
      if (!a) return null; const w = wet(x, y);
      if (!w) { for (let j = 1; j < 12; j++) if (wet(x, y + j)) return j < 3 ? "#e0b48a" : j < 9 + wob(x, 7, 7, 5) ? (noise(x / 7, y / 2, 8) > 0.68 ? "#fff0cc" : "#fbdcab") : "#e4c48e"; for (const j of [-3, 3]) if (wet(x + j, y)) return "#fbdcab"; return null; }
      const wall = 6 + Math.round(noise(x / 6, 2, 3) * 5); for (let j = 1; j <= wall + 3; j++) if (!wet(x, y + j)) return j > wall ? (noise(x / 4, y, 9) > 0.3 ? "#f4fff8" : "#a9e4da") : j === 1 ? moss[4] : pick(crag, noise(x / 4 + Math.floor((y + wob(x, 5, 8, 6)) / 4) * 0.4, 0, 6) * 0.8 + j * 0.03); 
      for (let j = 1; j < 6; j++) if (!wet(x, y - j)) return j < 2 || (j === 4 && noise(x / 6, 1, 5) > 0.4) ? "#f4fff8" : "#93d9d0";
      return brine(x, y - 6, 3);
    });
    // Lối đi lát đá cát, hai bên có đèn.
    pave(p, D, ["#fff0cf", "#f4d5a6", "#dfb388", "#a87a68"], "#d0f2ae", 4, 9);
    const dry = (x, y) => !wet(x, y) && !wet(x, y + 12) && !wet(x, y + 6) && !wet(x, y - 3) && !wet(x - 6, y) && !wet(x + 6, y);
    strew(230, 31, top, D, (x, y, v, k) => dry(x, y) && sprig(p, x, y, TUFT[k], { a: "#d6f5b0", b: "#3f8a74" }), 1.12); strew(70, 77, top, D, (x, y, v, k) => dry(x, y) && bloom(p, x, y, k, ["#ffffff", C.coral[0], C.yellow[0]][Math.floor(v * 3)], "#2f7a68"), 1.35);
    const crop = (x, y, list) => { const k = pen(44, 26, 1); for (const [a, w, h, c] of list) k.part((d) => d.poly([[a - w, 0], [a - w * 0.94, h * 0.5], [a - w * 0.5, h * 0.94], [a + w * 0.2, h], [a + w * 0.8, h * 0.66], [a + w, 0]], crag[1]).over((o) => { o.poly([[a - w, 0], [a - w, h], [a - w * 0.1, h + 1], [a - w * 0.4, h * 0.45], [a - w * 0.5, 0]], crag[0]).poly([[a + w * 0.3, 0], [a + w * 0.4, h * 0.6], [a + w, h], [a + w + 1, 0]], crag[2]); if (c) o.ell(a - w * 0.1, h, w * 0.86, h * 0.26, moss[1]).ell(a - w * 0.3, h, w * 0.5, h * 0.16, moss[0]); })); stamp(p, k, x, y); };
    crop(-104, 14, [[7, 6, 8, 0], [-3, 9, 14, 1]]); crop(118, 14, [[-8, 6, 8, 1], [3, 9, 13, 1]]); crop(222, 96, [[-9, 6, 7, 0], [1, 9, 13, 1]]); crop(-196, 122, [[8, 6, 7, 0], [-2, 9, 12, 1]]);
    // Mấy hòn đá nhô giữa nước, sao biển trên bãi cát.
    for (const [x, y, w] of [[44, 14, 9], [61, 8, 6], [-46, 10, 8], [262, 46, 11], [282, 41, 7], [170, 60, 7]]) { const k = pen(w * 2 + 6, w + 4, 1); k.part((d) => d.ell(0, 1, w, w * 0.66, (u, v) => crag[v < -0.45 ? 0 : u > 0.4 ? 2 : 1]).cut((a, b) => b < 0).over((o) => o.ell(-w * 0.1, w * 0.62, w * 0.7, w * 0.16, moss[2]))); stamp(p, k, x, y); bank(p, puffs(x - w - 2, x + w + 2, y - 1, 1.8, x, 0.9), ["#ffffff", "#e9fff6", "#b5ebe2"], y - 2); }
    for (const [x, y] of [[-112, 38], [72, 44], [160, 92]]) stamp(p, pen(12, 11, 1).part((d) => starlet(d, 0, 4.4, 4.6, C.coral)), x, y);
    for (const [x, y, z] of [[-236, 140, 1.3], [-270, 142, 1.7], [-314, 144, 2], [250, 142, 1.3], [282, 144, 1.7], [322, 146, 2]]) stamp(p, DECOR.palm(z), x, y, x > 0); for (const [x, y, z] of [[-206, 88, 1.3], [-222, 80, 1], [204, 116, 1.1]]) stamp(p, DECOR.bush(z, THEMES.beacon.leaf), x, y);
    for (const [x, y] of [[-208, 34], [-170, 60], [-90, 100], [-2, 102], [74, 98]]) { const k = pen(10, 18, y < 70 ? 1.2 : 1); k.part((d) => d.box(-1, 0, 1, 9, C.wood)).part((d) => d.ell(0, 11.6, 2.8, 3.2, C.yellow)).part((d) => d.box(-3, 14, 3, 15.6, C.coral)); stamp(p, k, x, y); glow(p, x, y + 12, 13, 12, "#fff0b0", 0.42, 1.2, 4); }
    return p;
  },
  // Hai cọc gỗ buộc thừng, một bạn hải âu đậu trên đầu cọc.
  left() { const q = corner(), a = ["#2c7a86", "#1f5f74", "#174960"], b = ["#1f5f74", "#184b64", "#123850"], ink = "#0f1f3f", wood = ["#7a6184", "#584668", "#3e314f"], k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 });
    for (const [x, w, h] of [[8, 9, 132], [32, 8, 92]]) { k.part((d) => d.turn(x, 0, h, () => w, (u, t) => wood[u < -0.4 ? 0 : u > 0.35 ? 2 : 1]).ell(x, h, w, 3, wood[0]), ink); for (const y of [h - 26, h - 21, h - 16]) k.part((d) => d.line([[x - w - 1, y + 1], [x, y - 1], [x + w, y + 1]], 4, "#b98f7c"), ink); }
    k.part((d) => d.line([[17, 112], [22, 92], [28, 86], [31, 74]], 3, "#b98f7c"), ink);
    k.part((d) => d.ell(30, 101, 13, 8, ["#f4f0ff", "#c9c4e8", "#8f8cc0"]).poly([[14, 104], [22, 108], [24, 98]], "#5c5a92"), ink).part((d) => d.ball(41, 111, 7, ["#f4f0ff", "#d5d0f0", "#9d99cc"]), ink).part((d) => d.poly([[46, 113], [52, 109.6], [46, 108.4]], "#f0983a"), ink).dot(42, 113, ink, 2); k.line([[22, 103], [32, 98], [37, 102]], 2, "#8f8cc0");
    return leaves(q, a, b, ink, [[[0, -8], [40, 24], [112, 12], 9], [[-6, -6], [12, 34], [48, 46], 12], [[-4, -10], [30, 30], [84, 26], 11, 1], [[-12, -10], [4, 24], [34, 28], 11]]); },
  // Bánh lái tàu cũ dựng bên bãi cọ.
  right() { const q = corner(), a = ["#2c7a86", "#1f5f74", "#174960"], b = ["#1f5f74", "#184b64", "#123850"], ink = "#0f1f3f", wood = ["#9a6f78", "#6f4d64", "#4b3550"], k = Object.assign(pen(120, 168, 1), { cx: 0, q, gy: 170 }), X = 2, Y = 70;
    k.part((d) => { for (let i = 0; i < 8; i++) { const t = i * 0.7854 + 0.2, at = (r) => [X + Math.cos(t) * r, Y + Math.sin(t) * r]; d.line([at(6), at(47)], 4, wood[1]).ball(...at(47), 4, wood); } }, ink); k.part((d) => d.ball(X, Y, 37, (u, v) => wood[u * 0.5 + v < -0.3 ? 0 : u * 0.5 + v > 0.5 ? 2 : 1]).cut((x, y) => Math.hypot(x - X, y - Y) < 28), ink).part((d) => d.ball(X, Y, 10, wood), ink).part((d) => d.ball(X, Y, 4, ["#ffd98a", "#e8a04a", "#a8663a"]), ink);
    return flipped(leaves(q, a, b, ink, [[[-4, 90], [6, 140], [34, 160], 8], [[-4, 100], [20, 134], [52, 132], 7, 1], [[0, -8], [36, 22], [104, 14], 9], [[-6, 4], [10, 30], [38, 42], 10], [[-4, -10], [30, 34], [78, 30], 11, 1]])); },
};

/* ================= ghi file ================= */
const SHOTS = fileURLToPath(new URL("../../../.e2e-shots/", import.meta.url)), OUT = fileURLToPath(new URL("../../../assets/pixel/land/", import.meta.url)), PARTS = ["far", "mid", "near", "left", "right"];
export function compose(id, art, w = 456, h = 256) {
  const p = new Px(w, h), t = THEMES[id], c = shades(t.sky), mid = Math.round(w / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.a[y * w + x] = c[shadeAt(x, y, h)];
  for (let i = 0; i < 70; i++) p.set(hash(i, 1) * w, hash(i, 2) ** 1.5 * h * 0.8, "#ffffff");
  const over = (q, x, y) => q && p.draw(q, Math.round(x), Math.round(y));
  for (const k of PARTS.slice(0, 3)) over(art[k], mid - CX, h - GY);
  const shade = (x, y, r) => { const b = Math.max(1, Math.round(r * 0.34)); for (let j = -b; j <= b; j++) { const n = Math.round(r * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); for (let i = -n; i < n; i++) { const a = p.get(x + i, y + j); if (a) p.set(x + i, y + j, mix(a, "#261850", 0.3)); } } };
  const things = LANDS[id].props.map(([name, x, y, s]) => ({ y, go: () => { const q = DECOR[name](s, ...(t.leaf && ["tree", "pine", "bush"].includes(name) ? [t.leaf] : [])); shade(mid + x, h - y, Math.round(q.w * 0.42)); over(q, mid + x - q.w / 2, h - y - q.h + 1); } }));
  for (const [i, [x, y]] of (id === "mystery" ? TRIO : STONES).entries()) things.push({ y: y - 9, go: () => { const q = STOPS[id]([2, 1, 0, 0][i]); shade(mid + x, h - y + 8, 20); over(q, mid + x - q.w / 2, h - y + 9 - q.h); } });
  things.sort((a, b) => b.y - a.y).forEach((o) => o.go());
  const out = Math.max(0, Math.round((456 - w) * 0.35)); // màn hình hẹp: kéo khung lá ra ngoài để không che ô chơi
  over(art.left, -out, h - 170); over(art.right, w - 120 + out, h - 170);
  return p;
}
const argv = process.argv.slice(2), sheet = argv.includes("--sheet"), size = argv.find((a) => a.startsWith("--size="))?.slice(7), ids = argv.filter((a) => !a.startsWith("--")), ALL = { meadow, hill, forest, night, season, bell: bellTown, ring, garden, cloud, beacon, mystery };
for (const id of ids.length ? ids : Object.keys(ALL)) {
  const art = Object.fromEntries(PARTS.map((k) => [k, ALL[id][k]?.()]));
  for (const k of PARTS) if (art[k]) savePng(art[k], `${OUT}${id}-${k}.png`);
  if (sheet) savePng(compose(id, art, ...(size?.split("x").map(Number) ?? [])), `${SHOTS}art-land-${id}${size ? `-${size}` : ""}.png`, { scale: 3 });
}
if (sheet) savePng(board([0, 1, 2].map((state) => Object.values(STOPS).map((draw) => draw(state))), 6), `${SHOTS}art-stops.png`, { scale: 5, back: "#9aa7e8" });
