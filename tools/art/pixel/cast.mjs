// Nhân vật của truyện "Đêm trời tắt sao". (s, mood) => Px, s là hệ số cỡ, chân đứng ở đáy khung.
import { C, INK, Px, mix } from "../../../js/pixel/px.js";
import { starPoints, swirl } from "../../../js/pixel/decorArt.js";
import { beepArt } from "../../../js/pixel/beep.js";

// Bút vẽ theo đơn vị: toạ độ nhân với s, nét mảnh nhất là 1 pixel.
const pen = (s) => {
  const pts = (l) => l.map(([x, y]) => [x * s, y * s]), one = (n) => Math.max(1, Math.round(n * s));
  return {
    E: (q, x, y, rx, ry, c) => q.ell(x * s, y * s, rx * s, ry * s, c), G: (q, l, c) => q.poly(pts(l), c),
    L: (q, l, w, c) => q.line(pts(l), one(w), c), D: (q, x, y, w, h, c) => q.rect(Math.round(x * s - one(w) / 2), Math.round(y * s - one(h) / 2), one(w), one(h), c),
  };
};
const flipped = (p) => { const q = new Px(p.w, p.h); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) q.a[y * p.w + x] = p.a[y * p.w + p.w - 1 - x]; return q; };
const HAPPY = ["happy", "cheer"], ring = (q, cx, cy, r, w, c) => q._paint(cx - r, cy - r, cx + r, cy + r, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r && d > r - w; }, c);

// Mắt dùng chung: tròn to, cười híp, nhắm ngủ, buồn.
function eye(p, s, x, y, r, mood) {
  const { E, L, D } = pen(s);
  if (HAPPY.includes(mood)) return L(p, [[x - r * 0.9, y + r * 0.4], [x, y - r * 0.6], [x + r * 0.9, y + r * 0.4]], 0.9, INK);
  if (mood === "sleep") return L(p, [[x - r * 0.9, y], [x - r * 0.3, y + r * 0.5], [x + r * 0.3, y + r * 0.5], [x + r * 0.9, y]], 0.8, INK);
  E(p, x, y, r * 0.86, r * 1.1, INK);
  D(p, x - r * 0.3, y - r * 0.45, r * 0.62, r * 0.62, "#ffffff");
  if (mood === "wow" || mood === "sad") D(p, x + r * 0.35, y + r * 0.45, r * 0.35, r * 0.35, C.blue[0]);
}

/* ---------- Bé Cú: 28 x 30 ---------- */
// mood: happy, cheer, wow, read (mở sách), fly (dang cánh), back (nhìn từ sau).
export function pip(s = 1, mood = "wow") {
  const p = new Px(36 * s, 31 * s), { E, G, L, D } = pen(s), back = mood === "back", V = C.violet, up = mood === "cheer" || mood === "fly", m = 18;
  p.part((q) => { for (const k of [-1, 1]) { E(q, m + k * 3.8, 28.6, 2.6, 1.4, C.yellow); } });
  if (up) p.part((q) => { for (const k of [-1, 1]) { const h = mood === "fly" ? 0 : -3; G(q, [[m + k * 7, 15], [m + k * 15.4, 9 + h], [m + k * 17, 12.6 + h], [m + k * 15, 14 + h * 0.8], [m + k * 15.6, 17.4 + h * 0.6], [m + k * 12.8, 18.2 + h * 0.3], [m + k * 12.4, 21], [m + k * 7, 23]], V); } });
  p.part((q) => { for (const k of [-1, 1]) G(q, [[m + k * 9.6, 11], [m + k * 12.6, 3.4], [m + k * 8.6, 4.8], [m + k * 7.6, 2.4], [m + k * 2.6, 6.8]], V); E(q, m, 17, 10.8, 11.4, V); });
  if (back) {
    p.part((q) => G(q, [[m - 3, 25], [m + 3, 25], [m + 2, 30], [m, 29], [m - 2, 30]], V), V[2]);
    for (const [y, n] of [[13, 1], [16.5, 2], [20, 1]]) for (let i = -n; i <= n; i += 1) L(p, [[m + i * 4 - 1.2, y], [m + i * 4, y + 1.2], [m + i * 4 + 1.2, y]], 0.7, V[2]);
  } else {
    E(p, m, 22.4, 6.6, 5.6, C.cream);
    for (const [x, y] of [[-2.6, 21.4], [2.6, 21.4], [0, 24]]) L(p, [[m + x - 1, y], [m + x, y + 1], [m + x + 1, y]], 0.7, C.cream[2]);
    for (const k of [-1, 1]) E(p, m + k * 4.5, 12.4, 5.3, 5.2, C.cream[0]);
    for (const k of [-1, 1]) { const low = mood === "read"; eye(p, s, m + k * (low ? 3.9 : 4.3), low ? 14 : 12.4, low ? 2.3 : 2.7, low || mood === "fly" ? "open" : mood); ring(p, (m + k * 4.4) * s, 12.4 * s, 4.7 * s, Math.max(1, 0.8 * s), C.yellow[2]); }
    D(p, m, 11.6, 0.8, 0.8, C.yellow[2]);
    p.part((q) => G(q, [[m - 1.7, 14.6], [m + 1.7, 14.6], [m, 17.8]], C.yellow), C.wood[2]);
    for (const k of [-1, 1]) E(p, m + k * 8.6, 16.8, 1.4, 0.9, C.pink[1]);
  }
  if (!up) p.part((q) => { for (const k of [-1, 1]) E(q, m + k * 10, 20, 2.4, 5, V); });
  if (mood === "read") {
    p.part((q) => { G(q, [[m - 9.5, 20], [m, 21.6], [m + 9.5, 20], [m + 9.5, 27.4], [m, 29], [m - 9.5, 27.4]], C.teal); });
    p.part((q) => { for (const k of [-1, 1]) G(q, [[m, 21], [m + k * 8.6, 18.8], [m + k * 8.6, 25.4], [m, 27.4]], k < 0 ? C.cream[0] : C.cream[1]); }, C.teal[2]);
    for (const k of [-1, 1]) for (const y of [21.4, 23.4]) L(p, [[m + k * 2, y + 0.9], [m + k * 6.6, y]], 0.6, C.cream[2]);
    for (const k of [-1, 1]) p.part((q) => E(q, m + k * 9, 24.4, 1.8, 2.2, V));
  }
  return p;
}

