// js/homeScene.js
import * as THREE from "three";
import { SpaceScene } from "./spaceScene.js";

export class HomeScene extends SpaceScene {
  constructor(opts = {}) {
    super({ background: 0x1b1840, starColors: ["#ffffff", "#ffd166", "#3ddbd9", "#ff8fb8"], particleCount: 9000, bloomStrength: 0.5, bloomThreshold: 0.6, ...opts });
    this.warp = null;
  }

  // Hút các ngôi sao về phía phần tử vừa bấm, xong thì gọi done.
  warpTo(element, done, duration = 1.2) {
    if (this.warp) return;
    const r = element.getBoundingClientRect();
    const x = ((r.left + r.width / 2) / window.innerWidth - 0.5) * 180, y = (0.5 - (r.top + r.height / 2) / window.innerHeight) * 120;
    this.warp = { x, y, t: 0, duration, done, tint: new THREE.Color("#ffd166") };
  }

  _postUpdate(dt) {
    const w = this.warp;
    if (!w || w.t >= w.duration) return;
    w.t += dt;
    this.bloomPass.strength = this.CONFIG.bloomStrength + Math.min(1, w.t / w.duration) * 2;
    if (w.t >= w.duration) w.done();
  }

  _updateParticles(step) {
    if (!this.warp) return super._updateParticles(step);
    const { x, y, t, duration, tint } = this.warp;
    const p = this.geometry.attributes.position.array, c = this.geometry.attributes.color.array;
    const pull = (1 + Math.min(1, t / duration) * 4) * step;
    for (let i = 0; i < p.length; i += 3) {
      const dx = x - p[i], dy = y - p[i + 1];
      p[i] += dx * 0.01 * pull - dy * 0.0006 * pull;
      p[i + 1] += dy * 0.01 * pull + dx * 0.0006 * pull;
      p[i + 2] *= 1 - 0.01 * pull;
      c[i] += (tint.r - c[i]) * 0.08; c[i + 1] += (tint.g - c[i + 1]) * 0.08; c[i + 2] += (tint.b - c[i + 2]) * 0.08;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.particles.rotation.y += 0.02 * pull;
  }
}
