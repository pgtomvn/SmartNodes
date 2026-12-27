// js/pixel/stopArt.js
// Vật đánh dấu màn chơi, mỗi hành tinh một kiểu. STOPS[id](state) => Px, state: 0 khoá (ngủ, xám tím), 1 mở, 2 đã xong.
// Mọi hình cùng một khung, chân đứng ở giữa đáy, mặt trên thoáng để con số nổi phía trên.
import { C, INK, mix } from "./px.js";
import { BLOOM, BLUSH, CLOUD, CRAG, FROST, GLASS, GOLD, GOURD, MOSS, PEARL, SAND, SEA, SLATE, SNOW, TILE, fluff, hoop, pen, shard, spiral, starlet } from "./landmarkArt.js";

const WHITE = C.white[0], lum = (c) => (parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.55 + parseInt(c.slice(5, 7), 16) * 0.15) / 255;
// Ngủ: giữ nguyên hình khối, chỉ rút màu về xám tím.
const nap = (k) => { k.q.a = k.q.a.map((c) => c && (c === INK ? "#41365c" : mix("#4d456c", "#c9c4dd", lum(c) ** 1.2))); return k.q; };
const make = (draw) => (state = 1) => { const k = pen(44, 29, 1); draw(k, state); return state ? k.q : nap(k); };
// Khối trụ nhìn hơi từ trên xuống: mặt trên ở độ cao y, vách cao h. side(u) và top(u, v) trả về màu.
const drum = (d, x, y, rx, ry, h, half, side, top) => d.turn(x, y - h, y, (t) => rx * half(t), side).ell(x, y - h, rx * half(0), ry * 0.7, side).ell(x, y, rx, ry, top);
const flower = (k, x, y, c) => k.part((d) => d.box(x - 2, y - 1, x + 2, y + 1, c[1]).box(x - 1, y - 2, x + 1, y + 2, c[1]).box(x - 1, y, x, y + 2, c[0])).ell(x, y, 1, 1, C.yellow[0]);
// Mặt bánh răng nằm ngang ở độ cao y.
const flat = (d, y, c) => { const P = []; for (let i = 0; i < 10; i++) for (const [e, m] of [[-0.3, 0.82], [-0.2, 1], [0.2, 1], [0.3, 0.82]]) { const q = ((i + e) / 10) * 6.2832; P.push([Math.cos(q) * 17.6 * m, y + Math.sin(q) * 7.4 * m]); } return d.poly(P, c); };
const leaf = (d, x, y, m, c = C.green) => d.ell(x + m * 2.6, y + 1, 2.6, 1.6, c);

