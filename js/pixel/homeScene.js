// js/pixel/homeScene.js
// Trang chủ pixel: hoàng hôn trên biển mây. Trăng lớn làm nền cho tên game, bốn hòn đảo nối nhau bằng các vì sao,
// rồng con và tên lửa đứng trên đảo giữa.
import { PixelScene, THEMES } from "./scene.js";
import { Px, hash, mix } from "./px.js";
import { ACTS, decor, dragon, isle } from "./sprites.js";
import { clamp01, easeInOut } from "../motion.js";

const DUSK = { sky: ["#17164f", "#34309a", "#6a4cc0", "#b768c0", "#f493a8", "#ffc3a0", "#ffe9c4"] };
// at: tâm mặt đảo theo màn hình. rx theo bề ngang. z: gần hay xa. haze: đảo xa ngả màu trời. props: [tên, x, y, cỡ].
const ISLES = [
  { id: "hill", at: [0.105, 0.25], rx: 0.066, z: 0.4, haze: 0.3, props: [["spiraltree", -0.5, -0.3, 0.55], ["windmill", 0.35, -0.35, 0.62], ["snail", -0.15, 0.4, 0.42]] },
  { id: "night", at: [0.85, 0.235], rx: 0.062, z: 0.4, haze: 0.3, props: [["crystal", -0.55, -0.2, 0.5], ["observatory", 0.12, -0.3, 0.52], ["bluecrystal", 0.6, 0.35, 0.42]] },
  { id: "meadow", at: [0.13, 0.615], rx: 0.118, z: 0.75, fall: 0.6, props: [["pine", -0.62, -0.4, 0.85], ["launchpad", 0.02, -0.45, 0.85], ["flag", 0.66, -0.1, 0.62], ["rover", -0.32, 0.55, 0.6]] },
  { id: "forest", at: [0.872, 0.575], rx: 0.112, z: 0.75, fall: -0.62, props: [["mushroom", 0.6, -0.35, 0.85], ["mushhouse", -0.05, -0.45, 0.82], ["lantern", -0.62, 0, 0.7], ["glowshrooms", 0.3, 0.55, 0.6]] },
];
// Mạng sao: các nút và cặp nút nối với nhau. Đốm sáng chạy dọc theo đường nối.
const NODES = [[0.02, 0.44], [0.055, 0.1], [0.19, 0.055], [0.225, 0.4], [0.27, 0.6], [0.985, 0.42], [0.94, 0.3], [0.765, 0.065], [0.745, 0.38], [0.72, 0.61]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [5, 6], [6, 7], [7, 8], [8, 9], [5, 9]];

// Dải mây lặp lại theo chiều ngang, L là chu kỳ. tones: [đỉnh, sáng, thân, chân].
function bank(L, h, size, tones, seed) {
  const n = Math.round(L / (size * 1.05)), p = new Px(L, h), puffs = Array.from({ length: n }, (_, i) => { const r = size * (0.72 + 0.62 * hash(i, seed)); return { x: ((i + 0.6 * hash(i, seed + 1)) * L) / n, y: r + 2 + (size * 1.5 - r) * hash(i, seed + 2), r }; });
  for (let x = 0; x < L; x++) for (let y = 0; y < h; y++) {
    let lit = -9, body = false;
    for (const c of puffs) {
      const a = (((x - c.x + 1.5 * L) % L) - L / 2) / c.r, b = (y - c.y) / c.r;
      if (Math.abs(a) > 1.02) continue;
      if (a * a + b * b <= 1) lit = Math.max(lit, -0.4 * a - 0.92 * b); else if (b > 0) body = true;
    }
    if (lit === -9 && !body) continue;
    const t = lit - (y / h) * 0.55 + ((x + y) & 1 ? 0.07 : -0.07);
    p.set(x, y, tones[t > 0.62 ? 0 : t > 0.14 ? 1 : t > -0.75 ? 2 : 3]);
  }
  return p.canvas();
}

export class HomeScene extends PixelScene {
  constructor(opts) { super({ theme: DUSK, clouds: 2, comet: false, ...opts }); }

