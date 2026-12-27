// js/pixel/landmarkArt.js
// Bút vẽ theo đơn vị, bốn công trình của bốn hành tinh và đồ trang trí theo chủ đề. Không cần trình duyệt.
import { C, INK, Px, mix } from "./px.js";

/* ---------- bút vẽ ----------
   Gốc toạ độ ở giữa mặt đất: x sang phải, y đi lên, 1 đơn vị = s pixel. Mép nào cũng rơi đúng vào lưới nên hình đối xứng.
   Khung chừa sẵn chỗ cho viền và một cột trống, hàng cuối là viền chạm đất. */
const SOFT = 15; // bán kính từ bao nhiêu pixel thì chỗ giáp hai nấc màu mới rải hạt
export class Pen {
  constructor(q, cx, gy, s) { Object.assign(this, { q, cx, gy, s }); }
  X(x) { return this.cx + Math.sign(x) * Math.round(Math.abs(x) * this.s); }
  Y(y) { return this.gy - Math.round(y * this.s); }
  // Bút khác trên cùng tờ giấy, dời gốc tới (x, y) và phóng z lần.
  at(x, y, z = 1) { return new Pen(this.q, this.X(x), this.Y(y), this.s * z); }
  _on(q) { return new Pen(q, this.cx, this.gy, this.s); }
  // Lớp mới có viền riêng. Hàng cuối của khung chỉ dành cho viền chạm đất.
  part(fn, ink = INK) { const q = new Px(this.q.w, this.q.h); fn(this._on(q)); q.a.fill(null, this.gy * q.w); this.q.draw(ink ? q.outline(ink) : q); return this; }
  // Chỉ tô lên chỗ đã có màu của lớp này: đốm, sọc, bóng.
  over(fn) { const q = new Px(this.q.w, this.q.h), a = this.q.a; fn(this._on(q)); q.a.forEach((c, i) => { if (c && a[i] && a[i] !== INK) a[i] = c; }); return this; }
  // Xoá mọi điểm mà bad(x, y) đúng, tính theo đơn vị.
  cut(bad) { const { q, cx, gy, s } = this; q.a.forEach((c, i) => { if (c && bad(((i % q.w) + 0.5 - cx) / s, (gy - Math.floor(i / q.w) - 0.5) / s)) q.a[i] = null; }); return this; }

  ell(x, y, rx, ry, c) {
    const l = this.X(x - rx), r = Math.max(l + 1, this.X(x + rx)), t = this.Y(y + ry), b = Math.max(t + 1, this.Y(y - ry));
    this.q.ell((l + r) / 2, (t + b) / 2, (r - l) / 2, (b - t) / 2, Array.isArray(c) ? round(c, Math.min(r - l, b - t) / 2) : c);
    return this;
  }
  ball(x, y, r, c) { return this.ell(x, y, r, r, c); }
  // Mảng ba nấc thì hộp có mép sáng trên trái, mép tối dưới phải.
  box(x0, y0, x1, y1, c) {
    const l = this.X(x0), r = Math.max(l + 1, this.X(x1)), b = this.Y(y0), t = Math.min(b - 1, this.Y(y1));
    this.q.rect(l, t, r - l, b - t, Array.isArray(c) ? (u, v, x, y) => (y === t || x === l ? c[0] : y === b - 1 || x === r - 1 ? c[2] : c[1]) : c);
    return this;
  }
  // Nhích hai bên ra 0.01 để cạnh chéo bên trái và bên phải làm tròn như nhau.
  poly(pts, c) { this.q.poly(pts.map(([x, y]) => [this.X(x) + Math.sign(x) * 0.01, this.Y(y)]), c); return this; }
  // Khối tròn xoay quanh trục đứng: half(t) là nửa bề ngang, t từ 0 ở đáy tới 1 ở đỉnh. x là số, hoặc hàm của t để uốn trục. c: ba nấc màu hoặc (u, t) => màu.
  turn(x, y0, y1, half, c) {
    const b = this.Y(y0), t = this.Y(y1), paint = Array.isArray(c) ? (u) => c[u < -0.34 ? 0 : u > 0.42 ? 2 : 1] : c;
    for (let y = t; y < b; y++) { const k = (b - y - 0.5) / (b - t), w = Math.round(half(k) * this.s), cx = this.X(typeof x === "function" ? x(k) : x); for (let i = -w; i < w; i++) this.q.set(cx + i, y, paint((i + 0.5) / w, k, cx + i, y)); }
    return this;
  }
  // w tính bằng đơn vị, không bao giờ mảnh hơn một pixel. c: màu hoặc (k) => màu, k chạy từ 0 tới 1 dọc nét.
  line(pts, w, c) {
    const n = Math.max(1, Math.round(w * this.s)), P = pts.map(([x, y]) => [this.cx + x * this.s, this.gy - y * this.s]);
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], m = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let k = 0; k <= m; k++) { const x = Math.round(ax + ((bx - ax) * k) / m - n / 2), y = Math.round(ay + ((by - ay) * k) / m - n / 2), col = typeof c === "function" ? c((i - 1 + k / m) / (P.length - 1)) : c; for (let a = 0; a < n; a++) for (let e = 0; e < n; e++) this.q.set(x + a, y + e, col); }
    }
    return this;
  }
  // Ô w x h pixel thật, góc trên trái ở (x, y).
  dot(x, y, c, w = 1, h = w) { this.q.rect(this.X(x), this.Y(y), w, h, c); return this; }
  // Ánh lấp lánh hình dấu cộng, n là độ dài cánh tính bằng pixel.
  twinkle(x, y, n, c = C.white[0]) { const a = this.X(x), b = this.Y(y); if (n >= 0) this.q.rect(a - n, b, 2 * n + 1, 1, c).rect(a, b - n, 1, 2 * n + 1, c); return this; }
}
// w x h: cỡ hình không kể viền.
export function pen(w, h, s) { const cx = Math.ceil((w * s) / 2) + 2, q = new Px(cx * 2, Math.ceil(h * s) + 3); return new Pen(q, cx, q.h - 1, s); }

// Khối cầu: đốm sáng lệch lên trên bên trái, vành tối hình lưỡi liềm ở dưới bên phải.
export const round = (c, r = 0) => (u, v, x, y) => {
  const j = r < SOFT ? 0 : ((x + y) % 2 ? 1.2 : -1.2) / r;
  return Math.hypot(u + 0.4, v + 0.48) + j < 0.39 ? c[0] : Math.hypot(u + 0.26, v + 0.32) + j > 1.02 ? c[2] : c[1];
};
// Đá: hắt sáng dọc mép trên bên trái thay vì một đốm tròn, để khỏi lẫn với miệng hố.
export const rim = (c) => (u, v) => (Math.hypot(u - 0.3, v - 0.36) > 1.04 ? c[0] : Math.hypot(u + 0.26, v + 0.32) > 1.02 ? c[2] : c[1]);
// Đường xoắn từ ngoài vào trong. turns âm thì xoắn ngược chiều.
export const spiral = (x, y, r, turns, start = 0, end = 0.06) => { const n = Math.ceil(Math.abs(turns) * 18); return Array.from({ length: n + 1 }, (_, i) => { const a = start + (i / n) * turns * 2 * Math.PI, q = r * (1 - (i / n) * (1 - end)); return [x + Math.cos(a) * q, y - Math.sin(a) * q]; }); };
// Pha lê: ba mặt sáng, chính, tối và một vệt loé.
export function shard(k, x, w, h, c, lean = 0, y = 0, shine = 0.5) {
  const e = y + h - w * 1.7, X = x + lean;
  return k.part((d) => {
    d.poly([[x - w * 0.95, y], [X - w, e], [X, y + h], [X + w, e], [x + w * 0.95, y]], c[1]);
    d.over((o) => {
      o.poly([[x - w, y], [X - w * 1.2, e], [X, y + h + 1], [X - w * 0.25, e - w * 0.4], [x - w * 0.2, y]], c[0]);
      o.poly([[x + w, y], [X + w * 1.2, e], [X, y + h + 1], [X + w * 0.35, e - w * 0.4], [x + w * 0.3, y]], c[2]);
      if (shine !== null) o.line([[X - w * 0.62, e - h * 0.1], [X - w * 0.62 - lean * 0.2, e - h * (0.1 + 0.4 * shine)]], 0.8, C.white[0]);
    });
  });
}
// Tên lửa thân trắng mũi san hô, ba chân là ba cánh. lift: đáy thân cách đất bao nhiêu.
export function rocketShip(k, flame = 0) {
  const body = (t) => (t < 0.42 ? 9.3 - 11 * (0.42 - t) ** 2 * 2 : 9.3 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.6) ** 2)));
  if (flame) k.part((d) => { const n = 5 + flame; d.turn(0, 8 - n, 9, (t) => 4 * Math.sin(0.5 + t * 2.2) * Math.min(1, t * 2.4), (u, t) => (Math.abs(u) < 0.5 && t > 0.35 ? C.yellow[0] : C.yellow[1])); }, C.red[1]);
  k.part((d) => { for (const m of [-1, 1]) d.poly([[m * 6, 25], [m * 13.6, 14], [m * 14.4, 0], [m * 11.4, 0], [m * 9, 8], [m * 6, 11]], C.coral[m < 0 ? 0 : 1]); d.over((o) => { o.poly([[-6, 21], [-12, 12], [-12, 0], [-6, 0]], C.coral[1]); o.poly([[14.5, 13], [14.5, 0], [11, 0], [12, 12]], C.coral[2]); }); });
  k.part((d) => d.box(-4.6, 7, 4.6, 10.5, C.stone));
  k.part((d) => d.turn(0, 10, 51, body, (u, t) => (t > 0.69 ? C.coral : C.white)[u < -0.4 ? 0 : u > 0.44 ? 2 : 1]).over((o) => { o.box(-9, 37.4, 9, 38.4, C.coral[2]); o.box(-9, 15, 9, 16.4, C.coral[1]); o.line([[-4.4, 44], [-5.8, 40]], 1.2, C.cream[0]); }));
  if (k.s < 0.7) k.part((d) => d.ball(0, 28, 4.8, C.yellow[1]).ball(0, 28, 3, C.blue[1])); // nhỏ quá thì bỏ viền trong, kẻo thành một chấm đen
  else k.part((d) => d.ball(0, 28, 4.8, C.yellow)).part((d) => d.ball(0, 28, 2.9, C.blue));
  return k.dot(-1.8, 29.6, C.white[0], Math.max(1, Math.round(1.3 * k.s)));
}
export function starPoints(cx, cy, r, w = 1) { return Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; return [cx + Math.sin(a) * q * w, cy - Math.cos(a) * q]; }); }
export function swirl(p, cx, cy, r, w, color = C.coral[1]) { p.line(Array.from({ length: 34 }, (_, i) => { const a = i * 0.36, q = r * (1 - i / 36); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), w, color); return p; }
const puff = (k, x, y, r) => r > 0 && k.part((d) => d.ball(x, y, r, C.white));

/* ---------- công trình: chừng 44 x 52, mỗi hành tinh một cái ---------- */
const ICE = [C.white[0], mix(C.blue[0], C.white[0], 0.45), mix(C.blue[0], C.blue[1], 0.35)], LIT = [C.yellow[0], C.yellow[1], C.yellow[2]];

// Đồng cỏ: bệ phóng, tên lửa và ba bình nhiên liệu.
function launchpad(s, f = 0) {
  const k = pen(42, 49, s), dark = mix(C.blue[2], INK, 0.35);
  k.part((d) => { d.box(-20, 0, 20, 6, C.stone); d.box(-20, 3, 20, 6, C.stone[0]); for (let x = -18; x < 18; x += 6) d.box(x, 0.8, x + 3, 2.2, C.yellow[1]); });
  // Tháp: hai cột, ba khoang có thanh chéo trên nền tối, hai tay đỡ vươn sang tên lửa.
  k.part((d) => { d.box(-16.2, 42, -14.8, 45, C.stone); d.ball(-15.5, 46.4, 2.2, f === 0 ? [C.white[0], C.red[0], C.red[1]] : f === 2 ? [C.red[1], C.red[2], C.red[2]] : C.red); });
  k.part((d) => {
    d.box(-20, 4, -11, 41, dark);
    for (const [i, y] of [5, 17, 29].entries()) d.line(i % 2 ? [[-18, y + 11], [-13, y + 1]] : [[-18, y + 1], [-13, y + 11]], 1.4, C.blue[1]);
    for (const y of [15.6, 27.6]) d.box(-20, y, -11, y + 1.8, C.blue[1]);
    d.box(-20, 4, -18, 41, C.blue[0]); d.box(-13, 4, -11, 41, C.blue[1]);
  });
  k.part((d) => d.box(-21, 40, -10, 43, C.blue));
  for (const y of [32, 19]) k.part((d) => d.box(-11, y, -3, y + 2.4, C.yellow));
  rocketShip(k.at(1, 5, 0.76));
  // Khói trắng cuộn dưới đuôi tên lửa, một cụm tách ra rồi tan.
  k.part((d) => { for (const [i, x] of [-5.4, -1.6, 2.4, 6].entries()) d.ball(x, 6 + (i % 2) * 1.2, 2.3 + 0.9 * Math.sin((f / 4 + i * 0.3) * 2 * Math.PI), C.white); });
  puff(k, -9.4 - f * 0.9, 7.4 + f * 1.3, [2.2, 1.8, 1.2, 0][f]);
  for (const [x, y] of [[13, 15.8], [9, 8.4], [16.6, 8.4]]) k.part((d) => d.ball(x, y, 4, C.yellow).over((o) => o.line([[x - 4, y + 0.4], [x - 1.6, y - 0.6], [x + 1.6, y - 0.6], [x + 4, y + 0.4]], 1.2, C.coral[1])));
  return k.q;
}

// Đồi: trạm vỏ ốc.
function snailstation(s, f = 0) {
  const k = pen(40, 49, s);
  k.part((d) => d.box(-15, 0, 18, 4, C.stone));
  k.part((d) => d.box(-5.8, 34, -4.2, 43, C.stone)).part((d) => d.ball(-5, 43.6, 2.5, C.coral));
  k.part((d) => {
    d.ball(-2.6, 19.6, 17, C.yellow);
    const path = spiral(-2.6, 19.6, 13.8, 1.9, 0.5, 0.1);
    d.over((o) => { o.line(path.map(([x, y]) => [x + 1, y - 1]), 3, C.yellow[2]); o.line(path, 2.8, C.coral[1]); });
    d.over((o) => o.line(path.map(([x, y]) => [x - 0.7, y + 0.7]), 1, (t) => { const a = 0.5 + t * 11.9; return Math.cos(a) + Math.sin(a) < 0.1 ? C.coral[0] : null; }));
  });
  // Miệng vỏ là cửa kính tròn.
  k.part((d) => d.ball(11, 10, 9, C.white)).part((d) => { d.ball(11, 10, 6.2, C.teal); d.over((o) => o.line([[6, 9.4], [12, 15.4]], 1.6, C.white[0]).line([[7.4, 6.6], [14.6, 13.8]], 0.8, C.teal[0])); });
  if (f) for (const m of [-1, 1]) k.line(Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * 1.5, r = 2.8 + f * 1.8; return [-5 + m * Math.cos(a) * r, 43.6 + Math.sin(a) * r]; }), 1, f === 3 ? C.cream[1] : C.white[0]);
  return k.q;
}

