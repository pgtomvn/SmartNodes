// js/pixel/codeScene.js
// Màn chơi pixel 2.5D: ô gạch có mặt trên và vách trước, vật đứng xếp theo hàng từ xa tới gần.
// Cùng cách gọi với js/codeScene.js: arenaIndex, reset, play, celebrate, showArena, showTrail.
import { PixelScene, THEMES } from "./scene.js";
import { C, INK } from "./px.js";
import { decor, dragon, isle, slab } from "./sprites.js";
import { DELTA, startState } from "../programEngine.js";
import { Spring, clamp01, easeInOut, easeOut, follow } from "../motion.js";

const HOP = 0.42; // giây cho một bước nhảy
const parse = (key) => key.split(",").map(Number);

export class CodeScene extends PixelScene {
  constructor({ level, viewport, ...opts }) {
    super({ theme: THEMES[level.chapter.id] ?? THEMES.mystery, planets: [["ringed", 0.77, 0.2, 0.075, 0.35], ["moon", 0.27, 0.2, 0.045, 0.25], ["sea", 0.235, 0.74, 0.055, 0.3]], ...opts });
    Object.assign(this, { level, viewport, arenas: level.arenas, arenaIndex: 0, trail: [], shots: [], hue: 0, arenaAge: 0, drop: 0 });
    this.cols = Math.max(...level.arenas.map((a) => a.bounds.maxX)) + 1;
    this.rows = Math.max(...level.arenas.map((a) => a.bounds.maxZ)) + 1;
    this.zoom = new Spring(0, { frequency: 0.8, damping: 1 });
    this.squash = new Spring(1, { frequency: 3.4, damping: 0.42 });
    this.reset();
  }

  // Khung còn đổi cỡ khi font tải xong, nên theo dõi khung chứ không chỉ theo dõi cửa sổ.
  start() {
    super.start();
    this._watch = new ResizeObserver(() => this.layout());
    this._watch.observe(this.viewport);
  }
  stop() { this._watch?.disconnect(); super.stop(); }

  get arena() { return this.arenas[this.arenaIndex]; }

  // Chọn cỡ ô lớn nhất vừa khung, theo số pixel chẵn.
  layout() {
    const { k, cols, rows } = this, v = this.viewport.getBoundingClientRect(), w = v.width / k, h = v.height / k;
    this.tw = 2 * Math.floor(Math.min(w / (cols + 1.5), h / ((rows + 1.5) * 0.8), 44) / 2);
    this.th = Math.round(this.tw * 0.8);
    this.s = this.tw / 27; // cỡ vật đứng trên ô
    this.x0 = Math.round((v.left + v.width / 2) / k - (cols * this.tw) / 2);
    this.y0 = Math.round((v.top + v.height / 2) / k - (rows * this.th) / 2 + this.th * 0.55);
    const rx = Math.round((cols / 2 + 1.35) * this.tw), ry = Math.round((rows / 2 + 0.95) * this.th);
    this.base = { rx, ry, x: Math.round(this.x0 + (cols * this.tw) / 2), y: Math.round(this.y0 + (rows * this.th) / 2) };
    // Đồ trang trí đứng quanh mép, không đứng trên ô nào.
    const deg = Math.PI / 180, { big, leaf } = this.theme;
    this.props = [[-152, 0], [-122, 1], [-60, 2], [-29, 3], [172, 4], [8, 5], [140, 4], [42, 5]].map(([a, i]) => ({ name: i < 4 ? big[i] : i === 4 ? "bush" : "rock", x: this.base.x + Math.cos(a * deg) * rx * 0.86, y: this.base.y + Math.sin(a * deg) * ry * 0.96, s: this.s * (i < 4 ? 0.72 : i === 4 ? 0.7 : 0.5), leaf }))
      .filter((p) => !(Math.abs(p.x - this.base.x) < (cols / 2 + 0.3) * this.tw && Math.abs(p.y - this.base.y) < (rows / 2 + 0.2) * this.th));
  }

  // Ô (x, z) của luật chơi sang giữa ô trên tranh. +x nằm bên trái, +z nằm phía xa.
  at(x, z) {
    const b = this.arena.bounds, c = (this.cols - 1 - b.maxX) / 2 + b.maxX - x, r = (this.rows - 1 - b.maxZ) / 2 + b.maxZ - z;
    return { x: this.x0 + (c + 0.5) * this.tw, y: this.y0 + (r + 0.5) * this.th };
  }