/* ---------- Sao nhỏ: ngôi sao có mặt. r là bán kính theo pixel ---------- */
export function starling(r, mood = "happy") {
  const p = new Px(2 * r + 4, 2 * r + 4), c = r + 2, s = r / 10, { E, L } = pen(s), u = c / s;
  p.part((q) => q.poly(starPoints(c, c + r * 0.12, r), C.yellow));
  // sao nhỏ xíu thì mặt chỉ còn hai mắt và một nét cười
  if (r < 10) { for (const x of [c - 3, c + 2]) p.rect(x, c, 1, mood === "sleep" ? 1 : 2, INK); return p.rect(c - 1, c + 3, 2, 1, C.wood[2]).set(c - 2, c + 2, C.wood[2]).set(c + 1, c + 2, C.wood[2]); }
  for (const k of [-1, 1]) { eye(p, s, u + k * 2.5, u + 0.6, 1.5, mood); E(p, u + k * 4.2, u + 2.7, 1, 0.7, C.coral[0]); }
  L(p, mood === "sleep" ? [[u - 0.6, u + 3.2], [u + 0.6, u + 3.2]] : [[u - 1.3, u + 2.6], [u, u + 3.6], [u + 1.3, u + 2.6]], 0.8, C.wood[2]);
  return p;
}

