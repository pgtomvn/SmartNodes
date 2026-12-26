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
