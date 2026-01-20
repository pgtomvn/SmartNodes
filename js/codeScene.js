import * as THREE from "three";
import { SpaceScene } from "./spaceScene.js";

export class CodeScene extends SpaceScene {
  constructor(opts = {}) {
    super(opts);

    this.level = opts.level || 1;
    this.mission = opts.mission || null;

    this.grid = null;
    this.stepSize = 15;

    this.targetPosition = new THREE.Vector3(0, -10, 0);
    this.targetRotation = 0;

    // Arena
    this.obstacleSet = new Set(); // "x,z"
    this.obstacleMeshes = [];
    this.goalCell = this.mission?.arena?.goal || null;
    this.goalMesh = null;

    // Sensor state
    this._scanBlocked = false;

    // Execution control
    this._execToken = null;

    // Lasers
    this.lasers = [];
  }

  _initThree() {
    super._initThree();

    this.grid = new THREE.GridHelper(300, 30, 0xff0055, 0x00f0ff);
    this.grid.position.y = -10;
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.2;
    this.scene.add(this.grid);

    // Build arena for level >=2
    this._buildArena();
  }

  _buildArena() {
    // cleanup old
    this.obstacleMeshes.forEach(m => this.scene.remove(m));
    this.obstacleMeshes = [];
    this.obstacleSet.clear();
    if (this.goalMesh) this.scene.remove(this.goalMesh);
    this.goalMesh = null;

    const arena = this.mission?.arena;
    if (!arena) return;

    // Obstacles
    const obs = arena.obstacles || [];
    if (obs.length) {
      const geo = new THREE.BoxGeometry(this.stepSize * 0.9, 12, this.stepSize * 0.9);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.18,
        emissive: new THREE.Color(0x001118),
        emissiveIntensity: 1.0
      });