/* ---------- Tí Tách: đầu tròn năm múi như ngôi sao, đuôi sáng ---------- */
const ICE = [mix(C.blue[0], "#ffffff", 0.78), mix(C.blue[0], "#ffffff", 0.42), C.blue[0]];
// tail: [ngang, dọc] từ đầu tới chót đuôi, bend: độ cong. Ảnh trả về có head = tâm đầu, tính theo pixel.
export function tica(s = 1, mood = "happy", tail = [22, -13], bend = 5) {
  const R = 9.6, [tx, ty] = tail, len = Math.hypot(tx, ty) || 1, nx = -ty / len, ny = tx / len;
  const x0 = Math.min(0, tx - 5, nx * bend) - R - 2, y0 = Math.min(0, ty - 5, ny * bend) - R - 2, x1 = Math.max(0, tx + 5, nx * bend) + R + 2, y1 = Math.max(0, ty + 5, ny * bend) + R + 2;
  const p = new Px((x1 - x0) * s, (y1 - y0) * s), cx = -x0, cy = -y0, { E, G, L, D } = pen(s);
  // Đuôi: ba dải lượn, dải sau dài và mảnh hơn dải trước.
  const at = (t, off) => { const b = Math.sin(t * Math.PI) * bend + off; return [cx + tx * t + nx * b, cy + ty * t + ny * b]; };
  const ribbon = (q, off, w, k, c) => { const a = [], b = []; for (let i = 0; i <= 10; i++) { const t = i / 10, h = w * (1 - t) ** 0.8; a.push(at(t * k, off * (1 - t * 0.3) + h)); b.unshift(at(t * k, off * (1 - t * 0.3) - h)); } G(q, [...a, ...b], c); };
  p.part((q) => { ribbon(q, 4, 3.6, 0.82, C.violet[0]); ribbon(q, -4, 3.6, 0.82, C.pink[0]); ribbon(q, 0, 5, 1, C.yellow[0]); }, C.blue[2]);
  ribbon(p, 0, 2.2, 0.8, "#ffffff");
  for (const [t, o] of [[0.95, 4.4], [1.02, -4], [0.72, 7.6], [0.62, -7.8]]) { const [x, y] = at(t, o); D(p, x, y, 1, 1, C.yellow[0]); if (t > 0.8) { D(p, x - 1, y, 1, 0.5, "#ffffff"); D(p, x + 1, y, 1, 0.5, "#ffffff"); D(p, x, y - 1, 0.5, 1, "#ffffff"); D(p, x, y + 1, 0.5, 1, "#ffffff"); } }
  p.part((q) => q._paint((cx - R) * s, (cy - R) * s, (cx + R) * s, (cy + R) * s, (x, y) => { const dx = x / s - cx, dy = y / s - cy; return Math.hypot(dx, dy) <= R * (0.87 + 0.13 * Math.cos(5 * Math.atan2(dx, -dy))); }, ICE));
  const sad = mood === "cry";
  for (const k of [-1, 1]) {
    if (sad) { L(p, [[cx + k * 5, cy + 0.6], [cx + k * 2.2, cy + 0.6]], 0.9, INK); L(p, [[cx + k * 5.2, cy - 2.8], [cx + k * 2.6, cy - 3.8]], 0.7, INK); }
    else eye(p, s, cx + k * 3.4, cy - 0.2, 2, mood === "sleepy" ? "sleep" : mood);
    E(p, cx + k * 5.6, cy + 2.6, 1.4, 0.9, C.pink[1]);
  }
  if (sad) { E(p, cx, cy + 4, 1.9, 1.5, C.red[2]); for (const k of [-1, 1]) p.part((q) => { L(q, [[cx + k * 4, cy + 1.8], [cx + k * 4.6, cy + 5]], 1, C.blue[1]); E(q, cx + k * 5, cy + 6.4, 1.3, 1.6, [ "#ffffff", C.blue[0], C.blue[1]]); }, C.blue[2]); }
  else if (mood === "happy" || mood === "cheer") E(p, cx, cy + 3.2, 2, 1.7, C.red[2]);
  else if (mood === "wow") E(p, cx, cy + 3.8, 1.1, 1.3, C.red[2]);
  else E(p, cx + 0.4, cy + 3.8, 1, 0.8, C.red[2]);
  p.head = { x: cx * s, y: cy * s };
  return p;
}

/* ---------- Bác Ốc Vàng: 51 x 39, nhìn sang phải ---------- */
// mood: wow (mắt mở), happy (cười híp).
export function uncle(s = 1, mood = "wow", left = false) {
  const p = new Px(52 * s, 39 * s), { E, G, L, D } = pen(s), B = C.cream;
  p.part((q) => { L(q, [[43.4, 14], [45.6, 7]], 2, B[1]); E(q, 46, 5.4, 3.2, 3.2, C.white); });
  p.part((q) => { G(q, [[1, 37.4], [5, 33], [14, 31], [28, 31], [33, 26], [34, 18], [47, 18], [46.6, 29], [43.6, 35], [39, 37.6]], (u, v) => (v > 0.7 ? B[2] : B[1])); E(q, 41, 18, 9.4, 8.8, B); });
  for (let x = 6; x < 40; x += 5) D(p, x, 36.2, 2, 0.8, C.wood[0]);
  p.part((q) => { G(q, [[38.6, 28], [43.4, 28], [43.6, 34.6], [39.6, 34]], C.teal); G(q, [[32, 26], [41, 28], [47.4, 26], [47, 29], [41, 31], [32, 29.4]], C.teal); });
  p.part((q) => E(q, 17.4, 18.8, 15.8, 16.2, C.yellow));
  swirl(p, 17.4 * s, 19 * s, 12 * s, Math.max(1, Math.round(2.6 * s)));
  E(p, 9.6, 8.8, 2.6, 1.6, "#fff8e2");
  p.part((q) => { L(q, [[38, 13], [37, 7]], 2, B[1]); E(q, 36.8, 5.4, 3.3, 3.3, C.white); });
  for (const x of [37.2, 46.4]) if (mood === "happy") L(p, [[x - 1.8, 6], [x, 4.4], [x + 1.8, 6]], 0.9, INK); else if (s < 0.8) p.rect(Math.round((x + 0.4) * s) - 1, Math.round(5 * s) - 1, 1, 2, INK); else { E(p, x + 0.4, 5.6, 1.7, 2, INK); D(p, x, 4.9, 0.9, 0.9, "#ffffff"); }
  E(p, 36, 19, 2, 1.3, C.pink[1]); E(p, 48.4, 19, 1.4, 1.2, C.pink[1]);
  E(p, 42.8, 22.8, 2.4, 1.7, C.red[2]);
  // ria bạc rủ hai bên của một ông bác hiền
  p.part((q) => { for (const k of [-1, 1]) G(q, [[42.8, 18.4], [42.8 + k * 3, 18.2], [42.8 + k * 5.6, 20.6], [42.8 + k * 6, 23.4], [42.8 + k * 2.4, 21.8], [42.8, 21.4]], C.white); });
  return left ? flipped(p) : p;
}

