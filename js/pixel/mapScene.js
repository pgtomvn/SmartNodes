// js/pixel/mapScene.js
// Bản đồ pixel có hai lớp. Nhìn xa: các hành tinh tự quay, to nhỏ và gần xa khác nhau. Bấm vào một hành tinh thì bay tới,
// cả màn hình là phong cảnh của nó (assets/pixel/land) với các màn chơi nằm dọc con đường.
// Các hành tinh chia làm ba trang trời để mỗi lúc chỉ thấy vài hành tinh. Sang trang thì hành tinh gần trôi nhanh hơn hành tinh xa.
import { PixelScene, THEMES } from "./scene.js";
import { ACTS, decor, dragon } from "./sprites.js";
import { Globe, SURFACES } from "./globe.js";
import { LANDS } from "./lands.js";
import { STOPS } from "./stopArt.js";
import { cached, hash } from "./px.js";
import { clamp01, easeInOut } from "../motion.js";
import { Slide } from "../slide.js";
import { Voyage } from "./voyage.js";

const SPACE = { sky: ["#0f0f3d", "#221f73", "#4a3bab", "#8052bf", "#c777c4", "#f2a9bf"] }, DEG = Math.PI / 180;
// page: trang trời. at: vị trí theo màn hình. r: bán kính theo chiều cao, hành tinh càng xa càng nhỏ và ngả màu trời. top: đồ đứng ở cực bắc.
// moon: [tên, cỡ, cách xa mấy lần bán kính, tốc độ].
const GLOBES = [
  { id: "meadow", page: 0, at: [0.171, 0.606], r: 0.235, tilt: -8, spin: 0.028, haze: 0, top: ["launchpad", 1.05], moon: ["satellite", 0.55, 1.42, 0.5] },
  { id: "hill", page: 0, at: [0.381, 0.405], r: 0.128, tilt: 10, spin: 0.036, haze: 0.14, top: ["snailstation", 0.62], moon: ["star", 0.4, 1.5, -0.7] },
  { id: "forest", page: 0, at: [0.6, 0.635], r: 0.19, tilt: 7, spin: 0.03, haze: 0.05, top: ["mushhouse", 0.85] },
  { id: "season", page: 0, at: [0.79, 0.4], r: 0.118, tilt: -9, spin: 0.034, haze: 0.16, top: ["twotree", 0.66], moon: ["star", 0.34, 1.5, 0.6] },
  { id: "bell", page: 1, at: [0.2, 0.625], r: 0.2, tilt: 6, spin: 0.028, haze: 0.03, top: ["belltower", 0.8] },
  { id: "ring", page: 1, at: [0.4, 0.4], r: 0.108, tilt: -12, spin: 0.04, haze: 0.18, top: ["orrery", 0.6], ring: ["#ffe2b8", "#e8a15a"] },
  { id: "night", page: 1, at: [0.605, 0.645], r: 0.175, tilt: -10, spin: 0.036, haze: 0.06, top: ["observatory", 0.75], moon: ["meteor", 0.4, 1.7, -0.5] },
  { id: "garden", page: 1, at: [0.835, 0.42], r: 0.13, tilt: 9, spin: 0.032, haze: 0.12, top: ["greenhouse", 0.68], moon: ["star", 0.4, 1.45, 0.5] },
  { id: "cloud", page: 2, at: [0.225, 0.615], r: 0.205, tilt: -7, spin: 0.03, haze: 0.02, top: ["skydock", 0.8], moon: ["star", 0.4, 1.42, 0.5] },
  { id: "beacon", page: 2, at: [0.765, 0.505], r: 0.168, tilt: 8, spin: 0.03, haze: 0.04, top: ["lighthouse", 0.8] },
  { id: "mystery", page: 2, at: [0.505, 0.36], r: 0.112, tilt: 12, spin: 0.05, haze: 0.14, top: ["star", 0.6] },
];
export const PAGES = GLOBES.map((d) => d.page);
const FULL = (i) => GLOBES[i].id !== "mystery"; // hành tinh có bốn màn
// Chỗ đặt các màn trên phong cảnh: ngang tính từ giữa màn hình, dọc tính từ đáy lên. Khớp với con đường trong tranh.
export const STONES = [[-118, 66], [-42, 104], [44, 70], [112, 112]], TRIO = [[-84, 74], [0, 104], [84, 74]]; // TRIO: ba mức của Hành tinh Bí Ẩn
const LOW = 9; // chân của vật thể thấp hơn điểm ấy, để nằm giữa khoảng đất trống
const stop = cached((id, state) => STOPS[id](state)); // vật thể của một màn: 0 khoá, 1 mở, 2 đã qua
const MOTES = { season: ["#ffffff", "#ffc6da"], bell: ["#fff0a0", "#ffc9a8"], ring: ["#d8f6ff", "#ffe2b8"], garden: ["#fff0a0", "#c9f29a"], meadow: ["#ffffff", "#fff0a0"], hill: ["#ffe08a", "#ff9a6e"], forest: ["#d8ffb0", "#8ff0dc"], night: ["#d8f6ff", "#ffffff"], cloud: ["#ffffff", "#d8e6ff"], beacon: ["#fff0a0", "#c9fbf0"], mystery: ["#fff0a0", "#ffc9dd"] };

