// js/codeScene.js
// Vẽ sân chơi và diễn lại từng bước mà programEngine tính ra. Không tự quyết định luật chơi.
import * as THREE from "three";
import { SpaceScene } from "./spaceScene.js";
import { startState } from "./programEngine.js";

const CELL = 15;
const FLOOR_Y = -10;
const COLORS = { floorA: 0x3b3588, floorB: 0x2f2a70, rock: 0x9b7bff, start: 0x3ddbd9, star: 0xffd166, clear: 0x7be495, blocked: 0xff5c7a };
const DELTA = [[0, 1], [1, 0], [0, -1], [-1, 0]];

function starShape(outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer, a = Math.PI / 2 + (i * Math.PI) / 5;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
const starGeometry = (outer, depth) =>
  new THREE.ExtrudeGeometry(starShape(outer, outer * 0.5), { depth, bevelSize: outer * 0.08, bevelThickness: outer * 0.08, bevelSegments: 2 }).center();

export class CodeScene extends SpaceScene {
  // viewport: phần tử HTML mà sân chơi phải nằm gọn bên trong.
  constructor({ mission, viewport, ...opts }) {
    super({
      particleCount: 1400, particleRadius: [160, 420], starColors: ["#ffffff", "#ffd166", "#3ddbd9", "#ff8fb8"],
      background: 0x1b1840, modelSize: CELL * 0.95, modelY: FLOOR_Y,
      bloomStrength: 0.35, bloomRadius: 0.5, bloomThreshold: 0.8, pixelRatioCap: 1.25,
      ...opts,
    });
    this.mission = mission;
    this.viewport = viewport;
    this.stepSize = CELL;
    this.floorY = FLOOR_Y;
    this.targetPosition = new THREE.Vector3();
    this.targetRotation = 0;
    this.effect = null;   // { type, t, duration }: chuyển động thêm, tự hết
    this.shots = [];
    this._base = new THREE.Vector3();
    this._yaw = 0;
  }

  _initThree() {
    super._initThree();
    this.scene.fog = null;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3fa0, 2.2));
    this._buildArena();
    this.reset();
  }

  _animateModel() {} // rồng đứng đúng ô, không xoay theo cả nhóm

  _at(x, z, y = FLOOR_Y) { return new THREE.Vector3(x * CELL, y, z * CELL); }

  _buildArena() {
    const { bounds: b, start, goal, obstacles } = this.mission.arena;
    const add = (geometry, material, position) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      this.scene.add(mesh);
      return mesh;
    };

    const tile = new THREE.BoxGeometry(CELL * 0.95, 1.5, CELL * 0.95);
    const tiles = [COLORS.floorA, COLORS.floorB].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    for (let x = b.minX; x <= b.maxX; x++)
      for (let z = b.minZ; z <= b.maxZ; z++) add(tile, tiles[(x + z) & 1], this._at(x, z, FLOOR_Y - 0.75));

    const rock = new THREE.DodecahedronGeometry(CELL * 0.46);
    const rockMaterial = new THREE.MeshStandardMaterial({ color: COLORS.rock, roughness: 0.9, flatShading: true });
    for (const o of obstacles) {
      const mesh = add(rock, rockMaterial, this._at(o.x, o.z, FLOOR_Y + CELL * 0.26));
      mesh.scale.y = 0.75;
      mesh.rotation.y = o.x * 1.7 + o.z * 0.9;
    }

    const pad = add(new THREE.RingGeometry(CELL * 0.33, CELL * 0.42, 40), new THREE.MeshBasicMaterial({ color: COLORS.start }), this._at(start.x, start.z, FLOOR_Y + 0.1));
    pad.rotation.x = -Math.PI / 2;

    this.goalMesh = add(starGeometry(CELL * 0.4, CELL * 0.14),
      new THREE.MeshStandardMaterial({ color: COLORS.star, emissive: COLORS.star, emissiveIntensity: 0.45, roughness: 0.4 }), this._at(goal.x, goal.z, FLOOR_Y + CELL * 0.5));

    this.scanMesh = add(new THREE.BoxGeometry(CELL * 0.95, 0.6, CELL * 0.95), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }), this._at(0, 0, FLOOR_Y + 0.4));
  }

  // Đặt camera sau lưng rồng, nhìn chéo xuống, lùi vừa đủ để cả sân nằm trong khung.
  _fitCamera() {
    const { camera } = this, { bounds: b } = this.mission.arena;
    const W = window.innerWidth, H = window.innerHeight, view = this.viewport.getBoundingClientRect();
    const center = this._at((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
    const corners = [];
    for (const x of [b.minX - 0.5, b.maxX + 0.5]) for (const z of [b.minZ - 0.5, b.maxZ + 0.5]) for (const y of [FLOOR_Y, FLOOR_Y + CELL * 0.8]) corners.push(this._at(x, z, y));
    const angle = THREE.MathUtils.degToRad(54), back = new THREE.Vector3(0, Math.sin(angle), -Math.cos(angle));

    camera.fov = 38;
    camera.setViewOffset(W, H, W / 2 - (view.left + view.width / 2), H / 2 - (view.top + view.height / 2), W, H);
    const limitX = (view.width / W) * 0.94, limitY = (view.height / H) * 0.94;
    const shiftX = ((view.left + view.width / 2) / W) * 2 - 1, shiftY = 1 - ((view.top + view.height / 2) / H) * 2;
    for (let d = 60; d <= 700; d += 4) {
      camera.position.copy(center).addScaledVector(back, d);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      if (corners.every((c) => { const p = c.clone().project(camera); return Math.abs(p.x - shiftX) <= limitX && Math.abs(p.y - shiftY) <= limitY; })) return;
    }
  }

  _onResize() {
    super._onResize();
    if (this.camera) this._fitCamera();
  }

  reset() {
    const { x, z, dir } = startState(this.mission);
    this.targetPosition.copy(this._at(x, z));
    this.targetRotation = this._yaw = (dir * Math.PI) / 2;
    this._base.copy(this.targetPosition);
    this.effect = null;
  }

  // Diễn một bước do runProgram trả về.
  play(step) {
    this.targetPosition.copy(this._at(step.x, step.z));
    // Đi theo góc gần nhất, để quay trái từ hướng 3 về 0 không xoay ngược ba vòng.
    const turn = (step.dir * Math.PI) / 2 - this.targetRotation;
    this.targetRotation += Math.atan2(Math.sin(turn), Math.cos(turn));

    if (step.type === "blocked") this._start("bump", 0.45);
    else if (step.cmd === "SCAN") this._showScan(step);
    else if (step.cmd === "DANCE") this._start("dance", 0.9);
    else if (step.cmd === "COLOR") this._recolor();
    else if (step.cmd === "LASER") this._shoot();
  }

  celebrate() { this._start("celebrate", 1.4); }

  _start(type, duration) { this.effect = { type, t: 0, duration }; }

  _showScan({ x, z, dir, blocked }) {
    const [dx, dz] = DELTA[dir];
    this.scanMesh.position.copy(this._at(x + dx, z + dz, FLOOR_Y + 0.4));
    this.scanMesh.material.color.set(blocked ? COLORS.blocked : COLORS.clear);
    this.scanMesh.material.opacity = 0.85;
  }

  _recolor() {
    const color = new THREE.Color().setHSL(Math.random(), 0.9, 0.55);
    this.activeModel?.traverse((n) => {
      if (!n.isMesh) return;
      if (!n.userData.ownMaterial) { n.material = n.material.clone(); n.userData.ownMaterial = true; }
      n.material.emissive.copy(color);
      n.material.emissiveIntensity = 0.7;
    });
  }

  _shoot() {
    this._shotGeometry ??= starGeometry(CELL * 0.16, CELL * 0.06);
    const mesh = new THREE.Mesh(this._shotGeometry, new THREE.MeshBasicMaterial({ color: COLORS.star, transparent: true }));
    mesh.position.copy(this._base).setY(FLOOR_Y + CELL * 0.45);
    this.scene.add(mesh);
    this.shots.push({ mesh, life: 1, dx: Math.sin(this.targetRotation), dz: Math.cos(this.targetRotation) });
  }

  _postUpdate(dt, step) {
    const follow = Math.min(1, 0.12 * step);
    this._base.lerp(this.targetPosition, follow);
    this._yaw += (this.targetRotation - this._yaw) * follow;

    let lift = 0, spin = 0, push = 0;
    if (this.effect) {
      const e = this.effect;
      e.t += dt;
      const p = Math.min(1, e.t / e.duration);
      if (e.type === "dance") { spin = p * Math.PI * 2; lift = Math.sin(p * Math.PI) * CELL * 0.5; }
      if (e.type === "celebrate") { spin = p * Math.PI * 2; lift = Math.abs(Math.sin(p * Math.PI * 2)) * CELL * 0.6; }
      if (e.type === "bump") push = Math.sin(p * Math.PI) * CELL * 0.22;
      if (p >= 1) this.effect = null;
    }
    if (this.activeModel) {
      this.activeModel.position.set(this._base.x + Math.sin(this._yaw) * push, this._base.y + lift, this._base.z + Math.cos(this._yaw) * push);
      this.activeModel.rotation.y = this._yaw + spin;
    }

    this.goalMesh.rotation.y += 0.02 * step;
    this.goalMesh.position.y = FLOOR_Y + CELL * (0.5 + 0.06 * Math.sin(this.time * 4));
    this.scanMesh.material.opacity = Math.max(0, this.scanMesh.material.opacity - 0.02 * step);

    this.shots = this.shots.filter((s) => {
      s.mesh.position.x += s.dx * 1.6 * step;
      s.mesh.position.z += s.dz * 1.6 * step;
      s.mesh.rotation.y += 0.2 * step;
      s.life -= 0.025 * step;
      s.mesh.material.opacity = Math.max(0, s.life);
      if (s.life > 0) return true;
      this.scene.remove(s.mesh);
      s.mesh.material.dispose();
      return false;
    });
  }
}
