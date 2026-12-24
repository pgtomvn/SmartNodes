// js/mapScene.js
// Bản đồ: mỗi chương là một hòn đảo bay, mỗi màn là một phiến đá. Rồng đứng ở màn đang chơi.
// Vị trí phiến đá được chiếu ra màn hình để đặt nút bấm đúng chỗ.
import * as THREE from "three";
import { ToyScene } from "./toyScene.js";
import { paint, pollen, shadowBlob } from "./paint.js";
import { Spring, clamp01, easeOut } from "./motion.js";

const VIEW = 100, FAR = 260; // cao 100 đơn vị nhìn thấy tại mặt phẳng z = 0
const TILT = 0.62;
const STONES = [[-0.68, 0.3], [-0.24, -0.16], [0.22, 0.34], [0.66, -0.08]];
// Vị trí theo tỉ lệ màn hình, màu ngả của đảo, và đồ trang trí: [tên, x, z, cỡ, xoay].
const ISLES = [
  { at: [0.2, 0.635], tint: 0xffffff, props: [["Bush", -0.35, -0.62, 0.5, 0], ["Bush", 0.55, -0.62, 0.42, 1], ["Flower", -0.75, -0.2, 0.4, 0], ["Flower", 0.02, 0.72, 0.36, 2], ["Grass", 0.3, -0.7, 0.3, 1], ["Flower", 0.5, 0.55, 0.34, 3], ["Rock1", 0.1, -0.68, 0.26, 2]] },
  { at: [0.41, 0.36], tint: 0xffe2ad, props: [["Snail", 0.28, -0.6, 0.55, 0.3], ["Stump", -0.55, -0.55, 0.34, 1], ["Bush", 0.78, -0.42, 0.36, 2], ["Grass", -0.1, -0.7, 0.3, 0], ["Grass", -0.3, 0.7, 0.28, 3], ["Rock3", 0.48, 0.6, 0.22, 1]] },
  { at: [0.62, 0.635], tint: 0xdccdff, props: [["Mushroom", -0.42, -0.55, 0.62, 0], ["Mushroom", -0.7, -0.3, 0.36, 1], ["Mushroom", 0.42, -0.62, 0.48, 2], ["Fern", 0.05, -0.68, 0.34, 0], ["Fern", 0.8, 0.3, 0.26, 2], ["Mushroom", 0.0, 0.74, 0.22, 3]], lantern: [0.86, -0.38] },
  { at: [0.83, 0.36], tint: 0xb4c4ff, props: [["Crystal", -0.4, -0.55, 0.66, 0], ["Crystal", 0.5, -0.55, 0.56, 1], ["Wall", 0.05, -0.68, 0.42, 1], ["Rock2", -0.74, -0.2, 0.26, 2], ["Crystal", 0.0, 0.72, 0.28, 3]] },
  { at: [0.1, 0.28], tint: 0xffd3e2, small: true, props: [["Stump", 0.5, -0.4, 0.4, 0], ["Star", 0, -0.62, 0.85, 0], ["Bush", -0.6, -0.35, 0.5, 1]] },
];

export class MapScene extends ToyScene {
  // here: khoá màn rồng đang đứng. onPlace: nhận vị trí màn hình của các phiến đá và tên đảo.
  constructor({ here, onPlace, ...opts }) {
    super({ particleCount: 90, particleRadius: [60, 150], strokeScale: 0.045, dragonStroke: 0.07, place: "world", light: { dapple: 0.2, dappleScale: 0.01 }, ...opts });
    Object.assign(this, { here, onPlace });
    this.age = 0;
    this.yaw = new Spring(0, { frequency: 1.4, damping: 0.7 });
  }