/* ---------- Ốc Con: 26 x 22, nhìn sang phải ---------- */
// mood: sad (lạc đường), wow, happy.
export function babySnail(s = 1, mood = "wow", left = false) {
  const p = new Px(27 * s, 25 * s), { E, L, D } = pen(s), B = [C.cream[0], C.cream[1], C.cream[2]];
  p.part((q) => { L(q, [[21.6, 10], [23.4, 4.6]], 1.2, B[1]); E(q, 23.6, 3.4, 1.6, 1.6, C.pink); });
  p.part((q) => { E(q, 12, 21.8, 11, 2.2, B); E(q, 19, 14.6, 6.4, 6.4, B); });
  p.part((q) => E(q, 8.6, 14.2, 7.2, 7.2, C.pink));
  swirl(p, 8.6 * s, 14.2 * s, 5 * s, Math.max(1, Math.round(1.4 * s)), C.cream[0]);
  p.part((q) => { L(q, [[16.4, 9.6], [15.4, 4.6]], 1.2, B[1]); E(q, 15.2, 3.4, 1.6, 1.6, C.pink); });
  for (const x of [17.6, 22.6]) eye(p, s, x, 14, 1.9, mood);
  if (mood === "sad") { for (const [a, b] of [[15.6, 18], [23.8, 21.6]]) L(p, [[a, 11.4], [b, 10.4]], 0.7, INK); p.part((q) => E(q, 23.6, 18, 1.1, 1.4, ["#ffffff", C.blue[0], C.blue[1]]), C.blue[2]); L(p, [[18.6, 18.6], [19.7, 17.8], [20.8, 18.6]], 0.7, C.coral[2]); }
  else E(p, 19.7, 17.8, 1.3, mood === "happy" ? 1.2 : 0.8, C.red[2]);
  for (const x of [15, 24]) D(p, x, 16.8, 1.4, 0.8, C.pink[1]);
  return left ? flipped(p) : p;
}

/* ---------- Nấm hay hỏi: 26 x 28, mắt nhìn sang phải ---------- */
export function asker(s = 1, mood = "wow") {
  const p = new Px(27 * s, 29 * s), { E, L } = pen(s);
  p.part((q) => E(q, 13.5, 20.6, 7.4, 7.6, C.cream));
  p.part((q) => { E(q, 13.5, 13, 12.4, 11.4, C.red); for (let y = Math.floor(15 * s); y < q.h; y++) for (let x = 0; x < q.w; x++) q.a[y * q.w + x] = null; });
  for (const [x, y, rx, ry] of [[7, 9.4, 2.4, 2.2], [15.4, 5, 2.6, 2], [21, 11, 1.9, 2], [13, 12.6, 1.4, 1.2]]) E(p, x, y, rx, ry, "#fff8e2");
  for (const x of [10.8, 17.2]) { eye(p, s, x, 19.8, 2.2, mood); L(p, [[x - 1.6, 16.4], [x + 1.4, x > 14 ? 15.4 : 16]], 0.7, C.wood[2]); }
  E(p, 14.2, 24.4, 1.3, 1.5, C.red[2]);
  for (const x of [8.2, 19.8]) E(p, x, 22.8, 1.2, 0.8, C.pink[1]);
  return p;
}

