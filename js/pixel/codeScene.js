// js/pixel/codeScene.js
// Màn chơi pixel 2.5D: ô gạch có mặt trên và vách trước, vật đứng xếp theo hàng từ xa tới gần.
// Cùng cách gọi với js/codeScene.js: arenaIndex, reset, play, celebrate, showArena, showTrail. Thêm phần đoán ô: cellAt, asking, flag.
import { PixelScene, THEMES } from "./scene.js";
import { C, INK } from "./px.js";
import { ACTS, decor, dragon, isle, slab } from "./sprites.js";
import { Party, partyWarmups } from "./party.js";
import { PLATE, SNOW, SNOW_SIDE, beats, bell, button, flake, gate, letter, pad, seed } from "./tokens.js";
import { beep } from "./beep.js";
import { DELTA, cloudIn, gatesOpen, startState } from "../programEngine.js";
import { Spring, clamp01, easeInOut, easeOut, follow } from "../motion.js";

const HOP = 0.42; // giây cho một bước nhảy
const parse = (key) => key.split(",").map(Number);

export class CodeScene extends PixelScene {
  constructor({ level, viewport, ...opts }) {
    super({ theme: THEMES[level.look ?? level.chapter.id] ?? THEMES.mystery, planets: [["ringed", 0.77, 0.2, 0.075, 0.35], ["moon", 0.27, 0.2, 0.045, 0.25], ["sea", 0.235, 0.74, 0.055, 0.3]], ...opts });
    Object.assign(this, { level, viewport, arenas: level.arenas, arenaIndex: 0, trail: [], shots: [], hue: 0, arenaAge: 0, drop: 0, asking: false, flag: null, act: "idle", actAge: 0, quiet: 0 });
    this._measure();
    this.party = null; // đang ăn mừng trên bục, xem js/pixel/party.js
    this.sunk = 0; // sân đang ở dưới màn hình bao nhiêu phần, lúc chơi lại thì trồi lên
    this.squash = new Spring(1, { frequency: 3.4, damping: 0.42 });
    this.reset();
  }

  _measure() {
    this.cols = Math.max(...this.arenas.map((a) => a.bounds.maxX)) + 1;
    this.rows = Math.max(...this.arenas.map((a) => a.bounds.maxZ)) + 1;
  }

  // Khung còn đổi cỡ khi font tải xong, nên theo dõi khung chứ không chỉ theo dõi cửa sổ.
  start() {
    super.start();
    this._watch = new ResizeObserver(() => this.layout());
    this._watch.observe(this.viewport);
  }
  stop() { this._watch?.disconnect(); this._warming = null; super.stop(); }

  // Vẽ sẵn các khung hình của rồng lúc máy rảnh, để cú nhảy đầu tiên không bị khựng.
  _warm() {
    const party = partyWarmups(this);
    if (!self.requestIdleCallback || this.calm) return;
    const mine = (this._warming = {}), size = this.s * 0.98, todo = [...party.slice(0, 2), ...["hop", "bump", "cast", "idle", "cheer", "think", "sleep"].flatMap((act) => (act === "think" || act === "sleep" ? [2] : [0, 1, 2, 3]).flatMap((view) => Array.from({ length: ACTS[act].frames }, (_, i) => () => dragon(view, size, act, i, false)))), ...party.slice(2)];
    const next = (rest) => { while (this._warming === mine && todo.length && (rest.didTimeout || rest.timeRemaining() > 5)) { todo.shift()(); if (rest.didTimeout) break; } if (this._warming === mine && todo.length) requestIdleCallback(next, { timeout: 120 }); };
    requestIdleCallback(next, { timeout: 120 }); // máy bận mấy cũng vẽ được dần dần
  }

  get arena() { return this.arenas[this.arenaIndex]; }

