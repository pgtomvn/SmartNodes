// js/pixel/comet.js
// Sao chổi Tí Tách bay ngang trời. Mỗi lần một kiểu bay: sà xuống, lộn vòng, nảy như ném thia lia, lao tới gần, hoặc ngủ gật rồi giật mình.
// Đuôi là ba dải lụa đi theo đúng đường đầu vừa bay qua, nên lúc cua thì uốn theo. Bay ngang ngôi sao nào thì ngôi sao đó loé lên.
import { C, INK, Px, cached, mix } from "./px.js";
import { clamp01, easeInOut } from "../motion.js";

const { PI, sin, cos, abs, hypot, max, min, round, floor, atan2 } = Math, REST = 9; // giây nghỉ giữa hai lần bay
const ICE = [mix(C.blue[0], "#ffffff", 0.78), mix(C.blue[0], "#ffffff", 0.42), C.blue[0]];
const lerp = (a, b, t) => a + (b - a) * t, part = (u, a, b) => clamp01((u - a) / (b - a));

/* ---------- đường bay ---------- */
// at(u, R) với u từ 0 tới 1: ngang và dọc theo phần của màn hình, k là cỡ. Bay từ phải sang trái; lượt sau thì soi gương.
// mood(u): nét mặt. hits: các lúc chạm và bắn sao.
export const FLIGHTS = [
  { name: "swoop", seconds: 4.6, at: (u) => ({ x: lerp(1.14, -0.22, u), y: 0.1 + 0.3 * sin(PI * clamp01(u * 0.9 + 0.05)) ** 1.4 - 0.05 * u, k: 0.8 + 0.3 * sin(PI * clamp01(u)) }), mood: (u) => (u > 0.35 && u < 0.7 ? "cheer" : "happy") },
  { name: "loop", seconds: 5.6, at: (u, R) => { const a = 2 * PI * part(u, 0.34, 0.64); return { x: 1.14 - 1.94 * (min(u, 0.34) + max(0, u - 0.64)) - 0.16 * R * sin(a), y: 0.42 + 0.03 * sin(u * 6) - 0.16 * (1 - cos(a)), k: 0.95 }; }, mood: (u) => (u > 0.36 && u < 0.62 ? "wow" : "cheer") },
  { name: "skip", seconds: 5, at: (u) => ({ x: lerp(1.12, -0.2, u), y: 0.44 - (0.3 - 0.13 * clamp01(u)) * abs(sin(PI * (u * 3.6 + 0.4))), k: 0.88 }), mood: () => "cheer", hits: [0.6 / 3.6, 1.6 / 3.6, 2.6 / 3.6] },
  { name: "near", seconds: 5.2, at: (t) => { const u = max(0, t); return { x: 0.2 + 0.16 * sin(u * 5.4 + 0.4) + 1.9 * max(0, u - 0.42) ** 1.5, y: 0.08 + 0.34 * easeInOut(clamp01(u * 1.25)) - 0.75 * max(0, u - 0.66) ** 1.4, k: 0.1 + 1.25 * clamp01(u) ** 1.4 }; }, mood: (u) => (u > 0.5 ? "cheer" : "happy") },
  { name: "doze", seconds: 7, at: (u) => { const go = part(u, 0.62, 1), jump = part(u, 0.55, 0.62); return { x: 1.12 - 2.2 * min(0, u) - 0.62 * (1 - (1 - part(u, 0, 0.55)) ** 2) - 0.75 * go ** 1.7 - 3 * max(0, u - 1), y: 0.12 + 0.2 * easeInOut(part(u, 0.2, 0.56)) + 0.012 * sin(u * 40) * (1 - go) - 0.09 * sin(PI * jump) - 0.16 * go ** 2, k: 0.98 }; }, mood: (u) => (u > 0.2 && u < 0.55 ? "sleep" : u < 0.64 && u >= 0.55 ? "wow" : "happy"), hits: [0.6] },
];