export const cap = (d, x, y, rx, up, down = 2.4, c = C.red) => d.ell(x, y, rx, up, c).cut((a, b) => b < y).part((o) => o.ell(x, y, rx, down, (u, v) => (v > 0 ? c[u < -0.5 ? 1 : 2] : null)), null);

// Rừng: nhà nấm ba tầng.
function mushhouse(s, f = 0) {
  const k = pen(42, 49, s), glow = [C.yellow[1], C.yellow[0], C.yellow[1], mix(C.yellow[1], C.yellow[2], 0.5)];
  const pane = (x, y, r, i) => { const c = glow[(f + i) % 4]; k.part((d) => { d.box(x - r, y - r, x + r, y + r, c); d.over((o) => o.line([[x, y - r], [x, y + r]], 0.8, C.wood[2]).line([[x - r, y], [x + r, y]], 0.8, C.wood[2])); }); };
  const dots = (o, list) => { for (const [x, y, r] of list) o.ell(x, y, r, r * 0.86, C.cream); };
  k.part((d) => d.turn(0, 0, 18, (t) => 12.5 - 2.6 * t, C.cream));
  k.part((d) => d.box(14, 18, 17.6, 28, C.stone).box(13.2, 27, 18.4, 29.4, C.stone));
  for (let i = 0; i < 2; i++) { const n = (f / 4 + i / 2) % 1; puff(k, 16.4 + Math.sin(n * 4) * 1.4, 32.4 + n * 12, 1.4 + n * 1.2); }
  k.part((d) => cap(d, 0, 15.6, 20, 11.4).over((o) => dots(o, [[-13.4, 19.6, 2.8], [-5, 23.4, 2], [15, 18.6, 2.2], [5.4, 20, 2.8]])));
  k.part((d) => d.turn(-1.4, 24, 33, () => 7, C.cream));
  k.part((d) => cap(d, -1.4, 31.4, 13.6, 8.4).over((o) => dots(o, [[-9.4, 34.4, 2.2], [-0.6, 37, 1.7], [7, 33.8, 2]])));
  k.part((d) => d.turn(0, 37.4, 43, () => 4, C.cream));
  k.part((d) => cap(d, 0, 41.6, 8.4, 7.2, 1.8).over((o) => dots(o, [[-3.6, 44, 1.7], [3.2, 45.6, 1.6]])));
  k.part((d) => { d.ball(-4, 5.6, 5.4, C.teal); d.over((o) => o.line([[-5.8, 0], [-5.8, 11]], 0.8, C.teal[2]).line([[-2.2, 0], [-2.2, 11]], 0.8, C.teal[2])); });
  k.dot(-1.4, 6, C.yellow[0], Math.max(1, Math.round(1.6 * s)));
  pane(6.6, 7, 2.4, 0); pane(-1.4, 27.2, 2.4, 2);
  return k.q;
}

// Đêm: đài thiên văn trên cụm pha lê.
function observatory(s, f = 0) {
  const k = pen(42, 49, s);
  shard(k, -15, 5, 24, C.pink, -1); shard(k, 15.4, 4.8, 20, ICE, 1);
  k.part((d) => d.turn(0, 0, 8, (t) => 17 - 5 * t, C.stone));
  k.part((d) => d.turn(0, 6, 23, () => 11.4, C.white));
  k.part((d) => { d.ell(0, 23, 13.4, 14, C.violet).cut((x, y) => y < 23); d.over((o) => o.poly([[-1.4, 22], [-1, 38], [5.6, 38], [8, 22]], mix(C.violet[2], INK, 0.6)).line([[-2, 23], [-1.4, 37]], 1, C.violet[0])); });
  k.part((d) => d.box(-14, 20.4, 14, 23.6, C.violet));
  // Ống kính chếch đúng 45 độ để mép bậc đều.
  const tube = (a, b, w) => [[2 + a - w, 26 + a + w], [2 + b - w, 26 + b + w], [2 + b + w, 26 + b - w], [2 + a + w, 26 + a - w]];
  const lit = (c) => (u, v) => c[u + v < -0.24 ? 0 : u + v > 0.3 ? 2 : 1];
  k.part((d) => d.poly(tube(1, 14, 2.6), C.white[1]).over((o) => o.poly(tube(0, 15, 3).map(([x, y], i) => (i < 2 ? [x, y] : [x - 4, y + 4])), C.white[0]).poly(tube(0, 15, 3).map(([x, y], i) => (i > 1 ? [x, y] : [x + 4.4, y - 4.4])), C.white[2])));
  k.part((d) => d.poly(tube(12, 15.6, 3.4), C.yellow[1]).over((o) => o.poly(tube(11, 17, 4).map(([x, y], i) => (i < 2 ? [x, y] : [x - 5, y + 5])), C.yellow[0]).poly(tube(11, 17, 4).map(([x, y], i) => (i > 1 ? [x, y] : [x + 6, y - 6])), C.yellow[2])));
  k.part((d) => d.poly(tube(3.6, 5.6, 3), C.yellow));
  k.part((d) => d.box(-7.6, 12, -2.8, 17, C.yellow[1]).over((o) => o.line([[-5.2, 12], [-5.2, 17]], 0.8, C.wood[2]))).part((d) => { d.ell(3.6, 12, 3.6, 4.6, C.violet).box(0, 5, 7.2, 12, C.violet[1]).over((o) => o.box(5.8, 5, 7.2, 13, C.violet[2]).box(0, 5, 1.2, 12, C.violet[0])); });
  shard(k, -10, 4, 14, ICE, -0.8); shard(k, 11, 4, 13, C.pink, 0.8); shard(k, -4, 3.2, 8.4, C.pink);
  k.twinkle(18, 46, [0, 1, 2, 1][f]); k.twinkle(-11, 43, [2, 1, 0, 1][f]);
  return k.q;
}

/* ---------- đồ trang trí theo chủ đề: chừng 16 tới 26 đơn vị ---------- */
const blend = (a, b, k) => a.map((c, i) => mix(c, b[i], k)), ORANGE = [mix(C.yellow[0], C.coral[0], 0.45), mix(C.yellow[1], C.coral[1], 0.45), mix(C.yellow[2], C.coral[2], 0.55)];
const AQUA = [mix(C.blue[0], C.white[0], 0.65), C.blue[0], C.blue[1]], px = (k, n) => Math.max(1, Math.round(n * k.s));

function flag(s) {
  const k = pen(21, 26, s), wave = (x) => Math.sin((x + 5) * 0.52) * 1.3, xs = Array.from({ length: 9 }, (_, i) => -5 + i * 1.8);
  k.part((d) => d.ell(-5, 0, 5, 3.8, C.green).cut((x, y) => y < 0));
  k.part((d) => d.box(-6, 1, -4.2, 24, C.wood)).part((d) => d.ball(-5, 24, 1.5, C.yellow));
  return k.part((d) => {
    const strip = (lo, hi, c) => d.poly([...xs.map((x) => [x + 1, hi + wave(x)]), ...xs.toReversed().map((x) => [x + 1, lo + wave(x)])], (u) => c[Math.cos((u + 1) * 4.2) > 0.55 ? 0 : Math.cos((u + 1) * 4.2) < -0.5 ? 2 : 1]);
    strip(12, 22, C.coral); strip(15.4, 18.6, C.cream);
  }).q;
}

function satellite(s, f = 0) {
  const k = pen(26, 23, s), lamp = (x, y, on, c) => k.dot(x, y, on ? c[0] : c[2], px(k, 1.6));
  k.part((d) => d.line([[-2.6, 6], [-7, 0.6]], 1.5, C.stone[1]).line([[2.6, 6], [7, 0.6]], 1.5, C.stone[2]).box(-9, 0, -5.4, 1.4, C.stone[0]).box(5.4, 0, 9, 1.4, C.stone[1]));
  k.part((d) => d.box(-8, 9, 8, 10.6, C.stone));
  for (const m of [-1, 1]) k.part((d) => { const a = m < 0 ? -13 : 6.4; d.box(a, 5.6, a + 6.6, 14, C.blue).over((o) => o.box(a, 9.4, a + 6.6, 10.2, C.blue[2]).box(a + 3, 5.6, a + 3.8, 14, C.blue[2]).line([[a + 1.4, 11.6], [a + 2.2, 12.4]], 0.8, C.white[0])); });
  // Chảo ăng-ten ngửa lên trời, đầu thu ở giữa.
  k.part((d) => d.box(-1, 14, 1, 17, C.stone)).part((d) => d.ell(0, 21.6, 6.4, 6, (u, v) => C.white[u < -0.3 ? 0 : u > 0.4 ? 2 : 1]).cut((x, y) => y > 20.4).ell(0, 20.4, 6.4, 1.7, C.stone[1]).over((o) => o.ell(-0.6, 20.8, 5, 0.9, C.stone[2]))).part((d) => d.ball(0, 21.6, 1.4, f % 2 ? C.coral : [C.white[0], C.coral[0], C.coral[1]]));
  k.part((d) => d.box(-5, 4.4, 5, 15, C.yellow).over((o) => o.box(-5, 8.6, 5, 9.4, C.yellow[2])));
  for (const [i, x] of [-3.4, -0.8, 1.8].entries()) lamp(x, 13, f === i, C.teal);
  lamp(-3.4, 7.4, f === 3, C.red); k.dot(-0.6, 7.4, C.wood[2], px(k, 3.8), px(k, 1.5));
  return k.q;
}

function rover(s) {
  const k = pen(25, 20, s), dark = mix(C.wood[2], INK, 0.55), wheel = (x, y, r, c, hub) => k.part((d) => d.ball(x, y, r, c).over((o) => o.ball(x, y, 1.1, hub)));
  for (const x of [-5, 2.8, 10]) wheel(x, 4.6, 2.5, [C.wood[2], dark, dark], C.wood[2]); // ba bánh bên kia
  k.part((d) => d.box(-7.4, 12, -5.8, 15, C.stone)).part((d) => d.box(-12, 14.4, -1.4, 17, C.blue).over((o) => { for (const x of [-9, -5.4]) o.box(x, 14.4, x + 0.8, 17, C.blue[2]); }));
  k.part((d) => d.box(4.2, 11, 5.8, 16, C.stone)).part((d) => d.box(1.4, 14.8, 9.4, 20, C.white)).part((d) => d.ball(6.8, 17.2, 1.9, C.teal));
  k.part((d) => d.box(-11.4, 6, 9.8, 12.4, C.white).over((o) => o.box(-11.4, 7.4, 9.8, 9, C.coral[1])));
  k.dot(-9.4, 11.4, C.yellow[1], px(k, 1.4)); k.dot(-6.8, 11.4, C.teal[1], px(k, 1.4));
  for (const x of [-8.8, -1, 6.8]) wheel(x, 3.2, 3.2, [C.wood[1], C.wood[2], dark], C.cream[1]);
  return k.q;
}