export class MapScene extends PixelScene {
  // states: mỗi hành tinh một mảng, mỗi màn một số 0, 1 hoặc 2.
  // onSlide: mỗi khung hình lúc đang trượt, nhận độ lệch ngang của từng hành tinh.
  constructor({ here, states, onPlace, onSlide, page, ...opts }) {
    super({ theme: SPACE, planets: [["sea", 0.4, 0.86, 0.03, 0.12], ["moon", 0.27, 0.2, 0.02, 0.1], ["ringed", 0.955, 0.62, 0.022, 0.1], ["moon", 1.2, 0.17, 0.02, 0.1], ["sea", 1.24, 0.8, 0.024, 0.12]], clouds: 0, ...opts });
    Object.assign(this, { onPlace, onSlide, states, slide: new Slide(page, Math.max(...PAGES)), land: null, art: {}, pointed: { globe: -1, stone: -1 }, hero: null });
    const [chapter, level] = here.split("-").map(Number);
    this.here = { globe: chapter - 1, stone: level - 1 };
  }

  layout() {
    const { W, H, k } = this;
    this.globes ??= GLOBES.map((d) => ({ ...d }));
    for (const [i, a] of this.globes.entries()) {
      a.shut = this.states[i].every((s) => !s); // còn khoá: chỉ là một khối tối giữa trời
      const r = Math.round(Math.min(a.r * H, a.r * 0.62 * W));
      if (a.R !== r) { a.R = r; a.ball = new Globe(r, SURFACES[a.id], { tilt: a.tilt * DEG, haze: a.shut ? ["#2c2570", 0.72] : a.haze ? ["#6a4cb8", a.haze] : null }); }
      a.x = Math.round(a.at[0] * W); a.y = Math.round(a.at[1] * H);
      a.near = 1 + (r / H) * 1.3; // sang trang thì đi quãng dài gấp mấy lần màn hình
    }
    this.route = this._route();
    this.slid = null;
    const css = (x, y) => ({ x: x * k, y: y * k });
    this.onPlace(this.globes.map((a, i) => ({ planet: { ...css(a.x, a.y), r: a.R * k }, name: css(a.x, a.y + a.R + 5), stones: (FULL(i) ? STONES : TRIO).map(([x, y]) => css(W / 2 + x, H - y)) })), k);
    this._slip(0);
  }

  settle() { this._slip(0); }
  // Dời các hành tinh theo trang đang xem, và báo cho nhãn tên đi theo.
  _slip(dt) {
    const at = this.slide.update(this.calm ? 9 : dt);
    this.pan = at;
    if (at === this.slid) return;
    this.slid = at;
    for (const a of this.globes) a.off = this.snap((a.page - at) * this.W * a.near);
    this.onSlide(this.globes.map((a) => a.off * this.k), !this.slide.moving);
  }