/* ---------- Bông: 34 x 35, quả cầu tuyết đội mũ len ---------- */
const SNOW = ["#ffffff", mix(C.blue[0], "#ffffff", 0.8), mix(C.blue[0], "#ffffff", 0.36)], drop = (q, E, x, y, r = 1) => q.part((o) => E(o, x, y, 1.2 * r, 1.7 * r, ["#ffffff", C.blue[0], C.blue[1]]), C.blue[2]);
// mood: happy, cheer (giơ hai tay), wow, hot (đổ mồ hôi, chảy nước).
export function puffy(s = 1, mood = "happy") {
  const p = new Px(36 * s, 35 * s), { E, G, L, D } = pen(s), m = 18, up = mood === "cheer", hot = mood === "hot";
  if (hot) p.part((q) => E(q, m, 32.6, 14, 2, [SNOW[0], C.blue[0], C.blue[0]]), C.blue[2]);
  p.part((q) => { for (const k of [-1, 1]) E(q, m + k * 4.6, 32, 3.2, 2, [SNOW[1], SNOW[1], SNOW[2]]); });
  if (up) for (const k of [-1, 1]) p.part((q) => { L(q, [[m + k * 8.6, 20], [m + k * 12.6, 14.6]], 3, SNOW[1]); }).part((q) => E(q, m + k * 13.6, 12.6, 2.8, 2.9, C.blue));
  p.part((q) => E(q, m, 22, hot ? 11.4 : 10.8, 10.2, SNOW));
  if (!up) for (const k of [-1, 1]) p.part((q) => E(q, m + k * 10.6, 24.8, 2.5, 2.9, C.blue));
  p.part((q) => { E(q, m, 13.2, 9, 9, C.blue); q.a.fill(null, Math.floor(12.6 * s) * q.w); });
  for (const x of [-5, 0, 5]) L(p, [[m + x * 0.8, 6.4 + Math.abs(x) * 0.36], [m + x, 11]], 0.8, C.blue[2]);
  p.part((q) => { G(q, [[m - 9.4, 11], [m + 9.4, 11], [m + 10.4, 12.4], [m + 9.8, 15], [m - 9.8, 15], [m - 10.4, 12.4]], [SNOW[1], C.blue[0], C.blue[0]]); for (let x = -8; x <= 8; x += 3.2) D(q, m + x, 13.4, 0.8, 2, C.blue[1]); });
  p.part((q) => E(q, m, 3.8, 3.4, 3.2, SNOW));
  for (const k of [-1, 1]) { if (hot) L(p, [[m + k * 5.8, 19], [m + k * 3, 20.6], [m + k * 5.8, 22]], 0.9, INK); else eye(p, s, m + k * 4.2, 20.6, 2.4, mood); E(p, m + k * 7.6, 24.2, 1.9, 1.3, hot ? C.coral[0] : C.pink[1]); }
  if (hot) { L(p, [[m - 2.4, 25.6], [m - 1.2, 24.6], [m, 25.6], [m + 1.2, 24.6], [m + 2.4, 25.6]], 0.8, C.red[2]); drop(p, E, m - 13.6, 15.6, 1.1); drop(p, E, m + 13.8, 18, 1.1); drop(p, E, m + 8.8, 18.4, 0.8); }
  else E(p, m, 24.6, mood === "wow" ? 1.1 : 1.9, mood === "wow" ? 1.4 : 1.6, C.red[2]);
  return p;
}

/* ---------- Mầm: 34 x 39, hạt giống tròn, hai lá non và bông hoa ---------- */
const SEED = [mix(C.green[0], C.yellow[0], 0.55), mix(C.green[0], C.green[1], 0.3), mix(C.green[0], C.green[2], 0.55)];
// mood: happy, cheer (giơ hai tay), wow, cold (run lập cập).
export function sprout(s = 1, mood = "happy") {
  const p = new Px(36 * s, 39 * s), { E, G, L } = pen(s), m = 18, up = mood === "cheer", cold = mood === "cold", body = cold ? SEED.map((c) => mix(c, C.blue[0], 0.42)) : SEED;
  p.part((q) => { for (const k of [-1, 1]) E(q, m + k * 4.2, 36.4, 2.8, 1.8, C.green[1]); });
  if (up) p.part((q) => { for (const k of [-1, 1]) { L(q, [[m + k * 8, 26], [m + k * 12.6, 20.6]], 3, body[1]); E(q, m + k * 13, 20, 2, 2, body[1]); } });
  p.part((q) => L(q, [[m, 20], [m, 10]], 1.8, C.green[1]));
  p.part((q) => { for (const k of [-1, 1]) G(q, (cold ? [[0, 14], [4, 12.4], [9, 14], [11.6, 18.6], [7, 18.4], [2, 16.6]] : [[0, 15.4], [2.6, 11], [7, 8.6], [12.6, 8.4], [11, 13], [6.4, 15.8]]).map(([x, y]) => [m + k * x, y]), k < 0 ? [C.green[0], C.green[1], C.green[2]] : [C.green[0], C.green[1], C.green[1]]); });
  p.part((q) => { for (let i = 0; i < 5; i++) { const a = (i * 0.4 - 0.5) * Math.PI; E(q, m + Math.cos(a) * 3.3, 6.6 + Math.sin(a) * 3.3, 2.5, 2.5, C.pink[i === 0 || i === 4 ? 0 : 1]); } }, C.pink[2]).part((q) => E(q, m, 6.6, 1.8, 1.8, C.yellow), C.pink[2]);
  p.part((q) => E(q, m, 27.4, 10.2, 9.4, body));
  if (!up) p.part((q) => { for (const k of [-1, 1]) E(q, m + k * (cold ? 7 : 10), cold ? 31 : 29.4, 2.2, 2.6, body); });
  for (const k of [-1, 1]) { eye(p, s, m + k * 4, 26, 2.3, cold ? "sad" : mood); E(p, m + k * 7.2, 29.4, 1.8, 1.2, cold ? C.blue[0] : C.pink[1]); }
  if (cold) { L(p, [[m - 2.8, 30.6], [m - 1.4, 29.6], [m, 30.6], [m + 1.4, 29.6], [m + 2.8, 30.6]], 0.8, C.wood[2]); for (const k of [-1, 1]) { L(p, [[m + k * 5.8, 22], [m + k * 3, 21]], 0.7, INK); for (const x of [13, 15.6]) L(p, [[m + k * x, 23], [m + k * (x + 1), 25.4], [m + k * x, 27.8], [m + k * (x + 1), 30.2]], 0.7, "#ffffff"); } }
  else E(p, m, 30, mood === "wow" ? 1.1 : 1.9, mood === "wow" ? 1.4 : 1.6, C.red[2]);
  return p;
}