function helmetpot(s) {
  const k = pen(18, 26, s), pane = (d, e, c) => d.box(-5 - e, 4.8 - e, 6 + e, 9 + e, c).box(-4.2 - e, 3.6 - e, 5.2 + e, 10.2 + e, c).box(-3 - e, 2.8 - e, 4 + e, 11 + e, c);
  k.part((d) => d.line([[0, 14], [0, 19]], 1.4, C.green[1])).part((d) => d.ell(-4, 16.6, 3.4, 1.6, C.green)).part((d) => d.ell(4, 17, 3.4, 1.6, C.green));
  k.part((d) => { for (const [i, c] of [[4, 2], [3, 1], [0, 1], [2, 0], [1, 0]]) { const a = Math.PI * (0.5 + i * 0.4); d.ball(Math.cos(a) * 2.8, 20.8 + Math.sin(a) * 2.7, 2.1, C.pink[c]); } }).part((d) => d.ball(0, 20.8, 1.4, C.yellow), C.pink[2]);
  k.part((d) => d.box(-5, 12.6, 5, 15.2, C.stone));
  k.part((d) => d.ell(0, 6.6, 8.6, 8, C.white)).part((d) => d.box(-9, 4.6, -7, 9, C.coral));
  return k.part((d) => { pane(d, 0.9, C.yellow[1]); pane(d, 0, C.blue[1]); d.over((o) => o.box(-5, 1, 6, 4.4, C.blue[2]).line([[-2.6, 7.6], [0.2, 10.4]], 1.2, C.white[0]).line([[-1, 6], [2.6, 9.6]], 0.8, C.blue[0])); }).q;
}

function spiraltree(s) {
  const k = pen(21, 27, s);
  k.part((d) => d.turn((t) => 0.8 * Math.sin(t * 3), 0, 11, (t) => 1.7 + 1.6 * (1 - t) ** 4, C.wood)).part((d) => d.ell(4.4, 6, 2.4, 1.6, ORANGE)).line([[1.6, 5], [3, 5.6]], 1, C.wood[2]);
  return k.part((d) => { d.ell(0, 17, 10, 9.6, ORANGE); const p = spiral(0, 17, 7.6, 1.75, 1.3, 0.1); d.over((o) => o.line(p.map(([x, y]) => [x + 0.7, y - 0.8]), 1.4, ORANGE[0]).line(p, 1.6, ORANGE[2])); }).q;
}

function fossil(s) {
  const k = pen(24, 18, s);
  k.part((d) => { d.poly([[-12, 0], [-11.4, 6], [-8, 12.4], [-3, 16.6], [4, 17.6], [9, 14], [11.6, 7], [12, 0]], (u, v) => C.stone[u * 0.7 + v < -0.62 ? 0 : u * 0.8 + v * 0.5 > 0.5 ? 2 : 1]); d.over((o) => o.line([[-8.6, 3.4], [-6.6, 3.4]], 1, C.stone[2]).line([[7.4, 13], [9, 11.4]], 1, C.stone[1]).line([[-9, 8], [-8, 8]], 1, C.stone[2])); });
  k.part((d) => { d.ball(0.6, 8, 5.8, C.cream); d.over((o) => o.line(spiral(0.6, 8, 4.2, 1.7, 0.4, 0.1), 1, C.wood[1])); }, C.stone[2]);
  return k.q;
}

function windmill(s, f = 0) {
  const k = pen(24, 29, s);
  k.part((d) => d.turn(0, 0, 17, (t) => 6 - 2.4 * t, C.cream).over((o) => o.box(-6, 9, 6, 10.4, C.coral[1]).box(-6, 0, 6, 1.4, C.cream[2])));
  k.part((d) => d.ell(0, 16.4, 5, 5.4, C.coral).cut((x, y) => y < 15.4)).part((d) => d.ell(0, 2.6, 2, 3.6, C.teal));
  for (let i = 0; i < 4; i++) {
    const a = -((f / 6 + i + 0.35) * Math.PI) / 2, at = (r, e) => [Math.cos(a) * r - Math.sin(a) * e, 17.4 + Math.sin(a) * r + Math.cos(a) * e];
    k.part((d) => d.poly([at(0, -0.8), at(11, -0.8), at(11, 3.2), at(3, 3.2), at(2.4, 0.8), at(0, 0.8)], C.white[0]).over((o) => o.poly([at(0, 1.6), at(12, 1.6), at(12, 4), at(0, 4)], C.white[2])));
  }
  return k.part((d) => d.ball(0, 17.4, 1.7, C.yellow)).q;
}

function glowshrooms(s, f = 0) {
  const k = pen(24, 19, s), l = [0, 0.34, 0.7, 1, 0.7, 0.34][f], c = blend(C.teal, [C.white[0], C.teal[0], mix(C.teal[0], C.teal[1], 0.5)], l), stem = blend(C.cream, [C.white[0], mix(C.cream[0], C.teal[0], 0.4), mix(C.cream[1], C.teal[0], 0.5)], l);
  for (const [x, h, r, lean] of [[-7, 9.6, 4.6, -0.8], [7.6, 7.6, 4, 0.8], [0.4, 14, 6.2, 0]]) {
    k.part((d) => d.turn((t) => x - lean * (1 - t), 0, h, (t) => r * (0.36 + 0.12 * (1 - t) ** 2), stem));
    k.part((d) => cap(d, x, h - 1, r, r * 0.86, r * 0.24, c).over((o) => o.ball(x - r * 0.3, h + r * 0.26, r * 0.16, C.white[0]).ball(x + r * 0.42, h + r * 0.12, r * 0.15, mix(c[0], C.white[0], 0.5))));
  }
  // Bào tử sáng bay lên.
  for (const [x, y, i] of [[-6, 13, 0], [8.6, 11.6, 3], [-3.6, 14.6, 4]]) { const n = (f + i) % 6; if (n < 4) k.dot(x + (n % 2) * 0.8, y + n * 1.1, n > 2 ? C.teal[0] : C.white[0]); }
  return k.q;
}

function fern(s) {
  const k = pen(24, 24, s);
  // Ba lá non cuộn tròn, lá sau cao và sẫm hơn.
  for (const [x, y, r, m, c] of [[2, 19, 4.6, 1, 1], [-6.6, 12, 4.2, -1, 0], [7.4, 9, 3.8, 1, 0]]) {
    const root = c ? -1 : m * 2, stem = [[root, 0], [(root + x - m * r) / 2 - m * 0.6, y * 0.42], [x - m * (r - 1), y]];
    k.part((d) => { d.line(stem, 2.1, C.teal[c + 1]).line(stem.map(([a, b]) => [a - 0.5, b]), 0.9, C.teal[c]).ball(x, y, r, C.teal[2]); d.over((o) => o.line(spiral(x, y, r - 0.7, m * 1.5, m > 0 ? Math.PI : 0, 0.05), 1.3, c ? C.teal[1] : (q) => C.teal[q < 0.45 ? 0 : 1])); }).part((d) => d.ell(stem[1][0] - m * 2, stem[1][1] + 0.4, 2, 1.2, C.teal[c]));
  }
  return k.q;
}

function lantern(s, f = 0) {
  const k = pen(19, 26, s), l = [0, 0.5, 1, 0.5][f], c = blend(C.yellow, [C.white[0], mix(C.yellow[0], C.yellow[1], 0.3), C.yellow[1]], l), sway = [0, 0.7, 0, -0.7][f], X = 2.4;
  // Cột cong như cây gậy kẹo.
  const post = [[-6.6, 1], [-6.6, 20], ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return [-2.1 + Math.cos(a) * 4.5, 20.4 + Math.sin(a) * 4.4]; })];
  k.part((d) => d.line(post, 2.1, C.violet[1]).line(post.map(([x, y]) => [x - 0.5, y + 0.5]), 0.9, C.violet[0])).part((d) => d.box(-8.8, 0, -4.4, 2.8, C.stone));
  k.line([[X, 19], [X + sway, 16.6]], 1, INK);
  k.part((d) => { const star = starPoints(0, 0, 6.8).map(([x, y]) => [X + sway + x, 10.4 - y]), mid = [X + sway, 10.4]; d.poly(star, c[1]); d.over((o) => o.poly([star[7], star[8], star[9], star[0], mid], c[0]).poly([star[2], star[3], star[4], star[5], mid], c[2]).ball(mid[0], 10, 1.9, C.white[0])); });
  if (f === 2) for (const [x, y] of [[-3.4, 14], [8.4, 15.4], [8.6, 4.4], [-3, 4]]) k.dot(x, y, C.yellow[0]);
  return k.q;
}

function bluecrystal(s, f = 0) {
  const k = pen(24, 23, s);
  for (const [i, [x, w, h, l]] of [[-6.4, 3.4, 14, -2], [6.6, 3.6, 16, 2], [0, 4.6, 22.6, 0], [-3.6, 2.8, 8, -0.8], [4.4, 2.8, 7, 0.8]].entries()) { const n = (f + 4 - (i % 4)) % 4; shard(k, x, w, h, n === 1 ? [C.white[0], mix(AQUA[0], AQUA[1], 0.6), AQUA[2]] : AQUA, l, 0, n === 3 ? null : 0.3 + n * 0.5); }
  k.twinkle(...[[0, 0, -1], [-1.4, 17, 1], [-1.4, 17, 2], [8, 11, 1]][f]);
  return k.q;
}

function meteor(s, f = 0) {
  const k = pen(26, 23, s), hot = [C.yellow[1], C.yellow[0], C.yellow[1], C.coral[0]][f], rock = [C.stone[1], C.stone[2], mix(C.stone[2], INK, 0.45)], n = [0, 1.4, 0.4, -1][f];
  // Đuôi lửa còn vương về phía nó bay tới.
  const tail = (z) => [[-3, 13 - z], [2.4, 18.4 + n * 0.5 - z * 1.6], [3.4, 15 - z * 0.6], [9.4 + n * 0.4 - z, 22 + n * 0.6 - z * 2.4], [8.8 - z * 0.6, 15.6 - z], [12.4 - z * 1.8, 15.4 - n * 0.6 - z], [9.4 - z, 8.6], [4, 3]];
  k.part((d) => d.poly(tail(0), C.coral[1]).over((o) => o.poly(tail(1.3), C.yellow[1])));
  k.part((d) => d.ball(-1.6, 8, 7.4, rim(rock)).over((o) => { o.ball(-4.4, 11, 1.7, rock[2]).ball(2.4, 5.4, 1.4, rock[2]); o.line([[-8, 6.4], [-5.4, 5.6], [-3.4, 8], [-1, 6], [0, 2]], 1.6, C.coral[1]).line([[-1.6, 13], [1, 10.4], [4.4, 11.2]], 1.6, C.coral[1]).line([[-5.4, 5.6], [-3.4, 8], [-1, 6]], 0.8, hot).line([[-0.6, 12], [1, 10.4], [3, 10.8]], 0.8, hot); }));
  k.part((d) => d.ell(-7, 0, 5.6, 3.6, C.violet).ell(7, 0, 5.6, 3.2, C.violet).ell(0, 0, 6, 2.2, C.violet));
  for (const [x, y, i] of [[-8, 16, 0], [-4, 18.6, 2], [11.4, 19, 1]]) if ((f + i) % 4 < 2) k.dot(x, y + ((f + i) % 4) * 1.6, i % 2 ? C.yellow[0] : C.coral[0]);
  return k.q;
}

function egg(s, f = 0) {
  const k = pen(20, 23, s), lean = [0, 0, 0, -1.6, 1.6, 0][f], bend = (t) => lean * t, half = (t) => 7.4 * Math.sqrt(1 - ((t - 0.42) / (t < 0.42 ? 0.42 : 0.58)) ** 2) * (1 - 0.12 * Math.max(0, t - 0.42));
  k.part((d) => d.ell(0, 3, 9.2, 2.4, C.wood[2]));
  k.part((d) => { d.turn(bend, 1.8, 22, half, C.cream); d.over((o) => { for (const [x, y, r, c] of [[-3, 14.6, 2.1, C.coral], [3.4, 11.4, 2.4, C.coral], [-4, 8, 1.7, C.teal], [1.4, 17.4, 1.3, C.teal], [6.4, 15.6, 1.3, C.coral], [0, 6.6, 1.2, C.coral]]) o.ell(x + bend((y - 1.8) / 20), y, r, r * 1.05, [c[0], c[1], c[1]]); o.line([[-4.4 + lean * 0.8, 17], [-5.2 + lean * 0.6, 14.8]], 1, C.white[0]); }); });
  k.part((d) => { d.ell(0, 2.4, 9.4, 2.9, C.wood).cut((x, y) => y > 4 - 1.8 * Math.sqrt(Math.max(0, 1 - (x / 9.8) ** 2))); d.over((o) => { for (const [a, b, c] of [[-8, 2.8, 0], [-3.4, 1.8, 0], [2, 1, 2], [6, 2.4, 2], [-6, 1, 2]]) o.line([[a, b], [a + 2.6, b + (c ? 0.8 : -0.8)]], 0.8, C.wood[c]); }); });
  return k.q;
}

/* ---------- Hành tinh Hai Mùa: tuyết bên trái, hoa bên phải ---------- */
export const SNOW = ["#ffffff", "#e4edfe", "#b3c6ee"], FROST = ["#86bfd2", "#4c8fb0", "#356b93"], BLOOM = ["#ffe6f0", "#ffb0cd", "#e67ba4"], ROSE = ["#ff9dc0", "#e2709c", "#b44c7c"], BARK = ["#b98068", "#8a5348", "#5e3437"];
// Một búi lá phủ tuyết: lá lạnh thò ra ở mép dưới.
const snowball = (d, x, y, r, c = SNOW) => d.ball(x, y, r, FROST).ell(x - r * 0.04, y + r * 0.24, r * 0.97, r * 0.78, c);
// Cánh hoa hay bông tuyết rơi: list [x, y đầu, y cuối, pha], n khung một vòng.
const drift = (k, list, f, n, c, sway = 1.2) => { for (const [x, y0, y1, i] of list) { const t = (f / n + i) % 1; k.dot(x + Math.sin(t * 6.283 + i * 9) * sway, y0 + (y1 - y0) * t, c, px(k, 1.1)); } };