  // Đường sao nối các hành tinh theo thứ tự chương, cong nhẹ, không chạy qua mặt hành tinh.
  _route() {
    const dots = [], { W } = this;
    for (let i = 0; i < this.globes.length - 1; i++) {
      const spot = ({ x, y, R, page, shut }) => ({ x: x + page * W, y, R, shut }), a = spot(this.globes[i]), b = spot(this.globes[i + 1]), far = Math.hypot(b.x - a.x, b.y - a.y), bend = (i % 2 ? 1 : -1) * far * 0.2, cx = (a.x + b.x) / 2 - ((b.y - a.y) / far) * bend, cy = (a.y + b.y) / 2 + ((b.x - a.x) / far) * bend, n = Math.round(far / 5);
      for (let k = 0; k <= n; k++) { const q = k / n, x = (1 - q) ** 2 * a.x + 2 * q * (1 - q) * cx + q * q * b.x, y = (1 - q) ** 2 * a.y + 2 * q * (1 - q) * cy + q * q * b.y; if ([a, b].every((p) => Math.hypot(x - p.x, y - p.y) > p.R + 5)) dots.push([Math.round(x), Math.round(y), b.shut]); }
    }
    return dots;
  }

  /* ---------- đi tới và rời một hành tinh ---------- */
  load(i) {
    const { id } = GLOBES[i];
    return (this.art[id] ??= Promise.all(["far", "mid", "near", "left", "right"].map(async (part) => { const img = new Image(); img.src = `assets/pixel/land/${id}-${part}.png`; await img.decode().catch(() => {}); return img; })).then((list) => (this.art[id].list = list)));
  }
  zoomTo(i) { this.zoom = { a: this.globes[i], t: 0 }; }
  // at: rồng đứng ở màn nào. drop: rồng từ trên trời rơi xuống, vì vừa bay tới.
  async open(i, { at = this.here.globe === i ? this.here.stone : 0, drop = false } = {}) {
    await this.load(i);
    this.zoom = null;
    this.land = i;
    this.theme = THEMES[GLOBES[i].id];
    this.landAge = 0;
    this.fall = drop && !this.calm ? 0 : null;
    this.hero = { at, home: at, x: this._spot(at)[0], y: this._spot(at)[1], hop: null, dir: 2 };
    this._paintSky();
  }
  // Chuyến bay từ hành tinh này sang hành tinh kia, xem js/pixel/voyage.js.
  depart(from, to, opts) { return (this.trip = new Voyage(this, from, to, opts)); }
  close() { this.zoom = null; this.land = null; this.theme = SPACE; this._paintSky(); }

  // Rồng đứng bên trái biển số của một màn.
  _spot(i) { const [x, y] = (FULL(this.land) ? STONES : TRIO)[i]; return [x - 37, y - LOW + 1]; }

  update(dt) {
    if (this.zoom) this.zoom.t += dt;
    if (this.land === null) this._slip(dt);
    this.trip?.update(dt);
    const h = this.hero;
    if (this.land === null || !h) return;
    this.landAge += dt;
    if (this.trip) return;
    if (this.fall !== null) { const was = this.fall; this.fall += this.landAge > 0.45 ? dt / 0.75 : 0; if (!was && this.fall) this.onFall?.(); if (this.fall >= 1 && was < 1) { this.burst(this.W / 2 + h.x, this.H - h.y, { count: 16, colors: ["#fff8e2", "#fff0a0"], speed: 44, up: 16, gravity: 40, life: 0.6, size: 3 }); this.onLand?.(); } if (this.fall < 1.4) return; this.fall = null; }
    // Tay chỉ vào màn nào thì rồng nhảy tới màn đó, không chỉ vào đâu thì về màn đang chơi.
    const want = this.pointed.stone >= 0 ? this.pointed.stone : h.home;
    if (!h.hop && want !== h.at) { const next = h.at + Math.sign(want - h.at), [x, y] = this._spot(next), n = this.calm ? 0 : Math.max(2, Math.round(Math.hypot(x - h.x, y - h.y) / 34)); h.hop = { from: [h.x, h.y], to: [x, y], t: 0, n, next }; h.dir = x > h.x ? 3 : 1; }
    if (!h.hop) return;
    const p = h.hop.n ? Math.min(1, (h.hop.t += dt) / (h.hop.n * 0.17)) : 1, [a, b] = [h.hop.from, h.hop.to];
    h.x = a[0] + (b[0] - a[0]) * p; h.y = a[1] + (b[1] - a[1]) * p; h.beat = p * h.hop.n;
    if (p === 1) { h.at = h.hop.next; h.hop = null; h.dir = 2; }
  }