  // Chọn cỡ ô lớn nhất vừa khung, theo số pixel chẵn.
  layout() {
    const { k, cols, rows } = this, v = this.viewport.getBoundingClientRect(), w = v.width / k, h = v.height / k;
    this.tw = 2 * Math.floor(Math.min(w / (cols + 1.5), h / ((rows + 1.5) * 0.8), 44) / 2);
    this.th = Math.round(this.tw * 0.8);
    const fresh = this.s !== this.tw / 27;
    this.s = this.tw / 27; // cỡ vật đứng trên ô
    this.x0 = Math.round((v.left + v.width / 2) / k - (cols * this.tw) / 2);
    this.y0 = Math.round((v.top + v.height / 2) / k - (rows * this.th) / 2 + this.th * 0.55);
    const rx = Math.round((cols / 2 + 1.35) * this.tw), ry = Math.round((rows / 2 + 0.95) * this.th);
    this.base = { rx, ry, x: Math.round(this.x0 + (cols * this.tw) / 2), y: Math.round(this.y0 + (rows * this.th) / 2) };
    // Đồ trang trí đứng quanh mép, không đứng trên ô nào.
    const deg = Math.PI / 180, { big, small, leaf } = this.theme;
    this.props = [[-152, 0], [-122, 1], [-60, 2], [-29, 3], [172, 4], [8, 5], [140, 4], [42, 5]].map(([a, i], n) => ({ name: i < 4 ? big[i] : small[n - 4], x: this.base.x + Math.cos(a * deg) * rx * 0.86, y: this.base.y + Math.sin(a * deg) * ry * 0.96, s: this.s * (i < 4 ? 0.72 : 0.62), leaf }))
      .filter((p) => !(Math.abs(p.x - this.base.x) < (cols / 2 + 0.3) * this.tw && Math.abs(p.y - this.base.y) < (rows / 2 + 0.2) * this.th));
    if (fresh) this._warm(); // sau khi đã biết cỡ đảo
  }

  // Ô (x, z) của luật chơi sang giữa ô trên tranh. +x nằm bên trái, +z nằm phía xa.
  at(x, z) {
    const b = this.arena.bounds, c = (this.cols - 1 - b.maxX) / 2 + b.maxX - x, r = (this.rows - 1 - b.maxZ) / 2 + b.maxZ - z;
    return { x: this.x0 + (c + 0.5) * this.tw, y: this.y0 + (r + 0.5) * this.th };
  }

  // Ô đang nằm dưới một điểm trên trang, hoặc null.
  cellAt(px, py) {
    const face = Math.max(3, Math.round(this.th * 0.2)), found = [...this.arena.tiles].map(parse).find(([x, z]) => { const p = this.at(x, z); return Math.abs(px / this.k - p.x) <= this.tw / 2 && Math.abs(py / this.k - p.y + face / 2) <= this.th / 2; });
    return found ? { x: found[0], z: found[1] } : null;
  }

  // Ô sân nhún xuống khi rồng đáp, rồi lan ra các ô bên cạnh.
  _dip(x, z) {
    const r = this.ripple;
    if (!r || this.calm) return 0;
    const far = Math.abs(x - r.x) + Math.abs(z - r.z), t = r.t - far * 0.07;
    return t <= 0 || far > 3 ? 0 : this.th * 0.13 * Math.exp(-7 * t) * Math.sin(17 * t) / (1 + far);
  }

  _do(act) { this.act = act; this.actAge = 0; }

  showArena(index) { return index === this.arenaIndex && !this._sinking ? this.reset() : this._swap(() => (this.arenaIndex = index)); }

  // Sang bài khác của cùng màn: sân cũ lặn xuống, sân mới trồi lên.
  load(level) { return this._swap(() => { Object.assign(this, { level, arenas: level.arenas, arenaIndex: 0 }); this._measure(); this.layout(); }); }

  async _swap(change) {
    const token = (this._sinking = {});
    if (!this.calm) await new Promise((r) => setTimeout(r, 380));
    if (this._sinking !== token) return;
    this._sinking = null;
    change();
    this.arenaAge = 0;
    this.reset();
  }

  reset() {
    const s = startState(this.arena);
    this.pos = { x: s.x, z: s.z };
    this.cell = { x: s.x, z: s.z };
    this.dir = s.dir;
    this.effect = this.hop = this.later = this.scan = this.flag = this.ringing = null;
    this._do("idle");
    if (this.party) this.sunk = 1;
    this.party = null;
    this.squash.target = 1;
    this.trail = [];
    this.hue = 0;
    this.size = new Map();
    this.mist = new Map(); // mỗi ô mây: 0 là chưa tới, 1 là đã nằm yên dưới chân
    this.door = 0;
    this.waiting = this.mail = null;
    this.pal = s.pal ? { ...s.pal, cell: s.pal, hop: null, mood: "open", moodLeft: 0 } : null;
    this._sync(s);
  }

