// js/pixel/homeScene.js - trang chủ pixel: rồng con và mèo đọc sách trên đồng cỏ của một hành tinh nhỏ
import { PixelScene, THEMES } from "./scene.js";
import { C, Px, hash, mix } from "./px.js";
import { cat, decor, dragon } from "./sprites.js";
import { clamp01 } from "../motion.js";

export class HomeScene extends PixelScene {
  constructor(opts) { super({ theme: THEMES.space, planets: [["ringed", 0.66, 0.2, 0.1, 0.35], ["moon", 0.86, 0.36, 0.055, 0.25], ["sea", 0.5, 0.42, 0.04, 0.2]], ...opts }); }

  // Mặt đất cong như một hành tinh nhìn gần, có hai dãy núi xa phía sau.
  layout() {
    const { W, H } = this, cx = W * 0.62, grass = THEMES.space.grass;
    this.ground = (x) => H * 0.71 + ((x - cx) / W) ** 2 * H * 0.26;
    const layer = (fn) => { const p = new Px(W + 40, H); fn(p); return p.canvas(); };
    const ridge = (peaks, [light, dark], base) => layer((p) => { for (const [x, w, h] of peaks) p._paint(0, 0, p.w, H, (a, b) => b > H * base - h * H * (1 - Math.abs(a - x * W) / (w * W)) && b < H, (u, v, a, b) => (a - x * W < (b - H * (base - h)) * 0.25 - 2 + 3 * hash(Math.floor(b / 4), x) ? light : dark)); });
    this.far = ridge([[0.12, 0.2, 0.2], [0.42, 0.24, 0.27], [0.78, 0.22, 0.24], [1.02, 0.16, 0.18]], ["#b9dcf2", "#96bfe8"], 0.78);
    this.near = ridge([[0.02, 0.2, 0.17], [0.28, 0.18, 0.15], [0.58, 0.2, 0.17], [0.92, 0.2, 0.2]], ["#8fd3b4", "#5fae98"], 0.84);
    this.land = layer((p) => {
      for (let x = 0; x < p.w; x++) {
        const top = Math.round(this.ground(x - 20));
        for (let y = top; y < H; y++) {
          const d = y - top, n = Math.sin(x * 0.045) + Math.sin(y * 0.16 + x * 0.02) + 0.5 * Math.sin(x * 0.13);
          p.set(x, y, d < 1 ? "#3d8a45" : d < 4 ? grass[0] : n > 1.25 ? grass[0] : n < -1.2 ? grass[2] : grass[1]);
        }
      }
      const path = (y) => cx + 20 + Math.sin(y * 0.05) * 9 - (y - H * 0.71) * 0.5; // lối mòn
      for (let y = Math.round(H * 0.715); y < H; y++) { const w = 4 + (y - H * 0.71) * 0.24; for (let x = path(y) - w; x < path(y) + w; x++) p.set(x, y, hash(Math.floor(x / 2), y) > 0.9 ? C.wood[1] : "#e6bd7d"); }
      for (let i = 0; i < W * 0.8; i++) { const x = hash(i, 5) * p.w, y = this.ground(x - 20) + 5 + hash(i, 6) * (H * 0.27); for (const [a, b] of [[0, 0], [1, -1], [-1, -1]]) p.set(x + a, y + b, grass[2]); }
    });
    this.props = [["pine", 0.47, 0, 1.15], ["pine", 0.44, 3, 0.8], ["pine", 0.93, 0, 1.25], ["pine", 0.985, 4, 0.9], ["tree", 0.525, 2, 0.95], ["bush", 0.76, 8, 1], ["mushroom", 0.965, 24, 0.75]];
    this.flowers = Array.from({ length: 34 }, (_, i) => { const x = hash(i, 11) * W; return { x, y: this.ground(x) + 10 + hash(i, 12) * H * 0.25, c: ["#ff8fb8", "#ffffff", "#ffd75c", "#ff7a5c"][i % 4] }; }).sort((a, b) => a.y - b.y);
  }

  warpTo(_, done, duration = 1.1) { if (!this.warp) this.warp = { t: 0, duration, done }; }

  update(dt) {
    const w = this.warp;
    if (!w || w.t >= w.duration) return;
    w.t += dt;
    if (w.t >= w.duration) w.done();
  }

  draw(dt) {
    const { g, W, H, time: t } = this, at = (img, z, ox = -20) => { const [x] = this.shift(z); g.drawImage(img, ox + x, 0); };
    this.drawSky();
    at(this.far, 0.45);
    at(this.near, 0.7);
    const [sx] = this.shift(1);
    g.drawImage(this.land, -20 + sx, 0);
    for (const [name, x, y, s] of this.props) this.stand(decor(name, s), x * W + sx, this.ground(x * W) + 4 + y);
    for (const f of this.flowers) g.drawImage(decor("flower", 1, f.c), Math.round(f.x + sx + (this.bob(0.8, f.x) && 1)) - 3, Math.round(f.y) - 9);

    // Tên lửa đỗ phía sau. Bấm chơi thì cất cánh.
    const p = clamp01((this.warp?.t ?? 0) / (this.warp?.duration ?? 1)), rx = W * 0.83 + sx, ry = this.ground(W * 0.83) + 12;
    if (p) this.burst(rx, ry - p * p * H - 4, { count: 2, colors: ["#fff0a0", "#ffffff", "#ff9a6e"], speed: 26, up: -30, gravity: 30, life: 0.5, size: 4 });
    this.stand(decor("rocket", 1.5, p ? 2 + this.bob(12) * 2 : 0), rx + (p && p < 0.3 ? this.bob(14) : 0), ry - p * p * H, { shade: p > 0.1 ? 0 : 0.36 });
    this._drawBits(dt);

    const cx = W * 0.585 + sx, cy = this.ground(W * 0.585) + H * 0.17, joy = this.seen || !!this.warp;
    this.stand(cat(t % 4.5 > 4.3), cx, cy);
    const hop = joy && !this.calm ? Math.round(Math.abs(Math.sin(t * 6)) * 7) : this.bob(), dx = W * 0.71 + sx, dy = this.ground(W * 0.71) + H * 0.185;
    this.shadow(dx, dy, 24 - hop);
    this.stand(dragon(2, 2, joy ? "happy" : this.blinking ? "blink" : "idle"), dx, dy - hop, { shade: 0 });
    if (!this.calm) for (const [i, [x, y]] of [[-44, -62], [40, -76], [-34, -22]].entries()) if (Math.sin(t * 2.4 + i * 2) > 0.1) { g.fillStyle = "#ffffff"; g.fillRect(Math.round(dx + x) - 3, Math.round(dy + y), 7, 1); g.fillRect(Math.round(dx + x), Math.round(dy + y) - 3, 1, 7); g.fillRect(Math.round(dx + x) - 1, Math.round(dy + y) - 1, 3, 3); }
  }
}
