// js/codeScene.js
// Vẽ sân chơi và diễn lại từng bước mà programEngine tính ra. Không tự quyết định luật chơi.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ToyScene } from "./toyScene.js";
import { halo, paint, pollen, shadowBlob } from "./paint.js";
import { Spring, clamp01, easeInOut, easeOut, follow } from "./motion.js";
import { DELTA, startState } from "./programEngine.js";
import { THEMES } from "./themes.js";

const CELL = 15;
const FLOOR_Y = -10;
const HOP = { time: 0.5, crouch: 0.2, land: 0.82 }; // giây; phần nhún lấy đà; lúc chạm đất

const settle = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // vọt quá một chút rồi về 1

export class CodeScene extends ToyScene {
  // viewport: phần tử HTML mà sân chơi phải nằm gọn bên trong.
  constructor({ level, viewport, ...opts }) {
    const theme = THEMES[level.chapter.id];
    super({ particleCount: 600, particleRadius: [260, 460], modelSize: CELL * 1.12, modelY: FLOOR_Y, pixelRatioCap: 1.25, strokeScale: 0.042, dragonStroke: 0.075, place: ["clearing", "world"], sky: theme.sky,
      light: { sun: [0.5, 0.78, -0.4], fogRange: [170, 520], dapple: 0.4, ...theme.light }, // camera ở phía -Z nên nắng chiếu từ phía đó
      ...opts });
    this.level = level;
    this.arenaIndex = 0;
    // Khung chung đủ chỗ cho mọi con đường của màn, nên camera và bãi cỏ không phải dựng lại khi đổi đường.
    this.size = { x: Math.max(...level.arenas.map((a) => a.bounds.maxX + 1)), z: Math.max(...level.arenas.map((a) => a.bounds.maxZ + 1)) };
    this.viewport = viewport;
    this.stepSize = CELL;
    this.floorY = FLOOR_Y;
    this.targetPosition = new THREE.Vector3();
    this.targetRotation = 0;
    this.effect = null;   // { type, t, duration }: động tác tại chỗ, tự hết
    this.hop = null;      // { from, to, t, bump }: đang nhảy sang ô khác
    this.shots = [];
    this.pieces = [];     // các mảnh sân đang bay vào vị trí
    this.age = this.arenaAge = 0;
    this._focus = new Spring(0, { frequency: 0.55, damping: 1 }); // 1: camera ở sát rồng, lúc ăn mừng
    this._base = new THREE.Vector3();
    this._yaw = new Spring(0, { frequency: 2.6, damping: 0.72 });
    this._scan = 0;
  }

  get arena() { return this.level.arenas[this.arenaIndex]; }

