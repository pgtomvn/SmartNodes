// js/toyScene.js
// Phần chung của trang chủ, bản đồ và màn chơi: bầu trời, hành tinh, sao, bộ đồ chơi, rồng con và hạt bụi.
import * as THREE from "three";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SpaceScene } from "./spaceScene.js";
import { HEIGHT, ToyDragon } from "./toyDragon.js";
import { ToyKit } from "./toyKit.js";
import { createLight, vinyl } from "./vinyl.js";
import { clamp01, easeOut, follow } from "./motion.js";
import { LEVELS, QualityMeter } from "./quality.js";

const QUALITY_KEY = "smartnodes_quality"; // nhớ trong phiên, để sang trang khác không phải đo lại
const SKY_DEPTH = 700;
// Sao nhỏ rải trên trời: [ngang, dọc, cỡ] theo tỉ lệ màn hình.
const STARS = [[0.04, 0.3, 0.02], [0.13, 0.07, 0.03], [0.3, 0.2, 0.018], [0.38, 0.05, 0.024], [0.57, 0.15, 0.017], [0.7, 0.05, 0.026], [0.9, 0.24, 0.03], [0.97, 0.45, 0.02], [0.02, 0.62, 0.026], [0.06, 0.88, 0.018], [0.95, 0.72, 0.022], [0.8, 0.94, 0.02], [0.24, 0.95, 0.022], [0.5, 0.97, 0.016]];
const DOTS = [[0.09, 0.19], [0.22, 0.12], [0.34, 0.1], [0.46, 0.13], [0.63, 0.06], [0.77, 0.16], [0.86, 0.08], [0.98, 0.14], [0.03, 0.46], [0.1, 0.74], [0.93, 0.58], [0.98, 0.86], [0.16, 0.86], [0.66, 0.94], [0.37, 0.93]];

export class ToyScene extends SpaceScene {
  // theme: một mục trong themes.js. planets: [tên trong bộ đồ chơi, ngang, dọc, bán kính theo chiều cao, độ nghiêng].
  // clear: những vùng [trái, trên, phải, dưới] có chữ, sao phải tránh ra.
  constructor({ theme, planets = [], clear = [], light, ...opts }) {
    super({ particleCount: 0, ...opts });
    this.theme = theme;
    this.planets = planets;
    this.clear = clear;
    this.light = createLight({ ...light, ...theme.light });
    this.dragon = new ToyDragon(this.light);
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.kit = new ToyKit(theme.kit);
    this.puffs = [];
    this.quality = new QualityMeter(Number(sessionStorage.getItem(QUALITY_KEY)) || 0);
    this._parallax = new THREE.Vector2();
    // Nền CSS cùng màu để không chớp trong lúc cảnh đang nạp.
    document.body.style.background = `linear-gradient(${theme.sky.join(",")})`;
  }

  _initThree() {
    super._initThree();
    this.scene.fog = null;
    this.renderer.toneMapping = THREE.NoToneMapping; // giữ đúng màu đã chọn
    this.composer.removePass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this._applyQuality();
    this.material = vinyl(this.light);
    this.matte = vinyl(this.light, { gloss: 0.3 }); // mặt phẳng lớn: bớt bóng để không loá
    this._buildSky();
  }

  _createParticles() {} // sao đồ chơi thay cho hạt

  // Trời, hành tinh và sao gắn vào camera, nên luôn nằm đúng chỗ trên màn hình.
  _buildSky() {
    const c = Object.assign(document.createElement("canvas"), { width: 4, height: 256 }), g = c.getContext("2d"), ramp = g.createLinearGradient(0, 0, 0, 256);
    this.theme.sky.forEach((color, i) => ramp.addColorStop(i, color));
    g.fillStyle = ramp;
    g.fillRect(0, 0, 4, 256);
    this.scene.background = new THREE.CanvasTexture(c);
    this.scene.background.colorSpace = THREE.SRGBColorSpace;
    this.sky = new THREE.Group();
    this.camera.far = 2000;
    this.camera.add(this.sky);
    this.scene.add(this.camera);
    const star = vinyl(this.light, { glow: 0x3a2600 }), dot = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const add = (name, material, x, y, size, tilt, spin) => {
      const mesh = new THREE.Mesh(this.kit.get(name), material);
      mesh.userData = { x, y, size, tilt, spin };
      mesh.rotation.set(tilt, 0, tilt * 0.6);
      this.sky.add(mesh);
    };
    for (const [name, x, y, size, tilt = 0.3] of this.planets) add(name, this.material, x, y, size, tilt, 0.12);
    const free = ([x, y]) => !this.clear.some(([l, t, r, b]) => x > l && x < r && y > t && y < b);
    for (const [i, [x, y, size]] of STARS.filter(free).entries()) add("Star", star, x, y, size / 0.3, 0.2 * Math.sin(i * 4), 0);
    for (const [i, [x, y]] of DOTS.entries()) add("Ball", dot, x, y, i % 3 ? 0.0028 : 0.0045, 0, 0);
  }