  async showArena(index) {
    if (index === this.arenaIndex && !this._sinking) return this.reset();
    const token = (this._sinking = {});
    if (!this.calm) await new Promise((r) => setTimeout(r, 380));
    if (this._sinking !== token) return;
    this._sinking = null;
    this.arenaIndex = index;
    this.arenaAge = 0;
    this.reset();
  }

  reset() {
    const s = startState(this.arena);
    this.pos = { x: s.x, z: s.z };
    this.cell = { x: s.x, z: s.z };
    this.dir = s.dir;
    this.effect = this.hop = this.later = this.scan = null;
    this.zoom.target = 0;
    this.trail = [];
    this.hue = 0;
    this.size = new Map();
    this._sync(s);
  }

  _sync({ gems, broken }, lively = false) {
    for (const [list, taken, colors] of [[this.arena.gems, gems, ["#d9fff6", "#38c4ae"]], [this.arena.crystals, broken, ["#ffc6da", "#f583ab"]]])
      for (const key of list) {
        const item = this.size.get(key) ?? { size: 1, gone: false };
        if (taken.includes(key) && !item.gone && lively) { const p = this.at(...parse(key)); this.burst(p.x, p.y - this.th * 0.4, { count: 14, colors, speed: 46, up: 50, size: 3 }); }
        item.gone = taken.includes(key);
        this.size.set(key, item);
      }
    this.awake = gems.length === this.arena.gems.size; // nhặt đủ tinh thể thì sao mới sáng
  }

  showTrail(steps) {
    let from = startState(this.arena);
    this.trail = steps.flatMap((s) => {
      const list = s.x !== from.x || s.z !== from.z ? [0.34, 0.67, 1].map((q) => ({ x: from.x + (s.x - from.x) * q, z: from.z + (s.z - from.z) * q })) : [];
      from = s;
      return list;
    });
  }

  _land() { this.pos = { ...this.cell }; this.hop = null; }

  play(step) {
    this._land();
    const [dx, dz] = DELTA[step.dir];
    if (step.type === "blocked") this.hop = { from: { ...this.pos }, to: { x: step.x + dx * 0.3, z: step.z + dz * 0.3 }, t: 0, bump: true };
    else if (step.x !== this.pos.x || step.z !== this.pos.z) this.hop = { from: { ...this.pos }, to: { x: step.x, z: step.z }, t: 0 };
    this.cell = { x: step.x, z: step.z };
    if (step.dir !== this.dir) this.squash.velocity = -5;
    this.dir = step.dir;
    const p = this.at(step.x, step.z);
    if (step.type === "yes" || step.type === "no") this.scan = { x: step.x + dx, z: step.z + dz, color: step.type === "yes" ? "#e0403c" : "#4fb34a", t: 0.8 };
    else if (step.type === "call") this.burst(p.x, p.y - this.th, { count: 7, star: true, up: 60, life: 0.8 });
    else if (step.type === "spell") { this.shots.push({ x: step.x, z: step.z, dx, dz, t: 0 }); this.squash.velocity = 5; }
    else if (step.cmd === "DANCE") this.effect = { type: "dance", t: 0, duration: 0.9 };
    else if (step.cmd === "COLOR") { this.hue = 50 + Math.random() * 250; this.burst(p.x, p.y - this.th * 0.5, { count: 12, colors: ["#ff8fb8", "#ffd75c", "#8fc0ff"], size: 3 }); }
    this.later = { t: step.type === "spell" ? 0.16 : step.type === "move" ? HOP * 0.8 : 0, step };
  }

  celebrate() {
    this._land();
    this.effect = { type: "celebrate", t: 0, duration: 1.4 };
    this.dir = 2;
    this.zoom.target = 1;
    const p = this.at(this.cell.x, this.cell.z);
    this.burst(p.x, p.y - this.th * 0.6, { count: 12, star: true, speed: 60, up: 90, life: 1.2 });
    this.burst(p.x, p.y - this.th * 0.6, { count: 20, colors: ["#ffffff", "#8ff0dc", "#ffb3cb", "#ffd75c"], speed: 80, up: 80, life: 1.1, size: 3 });
  }