  layout() {
    const { W, H } = this, R = Math.round(H * 0.37), moon = new Px(2 * R + 2, 2 * R + 2);
    moon.ell(R + 1, R + 1, R, R, (u, v, x, y) => {
      const t = u * 0.5 + v * 0.8 + ((x + y) & 1 ? 0.03 : -0.03);
      const sea = [[-0.42, -0.3, 0.26], [0.36, -0.5, 0.17], [0.5, 0.2, 0.24], [-0.2, 0.42, 0.2], [0.05, -0.05, 0.13], [-0.62, 0.22, 0.12]].some(([a, b, r]) => Math.hypot(u - a, (v - b) * 1.1) < r);
      const c = t < -0.45 ? "#fffbe8" : t < 0.1 ? "#fff1cf" : t < 0.55 ? "#ffe0b6" : "#ffcda6";
      return sea ? mix(c, "#f2a58e", 0.28) : c;
    });
    this.moon = { img: moon.canvas(), R, x: Math.round(W / 2), y: Math.round(H * 0.335) };
    const L = W + 60;
    this.banks = [
      { img: bank(L, Math.round(H * 0.36), 17, ["#f7b3c4", "#e79bc0", "#cf86bf", "#b776c0"], 3), y: 0.7, speed: 1.6, z: 0.5 },
      { img: bank(L, Math.round(H * 0.28), 22, ["#ffe2d6", "#fbc7c8", "#eeaac6", "#d592c6"], 11), y: 0.79, speed: 3, z: 0.8 },
      { img: bank(L, Math.round(H * 0.2), 26, ["#ffffff", "#fff2ea", "#fbd5d6", "#ecb4cf"], 23), y: 0.885, speed: 5.4, z: 1.25 },
    ];
    this.isles = ISLES.map((d, i) => { const rx = Math.round(Math.min(d.rx * W, d.rx * 1.9 * H)); return { ...d, rx, ry: Math.round(rx * 0.36), deep: Math.round(rx * 0.72), x: d.at[0] * W, y: d.at[1] * H, i }; });
    const rx = Math.round(Math.min(W * 0.235, H * 0.42));
    this.stage = { x: W / 2, y: H * 0.705, rx, ry: Math.round(rx * 0.23), deep: Math.round(rx * 0.42) };
  }

  // near: gọi lúc rồng đã lên giữa trời, để vòng tròn chuyển trang bắt đầu khép quanh rồng. Cảnh vẫn bay tiếp.
  warpTo(near, duration = 1.25) { if (!this.warp) this.warp = { t: 0, duration, near }; }
  // Rồng đang ở đâu trên trang (px), và vòng tròn cỡ nào thì vừa ôm trọn rồng.
  get flyer() { const { x, y } = this.fly ?? { x: this.W / 2, y: this.H / 2 }; return { x: x * this.k, y: (y - 34) * this.k, r: 54 * this.k }; }

  update(dt) {
    const w = this.warp;
    if (!w) return;
    const was = w.t;
    w.t += dt;
    if (was < w.duration * 0.6 && w.t >= w.duration * 0.6) w.near();
  }

  // Bay lên thì cảnh tụt xuống, lớp gần tụt nhanh hơn.
  shift(z) { const [x, y] = super.shift(z); return [x, this.snap(y + (this.rise ?? 0) * z)]; }

  _bank({ img, y, speed, z }) {
    const { g, W, H } = this, [sx, sy] = this.shift(z), off = this.calm ? 0 : (this.time * speed) % img.width;
    for (let x = -off - 30; x < W + 30; x += img.width) g.drawImage(img, this.snap(x + sx), Math.round(y * H) + sy);
  }