function twotree(s, f = 0) {
  const k = pen(46, 53, s);
  k.part((d) => d.ell(-9, 0, 11, 4.4, SNOW).cut((x, y) => y < 0)).part((d) => d.ell(10, 0, 11, 3.6, C.green).cut((x, y) => y < 0));
  k.part((d) => d.line([[-1, 14], [-7, 21], [-12, 28]], 3.4, BARK[1]).line([[1, 14], [7, 21], [12, 28]], 3.4, BARK[1]).turn(0, 0, 26, (t) => 3.6 + 4 * (1 - t) ** 4, BARK).over((o) => o.line([[-2, 13], [-8, 20]], 1.2, BARK[0]).line([[1, 4], [0.4, 11]], 1, BARK[2]).line([[-1.6, 7], [-2, 15]], 0.8, BARK[0]).ell(-5.6, 1, 4.6, 2.8, SNOW[0])));
  k.part((d) => {
    d.ball(0, 33, 7, ROSE[2]);
    for (const [x, y, r] of [[14.6, 28.6, 6.2], [5.4, 27.6, 5.8]]) d.ball(x, y, r, ROSE);
    for (const [x, y, r] of [[-14.6, 28.6, 6.2], [-5.4, 27.6, 5.8], [-16.4, 36, 6.4], [-8, 35.4, 7.4]]) snowball(d, x, y, r);
    for (const [x, y, r, c] of [[16.4, 36, 6.4, 1], [8, 35.4, 7.4, 1], [11.6, 43, 6.8, 0], [4, 47, 6, 0]]) d.ball(x, y, r, c ? [BLOOM[0], ROSE[0], ROSE[1]] : BLOOM);
    for (const [x, y, r] of [[-11.6, 43, 6.8], [-4, 47, 6]]) snowball(d, x, y, r);
    d.ball(5.4, 39, 5.2, BLOOM); snowball(d, -5.4, 39.4, 5.2);
    d.over((o) => { for (const [x, y] of [[13, 38], [17.6, 34], [8.6, 31], [14, 27], [9.4, 45.6], [4.6, 36.6], [15.6, 43], [3, 49.4]]) o.dot(x, y, C.white[0], px(k, 1.3)); });
  });
  for (const [x, y, h] of [[-17.4, 23, 4], [-12.6, 22.6, 2.6], [-6.4, 22, 3.6]]) k.part((d) => d.poly([[x - 1.1, y + 0.6], [x + 1.1, y + 0.6], [x, y - h]], AQUA[0]), null);
  for (const [x, y, c] of [[10, 2.4, C.yellow[1]], [15, 1.6, C.white[0]], [6.6, 1.2, C.pink[1]]]) k.dot(x, y, c, px(k, 1.4));
  drift(k, [[-15, 21, 3, 0], [-9.6, 20, 4, 0.55]], f, 8, C.white[0]); drift(k, [[13, 21, 2, 0.3], [17.4, 22, 3, 0.8]], f, 8, ROSE[0], 1.8);
  return k.q;
}

function snowpine(s) {
  const k = pen(21, 34, s), g = ["#5fb3ae", "#37868f", "#26647a"];
  k.part((d) => d.box(-1.8, 0, 1.8, 6, BARK));
  for (const [y, r, h] of [[3.6, 9.6, 13], [12, 7.8, 12], [20.6, 5.9, 12.8]]) k.part((d) => d.turn(0, y, y + h, (t) => 0.7 + r * (1 - t) ** 0.86, (u, t) => (t > 0.2 + 0.13 * (Math.floor((u + 1) * r * 0.42 + 0.5) % 2) ? SNOW[u < -0.2 ? 0 : u > 0.34 ? 2 : 1] : g[u < -0.4 ? 0 : u > 0.12 ? 2 : 1])).cut((a, b) => b < y + 1.6 && Math.abs(Math.round(a / 1.7)) % 2 === 1));
  return k.part((d) => d.ell(0, 0, 8, 2.6, SNOW).cut((x, y) => y < 0)).q;
}

function blossom(s, f = 0) {
  const k = pen(28, 30, s);
  k.part((d) => d.line([[0.6, 7], [6, 13], [8, 17]], 2, BARK[1]).turn((t) => -1.4 * Math.sin(t * 3.4), 0, 16, (t) => 1.7 + 2 * (1 - t) ** 4, BARK));
  k.part((d) => {
    for (const [x, y, r] of [[-8.4, 15.4, 4.6], [9, 15, 4.4], [0.4, 15.6, 4.6]]) d.ball(x, y, r, ROSE);
    for (const [x, y, r, c] of [[9.4, 20, 4.8, 1], [-8.8, 20.4, 5.2, 0], [4, 23.6, 5.6, 1], [-3.2, 24.2, 5.8, 0], [0.8, 19.4, 5, 0]]) d.ball(x, y, r, c ? [BLOOM[0], ROSE[0], ROSE[1]] : BLOOM);
    d.over((o) => { for (const [x, y] of [[-10, 17], [-5.4, 21], [2.4, 20.4], [7.4, 24], [10.6, 19], [-1, 26], [1, 15.4]]) o.dot(x, y, C.white[0], px(k, 1.2)); });
  });
  drift(k, [[-7, 11, 1, 0.1], [6.4, 11, 0.6, 0.6], [11, 12, 1, 0.9]], f, 8, ROSE[0], 1.8);
  return k.q;
}

function snowman(s, f = 0) {
  const k = pen(22, 25, s), nod = f > 3 ? 2 : 0; // thong thả vẫy hai tay cành cây
  k.line([[-5, 9], [-9.6, 13 + nod]], 1.1, BARK[2]).line([[-8.6, 12], [-10.4, 11.4]], 1, BARK[2]).line([[5, 9], [9.6, 13.4 - nod]], 1.1, BARK[2]).line([[8.4, 12.2], [8.4, 14.6]], 1, BARK[2]);
  k.part((d) => d.ell(0, 5.8, 7.4, 6.6, SNOW).cut((x, y) => y < 0)).part((d) => d.ball(0, 15, 5.4, SNOW));
  k.part((d) => d.box(-5, 9.8, 5, 11.8, C.coral).box(1.4, 5.6, 4, 10.6, [C.coral[1], C.coral[1], C.coral[2]]));
  k.dot(-2.8, 16.8, INK, px(k, 1.4)).dot(1.4, 16.8, INK, px(k, 1.4)); k.part((d) => d.poly([[-0.6, 15.4], [-0.6, 13.4], [4.4, 13.8]], (u, v) => C.coral[v > 0.2 ? 2 : 1]), null);
  k.dot(-1.2, 7.8, INK, px(k, 1.1)).dot(-1.2, 4.6, INK, px(k, 1.1)).ell(-3.8, 14, 1, 0.8, C.pink[0]);
  // Mầm cây mọc trên đầu: mùa xuân sắp sang.
  k.part((d) => d.box(-0.6, 19.4, 0.6, 22, C.green[1]).ell(-2.4, 22.8, 2.6, 1.6, C.green).ell(2.4, 23.2, 2.6, 1.6, C.green));
  return k.q;
}

// Khóm hoa đội tuyết mọc lên, một con bướm vỗ cánh ở trên.
function tulips(s, f = 0) {
  const k = pen(26, 22, s), w = [2.9, 2.1, 0.8, 2.1][f], y = 18 + [0, 0.6, 1, 0.4][f];
  for (const [x, h, c] of [[-6, 8, C.yellow], [5.8, 9, C.coral], [0, 11.6, C.pink]]) k.part((d) => d.box(x - 0.6, 0, x + 0.6, h, C.green[2]).ell(x - 2.4, 3.6, 1.2, 3.4, C.green).ell(x + 2.4, 3, 1.2, 3, C.green)).part((d) => { d.ell(x, h, 2.8, 3, c).box(x - 2.8, h, x + 2.8, h + 2.4, c[1]).cut((a, b) => b > h + 1 + Math.abs(Math.abs(a - x) - 1.4) * 1.4); d.over((o) => o.box(x - 3, h - 1, x - 1.6, h + 3, c[0])); });
  k.part((d) => d.ell(-5, 0, 5.6, 3, SNOW).ell(4, 0, 6.6, 2.4, SNOW).cut((a, b) => b < 0));
  return k.part((d) => d.ell(7 - w * 0.9, y + 1, w, 2.2, C.violet).ell(7 + w * 0.9, y + 1, w, 2.2, [C.violet[0], C.violet[1], C.violet[1]]).ell(7 - w * 0.6, y - 1.4, w * 0.7, 1.4, C.violet[1]).ell(7 + w * 0.6, y - 1.4, w * 0.7, 1.4, C.violet[1]).box(6.6, y - 2.4, 7.4, y + 2.2, INK)).q;
}

/* ---------- Hành tinh Chuông: mái ngói đỏ, chuông vàng ---------- */
export const TILE = ["#ff9a7a", "#e2553f", "#ab3338"], PLUM = "#4a2b52"; export const GOLD = ["#fff3ae", "#fac83f", "#d18a28"];
// Chuông treo ở (x, y) là quai, cao h, lắc một góc a (độ).
export const bell = (k, x, y, h, a = 0, c = GOLD, ink = INK) => {
  const q = a * 0.01745, at = (u, v) => [x + u * Math.cos(q) + v * Math.sin(q), y - v * Math.cos(q) + u * Math.sin(q)], w = (t) => h * (t < 0.72 ? 0.2 + 0.24 * Math.sin((t / 0.72) * 1.57) : 0.44 + 0.62 * (t - 0.72) ** 1.15), side = (u0, u1, t0 = 0.08) => [...Array.from({ length: 9 }, (_, i) => t0 + (i * (1 - t0)) / 8).map((t) => at(u0 * w(t), t * h)), ...Array.from({ length: 9 }, (_, i) => 1 - (i * (1 - t0)) / 8).map((t) => at(u1 * w(t), t * h))];
  k.part((d) => d.ball(...at(-a * 0.02, h * 1.04), h * 0.15, [c[1], c[2], c[2]]), ink);
  return k.part((d) => { d.ball(...at(0, h * 0.06), h * 0.13, c[2]).poly(side(-1, 1), c[1]); d.over((o) => { o.poly(side(-1.3, -0.42), c[0]).poly(side(0.4, 1.4), c[2]).line([at(-h, h * 0.82), at(h, h * 0.82)], 0.9, c[2]); }); }, ink);
};
// Mái ngói đầu hồi: chân mái rộng 2w ở y, cao h, các hàng ngói so le.
export const gable = (k, x, y, w, h, c = TILE) => k.part((d) => { d.poly([[x - w, y], [x - w * 0.84, y + h * 0.16], [x, y + h], [x + w * 0.84, y + h * 0.16], [x + w, y]], c[1]); d.over((o) => { o.poly([[x, y - 1], [x, y + h + 1], [x + w + 1, y + h * 0.2], [x + w + 1, y - 1]], mix(c[1], c[2], 0.75)); for (let j = 2.6, i = 0; j < h; j += 2.8, i++) o.line([[x - w, y + j], [x + w, y + j]], 0.8, (t) => (Math.floor(t * w * 0.9 + i * 0.5) % 2 ? c[2] : null)); o.line([[x - w, y + 1], [x, y + h + 1]], 1.1, c[0]); }); });
export const win = (k, x, y, r, h, c = C.yellow) => k.part((d) => d.box(x - r, y, x + r, y + h, c[1]).ell(x, y + h, r, r, c[1]).over((o) => o.box(x - r, y, x - r * 0.1, y + h + r, c[0])), BARK[2]);

