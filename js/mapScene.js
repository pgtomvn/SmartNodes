// js/mapScene.js
// Bản đồ: mỗi chương là một hành tinh đồ chơi, mỗi màn là một phiến đá. Rồng đứng ở màn đang chơi.
// Vị trí phiến đá được chiếu ra màn hình để đặt nút bấm đúng chỗ.
import * as THREE from "three";
import { ToyScene } from "./toyScene.js";
import { shadowBlob, vinyl } from "./vinyl.js";
import { ToyKit } from "./toyKit.js";
import { THEMES } from "./themes.js";
import { Spring, clamp01, easeOut } from "./motion.js";

const VIEW = 100, FAR = 260; // cao 100 đơn vị nhìn thấy tại mặt phẳng z = 0
const TILT = 0.62;
const STONES = [[-0.68, 0.3], [-0.24, -0.16], [0.22, 0.34], [0.66, -0.08]];
// Vị trí theo tỉ lệ màn hình và đồ trang trí: [tên, x, z, cỡ, xoay].
const ISLES = [
  { id: "meadow", at: [0.19, 0.67], props: [["Tree", -0.45, -0.62, 0.55, 0], ["Tree2", 0.5, -0.62, 0.55, 1], ["Rocket", 0.02, -0.7, 0.62, 0.3], ["Flower", -0.78, -0.22, 0.32, 0], ["Flower", 0.0, 0.74, 0.3, 2], ["Bush", 0.5, 0.62, 0.24, 3]] },
  { id: "hill", at: [0.405, 0.35], props: [["Snail", 0.22, -0.62, 0.62, 0.2], ["Tree2", -0.55, -0.55, 0.5, 1], ["Tree", 0.78, -0.4, 0.42, 2], ["Bush", -0.32, 0.72, 0.24, 0], ["Rock1", 0.06, 0.8, 0.22, 1]] },
  { id: "forest", at: [0.62, 0.67], props: [["Mushroom", -0.45, -0.55, 0.7, 0], ["Mushroom", -0.78, -0.24, 0.36, 1], ["Cone", 0.12, -0.72, 0.5, 2], ["Mushroom", 0.55, -0.58, 0.5, 2], ["Lamp", 0.88, -0.32, 0.42, 0], ["Mushroom", 0.0, 0.76, 0.24, 3]] },
  { id: "night", at: [0.835, 0.35], props: [["Crystal", -0.45, -0.55, 0.78, 0], ["Crystal", 0.55, -0.55, 0.66, 1], ["Wall", 0.05, -0.7, 0.55, 1], ["Lamp", -0.82, -0.18, 0.4, 2], ["Crystal", 0.0, 0.74, 0.32, 3]] },
  { id: "mystery", at: [0.1, 0.28], small: true, props: [["Mushroom", 0.52, -0.42, 0.55, 0], ["Star", 0, -0.62, 1.05, 0], ["Tree", -0.6, -0.35, 0.62, 1]] },
];

export class MapScene extends ToyScene {
  // here: khoá màn rồng đang đứng. onPlace: nhận vị trí màn hình của các phiến đá và tên đảo.
  constructor({ here, onPlace, ...opts }) {
    super({ theme: THEMES.space, clear: [[0, 0, 0.17, 0.5], [0.3, 0, 0.7, 0.13], [0.88, 0, 1, 0.14], [0.08, 0.8, 0.8, 0.97]], planets: [["Planet", 0.41, 0.8, 0.055, 0.4], ["Moon", 0.62, 0.17, 0.04], ["Planet2", 0.03, 0.55, 0.05, 0.2]], ...opts });
    Object.assign(this, { here, onPlace });
    this.age = 0;
    this.yaw = new Spring(0, { frequency: 1.4, damping: 0.7 });
  }