/* ---------- đầu Tí Tách ---------- */
export const headArt = (s, mood) => {
  const R = 9.6 * s, p = new Px(2 * R + 4, 2 * R + 4), c = p.w / 2, one = max(1, round(0.9 * s)), E = (x, y, rx, ry, col) => p.ell(c + x * s, c + y * s, rx * s, ry * s, col), L = (pts, col = INK) => p.line(pts.map(([x, y]) => [c + x * s, c + y * s]), one, col);
  p.part((q) => q._paint(c - R, c - R, c + R, c + R, (x, y) => hypot(x - c, y - c) <= R * (0.87 + 0.13 * cos(5 * atan2(x - c, c - y))), ICE));
  for (const k of [-1, 1]) {
    if (mood === "cheer") L([[k * 3.4 - 1.8, 0.6], [k * 3.4, -1.2], [k * 3.4 + 1.8, 0.6]]);
    else if (mood === "sleep") L([[k * 3.4 - 1.6, 0], [k * 3.4, 0.9], [k * 3.4 + 1.6, 0]]);
    else { E(k * 3.4, -0.2, 1.8, mood === "wow" ? 2.6 : 2.2, INK); p.rect(round(c + (k * 3.4 - 1) * s), round(c - 1.6 * s), one, one, "#ffffff"); }
    E(k * 5.6, 2.6, 1.4, 0.9, C.pink[1]);
  }
  if (mood === "sleep") E(0.4, 3.8, 1, 0.8, C.red[2]); else if (mood === "wow") E(0, 3.9, 1.2, 1.5, C.red[2]); else E(0, 3.2, 2, 1.7, C.red[2]);
  return p;
};
const head = cached(headArt);

// Ba dải lụa: [lệch khỏi trục, bề rộng, độ dài theo giây, màu gốc, màu ngọn].
const SILK = [[3.6, 3, 0.62, C.violet[0], C.violet[1]], [-3.6, 3, 0.62, C.pink[0], C.pink[1]], [0, 4.4, 0.8, C.yellow[0], C.yellow[1]]], PIECES = 54;

export class Comet {
  constructor(wait = 4) { this.wait = wait; this.turn = floor(Math.random() * FLIGHTS.length); this.t = null; this.dust = []; this.glow = new Map(); }

  // Bay ngay một chuyến. n: kiểu bay, mirror: bay từ trái sang phải.
  begin(n = this.turn, mirror = this.turn % 2 === 1) { this.flight = FLIGHTS[n % FLIGHTS.length]; this.mirror = mirror; this.t = 0; this.hit = 0; this.turn += 1 + floor(Math.random() * (FLIGHTS.length - 1)); }

  spot(t, W, H) {
    const { x, y, k } = this.flight.at(t / this.flight.seconds, H / W);
    return { x: (this.mirror ? 1 - x : x) * W, y: y * H, k };
  }