function belltower(s, f = 0) {
  const k = pen(46, 55, s), a = [0, 18, 0, -18][f], wall = ["#fff4dc", "#f3d9b4", "#cfa287"];
  // Hai nhà nhỏ tựa vào chân tháp.
  k.part((d) => d.box(-20, 0, -7, 11, wall)).part((d) => d.box(7, 0, 19, 8, wall)); gable(k, -14, 10, 8.4, 9.4); gable(k, 13.6, 7.4, 7.6, 7.4, C.teal);
  win(k, -16, 3.6, 1.5, 3); win(k, -11.4, 3.6, 1.5, 3); win(k, 14.4, 2.6, 1.6, 2.4);
  k.part((d) => d.box(-9, 0, 9, 29, (u) => wall[u < -0.5 ? 0 : u > 0.42 ? 2 : 1]).over((o) => { o.box(-9, 0, 9, 1.6, wall[2]); for (const [x, y] of [[-7, 20], [-4.4, 22], [3.4, 16], [-7.4, 9], [2.4, 25.6], [-1, 12.4]]) o.box(x, y, x + 2.6, y + 1.1, wall[2]); }));
  k.part((d) => d.box(-3.4, 0, 3.4, 6, C.teal[1]).ell(0, 6, 3.4, 3.6, C.teal[1]).over((o) => o.box(-3.4, 0, -1.6, 10, C.teal[0]).box(1.8, 0, 3.4, 10, C.teal[2])));
  win(k, 0, 15.4, 1.9, 4);
  // Lầu chuông: vòm tối, hai cột, chuông lắc.
  k.part((d) => d.box(-8, 29, 8, 43, PLUM)).part((d) => d.box(-9, 29, -5.8, 43, wall[0]).box(5.8, 29, 9, 43, wall[2]).box(-9, 39.6, 9, 43, wall[1]).ell(0, 38.6, 5.8, 3.2, wall[1]).cut((x, y) => (x / 5.8) ** 2 + ((y - 36.4) / 4.6) ** 2 < 1 || (Math.abs(x) < 5.8 && y < 36.4)));
  bell(k, 0, 40, 8.6, a); k.part((d) => d.box(-10.4, 27.4, 10.4, 30, C.coral)).part((d) => d.box(-10.4, 42, 10.4, 44, C.cream));
  gable(k, 0, 43.4, 12, 9.4); k.part((d) => d.ball(0, 53.4, 1.7, GOLD));
  if (f % 2) for (const m of [-1, 1]) k.line(Array.from({ length: 6 }, (_, i) => { const q = (i / 5 - 0.5) * 1.3; return [m * (11.6 + Math.cos(q) * 2.6), 36 + Math.sin(q) * 4.4]; }), 1, C.yellow[0]);
  return k.q;
}

// Đồng hồ quả lắc biết đứng: mặt đồng hồ là mặt nhà.
function clockhouse(s, f = 0) {
  const k = pen(28, 37, s), a = [0, 0.32, 0, -0.32][f], wood = ["#e0a978", "#bd7a55", "#864c40"];
  k.part((d) => d.box(-10, 0, 10, 22, (u) => wood[u < -0.6 ? 0 : u > 0.5 ? 2 : 1]).over((o) => o.box(-10, 0, 10, 1.6, wood[2]))); gable(k, 0, 20.4, 13.6, 14.6);
  k.part((d) => d.box(3.6, 0, 8, 5, C.teal[1]).ell(5.8, 5, 2.2, 2, C.teal).over((o) => o.box(6.8, 0, 8, 8, C.teal[2])));
  // Quả lắc trong ô kính.
  k.part((d) => d.box(-7.6, 1.6, 1.2, 9, PLUM), wood[2]); k.line([[-3.2, 9], [-3.2 + Math.sin(a) * 5, 9 - Math.cos(a) * 5]], 0.9, GOLD[1]).ell(-3.2 + Math.sin(a) * 5, 9 - Math.cos(a) * 5, 1.7, 1.7, GOLD);
  k.part((d) => d.ball(0, 17, 7.6, GOLD)).part((d) => d.ball(0, 17, 5.7, C.cream[0]).over((o) => { for (let i = 0; i < 12; i += 3) o.dot(Math.sin(i * 0.5236) * 4.7 - 0.4, 17.4 + Math.cos(i * 0.5236) * 4.7, C.wood[1], px(k, 1)); o.line([[0, 17], [0, 20.6]], 1.1, INK).line([[0, 17], [2.8, 15.6]], 1.1, C.coral[2]); }), C.wood[2]);
  return win(k, 0, 27, 1.5, 1.8).q;
}

// Cột gỗ có mái ngói con, treo một quả chuông.
function bellpost(s, f = 0) {
  const k = pen(23, 28, s), a = [0, 16, 0, -16][f];
  k.part((d) => d.box(-8.4, 0, -2, 2.6, C.stone)).part((d) => d.box(-6.4, 2, -4, 22, C.wood).line([[-4.6, 13], [0, 19.4]], 1.6, C.wood[2]).box(-6.4, 18.6, 8, 21, C.wood));
  gable(k, 0.6, 20.6, 9.4, 5.6); k.line([[3.4, 19], [3.4, 17]], 1, INK); bell(k, 3.4, 17.6, 8.6, a);
  k.part((d) => d.box(3 + a * 0.05, 3.4, 4 + a * 0.05, 7.4, C.coral[1]), null);
  if (f % 2) k.line([[9, 13.4], [9.8, 11.4], [9, 9.4]], 0.9, C.yellow[0]).line([[-2, 13.4], [-2.8, 11.4], [-2, 9.4]], 0.9, C.yellow[0]);
  return k.q;
}

function alarm(s, f = 0) {
  const k = pen(24, 23, s), on = f > 7, m = on ? (f % 2 ? 1 : -1) : 0, x = m * 0.7;
  for (const e of [-1, 1]) k.part((d) => d.line([[e * 4.6, 4], [e * 7, 0.6]], 1.8, C.wood[2]));
  k.part((d) => d.box(x - 0.8, 15, x + 0.8, 19.6, C.wood[1]).box(x - 2.4 + m, 18.6, x + 2.4 + m, 20.6, C.wood)); for (const e of [-1, 1]) k.part((d) => tiltcap(d, x + e * 5.2, 16.6, 3.6, e * 32));
  k.part((d) => d.ball(x, 9.4, 8.2, C.red)).part((d) => d.ball(x, 9.4, 5.9, C.cream[0]).over((o) => { for (let i = 0; i < 4; i++) o.dot(x + Math.sin(i * 1.571) * 4.8 - 0.4, 9.8 + Math.cos(i * 1.571) * 4.8, C.wood[1], px(k, 1)); o.line([[x, 9.4], [x, 13]], 1.1, INK).line([[x, 9.4], [x - 2.6, 8]], 1.1, C.coral[2]); }), C.red[2]);
  if (on) for (const e of [-1, 1]) k.line([[e * 9.4, 18.6], [e * 11, 20.6]], 1, C.yellow[0]).line([[e * 10, 15.6], [e * 11.6, 16]], 1, C.yellow[0]);
  return k.q;
}
// Nắp chuông con hình nửa quả cầu, ngả một góc a độ.
const tiltcap = (d, x, y, r, a) => { const c = Math.cos(a * 0.01745), n = Math.sin(a * 0.01745); return d.ball(x, y, r, GOLD).cut((i, j) => (j - y) * c + (i - x) * n < -r * 0.15); };

/* ---------- Hành tinh Vành Đai: vòng trong vòng ---------- */
export const SAND = ["#ffe2b8", "#f0a968", "#bd6f48"], SLATE = ["#cfc3ff", "#8d7bdc", "#5a489f"], REEF = ["#a5f3e8", "#4fc6d6", "#2b86a6"];
// Điểm ở góc q (độ) trên vành bán kính r, dẹt f, nghiêng a độ.
const onHoop = (x, y, r, f, a, q) => { const u = Math.cos(q * 0.01745) * r, v = Math.sin(q * 0.01745) * r * f, c = Math.cos(a * 0.01745), n = Math.sin(a * 0.01745); return [x + u * c - v * n, y + u * n + v * c]; };
// Nửa sau (half = 1) hoặc nửa trước (-1) của vành; nửa trước vẽ sau cùng và xoá luôn vết nối ở hai đầu.
export const hoop = (k, x, y, r, f, a, w, c, half) => { k.part((d) => d.line(Array.from({ length: 31 }, (_, i) => onHoop(x, y, r, f, a, half * i * 6)), w, (t) => c[half > 0 ? (t > 0.4 && t < 0.86 ? 0 : 1) : t < 0.3 ? 2 : t > 0.55 && t < 0.85 ? 0 : 1])); if (half < 0) for (const [q, i] of [[0, 1], [180, 1]]) k.line([onHoop(x, y, r, f, a, q - 5), onHoop(x, y, r, f, a, q + 5)], w, c[i]); return k; };
// Bánh răng n răng, quay một góc q (độ).
export const cog = (d, x, y, r, n, q, c) => { const P = []; for (let i = 0; i < n; i++) for (const [e, m] of [[-0.29, 0.8], [-0.17, 1], [0.17, 1], [0.29, 0.8]]) { const b = ((i + e) / n) * 6.2832 + q * 0.01745; P.push([x + Math.cos(b) * r * m, y + Math.sin(b) * r * m]); } return d.poly(P, (u, v) => c[u * 0.6 + v * 0.8 < -0.5 ? 0 : u * 0.6 + v * 0.8 > 0.52 ? 2 : 1]).over((o) => o.ell(x, y, r * 0.62, r * 0.62, (u, v) => { const l = u * 0.6 + v * 0.8; return Math.hypot(u, v) > 0.82 ? c[l < 0 ? 2 : 0] : c[1]; })); };

function orrery(s, f = 0) {
  const k = pen(44, 52, s), q = f * 22.5, Y = 31;
  k.part((d) => d.ell(0, 1.6, 19, 5, SAND).cut((x, y) => y < 0)).part((d) => d.box(-13, 4, 13, 7, SAND)).part((d) => d.turn(0, 6.6, 13, (t) => 7 - 4.2 * t, SLATE));
  const back = (P) => Math.sin(P * 0.01745) > 0, moon = (x, y, r, fl, a, p, m, c, side) => back(p) === side && k.part((d) => d.ball(...onHoop(x, y, r, fl, a, p), m, c));
  k.part((d) => d.ell(0, Y, 20, 20, (u, v) => GOLD[u * 0.6 + v * 0.8 < -0.5 ? 0 : u * 0.6 + v * 0.8 > 0.56 ? 2 : 1]).cut((x, y) => Math.hypot(x, y - Y) < 17.4));
  hoop(k, 0, Y, 15.4, 0.34, -18, 1.8, REEF, 1); moon(0, Y, 15.4, 0.34, -18, q, 2.6, C.blue, true);
  hoop(k, 0, Y, 10.6, 0.46, 34, 1.4, C.coral, 1); moon(0, Y, 10.6, 0.46, 34, q * 2 + 90, 1.8, C.pink, true);
  k.part((d) => d.ball(0, Y, 4, [C.white[0], C.yellow[0], C.yellow[1]]), C.yellow[2]);
  hoop(k, 0, Y, 10.6, 0.46, 34, 1.4, C.coral, -1); moon(0, Y, 10.6, 0.46, 34, q * 2 + 90, 1.8, C.pink, false);
  hoop(k, 0, Y, 15.4, 0.34, -18, 1.8, REEF, -1); moon(0, Y, 15.4, 0.34, -18, q, 2.6, C.blue, false);
  k.part((d) => d.ball(...onHoop(0, Y, 19, 1, 0, 118), 3, C.violet)).part((d) => d.box(-2.4, 10.6, 2.4, 13.6, GOLD));
  for (const [x, i] of [[-15, 0], [15, 2]]) k.dot(x, 3.4, (f + i) % 4 < 2 ? C.yellow[0] : C.coral[1], px(k, 1.6));
  return k.q;
}

// Hai bánh răng đá ăn khớp nhau, vùi nửa mình dưới đất.
function gear(s, f = 0) {
  const k = pen(34, 25, s), q = f * 7.5, hole = (x, y, r) => k.part((d) => d.ball(x, y, r, mix(SLATE[2], INK, 0.5)).cut((a, b) => b < 0));
  k.part((d) => cog(d, 9.4, 5.6, 6.4, 6, -q * 1.333 + 12, GOLD).cut((x, y) => y < 0)); hole(9.4, 5.6, 1.5);
  k.part((d) => cog(d, -4, 11, 12.4, 8, q, SLATE).cut((x, y) => y < 0)); hole(-4, 11, 3);
  return k.part((d) => d.ell(-9, 0, 5, 2.8, REEF).ell(-2, 0, 5, 1.8, REEF).ell(12, 0, 3, 1.8, REEF).cut((x, y) => y < 0)).q;
}

// Tảng đá bay có vành, một đốm sáng chạy quanh.
function ringrock(s, f = 0) {
  const k = pen(30, 28, s), y = 13 + [0, 0.5, 1, 1, 1, 0.5, 0, 0][f], p = -f * 45 - 20, rock = ["#c9b0ff", "#8d6fd1", "#583f9c"], spark = (side) => { if (Math.sin(p * 0.01745) > 0 === side) k.dot(...onHoop(-0.6, y + 0.6, 12.8, 0.3, 16, p), C.white[0], px(k, 1.6)); };
  for (const [a, b, r] of [[-5, 2.4, 1.5], [3.4, 1.4, 1.2], [7.4, 4, 1.3]]) k.part((d) => d.ball(a, b, r, rock));
  hoop(k, 0, y, 12.8, 0.3, 16, 2.4, SAND, 1); spark(true);
  k.part((d) => d.ball(0, y, 7.6, rock).over((o) => o.ell(-3, y + 1.6, 2, 1.7, rock[2]).ell(2.6, y + 4.4, 1.6, 1.3, rock[2]).ell(2.4, y - 5, 1.5, 1.1, mix(rock[2], INK, 0.2))));
  k.part((d) => d.box(-0.6, y + 7, 0.6, y + 9.4, REEF[2]).ell(-2, y + 10, 2.2, 1.4, REEF).ell(2, y + 10.4, 2.2, 1.4, REEF));
  hoop(k, 0, y, 12.8, 0.3, 16, 2.4, SAND, -1); spark(false);
  return k.q;
}