  draw(dt) { if (this.land === null) this._space(dt); else this._land(dt); }

  /* ---------- nhìn từ xa ---------- */
  _space(dt) {
    const { g, W, H, zoom, time: t } = this;
    this.drawSky(() => this._river());
    g.save();
    if (zoom) { const q = easeInOut(clamp01(zoom.t / 0.75)), f = 1 + 5 * q * q, { x, y } = zoom.a; g.translate(x + (W / 2 - x) * q, y + (H / 2 - y) * q); g.scale(f, f); g.translate(-x, -y); }
    const [drift, ry] = this.shift(0.35), rx = drift - this.snap(this.pan * W);
    for (const [i, [x, y, shut]] of this.route.entries()) { if (x + rx < -3 || x + rx > W + 3) continue; const hot = !shut && !this.calm && (i - Math.floor(t * 9)) % 24 === 0; g.fillStyle = hot ? "#ffd75c" : `rgba(255, 255, 255, ${shut ? 0.28 : 0.75})`; const n = hot ? 3 : i % 3 ? 1 : 2; g.fillRect(x + rx - (n >> 1), y + ry - (n >> 1), n, n); }
    // Hành tinh nhỏ ở xa vẽ trước, hành tinh to ở gần vẽ sau và trôi nhiều hơn.
    for (const [i, a] of [...this.globes.entries()].sort((m, n) => m[1].R - n[1].R)) if (Math.abs(a.off) < W) this._globe(a, i);
    this.trip?.draw(...this.shift(0.35));
    this._drawBits(dt);
    g.restore();
  }

  // Dải ngân hà vắt chéo trời: bụi sao dày ở giữa, thưa dần ra hai mép.
  _river() {
    const { g, W, H, time: t } = this, [drift, sy] = this.shift(0.1), sx = drift - this.snap(this.pan * W * 0.14);
    this.dust ??= Array.from({ length: 1040 }, (_, i) => { const q = hash(i, 21) * 1.16, off = (hash(i, 22) + hash(i, 23) + hash(i, 24) - 1.5) * 0.34; return { x: q, y: 0.98 - q * 0.86 + off + 0.05 * Math.sin(q * 9), c: Math.abs(off) < 0.1 ? ["#8f78e0", "#c79be8", "#f0c0e4"][i % 3] : ["#5b4bc0", "#7a5fd0"][i % 2], n: hash(i, 25) > 0.9 ? 2 : 1, t: hash(i, 26) * 9 }; });
    for (const d of this.dust) { if (d.n === 2 && !this.calm && Math.sin(t * 1.4 + d.t) < -0.5) continue; g.fillStyle = d.c; g.fillRect(Math.round(d.x * W) + sx, Math.round(d.y * H) + sy, d.n, d.n); }
  }