  _initThree() {
    super._initThree();
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(VIEW / 2 / FAR));
    this.camera.position.z = FAR;
    this.isles = ISLES.map(() => { const g = new THREE.Group(); g.rotation.x = TILT; this.scene.add(g); return g; });
  }

  _build() {
    for (const [i, { id, props, small }] of ISLES.entries()) {
      const g = this.isles[i], theme = THEMES[id], kit = new ToyKit(theme.kit), put = (name, x, z, size, turn = 0) => this._put(name, [x, 0, z], size, turn, g, kit);
      for (const [name, color, gloss] of [["Disc", theme.disc, 0.3], ["Rim", theme.rim, 1]]) put(name, 0, 0, 1).material = vinyl(this.light, { color, gloss });
      for (const [name, x, z, size, turn] of props) {
        const mesh = put(name, x, z, size, turn);
        if (name === "Star") { mesh.position.y = 0.4; this.spinner = mesh; }
        const s = shadowBlob(size * 0.95, 0.4);
        s.position.set(x + size * 0.08, 0.012, z);
        g.add(s);
      }
      for (const [x, z] of small ? [[0, 0.3]] : STONES) {
        put("Stone", x, z, small ? 0.62 : 0.42);
        const s = shadowBlob(small ? 0.75 : 0.5, 0.5);
        s.position.set(x + 0.02, 0.01, z + 0.03);
        g.add(s);
      }
    }
    // Rồng đứng cạnh phiến đá của màn đang chơi.
    const [chapter, level] = this.here.split("-").map(Number), [x, z] = STONES[level - 1];
    this.home = this.isles[chapter - 1];
    this.activeModel.scale.setScalar(0.33);
    this.activeModel.position.set(x + (level === 4 ? -0.24 : 0.24), 0.01, z + (level === 3 ? 0.24 : -0.2));
    this.activeModel.rotation.x = -TILT * 0.8; // đứng thẳng dù mặt đảo nghiêng
    this.home.add(this.activeModel);
    const shade = shadowBlob(0.42, 0.45);
    shade.position.copy(this.activeModel.position).setY(0.015);
    this.home.add(shade);
    // Những viên sỏi sáng nối các đảo với nhau.
    this.path = [];
    const dot = new THREE.Mesh(this.kit.get("Ball"), vinyl(this.light, { painted: false, gloss: 0.6 }));
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const m = dot.clone(); this.scene.add(m); this.path.push({ m, i, k }); }
  }

  _loadModel() { super._loadModel(); this._build(); }

  _layout() {
    const width = VIEW * this.camera.aspect;
    this.radius = Math.min(width * 0.148, 24.5);
    for (const [i, g] of this.isles.entries()) {
      const [fx, fy] = ISLES[i].at;
      g.userData = { x: (fx - 0.5) * width, y: (0.5 - fy) * VIEW };
      g.position.set(g.userData.x, g.userData.y, 0);
      g.scale.setScalar(this.radius * (ISLES[i].small ? 0.52 : 1));
    }
    for (const { m, i, k } of this.path ?? []) {
      // Rải đều trong khoảng trống giữa hai mép đảo.
      const a = this.isles[i].position, b = this.isles[i + 1].position, rx = this.radius * 1.12, ry = rx * Math.sin(TILT);
      const edge = Math.min(0.46, 1 / Math.hypot((b.x - a.x) / rx, (b.y - a.y) / ry));
      m.position.lerpVectors(a, b, edge + (1 - 2 * edge) * (k / 2)).setZ(4);
      m.scale.setScalar(this.radius * 0.038);
    }
    if (!this.path) return;
    const screen = (v) => { const p = v.project(this.camera); return { x: (p.x + 1) / 2 * window.innerWidth, y: (1 - p.y) / 2 * window.innerHeight }; };
    this.camera.updateMatrixWorld();
    this.onPlace(ISLES.map(({ small }, i) => ({
      stones: (small ? [[0, 0.3]] : STONES).map((_, k) => screen(this._stone(i, k))),
      name: screen(this._point(i, 0, small ? -0.42 : -0.3, 1.0)),
    })));
  }

  _point(i, x, y, z) { const g = this.isles[i]; g.updateMatrixWorld(); return new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld); }
  _stone(i, k) { const [x, z] = ISLES[i].small ? [0, 0.3] : STONES[k]; return this._point(i, x, 0.1, z); }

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