// Cây vòng: tán lá là một cái vòng, quả chín treo giữa lỗ.
function hooptree(s) {
  const k = pen(24, 32, s), Y = 20.6;
  k.part((d) => d.turn((t) => Math.sin(t * 3) * 0.8, 0, 12, (t) => 1.7 + 1.8 * (1 - t) ** 4, ["#a98fe0", "#7a5cc0", "#523a94"])).part((d) => d.ell(4.6, 6.4, 2.4, 1.6, REEF));
  k.part((d) => { d.ball(0, Y, 10.6, REEF); d.over((o) => o.ball(0, Y, 8.2, (u, v) => REEF[u * 0.6 + v * 0.8 < -0.2 ? 2 : u * 0.6 + v * 0.8 > 0.5 ? 0 : 1])).cut((x, y) => Math.hypot(x, y - Y) < 5.6); });
  return k.line([[0, Y + 5.6], [0, Y + 2]], 0.9, INK).part((d) => d.ball(0, Y - 0.4, 2.8, C.coral)).q;
}

/* ---------- Hành tinh Vườn Sao: sao mọc thành luống ---------- */
export const GLASS = ["#f2fff2", "#bdf0dc", "#86d3c4"], CLAY = ["#f0a070", "#cc6b47", "#8f4334"], STRAW = ["#ffe9a0", "#eebc4e", "#b97f34"], GOURD = ["#ffbf6a", "#f58a2c", "#c2571f"];
// Ngôi sao năm cánh có mặt sáng mặt tối, tâm ở (x, y).
export const starlet = (d, x, y, r, c = C.yellow) => { const p = starPoints(0, 0, r).map(([a, b]) => [x + a, y - b]); return d.poly(p, c[1]).over((o) => { for (const i of [7, 9]) o.poly([p[i], p[(i + 1) % 10], [x, y]], c[0]); for (const i of [2, 3, 4]) o.poly([p[i], p[i + 1], [x, y]], c[2]); }); };

function greenhouse(s, f = 0) {
  const k = pen(46, 50, s), rib = "#fffdf2", dim = "#5cae92", lit = (i) => ((f + i) % 4 < 2 ? 1 : 0.86);
  const shoot = (d, x, y, h, r, i) => { d.line([[x, y], [x, y + h]], 1, C.green[2]).ell(x - 1.6, y + h * 0.4, 1.7, 1, C.green[1]).ell(x + 1.6, y + h * 0.55, 1.7, 1, C.green[1]); starlet(d, x, y + h + r * 0.6, r * lit(i)); };
  // Hai cánh nhà thấp, mái kính dốc.
  for (const m of [-1, 1]) k.part((d) => { d.poly([[m * 21, 0], [m * 21, 14], [m * 9, 22], [m * 9, 0]], m < 0 ? GLASS[1] : mix(GLASS[1], GLASS[2], 0.6)); d.over((o) => { o.poly([[m * 21, 14], [m * 9, 22], [m * 9, 15]], m < 0 ? GLASS[0] : GLASS[1]); for (const [x, h] of [[13, 5], [17.6, 3.4]]) o.ell(m * x, 3, 2.8, h, C.green[1]); }); for (const [x, h, i] of [[13, 5, 0], [17.6, 3.4, 2]]) shoot(d, m * x, 3, h, 2.5, i); d.over((o) => o.line([[m * 21, 14.4], [m * 9, 14.4]], 0.9, rib).line([[m * 15.4, 3], [m * 15.4, 17.6]], 0.9, rib)); }, "#2f7468");
  // Gian giữa cao, mái vòm.
  k.part((d) => {
    d.box(-11, 0, 11, 27, GLASS[1]).ell(0, 27, 11, 15, GLASS[1]).over((o) => { o.poly([[-12, 0], [-12, 44], [-4.6, 44], [-7, 0]], GLASS[0]).poly([[12, 0], [12, 44], [7, 40], [7.4, 0]], GLASS[2]); for (const [x, r] of [[-7, 4], [0, 3], [7, 4.4]]) o.ell(x, 14.6, r, 3.6, C.green[1]).ell(x - 0.6, 15.4, r * 0.6, 2, C.green[0]); });
    for (const [x, h, r, i] of [[-6.4, 6, 3.2, 1], [6.4, 7, 3.2, 3], [0, 12, 3.8, 0]]) shoot(d, x, 16, h, r, i);
    d.over((o) => { o.line([[-11, 14], [11, 14]], 1.2, rib).line([[-11, 27], [11, 27]], 1.2, rib); for (const x of [-3.7, 3.7]) o.line([[x, 27], [x * 0.9, 36], [x * 0.4, 42]], 0.9, rib).line([[x, 14], [x, 27]], 0.9, rib); });
  }, "#2f7468");
  k.part((d) => d.box(-22, 0, 22, 3, CLAY));
  k.part((d) => d.box(-4.6, 0, 4.6, 12, C.white).over((o) => o.box(-3.4, 1.4, -0.6, 10.6, dim).box(0.6, 1.4, 3.4, 10.6, dim).box(-3.4, 6.4, -0.6, 10.6, GLASS[1]).box(0.6, 6.4, 3.4, 10.6, GLASS[1])), "#2f7468");
  return k.part((d) => starlet(d, 0, 44.4, 4.4)).q;
}

function sunstar(s, f = 0) {
  const k = pen(20, 31, s), a = [0, 0.8, 0, -0.8][f], stem = [[0, 0], [a * 0.3 + 0.6, 7], [a, 16]];
  k.part((d) => d.line(stem, 1.8, C.green[1]).line(stem.map(([x, y]) => [x + 0.6, y]), 0.7, C.green[2]).ell(-4, 6.4, 4, 2, C.green).ell(4.6, 9, 4, 2, C.green));
  k.part((d) => starlet(d, a, 20.4, 10)).part((d) => d.ball(a, 20, 4, C.wood), C.wood[2]);
  return k.dot(a - 1.9, 21.4, INK, px(k, 1.1), px(k, 1.5)).dot(a + 1.1, 21.4, INK, px(k, 1.1), px(k, 1.5)).line([[a - 1.4, 18.8], [a, 18.2], [a + 1.4, 18.8]], 0.8, INK).q;
}

function wateringcan(s, f = 0) {
  const k = pen(33, 21, s);
  k.part((d) => d.line(Array.from({ length: 9 }, (_, i) => { const q = 0.35 + (i / 8) * 2.7; return [-7 + Math.cos(q) * 6.6 - 1, 10 + Math.sin(q) * 8]; }), 1.7, C.teal[1]));
  k.part((d) => d.line([[-1, 4], [4.6, 9.4], [7.4, 14]], 2.2, C.teal[1]).line([[-1, 4.8], [4, 10], [6.8, 14.2]], 0.8, C.teal[0])).part((d) => d.poly([[4.8, 15.6], [9.8, 12.6], [11, 14.8], [6, 17.8]], C.yellow));
  k.part((d) => d.turn(-7, 0, 12, (t) => 6.8 - 1.2 * t, C.teal).over((o) => o.box(-15, 8.6, 1, 10, C.yellow[1]).box(-15, 0, 1, 1.2, C.teal[2]))).part((d) => starlet(d, -7, 4.8, 2.9), null);
  // Mầm sao đang được tưới.
  k.part((d) => d.box(11.4, 0, 12.4, 3.4, C.green[1]).ell(10.4, 4, 1.8, 1.2, C.green).ell(13.4, 4.4, 1.8, 1.2, C.green));
  for (const i of [0, 1, 2]) { const t = ((f + i * 1.3) % 4) / 4; k.dot(9.6 + i * 1.3 + t * 1.4, 12.6 - t * 7 - i * 0.6, i % 2 ? C.white[0] : C.blue[0], px(k, 1), px(k, 1.5)); }
  return k.q;
}

function pumpkin(s) {
  const k = pen(25, 20, s);
  k.part((d) => { for (const [x, r, c] of [[-7.4, 4.4, 1], [7.4, 4.4, 2], [-3.8, 4.8, 0], [4, 4.8, 1], [0, 4.4, 0]]) d.ell(x, 7, r, 7 - Math.abs(x) * 0.12, c > 1 ? [GOURD[1], GOURD[2], GOURD[2]] : c ? [GOURD[0], GOURD[1], GOURD[2]] : GOURD).over((o) => o.line([[x + r, 2.6], [x + r * 1.02, 11]], 0.7, x < 5 ? GOURD[2] : null)); });
  k.part((d) => d.line([[0, 13], [0.4, 15.6], [2.4, 17.4]], 2, C.green[2]));
  return k.part((d) => d.ell(-4.6, 14, 4, 2.2, C.green)).line(spiral(7, 14.4, 2.2, 1.2, 3.1, 0.2), 0.9, C.green[2]).q;
}

function scarecrow(s, f = 0) {
  const k = pen(32, 35, s), hop = [0, 0, 1.2, 0][f];
  k.part((d) => d.box(-1, 0, 1, 12, C.wood)); for (const m of [-1, 1]) k.part((d) => { for (const e of [-1.6, 0, 1.6]) d.line([[m * 10, 18.6], [m * 13.4, 18.4 + e * 1.3]], 1, STRAW[e > 0 ? 0 : 1]); });
  k.part((d) => d.poly([[-11, 20.6], [-11, 16.4], [-5, 16], [-5.4, 9], [5.4, 9], [5, 16], [11, 16.4], [11, 20.6]], C.coral[1]).over((o) => { for (const x of [-9.4, -5, 5.6, 9.4]) o.box(x, 8, x + 1.1, 21, C.coral[2]); o.line([[-11, 20.4], [11, 20.4]], 1, C.coral[0]).box(-5.6, 7, 5.6, 14.6, C.blue[1]).box(-5.6, 7, -4, 14.6, C.blue[0]).box(4, 7, 5.6, 14.6, C.blue[2]).box(-3.8, 14, -2.4, 21, C.blue[0]).box(2.4, 14, 3.8, 21, C.blue[1]).box(0.4, 9.6, 3.2, 12.2, C.yellow[1]); }));
  k.part((d) => { for (const x of [-4, -1.4, 1.4, 4]) d.line([[x * 0.8, 9], [x * 1.1, 6]], 1.2, STRAW[1]); });
  k.part((d) => d.ball(0, 24.6, 5, C.cream)); k.dot(-2.6, 26, INK, px(k, 1.2)).dot(1.4, 26, INK, px(k, 1.2)).line([[-1.8, 22.8], [0, 22], [1.8, 22.8]], 0.8, C.wood[2]).ell(-3.4, 23.8, 0.9, 0.7, C.pink[1]).ell(3.4, 23.8, 0.9, 0.7, C.pink[1]);
  k.part((d) => d.ell(0, 28.4, 8.8, 1.9, STRAW)).part((d) => d.turn(0, 28.6, 34.6, (t) => 4.8 - 2.6 * t ** 1.6, STRAW).over((o) => o.box(-6, 28.6, 6, 30.4, C.teal[1])));
  // Bạn chim đậu trên tay áo.
  k.part((d) => d.ell(8.6, 23.4 + hop, 2.8, 2.4, ["#7a6bb8", "#4f4288", "#372c66"]).ball(10.4, 26 + hop, 2, ["#7a6bb8", "#4f4288", "#372c66"]).poly([[4.4, 24.6 + hop], [6.6, 25 + hop], [6.6, 22.6 + hop]], "#372c66")).part((d) => d.poly([[12, 26.6 + hop], [14.4, 25.8 + hop], [12, 25 + hop]], C.yellow[1]), null);
  return k.dot(10.4, 26.8 + hop, C.white[0], px(k, 1)).q;
}

/* ---------- Hành tinh Mây Trôi: mây làm đất, gió làm đường ---------- */
export const CLOUD = ["#ffffff", "#f1e8ff", "#c6b4ec"], BLUSH = ["#fff3f7", "#ffc6dc", "#e18fbd"], LILAC = ["#e6d6ff", "#b598e6", "#7c5fba"];
// Mây mập: bóng ở dưới, thân, rồi đốm sáng trên lưng từng búi. list: [x, y, r].
export const fluff = (d, list, c = CLOUD) => { for (const [k, u, v, i] of [[1, 0, 0, 2], [0.88, -0.05, 0.14, 1], [0.54, -0.2, 0.36, 0]]) for (const [x, y, r] of list) d.ball(x + r * u, y + r * v, r * k, c[i]); return d; };
// Cờ đuôi nheo bay về bên phải, chân cờ ở (x, y), pha p tính bằng vòng.
export const pennant = (k, x, y, w, h, p, c = C.coral) => { const n = 8, wave = (t) => Math.sin((t * 1.1 - p) * 6.2832) * h * 0.17 * (0.3 + t), xs = Array.from({ length: n + 1 }, (_, i) => i / n); return k.part((d) => d.poly([...xs.map((t) => [x + w * t, y + h + wave(t)]), [x + w * 0.74, y + h / 2 + wave(0.74)], ...xs.toReversed().map((t) => [x + w * t, y + wave(t)])], (u) => { const e = Math.cos(((u + 1) * 0.55 - p) * 6.2832); return c[e > 0.45 ? 0 : e < -0.5 ? 2 : 1]; })); };