  update(dt) {
    this.arenaAge += dt;
    this.drop += ((this._sinking ? 1 : 0) - this.drop) * follow(9, dt);
    if (this.calm) this.zoom.set(0); else this.zoom.update(dt);
    this.squash.update(dt);
    if (this.later && (this.later.t -= dt) <= 0) { this._sync(this.later.step, true); this.later = null; }
    for (const i of this.size.values()) i.size += ((i.gone ? 0 : 1) - i.size) * follow(14, dt);
    if (this.scan && (this.scan.t -= dt) <= 0) this.scan = null;
    if (this.effect && (this.effect.t += dt) >= this.effect.duration) this.effect = null;
    this.lift = 0;
    const h = this.hop;
    if (!h) return;
    const before = h.t / HOP, p = Math.min(1, (h.t += dt) / HOP), q = h.bump ? Math.sin(easeInOut(p) * Math.PI) : easeInOut(p);
    this.pos = { x: h.from.x + (h.to.x - h.from.x) * q, z: h.from.z + (h.to.z - h.from.z) * q };
    this.lift = Math.sin(p * Math.PI) * this.th * (h.bump ? 0.2 : 0.62);
    const at = this.at(this.pos.x, this.pos.z);
    if (h.bump && before < 0.5 && p >= 0.5) { this.squash.velocity = 9; this.burst(at.x, at.y - this.th * 0.5, { count: 6, colors: ["#fff0a0", "#ffffff"], speed: 50, size: 3 }); }
    if (p === 1) { this._land(); if (!h.bump) { this.squash.velocity = 7; this.burst(at.x, at.y, { count: 6, colors: ["#fff8e2", "#dcc9ff"], speed: 30, up: 14, gravity: 40, life: 0.4 }); } }
  }

  draw(dt) {
    const { g, W, H, tw, th, s, time: t, base } = this, z = clamp01(this.zoom.value), hero = this.at(this.pos.x, this.pos.z);
    this.drawSky();
    g.save();
    if (z > 0.002) { const f = 1 + 0.8 * z; g.translate(hero.x + (W / 2 - hero.x) * z, hero.y + (H * 0.75 - hero.y) * z); g.scale(f, f); g.translate(-Math.round(hero.x), -Math.round(hero.y)); }
    const deep = Math.round(base.ry * 0.5);
    g.drawImage(isle(base.rx, base.ry, deep, this.theme.grass, this.theme.soil, 3), base.x - base.rx - 3, base.y - base.ry - 3);
    const [tiles, wait] = [[...this.arena.tiles], this.calm ? 0 : 0.035], face = Math.max(3, Math.round(th * 0.2)), things = [];
    const rise = (x, zz) => { const p = this.calm ? 1 : clamp01((this.arenaAge - 0.1 - wait * (Math.abs(x - this.arena.start.x) + Math.abs(zz - this.arena.start.z)) * 1.6) / 0.3); return { show: p > 0 && this.drop < 0.6, dy: Math.round((1 - easeOut(p)) * th * 0.7 + this.drop * th * 0.8) }; };
    // Gạch vẽ từ hàng xa tới gần để vách trước che đúng.
    for (const [x, zz] of tiles.map(parse).sort((a, b) => b[1] - a[1])) {
      const r = rise(x, zz), p = this.at(x, zz), key = `${x},${zz}`;
      if (!r.show) continue;
      const left = Math.round(p.x - tw / 2), top = Math.round(p.y - th / 2) - face + r.dy, start = x === this.arena.start.x && zz === this.arena.start.z;
      g.drawImage(slab(tw, th, face, start ? C.blue : (x + zz) & 1 ? ["#fffdf2", "#fff1cd", "#ecd29a"] : ["#fff3d0", "#f6dda6", "#dcb979"], start ? C.ink : C.wood), left, top);
      if (start) this._arrow(p.x, p.y - face + r.dy, this.arena.start.dir);
      const y = p.y - face * 0.5 + th * 0.26 + r.dy, add = (go) => things.push({ y, go });
      if (this.arena.rocks.has(key)) add(() => this.stand(decor("rock", s * 0.95, (x + zz) & 1), p.x, y));
      const item = this.size.get(key);
      if (item && item.size > 0.06) add(() => this.arena.gems.has(key)
        ? this.stand(decor("gem", s * 0.9, [1, 0.72, 0.3, 0.72][this.calm ? 0 : Math.floor(t * 5 + x) % 4]), p.x, y - 3 - this.bob(1.4, x * 0.5), { sx: item.size, sy: item.size, shade: 0 })
        : this.stand(decor("crystal", s * 0.92), p.x, y + 1, { sx: item.size, sy: item.size }));
      if (this.arena.goal === key) add(() => {
        g.drawImage(slab(Math.round(tw * 0.62), Math.round(th * 0.46), 4, this.awake ? C.coral : C.stone, this.awake ? C.red : C.violet), Math.round(p.x - tw * 0.31), Math.round(y - th * 0.36));
        if (z > 0.9) return;
        const up = Math.round(4 + z * th * 1.6) + this.bob(1.6), pulse = this.calm ? 0 : Math.floor(t * 4) % 2;
        if (this.awake) { g.fillStyle = "rgba(255, 240, 160, .4)"; const c = Math.round(y - th * 0.5 - up), R = Math.round(tw * 0.5) + pulse; for (let j = -R; j <= R; j += 2) { const w = Math.round(Math.sqrt(R * R - j * j) / 2) * 2; g.fillRect(Math.round(p.x) - w, c + j, w * 2, 2); } }
        g.globalAlpha = this.awake ? 1 : 0.55;
        this.stand(decor("star", s * 0.92, [1, 0.8, 1, 0.8][Math.floor(t * 2.4) % 4]), p.x, y - up, { shade: 0, sx: 1 - z, sy: 1 - z });
        g.globalAlpha = 1;
      });
    }
    for (const o of this.props) things.push({ y: o.y, go: () => this.stand(decor(o.name, o.s, ...(o.leaf && ["tree", "pine", "bush"].includes(o.name) ? [o.leaf] : [])), o.x, o.y, o.y < hero.y ? { sx: 1 - z, sy: 1 - z, shade: z > 0.5 ? 0 : 0.42 } : {}) }); // lúc thắng, cây phía xa nhường chỗ cho chữ
    if (this.scan) { const p = this.at(this.scan.x, this.scan.z); g.fillStyle = this.scan.color; const a = Math.round(p.x - tw / 2) + 1, b = Math.round(p.y - th / 2 - face) + 1; if (Math.floor(this.scan.t * 10) % 3) for (const r of [[a, b, tw - 2, 2], [a, b + th - 4, tw - 2, 2], [a, b, 2, th - 2], [a + tw - 4, b, 2, th - 2]]) g.fillRect(...r); }
    for (const [i, d] of this.trail.entries()) { const p = this.at(d.x, d.z), on = (i - Math.floor(t * 8)) % 6 === 0; g.fillStyle = INK; g.fillRect(Math.round(p.x) - 3, Math.round(p.y - face) - 3, 6, 6); g.fillStyle = on ? "#ffffff" : C.yellow[1]; g.fillRect(Math.round(p.x) - 2, Math.round(p.y - face) - 2, 4, 4); }

    const foot = hero.y - face * 0.5 + th * 0.3;
    things.push({ y: foot + 0.5, go: () => this._hero(hero.x, foot) });
    things.sort((a, b) => a.y - b.y).forEach((o) => o.go());

    this.shots = this.shots.filter((o) => {
      const q = (o.t += dt) / 0.24, p = this.at(o.x + o.dx * q * 1.1, o.z + o.dz * q * 1.1);
      this.stand(decor("star", s * 0.5), p.x, p.y - th * 0.2, { shade: 0 });
      this.burst(p.x, p.y - th * 0.4, { count: 1, colors: ["#fff0a0"], speed: 8, up: 4, gravity: 10, life: 0.4 });
      return q < 1;
    });
    this._drawBits(dt);
    g.restore();
  }

