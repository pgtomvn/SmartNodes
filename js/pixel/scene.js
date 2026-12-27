// js/pixel/scene.js
// Khung chung của ba cảnh pixel: bầu trời gradient nhiều lớp trôi khác tốc độ, sao chổi, hạt.
// Hình vẽ theo ô pixel to, nhưng được đặt theo điểm ảnh thật của màn hình nên trượt mượt mà vẫn sắc nét.
import { hash } from "./px.js";
import { skyCanvas } from "./sky.js";
import { FRAMES, cloud, decor, planet } from "./sprites.js";
import { Comet } from "./comet.js";
import { follow } from "../motion.js";
import { pixelRatio } from "../stageSize.js";

const green = ["#b9ec7f", "#86cf55", "#5aab41"];
// sky: từ trên xuống. grass, soil: [sáng, chính, tối].
export const THEMES = {
  meadow: { sky: ["#2a5fc0", "#3f8adf", "#74bcf2", "#b4e4fb", "#e9fbf6"], grass: green, soil: ["#d29a5e", "#b3763f", "#86502f"], big: ["launchpad", "pine", "tree", "flag"], small: ["helmetpot", "satellite", "rover", "rock"] },
  hill: { sky: ["#6a3f9a", "#c25a94", "#f2837a", "#fbb884", "#ffe6b8"], grass: ["#ffe08a", "#f7bd4d", "#dc9334"], soil: ["#d98560", "#b85f48", "#8a4038"], leaf: ["#ffc46b", "#f08a35", "#c05c25"], big: ["snailstation", "spiraltree", "spiraltree", "windmill"], small: ["bush", "snail", "fossil", "rock"] },
  forest: { sky: ["#17607e", "#2f93a5", "#63c2b6", "#a9e6c8", "#e6f9d8"], grass: ["#8fe3b0", "#52bd8a", "#359470"], soil: ["#a88bd0", "#8567b4", "#62498f"], leaf: ["#7ddfa8", "#2fa07c", "#1f7363"], big: ["mushhouse", "pine", "mushroom", "lantern"], small: ["fern", "glowshrooms", "bush", "rock"] },
  night: { sky: ["#15123f", "#2c2a78", "#5448b4", "#8d77de", "#cdb5f6"], grass: ["#d9ccff", "#b3a1f2", "#8f7bdc"], soil: ["#7d74d8", "#5d55b8", "#443d92"], leaf: ["#a9c4ff", "#6f8df0", "#4a62c0"], big: ["observatory", "crystal", "lamp", "bluecrystal"], small: ["egg", "bluecrystal", "meteor", "crystal"] },
  season: { sky: ["#3f7fc9", "#7fb9ea", "#bfe3f7", "#ffe1ec", "#fff3e0"], grass: ["#d6f2a0", "#a5d86a", "#74ad4c"], soil: ["#a9a0d8", "#8579ba", "#5f5593"], leaf: ["#ffd3e2", "#ff9dc0", "#dd6f9a"], big: ["twotree", "snowpine", "blossom", "snowpine"], small: ["snowman", "tulips", "bush", "rock"] },
  bell: { sky: ["#3b3a8f", "#6c62c4", "#c58fd6", "#ffc3b0", "#fff0c9"], grass: ["#f1e4cf", "#d6c0a6", "#a98f7c"], soil: ["#c2705f", "#a0524a", "#753a3a"], leaf: ["#ffe08a", "#f7bd4d", "#dc9334"], big: ["belltower", "clockhouse", "bellpost", "tree"], small: ["alarm", "bellpost", "bush", "alarm"] },
  ring: { sky: ["#0e1c4a", "#1d3f86", "#2f78bf", "#6cc3e0", "#d3f5f0"], grass: ["#ffd9a8", "#f2ab6c", "#cc7d49"], soil: ["#8d6fd1", "#6b50ad", "#4a3683"], leaf: ["#8be8e0", "#4fc6d6", "#2e93ad"], big: ["orrery", "hooptree", "gear", "hooptree"], small: ["ringrock", "gear", "bush", "rock"] },
  garden: { sky: ["#2c6e5a", "#5fae6d", "#b5dc7c", "#f3f0a2", "#fffbe0"], grass: ["#e2f58f", "#b4dc55", "#82b03a"], soil: ["#a56a48", "#834d37", "#5c3429"], leaf: ["#ffe27a", "#ffb93f", "#e08a2a"], big: ["greenhouse", "sunstar", "scarecrow", "sunstar"], small: ["pumpkin", "wateringcan", "sunstar", "bush"] },
  cloud: { sky: ["#5a5fc4", "#9a8ae6", "#e3b0e8", "#ffd0cf", "#fff1dc"], grass: ["#ffffff", "#e8edff", "#c6d0f7"], soil: ["#c9b8f0", "#a392d8", "#7a6bb5"], leaf: ["#ffd3e2", "#ff9dc0", "#dd6f9a"], big: ["skydock", "balloon", "cloudtree", "windsock"], small: ["pinwheel", "cloudtree", "windsock", "pinwheel"] },
  beacon: { sky: ["#142a63", "#24588f", "#3f97ae", "#ffb98a", "#ffe6bd"], grass: ["#a5e6c6", "#62c2a0", "#3c9482"], soil: ["#9ba7cc", "#717da9", "#4c5683"], leaf: ["#8ff0c4", "#3fb99a", "#26837a"], big: ["lighthouse", "sailboat", "palm", "buoy"], small: ["shell", "buoy", "anchor", "shell"] },
  mystery: { sky: ["#6d3a9c", "#b653ac", "#ee86bd", "#fbb9cf", "#ffe9e4"], grass: ["#ffc9dd", "#f79abf", "#d66f9c"], soil: ["#b98bdc", "#9468c0", "#6d4899"], leaf: ["#d9b2ff", "#a878e0", "#7a50b0"], big: ["mushroom", "tree", "crystal", "lantern"], small: ["egg", "glowshrooms", "meteor", "rock"] },
  space: { sky: ["#2b2f8f", "#4156c4", "#6f8cec", "#a9c6fb", "#e6eefc"], grass: green, soil: ["#d29a5e", "#b3763f", "#86502f"] },
};
export const PLANETS = {
  ringed: [["#ffb27a", "#f58a5a", "#ffd09a", "#ef7a50", "#ffb27a"], ["#ffe9a8", "#f0b95a"]],
  sea: [["#8be8e0", "#4fc6d6", "#6fdadc", "#3aa7c8", "#5fd0d8"], null],
  moon: [["#ddd2ff"], null, true],
};