  _net() {
    const { g, W, H, time: t } = this, [sx, sy] = this.shift(0.25), at = NODES.map(([x, y]) => [Math.round(x * W) + sx, Math.round(y * H) + sy]);
    for (const [i, [a, b]] of LINKS.entries()) {
      const [ax, ay] = at[a], [bx, by] = at[b], n = Math.round(Math.hypot(bx - ax, by - ay) / 4), spark = this.calm ? -1 : ((t * 0.45 + i * 0.37) % 1.6) * n;
      for (let k = 1; k < n; k++) { const near = spark - k, x = Math.round(ax + ((bx - ax) * k) / n), y = Math.round(ay + ((by - ay) * k) / n), hot = near >= 0 && near < 5; g.fillStyle = hot ? "#fff0a0" : "rgba(255, 255, 255, .5)"; g.fillRect(x - (hot ? 1 : 0), y - (hot ? 1 : 0), hot ? 2 : 1, hot ? 2 : 1); }
    }
    for (const [i, [x, y]] of at.entries()) { const big = this.calm || Math.sin(t * 2.2 + i * 1.9) > 0 ? 3 : 2; g.fillStyle = "#ffffff"; g.fillRect(x - big, y, 2 * big + 1, 1); g.fillRect(x, y - big, 1, 2 * big + 1); g.fillStyle = i % 2 ? "#ffd75c" : "#8ff0dc"; g.fillRect(x - 1, y - 1, 3, 3); }
  }

  // Đảo nhỏ kèm đồ đạc. Đảo xa phủ một lớp màu trời.
  _isle(a) {
    const { g, H, time: t } = this, theme = THEMES[a.id], [sx, sy] = this.shift(a.z), x = Math.round(a.x) + sx, y = this.snap(a.y + sy + (this.calm ? 0 : Math.sin(t * 0.8 + a.i * 1.7) * 2));
    if (a.fall) this._fall(x + a.fall * a.rx, y + a.ry * 0.72, H * 0.84 + sy);
    if (a.haze) { // vẽ ra bảng riêng để phủ màu
      const w = 2 * a.rx + 20, h = a.ry + a.deep + 70, el = (a.el ??= document.createElement("canvas")), q = el.getContext("2d");
      const frame = Math.floor(t * 6);
      if (a.frame !== frame) {
        a.frame = frame; el.width = w; el.height = h;
        q.drawImage(isle(a.rx, a.ry, a.deep, theme.grass, theme.soil, a.i), 7, 57);
        for (const [name, px, py, s] of [...a.props].sort((m, n) => m[2] - n[2])) { const img = this._prop(name, s, theme); q.drawImage(img, Math.round(a.rx + 10 + px * a.rx - img.width / 2), Math.round(60 + a.ry + py * a.ry - img.height)); }
        q.globalCompositeOperation = "source-atop"; q.globalAlpha = a.haze; q.fillStyle = "#6a4cc0"; q.fillRect(0, 0, w, h); q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
      }
      return g.drawImage(el, x - a.rx - 10, y - a.ry - 60);
    }
    g.drawImage(isle(a.rx, a.ry, a.deep, theme.grass, theme.soil, a.i), x - a.rx - 3, y - a.ry - 3);
    for (const [name, px, py, s] of [...a.props].sort((m, n) => m[2] - n[2])) this.stand(this._prop(name, s, theme), x + px * a.rx, y + py * a.ry);
  }
  _prop(name, s, { leaf }) { return this.live(name, s, ...(leaf && ["tree", "pine", "bush"].includes(name) ? [leaf] : [])); }

  // Thác nước đổ từ mép đảo xuống biển mây.
  _fall(x, top, bottom) {
    const { g } = this, w = 7, t = this.calm ? 0 : this.time * 34;
    x = Math.round(x);
    for (let y = Math.round(top); y < bottom; y++) { const k = (y - top) / (bottom - top), wide = w + Math.round(k * 3); g.fillStyle = "#8fd8f8"; g.fillRect(x - (wide >> 1), y, wide, 1); g.fillStyle = "#ffffff"; for (const [o, s] of [[-2, 0], [1, 7], [3, 3]]) if (((y - t + s * 5) % 13 + 13) % 13 < 5) g.fillRect(x + o, y, 1, 1); }
    if (!this.calm && Math.random() < 0.25) this.burst(x, bottom - 6, { count: 1, colors: ["#ffffff"], speed: 14, up: 10, gravity: 20, life: 0.8, size: 3 });
  }

