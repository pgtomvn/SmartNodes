// js/homeScene.js
// Trang chủ: rồng con dưới gốc cây cổ thụ trên một tiểu hành tinh. Thấy tay người chơi thì vẫy chào.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ToyScene } from "./toyScene.js";
import { paint, pollen, shadowBlob } from "./paint.js";
import { Spring, clamp01, easeOut, follow } from "./motion.js";

const GROUND_Y = -29;
const VIEW_H = 2 * 154 * Math.tan(THREE.MathUtils.degToRad(20)); // chiều cao nhìn thấy tại z = 0

export class HomeScene extends ToyScene {
  constructor(opts = {}) {
    super({ particleCount: 60, particleRadius: [60, 150], modelSize: 50, modelY: GROUND_Y, strokeScale: 0.02, dragonStroke: 0.03, place: "home",
      light: { fog: 0x9fdccb, fogRange: [165, 420], dapple: 0.62 }, ...opts });
    this.warp = null;
    this.blocks = [];
    this.yaw = new Spring(-0.4, { frequency: 1.1, damping: 0.8 });
    this.age = 0;
    this.greeted = false;
  }

  _initThree() {
    super._initThree();
    this.camera.fov = 40;
    this.camera.position.z = 154;
    const shadow = shadowBlob(40, 0.5);
    shadow.position.y = GROUND_Y + 0.5;
    this.modelGroup.add(shadow);
    this._buildBlocks();
    this.kit.then((kit) => this._buildGrove(kit));
  }

  _createParticles() {
    super._createParticles();
    // Sao chỉ ở khoảng trời phía xa, sau lưng rồng.
    for (const a of [this.positions, this.originalPositions]) for (let i = 2; i < a.length; i += 3) a[i] = -120 - Math.abs(a[i]);
  }

  _buildGrove(kit) {
    const g = this.modelGroup, put = (name, x, y, z, size, turn) => this._put(kit, name, [x, y, z], size, turn, g);
    const ground = put("Ground", 0, GROUND_Y, -8, 1);
    ground.scale.set(150, 80, 74);
    put("Tree", 0, 0, 0, 50);

    // Tán lá: lớp sau mờ sương, lớp trước nhiều nắng.
    for (const [i, [x, y, z, size]] of [
      [-30, 60, -44, 38], [-12, 60, -46, 44], [12, 60, -44, 44], [36, 60, -42, 44], [60, 58, -40, 46], [80, 46, -38, 44],
      [-38, 53, -24, 24], [-22, 56, -22, 28], [0, 57, -22, 30], [24, 55, -20, 32], [48, 52, -18, 34], [68, 46, -16, 36], [82, 28, -20, 32], [70, 30, -30, 30],
      [56, 58, -4, 32], [78, 50, 0, 36],
    ].entries()) put("Leaves", x, y, z, size, i * 1.3);

    for (const [name, x, y, z, size, turn] of [
      ["Bush", -48, -3, -22, 36, 0], ["Bush", -72, -5, -14, 30, 1], ["Bush", -28, -2, -30, 26, 2], ["Bush", 41, -4, 14, 23, 3], ["Bush", 64, -4, 8, 32, 4], ["Bush", -100, -8, -14, 40, 5],
      ["Rock1", -33, -3, -8, 14, 4], ["Rock2", 27, -3, 15, 11, 1], ["Rock3", -58, -4, 6, 13, 2], ["Stump", 31, -2, -6, 16, 0.6],
      ["Mushroom", -24, -1, 2, 12, 0], ["Mushroom", -30, -1.5, 8, 7.5, 1], ["Mushroom", 23, -1, -6, 9, 2], ["Crystal", -42, -3, 2, 12, 0.4],
      ["Fern", 19, -1, -14, 13, 1], ["Fern", -84, -6, 4, 16, 4], ["Grass", -17, -1, -14, 11, 1], ["Grass", 21, -2, 19, 9, 2], ["Grass", -36, -3, 18, 11, 3], ["Grass", -12, -2, 24, 8, 4],
      ["Grass", 31, -2, 22, 9, 5], ["Grass", -50, -3, 16, 12, 1], ["Grass", -70, -5, 8, 15, 2], ["Grass", -64, -4, 20, 11, 3], ["Grass", -20, -2, 14, 8, 2],
      ["Flower", -26, -2, 20, 15, 0], ["Flower", -44, -3, 22, 17, 1], ["Flower", 26, -2, 24, 14, 2], ["Flower", -76, -5, 16, 18, 3], ["Flower", 14, -1.5, 26, 11, 4],
    ]) put(name, x, GROUND_Y + y, z, size, turn);

    this._lantern(kit, [-31, 38, -16], 24, g);
    this._lantern(kit, [27, 33, -8], 21, g);
    const dust = pollen(this.light, 34, [170, 78, 60], 2);
    dust.position.set(-6, 6, 4);
    g.add(dust);
  }

