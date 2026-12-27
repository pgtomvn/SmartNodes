// js/pixel/tokens.js
// Đồ vật mang luật chơi của các hành tinh mới: ô tuyết, chuông, hạt sao, con số trên túi. Dùng chung cho sân lớn và sân nhỏ.
import { C, INK, Px, cached } from "./px.js";
import { starPoints } from "./decorArt.js";

export const SNOW = ["#ffffff", "#e3f0ff", "#b3cdf2"], SNOW_SIDE = C.blue, PLATE = ["#fff6c4", "#fbd968", "#d99a2e"];

// Bông tuyết in trên mặt ô.
export const flake = cached(() => new Px(9, 9).put(["....#....", "..#.#.#..", "...###...", ".#..#..#.", "#########", ".#..#..#.", "...###...", "..#.#.#..", "....#...."], 0, 0, { "#": "#7fa6e4" }));

// Chuông vàng, swing từ -1 tới 1 là lúc đang lắc.
export const bell = cached((s, swing = 0) => {
  const w = 18 * s, h = 19 * s, p = new Px(w + 8, h + 3), x = p.w / 2, lean = swing * 2.6 * s, at = (u, v) => [x + u * s + lean * (v / 14), 2 + v * s];
  p.part((q) => { const [a, b] = at(swing * 2.4, 15.4); q.ell(a, b, 2.5 * s, 2.3 * s, C.coral); });
  p.part((q) => q.ell(...at(0, 1.6), 2 * s, 1.8 * s, C.yellow));
  p.part((q) => q.poly([[-2.6, 2.6], [2.6, 2.6], [5, 5.6], [5.6, 11], [8, 13], [8, 15], [-8, 15], [-8, 13], [-5.6, 11], [-5, 5.6]].map((v) => at(...v)), C.yellow));
  const [bx, by] = at(-3.4, 5.4);
  return p.rect(bx, by, Math.max(1, 1.4 * s), 5 * s, "#fffbe0");
});

// Hạt sao: ngôi sao vàng nhỏ mọc hai lá non.
export const seed = cached((s) => {
  const p = new Px(15 * s + 2, 17 * s + 2), x = p.w / 2;
  p.part((q) => { q.ell(x - 3.4 * s, 3.4 * s, 3.2 * s, 2 * s, C.green); q.ell(x + 3.4 * s, 3 * s, 3.2 * s, 2 * s, C.green); q.rect(x - 0.7 * s, 3 * s, 1.4 * s, 4 * s, C.green[2]); });
  return p.part((q) => q.poly(starPoints(x, 10.6 * s, 6.6 * s), C.yellow));
});

// Chiếc túi có con số, cho sân nhỏ.
const DIGITS = ["###,#.#,#.#,#.#,###", ".#.,##.,.#.,.#.,###", "###,..#,###,#..,###", "###,..#,.##,..#,###", "#.#,#.#,###,..#,..#", "###,#..,###,..#,###", "###,#..,###,#.#,###", "###,..#,.#.,.#.,.#.", "###,#.#,###,#.#,###", "###,#.#,###,..#,###"].map((d) => d.split(","));
export const bagArt = (p, x, y, k = 1) => p
  .part((q) => q.poly([[-4, 0], [4, 0], [3, 4], [8, 9], [8.6, 15], [6, 18], [-6, 18], [-8.6, 15], [-8, 9], [-3, 4]].map(([a, b]) => [x + a * k, y + b * k]), C.wood))
  .part((q) => q.rect(x - 4 * k, y + 3 * k, 8 * k, 2 * k, C.red));
export const bag = cached((n) => {
  const p = bagArt(new Px(24, 22), 12, 1);
  [...String(n)].forEach((d, i, all) => p.put(DIGITS[d], 12 - all.length * 4 + 1 + i * 8, 8, { "#": "#ffffff" }, 2));
  return p;
});

/* ---------- mây, cửa và nút của Phần 2 ---------- */
export const digits = (p, n, x, y, color = "#ffffff", k = 1) => { const all = [...String(n)]; all.forEach((d, i) => p.put(DIGITS[d], Math.round(x - (all.length * 4 * k - k) / 2 + i * 4 * k), Math.round(y - 2.5 * k), { "#": color }, k)); return p; };