export const STOPS = {
  // Gốc cây mập có vân gỗ, rêu và mầm non; xong thì nở hoa.
  meadow: make((k, state) => {
    k.part((d) => d.ell(-17, 2.6, 5, 2.8, C.wood).ell(17, 2.6, 5, 2.8, [C.wood[1], C.wood[1], C.wood[2]]));
    k.part((d) => {
      drum(d, 0, 19.5, 17, 6.6, 16, (t) => 1 + 0.12 * (1 - t) ** 3, (u) => C.wood[u < -0.5 ? 0 : u > 0.3 ? 2 : 1], (u, v) => { const r = Math.hypot(u, v); return r > 0.86 ? (u + v < 0.1 ? C.wood[0] : C.wood[1]) : (r > 0.52 && r < 0.62) || (r > 0.18 && r < 0.3) ? C.cream[2] : u + v < -0.4 ? C.cream[0] : C.cream[1]; });
      d.over((o) => { for (const [x, a, b] of [[-11, 3, 11], [-5, 1, 6], [-2, 6, 12], [5, 2, 9], [11, 4, 13]]) o.box(x, a, x + 1, b, mix(C.wood[2], INK, 0.25)); });
    });
    k.part((d) => d.ell(3, 1.4, 6, 2.2, C.wood));
    k.part((d) => d.ell(-14, 16.4, 3.4, 3.4, C.green).ell(-9, 14.4, 3, 3, C.green).ell(-16, 12.4, 2, 2.6, C.green[1]));
    if (state === 0) k.part((d) => d.box(15, 19, 16, 22, C.green[1]).ell(15.6, 23, 1.6, 2.2, C.green));
    else k.part((d) => leaf(leaf(d.box(15, 19, 16, 24, C.green[1]), 15.5, 23, -1), 15.5, 23, 1));
    if (state === 2) { flower(k, 15.5, 26, C.pink); flower(k, -18, 5, C.yellow); flower(k, 8, 3, C.pink); flower(k, -9, 13, C.white); }
  }),
  // Vỏ ốc nằm như chiếc ghế tròn; mở thì thấy miệng vỏ, xong thì bạn ốc con ló ra.
  hill: make((k, state) => {
    const X = -3;
    if (state === 2) k.part((d) => d.line([[15, 12], [14, 19]], 2, C.cream[1]).line([[19, 12], [20, 18]], 2, C.cream[1])).part((d) => d.ell(17, 9, 5, 5, C.cream));
    k.part((d) => {
      d.ell(X, 12.6, 18.6, 12, C.yellow).cut((x, y) => y < 1.4);
      d.over((o) => { for (const a of [-1.2, -0.72, -0.24, 0.24, 0.72]) o.line([[X + a * 12, 10.6 - Math.cos(a) * 3], [X + a * 11, 1]], 1, C.yellow[2]); });
      const coil = spiral(0, 0, 14.6, 1.9, 0.3, 0.06).map(([x, y]) => [X + x, 15.4 + y * 0.54]); d.over((o) => o.line(coil.map(([x, y]) => [x + 0.4, y - 1.2]), 1.6, C.yellow[2]).line(coil, 2, C.coral[1]));
    });
    if (state < 2) k.part((d) => d.ell(14.4, 7, 6, 6.8, C.cream)).part((d) => d.ell(14.8, 6.8, 3.6, 4.4, state ? [mix(C.wood[2], INK, 0.3), mix(C.wood[2], INK, 0.55), INK] : C.wood));
    else { k.part((d) => d.ell(16.6, 7.4, 5, 5.4, C.cream).ell(12, 2.6, 8, 2.2, C.cream)); for (const x of [13.6, 20]) k.part((d) => d.ball(x, 20.4, 2, WHITE)).ell(x + 0.5, 20.4, 0.6, 1, INK); k.line([[15, 6.4], [16.6, 5.4], [18.4, 6.4]], 1, C.wood[2]).ell(13.8, 8, 1, 0.8, C.pink[1]).ell(20, 8, 1, 0.8, C.pink[1]); }
  }),
  // Nấm lùn làm ghế; xong thì cửa sổ sáng đèn.
  forest: make((k, state) => {
    const lit = state === 2, small = lit ? C.yellow : C.teal;
    k.part((d) => drum(d, 0, 12, 11.6, 3, 11, (t) => 1.12 - 0.16 * t, (u) => C.cream[u < -0.4 ? 0 : u > 0.35 ? 2 : 1], C.cream[2]));
    k.part((d) => {
      d.ell(0, 14.4, 21, 5.4, C.red[2]).ell(0, 17.4, 21, 8.4, (u, v) => C.red[v > 0.5 || u > 0.62 ? 2 : u < -0.6 ? 0 : 1]).ell(0, 21.2, 17.4, 5.6, (u, v) => (u * 0.5 + v < -0.35 ? mix(C.red[0], C.cream[1], 0.35) : C.red[0]));
      d.over((o) => { for (const [x, y, a, b] of [[-15, 15, 3, 2.2], [-3, 12.8, 3.4, 2], [10, 13.4, 3, 2.2], [18, 16.6, 1.6, 2]]) o.ell(x, y, a, b, C.cream); for (const [x, y] of [[-10, 23], [9, 23.4], [2, 18.4]]) o.ell(x, y, 2.6, 1.1, C.cream[0]); });
    });
    k.part((d) => d.turn(0, 0, 7.4, (t) => 3.6 * Math.sqrt(1 - Math.max(0, t - 0.4) ** 2 * 2.2), lit ? C.yellow : C.wood)); if (lit) k.box(-1, 1, 1, 5, WHITE);
    for (const [x, h, r] of [[-17, 4, 4], [17.6, 3, 3.4]]) k.part((d) => d.box(x - 1, 0, x + 1, h, C.cream)).part((d) => d.ell(x, h, r, r * 1.05, small).cut((a, b) => b < h - 0.6));
    if (lit) for (const x of [-7.6, 7.6]) k.part((d) => d.box(x - 1.4, 3, x + 1.4, 7, C.yellow[1]).box(x - 1.4, 5, x, 7, C.yellow[0]), C.wood[2]);
  }),
  // Bệ pha lê cắt góc giữa chùm tinh thể nhỏ; xong thì tinh thể bừng sáng.
  night: make((k, state) => {
    const face = [mix(C.teal[0], WHITE, 0.25), C.teal[1], C.teal[2]], glow = state === 2, a = glow ? C.yellow : C.pink, b = glow ? [WHITE, C.pink[0], C.pink[1]] : C.blue;
    shard(k, -16.4, 3, 20, b, -3); shard(k, 16.4, 3, 22, a, 3);
    k.part((d) => {
      d.poly([[-17, 19], [-17, 8], [-8, 1], [8, 1], [17, 8], [17, 19]], face[1]).over((o) => o.poly([[-18, 21], [-18, 6], [-8, 0], [-8, 14]], face[0]).poly([[18, 21], [18, 6], [8, 0], [8, 14]], face[2]).line([[-5, 11], [-5, 4]], 1, WHITE));
      d.poly([[-17, 19], [-8, 13.4], [8, 13.4], [17, 19], [8, 25], [-8, 25]], "#e6fbff").over((o) => o.poly([[-17, 19], [-8, 13], [8, 13], [17, 19], [8, 15.4], [-8, 15.4]], WHITE).poly([[8, 25], [17, 19], [12, 19], [5, 23.4], [-6, 23.4], [-8, 25]], mix(C.teal[0], WHITE, 0.45)));
    });
    k.line([[-8, 13], [8, 13]], 1, WHITE);
    for (const [x, w, h, c, l] of [[-19, 2.6, 11, a, -1], [-12, 2.4, 8, b, -0.6], [19, 2.6, 10, b, 1], [12.6, 2.4, 9, a, 0.6]]) shard(k, x, w, h, c, l);
    if (glow) k.twinkle(-18, 23, 2).twinkle(19, 24, 2).twinkle(2, 8, 1).twinkle(-19, 7, 1);
  }),
  // Quả cầu tuyết: trong lồng kính nửa trái là đông, nửa phải là xuân; xong thì sao mọc giữa hai mùa.
  season: make((k, state) => {
    k.part((d) => drum(d, 0, 6, 17, 3.4, 5, (t) => 1.12 - 0.12 * t, (u) => C.wood[u < -0.5 ? 0 : u > 0.36 ? 2 : 1], C.wood[2]));
    k.part((d) => {
      d.ell(0, 15, 17.6, 12.4, ["#f4fcff", "#cdeafa", "#a5cff0"]).cut((x, y) => y < 5);
      d.over((o) => o.ell(-9, 6.4, 12, 5, SNOW).ell(10, 6, 11, 4.6, [C.green[0], C.green[1], C.green[1]]).box(-0.6, 5, 0.4, 10.4, SNOW[2]));
    });
    k.part((d) => d.box(-10, 8, -9, 11, C.wood[2]).poly([[-14, 10.4], [-9.5, 21], [-5, 10.4]], FROST[1]).over((o) => o.poly([[-13, 13], [-9.5, 22], [-6, 13], [-8, 14.6], [-9.5, 13], [-11, 14.6]], SNOW[0])), FROST[2]);
    k.part((d) => d.box(8.6, 8, 10, 13, C.wood[2]).ell(6.6, 14.6, 3.2, 3, BLOOM).ell(12, 14.6, 3, 3, [BLOOM[0], BLOOM[1], BLOOM[2]]).ell(9.2, 17.8, 3.8, 3.4, BLOOM), "#a8456f");
    for (const [x, y] of [[-13, 18], [-3.6, 13], [-5, 21]]) k.dot(x, y, WHITE); for (const [x, y] of [[3, 20], [14, 20], [4, 12]]) k.dot(x, y, BLOOM[2]);
    k.line([[-12.4, 21.6], [-8.6, 24.8]], 1, WHITE).dot(-14, 19, WHITE);
    if (state === 2) { k.part((d) => starlet(d, 0, 17.6, 5.4)); flower(k, 17, 3, C.pink); k.twinkle(-18, 23, 2).twinkle(17, 25, 1); k.part((d) => d.ell(-16.6, 1.6, 4, 2.2, SNOW)); }
  }),
  // Quả chuông úp trên bệ gạch; xong thì thắt nơ đỏ và ngân vang.
  bell: make((k, state) => {
    k.part((d) => { d.box(-19, 0, 19, 6.4, TILE[1]).over((o) => { o.box(-19, 5.4, 19, 7, TILE[0]).box(-19, 2.6, 19, 3.6, TILE[2]); for (const x of [-13, -4, 5, 14]) o.box(x, 3, x + 1, 5.4, TILE[2]); for (const x of [-17, -9, 0, 9]) o.box(x, 0, x + 1, 3, TILE[2]); o.box(17, 0, 19, 5.4, TILE[2]); }); });
    k.part((d) => d.ball(0, 22.4, 3.6, GOLD).cut((x, y) => Math.hypot(x, y - 23) < 1.4));
    k.part((d) => {
      d.turn(0, 6.4, 22.6, (t) => (t < 0.14 ? 17.2 : t < 0.5 ? 11.6 + 5 * ((0.5 - t) / 0.36) ** 1.7 : 11.6 * Math.sqrt(1 - ((t - 0.5) / 0.53) ** 2)), (u) => GOLD[u < -0.4 ? 0 : u > 0.42 ? 2 : 1]);
      d.over((o) => o.box(-18, 9, 18, 10, GOLD[2]).box(-12, 16.6, 12, 17.6, GOLD[2]).line([[-8.4, 15], [-9.4, 11.6]], 1.4, WHITE));
    });
    if (state === 2) {
      k.part((d) => d.poly([[0, 13.6], [-7, 17.4], [-7, 10.4]], C.red[1]).poly([[0, 13.6], [7, 17.4], [7, 10.4]], C.red[1]).poly([[-1, 13], [-5, 7], [-2, 7.4]], C.red[2]).poly([[1, 13], [5, 7], [2, 7.4]], C.red[2])).part((d) => d.ell(0, 13.6, 2, 2, C.red));
      for (const m of [-1, 1]) k.line([[m * 17, 21], [m * 19, 17.6], [m * 18.6, 14]], 1, C.yellow[0]).line([[m * 14.6, 24], [m * 16, 22.4]], 1, C.yellow[0]);
    }
  }),
  // Bánh răng đá nằm ngang có vành ôm quanh; xong thì lõi sáng và vành hoá vàng.
  ring: make((k, state) => {
    const ring = state === 2 ? GOLD : [C.teal[0], C.teal[1], C.teal[2]], core = state === 2 ? [WHITE, C.yellow[0], C.yellow[1]] : ["#d6fbf2", C.teal[0], C.teal[1]];
    hoop(k, 0, 9, 20.4, 0.28, 0, 2, ring, 1);
    k.part((d) => {
      for (let y = 2; y <= 17; y++) flat(d, y, y < 17 ? (u) => SLATE[u < -0.42 ? 0 : u > 0.3 ? 2 : 1] : (u, v) => (u * 0.5 + v < -0.2 ? "#efe8ff" : SLATE[0]));
      d.over((o) => { for (const q of [198, 217, 235, 253, 270, 288, 306, 324, 342]) { const [x, y] = [Math.cos(q * 0.01745) * 16.4, 15.4 + Math.sin(q * 0.01745) * 6.6]; o.box(x - 0.5, 0, x + 0.5, y, SLATE[2]); } o.ell(0, 17, 11.6, 4.7, SLATE[2]).ell(0, 16.8, 10.6, 4, SAND[0]).ell(0, 16.8, 6.6, 2.6, SAND[2]).ell(0, 16.6, 5.6, 2, core); });
    });
    hoop(k, 0, 9, 20.4, 0.28, 0, 2, ring, -1);
    k.part((d) => d.ball(-14, 4.8, 2.6, state === 2 ? C.coral : C.violet));
    if (state === 2) { k.part((d) => d.ball(16, 5.6, 2, C.blue)); k.twinkle(-17, 23, 2).twinkle(18, 22, 1).twinkle(6, 24, 1); }
  }),
  // Quả bí mập; xong thì cửa sổ hình sao sáng đèn và dây bí nở hoa.
  garden: make((k, state) => {
    k.part((d) => { for (const [x, a, c] of [[-13, 6.6, 1], [13, 6.6, 2], [-7, 7.6, 0], [7.4, 7.6, 1], [0, 7.4, 0]]) d.ell(x, 11.8 - Math.abs(x) * 0.06, a, 11.4 - Math.abs(x) * 0.17, c > 1 ? [GOURD[1], GOURD[2], GOURD[2]] : (u, v) => GOURD[u > 0.72 ? 2 : u * 0.5 + v < -0.36 ? 0 : v > 0.72 ? 2 : c && u > 0.3 ? 2 : 1]); });
    k.part((d) => d.line([[1, 21], [2, 24], [6, 26]], 3, C.green[2]).line([[0.4, 22], [1.4, 24.6]], 1, C.green[1])).part((d) => d.ell(-6.6, 22.4, 5, 2.4, C.green)).part((d) => d.ell(12, 21, 3.6, 2, C.green));
    k.part((d) => d.ell(-17, 2.4, 4, 2.4, C.green)).part((d) => d.ell(17.4, 2, 3.6, 2, C.green));
    if (state < 2) k.line([[-11.6, 16], [-12.4, 11.6]], 1.4, C.yellow[0]);
    else { k.part((d) => starlet(d, 0, 10, 7.4, [WHITE, C.yellow[0], C.yellow[1]]), GOURD[2]); flower(k, -14.6, 20, C.yellow); flower(k, 17, 5, C.white); flower(k, -19, 5, C.pink); k.twinkle(18, 24, 1); }
  }),
  // Đệm mây mập buộc dây vào cọc, khoá thì ngủ; xong thì mặt trời ló ra sau lưng, bên kia là cầu vồng.
  cloud: make((k, state) => {
    if (state === 2) {
      k.part((d) => { for (const [r, c] of [[10, C.coral[1]], [8, C.yellow[1]], [6, C.teal[1]], [4, C.violet[1]]]) d.ball(-12, 15, r, c); d.cut((x, y) => Math.hypot(x + 12, y - 15) < 2.4); });
      k.part((d) => { for (let i = 0; i < 10; i++) { const a = i * 0.6283; d.poly([[13 + Math.cos(a - 0.24) * 6, 18.6 + Math.sin(a - 0.24) * 6], [13 + Math.cos(a) * 9.6, 18.6 + Math.sin(a) * 9.6], [13 + Math.cos(a + 0.24) * 6, 18.6 + Math.sin(a + 0.24) * 6]], C.yellow[1]); } d.ball(13, 18.6, 6.6, C.yellow).cut((x, y) => y < 15); });
    }
    k.part((d) => fluff(d, [[-14, 6.6, 6.4], [13.6, 6.4, 6.2], [-6, 5.4, 5.4], [5, 5.2, 5.2], [0, 5.6, 5.4], [-7.4, 12.2, 6.4], [7.4, 12, 6.2], [0, 12.8, 7]], state === 2 ? ["#ffffff", "#fff0e6", "#f0b9cf"] : CLOUD).cut((x, y) => y < 0.6));
    k.over((o) => { for (const [y, c] of [[-1, C.wood[1]], [0, C.wood[0]]]) o.line([[-19, 7 + y], [-13, 4.6 + y], [-5, 3.4 + y], [5, 3.4 + y], [13, 4.8 + y], [20, 8 + y]], 1, c); }); k.part((d) => d.box(-20.4, 0, -17.4, 10, C.wood)).box(-20.4, 6, -17.4, 8, C.cream[1]);
    for (const m of [-1, 1]) { if (state) k.dot(m * 4.4 - 1, 12.4, INK, 2, 3).dot(m * 4.4 - 1, 12.4, WHITE, 1); else k.line([[m * 4.4 - 1.6, 11.4], [m * 4.4, 10.4], [m * 4.4 + 1.6, 11.4]], 1, INK); k.ell(m * 8.4, 9, 1.6, 1, C.pink[1]); }
    k.line([[-1.6, 9], [0, 8], [1.6, 9]], 1, C.pink[2]);
    if (state === 2) k.twinkle(0, 23, 1).twinkle(-20, 26, 1);
  }),
  // Mỏm đá có cây đèn bão; mở thì đèn sáng, xong thì sao biển và vỏ sò bò lên chơi.
  beacon: make((k, state) => {
    const on = state > 0, glass = on ? [WHITE, C.yellow[0], C.yellow[1]] : C.stone;
    k.part((d) => { for (const [x, r] of [[-15, 4.4], [15, 4.4], [-5, 4], [6, 4]]) d.ell(x, 1, r + 2, r * 0.7, SEA); d.cut((x, y) => y < 0); }, SEA[2]);
    k.part((d) => { drum(d, 0, 9.6, 18, 5, 8, (t) => 1.06 - 0.06 * t, (u) => CRAG[u < -0.45 ? 0 : u > 0.32 ? 2 : 1], (u, v) => (u * 0.5 + v < -0.25 ? MOSS[0] : v > 0.6 ? MOSS[2] : MOSS[1])); d.over((o) => { for (const [x, y, l] of [[-13, 6, 3], [-3, 4, 4], [9, 5.6, 3]]) o.line([[x, y], [x + l, y - 1.6]], 1, CRAG[2]); for (const [x, h] of [[-15, 3], [-9, 4], [-1, 2.4], [6, 4], [13, 3]]) o.ell(x, 6, 2.6, h, MOSS[1]); }); });
    k.part((d) => d.ell(-16, 2, 3.6, 2.6, CRAG)).part((d) => d.ell(16.6, 1.6, 3.6, 2.4, CRAG));
    // Đèn bão: đế, bầu kính, chóp có quai.
    k.part((d) => d.box(-6.4, 9, 6.4, 12, C.coral)).part((d) => d.ell(0, 16.6, 6.6, 5.6, glass).over((o) => { o.box(-1, 13, 1, 18, on ? C.coral[0] : C.stone[2]).box(-0.4, 13, 0.6, 16.4, on ? WHITE : C.stone[2]); })).part((d) => d.turn(0, 20.6, 24.4, (t) => 6 - 3.4 * t, C.coral));
    k.part((d) => d.ball(0, 25.6, 2.2, C.stone).cut((x, y) => Math.hypot(x, y - 25.6) < 1));
    if (on) for (const m of [-1, 1]) k.line([[m * 9.6, 17], [m * 12.6, 17]], 1, C.yellow[0]).line([[m * 9, 20.4], [m * 11.4, 22]], 1, C.yellow[0]).line([[m * 9, 13.6], [m * 11.4, 12]], 1, C.yellow[0]);
    if (state === 2) { k.part((d) => starlet(d, -12.4, 7, 5.4, [C.coral[0], C.coral[1], C.coral[2]])).dot(-14, 8, WHITE).dot(-12, 5.6, WHITE).dot(-11, 8.4, WHITE); k.part((d) => d.ell(12.4, 5.4, 5.4, 5.4, PEARL).cut((x, y) => y < 2).over((o) => { for (const x of [-3, 0, 3]) o.line([[12.4, 1.6], [12.4 + x * 1.3, 11]], 1, PEARL[2]); })); k.twinkle(-18, 22, 2).twinkle(18, 24, 1); }
  }),
  // Hòn đá bay đội vòng sáng; xong thì vòng rực lên giữa các ngôi sao.
  mystery: make((k, state) => {
    const rock = [C.violet[0], C.violet[1], C.violet[2]], ring = [["#ffffff", C.stone[0], C.stone[1]], [WHITE, C.yellow[0], C.yellow[1]], [WHITE, C.yellow[0], C.coral[0]]][state];
    k.part((d) => d.ell(-11, 2.4, 3, 2, rock)).part((d) => d.ell(10, 1.6, 2.4, 1.6, rock)).part((d) => d.ell(17, 5.4, 2.4, 2, rock));
    k.part((d) => {
      d.poly([[-19, 15.6], [-17, 9], [-10, 6], [-5, 2], [3, 1.2], [9, 5], [15, 7.4], [19, 15.6]], rock[1]).over((o) => o.poly([[-20, 18], [-18, 9], [-10, 6], [-5, 1], [-7, 9], [-9, 18]], rock[0]).poly([[20, 18], [16, 7], [9, 5], [3, 0], [6, 9], [8, 18]], rock[2]).line([[-1, 12], [0, 6]], 1, rock[2]));
      d.ell(0, 15.4, 19.4, 6.8, (u, v) => (Math.hypot(u, v) > 0.88 && v > 0 ? C.pink[2] : u * 0.5 + v < -0.3 ? "#fff0f6" : C.pink[0]));
    });
    // Vòng sáng lơ lửng, có vệt sáng hắt xuống mặt cỏ.
    k.over((o) => o.ell(0, 15.6, 12.6, 3.4, state ? "#fff3c4" : C.pink[1]));
    k.part((d) => d.ell(0, 22.6, 13.6, 4.8, (u, v) => { const r = Math.hypot(u, v * 1.04); return r < 0.74 ? null : u + v < -0.3 ? ring[0] : u + v > 0.7 ? ring[2] : ring[1]; }), state ? C.yellow[2] : INK);
    if (state === 2) { for (const [x, y] of [[-19.5, 23], [19.5, 24]]) k.part((d) => d.box(x - 1, y - 3, x + 1, y + 3, C.yellow[1]).box(x - 3, y - 1, x + 3, y + 1, C.yellow[1])).box(x - 1, y - 1, x + 1, y + 1, WHITE); k.twinkle(-9, 12, 1).twinkle(12, 13, 1); }
  }),
};