  // Các khối lệnh bay quanh rồng.
  _buildBlocks() {
    const arrow = new THREE.Shape([[0, 0.5], [0.5, 0], [0.21, 0], [0.21, -0.46], [-0.21, -0.46], [-0.21, 0], [-0.5, 0]].map(([x, y]) => new THREE.Vector2(x * 6.4, y * 6.4)));
    const sign = new THREE.ExtrudeGeometry(arrow, { depth: 0.9, bevelSize: 0.35, bevelThickness: 0.4, bevelSegments: 3 });
    const loop = new THREE.TorusGeometry(2.4, 0.9, 14, 36), box = new RoundedBoxGeometry(10.5, 10.5, 4, 5, 1.8);
    const cream = paint(this.light, { color: 0xfff8e8, painted: false, scale: 0.04 });
    for (const [color, geometry, x, y, roll] of [
      [0x5fc9bd, sign, -30, -3, 0], [0xa594f0, loop, 8, 40, 0], [0xff8a62, sign, 33, -4, -Math.PI / 2], [0xff9fb4, null, -13, 37, 0],
    ]) {
      const block = new THREE.Mesh(box, paint(this.light, { color, painted: false, scale: 0.04 }));
      const face = new THREE.Mesh(geometry ?? undefined, cream);
      if (!geometry) this.kit.then((kit) => { face.geometry = kit.Star; face.material = this.material; face.scale.setScalar(10.5); });
      face.position.z = 1.9;
      face.rotation.z = roll;
      block.add(face);
      block.position.set(x, y, 6);
      this.modelGroup.add(block);
      this.blocks.push({ block, x, y });
    }
  }

  // Chữ nằm bên trái nên cả cụm rồng dời sang phải theo bề ngang cửa sổ.
  _onResize() {
    super._onResize();
    if (!this.modelGroup) return;
    const width = VIEW_H * this.camera.aspect;
    this.modelGroup.position.x = width * 0.2;
    this.modelGroup.scale.setScalar(Math.min(1, width / 185));
  }

  // Hút các ngôi sao về phía phần tử vừa bấm, xong thì gọi done.
  warpTo(element, done, duration = 1.2) {
    if (this.warp) return;
    const r = element.getBoundingClientRect(), k = VIEW_H / window.innerHeight;
    const x = (r.left + r.width / 2 - window.innerWidth / 2) * k, y = (window.innerHeight / 2 - r.top - r.height / 2) * k;
    this.warp = { x, y, t: 0, duration, done, tint: new THREE.Color("#ffd166") };
    this.dragon.kick(-0.5);
  }

  _postUpdate(dt) {
    super._postUpdate(dt);
    this.age += dt;
    const hand = this.getHandState(), seen = !!hand?.isHandDetected, greeting = seen || !!this.warp;
    if (greeting && !this.greeted) this.dragon.kick(-0.25);
    this.greeted = greeting;

    // Nhìn theo tay người chơi.
    const look = seen ? THREE.MathUtils.clamp((hand.cursorX / window.innerWidth - 0.7) * 1.1, -0.65, 0.35) : 0;
    this.yaw.target = greeting ? look : -0.34 + (this.calm ? 0 : 0.16 * Math.sin(this.age * 0.5));
    this.activeModel.rotation.y = this.yaw.update(dt);
    const action = this.warp ? "celebrate" : greeting ? "wave" : null;
    this.dragon.update(dt, { action, turn: this.yaw.velocity });

    for (const [i, { block, x, y }] of this.blocks.entries()) {
      const s = easeOut(clamp01((this.age - 0.35 - i * 0.14) / 0.8)), drift = this.calm ? 0 : 1;
      block.scale.setScalar(Math.max(0.001, s));
      block.position.set(x + drift * 1.1 * Math.sin(this.time * 1.3 + i * 2.1), y + drift * 1.8 * Math.sin(this.time * 2 + i * 1.7) - (1 - s) * 14, 6);
      block.rotation.set(drift * 0.14 * Math.sin(this.time * 1.5 + i), drift * 0.42 * Math.sin(this.time * 1.2 + i * 2) + (1 - s) * 3, drift * 0.1 * Math.sin(this.time * 1.7 + i));
    }

    if (!this.calm) {
      const k = follow(3, dt), px = seen ? hand.cursorX / window.innerWidth - 0.5 : 0, py = seen ? 0.5 - hand.cursorY / window.innerHeight : 0;
      this._parallax.x += (px * 1.6 - this._parallax.x) * k;
      this._parallax.y += (py * 1.6 - this._parallax.y) * k;
      this._fitBackdrop();
    }

    const w = this.warp;
    if (!w || w.t >= w.duration) return;
    w.t += dt;
    const p = Math.min(1, w.t / w.duration);
    this.activeModel.position.y = this.modelY + Math.sin(Math.min(1, p * 1.5) * Math.PI) * 9;
    this.bloomPass.strength = this.CONFIG.bloomStrength + p * p * 0.7;
    this.bloomPass.threshold = 1.1 - p * 0.3;
    if (w.t >= w.duration) w.done();
  }

  _updateParticles(step) {
    if (!this.warp) {
      super._updateParticles(step);
      this.particles.rotation.y = this.calm ? 0 : 0.12 * Math.sin(this.time * 0.3); // chỉ đung đưa, để sao luôn ở phía sau
      return;
    }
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
  }
}
