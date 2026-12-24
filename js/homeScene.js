// js/homeScene.js
// Trang chủ: rồng con trên một hành tinh đồ chơi, cạnh tên lửa. Thấy tay người chơi thì vẫy chào.
import * as THREE from "three";
import { ToyScene } from "./toyScene.js";
import { shadowBlob, vinyl } from "./vinyl.js";
import { THEMES } from "./themes.js";
import { Spring, clamp01, easeOut } from "./motion.js";

const GROUND_Y = -29;
const VIEW_H = 2 * 154 * Math.tan(THREE.MathUtils.degToRad(20)); // chiều cao nhìn thấy tại z = 0

export class HomeScene extends ToyScene {
  constructor(opts = {}) {
    super({ theme: THEMES.space, modelSize: 50, modelY: GROUND_Y, clear: [[0, 0, 0.45, 0.99], [0.88, 0, 1, 0.14]], planets: [["Planet", 0.58, 0.19, 0.095, 0.4], ["Moon", 0.94, 0.4, 0.06], ["Planet2", 0.07, 0.93, 0.14, 0.2]], ...opts });
    this.warp = null;
    this.toys = [];
    this.yaw = new Spring(-0.4, { frequency: 1.1, damping: 0.8 });
    this.age = 0;
    this.greeted = false;
  }

  _initThree() {
    super._initThree();
    this.camera.fov = 40;
    this.camera.position.set(0, 14, 154);
    this.camera.lookAt(0, -1, 0);
    const g = this.modelGroup;
    for (const [name, color, gloss] of [["Disc", 0xe4ebff, 0.3], ["Rim", 0x3f6bff, 1]]) {
      const mesh = this._put(name, [0, GROUND_Y, -4], 1, 0, g);
      mesh.material = vinyl(this.light, { color, gloss });
      mesh.scale.set(60, 46, 44);
    }
    for (const [name, x, z, size, turn] of [
      ["Rocket", 34, -14, 46, -0.35], ["Tree", -34, -16, 32, 0], ["Tree2", -29, -30, 32, 1], ["Tree", 15, -38, 30, 0], ["Cone", 50, -26, 26, 0], ["Mushroom", -25, 6, 13, 0], ["Mushroom", -33, 11, 8.5, 1],
      ["Rock1", 27, 14, 12, 1], ["Rock3", 48, 3, 10, 2], ["Flower", 17, 25, 14, 1], ["Flower", 38, 19, 14, 2], ["Bush", -14, 22, 11, 0], ["Snail", -14, -24, 17, -0.5],
    ]) {
      this._put(name, [x, GROUND_Y, z], size, turn, g);
      const shade = shadowBlob(size * 0.95, 0.4);
      shade.position.set(x + size * 0.1, GROUND_Y + 0.3, z - size * 0.05);
      g.add(shade);
    }
    const shadow = shadowBlob(46, 0.55);
    shadow.position.set(3, GROUND_Y + 0.4, 0);
    g.add(shadow);

    // Đồ chơi bay quanh rồng: mũi tên, tinh thể, ngôi sao.
    for (const [name, color, x, y, roll, size] of [
      ["Arrow", 0xff6a3d, -30, 14, 0.15, 12], ["Star", 0xffffff, 14, 45, 0, 17], ["Arrow", 0x19c088, 29, 41, -Math.PI / 2, 9], ["Gem", 0xffffff, -12, 40, 0, 19], ["Arrow", 0x3f6bff, -42, 30, Math.PI / 2, 9],
    ]) {
      const toy = new THREE.Group(), face = new THREE.Mesh(this.kit.get(name), vinyl(this.light, { color, gloss: 1 }));
      face.scale.setScalar(size);
      face.rotation.z = roll;
      toy.add(face);
      g.add(toy);
      this.toys.push({ toy, x, y });
    }
  }

  // Chữ nằm bên trái nên cả cụm rồng dời sang phải theo bề ngang cửa sổ.
  _onResize() {
    super._onResize();
    if (!this.modelGroup) return;
    const width = VIEW_H * this.camera.aspect;
    this.modelGroup.position.x = width * 0.215;
    this.modelGroup.scale.setScalar(Math.min(1, width / 200));
  }

  // Rồng nhảy mừng và sao trên trời bay về phía phần tử vừa bấm, xong thì gọi done.
  warpTo(element, done, duration = 1.1) {
    if (this.warp) return;
    const r = element.getBoundingClientRect(), stars = this.sky.children;
    const h = 2 * -stars[0].position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.warp = { t: 0, duration, done, to: new THREE.Vector3(((r.left + r.width / 2) / window.innerWidth - 0.5) * h * this.camera.aspect, (0.5 - (r.top + r.height / 2) / window.innerHeight) * h, stars[0].position.z) };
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
    this.yaw.target = greeting ? look : -0.3 + (this.calm ? 0 : 0.16 * Math.sin(this.age * 0.5));
    this.activeModel.rotation.y = this.yaw.update(dt);
    this.dragon.update(dt, { action: this.warp ? "celebrate" : greeting ? "wave" : null, turn: this.yaw.velocity });

    for (const [i, { toy, x, y }] of this.toys.entries()) {
      const s = easeOut(clamp01((this.age - 0.35 - i * 0.14) / 0.8)), drift = this.calm ? 0 : 1;
      toy.scale.setScalar(Math.max(0.001, s));
      toy.position.set(x + drift * 1.1 * Math.sin(this.time * 1.3 + i * 2.1), y + drift * 1.8 * Math.sin(this.time * 2 + i * 1.7) - (1 - s) * 14, 6);
      toy.rotation.set(drift * 0.14 * Math.sin(this.time * 1.5 + i), drift * 0.42 * Math.sin(this.time * 1.2 + i * 2) + (1 - s) * 3, drift * 0.1 * Math.sin(this.time * 1.7 + i));
    }

    const w = this.warp;
    if (!w || w.t >= w.duration) return;
    w.t += dt;
    const p = Math.min(1, w.t / w.duration);
    this.activeModel.position.y = this.modelY + Math.sin(Math.min(1, p * 1.5) * Math.PI) * 9;
    for (const star of this.sky.children.slice(this.planets.length)) star.position.lerp(w.to, p * p * 0.22);
    if (w.t >= w.duration) w.done();
  }
}