  _initThree() {
    super._initThree();
    this.goalMesh = new THREE.Group();
    this.shadow = shadowBlob(CELL * 1.05, 0.5);
    this.scanMesh = new THREE.Mesh(new RoundedBoxGeometry(CELL * 0.9, 0.5, CELL * 0.9, 3, 0.25), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    this.scene.add(this.goalMesh, this.shadow, this.scanMesh);
    this.baseMaterial = paint(this.light, { color: 0xc99a6c, painted: false, scale: 0.03 });
    this.starMaterial = paint(this.light, { scale: 0.07, glow: 0x6a4408 });
    this.gemMaterial = paint(this.light, { scale: 0.08, glow: 0x0c3a3a, stroke: 0.25 });
    this.wallMaterial = paint(this.light, { scale: 0.05, glow: 0x3a1030, stroke: 0.3 });
    this.trailMaterial = new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.95 });
    this.reset();
    this.ready = this.kit.then((kit) => {
      this.shapes = kit;
      this.starGeometry = kit.Star;
      this._buildClearing(kit, this.size.x * CELL, this.size.z * CELL);
      this._buildArena(kit);
    });
  }

  // Sân nhỏ hơn khung chung thì nằm giữa khung.
  _at(x, z, y = FLOOR_Y) {
    const b = this.arena.bounds;
    return new THREE.Vector3((x + (this.size.x - 1 - b.maxX) / 2) * CELL, y, (z + (this.size.z - 1 - b.maxZ) / 2) * CELL);
  }

  _buildArena(kit) {
    const { tiles, rocks, crystals, gems, start, goal } = this.arena;
    const cell = (key) => key.split(",").map(Number);
    const group = (this.arenaGroup = new THREE.Group());
    this.scene.add(group);
    this.arenaAge = 0;
    this.pieces = [];
    // Mỗi mảnh trồi lên lần lượt, lan ra từ ô xuất phát.
    const add = (object, x, z, extra = 0, y = 0, parent = group) => {
      if (parent === group) object.position.copy(this._at(x, z, FLOOR_Y + y));
      parent.add(object);
      this.pieces.push({ object, scale: object.scale.clone(), y: object.position.y, delay: 0.1 + 0.06 * Math.hypot(x - start.x, z - start.z) + extra });
      return object;
    };
    const model = (name, size = CELL) => this._put(kit, name, [0, 0, 0], size, 0, group);

    const block = (this._block ??= new RoundedBoxGeometry(CELL * 1.03, 5, CELL * 1.03, 3, 1.6));
    for (const [i, key] of [...tiles].entries()) {
      const [x, z] = cell(key), tile = model((x + z) & 1 ? "TileA" : "TileB");
      add(new THREE.Mesh(block, this.baseMaterial), x, z, 0, -3.9);
      tile.rotation.y = ((x * 7 + z * 13) % 4) * (Math.PI / 2);
      add(tile, x, z);
      if (!rocks.has(key)) continue;
      const rock = model(`Rock${(i % 3) + 1}`, CELL * 0.98);
      rock.rotation.y = i * 1.7;
      add(rock, x, z, 0.4);
      add(shadowBlob(CELL * 1.25, 0.42), x, z, 0.45, 0.12);
    }

    this.walls = new Map([...crystals].map((key, i) => {
      const [x, z] = cell(key), mesh = model("Wall", CELL * 0.98);
      mesh.material = this.wallMaterial;
      mesh.rotation.y = i * 2.1;
      add(shadowBlob(CELL * 1.2, 0.4), x, z, 0.45, 0.12);
      return [key, { mesh: add(mesh, x, z, 0.4), gone: 0, full: CELL * 0.98 }];
    }));
    this.gems = new Map([...gems].map((key) => {
      const [x, z] = cell(key), mesh = model("Gem", CELL * 0.95), glow = halo(1.9, 0x7ff5ea, { strength: 0.3 });
      mesh.material = this.gemMaterial;
      mesh.add(glow);
      add(shadowBlob(CELL * 0.55, 0.35), x, z, 0.4, 0.12);
      return [key, { mesh: add(mesh, x, z, 0.5, CELL * 0.45), gone: 0, full: CELL * 0.95 }];
    }));

    const pad = model("Pad");
    pad.rotation.y = (start.dir * Math.PI) / 2;
    add(pad, start.x, start.z, 0.3);
    const [gx, gz] = cell(goal);
    add(model("Shrine"), gx, gz, 0.4);

    // Ngôi sao đích và quầng sáng quanh nó.
    this.goalMesh.clear();
    this.goalMesh.position.copy(this._at(gx, gz));
    this.star = new THREE.Mesh(kit.Star, this.starMaterial);
    this.star.scale.setScalar(CELL * 1.02);
    this.star.position.y = CELL * 0.62;
    this.star.rotation.set(-0.7, Math.PI, 0, "YXZ"); // ngửa mặt lên phía camera
    add(this.star, gx, gz, 0.6, 0, this.goalMesh);
    this.halo = halo(CELL * 2.4, 0xffc860, { rays: 0.4, strength: 0.42 });
    this.halo.position.y = CELL * 0.62;
    this.goalMesh.add(this.halo);
    this._sync(startState(this.arena));
  }

  // Đổi sang con đường khác của cùng màn: sân cũ lặn xuống, sân mới trồi lên.
  async showArena(index) {
    if (index === this.arenaIndex && !this._sinking) return this.reset();
    await this.ready;
    const token = (this._sinking = {});
    if (!this.calm) await new Promise((r) => setTimeout(r, 380));
    if (this._sinking !== token) return;
    this._sinking = null;
    this.scene.remove(this.arenaGroup);
    this.arenaGroup.traverse((o) => { if (o.material?.isShaderMaterial && ![this.material, this.plant, this.baseMaterial, this.gemMaterial, this.wallMaterial].includes(o.material)) o.material.dispose(); });
    this.arenaIndex = index;
    this._buildArena(this.shapes);
    this.reset();
  }

  // Tinh thể đã nhặt và pha lê đã phá theo đúng trạng thái của bước đang diễn.
  _sync({ gems, broken }, lively = false) {
    for (const [items, taken, color] of [[this.gems, gems, 0x9ffcf0], [this.walls, broken, 0xffb3dc]])
      for (const [key, item] of items ?? []) {
        const gone = taken.includes(key);
        if (gone && !item.gone && lively) this.burst(item.mesh.position.clone().setY(FLOOR_Y + CELL * 0.4), { count: 12, color, size: 1.9, speed: 26, up: 24, gravity: 30, geometry: items === this.gems ? null : this.shapes.Gem, life: 0.8 });
        item.gone = gone ? 1 : 0;
      }
    this.awake = !this.gems || gems.length === this.gems.size; // nhặt đủ tinh thể thì ngôi sao mới tỏa sáng
  }

  // Gợi ý: những đốm sáng dọc theo đường đi của lời giải mẫu.
  showTrail(steps) {
    this._clearTrail();
    if (!this.shapes) return;
    const { x, z } = this.arena.start;
    let from = this._at(x, z);
    this.trail = [];
    for (const s of steps) {
      const to = this._at(s.x, s.z);
      if (to.distanceTo(from) > 1) for (const k of [0.34, 0.67, 1]) {
        const dot = new THREE.Mesh((this._dot ??= new THREE.SphereGeometry(CELL * 0.07, 14, 10)), this.trailMaterial);
        dot.position.lerpVectors(from, to, k).setY(FLOOR_Y + CELL * 0.1);
        this.scene.add(dot);
        this.trail.push(dot);
      }
      from = to;
    }
  }

  _clearTrail() { for (const dot of this.trail ?? []) this.scene.remove(dot); this.trail = null; }

  // Bãi cỏ quanh sân: bụi cây, cỏ, hoa, nấm, đèn lồng. Chỉ để trang trí, luôn nằm ngoài các ô.
  _buildClearing(kit, w, d) {
    const y = FLOOR_Y - 2.6;
    const g = new THREE.Group();
    g.position.set(((this.size.x - 1) / 2) * CELL, 0, ((this.size.z - 1) / 2) * CELL);
    this.scene.add(g);
    const X = w / 2, Z = d / 2;
    this._put(kit, "Clearing", [0, y, 0], 1, 0, g).scale.set(X + CELL * 4.6, CELL * 5, Z + CELL * 4.2);

    // [tên, bên (±1 theo X), khoảng cách tới mép sân, vị trí dọc -1..1, cỡ, xoay]; tính theo ô.
    for (const [name, side, gap, along, size, turn] of [
      ["Bush", 1, 1.5, 0.95, 1.9, 0], ["Bush", 1, 2.3, 0.3, 1.7, 1], ["Bush", -1, 1.6, 0.9, 2, 2], ["Bush", -1, 2.2, 0.1, 1.8, 3], ["Bush", -1, 1.9, -0.95, 1.6, 4], ["Bush", 1, 2.1, -0.9, 1.7, 5],
      ["Stump", 1, 1.25, -0.42, 1.1, 0.5], ["Rock1", -1, 0.8, 0.3, 0.75, 3], ["Rock3", 1, 0.75, 0.3, 0.7, 5],
      ["Mushroom", 1, 0.62, -0.08, 0.7, 0], ["Mushroom", 1, 1, 0.08, 0.48, 2], ["Mushroom", -1, 0.75, -0.6, 0.75, 1], ["Crystal", -1, 1.1, -0.35, 0.8, 1], ["Fern", 1, 0.8, 0.72, 0.9, 4],
      ["Grass", -1, 0.45, -0.25, 0.7, 1], ["Grass", -1, 0.5, 0.85, 0.75, 2], ["Grass", 1, 0.45, -0.85, 0.75, 3], ["Grass", 1, 1.4, 0.05, 0.9, 5], ["Grass", -1, 1.3, 0.6, 0.95, 0],
      ["Flower", -1, 0.65, 0.62, 1, 0], ["Flower", 1, 0.6, -0.55, 1, 1], ["Flower", -1, 1.25, -0.75, 1.1, 2], ["Flower", 1, 1.35, 0.5, 1.1, 3], ["Flower", -1, 1.4, 0.05, 1, 4],
    ]) this._put(kit, name, [side * (X + gap * CELL), y - 0.6, along * Z], size * CELL, turn, g);
    for (let i = 0; i < 9; i++) { // hàng phía xa, sau lưng sân
      const x = (i / 8 - 0.5) * 2 * (X + CELL * 1.6), name = ["Bush", "Flower", "Bush", "Grass", "Bush", "Flower", "Mushroom", "Bush", "Bush"][i];
      this._put(kit, name, [x, y - 0.6, Z + CELL * (0.75 + ((i * 5) % 3) * 0.3)], CELL * (name === "Bush" ? 1.45 : 0.85), i * 1.7, g);
    }

    for (const [side, along] of [[1, 0.62], [-1, -0.28]]) {
      const at = [side * (X + CELL * 0.72), y - 0.5, along * Z], size = CELL * 1.25;
      this._put(kit, "Post", at, size, side > 0 ? Math.PI : 0, g); // móc đèn vươn về phía sân
      this._lantern(kit, [at[0] - side * 0.44 * size, at[1] + 1.6 * size, at[2]], CELL * 1.4, g);
    }
    const dust = pollen(this.light, 22, [w + CELL * 4, CELL * 2.4, d + CELL * 3], 1.5);
    dust.position.y = FLOOR_Y + CELL * 1.7;
    g.add(dust);
  }

  // Đặt camera sau lưng rồng, nhìn chéo xuống, lùi vừa đủ để cả sân nằm trong khung.
  _fitCamera() {
    const { camera, size } = this;
    const W = window.innerWidth, H = window.innerHeight, view = this.viewport.getBoundingClientRect();
    const center = new THREE.Vector3(((size.x - 1) / 2) * CELL, FLOOR_Y, ((size.z - 1) / 2) * CELL);
    const corners = [];
    for (const x of [-0.5, size.x - 0.5]) for (const z of [-0.5, size.z - 0.5]) for (const y of [FLOOR_Y, FLOOR_Y + CELL * 0.8]) corners.push(new THREE.Vector3(x * CELL, y, z * CELL));
    const angle = THREE.MathUtils.degToRad(52), back = new THREE.Vector3(0, Math.sin(angle), -Math.cos(angle));

    camera.fov = 38;
    camera.setViewOffset(W, H, W / 2 - (view.left + view.width / 2), H / 2 - (view.top + view.height / 2), W, H);
    const limitX = (view.width / W) * 0.94, limitY = (view.height / H) * 0.94;
    const shiftX = ((view.left + view.width / 2) / W) * 2 - 1, shiftY = 1 - ((view.top + view.height / 2) / H) * 2;
    for (let d = 60; d <= 700; d += 4) {
      camera.position.copy(center).addScaledVector(back, d);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      if (corners.every((c) => { const p = c.clone().project(camera); return Math.abs(p.x - shiftX) <= limitX && Math.abs(p.y - shiftY) <= limitY; })) break;
    }
    this._view = { center, offset: camera.position.clone().sub(center) };
  }

  // Lúc vào màn, camera lướt từ xa lại gần rồi dừng hẳn. Lúc thắng thì bay tới sát rồng.
  _moveCamera(dt) {
    const p = this.calm ? 1 : clamp01(this.age / 1.7);
    if (this.calm) this._focus.set(0);
    const f = this._focus.update(dt);
    if (this._arrived && p === 1 && f < 0.001) return;
    this._arrived = p === 1 && f < 0.001;
    const { center, offset } = this._view, close = this._base.clone().setY(FLOOR_Y + CELL * 0.75);
    const at = center.clone().lerp(close, f), far = offset.clone().multiplyScalar(1 + 0.45 * (1 - p) ** 3);
    // Lại gần thì hạ thấp xuống ngang tầm mặt rồng.
    const near = new THREE.Vector3(CELL * 0.6, CELL * 1.7, -CELL * 5.4);
    this.camera.position.copy(at).add(far.lerp(near, f));
    this.camera.lookAt(at);
  }

  _onResize() {
    super._onResize();
    if (!this.camera) return;
    this._fitCamera();
    this._arrived = false;
  }

  reset() {
    const state = startState(this.arena), { x, z, dir } = state;
    this.targetPosition.copy(this._at(x, z));
    this.targetRotation = (dir * Math.PI) / 2;
    this._yaw.set(this.targetRotation);
    this._base.copy(this.targetPosition);
    this.effect = this.hop = null;
    this._focus.target = 0;
    this._clearTrail();
    this._sync(state);
    this.dragon.setHue(0);
  }

  // Diễn một bước do runProgram trả về.
  play(step) {
    this._land(); // bước trước chưa nhảy xong thì chốt vị trí luôn
    const to = this._at(step.x, step.z);
    if (step.type === "blocked") {
      const [dx, dz] = DELTA[step.dir];
      this.hop = { from: this._base.clone(), to: this._at(step.x + dx * 0.3, step.z + dz * 0.3), t: 0, bump: true };
    } else if (to.distanceTo(this._base) > 0.01) this.hop = { from: this._base.clone(), to, t: 0 };
    this.targetPosition.copy(to);

    // Đi theo góc gần nhất, để quay trái từ hướng 3 về 0 không xoay ngược ba vòng.
    const turn = (step.dir * Math.PI) / 2 - this.targetRotation;
    this.targetRotation += Math.atan2(Math.sin(turn), Math.cos(turn));
    if (Math.abs(turn) > 0.01) this.dragon.kick(-0.12);
    this._yaw.target = this.targetRotation;

    if (step.type === "yes" || step.type === "no") this._showScan(step);
    else if (step.type === "call") this.burst(this._base.clone().setY(FLOOR_Y + CELL * 1.1), { count: 6, color: 0xd9c4ff, geometry: this.starGeometry, size: 2.6, speed: 12, up: 16, gravity: 16 });
    else if (step.type === "spell") this._shoot();
    else if (step.cmd === "DANCE") this._start("dance", 0.9);
    else if (step.cmd === "COLOR") this._recolor();
    // Phép bay tới nơi, hoặc rồng chạm đất, thì vật mới biến mất.
    const wait = step.type === "spell" ? 0.16 : step.type === "move" ? HOP.time * HOP.land : 0;
    this._later = { t: wait, step };
  }

  celebrate() {
    this._land();
    this._start("celebrate", 1.4);
    this._focus.target = 1;
    this.targetRotation = Math.PI + 0.2; // quay mặt về phía người chơi
    this._yaw.target = this.targetRotation;
    if (!this.starGeometry) return;
    const at = this._base.clone().setY(FLOOR_Y + CELL * 0.7);
    for (const [i, color] of [0xffffff, 0x8ff5ee, 0xffb0c8].entries())
      this.burst(at, { count: 7, color, geometry: this.starGeometry, size: 4.5 - i * 0.6, speed: 24 + i * 8, up: 34, gravity: 46, life: 1.3 });
  }

  _start(type, duration) { this.effect = { type, t: 0, duration }; }

  _showScan({ x, z, dir, type }) {
    const [dx, dz] = DELTA[dir];
    this.scanMesh.position.copy(this._at(x + dx, z + dz, FLOOR_Y + 0.4));
    this.scanMesh.material.color.set(type === "yes" ? 0xff5c7a : 0x7be495);
    this._scan = 1;
  }

  _recolor() {
    this.dragon.setHue(0.9 + Math.random() * 4.4);
    this.dragon.kick(-0.3);
    this.burst(this._base.clone().setY(FLOOR_Y + CELL * 0.4), { count: 10, color: 0xffc0dc, size: 1.7, speed: 20, up: 16, gravity: 10 });
  }

  _shoot() {
    if (!this.starGeometry) return;
    const mesh = new THREE.Mesh(this.starGeometry, paint(this.light, { scale: 0.12, glow: 0x6a4408 }));
    mesh.position.copy(this._base).setY(FLOOR_Y + CELL * 0.5);
    this.scene.add(mesh);
    this.dragon.kick(0.25);
    this.shots.push({ mesh, t: 0, puff: 0, dx: Math.sin(this.targetRotation), dz: Math.cos(this.targetRotation) });
  }

  _land() {
    if (this.hop) this._base.copy(this.targetPosition);
    this.hop = null;
  }

  // Nhún lấy đà, bay theo cung, chạm đất thì lún xuống và tung bụi.
  _hop(dt) {
    const h = this.hop, before = h.t / HOP.time;
    h.t += dt;
    const p = Math.min(1, h.t / HOP.time);
    const air = clamp01((p - HOP.crouch) / (HOP.land - HOP.crouch));
    const dust = (at, count) => this.burst(at.clone().setY(FLOOR_Y + 0.8), { count, color: 0xcfc4ff, size: 1.5, speed: 15, up: 5, gravity: 6, life: 0.5 });
    if (before < HOP.crouch && p >= HOP.crouch) { this.dragon.kick(-0.35); dust(h.from, 4); }
    if (h.bump) {
      const go = Math.sin(easeInOut(air) * Math.PI);
      this._base.lerpVectors(h.from, h.to, go);
      if (before < 0.51 && p >= 0.51) { this.dragon.kick(0.5); this._start("bump", 0.6); this.burst(h.to.clone().setY(FLOOR_Y + CELL * 0.5), { count: 5, color: 0xffd98a, size: 1.4, speed: 18, up: 12 }); }
    } else {
      this._base.lerpVectors(h.from, h.to, easeInOut(air));
      if (before < HOP.land && p >= HOP.land) { this.dragon.kick(0.55); dust(h.to, 8); }
    }
    if (p >= 1) this._land();
    return { lift: Math.sin(air * Math.PI) * CELL * (h.bump ? 0.18 : 0.42), crouch: p < HOP.crouch ? 1 : 0, flying: air > 0 && air < 1 };
  }

  _postUpdate(dt) {
    super._postUpdate(dt);
    this.age += dt;
    this.arenaAge += dt;
    this._moveCamera(dt);
    if (this._later && (this._later.t -= dt) <= 0) { this._sync(this._later.step, true); this._later = null; }

    this.pieces = this.pieces.filter(({ object, scale, y, delay }) => {
      const p = this.calm ? 1 : clamp01((this.arenaAge - delay) / 0.55);
      object.scale.copy(scale).multiplyScalar(Math.max(0.001, settle(p)));
      object.position.y = y - (1 - easeOut(p)) * 9;
      return p < 1;
    });

    const yaw = this._yaw.update(dt);
    let { lift, crouch, flying } = this.hop ? this._hop(dt) : { lift: 0, crouch: 0, flying: false };
    let action = flying ? "air" : null, p = 0, spin = 0;
    if (this.effect) {
      const e = this.effect;
      e.t += dt;
      p = Math.min(1, e.t / e.duration);
      action = e.type;
      const hops = Math.abs(Math.sin(p * Math.PI * 2)), leap = hops * CELL;
      if (e.type === "dance") { spin = easeInOut(p) * Math.PI * 2; lift += leap * 0.28; }
      if (e.type === "celebrate") { spin = easeInOut(p) * Math.PI * 2; lift += leap * 0.5; }
      if (p >= 1) { if (e.type !== "bump") this.dragon.kick(0.3); this.effect = null; }
    }
    this.activeModel.position.set(this._base.x, this._base.y + lift, this._base.z);
    this.activeModel.rotation.y = yaw + spin;
    this.dragon.update(dt, { action, p, crouch, turn: this._yaw.velocity });
    this.shadow.position.set(this._base.x, FLOOR_Y + (this.arenaAge < 1 ? 0.2 : 0.35), this._base.z);
    this.shadow.scale.setScalar(1 - lift / (CELL * 1.6));

    if (this.star) {
      const t = this.calm ? 0 : this.time;
      this.star.rotation.y = Math.PI + 0.35 * Math.sin(t * 1.9);
      this.star.rotation.z = 0.08 * Math.sin(t * 2.7);
      if (!this.pieces.length) this.star.position.y = CELL * (0.62 + 0.05 * Math.sin(t * 3.3));
      this.halo.material.uniforms.uTime.value = t * 1.6;
      this.halo.visible = this.awake;
      this.starMaterial.uniforms.uColor.value.setScalar(this.awake ? 1 : 0.78);
      if (!this.pieces.length) {
        for (const item of [...this.gems.values(), ...this.walls.values()]) {
          item.size = (item.size ?? 1) + ((item.gone ? 0 : 1) - (item.size ?? 1)) * follow(14, dt);
          item.mesh.scale.setScalar(Math.max(0.001, item.size) * item.full);
          item.mesh.visible = item.size > 0.03;
        }
        for (const [i, { mesh }] of [...this.gems.values()].entries()) { mesh.rotation.y = t * 1.6 + i; mesh.position.y = FLOOR_Y + CELL * (0.45 + 0.05 * Math.sin(t * 3 + i * 2)); }
      }
      const sink = this._sinking && !this.calm ? 1 : 0; // sân cũ lặn xuống trước khi đổi đường
      this.arenaGroup.position.y += ((sink ? -CELL * 2.2 : 0) - this.arenaGroup.position.y) * follow(8, dt);
      this.goalMesh.visible = !sink;
    }
    this._scan = Math.max(0, this._scan - dt * 1.3);
    this.scanMesh.material.opacity = 0.85 * easeOut(this._scan);
    this.scanMesh.scale.setScalar(1 + 0.08 * this._scan * Math.sin(this._scan * 14));

    this.shots = this.shots.filter((s) => {
      s.t += dt;
      const q = s.t / 0.24, { mesh } = s;
      mesh.position.x += s.dx * 95 * dt;
      mesh.position.z += s.dz * 95 * dt;
      mesh.rotation.z += 12 * dt;
      mesh.scale.setScalar(CELL * 0.55 * easeOut(clamp01(q * 4)) * (1 - clamp01(q) ** 4) + 0.001);
      if (s.t > s.puff) { s.puff += 0.07; this.burst(mesh.position, { count: 1, color: 0xffd98a, size: 1.1, speed: 3, up: 2, gravity: 2, life: 0.45 }); }
      if (q < 1) return true;
      this.scene.remove(mesh);
      mesh.material.dispose();
      return false;
    });
  }
}