      obs.forEach(cell => {
        const key = `${cell.x},${cell.z}`;
        this.obstacleSet.add(key);

        const mesh = new THREE.Mesh(geo, mat);
        const wp = this._cellToWorld(cell.x, cell.z);
        mesh.position.set(wp.x, -4, wp.z);

        // outline
        const edges = new THREE.EdgesGeometry(geo);
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0xff0055, transparent: true, opacity: 0.35 })
        );
        mesh.add(line);

        this.scene.add(mesh);
        this.obstacleMeshes.push(mesh);
      });
    }

    // Goal beacon
    if (arena.goal) {
      this.goalCell = arena.goal;
      const g = new THREE.TorusKnotGeometry(3.2, 1.0, 80, 12);
      const m = new THREE.MeshStandardMaterial({
        color: 0xffee55,
        emissive: new THREE.Color(0xffee55),
        emissiveIntensity: 1.3
      });
      this.goalMesh = new THREE.Mesh(g, m);

      const wp = this._cellToWorld(arena.goal.x, arena.goal.z);
      this.goalMesh.position.set(wp.x, -2, wp.z);
      this.scene.add(this.goalMesh);
    }
  }

  _cellToWorld(cx, cz) {
    return { x: cx * this.stepSize, z: cz * this.stepSize };
  }

  _worldToCell(x, z) {
    return { x: Math.round(x / this.stepSize), z: Math.round(z / this.stepSize) };
  }

  _isBlockedCell(cx, cz) {
    return this.obstacleSet.has(`${cx},${cz}`);
  }

  _getForwardCell() {
    const angle = this.targetRotation;
    const dx = Math.round(Math.sin(angle));
    const dz = Math.round(Math.cos(angle));
    const cur = this._worldToCell(this.targetPosition.x, this.targetPosition.z);
    return { x: cur.x + dx, z: cur.z + dz };
  }

  _postUpdate(dt, step) {
    // Character follow
    if (this.activeModel) {
      this.activeModel.position.lerp(this.targetPosition, 0.1 * step);

      const currentRot = this.activeModel.rotation.y;
      let diff = this.targetRotation - currentRot;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.activeModel.rotation.y += diff * 0.1 * step;
    }

    // Goal animate
    if (this.goalMesh) {
      this.goalMesh.rotation.x += 0.01 * step;
      this.goalMesh.rotation.y += 0.02 * step;
      const s = 1 + this.bass * 0.25;
      this.goalMesh.scale.lerp(new THREE.Vector3(s, s, s), 0.12 * step);
    }

    // Laser update
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.mesh.position.addScaledVector(l.velocity, step);
      l.life -= 0.02 * step;
      l.mesh.scale.z = Math.max(0, l.life) * 5;
      l.mesh.material.opacity = Math.max(0, l.life);
      if (l.life <= 0) {
        this.scene.remove(l.mesh);
        this.lasers.splice(i, 1);
      }
    }

    // Win check
    if (this.goalCell) {
      const c = this._worldToCell(this.targetPosition.x, this.targetPosition.z);
      if (c.x === this.goalCell.x && c.z === this.goalCell.z) {
        window.dispatchEvent(new CustomEvent("mission:complete", { detail: { level: this.level } }));
        this.goalCell = null; // prevent spam
      }
    }
  }

  // ---- PROGRAM EXECUTION (Level 2 logic) ----
  async executeSequence(commands, opts = {}) {
    if (!this.activeModel) return;

    // cancel previous run
    if (this._execToken) this._execToken.cancel = true;
    const token = { cancel: false };
    this._execToken = token;

    const intervalMs = Math.max(220, opts.intervalMs ?? 900);
    const loop = !!opts.loop;

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const history = [];

    const runOnce = async () => {
      for (let i = 0; i < commands.length; i++) {
        if (token.cancel) return;

        const cmd = commands[i];

        // IF gate: affects the next command only
        if (cmd === "IF_CLEAR") {
          if (this._scanBlocked) i++; // skip next command
          continue;
        }

        // Repeat last N executed commands (excluding repeat itself)
        if (cmd === "REPEAT_2" || cmd === "REPEAT_3") {
          const n = cmd === "REPEAT_2" ? 2 : 3;
          const tail = history.slice(-n);
          for (const h of tail) {
            if (token.cancel) return;
            await this.executeCommand(h);
            await sleep(intervalMs);
          }
          continue;
        }

        await this.executeCommand(cmd);
        history.push(cmd);
        await sleep(intervalMs);
      }
    };

    await runOnce();
    if (token.cancel) return;

    if (loop && !token.cancel) {
      await sleep(300);
      if (!token.cancel) this.executeSequence(commands, opts);
    }
  }

  async executeCommand(cmd) {
    if (!this.activeModel) return;

    switch (cmd) {
      case "SCAN": {
        const f = this._getForwardCell();
        this._scanBlocked = this._isBlockedCell(f.x, f.z);
        this._flashScan(this._scanBlocked);
        break;
      }

      case "MOVE_FWD": {
        const f = this._getForwardCell();
        if (this._isBlockedCell(f.x, f.z)) {
          this._flashBlocked();
          break;
        }
        const wp = this._cellToWorld(f.x, f.z);
        this.targetPosition.x = wp.x;
        this.targetPosition.z = wp.z;
        break;
      }

      case "MOVE_BACK": {
        // back = forward with +PI
        const angle = this.targetRotation + Math.PI;
        const dx = Math.round(Math.sin(angle));
        const dz = Math.round(Math.cos(angle));
        const cur = this._worldToCell(this.targetPosition.x, this.targetPosition.z);
        const nx = cur.x + dx;
        const nz = cur.z + dz;

        if (this._isBlockedCell(nx, nz)) {
          this._flashBlocked();
          break;
        }
        const wp = this._cellToWorld(nx, nz);
        this.targetPosition.x = wp.x;
        this.targetPosition.z = wp.z;
        break;
      }

      case "TURN_LEFT":
        this.targetRotation += Math.PI / 2;
        break;

      case "TURN_RIGHT":
        this.targetRotation -= Math.PI / 2;
        break;

      case "LASER":
        this.fireLaser();
        break;

      case "COLOR":
        this.setRandomColor();
        break;

      case "DANCE":
        this.doDance();
        break;
    }
  }

  _flashBlocked() {
    // quick red pulse on grid
    if (!this.grid) return;
    const mat = this.grid.material;
    mat.opacity = 0.55;
    setTimeout(() => (mat.opacity = 0.2), 120);
  }

  _flashScan(blocked) {
    if (!this.grid) return;
    const mat = this.grid.material;
    mat.opacity = blocked ? 0.45 : 0.30;
    setTimeout(() => (mat.opacity = 0.2), 120);
  }

  fireLaser() {
    if (!this.activeModel) return;

    const geo = new THREE.CylinderGeometry(0.5, 0.5, 4, 8);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff0055, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(geo, mat);

    mesh.position.copy(this.activeModel.position);
    mesh.position.y += 5;

    const speed = 2.0;
    const angle = this.activeModel.rotation.y;
    const vx = Math.sin(angle) * speed;
    const vz = Math.cos(angle) * speed;

    this.scene.add(mesh);
    this.lasers.push({ mesh, velocity: new THREE.Vector3(vx, 0, vz), life: 1.0 });
  }

  setRandomColor() {
    if (!this.activeModel) return;
    const hue = Math.random();
    const color = new THREE.Color().setHSL(hue, 1, 0.5);

    this.activeModel.traverse((node) => {
      if (node.isMesh && node.material) {
        if (!node.userData.matCloned) {
          node.material = node.material.clone();
          node.userData.matCloned = true;
        }
        node.material.emissive.set(color);
        node.material.emissiveIntensity = 1.0;
      }
    });
  }

  doDance() {
    this.targetRotation += Math.PI * 2;
    const oldY = this.targetPosition.y;
    this.targetPosition.y += 10;
    setTimeout(() => (this.targetPosition.y = oldY), 500);
  }

  resetDrone() {
    if (this._execToken) this._execToken.cancel = true;

    this.targetPosition.set(0, -10, 0);
    this.targetRotation = 0;
    this._scanBlocked = false;

    if (this.activeModel) {
      this.activeModel.position.copy(this.targetPosition);
      this.activeModel.rotation.y = 0;
      this.activeModel.traverse(n => {
        if (n.isMesh && n.material) {
          n.material.emissive.setHex(0x222244);
          n.material.emissiveIntensity = 0.4;
        }
      });
    }

    // rebuild arena (restore goal)
    this.goalCell = this.mission?.arena?.goal || null;
    this._buildArena();
  }
}