  _hero(x, y) {
    if (!this.calm && this.arenaAge < 0.25) return;
    const { g, s, th } = this, e = this.effect, p = e ? e.t / e.duration : 0, leap = e ? Math.abs(Math.sin(p * Math.PI * 2)) * th * 0.5 : 0, won = this.zoom.target === 1;
    const view = e?.type === "dance" ? [0, 1, 2, 3][(this.dir + Math.floor(p * 8)) % 4] : this.dir, k = Math.min(1.25, Math.max(0.78, this.squash.value)), lift = this.lift + leap;
    this.shadow(x, y, this.tw * (0.36 - 0.1 * clamp01(lift / th)));
    if (this.hue) g.filter = `hue-rotate(${this.hue}deg)`;
    // Lò xo: ấn xuống thì bè ra, bật lên thì thon lại.
    this.stand(dragon(view, s * 0.98, lift > 2 ? "air" : e || won ? "happy" : this.blinking ? "blink" : "idle"), x, y - lift - (lift ? 0 : this.bob()), { shade: 0, sx: 2 - k > 1.2 ? 1.2 : 2 - k, sy: k });
    g.filter = "none";
  }

  // Mũi tên chỉ hướng xuất phát vẽ trên ô xanh.
  _arrow(x, y, dir) {
    const { g } = this, n = Math.round(this.tw * 0.2), [dx, dy] = [[0, -1], [-1, 0], [0, 1], [1, 0]][dir];
    g.fillStyle = "#ffffff";
    for (let i = 0; i <= n; i++) { const px = Math.round(x + dx * (n - i) * 0.9), py = Math.round(y + dy * (n - i) * 0.8); if (dx) g.fillRect(px, py - i, 1, 2 * i + 1); else g.fillRect(px - i, py, 2 * i + 1, 1); }
  }
}
