// js/pixel/party.js
// Thắng cả màn: rồng nhún người, ôm ngôi sao nhảy vút lên và xoay một vòng, sân chơi lặn xuống dưới, bục mới trồi lên đón rồng.
// Sân không bị kéo giãn: chỉ có rồng lớn dần, nên cảnh vẫn sắc nét và nhẹ máy.
import { C } from "./px.js";
import { ACTS, decor, dragon, isle, loadDragon, slab } from "./sprites.js";
import { nearest } from "./dragonSheet.js";
import { clamp01, easeInOut, easeOut } from "../motion.js";

const CROUCH = 0.2, LAND = 1.15, SPIN = [2, 3, 0, 1, 2]; // giây; các hướng nhìn lúc xoay
const mix = (a, b, q) => a + (b - a) * q;

// Cỡ rồng lúc đầu, giữa chừng và lúc đứng trên bục. Chỉ ba cỡ, để tải sẵn cho nhẹ.
function sizes({ s, H }) {
  const from = nearest(s * 0.98), to = nearest(Math.max(from, Math.min(2.6, (0.42 * H) / 40)));
  return [from, nearest(Math.sqrt(from * to)), to];
}
const ground = ({ base, s, tw, th, theme }, f) => ({
  isle: () => isle(Math.round(base.rx * f * 0.8), Math.round(base.ry * f * 0.8), Math.round(base.ry * f * 0.4), theme.grass, theme.soil, 3),
  slab: () => slab(Math.round(tw * f * 0.72), Math.round(th * f * 0.5), 7, C.coral, C.red),
});

// Những hình cần vẽ sẵn lúc máy rảnh, để lúc thắng không phải chờ.
export function partyWarmups(scene) {
  const [from, mid, to] = sizes(scene), g = ground(scene, to / from);
  for (const size of [mid, to]) loadDragon(size);
  return [g.isle, g.slab, ...[mid, to].flatMap((size) => SPIN.slice(0, 4).flatMap((view) => Array.from({ length: ACTS.hop.frames }, (_, i) => () => dragon(view, size, "hop", i)))), ...Array.from({ length: ACTS.cheer.frames }, (_, i) => () => dragon(2, to, "cheer", i))];
}

export class Party {
  constructor(scene, from) {
    Object.assign(this, { scene, from, t: scene.calm ? LAND + 9 : 0, landed: false });
    this.done = new Promise((ok) => (this.finish = ok));
    if (scene.calm) { this.landed = true; this.finish(); }
  }

  get air() { return clamp01((this.t - CROUCH) / (LAND - CROUCH)); }

  // Sân chơi đã lặn xuống bao nhiêu ô pixel.
  get down() { return clamp01((this.t - CROUCH) / 0.8) ** 2.2 * this.scene.H * 1.15; }

  // Camera ngước theo cú nhảy rồi hạ xuống, mây và hành tinh ở xa trôi theo.
  get rise() { return Math.sin(this.air * Math.PI) ** 2 * this.scene.H * 0.16; }

  _spot() {
    const { W, H, drop } = this.scene, u = Math.max(0, this.t - LAND);
    return { x: W * 0.21, y: H * 0.8 + (1 - easeOut(clamp01((this.t - 0.45) / (LAND - 0.45)))) * H * 0.8 + (this.scene.calm ? 0 : 7 * Math.exp(-5 * u) * Math.sin(15 * u)) + drop * H };
  }

