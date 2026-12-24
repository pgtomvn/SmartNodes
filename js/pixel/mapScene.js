// js/pixel/mapScene.js - bản đồ pixel: mỗi chương là nửa hành tinh nổi giữa trời
import { PixelScene, THEMES } from "./scene.js";
import { decor, dragon, isle, slab } from "./sprites.js";
import { C } from "./px.js";

const STONES = [[-0.66, 0.3], [-0.25, -0.24], [0.2, 0.38], [0.64, -0.12]];
// props: [tên, x, y, cỡ] theo bán kính mặt đảo.
const ISLES = [
  { id: "meadow", at: [0.19, 0.61], props: [["tree", -0.56, -0.62, 0.9], ["rocket", 0.06, -0.72, 0.72], ["pine", 0.5, -0.66, 0.8], ["bush", 0.5, 0.72, 0.6]] },
  { id: "hill", at: [0.405, 0.3], props: [["tree", -0.6, -0.55, 0.8], ["snail", 0.14, -0.66, 1], ["tree", 0.74, -0.52, 0.7], ["bush", -0.26, 0.8, 0.6]] },
  { id: "forest", at: [0.62, 0.61], props: [["mushroom", -0.55, -0.6, 1.1], ["pine", 0.05, -0.76, 0.8], ["mushroom", 0.46, -0.66, 0.8], ["bush", 0.6, 0.66, 0.6]] },
  { id: "night", at: [0.835, 0.3], props: [["crystal", -0.52, -0.6, 0.9], ["lamp", 0.02, -0.76, 0.8], ["crystal", 0.44, -0.7, 0.75]] },
  { id: "mystery", at: [0.095, 0.27], small: true, props: [["mushroom", -0.5, -0.45, 0.6], ["star", 0.1, -0.5, 0.8], ["tree", 0.68, -0.3, 0.5]] },
];

export class MapScene extends PixelScene {
  constructor({ here, onPlace, ...opts }) {
    super({ theme: THEMES.space, planets: [["ringed", 0.41, 0.84, 0.065, 0.3], ["moon", 0.625, 0.15, 0.045, 0.2], ["sea", 0.965, 0.6, 0.05, 0.25]], ...opts });
    Object.assign(this, { here, onPlace });
  }

  layout() {
    const { W, H, k } = this;
    this.isles = ISLES.map((d, i) => {
      const rx = Math.round(Math.min(W * 0.147, H * 0.29) * (d.small ? 0.52 : 1)), ry = Math.round(rx * 0.44), deep = Math.round(rx * 0.42), t = THEMES[d.id];
      return { ...d, rx, ry, deep, t, x: Math.round(d.at[0] * W), y: Math.round(d.at[1] * H), img: [rx, ry, deep, t.grass, t.soil, i], stones: d.small ? [[0, 0.3]] : STONES };
    });
    const css = (x, y) => ({ x: x * k, y: y * k });
    this.onPlace(this.isles.map((a) => ({ stones: a.stones.map(([x, y]) => css(a.x + x * a.rx, a.y + y * a.ry - 2)), name: css(a.x, a.y + a.ry + a.deep * 0.72) })));
  }

  update() {}

  draw(dt) {
    const { g } = this;
    this.drawSky();
    // Chấm sao nối các hành tinh theo thứ tự chương.
    for (let i = 0; i < 3; i++) {
      const a = this.isles[i], b = this.isles[i + 1];
      for (let n = 0; n <= 14; n++) { const q = n / 14, x = a.x + (b.x - a.x) * q, y = a.y + (b.y - a.y) * q; g.fillStyle = (n + Math.floor(this.time * 3)) % 5 ? "#ffffff" : "#ffd75c"; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
    }
    const [chapter, level] = this.here.split("-").map(Number);
    for (const [i, a] of this.isles.entries()) {
      g.drawImage(isle(...a.img), a.x - a.rx - 3, a.y - a.ry - 3);
      const things = a.props.map(([name, x, y, s]) => ({ y, go: () => this.stand(decor(name, s, ...(a.t.leaf && ["tree", "pine", "bush"].includes(name) ? [a.t.leaf] : [])), a.x + x * a.rx, a.y + y * a.ry + (name === "star" ? -3 - this.bob() : 0)) }));
      for (const [x, y] of a.stones) things.push({ y: -9, go: () => { const s = slab(24, 13, 3, C.cream, C.wood); g.drawImage(s, Math.round(a.x + x * a.rx) - 12, Math.round(a.y + y * a.ry) - 8); } });
      if (i === chapter - 1) { const [x, y] = STONES[level - 1], [dx, dy] = [[0.36, 0.22], [0.36, -0.2], [0.34, 0.38], [-0.36, -0.2]][level - 1]; things.push({ y: y + dy, go: () => this.stand(dragon(2, 0.7, this.seen ? "happy" : this.blinking ? "blink" : "idle"), a.x + (x + dx) * a.rx, a.y + (y + dy) * a.ry - this.bob(), {}) }); }
      things.sort((p, q) => p.y - q.y).forEach((o) => o.go());
    }
    this._drawBits(dt);
  }
}