/* ---------- Dế Reng: 38 x 46, dế mập đứng thẳng, mũ gác cổng, tay cầm chuông ---------- */
export const bellShape = (q, x, y, r, c = C.yellow) => { q.poly([[-0.2, -1], [0.2, -1], [0.5, -0.8], [0.66, -0.3], [0.72, 0.36], [1, 0.72], [1, 0.9], [-1, 0.9], [-1, 0.72], [-0.72, 0.36], [-0.66, -0.3], [-0.5, -0.8]].map(([a, b]) => [x + a * r, y + b * r]), c); return q; };
// mood: happy, cheer (chuông giơ cao), wow.
export function chirp(s = 1, mood = "happy") {
  const p = new Px(42 * s, 50 * s), { E, G, L, D } = pen(s), m = 19, V = [mix(C.green[0], C.yellow[0], 0.45), mix(C.green[0], C.green[1], 0.5), mix(C.green[1], C.green[2], 0.35)], WING = [C.cream[0], mix(C.yellow[0], C.green[0], 0.3), mix(C.yellow[1], C.green[1], 0.4)], up = mood === "cheer" ? 7 : 0, X = m + 15.6, Y = 31 - up;
  // râu dài cong vút, cánh xếp sau lưng, hai cẳng sau gập cao
  p.part((q) => { for (const k of [-1, 1]) L(q, [[m + k * 3, 12], [m + k * 5, 6], [m + k * 9, 2.4], [m + k * 13.6, 2], [m + k * 16.6, 4.6], [m + k * 16, 8], [m + k * 13.4, 8]], 1, V[2]); });
  p.part((q) => { for (const k of [-1, 1]) G(q, [[m + k * 3, 27], [m + k * 9.6, 29], [m + k * 12, 38], [m + k * 10, 45], [m + k * 5, 42]], WING); });
  p.part((q) => { for (const k of [-1, 1]) L(q, [[m + k * 5, 39], [m + k * 14, 31.6], [m + k * 12.4, 46]], 1.6, V[2]); });
  p.part((q) => { for (const k of [-1, 1]) { E(q, m + k * 12.8, 47, 2.8, 1.8, C.wood); E(q, m + k * 4, 47, 3, 1.8, C.wood); } });
  // bụng có đốt
  p.part((q) => { E(q, m, 36.6, 9, 9.6, V); for (const y of [36, 39.6, 43]) L(q, [[m - 8, y - 1], [m - 3, y], [m + 3, y], [m + 8, y - 1]], 1, V[2]); });
  p.part((q) => { G(q, [[m, 29], [m - 5, 26.6], [m - 4.6, 31.6]], C.red); G(q, [[m, 29], [m + 5, 26.6], [m + 4.6, 31.6]], C.red); }); D(p, m, 29, 1.4, 1.4, C.yellow[1]);
  p.part((q) => L(q, [[m - 6.6, 32], [m - 10.4, 35.6], [m - 6.6, 38]], 1.8, V[1]));
  p.part((q) => E(q, m, 19.4, 10, 9.2, V));
  for (const k of [-1, 1]) { E(p, m + k * 4.5, 19, 4, 4.6, "#ffffff"); eye(p, s, m + k * 4.2, 19.6, 2.9, mood); E(p, m + k * 7.6, 24, 1.7, 1.1, C.pink[1]); }
  E(p, m, 25, mood === "wow" ? 1.1 : 2, 1.4, C.red[2]);
  p.part((q) => { E(q, m, 8.6, 9, 4, C.red); G(q, [[m - 7, 9], [m + 7, 9], [m + 7.4, 13], [m - 7.4, 13]], C.red[1]); G(q, [[m - 7, 10.6], [m + 7, 10.6], [m + 7.2, 11.8], [m - 7.2, 11.8]], C.yellow[1]); });
  p.part((q) => G(q, [[m - 7.6, 12.6], [m + 7.6, 12.6], [m + 9, 14.6], [m - 9, 14.6]], C.ink[0])); p.part((q) => E(q, m, 8, 1.8, 1.8, C.yellow), C.red[2]);
  p.part((q) => L(q, [[m + 6.6, 32], [m + 11, 35 - up * 0.6], [X, Y]], 1.8, V[1]));
  p.part((q) => { L(q, [[X, Y], [X, Y - 4]], 1.6, C.wood[1]); }).part((q) => E(q, X, Y - 6.6 + 5.4, 1.5, 1.5, C.yellow[2])).part((q) => bellShape(q, X * s, (Y - 6) * s, 5 * s));
  return p;
}

