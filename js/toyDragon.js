// js/toyDragon.js
// Diễn hoạt cho rồng con. Hình khối nằm trong assets/models/dragon.glb (tạc bằng tools/art/models.py):
// mỗi bộ phận là một node riêng, tâm xoay đặt tại khớp.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { setHue, vinyl } from "./vinyl.js";
import { Spring, follow } from "./motion.js";

export const HEIGHT = 1.36;
const { sin, cos, PI, max, abs } = Math;
const POSES = ["walk", "wave", "bump", "dance", "celebrate", "air"];

export class ToyDragon {
  // light: ánh sáng chung của cảnh (createLight).
  constructor(light) {
    this.root = new THREE.Group();
    this.skin = vinyl(light, { gloss: 0.6 });
    this.parts = null;
    this.t = 0;
    this.weights = Object.fromEntries(POSES.map((p) => [p, 0]));
    this.squash = new Spring(0, { frequency: 3.2, damping: 0.32 });  // dương: lùn xuống, âm: vươn cao
    this.lean = new Spring(0, { frequency: 2.4, damping: 0.5 });
    this.tail = new Spring(0, { frequency: 1.7, damping: 0.3 });
    this.ears = new Spring(0, { frequency: 2.6, damping: 0.3 });     // đầu trễ theo thân
    this.nextBlink = 1.5;
    this.ready = this._load();
  }

  async _load() {
    const { scene } = await new GLTFLoader().loadAsync("assets/models/dragon.glb");
    const parts = {};
    scene.traverse((n) => { parts[n.name] = n; if (n.isMesh) n.material = this.skin; });

    // Mắt: lòng trắng, con ngươi to và hai đốm sáng.
    const ball = new THREE.SphereGeometry(1, 28, 18), shade = (c) => new THREE.MeshBasicMaterial({ color: c });
    const white = shade(0xffffff), dark = shade(0x1c1f4d), glint = shade(0xffffff);
    this.eyes = [-1, 1].map((side) => {
      const eye = new THREE.Group();
      eye.position.set(side * 0.146, 0.277, 0.2);
      eye.rotation.y = side * 0.36;
      for (const [m, r, x, y, z] of [[white, [0.094, 0.108, 0.062], 0, 0, 0], [dark, [0.066, 0.08, 0.03], -side * 0.01, 0, 0.044], [glint, [0.022, 0.024, 0.01], -0.022, 0.032, 0.07], [glint, [0.011, 0.012, 0.008], 0.024, -0.03, 0.069]]) {
        const mesh = new THREE.Mesh(ball, m);
        mesh.position.set(x, y, z);
        mesh.scale.set(...r);
        eye.add(mesh);
      }
      parts.Head.add(eye);
      return eye;
    });
    this.parts = parts;
    this.root.add(scene);
  }

  setHue(angle) { setHue(this.skin, angle); }

  // Cú hích tức thời: chạm đất thì dương, bật nhảy thì âm.
  kick(amount) { this.squash.velocity += amount * 20; }

  // action: tư thế muốn có (một tên trong POSES hoặc null); p: tiến độ 0..1 của hành động ngắn;
  // turn: tốc độ quay (rad/giây), đuôi và đầu sẽ văng trễ theo; crouch: 0..1 nhún lấy đà.
  update(dt, { action = null, p = 0, turn = 0, crouch = 0 } = {}) {
    if (!this.parts) return;
    const t = (this.t += dt), w = this.weights, blend = follow(11, dt);
    for (const k of POSES) w[k] += ((k === action ? 1 : 0) - w[k]) * blend;
    const { Body, Head, ArmL, ArmR, LegL, LegR, WingL, WingR, Tail } = this.parts;
    const party = w.dance + w.celebrate, step = t * 9.5, beat = sin(t * 10.5);

    // Chớp mắt, thỉnh thoảng chớp đôi.
    if (t > this.nextBlink + 0.16) this.nextBlink = t + (sin(t * 91) > 0.5 ? 0.12 : 2 + 2.4 * abs(sin(t * 37)));
    const shut = t > this.nextBlink ? sin(((t - this.nextBlink) / 0.16) * PI) : 0;
    const joy = 0.35 * w.celebrate;
    for (const e of this.eyes) e.scale.y = max(0.08, 1 - max(shut, joy));

    this.squash.target = crouch * 0.2;
    const q = this.squash.update(dt) + 0.012 * sin(t * 2.6);
    this.root.children[0].scale.set(1 + q * 0.55, 1 - q, 1 + q * 0.55); // giữ gần nguyên thể tích
    this.tail.target = -turn * 0.16;
    this.ears.target = -turn * 0.05;
    this.lean.target = 0.12 * w.walk - 0.2 * w.bump * sin(p * PI) - 0.14 * w.air;
    const lag = this.ears.update(dt), lean = this.lean.update(dt);

    Body.position.y = 0.035 * w.walk * abs(sin(step)) + 0.05 * party * abs(sin(t * 10.5));
    Body.rotation.set(lean, 0.1 * w.walk * sin(step), 0.055 * w.walk * cos(step) + 0.13 * party * beat);
    Head.rotation.set(
      0.035 * sin(t * 1.7) - lean * 0.6 - 0.1 * party * abs(beat) + 0.22 * crouch,
      lag + 0.14 * sin(t * 0.63) * (1 - w.walk) - 0.08 * w.walk * sin(step) + 0.6 * w.bump * sin(p * PI * 5) * (1 - p),
      0.05 * sin(t * 1.1) - 0.13 * w.wave - 0.12 * party * beat);

    const rest = 0.24 + 0.04 * sin(t * 2.6), stride = 0.75 * sin(step) * w.walk;
    const upBoth = 2.1 * party + 1.2 * w.air + 0.9 * w.bump;
    ArmL.rotation.set(-stride, 0, rest + upBoth + 0.45 * party * beat);
    ArmR.rotation.set(stride, 0, -(rest + upBoth - 0.45 * party * beat + w.wave * (2.25 + 0.42 * sin(t * 9))));
    LegL.rotation.x = stride - 0.55 * w.air + 0.3 * party * max(0, beat);
    LegR.rotation.x = -stride - 0.25 * w.air + 0.3 * party * max(0, -beat);

    const flap = 0.13 * sin(t * 2.6 - 0.6) + 0.22 * w.walk * sin(step * 2) + (0.62 * w.air + 0.5 * party) * sin(t * 25);
    WingL.rotation.set(0, 0.55 + flap, 0.1 * sin(t * 2.6));
    WingR.rotation.set(0, -0.55 - flap, -0.1 * sin(t * 2.6));
    Tail.rotation.set(0.07 * sin(t * 1.9) - 0.25 * w.air, this.tail.update(dt) + 0.24 * sin(t * 2.1) + 0.3 * party * sin(t * 10.5 - 0.9), 0);
  }
}