  draw(scene, dt) {
    const { g, W, H } = scene;
    if (this.t === null) { if ((this.wait -= dt) > 0) return this._sparkle(scene, dt); this.begin(); }
    this.t += dt;
    const { flight, t } = this, u = t / flight.seconds;
    if (u > 1.16) { this.t = null; this.wait = REST + Math.random() * 5; return this._sparkle(scene, dt); }
    const now = this.spot(t, W, H), trail = Array.from({ length: PIECES + 1 }, (_, i) => this.spot(t - (i / PIECES) * 0.8, W, H));
    this._silk(scene, trail, t);

    // Bụi sao rơi khỏi đuôi, đều theo thời gian chứ không theo số khung hình.
    for (this.crumbs = (this.crumbs ?? 0) + dt * 26; this.crumbs >= 1; this.crumbs--) { const p = trail[8 + floor(Math.random() * 30)]; this.dust.push({ x: p.x + (Math.random() - 0.5) * 8 * p.k, y: p.y + (Math.random() - 0.5) * 8 * p.k, vx: (Math.random() - 0.5) * 10, vy: 4 + Math.random() * 12, t: 0, life: 0.8 + Math.random() * 0.9, big: Math.random() > 0.7 }); }
    if (flight.hits && u >= flight.hits[this.hit]) { this.hit++; this._splash(now); }
    for (const s of scene.stars) if (hypot(s.x - now.x, s.y - now.y) < 26 * now.k) this.glow.set(s, 1);
    this._sparkle(scene, dt);

    const mood = flight.mood(u), img = head(round(now.k * 10) / 10, mood), blink = mood === "happy" && t % 1.7 > 1.58 ? head(round(now.k * 10) / 10, "cheer") : img;
    g.drawImage(blink, scene.snap(now.x - img.width / 2), scene.snap(now.y - img.height / 2));
    if (mood === "sleep") for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1, x = scene.snap(now.x + (this.mirror ? -1 : 1) * (8 + q * 13)), y = scene.snap(now.y - 10 - q * 17), n = 2 + round(q * 2); g.fillStyle = "#ffffff"; g.fillRect(x, y, n, 1); g.fillRect(x, y + n, n, 1); for (let j = 1; j < n; j++) g.fillRect(x + n - 1 - j, y + j, 1, 1); }
  }

  // Từ ngọn vào gốc để phần gần đầu nằm trên. Viền nhạt phía dưới giữ dải lụa rõ trên trời sáng.
  _silk(scene, trail, t) {
    const { g } = scene;
    for (const edge of [true, false]) for (const [off, wide, long, root, tip] of SILK) for (let i = round((long / 0.8) * PIECES); i > 0; i--) {
      const a = trail[i - 1], b = trail[i], q = i / ((long / 0.8) * PIECES), dx = a.x - b.x, dy = a.y - b.y, n = hypot(dx, dy) || 1, wave = sin(t * 9 - i * 0.24 + off) * q * 3.4, away = (off * (1 - q * 0.25) + wave) * b.k, w = max(1, round(wide * (1 - q) ** 0.75 * b.k * 1.5)), x = b.x - (dy / n) * away, y = b.y + (dx / n) * away;
      if (q > 0.72 && i % 3 === 0) continue; // ngọn đuôi thưa dần thành hạt
      const steps = max(1, Math.ceil(n / 2.5)); // bay nhanh thì các mảnh cách xa nhau, chêm cho liền
      g.fillStyle = edge ? "rgba(58, 60, 150, .34)" : q < 0.16 && !off ? "#ffffff" : q < 0.55 ? root : tip;
      for (let j = 0; j < steps; j++) { const m = j / steps, px = scene.snap(x + dx * m - w / 2), py = scene.snap(y + dy * m - w / 2); if (edge) g.fillRect(px - 1, py - 1, w + 2, w + 2); else g.fillRect(px, py, w, w); }
    }
  }

  _splash({ x, y, k }) { for (let i = 0; i < 16; i++) { const a = PI + (i / 15) * PI, v = 34 + Math.random() * 40; this.dust.push({ x, y: y + 9 * k, vx: cos(a) * v, vy: sin(a) * v * 0.8, t: 0, life: 0.7 + Math.random() * 0.6, big: i % 2 === 0 }); } }

  _sparkle(scene, dt) {
    const { g } = scene;
    for (const [s, left] of this.glow) {
      if (left <= 0) { this.glow.delete(s); continue; }
      const n = Math.ceil(left * 4), x = round(s.x), y = round(s.y);
      g.fillStyle = "#fff6c4"; g.fillRect(x - n, y, 2 * n + 1, 1); g.fillRect(x, y - n, 1, 2 * n + 1);
      g.fillStyle = "#ffffff"; g.fillRect(x - 1, y - 1, 3, 3);
      this.glow.set(s, left - dt / 1.1);
    }
    this.dust = this.dust.filter((d) => {
      if ((d.t += dt) > d.life) return false;
      d.vy += 16 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      const q = d.t / d.life, x = scene.snap(d.x), y = scene.snap(d.y), wink = floor(d.t * 9 + d.life * 9) % 3;
      g.fillStyle = q < 0.4 ? "#ffffff" : q < 0.75 ? "#fff0a0" : "#c9b2ff";
      if (d.big && wink === 0 && q < 0.8) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } else g.fillRect(x, y, q < 0.5 && d.big ? 2 : 1, q < 0.5 && d.big ? 2 : 1);
      return true;
    });
  }
}