/* ---------- Bà Nhím: 40 x 37, gai nâu, kính tròn, khăn trùm hồng ---------- */
// mood: happy (cười híp), wow (mắt mở). give: chìa hai tay sang trái.
export function granny(s = 1, mood = "wow", give = false) {
  const p = new Px(42 * s, 37 * s), { E, G, L, D } = pen(s), m = 21, B = C.cream;
  const quills = (R, r, n, turn, c) => p.part((q) => { q.poly(Array.from({ length: n * 2 }, (_, i) => { const a = ((i + turn) * Math.PI) / n, k = i % 2 ? r : R; return [(m + Math.cos(a) * k * 1.06) * s, (19 + Math.sin(a) * k) * s]; }), c); q.a.fill(null, Math.floor(35 * s) * q.w); });
  quills(18.6, 14.8, 19, 0.5, [C.wood[1], C.wood[2], C.wood[2]]); quills(15.8, 12.6, 17, 1, [C.wood[0], C.wood[1], C.wood[1]]);
  p.part((q) => { for (const k of [-1, 1]) E(q, m + k * 5, 34.8, 3.4, 1.8, B); });
  p.part((q) => E(q, m, 28.6, 9.4, 6.8, B));
  p.part((q) => E(q, m, 16.6, 11.4, 10.4, C.pink));
  for (const [x, y] of [[-7, 9.6], [0, 7.6], [7, 9.6], [-9.8, 15], [9.8, 15]]) D(p, m + x, y, 1.2, 1.2, "#ffffff");
  p.part((q) => E(q, m, 19, 9.2, 7.8, B), C.pink[2]);
  G(p, [[-7.4, 15], [-5, 12], [0, 11], [5, 12], [7.4, 15], [4.4, 13.8], [2.4, 15], [0, 13.4], [-2.4, 15], [-4.4, 13.8]].map(([x, y]) => [m + x, y]), C.wood[1]);
  for (const k of [-1, 1]) { E(p, m + k * 4.1, 18.4, 3.6, 3.6, "#ffffff"); ring(p, (m + k * 4.1) * s, 18.4 * s, 4 * s, Math.max(1, 0.8 * s), C.violet[2]); eye(p, s, m + k * 3.9, 18.5, 2, mood); E(p, m + k * 7.2, 22.6, 1.6, 1, C.pink[1]); }
  D(p, m, 17.8, 0.8, 0.8, C.violet[2]);
  E(p, m, 21.8, 1.7, 1.3, INK); L(p, [[m - 2, 23.8], [m, 24.8], [m + 2, 23.8]], 0.8, C.wood[2]);
  p.part((q) => { G(q, [[m, 26.6], [m - 6, 25.6], [m - 5, 30.4]], C.pink); G(q, [[m, 26.6], [m + 6, 25.6], [m + 5, 30.4]], C.pink); E(q, m, 27.2, 1.8, 1.8, C.pink); });
  if (give) p.part((q) => { for (const [y, x] of [[25.4, 1], [33, 1]]) { L(q, [[m - 7, y + 1.6], [m - 15 + x, y]], 2.6, B[1]); E(q, m - 15.8 + x, y, 2.4, 2.2, B); } }).part((q) => E(q, m + 9.4, 29.4, 2.4, 3, B));
  else p.part((q) => { for (const k of [-1, 1]) E(q, m + k * 9.4, 29.4, 2.4, 3, B); });
  return p;
}