// Bến mây: tháp gác tròn, cầu gỗ vươn ra, một bạn mây con buộc dây chờ khách.
function skydock(s, f = 0) {
  const k = pen(48, 64, s), p = f / 8, bob = Math.sin(p * 6.2832) * 1.1, wall = ["#fffaf0", "#f0e2f6", "#bfa6da"];
  k.part((d) => fluff(d, [[-19, 5, 5], [18, 4.6, 5.2], [-10, 6.4, 7], [8, 5.6, 6.4], [0, 5, 6]]).cut((x, y) => y < 0));
  for (const x of [8, 19]) k.part((d) => d.box(x - 1.2, 5, x + 1.2, 15, C.wood));
  k.part((d) => d.box(-2, 14, 23, 17, C.wood).over((o) => { for (let x = 3; x < 23; x += 4) o.box(x, 14, x + 0.8, 16.2, C.wood[2]); }));
  // Bạn mây con bập bềnh, dây buộc vào cọc.
  k.part((d) => d.box(20, 16.6, 22, 21, C.wood)).line([[20.6, 19.4], [18, 20.4 + bob * 0.4], [16.4, 23 + bob]], 0.9, C.wood[2]);
  k.part((d) => fluff(d, [[8.6, 25.6 + bob, 4], [18.4, 25.6 + bob, 3.8], [13.4, 28 + bob, 5.8]], BLUSH)); for (const x of [10.6, 15]) k.dot(x, 28.4 + bob, INK, px(k, 1.2), px(k, 2)); k.dot(8.8, 25.8 + bob, C.pink[1], px(k, 1.6), px(k, 1)).dot(16.6, 25.8 + bob, C.pink[1], px(k, 1.6), px(k, 1)).line([[12.2, 25.4 + bob], [13.2, 24.8 + bob], [14.4, 25.4 + bob]], 0.8, C.pink[2]);
  // Tháp gác: thân hơi thót, đai gỗ, cửa vòm.
  k.part((d) => d.turn(-9, 7, 37, (t) => 8.6 - 1.8 * t, (u) => wall[u < -0.42 ? 0 : u > 0.4 ? 2 : 1]).over((o) => { for (const y of [19.6, 34]) o.box(-19, y, 1, y + 1.6, LILAC[1]); for (const [x, y] of [[-15, 23], [-6, 30], [-13.6, 29], [-5.4, 13]]) o.box(x, y, x + 2.4, y + 1, wall[2]); }));
  k.part((d) => d.box(-12, 7, -6, 13.4, C.teal[1]).ell(-9, 13.4, 3, 3, C.teal[1]).over((o) => o.box(-12, 7, -10.4, 17, C.teal[0]).box(-7.4, 7, -6, 17, C.teal[2]))); k.dot(-7.6, 12, C.yellow[0], px(k, 1));
  win(k, -9, 23.4, 1.9, 4);
  // Ban công, buồng gác, mái hồng viền mây.
  k.part((d) => d.box(-15, 39, -3, 49, PLUM).over((o) => { for (const x of [-13.8, -10.2, -6.6]) o.box(x, 40.6, x + 2.4, 47, C.yellow[1]).box(x, 43, x + 1.2, 47, C.yellow[0]); }));
  k.part((d) => d.box(-18, 36.6, 0, 40, C.wood).over((o) => { for (let x = -15; x < 0; x += 3) o.box(x, 37.2, x + 1.2, 39, C.wood[2]); }));
  pennant(k, -8.4, 56.6, 14, 5, p); k.part((d) => d.box(-9.7, 54, -8.3, 62.6, C.wood));
  k.part((d) => d.turn(-9, 48, 58.4, (t) => 9.4 * (1 - t) ** 0.8 + 0.5, (u, t) => (Math.floor(t * 6) % 2 ? BLUSH : ["#ffb3cd", "#f583ab", "#c4527f"])[u < -0.3 ? 0 : u > 0.34 ? 2 : 1]));
  return k.part((d) => fluff(d, [[-17.6, 48.8, 2], [-13.4, 48.2, 2.3], [-9, 48, 2.4], [-4.6, 48.2, 2.3], [-0.4, 48.8, 2]])).q;
}

// Khinh khí cầu neo vào một cái cọc, lơ lửng lên xuống.
function balloon(s, f = 0) {
  const k = pen(30, 52, s), y = Math.sin((f / 8) * 6.2832) * 1.2, R = 12.6, Y = 36.6 + y, gore = [C.coral, C.cream, C.teal, C.cream, C.coral, C.cream, C.teal];
  k.line([[4, 1.6], [2.6, 5], [1, 9 + y]], 0.9, C.wood[2]).part((d) => d.ell(0, 0.4, 6.4, 2.2, CLOUD).cut((a, b) => b < 0)).part((d) => d.box(3, 0, 5.4, 3.6, C.wood));
  for (const m of [-1, 0, 1]) k.line([[m * 4, 12 + y], [m * 3.6, 24 + y]], 0.9, C.wood[2]);
  k.part((d) => {
    d.ball(0, Y, R, C.cream[1]).poly([[-10.6, Y - 5.6], [-3.8, Y - 14.4], [3.8, Y - 14.4], [10.6, Y - 5.6]], C.cream[1]);
    // Bảy múi vải phồng, múi giữa rộng nhất.
    d.over((o) => { const w = (b) => (b > -5.6 ? Math.sqrt(Math.max(0.02, 1 - (b / R) ** 2)) * R : 11 - (-5.6 - b) * 0.78); for (let b = -15; b < R + 1; b += 1 / o.s) for (let a = -R; a < R; a += 1 / o.s) { const u = a / w(b); if (Math.abs(u) > 1.05) continue; const g = Math.max(0, Math.min(6, Math.floor((Math.asin(Math.max(-1, Math.min(1, u))) / 3.1416 + 0.5) * 7))), l = u * 0.62 - (b / R) * 0.7; o.dot(a, Y + b, gore[g][l < -0.42 ? 0 : l > 0.44 ? 2 : 1]); } o.line([[-6, Y + 6.4], [-7.6, Y + 3.4]], 1.2, C.white[0]); });
  });
  k.part((d) => d.box(-4.6, Y - 15.8, 4.6, Y - 13.2, C.yellow));
  return k.part((d) => d.box(-4.4, 7 + y, 4.4, 12.4 + y, C.wood).over((o) => { for (const [i, h] of [[0, 8.4], [1, 10.4]]) for (let x = -4 + i; x < 4; x += 2) o.box(x, h + y, x + 1, h + 1 + y, C.wood[2]); })).part((d) => d.box(-5.2, 11.6 + y, 5.2, 13.4 + y, C.wood[0])).q;
}

// Cây mây: thân xoắn, tán là một đám mây hồng đáy phẳng, vài giọt mưa treo như quả.
function cloudtree(s) {
  const k = pen(30, 32, s), bark = ["#c9a6d8", "#94709f", "#67497a"];
  k.part((d) => d.line([[0.6, 8], [6, 13], [7, 17]], 1.8, bark[1]).line([[-0.4, 10], [-5.4, 14], [-6.4, 17]], 1.6, bark[1]).turn((t) => 1.2 * Math.sin(t * 5), 0, 18, (t) => 1.7 + 2 * (1 - t) ** 4, bark)).part((d) => d.ell(-3.6, 0, 3, 2, CLOUD).ell(3.4, 0, 3.6, 2.6, CLOUD).cut((x, y) => y < 0));
  for (const [x, y, n] of [[-9, 15, 1.6], [9.4, 15.4, 2.6]]) k.line([[x, y + 1], [x, y - n]], 0.8, bark[2]).part((d) => d.ell(x, y - n - 2, 1.5, 1.7, AQUA).box(x - 0.4, y - n - 1, x + 0.4, y - n + 0.4, AQUA[0]));
  return k.part((d) => fluff(d, [[-10, 18.6, 4.4], [10, 18.6, 4.2], [-3.4, 18.4, 4.8], [4, 18.2, 4.6], [-6.4, 22.6, 5.6], [7, 22.4, 5.2], [0.4, 25.4, 5.8]], BLUSH).cut((x, y) => y < 15.4).over((o) => { for (const [x, y, r, m] of [[-5.6, 21, 2.7, 1], [6, 20.6, 2.4, -1]]) o.line(spiral(x, y, r, m * 1.25, m > 0 ? 0.2 : 2.9, 0.2), 0.9, BLUSH[2]); })).q;
}

// Ống gió sọc đỏ trắng phồng theo từng nhịp.
function windsock(s, f = 0) {
  const k = pen(31, 29, s), p = f / 6, at = (t) => 23 - 3.6 * t * t + Math.sin((t - p) * 6.2832) * 1.5 * t, h = (t) => 3.8 - 1.7 * t + 0.4 * Math.sin((t * 1.4 - p) * 6.2832);
  k.part((d) => fluff(d, [[-11, 1.4, 2.6], [-6, 1, 2.4], [-8.6, 2, 2.8]]).cut((x, y) => y < 0)).part((d) => d.box(-9.4, 2.6, -7.6, 27.4, C.wood)).part((d) => d.ball(-8.5, 27.6, 1.4, C.yellow));
  k.line([[-8, 26], [-4.6, 26]], 0.9, C.wood[2]).line([[-8, 20], [-4.6, 20]], 0.9, C.wood[2]);
  k.part((d) => { const n = Math.ceil(18 * k.s * 1.5); for (let i = 0; i <= n; i++) { const t = i / n, x = -5 + t * 18, c = Math.floor(t * 5) % 2 ? C.white : C.coral, a = at(t), r = h(t); d.box(x, a - r, x + 1 / k.s, a + r, c[1]).box(x, a + r * 0.35, x + 1 / k.s, a + r, c[0]).box(x, a - r, x + 1 / k.s, a - r * 0.45, c[2]); } });
  return k.part((d) => d.ell(-5, at(0), 1.5, 4.4, C.stone)).ell(-5, at(0), 0.7, 2.8, PLUM).q;
}

// Chong chóng giấy bốn cánh gấp.
function pinwheel(s, f = 0) {
  const k = pen(22, 28, s), hues = [C.pink, C.yellow, C.teal, C.violet], Y = 16.4;
  k.part((d) => d.box(-0.9, 0, 0.9, Y, C.wood)).part((d) => fluff(d, [[-2.4, 0.4, 2], [2.4, 0.2, 1.8]]).cut((x, y) => y < 0));
  for (let i = 0; i < 4; i++) { const a = -((i + f / 4) * Math.PI) / 2 + 0.3, at = (r, e) => [Math.cos(a) * r - Math.sin(a) * e, Y + Math.sin(a) * r + Math.cos(a) * e], c = hues[i]; k.part((d) => d.poly([at(0, -0.6), at(9.8, -0.6), at(8, 6.6), at(4.4, 5.4), at(0, 1.4)], c[1]).over((o) => o.poly([at(-1, -1), at(10.6, -1), at(9, 3.4), at(3.4, 1.6)], c[0]))); }
  return k.part((d) => d.ball(0, Y, 1.9, C.coral)).q;
}

/* ---------- Hành tinh Hải Đăng: biển lặng lúc chiều xuống ---------- */
export const SEA = ["#b4f3ea", "#4cbfc4", "#26869f"], MOSS = ["#b8eda6", "#66c08a", "#378a78"], CRAG = ["#c3cdea", "#8391bd", "#535f90"], PEARL = ["#fff1e2", "#ffb9a4", "#e07f86"];
// Vũng nước dưới chân, vài gợn sáng trôi theo khung hình.
const pool = (k, w, h, f = 0, n = 8) => k.part((d) => d.ell(0, h * 0.6, w, h, (u, v) => SEA[v < -0.5 ? 0 : v > 0.45 || u > 0.7 ? 2 : 1]).cut((x, y) => y < 0).over((o) => { for (const [x, y, l, i] of [[-0.55, 0.9, 4, 0], [0.5, 0.5, 5, 0.4], [-0.2, 0.2, 3.4, 0.7]]) { const m = Math.sin((f / n + i) * 6.2832) * 1.3; o.line([[x * w + m, y * h], [x * w + l + m, y * h]], 0.8, "#e9fffa"); } }));