  draw(dt) {
    const { g, H, time: t, moon, stage: s } = this, p = (this.warp?.t ?? 0) / (this.warp?.duration ?? 1);
    this.rise = p > 0.25 ? ((p - 0.25) / 0.75) ** 2 * H * 1.15 : 0;
    this.drawSky(() => {
      const [mx, my] = this.shift(0.12), x = moon.x + mx, y = moon.y + my;
      for (const [k, a] of [[1.62, 0.07], [1.36, 0.1], [1.16, 0.14]]) { const r = Math.round(moon.R * k + (this.calm ? 0 : Math.sin(t * 0.9 + k * 4) * 2)); g.fillStyle = `rgba(255, 226, 190, ${a})`; for (let j = -r; j <= r; j += 2) { const w = Math.round(Math.sqrt(r * r - j * j) / 2) * 2; g.fillRect(x - w, y + j, 2 * w, 2); } }
      g.drawImage(moon.img, x - moon.R - 1, y - moon.R - 1);
      this._net();
    });
    const [far, mid, front] = this.banks;
    for (const a of this.isles) if (a.haze) this._isle(a);
    this._bank(far);
    for (const a of this.isles) if (!a.haze) this._isle(a);
    this._bank(mid);

    // Đảo giữa: rồng và tên lửa.
    const [sx, sy] = this.shift(1), x = Math.round(s.x) + sx, y = this.snap(s.y + sy + (this.calm || p ? 0 : Math.sin(t * 1.1) * 1.2)), { grass, soil } = THEMES.meadow;
    g.drawImage(isle(s.rx, s.ry, s.deep, grass, soil, 7), x - s.rx - 3, y - s.ry - 3);
    for (const [name, px, py, k] of [["pine", -0.8, -0.25, 0.85], ["pine", 0.84, -0.3, 0.8], ["lantern", -0.52, -0.1, 0.72], ["bush", -0.68, 0.35, 0.7], ["egg", 0.76, 0.3, 0.6]]) this.stand(this._prop(name, k, {}), x + px * s.rx, y + py * s.ry);
    for (const [i, c] of ["#ff8fb8", "#ffffff", "#ffd75c", "#ff7a5c", "#ffffff", "#ff8fb8", "#ffd75c"].entries()) g.drawImage(decor("flower", 1, c), this.snap(x + (-0.42 + i * 0.145) * s.rx + this.bob(0.8, i) * 0.8) - 3, y + Math.round(s.ry * (0.45 + 0.25 * hash(i, 4))) - 9);

    // Bấm chơi thì tên lửa cất cánh, rồng vỗ cánh bay theo, cảnh lùi xuống dưới.
    const up = p > 0.12 ? ((p - 0.12) / 0.88) ** 2 * H * 1.5 : 0, rx = x + s.rx * 0.42 + (p && p < 0.3 ? this.bob(14) : 0), ry = y - up;
    if (p) this.burst(rx, Math.min(ry, H) - 3, { count: 3, colors: ["#fff0a0", "#ffffff", "#ff9a6e"], speed: 30, up: -34, gravity: 30, life: 0.55, size: 4 });
    this.stand(decor("rocket", 1.08, p ? 2 + 2 * (Math.floor(t * 12) % 2) : 0), rx, ry, { shade: p > 0.12 ? 0 : 0.36 });
    const act = this.warp ? (p > 1.05 ? "wave" : p > 0.2 ? "hop" : "cheer") : this.seen ? "wave" : "idle", { frames, seconds } = ACTS[act], turn = Math.floor((t / seconds) * frames) % frames;
    const q = easeInOut(clamp01((p - 0.18) / 0.6)), home = y - this.rise + 5; // rồng bay lên rồi lượn giữa trời
    const dx = x - s.rx * 0.06 + Math.sin(t * 2.6) * 4 * q, dy = home + (Math.min(home, H * 0.56) - home) * q + Math.sin(t * 8) * 2.5 * q;
    this.fly = { x: dx, y: dy };
    if (p < 0.25) this.shadow(dx, dy, 17);
    this.stand(dragon(2, 1.45, act, this.calm ? 0 : act === "hop" ? 3 + (turn % 4) : turn, this.blinking), dx, dy, { shade: 0 });
    this._drawBits(dt);
    this._bank(front);
  }
}