/* ---------- Bà Mây Chậm: 52 x 42, đám mây tròn búi tóc, kính vàng, khăn choàng tím nhạt ---------- */
const MIST = ["#ffffff", "#f7edfb", "#cdb8ea"], SHAWL = ["#dcc6ff", "#ad8ce6", "#7d5dc0"], GILT = C.yellow;
// Búi mây xếp chồng: bóng ở dưới, thân, rồi đốm sáng. list: [x, y, r].
const billow = (q, E, list, c = MIST) => { for (const [k, u, v, i] of [[1, 0, 0, 2], [0.88, -0.05, -0.13, 1], [0.54, -0.2, -0.36, 0]]) for (const [x, y, r] of list) E(q, x + r * u, y + r * v, r * k, r * k, c[i]); };
// mood: happy (cười híp), wow (mắt mở), cheer. reach: tay phải chìa ra xa bao nhiêu, âm thì chìa sang trái.
export function granCloud(s = 1, mood = "happy", reach = 0) {
  const p = new Px(66 * s, 44 * s), { E, G, L, D } = pen(s), m = 33;
  p.part((q) => billow(q, E, [[m - 1, 6.4, 4.6], [m + 3.4, 7.6, 3.4]])); D(p, m - 4.4, 10.4, 2.4, 1.2, GILT[1]);
  p.part((q) => { billow(q, E, [[m - 14.6, 30, 7.4], [m + 14.6, 30, 7.2], [m - 7, 35, 7.4], [m + 7, 35, 7.2], [m, 35.6, 7.4], [m - 12, 20, 8], [m + 12, 20, 7.8], [m - 5.4, 16, 8.6], [m + 6, 16, 8.4], [m, 25, 13]]); });
  // Khăn choàng vắt qua vai, thắt nút có ghim vàng.
  p.part((q) => { G(q, [[m - 19.4, 27.6], [m - 11, 31.4], [m, 32.6], [m + 11, 31.4], [m + 19.4, 27.6], [m + 20.6, 32.4], [m + 11, 37.4], [m, 38.6], [m - 11, 37.4], [m - 20.6, 32.4]], (u, v) => SHAWL[v < -0.2 && u < 0.3 ? 0 : v > 0.5 || u > 0.66 ? 2 : 1]); G(q, [[m - 3, 37], [m + 3, 37], [m + 5.4, 43.4], [m, 41.6], [m - 5.4, 43.4]], SHAWL); });
  for (let x = -17; x <= 17; x += 4.2) D(p, m + x, 35.4 - Math.abs(x) * 0.16, 1, 1, SHAWL[0]);
  p.part((q) => E(q, m, 35.4, 2, 2, GILT));
  // Mắt sau cặp kính tròn.
  for (const k of [-1, 1]) { E(p, m + k * 5.6, 22, 5, 5, "#fffdf4"); eye(p, s, m + k * 5.4, 22.2, 2.7, mood); ring(p, (m + k * 5.6) * s, 22 * s, 5.4 * s, Math.max(1, 1.1 * s), GILT[2]); E(p, m + k * 11.4, 26.4, 2.2, 1.4, C.pink[1]); }
  D(p, m, 21.4, 1.6, 0.9, GILT[2]);
  if (mood === "wow") E(p, m, 28.4, 1.2, 1.4, C.red[2]); else L(p, [[m - 3, 27.6], [m - 1.4, 29], [m + 1.4, 29], [m + 3, 27.6]], 1, C.wood[2]);
  const arm = (k, far) => p.part((q) => { if (far) L(q, [[m + k * 17, 31], [m + k * (17 + far), 27]], 4, MIST[1]); billow(q, E, [[m + k * (18.6 + far), far ? 26.6 : 33, 3.6]]); });
  arm(reach < 0 ? 1 : -1, 0); arm(reach < 0 ? -1 : 1, Math.abs(reach)); return p;
}

/* ---------- Mây con: 26 x 19 ---------- */
export const PUFFS = [["#ffffff", "#f7edfb", "#cdb8ea"], ["#fff4f8", "#ffcbe0", "#e898c2"], ["#f6fbff", "#cfe3ff", "#97b4ee"], ["#fffbe8", "#ffe7b4", "#eeb77e"]];
export function cloudlet(s = 1, mood = "happy", hue = 0) {
  const p = new Px(28 * s, 20 * s), { E, L } = pen(s), m = 14;
  p.part((q) => billow(q, E, [[m - 8.4, 13, 4.4], [m + 8.6, 13, 4.2], [m - 2.6, 13.6, 4.6], [m + 3.4, 13.6, 4.4], [m - 4.4, 9, 5], [m + 4.6, 8.8, 4.8], [m, 7.6, 5.4]], PUFFS[hue]));
  for (const k of [-1, 1]) { eye(p, s, m + k * 3.4, 11, 1.8, mood); E(p, m + k * 6.6, 13.6, 1.4, 0.9, C.pink[1]); }
  L(p, mood === "sleep" ? [[m - 0.6, 14], [m + 0.6, 14]] : [[m - 1.4, 13.6], [m, 14.6], [m + 1.4, 13.6]], 0.8, C.pink[2]); return p;
}

/* ---------- Bíp: hình vẽ chung với trò chơi, xem js/pixel/beep.js ---------- */
// mood: open, blink, happy, ask. view: 0 nhìn từ sau, 1 quay trái, 2 nhìn thẳng, 3 quay phải.
export const beep = (s = 1, mood = "open", view = 2, lit = false) => beepArt(s, view, mood, lit);
