// js/pixel/scene.js
// Khung chung của ba cảnh pixel: canvas độ phân giải thấp, bầu trời nhiều lớp trôi khác tốc độ, hạt, nhạc nền.
import { mix, hash } from "./px.js";
import { cloud, decor, planet } from "./sprites.js";
import { follow } from "../motion.js";

const MUTE_KEY = "smartnodes_muted";
const green = ["#b9ec7f", "#86cf55", "#5aab41"];
// sky: từ trên xuống. grass, soil: [sáng, chính, tối].
export const THEMES = {
  meadow: { sky: ["#4a63c8", "#6489e2", "#8db4f2", "#c4e2fb"], grass: green, soil: ["#d29a5e", "#b3763f", "#86502f"], big: ["tree", "pine", "tree", "pine"] },
  hill: { sky: ["#d8628a", "#f08a80", "#fab88f", "#fde3bd"], grass: ["#ffe08a", "#f7bd4d", "#dc9334"], soil: ["#d98560", "#b85f48", "#8a4038"], leaf: ["#ffc46b", "#f08a35", "#c05c25"], big: ["snail", "tree", "tree", "bush"] },
  forest: { sky: ["#2f8fa8", "#4fb3b4", "#86d4bf", "#cdf2d8"], grass: ["#8fe3b0", "#52bd8a", "#359470"], soil: ["#a88bd0", "#8567b4", "#62498f"], leaf: ["#7ddfa8", "#2fa07c", "#1f7363"], big: ["mushroom", "pine", "mushroom", "pine"] },
  night: { sky: ["#4540a8", "#6257c4", "#8b78dc", "#bfaaf2"], grass: ["#d9ccff", "#b3a1f2", "#8f7bdc"], soil: ["#7d74d8", "#5d55b8", "#443d92"], leaf: ["#a9c4ff", "#6f8df0", "#4a62c0"], big: ["crystal", "lamp", "crystal", "lamp"] },
  mystery: { sky: ["#b04fa0", "#dc78b4", "#f4a9c8", "#fddde4"], grass: ["#ffc9dd", "#f79abf", "#d66f9c"], soil: ["#b98bdc", "#9468c0", "#6d4899"], leaf: ["#d9b2ff", "#a878e0", "#7a50b0"], big: ["mushroom", "tree", "crystal", "tree"] },
  space: { sky: ["#3f4db4", "#5470d4", "#7f9dec", "#bcd0fa"], grass: green, soil: ["#d29a5e", "#b3763f", "#86502f"], big: ["tree", "pine"] },
};
export const PLANETS = {
  ringed: [["#ffb27a", "#f58a5a", "#ffd09a", "#ef7a50", "#ffb27a"], ["#ffe9a8", "#f0b95a"]],
  sea: [["#8be8e0", "#4fc6d6", "#6fdadc", "#3aa7c8", "#5fd0d8"], null],
  moon: [["#ddd2ff"], null, true],
};

export class PixelScene {
  // planets: [tên trong PLANETS, ngang, dọc, bán kính theo chiều cao, độ trôi].
  constructor({ theme, planets = [], musicUrl, getHandState }) {
    Object.assign(this, { theme, planets, musicUrl, getHandState: getHandState ?? (() => null) });
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.time = 0;
    this.drift = { x: 0, y: 0 };
    this.bits = [];
    this._resize = this._resize.bind(this);
    this._tick = this._tick.bind(this);
  }