export class PixelScene {
  // planets: [tên trong PLANETS, ngang, dọc, bán kính theo chiều cao, độ trôi].
  constructor({ theme, planets = [], clouds, getHandState, comet = true }) {
    Object.assign(this, { theme, planets, clouds, getHandState: getHandState ?? (() => null) });
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.time = 0;
    this.clouds ??= 4;
    this.drift = { x: 0, y: 0 };
    this.bits = [];
    this.comet = comet ? new Comet() : null; // màn hình chờ không có sao chổi
    this.pan = 0; // bản đồ đang xem trang trời thứ mấy, sao và hành tinh ở xa trôi theo rất ít
    this._resize = this._resize.bind(this);
    this._tick = this._tick.bind(this);
  }

  start() {
    this.view = Object.assign(document.createElement("canvas"), { className: "pixel-view" });
    this.g = this.view.getContext("2d");
    document.getElementById("canvas-container").replaceChildren(this.view);
    addEventListener("resize", this._resize);
    this._resize();
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  stop() { cancelAnimationFrame(this._raf); removeEventListener("resize", this._resize); }

  // unit: một ô pixel của tranh to bằng bao nhiêu điểm ảnh thật, luôn là số nguyên. k: bằng bao nhiêu px CSS.
  _resize() {
    const dpr = pixelRatio(), { view, g } = this;
    this.unit = Math.max(2, Math.round((Math.min(innerHeight, innerWidth * 0.75) * dpr) / 256)); // cửa sổ cao và hẹp thì tính theo bề ngang
    this.k = this.unit / dpr;
    this.W = Math.ceil(innerWidth / this.k);
    this.H = Math.ceil(innerHeight / this.k);
    Object.assign(view, { width: this.W * this.unit, height: this.H * this.unit });
    Object.assign(view.style, { width: `${this.W * this.k}px`, height: `${this.H * this.k}px` });
    g.setTransform(this.unit, 0, 0, this.unit, 0, 0);
    g.imageSmoothingEnabled = false;
    this._paintSky();
    this.layout();
  }

  layout() {}

  // Đặt vào điểm ảnh thật gần nhất.
  snap(v) { return Math.round(v * this.unit) / this.unit; }

  // Hình đang tới lượt của một món đồ có nhiều khung. Trứng rồng lâu lâu mới cựa mình.
  live(name, s, ...rest) {
    const n = FRAMES[name], f = Math.floor(this.time * 6) % (name === "egg" ? 34 : n);
    return decor(name, s, ...rest, ...(n ? [this.calm || f >= n ? 0 : f] : []));
  }

  _paintSky() {
    const { W, H } = this;
    this.sky = skyCanvas(W, H, this.theme.sky);
    this.stars = Array.from({ length: Math.round((W * H) / 1500) }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) ** 1.5 * H * 0.8, big: hash(i, 3) > 0.84, t: hash(i, 4) * 6 }));
  }

  // z: 0 đứng yên ở rất xa, 1 trôi theo tay nhiều nhất.
  shift(z) { return [this.snap(-this.drift.x * 16 * z), this.snap(-this.drift.y * 9 * z)]; }

  // back: vẽ thêm sau lưng các hành tinh và mây, ví dụ mặt trăng lớn ở trang chủ.
  drawSky(back) {
    const { g, W, H, time: t } = this;
    g.drawImage(this.sky, 0, 0);
    const [drift, sy] = this.shift(0.15), sx = drift - Math.round(this.pan * W * 0.07);
    for (const s of this.stars) {
      const on = this.calm ? 1 : Math.sin(t * 1.7 + s.t), x = (Math.round(s.x) + sx + W) % W, y = Math.round(s.y) + sy;
      g.fillStyle = on > -0.2 ? "#ffffff" : "#dfe6ff";
      if (s.big && on > 0) { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); if (on > 0.6) { g.fillRect(x - 1, y - 1, 3, 3); } }
      else if (on > -0.75) g.fillRect(x, y, 1, 1);
    }
    back?.();
    for (const [name, px, py, r, z] of this.planets) {
      const [colors, ring, holes] = PLANETS[name], img = planet(Math.round(r * H), colors, ring, holes), [x, y] = this.shift(z);
      g.drawImage(img, Math.round((px - this.pan * 0.42) * W - img.width / 2) + x, Math.round(py * H - img.height / 2) + y + (this.calm ? 0 : this.snap(Math.sin(t * 0.7 + px * 9) * 1.6)));
    }
    if (this.comet && !this.calm) this.comet.draw(this, this.dt ?? 0);
    for (let i = 0; i < this.clouds; i++) {
      const w = 34 + 14 * i, img = cloud(w, i), [x, y] = this.shift(0.3 + 0.12 * i), span = W + 2 * w;
      g.drawImage(img, this.snap(((hash(i, 7) * span + (this.calm ? 0 : t * (1.4 + i * 0.8))) % span) - w) + x, Math.round(H * (0.2 + 0.16 * ((i * 2) % 4))) + y);
    }
  }

  // Đặt hình đứng: (x, y) là điểm giữa chân.
  stand(img, x, y, { flip = false, sx = 1, sy = 1, shade = 0.42 } = {}) {
    const { g } = this, w = this.snap(img.width * sx), h = this.snap(img.height * sy);
    if (shade) this.shadow(x, y, img.width * shade);
    g.save();
    g.translate(this.snap(x), this.snap(y));
    if (flip) g.scale(-1, 1);
    g.drawImage(img, -this.snap(w / 2), -h + 1, w, h);
    g.restore();
  }
  shadow(x, y, r, alpha = 0.3) {
    const { g } = this, h = Math.max(1, Math.round(r * 0.34));
    g.fillStyle = `rgba(38, 24, 80, ${alpha})`;
    for (let j = -h; j <= h; j++) { const w = Math.round(r * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); g.fillRect(this.snap(x) - w, this.snap(y) + j, 2 * w, 1); }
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
      const n = Math.max(1, Math.ceil(b.size * left)), x = this.snap(b.x), y = this.snap(b.y);
      if (b.star) { const img = decor("star", 0.36); g.drawImage(img, x - 5, y - 5); return true; }
      g.fillStyle = b.color;
      g.fillRect(x - (n >> 1), y - (n >> 1), n, n);
      return true;
    });
  }

  _tick(now) {
    this._raf = requestAnimationFrame(this._tick);
    if (now - this._last < 10) return; // màn hình trên 100 Hz thì vẽ cách nhịp, nhường GPU cho bộ nhận tay
    const dt = Math.max(0, Math.min(0.05, (now - this._last) / 1000)), hand = this.getHandState(), seen = !!hand?.isHandDetected && !this.calm, k = follow(3, dt);
    this._last = now;
    this.time += this.dt = dt;
    this.seen = seen;
    this.drift.x += ((seen ? hand.cursorX / innerWidth - 0.5 : 0) - this.drift.x) * k;
    this.drift.y += ((seen ? hand.cursorY / innerHeight - 0.5 : 0) - this.drift.y) * k;
    this.update(dt);
    this.draw(dt);
  }
  // Nháy mắt thỉnh thoảng một cái.
  get blinking() { return !this.calm && this.time % 3.4 > 3.25; }
  bob(speed = 1.6, phase = 0) { return this.calm ? 0 : 0.6 + 0.6 * Math.sin((this.time * speed + phase) * Math.PI); }
}