  _globe(a, i) {
    const { g, time: t, H } = this, R = a.R, hot = this.pointed.globe === i, here = !this.trip && this.here.globe === i, [sx, sy] = this.shift(0.25 + (R / H) * 4);
    a.lift = (a.lift ?? 0) + ((hot && !this.calm ? 1 : 0) - (a.lift ?? 0)) * 0.18;
    a.turn = (a.turn ?? hash(i, 8)) + (this.calm ? 0 : a.spin * (1 + 3 * a.lift) / 72);
    const x = a.x + a.off + sx, y = this.snap(a.y + sy + (this.calm ? 0 : Math.sin(t * 0.7 + i * 1.9) * 1.6) - a.lift * 4), left = x - R - 1, top = y - R - 1;
    // Quầng sáng: hành tinh đang chơi luôn có, hành tinh đang được chỉ thì sáng hơn.
    if (a.wake) a.wake = Math.max(0, a.wake - 1 / 90);
    const glow = Math.max(a.lift, (a.wake ?? 0) * 3, here ? 0.62 + (this.calm ? 0 : 0.18 * Math.sin(t * 2.6)) : 0.18);
    for (const [k, alpha] of [[1.3, 0.12], [1.15, 0.2]]) { const r = Math.round(R * k + 2); g.fillStyle = `rgba(255, 236, 190, ${(alpha * glow).toFixed(3)})`; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - w, y + j, 2 * w, 1); } }
    this._moon(a, x, y, false);
    if (a.ring) this._ring(a.shut ? { R, ring: ["#54499f", "#413789"] } : a, x, y, false);
    const [name, s] = a.top, px = x + Math.sin(a.tilt * DEG) * R, py = y - Math.cos(a.tilt * DEG) * R + 3;
    if (a.shut) { /* chưa tới nên chưa biết trên đó có gì */ } else if (name === "star") this.stand(this.live(name, s), px, py - 5 - this.bob(1.2), { shade: 0 }); else this.stand(this.live(name, s), px, py, { shade: 0 });
    g.drawImage(a.ball.draw(a.turn), left, top);
    if (here) { const act = this.seen ? "wave" : "idle", { frames, seconds } = ACTS[act], q = 34 * DEG; this.stand(dragon(2, 0.88, act, this.calm ? 0 : Math.floor((t / seconds) * frames) % frames, this.blinking), x + Math.sin(q) * R * 1.0, y - Math.cos(q) * R + 5, { shade: 0 }); }
    if (a.ring) this._ring(a.shut ? { R, ring: ["#54499f", "#413789"] } : a, x, y, true);
    this._moon(a, x, y, true);
  }

  // Vành đai nghiêng quanh hành tinh, nửa sau vẽ trước, nửa trước vẽ sau.
  _ring({ R, ring }, x, y, front) {
    const { g } = this, n = Math.round(R * 14);
    for (const [k, c] of [[1.78, "#3a2f86"], [1.7, ring[0]], [1.58, ring[1]], [1.46, ring[0]], [1.38, "#3a2f86"]]) {
      g.fillStyle = c;
      for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI, w = Math.cos(q) * R * k, h = (front ? 1 : -1) * Math.sin(q) * R * k * 0.3; g.fillRect(Math.round(x + w), Math.round(y + h - w * 0.24), 2, 2); }
    }
  }

  _moon(a, x, y, front) {
    if (!a.moon || a.shut) return;
    const [name, s, far, speed] = a.moon, q = (this.calm ? 0.8 : this.time * speed) + a.R, z = Math.sin(q);
    if (z > 0 !== front) return;
    const img = this.live(name, s), px = x + Math.cos(q) * a.R * far, py = y + z * a.R * 0.34 - Math.cos(q) * a.R * 0.22;
    this.g.drawImage(img, this.snap(px - img.width / 2), this.snap(py - img.height / 2));
  }

  /* ---------- trên mặt một hành tinh ---------- */
  _land(dt) {
    const { g, W, H, time: t, hero: h } = this, { id } = GLOBES[this.land], list = this.art[id]?.list ?? [], cx = W / 2, grow = this.calm ? 1 : easeInOut(clamp01(this.landAge / 0.9));
    this.drawSky();
    // Lớp xa trôi ít, lớp gần trôi nhiều. Lúc mới tới, các lớp trồi lên từ dưới.
    const layer = (img, z) => { const [x, y] = this.shift(z); if (img?.width) g.drawImage(img, Math.round(cx) - 340 + x, H - 320 + y + this.snap((1 - grow) * 60 * z)); };
    layer(list[0], 0.3);
    layer(list[1], 0.6);
    layer(list[2], 1);
    const [sx, sy0] = this.shift(1), sy = sy0 + this.snap((1 - grow) * 60), things = [];
    for (const [name, x, y, s] of LANDS[id].props) things.push({ y: H - y, go: () => this.stand(this.live(name, s, ...(THEMES[id].leaf && ["tree", "pine", "bush"].includes(name) ? [THEMES[id].leaf] : [])), cx + x + sx, H - y + sy) });
    for (const [i, [x, y]] of (FULL(this.land) ? STONES : TRIO).entries()) things.push({ y: H - y + LOW, go: () => this._stop(id, i, cx + x + sx, H - y + LOW + sy) });
    if (this.trip) things.push(...this.trip.props(sx, sy));
    else if (h) things.push({ y: H - h.y, go: () => this._walker(cx + h.x + sx, H - h.y + sy) });
    things.sort((a, b) => a.y - b.y).forEach((o) => o.go());
    // Hạt bụi sáng bay lơ lửng, mỗi hành tinh một màu.
    if (!this.calm) for (let i = 0; i < 26; i++) { const x = (hash(i, 1) * W + Math.sin(t * 0.5 + i) * 12 + t * (2 + 3 * hash(i, 2))) % W, y = H - ((hash(i, 3) * H + t * (3 + 5 * hash(i, 4))) % (H * 0.8)), on = Math.sin(t * 2 + i * 2.4); if (on < -0.4) continue; g.fillStyle = MOTES[id][i % 2]; const n = on > 0.5 && i % 3 === 0 ? 2 : 1; g.fillRect(this.snap(x), this.snap(y), n, n); }
    this._drawBits(dt);
    const [fx, fy] = this.shift(1.6), drop = this.snap((1 - grow) * 90), out = 10 + Math.round(Math.max(0, 456 - W) * 0.35); // màn hẹp thì khung lá lùi ra ngoài, khỏi che màn 1
    if (list[3]?.width) g.drawImage(list[3], fx - out, H - list[3].height + 8 + fy + drop);
    if (list[4]?.width) g.drawImage(list[4], W - list[4].width + out + fx, H - list[4].height + 8 + fy + drop);
  }

  // Vật thể của một màn. Đang chỉ vào thì nảy lên như lò xo, màn đang chơi thì có vòng sáng dưới chân.
  _stop(id, i, x, y) {
    const { g, time: t } = this, img = stop(id, this.states[this.land][i]), hot = this.pointed.stone === i, now = !this.trip && this.here.globe === this.land && this.here.stone === i, age = clamp01((this.landAge - 0.35 - i * 0.1) / 0.45);
    if (!this.calm && !age) return;
    const pop = this.calm ? 1 : 1 + Math.sin(age * Math.PI * 2.5) * 0.22 * (1 - age), squash = hot && !this.calm ? 1 + 0.05 * Math.sin(t * 13) : pop;
    this.shadow(x, y - 2, img.width * 0.46);
    if (now || hot) { const r = img.width * 0.5 + 4 + (this.calm ? 0 : Math.sin(t * 3) * 1.5); g.fillStyle = "#fff0a0"; for (let k = 0; k < 40; k++) { if ((k + Math.floor(t * 6)) % 4 === 0 && !this.calm) continue; const a = (k / 40) * 2 * Math.PI; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 3 + Math.sin(a) * r * 0.36), 2, 1); } }
    this.stand(img, x, y, { shade: 0, sx: 2 - squash, sy: squash });
  }

  _walker(x, y) {
    const { hero: h, time: t } = this, lift = h.hop ? Math.abs(Math.sin(h.beat * Math.PI)) * 13 : 0, act = h.hop ? "hop" : this.pointed.stone >= 0 ? "cheer" : this.seen ? "wave" : "idle", { frames, seconds } = ACTS[act];
    const i = this.calm ? 0 : h.hop ? 2 + Math.floor((h.beat % 1) * 6) : Math.floor((t / seconds) * frames) % frames;
    if (this.fall !== null) {
      // Rơi nhanh dần, chạm đất thì bẹp xuống rồi nảy lại.
      const p = Math.min(1, this.fall), high = (1 - p * p) * (this.H + 30), flat = this.fall > 1 ? 0.24 * Math.sin((1.4 - this.fall) / 0.4 * Math.PI) : 0;
      this.shadow(x, y, 4 + 8 * p);
      return this.stand(dragon(2, 1.02, "hop", this.fall < 1 ? 5 : 0, false), x, y - high, { shade: 0, sx: 1 + flat, sy: 1 - flat });
    }
    this.shadow(x, y, 12 - lift * 0.3);
    this.stand(dragon(h.hop ? h.dir : 2, 1.02, act, i, this.blinking), x, y - lift, { shade: 0 });
  }
}