  start() {
    this.view = Object.assign(document.createElement("canvas"), { className: "pixel-view" });
    this.g = this.view.getContext("2d");
    document.getElementById("canvas-container").replaceChildren(this.view);
    addEventListener("resize", this._resize);
    this._resize();
    this._music();
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  stop() { cancelAnimationFrame(this._raf); removeEventListener("resize", this._resize); this.audio?.pause(); }

  _music() {
    if (!this.musicUrl) return;
    this.audio = Object.assign(new Audio(this.musicUrl), { loop: true, volume: 0.25, muted: this.muted });
    // Trình duyệt chỉ cho phát sau lần chạm đầu tiên.
    const go = () => this.audio.play().catch(() => addEventListener("pointerdown", go, { once: true }));
    go();
  }
  get muted() { return localStorage.getItem(MUTE_KEY) === "1"; }
  set muted(on) { localStorage.setItem(MUTE_KEY, on ? "1" : "0"); if (this.audio) this.audio.muted = on; }

  // k: một pixel của tranh to bằng bao nhiêu pixel màn hình, luôn là số nguyên để không bị nhoè.
  _resize() {
    this.k = Math.max(2, Math.round(innerHeight / 256));
    this.W = Math.ceil(innerWidth / this.k);
    this.H = Math.ceil(innerHeight / this.k);
    Object.assign(this.view, { width: this.W, height: this.H });
    Object.assign(this.view.style, { width: `${this.W * this.k}px`, height: `${this.H * this.k}px` });
    this.g.imageSmoothingEnabled = false;
    this._paintSky();
    this.layout();
  }

  layout() {}

  // Trời chia dải, chỗ giáp hai dải là các hàng so le.
  _paintSky() {
    const { W, H } = this, el = this.sky = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = el.getContext("2d"), s = this.theme.sky, n = 10, band = H / n;
    const at = (i) => { const t = Math.min(0.999, Math.max(0, i / (n - 1))) * (s.length - 1), a = Math.floor(t); return mix(s[a], s[a + 1], t - a); };
    for (let i = 0; i < n; i++) {
      const y = Math.round(i * band);
      g.fillStyle = at(i);
      g.fillRect(0, y, W, Math.ceil(band) + 1);
      if (!i) continue;
      g.fillStyle = at(i - 1);
      for (let x = 0; x < W; x += 4) g.fillRect(x, y, 2, 1);
      for (let x = 2; x < W; x += 8) g.fillRect(x, y + 1, 2, 1);
    }
    this.stars = Array.from({ length: Math.round((W * H) / 1500) }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) ** 1.5 * H * 0.8, big: hash(i, 3) > 0.84, t: hash(i, 4) * 6 }));
  }

  // z: 0 đứng yên ở rất xa, 1 trôi theo tay nhiều nhất.
  shift(z) { return [Math.round(-this.drift.x * 16 * z), Math.round(-this.drift.y * 9 * z)]; }

  drawSky() {
    const { g, W, H, time: t } = this;
    g.drawImage(this.sky, 0, 0);
    const [sx, sy] = this.shift(0.15);
    for (const s of this.stars) {
      const on = this.calm ? 1 : Math.sin(t * 1.7 + s.t), x = Math.round(s.x + sx), y = Math.round(s.y + sy);
      g.fillStyle = on > -0.2 ? "#ffffff" : "#dfe6ff";
      if (s.big && on > 0) { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); if (on > 0.6) { g.fillRect(x - 1, y - 1, 3, 3); } }
      else if (on > -0.75) g.fillRect(x, y, 1, 1);
    }
    for (const [name, px, py, r, z] of this.planets) {
      const [colors, ring, holes] = PLANETS[name], img = planet(Math.round(r * H), colors, ring, holes), [x, y] = this.shift(z);
      g.drawImage(img, Math.round(px * W - img.width / 2) + x, Math.round(py * H - img.height / 2) + y + (this.calm ? 0 : Math.round(Math.sin(t * 0.7 + px * 9) * 1.4)));
    }
    for (let i = 0; i < 4; i++) {
      const w = 34 + 14 * i, img = cloud(w, i), [x, y] = this.shift(0.3 + 0.12 * i), span = W + 2 * w;
      g.drawImage(img, Math.round(((hash(i, 7) * span + (this.calm ? 0 : t * (1.4 + i * 0.8))) % span) - w) + x, Math.round(H * (0.2 + 0.16 * ((i * 2) % 4))) + y);
    }
  }

  // Đặt hình đứng: (x, y) là điểm giữa chân.
  stand(img, x, y, { flip = false, sx = 1, sy = 1, shade = 0.42 } = {}) {
    const { g } = this, w = Math.round(img.width * sx), h = Math.round(img.height * sy);
    if (shade) this.shadow(x, y, img.width * shade);
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (flip) g.scale(-1, 1);
    g.drawImage(img, -Math.round(w / 2), -h + 1, w, h);
    g.restore();
  }
  shadow(x, y, r, alpha = 0.3) {
    const { g } = this, h = Math.max(1, Math.round(r * 0.34));
    g.fillStyle = `rgba(38, 24, 80, ${alpha})`;
    for (let j = -h; j <= h; j++) { const w = Math.round(r * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); g.fillRect(Math.round(x) - w, Math.round(y) + j, 2 * w, 1); }
  }

  burst(x, y, { count = 8, colors = ["#ffffff"], speed = 40, up = 40, gravity = 110, life = 0.6, size = 2, star = false } = {}) {
    if (this.calm) return;
    for (let i = 0; i < count; i++) { const a = (i / count) * 6.283 + Math.random(), v = speed * (0.5 + Math.random() * 0.6); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - up * (0.5 + Math.random() * 0.7), gravity, t: 0, life: life * (0.7 + Math.random() * 0.6), size, star, color: colors[i % colors.length] }); }
  }
  _drawBits(dt) {
    const { g } = this;
    this.bits = this.bits.filter((b) => {
      b.t += dt; b.vy += b.gravity * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const left = 1 - b.t / b.life;
      if (left <= 0) return false;
      const n = Math.max(1, Math.ceil(b.size * left)), x = Math.round(b.x), y = Math.round(b.y);
      if (b.star) { const img = decor("star", 0.36); g.drawImage(img, x - 5, y - 5); return true; }
      g.fillStyle = b.color;
      g.fillRect(x - (n >> 1), y - (n >> 1), n, n);
      return true;
    });
  }

  _tick(now) {
    this._raf = requestAnimationFrame(this._tick);
    const dt = Math.min(0.05, (now - this._last) / 1000), hand = this.getHandState(), seen = !!hand?.isHandDetected && !this.calm, k = follow(3, dt);
    this._last = now;
    this.time += dt;
    this.seen = seen;
    this.drift.x += ((seen ? hand.cursorX / innerWidth - 0.5 : 0) - this.drift.x) * k;
    this.drift.y += ((seen ? hand.cursorY / innerHeight - 0.5 : 0) - this.drift.y) * k;
    this.update(dt);
    this.draw(dt);
  }
  // Nháy mắt thỉnh thoảng một cái.
  get blinking() { return !this.calm && this.time % 3.4 > 3.25; }
  bob(speed = 1.6, phase = 0) { return this.calm ? 0 : Math.floor((this.time * speed + phase) % 2); }
}