  _initThree() {
    super._initThree();
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(VIEW / 2 / FAR));
    this.camera.position.z = FAR;
    this.tinted = ISLES.map(({ tint }) => ({ solid: paint(this.light, { color: tint, scale: this.strokeScale }), plant: paint(this.light, { color: tint, scale: this.strokeScale, wind: this.calm ? 0.0001 : 0.05 }) }));
    this.isles = ISLES.map(() => { const g = new THREE.Group(); g.rotation.x = TILT; this.scene.add(g); return g; });
    this.kit.then((kit) => this._build(kit));
  }

  _createParticles() {
    super._createParticles();
    for (const a of [this.positions, this.originalPositions]) for (let i = 2; i < a.length; i += 3) a[i] = -60 - Math.abs(a[i]);
  }

  _build(kit) {
    for (const [i, { props, small, lantern }] of ISLES.entries()) {
      const g = this.isles[i], put = (name, x, z, size, turn = 0) => {
        const mesh = this._put(kit, name, [x, 0, z], size, turn, g);
        mesh.material = mesh.material === this.plant ? this.tinted[i].plant : this.tinted[i].solid;
        return mesh;
      };
      put("Isle", 0, 0, 1);
      for (const [name, x, z, size, turn] of props) {
        const mesh = put(name, x, z, size, turn);
        if (name === "Star") { mesh.position.y = 0.42; mesh.material = paint(this.light, { scale: 0.07, glow: 0x6a4408 }); this.spinner = mesh; }
        else { const s = shadowBlob(size * 0.95, 0.32); s.position.set(x, 0.03, z); g.add(s); }
      }
      for (const [x, z] of small ? [[0, 0.3]] : STONES) { const s = put("Stone", x, z, small ? 0.62 : 0.4, x * 5); s.position.y = 0.02; s.material = this.material; }
      if (lantern) { const [x, z] = lantern, s = 0.62; this._put(kit, "Post", [x, 0, z], s, Math.PI, g); this._lantern(kit, [x - 0.44 * s, 1.6 * s, z], 0.66, g); }
    }
    // Rồng đứng cạnh phiến đá của màn đang chơi.
    const [chapter, level] = this.here.split("-").map(Number), [x, z] = STONES[level - 1];
    this.home = this.isles[chapter - 1];
    this.activeModel.scale.setScalar(0.36);
    this.activeModel.position.set(x + (level === 4 ? -0.25 : 0.24), 0.02, z - 0.2);
    this.activeModel.rotation.x = -TILT * 0.8; // đứng thẳng dù mặt đảo nghiêng
    this.home.add(this.activeModel);
    const shade = shadowBlob(0.42, 0.45);
    shade.position.copy(this.activeModel.position).setY(0.04);
    this.home.add(shade);
    // Những viên sỏi sáng nối các đảo với nhau.
    this.path = [];
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), paint(this.light, { color: 0xfff3da, painted: false, scale: 0.1, glow: 0x2a2010 }));
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const m = dot.clone(); this.scene.add(m); this.path.push({ m, i, k }); }
    const dust = pollen(this.light, 40, [VIEW * 2, VIEW, 20], 1.1);
    this.scene.add(dust);
    this._layout();
  }

  _loadModel() { super._loadModel(); this.modelGroup.scale.setScalar(1); }

  _layout() {
    const width = VIEW * this.camera.aspect;
    this.radius = Math.min(width * 0.165, 27);
    for (const [i, g] of this.isles.entries()) {
      const [fx, fy] = ISLES[i].at;
      g.userData = { x: (fx - 0.5) * width, y: (0.5 - fy) * VIEW };
      g.position.set(g.userData.x, g.userData.y, 0);
      g.scale.setScalar(this.radius * (ISLES[i].small ? 0.52 : 1));
    }
    for (const { m, i, k } of this.path ?? []) {
      const from = this._point(i, 0.98, 0, 0), to = this._point(i + 1, -0.98, 0, 0), t = (k + 0.5) / 4;
      m.position.lerpVectors(from, to, t).setZ(16);
      m.position.y += Math.sin(t * Math.PI) * 5;
      m.scale.setScalar(this.radius * 0.1);
    }
    if (!this.path) return;
    const screen = (v) => { const p = v.project(this.camera); return { x: (p.x + 1) / 2 * window.innerWidth, y: (1 - p.y) / 2 * window.innerHeight }; };
    this.camera.updateMatrixWorld();
    this.onPlace(ISLES.map(({ small }, i) => ({
      stones: (small ? [[0, 0.3]] : STONES).map((_, k) => screen(this._stone(i, k))),
      name: screen(this._point(i, 0, small ? -0.5 : -0.4, 1.0)),
    })));
  }

  _point(i, x, y, z) { const g = this.isles[i]; g.updateMatrixWorld(); return new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld); }
  _stone(i, k) { const [x, z] = ISLES[i].small ? [0, 0.3] : STONES[k]; return this._point(i, x, 0.06, z); }

  _onResize() {
    super._onResize();
    if (this.isles) this._layout();
  }

  _postUpdate(dt) {
    super._postUpdate(dt);
    this.age += dt;
    const hand = this.getHandState(), seen = !!hand?.isHandDetected;
    // Đảo chỉ nghiêng rất nhẹ, không trôi, để phiến đá luôn nằm đúng dưới nút bấm.
    for (const [i, g] of this.isles.entries()) {
      const p = this.calm ? 1 : easeOut(clamp01((this.age - i * 0.1) / 0.8));
      g.position.y = g.userData.y - (1 - p) * 60;
      if (!this.calm) g.rotation.z = 0.012 * Math.sin(this.time * 1.1 + i * 1.7);
    }
    if (this.spinner && !this.calm) this.spinner.rotation.y = 0.5 * Math.sin(this.time * 2);
    this.yaw.target = seen ? THREE.MathUtils.clamp((hand.cursorX / window.innerWidth - 0.5) * 1.4, -0.8, 0.8) : 0;
    this.activeModel.rotation.y = this.yaw.update(dt);
    this.dragon.update(dt, { action: seen && this.age < 5 ? "wave" : null, turn: this.yaw.velocity });
  }
}