// Đám mây vừa một ô để đứng lên: các cụm tròn quanh mép, giữa phẳng. shape 0 hoặc 1 cho đỡ giống nhau.
export const pad = cached((w, h, shape = 0) => {
  const H = h + Math.round(h * 0.3), p = new Px(w + 4, H + 4), cx = p.w / 2, cy = 2 + h / 2, n = 9, bumps = Array.from({ length: n }, (_, i) => { const a = ((i + shape * 0.5) / n) * 6.2832; return [cx + Math.cos(a) * w * 0.33, cy + Math.sin(a) * h * 0.3, w * (0.17 + 0.025 * ((i * 7 + shape * 3) % 3))]; }), inside = (x, y) => Math.hypot((x - cx) / (w * 0.4), (y - cy) / (h * 0.36)) <= 1 || bumps.some(([a, b, r]) => Math.hypot(x - a, (y - b) * 1.15) <= r);
  p.part((q) => { q._paint(0, 0, p.w, p.h, (x, y) => inside(x, y - h * 0.24), () => "#a9b4ea"); q._paint(0, 0, p.w, p.h, inside, (u, v, x, y) => (v + 0.35 * u < -0.42 ? "#ffffff" : v + 0.2 * u > 0.42 && (x + y) % 2 ? "#dbe2ff" : v + 0.2 * u > 0.55 ? "#dbe2ff" : "#f4f6ff")); }, "#5b62b0");
  return p;
});

// Bong bóng ghi số nhịp còn lại.
export const beats = cached((n, k = 1) => { const p = new Px(11 * k + 2, 11 * k + 2), c = p.w / 2; p.part((q) => q.ell(c, c, 5.4 * k, 5.4 * k, C.violet)); return digits(p, n, c, c, "#ffffff", k); });

// Cửa vòm đá, cánh gỗ xanh kéo lên. open: 0 đóng kín tới 4 mở hẳn.
export const gate = cached((s, open = 0) => {
  const w = 25 * s, h = 27 * s, p = new Px(w + 4, h + 4), x = p.w / 2, y = p.h - 1, B = (q, a, b, e, f, c) => q.rect(Math.round(x + a * s), Math.round(y - b * s), Math.max(1, Math.round(e * s)), Math.max(1, Math.round(f * s)), c), top = 20 - 4.4 * (4 - open), low = open * 4.2;
  if (open < 4) p.part((q) => { B(q, -7.4, 19, 14.8, 19 - low, C.teal[1]); for (const a of [-7.4, -2.6, 2.4]) B(q, a, 19, 1.4, 19 - low, C.teal[0]); B(q, -7.4, low + 5, 14.8, 1.8, C.wood[1]); B(q, -7.4, 16, 14.8, 1.8, C.wood[1]); }, C.teal[2]);
  p.part((q) => { for (const k of [-1, 1]) B(q, k > 0 ? 7.4 : -11.4, 20, 4, 20, C.stone[k > 0 ? 2 : 1]); q._paint(x - 11.6 * s, y - 26 * s, x + 11.6 * s, y - 17 * s, (a, b) => { const d = Math.hypot((a - x) / (11.4 * s), (b - (y - 17 * s)) / (8.6 * s)); return d <= 1 && d > 0.6; }, C.stone); });
  for (const k of [-1, 1]) for (const v of [15, 9, 4]) B(p, k > 0 ? 8 : -10.8, v, 2.4, 0.8, C.stone[0]);
  return p.part((q) => q.ell(x, y - 24 * s, 2.7 * s, 2.7 * s, open ? C.yellow : C.coral));
});

// Nút tròn trên ô: down là đang có bạn đứng lên.
export const button = cached((s, down = false) => {
  const p = new Px(21 * s + 2, 13 * s + 2), x = p.w / 2, y = p.h - 1 - 5 * s, up = down ? 0.6 : 3.2;
  p.part((q) => q.ell(x, y, 9.6 * s, 4.8 * s, C.stone));
  return p.part((q) => { q.ell(x, y - 0.6 * s, 6.6 * s, 3.2 * s, down ? C.yellow[2] : C.red[2]); q.rect(x - 6.6 * s, y - up * s, 13.2 * s, up * s, down ? C.yellow[2] : C.red[2]); q.ell(x, y - up * s, 6.6 * s, 3.2 * s, down ? C.yellow : C.coral); });
});

// Lá thư bay từ rồng sang Bíp.
export const letter = cached((k) => { const p = new Px(13 * k + 2, 10 * k + 2); p.part((q) => q.rect(1, 1, 13 * k, 9 * k, C.cream)); return p.line([[2, 2], [1 + 6.5 * k, 1 + 5.5 * k], [13 * k, 2]], 1, C.wood[1]).rect(5.5 * k, 4 * k, 3 * k, 3 * k, C.coral[1]); });