  _sync(state, lively = false) {
    const { gems, broken, dust } = state;
    this.state = state; // giờ của mây và cửa tính theo trạng thái này
    for (const [list, taken, colors] of [[this.arena.gems, gems, ["#d9fff6", "#38c4ae"]], [this.arena.crystals, broken, ["#ffc6da", "#f583ab"]], [this.arena.dust, dust, ["#fff0a0", "#a5e67a"]]])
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

  _land() { this.pos = { ...this.cell }; this.hop = null; if (this.pal) Object.assign(this.pal, { x: this.pal.cell.x, z: this.pal.cell.z, hop: null }); }

  // Bíp làm việc của nhịp này, cùng lúc với rồng.
  _palPlay({ x, z, dir }, step) {
    const p = this.pal, far = x !== p.x || z !== p.z, [dx, dz] = DELTA[dir];
    if (far) p.hop = { from: [p.x, p.z], to: [x, z], t: 0 };
    else if (step?.type === "blocked") p.hop = { from: [p.x, p.z], to: [p.x + dx * 0.3, p.z + dz * 0.3], t: 0, bump: true };
    Object.assign(p, { cell: { x, z }, dir });
    if (step) { p.mood = step.type === "blocked" ? "ask" : "open"; p.moodLeft = 0.8; }
  }

  play(step) {
    this._land();
    const [dx, dz] = DELTA[step.dir];
    if (step.type === "blocked") this.hop = { from: { ...this.pos }, to: { x: step.x + dx * 0.3, z: step.z + dz * 0.3 }, t: 0, bump: true };
    else if (step.x !== this.pos.x || step.z !== this.pos.z) this.hop = { from: { ...this.pos }, to: { x: step.x, z: step.z }, t: 0, high: step.cmd === "JUMP" ? 1.9 : 1 };
    if (this.pal && step.pal) this._palPlay(step.pal, step.palStep);
    this.waiting = step.type === "wait" ? { t: 0 } : null;
    this.cell = { x: step.x, z: step.z };
    this._do(step.type === "blocked" ? "bump" : this.hop ? "hop" : step.type === "spell" || step.type === "call" ? "cast" : "idle");
    if (step.dir !== this.dir) this.squash.velocity = -5;
    this.dir = step.dir;
    const p = this.at(step.x, step.z);
    const here = step.cmd === "IF_SNOW"; // nấm hai mùa nhìn ô dưới chân, nấm đỏ nhìn ô phía trước
    if (here) this.scan = { x: step.x, z: step.z, color: step.type === "yes" ? "#3f7ee0" : "#f583ab", t: 0.8 };
    else if (step.type === "ring") { this.ringing = { key: `${step.x},${step.z}`, t: 0.8 }; this.burst(p.x, p.y - this.th * 1.2, { count: 8, colors: ["#fff0a0", "#f8c93c"], speed: 60, up: 40, size: 3 }); }
    else if (step.type === "clear") this.scan = { x: step.x + dx, z: step.z + dz, color: "#4fb34a", t: 0.8 };
    else if (step.type === "send" && this.pal) this.mail = { from: this.at(step.x, step.z), t: 0 };
    else if (step.type === "add") this.burst(p.x, p.y - this.th, { count: 6, star: true, up: 50, life: 0.7 });
    else if (step.type === "yes" || step.type === "no") this.scan = { x: step.x + dx, z: step.z + dz, color: step.type === "yes" ? "#e0403c" : "#4fb34a", t: 0.8 };
    else if (step.type === "call") this.burst(p.x, p.y - this.th, { count: 7, star: true, up: 60, life: 0.8 });
    else if (step.type === "spell") { this.shots.push({ x: step.x, z: step.z, dx, dz, t: -0.16 }); }
    else if (step.cmd === "DANCE") this.effect = { type: "dance", t: 0, duration: 0.9 }, this._do("cheer");
    else if (step.cmd === "COLOR") { this.hue = 50 + Math.random() * 250; this.burst(p.x, p.y - this.th * 0.5, { count: 12, colors: ["#ff8fb8", "#ffd75c", "#8fc0ff"], size: 3 }); }
    this.later = { t: step.type === "spell" ? 0.16 : step.type === "move" ? HOP * 0.8 : 0, step };
  }

  // Xong cả màn: nhảy lên bục ăn mừng. Trả về lời hứa hoàn tất lúc chân chạm bục. Xong một bước thì chỉ reo mừng.
  celebrate() {
    this._land();
    this.effect = null;
    this.dir = 2;
    this._do("cheer");
    this.party = new Party(this, { x: this.at(this.cell.x, this.cell.z).x, y: this._footAt() });
    return this.party.done;
  }
  _footAt() { return this.at(this.pos.x, this.pos.z).y - Math.max(3, Math.round(this.th * 0.2)) * 0.5 + this.th * 0.3; }

  shift(z) { const [x, y] = super.shift(z); return [x, this.party ? this.snap(y + this.party.rise * z) : y]; }

  cheer() {
    this._land();
    this.effect = { type: "celebrate", t: 0, duration: 1.4 };
    this._do("cheer");
    this.dir = 2;
    const p = this.at(this.cell.x, this.cell.z);
    this.burst(p.x, p.y - this.th * 0.6, { count: 12, star: true, speed: 60, up: 90, life: 1.2 });
    this.burst(p.x, p.y - this.th * 0.6, { count: 20, colors: ["#ffffff", "#8ff0dc", "#ffb3cb", "#ffd75c"], speed: 80, up: 80, life: 1.1, size: 3 });
  }

  update(dt) {
    this.arenaAge += dt;
    this.actAge += dt;
    this.quiet = this.getHandState()?.isHandDetected || this.hop || this.effect ? 0 : this.quiet + dt;
    if (this.ripple) this.ripple.t += dt;
    // Xong động tác thì trở về tư thế đứng. Lâu không thấy tay thì ngủ gật.
    const calmAct = this.party ? "cheer" : this.asking ? "think" : this.quiet > 25 ? "sleep" : "idle";
    if (ACTS[this.act].loop ? this.act !== calmAct && !this.effect : this.actAge > ACTS[this.act].seconds) this._do(calmAct);
    this.drop += ((this._sinking ? 1 : 0) - this.drop) * follow(9, dt);
    this.party?.update(dt);
    this.sunk = this.calm ? 0 : Math.max(0, this.sunk - dt / 0.6);
    this.squash.update(dt);
    if (this.later && (this.later.t -= dt) <= 0) { this._sync(this.later.step, true); this.later = null; }
    for (const i of this.size.values()) i.size += ((i.gone ? 0 : 1) - i.size) * follow(14, dt);
    if (this.scan && (this.scan.t -= dt) <= 0) this.scan = null;
    if (this.ringing && (this.ringing.t -= dt) <= 0) this.ringing = null;
    if (this.waiting) this.waiting.t += dt;
    // Mây trôi vào khi tới giờ; đang có bạn đứng lên thì mây nán lại.
    for (const key of this.arena.clouds.keys()) { const on = !cloudIn(this.arena, this.state.tick, key) || key === `${this.cell.x},${this.cell.z}` || key === `${Math.round(this.pos.x)},${Math.round(this.pos.z)}`; this.mist.set(key, this.calm ? Number(on) : clamp01((this.mist.get(key) ?? 0) + (on ? dt : -dt) / 0.34)); }
    this.door = this.calm ? Number(gatesOpen(this.arena, this.state)) : clamp01(this.door + (gatesOpen(this.arena, this.state) ? dt : -dt) / 0.3);
    if (this.pal) this._palMove(dt);
    if (this.mail && (this.mail.t += dt / 0.5) >= 1) { this.mail = null; const p = this.pal && this.at(this.pal.cell.x, this.pal.cell.z); if (p) { Object.assign(this.pal, { mood: "happy", moodLeft: 0.9 }); this.burst(p.x, p.y - this.th, { count: 8, colors: ["#fff0a0", "#8ff0dc"], speed: 36, up: 40, size: 3 }); } }
    if (this.effect && (this.effect.t += dt) >= this.effect.duration) this.effect = null;
    this.lift = 0;
    const h = this.hop;
    if (!h) return;
    const before = h.t / HOP, p = Math.min(1, (h.t += dt) / HOP), q = h.bump ? Math.sin(easeInOut(p) * Math.PI) : easeInOut(p);
    this.pos = { x: h.from.x + (h.to.x - h.from.x) * q, z: h.from.z + (h.to.z - h.from.z) * q };
    this.lift = Math.sin(p * Math.PI) * this.th * (h.bump ? 0.2 : 0.62 * (h.high ?? 1));
    const at = this.at(this.pos.x, this.pos.z);
    if (h.bump && before < 0.5 && p >= 0.5) { this.burst(at.x, at.y - this.th * 0.5, { count: 6, colors: ["#fff0a0", "#ffffff"], speed: 50, size: 3 }); }
    if (p === 1) { this._land(); if (!h.bump) { this.ripple = { x: this.cell.x, z: this.cell.z, t: 0 }; this.burst(at.x, at.y, { count: 6, colors: ["#fff8e2", "#dcc9ff"], speed: 30, up: 14, gravity: 40, life: 0.4 }); } }
  }

  _palMove(dt) {
    const p = this.pal, h = p.hop;
    if ((p.moodLeft -= dt) < 0) p.mood = "open";
    p.lift = 0;
    if (!h) return;
    const k = Math.min(1, (h.t += dt) / HOP), q = h.bump ? Math.sin(easeInOut(k) * Math.PI) : easeInOut(k);
    p.x = h.from[0] + (h.to[0] - h.from[0]) * q; p.z = h.from[1] + (h.to[1] - h.from[1]) * q;
    p.lift = Math.sin(k * Math.PI) * this.th * 0.12; // bạn ấy lăn bánh, chỉ nảy nhẹ
    if (k === 1) Object.assign(p, { ...p.cell, hop: null });
  }

  draw(dt) {
    const { g, H } = this, down = this.party ? this.party.down : (1 - easeOut(1 - this.sunk)) * H;
    this.drawSky();
    if (down < H) {
      g.save();
      g.translate(0, this.snap(down));
      this._field(dt);
      g.restore();
    }
    this.party?.draw();
    this._drawBits(dt);
  }

  // Hòn đảo, sân gạch và mọi thứ đứng trên đó.
  _field(dt) {
    const { g, tw, th, s, time: t, base } = this, hero = this.at(this.pos.x, this.pos.z);
    const deep = Math.round(base.ry * 0.5);
    g.drawImage(isle(base.rx, base.ry, deep, this.theme.grass, this.theme.soil, 3), base.x - base.rx - 3, base.y - base.ry - 3);
    const [tiles, wait] = [[...this.arena.tiles], this.calm ? 0 : 0.035], face = Math.max(3, Math.round(th * 0.2)), things = [];
    const rise = (x, zz) => { const p = this.calm ? 1 : clamp01((this.arenaAge - 0.1 - wait * (Math.abs(x - this.arena.start.x) + Math.abs(zz - this.arena.start.z)) * 1.6) / 0.3); return { show: p > 0 && this.drop < 0.6, dy: this.snap((1 - easeOut(p)) * th * 0.7 + this.drop * th * 0.8 + this._dip(x, zz)) }; };
    // Gạch vẽ từ hàng xa tới gần để vách trước che đúng.
    for (const [x, zz] of tiles.map(parse).sort((a, b) => b[1] - a[1])) {
      const r = rise(x, zz), p = this.at(x, zz), key = `${x},${zz}`;
      if (!r.show) continue;
      if (this.arena.clouds.has(key)) { this._cloud(key, p, r.dy, face, x, zz, things); if (this.asking || (this.flag?.x === x && this.flag?.z === zz)) this._mark(Math.round(p.x - tw / 2), Math.round(p.y - th / 2) - face + r.dy, x, zz); if (this.flag?.x === x && this.flag?.z === zz) things.push({ y: p.y, go: () => this.stand(this.live("flag", s * 0.95), p.x + tw * 0.24, p.y, { shade: 0.2 }) }); continue; }
      const left = Math.round(p.x - tw / 2), top = Math.round(p.y - th / 2) - face + r.dy, start = x === this.arena.start.x && zz === this.arena.start.z, snow = this.arena.snow.has(key), rings = this.arena.bells.has(key);
      g.drawImage(slab(tw, th, face, start ? C.blue : snow ? SNOW : rings ? PLATE : (x + zz) & 1 ? ["#fffdf2", "#fff1cd", "#ecd29a"] : ["#fff3d0", "#f6dda6", "#dcb979"], start ? C.ink : snow ? SNOW_SIDE : C.wood), left, top);
      if (snow) { const m = flake(), n = Math.max(1, Math.round(tw / 26)); g.drawImage(m, Math.round(p.x - (m.width * n) / 2), Math.round(p.y - face - (m.height * n) / 2) + r.dy, m.width * n, m.height * n); }
      if (this.arena.plates.has(key)) { const on = [this.cell, this.pal?.cell].some((c) => c && c.x === x && c.z === zz), b = button(s * 1.05, on); g.drawImage(b, Math.round(p.x - b.width / 2), Math.round(p.y - face * 0.5 + th * 0.26 - b.height + r.dy)); }
      if (this.arena.gates.has(key)) things.push({ y: p.y - th * 0.12, go: () => this.stand(gate(s * 1.02, Math.round(this.door * 4)), p.x, p.y + th * 0.1 + r.dy, { shade: 0.3 }) });
      if (start) this._arrow(p.x, p.y - face + r.dy, this.arena.start.dir);
      if (this.asking || (this.flag?.x === x && this.flag?.z === zz)) this._mark(left, top, x, zz);
      const y = p.y - face * 0.5 + th * 0.26 + r.dy, add = (go) => things.push({ y, go });
      if (this.flag?.x === x && this.flag?.z === zz) add(() => this.stand(this.live("flag", s * 0.95), p.x + tw * 0.24, y - th * 0.18, { shade: 0.2 }));
      if (this.arena.rocks.has(key)) add(() => this.stand(decor("rock", s * 0.95, (x + zz) & 1), p.x, y));
      if (rings) things.push({ y: y - th * 0.3, go: () => this.stand(bell(s * 1.05, this.ringing?.key === key && !this.calm ? Math.round(Math.sin(t * 24) * 2) / 2 : 0), p.x, y - th * 0.12) });
      const item = this.size.get(key);
      if (item && item.size > 0.06) add(() => this.arena.dust.has(key)
        ? this.stand(seed(s * 1.05), p.x, y - 2 - this.bob(1.3, x * 0.5) * 1.4, { sx: item.size, sy: item.size, shade: 0.3 })
        : this.arena.gems.has(key)
        ? this.stand(decor("gem", s * 0.9, [1, 0.72, 0.3, 0.72][this.calm ? 0 : Math.floor(t * 5 + x) % 4]), p.x, y - 3 - this.bob(1.4, x * 0.5) * 1.6, { sx: item.size, sy: item.size, shade: 0 })
        : this.stand(decor("crystal", s * 0.92), p.x, y + 1, { sx: item.size, sy: item.size }));
      if (this.arena.goal === key) add(() => {
        g.drawImage(slab(Math.round(tw * 0.62), Math.round(th * 0.46), 4, this.awake ? C.coral : C.stone, this.awake ? C.red : C.violet), Math.round(p.x - tw * 0.31), Math.round(y - th * 0.36));
        if (this.party) return; // rồng đang ôm sao
        const up = 4 + this.bob(1.6) * 1.6, pulse = this.calm ? 0 : Math.floor(t * 4) % 2;
        if (this.awake) { g.fillStyle = "rgba(255, 240, 160, .4)"; const c = Math.round(y - th * 0.5 - up), R = Math.round(tw * 0.5) + pulse; for (let j = -R; j <= R; j += 2) { const w = Math.round(Math.sqrt(R * R - j * j) / 2) * 2; g.fillRect(Math.round(p.x) - w, c + j, w * 2, 2); } }
        g.globalAlpha = this.awake ? 1 : 0.55;
        this.stand(decor("star", s * 0.92, [1, 0.8, 1, 0.8][Math.floor(t * 2.4) % 4]), p.x, y - up, { shade: 0 });
        g.globalAlpha = 1;
      });
    }
    for (const o of this.props) things.push({ y: o.y, go: () => this.stand(this.live(o.name, o.s, ...(o.leaf && ["tree", "pine", "bush"].includes(o.name) ? [o.leaf] : [])), o.x, o.y) });
    if (this.scan) { const p = this.at(this.scan.x, this.scan.z); g.fillStyle = this.scan.color; const a = Math.round(p.x - tw / 2) + 1, b = Math.round(p.y - th / 2 - face) + 1; if (Math.floor(this.scan.t * 10) % 3) for (const r of [[a, b, tw - 2, 2], [a, b + th - 4, tw - 2, 2], [a, b, 2, th - 2], [a + tw - 4, b, 2, th - 2]]) g.fillRect(...r); }
    for (const [i, d] of this.trail.entries()) { const p = this.at(d.x, d.z), on = (i - Math.floor(t * 8)) % 6 === 0; g.fillStyle = INK; g.fillRect(Math.round(p.x) - 3, Math.round(p.y - face) - 3, 6, 6); g.fillStyle = on ? "#ffffff" : C.yellow[1]; g.fillRect(Math.round(p.x) - 2, Math.round(p.y - face) - 2, 4, 4); }

    const foot = this._footAt() + (this.hop ? 0 : this._dip(this.pos.x, this.pos.z));
    if (!this.party) things.push({ y: foot + 0.5, go: () => this._hero(hero.x, foot) });
    if (this.pal) { const p = this.at(this.pal.x, this.pal.z), y = p.y - face * 0.5 + th * 0.3; things.push({ y, go: () => this._beep(p.x, y) }); }
    things.sort((a, b) => a.y - b.y).forEach((o) => o.go());
    if (this.mail && this.pal) { const a = this.mail.from, b = this.at(this.pal.cell.x, this.pal.cell.z), q = easeInOut(this.mail.t), img = letter(1); g.drawImage(img, this.snap(a.x + (b.x - a.x) * q - img.width / 2), this.snap(a.y + (b.y - a.y) * q - th * 0.9 - Math.sin(q * Math.PI) * th * 1.1)); this.burst(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - th * 0.8 - Math.sin(q * Math.PI) * th, { count: 1, colors: ["#ffffff"], speed: 6, up: 2, gravity: 8, life: 0.4 }); }

    this.shots = this.shots.filter((o) => {
      const q = Math.max(0, (o.t += dt) / 0.24), p = this.at(o.x + o.dx * q * 1.1, o.z + o.dz * q * 1.1);
      this.stand(decor("star", s * 0.5), p.x, p.y - th * 0.2, { shade: 0 });
      this.burst(p.x, p.y - th * 0.4, { count: 1, colors: ["#fff0a0"], speed: 8, up: 4, gravity: 10, life: 0.4 });
      return q < 1;
    });
  }

  // Ô mây: tới giờ thì mây trôi vào, chưa tới thì là viền chấm với số nhịp còn lại.
  _cloud(key, p, dy, face, x, z, things) {
    const { g, tw, th } = this, a = this.mist.get(key) ?? 0, left = cloudIn(this.arena, this.state.tick, key), img = pad(tw, th, (x + z) & 1), y = p.y - th / 2 - 2 - face * 0.4 + dy;
    if (a < 1) {
      const w = tw - 6, h = th - 6, run = this.calm ? 0 : Math.floor(this.time * 5), l = Math.round(p.x - w / 2), t = Math.round(p.y - face - h / 2 + dy);
      g.fillStyle = `rgba(255, 255, 255, ${0.28 * (1 - a)})`; g.fillRect(l + 2, t + 2, w - 4, h - 4);
      g.fillStyle = `rgba(74, 80, 170, ${0.9 * (1 - a)})`;
      for (let i = 0; i < w; i++) { if ((i + run) % 5 < 3) g.fillRect(l + i, t, 1, 1); if ((i - run + 500) % 5 < 3) g.fillRect(l + i, t + h, 1, 1); }
      for (let i = 0; i < h; i++) { if ((i - run + 500) % 5 < 3) g.fillRect(l, t + i, 1, 1); if ((i + run) % 5 < 3) g.fillRect(l + w, t + i, 1, 1); }
    }
    if (a > 0) { const q = easeOut(a), side = x > this.arena.bounds.maxX / 2 ? -1 : 1; g.globalAlpha = Math.min(1, a * 1.6); g.drawImage(img, this.snap(p.x - img.width / 2 + side * (1 - q) * tw * 1.1), this.snap(y + (this.calm ? 0 : Math.sin(this.time * 1.6 + x + z) * 0.6))); g.globalAlpha = 1; }
    if (left && a < 0.5) things.push({ y: p.y + th * 0.4, go: () => { const n = beats(left, tw > 34 ? 2 : 1); g.drawImage(n, Math.round(p.x - n.width / 2), Math.round(p.y - face - n.height / 2 + dy)); } });
  }

  _beep(x, y) {
    if (!this.calm && this.arenaAge < 0.35) return;
    const p = this.pal, blink = !this.calm && (this.time + 1.3) % 3.1 > 2.96, sway = this.calm || p.hop ? 0 : this.bob(1.1, 0.4) * 0.8;
    this.shadow(x, y, this.tw * 0.3);
    this.stand(beep(Math.round(this.s * 0.94 * 20) / 20, p.dir, p.mood === "open" && blink ? "blink" : p.mood, !!this.mail || p.mood === "happy"), x, y - (p.lift ?? 0) - sway, { shade: 0 });
  }

  // Chỗ treo chiếc túi có con số: cạnh đầu rồng, theo px của trang.
  headAt() {
    const p = this.at(this.pos.x, this.pos.z);
    return { x: (p.x + this.tw * 0.62) * this.k, y: (p.y - this.s * 25 - (this.lift ?? 0)) * this.k };
  }

  _hero(x, y) {
    if (!this.calm && this.arenaAge < 0.25) return;
    const { g, s, th } = this, { frames, seconds, loop } = ACTS[this.act], turn = Math.floor((this.actAge / seconds) * frames), e = this.effect, p = e ? e.t / e.duration : 0, leap = e ? Math.abs(Math.sin(p * Math.PI * 2)) * th * 0.5 : 0;
    const view = e?.type === "dance" ? [0, 1, 2, 3][(this.dir + Math.floor(p * 8)) % 4] : this.dir, k = Math.min(1.25, Math.max(0.78, this.squash.value)), lift = this.lift + leap;
    this.shadow(x, y, this.tw * (0.36 - 0.1 * clamp01(lift / th)));
    if (this.hue) g.filter = `hue-rotate(${this.hue}deg)`;
    // Nghĩ, ngủ và reo mừng thì quay mặt về phía người chơi.
    const facing = this.act === "think" || this.act === "sleep" ? 2 : view;
    this.stand(dragon(facing, s * 0.98, this.act, this.calm ? 0 : loop ? turn % frames : Math.min(turn, frames - 1), this.blinking), x, y - lift, { shade: 0, sx: 2 - k > 1.2 ? 1.2 : 2 - k, sy: k });
    g.filter = "none";
    // Đang chờ: ba chấm nhấp nháy trên đầu.
    if (this.waiting) for (let i = 0; i < 3; i++) { const on = this.calm || Math.floor(this.waiting.t * 6) % 4 > i, r = Math.max(2, Math.round(s * 2)); g.fillStyle = "#3a2f86"; g.fillRect(Math.round(x + (i - 1) * r * 2.4 - r / 2) - 1, Math.round(y - s * 34) - 1, r + 2, r + 2); g.fillStyle = on ? "#ffd75c" : "#ffffff"; g.fillRect(Math.round(x + (i - 1) * r * 2.4 - r / 2), Math.round(y - s * 34), r, r); }
  }

  // Lúc hỏi "mình sẽ dừng ở đâu?": mọi ô viền chấm chạy, ô đang chỉ và ô đã chọn sáng hẳn.
  _mark(left, top, x, z) {
    const { g, tw, th } = this, hand = this.getHandState(), over = this.asking && hand?.isHandDetected ? this.cellAt(hand.cursorX, hand.cursorY) : null;
    const chosen = this.flag?.x === x && this.flag?.z === z, hot = chosen || (over?.x === x && over?.z === z), run = this.calm ? 0 : Math.floor(this.time * 9);
    if (hot) { g.fillStyle = chosen ? "rgba(255, 215, 92, .75)" : "rgba(143, 240, 220, .7)"; g.fillRect(left + 2, top + 2, tw - 4, th - 4); }
    g.fillStyle = hot ? "#ffffff" : "#e0703c";
    const w = tw - 5, h = th - 5, dot = (i, px, py) => (hot || (i + run) % 6 < 3) && g.fillRect(left + 2 + px, top + 2 + py, 1, 1);
    for (let i = 0; i < w; i++) { dot(i, i, 0); dot(w + h + i, w - i, h); }
    for (let i = 0; i < h; i++) { dot(w + i, w, i); dot(2 * w + h + i, 0, h - i); }
  }

  // Mũi tên chỉ hướng xuất phát vẽ trên ô xanh.
  _arrow(x, y, dir) {
    const { g } = this, n = Math.round(this.tw * 0.2), [dx, dy] = [[0, -1], [-1, 0], [0, 1], [1, 0]][dir];
    g.fillStyle = "#ffffff";
    for (let i = 0; i <= n; i++) { const px = Math.round(x + dx * (n - i) * 0.9), py = Math.round(y + dy * (n - i) * 0.8); if (dx) g.fillRect(px, py - i, 1, 2 * i + 1); else g.fillRect(px - i, py, 2 * i + 1, 1); }
  }
}