  _layoutSky() {
    const h = 2 * SKY_DEPTH * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), w = h * this.camera.aspect;
    // Màn chơi dời khung nhìn khỏi giữa màn hình, trời phải dời ngược lại.
    const v = this.camera.view, dx = v?.enabled ? v.offsetX / v.fullWidth : 0, dy = v?.enabled ? v.offsetY / v.fullHeight : 0;
    for (const { position, scale, userData: s } of this.sky.children) {
      position.set((s.x + dx - 0.5) * w, (0.5 - s.y - dy) * h, -SKY_DEPTH);
      scale.setScalar(s.size * h);
    }
  }

  // Thả một món đồ chơi vào cảnh.
  _put(name, [x, y, z], size, turn = 0, parent = this.scene, kit = this.kit) {
    const mesh = new THREE.Mesh(kit.get(name), this.material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.scale.setScalar(size);
    parent.add(mesh);
    return mesh;
  }

  _applyQuality() {
    const { ratio, samples } = LEVELS[this.quality.level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.CONFIG.pixelRatioCap, ratio));
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    for (const target of [this.composer.renderTarget1, this.composer.renderTarget2]) { target.samples = samples; target.dispose(); }
  }

  _addLights() {} // chất liệu tự tính ánh sáng

  _loadModel() {
    this.activeModel = this.dragon.root;
    this.activeModel.scale.setScalar(this.modelSize / HEIGHT);
    this.activeModel.position.y = this.modelY;
    this.modelGroup.add(this.activeModel);
  }

  _animateModel() {} // mỗi cảnh tự đặt vị trí và tư thế cho rồng

  _onResize() {
    super._onResize();
    if (this.sky) this._layoutSky();
  }

  // Tung một chùm hạt (bụi, sao). Mỗi hạt phồng lên rồi teo mất.
  burst(position, { count = 8, color = 0xfff0d0, geometry, size = 1, speed = 10, up = 6, gravity = 14, life = 0.7, glow } = {}) {
    if (this.calm) return;
    const material = vinyl(this.light, { color, painted: !!geometry, glow });
    const group = { material, left: count };
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random() * 0.8) / count) * Math.PI * 2, v = speed * (0.55 + Math.random() * 0.6);
      const mesh = new THREE.Mesh(geometry ?? this.kit.get("Ball"), material);
      mesh.position.copy(position);
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      mesh.scale.setScalar(0.001);
      this.scene.add(mesh);
      this.puffs.push({ mesh, group, t: 0, life: life * (0.75 + Math.random() * 0.5), size: size * (0.6 + Math.random() * 0.7), gravity, spin: (Math.random() - 0.5) * 9,
        velocity: new THREE.Vector3(Math.cos(a) * v, up * (0.5 + Math.random() * 0.8), Math.sin(a) * v) });
    }
  }

  _updatePuffs(dt) {
    this.puffs = this.puffs.filter((f) => {
      f.t += dt;
      const p = f.t / f.life;
      if (p >= 1) { this.scene.remove(f.mesh); if (--f.group.left === 0) f.group.material.dispose(); return false; }
      f.velocity.multiplyScalar(Math.exp(-2.2 * dt));
      f.velocity.y -= f.gravity * dt;
      f.mesh.position.addScaledVector(f.velocity, dt);
      f.mesh.rotation.z += f.spin * dt;
      f.mesh.scale.setScalar(f.size * easeOut(clamp01(p * 4)) * (1 - p ** 2.5));
      return true;
    });
  }

  // Trời trôi rất nhẹ theo tay, tạo cảm giác có chiều sâu.
  _driftSky(dt) {
    if (this.calm) return;
    const hand = this.getHandState(), seen = !!hand?.isHandDetected, k = follow(3, dt);
    this._parallax.x += ((seen ? hand.cursorX / window.innerWidth - 0.5 : 0) - this._parallax.x) * k;
    this._parallax.y += ((seen ? 0.5 - hand.cursorY / window.innerHeight : 0) - this._parallax.y) * k;
    this.sky.position.set(-this._parallax.x * 16, -this._parallax.y * 12, 0);
    const t = this.light.uTime.value;
    for (const [i, m] of this.sky.children.entries()) {
      const { tilt, spin } = m.userData;
      if (spin) m.rotation.y = t * spin;
      else m.rotation.set(tilt, 0.5 * Math.sin(t * 0.9 + i * 1.9), 0.3 * Math.sin(t * 0.6 + i));
    }
  }

  _postUpdate(dt) {
    const now = performance.now();
    if (this._lastFrame && this.quality.frame(now - this._lastFrame)) {
      sessionStorage.setItem(QUALITY_KEY, this.quality.level);
      this._applyQuality();
    }
    this._lastFrame = now;
    this.light.uTime.value += this.calm ? 0 : dt;
    this._updatePuffs(dt);
    this._driftSky(dt);
  }
}
