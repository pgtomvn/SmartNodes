// js/toyScene.js
// Phần chung của trang chủ và Code Blocks: nền vẽ tay, bộ đồ vật, rồng con và hạt bụi.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SpaceScene } from "./spaceScene.js";
import { HEIGHT, ToyDragon } from "./toyDragon.js";
import { createLight, paint } from "./paint.js";
import { clamp01, easeOut } from "./motion.js";
import { LEVELS, QualityMeter } from "./quality.js";

const QUALITY_KEY = "smartnodes_quality"; // nhớ trong phiên, để sang trang khác không phải đo lại
const SKY_ASPECT = 1920 / 1080;

export class ToyScene extends SpaceScene {
  constructor(opts = {}) {
    super({
      background: 0x9fdccb, starColors: ["#ffffff", "#ffd166", "#8ff5ee", "#ffc0d4"],
      bloomStrength: 0.18, bloomRadius: 0.7, bloomThreshold: 1.1, // chỉ vật tự phát sáng mới loé
      ...opts,
    });
    this.light = createLight(opts.light);
    this.skyUrl = opts.sky ?? "assets/ui/space.webp";
    this.strokeScale = opts.strokeScale ?? 0.05;
    this.dragon = new ToyDragon(this.light, opts.dragonStroke ?? this.strokeScale);
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.kit = this._shapes("kit", ...[opts.place ?? []].flat()); // bộ đồ vật chung và những file riêng của cảnh
    this.lanterns = [];
    this.puffs = [];
    this.quality = new QualityMeter(Number(sessionStorage.getItem(QUALITY_KEY)) || 0);
    this._parallax = new THREE.Vector2();
  }

  async _shapes(...files) {
    const loaded = await Promise.all(files.map((f) => new GLTFLoader().loadAsync(`assets/models/${f}.glb`)));
    return Object.fromEntries(loaded.flatMap(({ scene }) => scene.children.map((n) => [n.name, n.geometry])));
  }

  _initThree() {
    super._initThree();
    this.scene.fog = null;
    this.renderer.toneMapping = THREE.NoToneMapping; // giữ đúng màu đã vẽ
    this._applyQuality();
    this.material = paint(this.light, { scale: this.strokeScale });
    this.plant = paint(this.light, { scale: this.strokeScale, wind: this.calm ? 0.0001 : 0.05 });
    new THREE.TextureLoader().load(this.skyUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      this.scene.background = texture;
      this._fitBackdrop();
    });
  }

  // Thả một vật trong bộ đồ vào cảnh. Cỏ và lá dùng chất liệu có gió.
  _put(kit, name, [x, y, z], size, turn = 0, parent = this.scene) {
    const mesh = new THREE.Mesh(kit[name], /Grass|Fern|Leaves|Bush|Flower/.test(name) ? this.plant : this.material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.scale.setScalar(size);
    parent.add(mesh);
    return mesh;
  }

  // Đèn lồng treo, đung đưa quanh móc. point: vị trí móc.
  _lantern(kit, point, size, parent = this.scene) {
    const hook = this._put(kit, "Lantern", point, size, 0.4, parent);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.172, 24, 18), paint(this.light, { color: 0xffd06a, painted: false, glow: 0x7a4a08, scale: 0.09 }));
    core.position.y = -0.42;
    hook.add(core);
    this.lanterns.push(hook);
  }

  _applyQuality() {
    const { ratio, samples, bloom } = LEVELS[this.quality.level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.CONFIG.pixelRatioCap, ratio));
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.bloomPass.enabled = bloom;
    for (const target of [this.composer.renderTarget1, this.composer.renderTarget2]) { target.samples = samples; target.dispose(); }
  }

  _addLights() {} // chất liệu vẽ tay tự tính ánh sáng

  _loadModel() {
    this.activeModel = this.dragon.root;
    this.activeModel.scale.setScalar(this.modelSize / HEIGHT);
    this.activeModel.position.y = this.modelY;
    this.modelGroup.add(this.activeModel);
  }

  _animateModel() {} // mỗi cảnh tự đặt vị trí và tư thế cho rồng

  // Phủ kín cửa sổ mà không méo hình. Chừa lề 2% để nền trôi nhẹ khi di chuyển tay.
  _fitBackdrop() {
    const texture = this.scene.background;
    if (!texture?.isTexture) return;
    const ratio = window.innerWidth / window.innerHeight / SKY_ASPECT;
    texture.repeat.set(Math.min(1, ratio) * 0.96, Math.min(1, 1 / ratio) * 0.96);
    texture.offset.set((1 - texture.repeat.x) / 2 + this._parallax.x * 0.02, (1 - texture.repeat.y) / 2 + this._parallax.y * 0.02);
  }

  _onResize() {
    super._onResize();
    if (this.scene) this._fitBackdrop();
  }

  // Tung một chùm hạt vẽ tay (bụi, sao). Mỗi hạt phồng lên rồi teo mất.
  burst(position, { count = 8, color = 0xfff0d0, geometry, size = 1, speed = 10, up = 6, gravity = 14, life = 0.7, glow } = {}) {
    if (this.calm) return;
    this._ball ??= new THREE.IcosahedronGeometry(1, 2);
    const material = paint(this.light, { color, painted: !!geometry, scale: 0.12, glow });
    const group = { material, left: count };
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random() * 0.8) / count) * Math.PI * 2, v = speed * (0.55 + Math.random() * 0.6);
      const mesh = new THREE.Mesh(geometry ?? this._ball, material);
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

  _postUpdate(dt) {
    const now = performance.now();
    if (this._lastFrame && this.quality.frame(now - this._lastFrame)) {
      sessionStorage.setItem(QUALITY_KEY, this.quality.level);
      this._applyQuality();
    }
    this._lastFrame = now;
    this._updatePuffs(dt);
    const t = (this.light.uTime.value += this.calm ? 0 : dt);
    for (const [i, l] of this.lanterns.entries()) l.rotation.set(0.05 * Math.sin(t * 0.95 + i * 2), 0.4, 0.085 * Math.sin(t * 1.25 + i * 1.7));
  }
}
