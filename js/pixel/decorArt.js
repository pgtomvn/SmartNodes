// js/pixel/decorArt.js
// Đồ vật trong cảnh, vẽ bằng khối cơ bản. (s, ...) => Px, s là hệ số cỡ. Không cần trình duyệt.
import { C, INK, Px, mix } from "./px.js";
import { LANDMARKS, THEMED, cap, pen, rocketShip, rim, shard, spiral, starPoints } from "./landmarkArt.js";
export { starPoints, swirl } from "./landmarkArt.js";
// Món nào có nhiều khung hình thì số khung ghi ở đây; khung được truyền vào tham số cuối.
export { FRAMES } from "./landmarkArt.js";

const deep = (g) => [g[1], mix(g[1], g[2], 0.5), g[2]]; // tán lá khuất phía dưới
const half = (g) => [mix(g[0], g[1], 0.35), g[1], g[2]];

/* ---------- đồ trang trí. Mỗi hình đứng trên đáy khung ---------- */
export const DECOR = {
  tree: (s, g = C.green) => pen(22, 31, s)
    .part((d) => d.turn(0, 0, 12, (t) => 1.9 + 1.7 * (1 - t) ** 4, C.wood))
    .part((d) => d.ball(-4, 13.6, 4.6, deep(g)).ball(4.2, 13.8, 4.8, deep(g)).ball(0.4, 14.4, 4.8, half(g)).ball(5.8, 19, 5.2, half(g)).ball(-5.6, 18.6, 5.4, g).ball(2.8, 24.4, 5.8, half(g)).ball(-2, 25, 6, g).ball(0.8, 19, 4.4, g)).q,
  pine: (s, g = C.green) => {
    const k = pen(20, 33, s).part((d) => d.box(-1.8, 0, 1.8, 6, C.wood));
    // Ba tầng lá, mép dưới răng cưa.
    for (const [y, r, h] of [[3.6, 9.3, 12.6], [12, 7.6, 11.6], [20.6, 5.7, 12.4]]) k.part((d) => d.turn(0, y, y + h, (t) => 0.7 + r * (1 - t) ** 0.86, (u, t) => g[u < -0.46 && t > 0.1 ? 0 : u > 0.12 ? 2 : 1]).cut((a, b) => b < y + 1.6 && Math.abs(Math.round(a / 1.7)) % 2 === 1));
    return k.q;
  },
  bush: (s, g = C.green) => pen(18, 12, s).part((d) => d.ball(-5, 4, 4, g).ball(5, 4, 4, deep(g)).ell(0.6, 6.8, 4.8, 5, g).ell(-0.6, 2.6, 4.6, 3.2, half(g))).q,
  mushroom: (s) => pen(20, 23, s)
    .part((d) => d.turn(0, 0, 12, (t) => 3.6 + 1.6 * Math.sin((1 - t) * 2.4), C.cream))
    .part((d) => cap(d, 0, 9.6, 10, 13, 2.2).over((o) => { for (const [x, y, r] of [[-5.4, 13.6, 2.2], [1.4, 18.6, 1.9], [4.6, 12.8, 2.3], [-0.8, 11.6, 1.2]]) o.ell(x, y, r, r * 0.9, C.cream); })).q,
  crystal: (s, a = C.pink) => { const k = pen(24, 29, s); for (const [x, w, h, l] of [[-6.6, 4, 17, -1.4], [6.8, 4, 20, 1.2], [0, 5.6, 29, 0], [-3.8, 3, 8.4, -0.8], [4.6, 3, 7, 0.8]]) shard(k, x, w, h, a, l); return k.q; },
  rock: (s, i = 0) => pen(22, 21, s).part((d) => {
    d.ell(0, 10, 11, 11, rim(C.stone));
    d.over((o) => { for (const [x, y, r] of i ? [[-4, 13, 3], [4, 8, 3.4], [-3.4, 5, 1.8]] : [[2.4, 14, 3], [-5, 9, 2.6], [4.4, 6, 2.2]]) o.ell(x, y, r, r * 0.84, C.stone[2]).ell(x + 0.5, y - 0.6, r * 0.7, r * 0.55, mix(C.stone[2], C.stone[1], 0.5)); });
  }).q,
  gem: (s, w = 1) => pen(14, 17, s).part((d) => {
    const face = (...l) => l.map(([x, y]) => [x * w, y]);
    d.poly(face([-4, 17], [4, 17], [7, 12], [1.2, 0], [-1.2, 0], [-7, 12]), C.teal[1]);
    d.over((o) => o.poly(face([-9, 12], [-2.4, 12], [-0.4, 0], [-2, 0]), C.teal[0]).poly(face([9, 12], [2.4, 12], [0.4, 0], [2, 0]), C.teal[2]).poly(face([-9, 12], [9, 12], [5, 18], [-5, 18]), mix(C.teal[0], C.white[0], 0.65)).poly(face([-2.4, 12], [2.4, 12], [0, 15.4]), C.white[0]));
  }).q,
  flower: (s, c = "#ff8fb8") => new Px(7, 10).put([".l.c.", "lcycd", ".cyd.", "..g..", "g.g.g", ".ggG.", "..G.."], 1, 3, { c, l: mix(c, C.white[0], 0.45), d: mix(c, C.pink[2], 0.4), y: C.yellow[1], g: C.green[1], G: C.green[2] }),
  tuft: () => new Px(7, 5).put(["..g..", "g.g.g", ".ggg."], 1, 2, { g: C.green[2] }),
  lamp: (s) => pen(10, 29, s)
    .part((d) => d.box(-4, 0, 4, 2.6, C.stone)).part((d) => d.box(-1.2, 2, 1.2, 18, C.wood)).part((d) => d.box(-2.6, 16, 2.6, 18, C.violet))
    .part((d) => d.ball(0, 22, 4.8, C.yellow)).part((d) => d.box(-2.8, 26, 2.8, 27.6, C.violet).box(-0.8, 27.6, 0.8, 29, C.violet[0])).q,
  snail: (s) => {
    const k = pen(32, 25, s), path = spiral(-3.6, 13.4, 7.6, 1.7, 0.4, 0.1);
    k.part((d) => d.line([[10.4, 12], [9, 20]], 1.7, C.cream[1]).line([[13, 12], [14, 20]], 1.7, C.cream[2]));
    k.part((d) => { d.ell(-1, 2.6, 15, 2.8, C.cream).ell(11.6, 9, 4.4, 6.4, C.cream); });
    k.part((d) => d.ball(-3.6, 13.4, 10.6, C.yellow).over((o) => o.line(path.map(([x, y]) => [x + 0.8, y - 0.8]), 2, C.yellow[2]).line(path, 2.1, C.coral[1])));
    return k.part((d) => d.ball(8.8, 21.8, 2, C.white[0])).part((d) => d.ball(13.8, 21.8, 2, C.white[0])).ell(9.5, 21.6, 0.9, 1, INK).ell(14.5, 21.6, 0.9, 1, INK).line([[11.4, 7.4], [12.8, 6.6], [14.2, 7.4]], 0.9, C.wood[2]).ell(10.2, 9, 1.2, 0.8, C.pink[1]).q;
  },
  rocket: (s, flame = 0) => rocketShip(pen(29, 51, s), flame).q,
  star: (s, w = 1) => pen(22, 23, s).part((d) => {
    const p = starPoints(0, 0, 11.6, w).map(([x, y]) => [x, 9.4 - y]), mid = [0, 9.4];
    d.poly(p, C.yellow[1]).over((o) => { for (const i of [7, 8, 9, 0]) o.poly([p[i], p[(i + 1) % 10], mid], i === 8 || i === 0 ? C.yellow[1] : C.yellow[0]); for (const i of [2, 3, 4]) o.poly([p[i], p[i + 1], mid], C.yellow[2]); });
  }).q,
  ...LANDMARKS, ...THEMED,
};