// Ngọn hải đăng sọc kem san hô trên mỏm đá, luồng sáng quay một vòng.
function lighthouse(s, f = 0) {
  const k = pen(50, 60, s), a = (f / 16) * 6.2832, side = Math.cos(a), front = Math.sin(a), Y = 48.6, len = Math.abs(side) * 20;
  if (len > 1) k.part((d) => { const m = Math.sign(side); d.poly([[0, Y + 1.6], [m * (3 + len), Y + 5.4], [m * (3 + len), Y - 4.6], [0, Y - 1.6]], (u, v, x, y) => { const t = m > 0 ? (u + 1) / 2 : (1 - u) / 2; return t > 0.82 && (x + y) % 2 ? null : t > 0.62 && (x % 2 && y % 2) ? null : Math.abs(v) < 0.34 * (1.1 - t) + 0.1 ? "#fffbe0" : C.yellow[0]; }); }, null);
  // Mỏm đá phủ rêu, nhà nhỏ của Bíp nép bên phải.
  k.part((d) => { for (const [x, y, rx, ry] of [[-13, 3, 8, 5], [12, 2.6, 10, 5], [0, 4.6, 12, 7]]) d.ell(x, y, rx, ry, rim(CRAG)); d.cut((x, y) => y < 0).over((o) => { for (const [x, y, w] of [[-14, 7.4, 6], [13, 7, 8], [-1, 11, 10]]) o.ell(x, y, w, 2.1, MOSS); o.line([[-9, 4], [-6, 1]], 1, CRAG[2]).line([[5, 5], [7, 2]], 1, CRAG[2]); }); });
  k.part((d) => d.box(8.6, 7, 18, 14.4, C.cream)); gable(k, 13.3, 13.6, 7.4, 6.6, C.teal); win(k, 15.6, 9, 1.3, 1.8); k.part((d) => d.box(10, 7, 12.6, 11.4, C.wood));
  k.part((d) => d.turn(-1, 8, 42, (t) => 9 - 3.4 * t ** 0.85, (u, t) => { const i = Math.floor((t + 0.022 * (1 - u * u)) * 6.1); return (i % 2 ? C.coral : C.cream)[u < -0.42 ? 0 : u > 0.4 ? 2 : 1]; }));
  k.part((d) => d.box(-4, 9, 2, 15, C.teal[1]).ell(-1, 15, 3, 3, C.teal[1]).over((o) => o.box(-4, 9, -2.6, 18.6, C.teal[0]).box(0.8, 9, 2, 18.6, C.teal[2]))); win(k, -1, 22.6, 1.5, 3); win(k, -1, 32.4, 1.4, 2.6);
  // Buồng đèn kính, đèn sáng nhất lúc chiếu thẳng về phía mình.
  const on = front > 0.4 ? [C.white[0], "#fffbe0", C.yellow[0]] : front < -0.4 ? [C.yellow[1], C.yellow[1], C.yellow[2]] : ["#fffbe0", C.yellow[0], C.yellow[1]];
  k.part((d) => d.box(-5, 44, 3, 52, on[2])).part((d) => d.ball(-1, Y, 2.6, on), null);
  k.line([[-3.6, 44], [-3.6, 52]], 0.8, C.wood[2]).line([[2.2, 44], [2.2, 52]], 0.8, C.wood[2]);
  k.part((d) => d.box(-8, 41, 6, 44, C.stone).over((o) => { for (let x = -6.6; x < 6; x += 2.6) o.box(x, 42, x + 1.1, 43.4, C.stone[2]); }));
  k.part((d) => d.ell(-1, 51.4, 6, 6, C.coral).cut((x, y) => y < 51.4)).part((d) => d.box(-7.6, 50.6, 5.6, 52.2, C.coral)).part((d) => d.ball(-1, 58, 1.4, GOLD));
  if (front > 0.4) { k.twinkle(-1, Y, px(k, front > 0.9 ? 5 : 3), "#ffffff"); k.twinkle(-9, 54, px(k, 1)); k.twinkle(7.6, 45.6, px(k, 1)); }
  // Bọt sóng quanh chân đá.
  return k.part((d) => { for (const [i, [x, r]] of [[-20, 2], [-14, 2.6], [-6, 2.2], [2, 2.6], [10, 2.2], [18, 2.8]].entries()) d.ell(x, 0, r + 1.4, r * (0.8 + 0.25 * Math.sin(a + i * 1.7)), ["#ffffff", SEA[0], SEA[1]]); d.cut((x, y) => y < 0); }, SEA[2]).q;
}

function sailboat(s, f = 0) {
  const k = pen(34, 36, s), y = Math.sin((f / 8) * 6.2832) * 0.9, r = Math.cos((f / 8) * 6.2832) * 0.5; // y: bập bềnh, r: ngọn buồm nghiêng qua lại
  pool(k, 16, 3.6, f);
  k.part((d) => d.box(-1 , 9 + y, 0.4, 32 + y, C.wood)); pennant(k, 0.4 + r, 30.6 + y, 7, 3.4, f / 8, C.yellow);
  k.part((d) => d.poly([[-1.6 + r, 30 + y], [-1.6, 11.4 + y], [-12, 11.4 + y], [-9.6, 17 + y], [-5.6, 24.6 + y]], (u) => C.cream[u < -0.1 ? 0 : 1]).over((o) => o.box(-13, 14 + y, 0, 16.6 + y, C.coral[1]).box(-13, 19.4 + y, 0, 21.6 + y, C.coral[1]))).part((d) => d.poly([[1.4 + r, 28 + y], [1.4, 11.4 + y], [12, 11.4 + y], [7, 19 + y]], C.teal));
  k.part((d) => d.poly([[-13.6, 9.6 + y], [-10.6, 2.6 + y], [9, 2.6 + y], [14.6, 11 + y], [10, 9.6 + y]], (u, v) => C.wood[v < -0.6 ? 0 : v > 0.5 ? 2 : 1]).over((o) => o.line([[-13, 7.4 + y], [12.4, 7.4 + y]], 1.3, C.cream[0])));
  for (const x of [-5.6, 0, 5.6]) k.dot(x, 6 + y, C.yellow[0], px(k, 1.2));
  return k.part((d) => { for (const [x, w] of [[-11, 3.4], [-3, 4.4], [6, 4]]) d.ell(x + r, 2.4, w, 1.3, ["#ffffff", SEA[0], SEA[0]]); }, null).q;
}

// Cây cọ thân cong có đốt, tàu lá rủ và ba quả dừa.
function palm(s) {
  const k = pen(36, 36, s), top = [3.4, 24], leaf = ["#8ff0c4", "#3fb99a", "#26837a"];
  k.part((d) => d.ell(-3, 0, 9, 3.6, SAND).cut((x, y) => y < 0)).part((d) => d.turn((t) => -4 + 7.4 * t ** 1.7, 1, 24, (t) => 1.7 + 1.1 * (1 - t) ** 2, (u, t) => (Math.floor(t * 9) % 2 ? C.wood : ["#e8b57c", "#c88d52", "#8f5932"])[u < -0.3 ? 0 : u > 0.36 ? 2 : 1]));
  // Mỗi tàu lá là một cung tròn thuôn, mép dưới xẻ răng.
  const frond = (m, up, reach, drop, w, c) => k.part((d) => { const P = (t) => [top[0] + m * reach * t, top[1] + up * Math.sin(t * 2.2) - drop * t ** 2.2], n = 12, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = P(t), h = w * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7; A.push([x, y + h * 0.4]); B.unshift([x, y - h * (i % 2 ? 1.25 : 0.55)]); } d.poly([...A, ...B], c[1]).over((o) => o.line(Array.from({ length: 9 }, (_, i) => { const [x, y] = P(i / 8); return [x, y + w * 0.22]; }), 0.9, c[0])); });
  const back = [leaf[1], leaf[2], leaf[2]]; frond(1, 8, 11, 6, 3.4, back); frond(-1, 9, 12, 5, 3.4, back); frond(1, 9.6, 5, 0, 2.8, back);
  frond(1, 5, 12.6, 14, 4, leaf); frond(-1, 6, 17, 13, 4.2, leaf); frond(-1, 2.6, 10.6, 15, 3.6, leaf);
  return k.part((d) => d.ball(1.4, 21.6, 1.9, C.wood)).part((d) => d.ball(5.2, 21.4, 1.9, C.wood)).part((d) => d.ball(3.4, 20, 1.9, C.wood)).q;
}

// Phao tiêu: thân sọc, lồng đèn trên đỉnh nháy sáng, nghiêng theo sóng.
function buoy(s, f = 0) {
  const k = pen(24, 29, s), q = (f / 8) * 6.2832, y = Math.sin(q) * 0.8, r = Math.cos(q) * 1.5, X = (t) => r * t, on = f % 4 < 2;
  pool(k, 11, 3.2, f);
  k.part((d) => d.turn((t) => X(0.35 * t), 2.4 + y, 9 + y, (t) => 8 - 0.8 * t, (u) => C.coral[u < -0.4 ? 0 : u > 0.4 ? 2 : 1]).ell(X(0.35), 9 + y, 7.2, 1.8, C.coral[0]));
  k.part((d) => d.turn((t) => X(0.35 + 0.45 * t), 9 + y, 19 + y, (t) => 4.6 - 1.8 * t, (u, t) => (Math.floor(t * 3) % 2 ? C.coral : C.cream)[u < -0.35 ? 0 : u > 0.38 ? 2 : 1]));
  k.part((d) => d.box(X(0.8) - 3.8, 18.4 + y, X(0.8) + 3.8, 20.2 + y, C.stone)).part((d) => d.ell(X(0.9), 22.4 + y, 2.6, 2.8, on ? [C.white[0], C.yellow[0], C.yellow[1]] : C.yellow.map((c) => mix(c, C.wood[2], 0.35)))).part((d) => d.box(X(1) - 2.4, 25 + y, X(1) + 2.4, 26.4 + y, C.coral));
  if (on) for (const m of [-1, 1]) k.line([[X(0.9) + m * 5, 23.4 + y], [X(0.9) + m * 7.4, 24.4 + y]], 0.9, C.yellow[0]).line([[X(0.9) + m * 5, 21 + y], [X(0.9) + m * 7, 20.4 + y]], 0.9, C.yellow[0]);
  return k.part((d) => { for (const [x, w] of [[-5.4, 3.4], [4, 3.8]]) d.ell(x, 2.4, w, 1.2, ["#ffffff", SEA[0], SEA[0]]); }, null).q;
}

// Vỏ sò quạt, trong lòng có viên ngọc.
function shell(s) {
  const k = pen(26, 18, s), fan = (r, a) => [Math.cos(a) * r, 2.6 + Math.sin(a) * r * 1.02], n = 7;
  k.part((d) => d.ell(0, 0, 9.6, 2.6, SAND).cut((x, y) => y < 0)).part((d) => d.poly([[-4.6, 1], [-3.4, 5], [3.4, 5], [4.6, 1]], PEARL));
  k.part((d) => { const P = [[0, 1.6]]; for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4), a = Math.PI * (1.02 - 1.04 * t); P.push(fan(11.2 + 1.5 * Math.abs(Math.sin(t * n * Math.PI)), a)); } d.poly(P, PEARL[1]); d.over((o) => { for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 - (1.04 * (i + 0.36)) / n), b = Math.PI * (1.02 - (1.04 * (i + 0.02)) / n); o.poly([[0, 1.6], fan(14, a + 0.13), fan(14, a - 0.06)], i > 4 ? PEARL[1] : PEARL[0]); if (i) o.line([fan(3, b), fan(13, b)], 0.8, PEARL[2]); } }); });
  return k.part((d) => d.ball(0, 3.4, 3, [C.white[0], "#eef2ff", "#b9c3ea"])).q;
}

// Mỏ neo dựng nghiêng, dây thừng quấn quanh.
function anchor(s) {
  const k = pen(24, 27, s), iron = ["#a9b8e6", "#5f70ab", "#3b4778"], at = (x, y) => [x * 0.985 + y * 0.17 - 2, y * 0.985 - x * 0.17 + 0.6];
  k.part((d) => d.line([at(1, 22.4), at(5, 21.6), at(7.6, 18.4), at(6.8, 14.4), at(1, 11.6)], 1.4, C.cream[1]));
  k.part((d) => d.ball(...at(0, 22.6), 2.9, iron).cut((x, y) => { const [a, b] = at(0, 22.6); return Math.hypot(x - a, y - b) < 1.3; }));
  k.part((d) => { d.line(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.04 + (0.92 * i) / 12); return at(Math.cos(a) * 9, 10.4 + Math.sin(a) * 8.6); }), 2.6, iron[1]); for (const m of [-1, 1]) d.poly([at(m * 11.4, 8), at(m * 8.4, 14), at(m * 5.4, 8.4)], iron[m < 0 ? 0 : 1]); d.line([at(0, 20), at(0, 2)], 2.8, iron[1]).line([at(-0.8, 20), at(-0.8, 3)], 0.9, iron[0]); });
  k.part((d) => d.line([at(-5.4, 17.4), at(5.4, 17.4)], 2.2, C.wood[1]).line([at(-5.4, 18), at(5.4, 18)], 0.8, C.wood[0]));
  for (const y of [8, 11]) k.line([at(-1.6, y), at(1.4, y + 1.4)], 1.2, C.cream[1]);
  return k.part((d) => d.ell(-3, 0, 8, 3.4, SAND).ell(7, 0, 4.6, 2.6, SAND).cut((x, y) => y < 0)).q;
}

export const LANDMARKS = { launchpad, snailstation, mushhouse, observatory, twotree, belltower, orrery, greenhouse, skydock, lighthouse };
export const THEMED = { flag, satellite, rover, helmetpot, spiraltree, fossil, windmill, glowshrooms, fern, lantern, bluecrystal, meteor, egg, snowpine, blossom, snowman, tulips, clockhouse, bellpost, alarm, gear, ringrock, hooptree, sunstar, wateringcan, pumpkin, scarecrow, balloon, cloudtree, windsock, pinwheel, sailboat, palm, buoy, shell, anchor };
export const FRAMES = { launchpad: 4, snailstation: 4, mushhouse: 4, observatory: 4, satellite: 4, windmill: 6, glowshrooms: 6, lantern: 4, bluecrystal: 4, meteor: 4, egg: 6, twotree: 8, blossom: 8, snowman: 8, tulips: 4, belltower: 4, clockhouse: 4, bellpost: 4, alarm: 12, orrery: 16, gear: 6, ringrock: 8, greenhouse: 4, sunstar: 4, wateringcan: 4, scarecrow: 4, skydock: 8, balloon: 8, windsock: 6, pinwheel: 16, lighthouse: 16, sailboat: 8, buoy: 8 };