  update(dt) {
    const { scene } = this, was = this.t;
    this.t += dt;
    if (scene.calm) return;
    if (this.t < CROUCH) scene.squash.target = 0.76;
    else if (this.t < LAND) scene.squash.target = this.air < 0.35 ? 1.12 : 1;
    if (was < LAND && this.t >= LAND) {
      const { x, y } = this._spot(), top = this._head(1).y;
      this.landed = true;
      Object.assign(scene.squash, { target: 1, velocity: -6 });
      scene._do("cheer");
      scene.burst(x, y, { count: 18, colors: ["#fff8e2", "#ffd75c", "#ffffff"], speed: 110, up: 26, gravity: 90, life: 0.6, size: 4 });
      scene.burst(x, top, { count: 14, star: true, speed: 120, up: 90, gravity: 130, life: 1.3 });
      scene.burst(x, top, { count: 18, colors: ["#ffffff", "#8ff0dc", "#ffb3cb", "#ffd75c"], speed: 130, up: 80, life: 1.1, size: 4 });
      this.finish();
    } else if (this.air > 0 && this.air < 1) {
      const p = this._foot(this.air);
      scene.burst(p.x + (Math.random() - 0.5) * 16, p.y - 6, { count: 1, colors: ["#fff0a0", "#ffffff", "#8ff0dc"], speed: 14, up: -20, gravity: 40, life: 0.6, size: 4 });
    }
  }

  _foot(q) {
    const { from } = this, to = this._spot(), H = this.scene.H;
    if (q >= 1) return to;
    const high = Math.max(0.1 * H, Math.min(0.34 * H, (from.y + 0.8 * H) / 2 - 44 * this._size(0.5) - 0.19 * H)); // nhảy cao hết mức mà ngôi sao vẫn nằm trong màn hình
    return { x: mix(from.x, to.x, easeInOut(q)), y: mix(from.y, H * 0.8, q) - 4 * q * (1 - q) * high };
  }
  _size(q) { const [a, , b] = sizes(this.scene); return mix(a, b, easeInOut(q)); }
  _head(q) { const p = this._foot(q); return { x: p.x, y: p.y - 44 * this._size(q) }; }

  draw() {
    const { scene, air: q } = this, { g } = scene, spot = this._spot(), all = sizes(scene), art = ground(scene, all[2] / all[0]);
    if (this.t > 0.45) {
      const land = art.isle(), block = art.slab();
      g.drawImage(land, Math.round(spot.x - land.width / 2), scene.snap(spot.y - scene.base.ry * (all[2] / all[0]) * 0.44) - 3);
      g.drawImage(block, Math.round(spot.x - block.width / 2), scene.snap(spot.y - Math.round(scene.th * (all[2] / all[0]) * 0.5) * 0.62));
      if (q > 0.6) scene.shadow(spot.x, spot.y, scene.tw * (all[2] / all[0]) * 0.36 * mix(0.5, 1, (q - 0.6) / 0.4));
    }
    const p = this._foot(q), want = this._size(q), size = all.reduce((a, b) => (Math.abs(Math.log(b / want)) < Math.abs(Math.log(a / want)) ? b : a)), n = want / size, k = Math.min(1.25, Math.max(0.74, scene.squash.value));
    const { frames, seconds } = ACTS.cheer, flying = q > 0 && q < 1;
    const img = flying ? dragon(SPIN[Math.min(4, Math.floor(easeInOut(q) * 5))], size, "hop", Math.min(ACTS.hop.frames - 1, Math.floor(q * ACTS.hop.frames))) : dragon(2, size, "cheer", scene.calm ? 0 : Math.floor((scene.actAge / seconds) * frames) % frames, scene.blinking);
    if (scene.hue) g.filter = `hue-rotate(${scene.hue}deg)`;
    scene.stand(img, p.x, p.y, { shade: 0, sx: n * Math.min(1.2, 2 - k), sy: n * k });
    g.filter = "none";
    if (q < 1) { // ngôi sao vừa lấy được, giơ trên đầu
      const up = easeOut(clamp01(this.t / CROUCH)), head = this._head(q), turn = Math.abs(Math.cos(this.t * 9)), big = want / 1.5;
      scene.stand(decor("star", 1.4), p.x, mix(p.y - 26 * want, head.y - 2, up) + (1 - k) * 40 * want, { shade: 0, sx: big * Math.max(0.2, turn), sy: big });
    }
  }
}
