// js/spaceScene.js
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const MUTE_KEY = "smartnodes_muted";

export class SpaceScene {
  constructor(opts = {}) {
    this.containerId = opts.containerId || "canvas-container";
    this.modelUrl = opts.modelUrl || "assets/models/main.glb";
    this.musicUrl = opts.musicUrl || null;
    this.showModel = opts.showModel ?? true;
    this.modelSize = opts.modelSize ?? 35; // cạnh lớn nhất của model
    this.modelY = opts.modelY ?? -31;      // cao độ của đáy model
    this.background = opts.background ?? null;

    this.getHandState = typeof opts.getHandState === "function" ? opts.getHandState : () => null;

    this.CONFIG = {
      particleCount: opts.particleCount ?? 12000,
      particleRadius: opts.particleRadius ?? [20, 80],
      starColors: (opts.starColors ?? [opts.baseColor ?? "#00f0ff"]).map((c) => new THREE.Color(c)),
      activeColor: new THREE.Color(opts.activeColor ?? "#ff0055"),
      bloomStrength: opts.bloomStrength ?? 1.5,
      bloomRadius: opts.bloomRadius ?? 0.5,
      bloomThreshold: opts.bloomThreshold ?? 0,

      pixelRatioCap: opts.pixelRatioCap ?? 1.5,
      particleUpdateEvery: opts.particleUpdateEvery ?? 1, // 1 = every frame
    };

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.bloomPass = null;

    this.geometry = null;
    this.particles = null;
    this.positions = null;
    this.originalPositions = null;

    this.modelGroup = null;
    this.activeModel = null;
    this.gltfLoader = new GLTFLoader();

    this.time = 0;
    this._frame = 0;

    // Audio analysis
    this.audioEl = null;
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.audioSource = null;
    this.isPlaying = false;
    this.bass = 0;
    this.treble = 0;

    this._raf = 0;
    this._running = false;

    this._tmpVec3 = new THREE.Vector3();

    this._lastNow = 0;

    this._onResize = this._onResize.bind(this);
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;

    this._initThree();
    this._createParticles();
    if (this.showModel) this._loadModel();
    this._startAudio(); // non-blocking

    window.addEventListener("resize", this._onResize);
    this._onResize();

    this._lastNow = performance.now();
    this._tick();
  }

  stop() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;

    window.removeEventListener("resize", this._onResize);

    try {
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.src = "";
      }
    } catch {}

    try {
      if (this.audioCtx && this.audioCtx.state !== "closed") this.audioCtx.close();
    } catch {}

    this.isPlaying = false;
  }

  _initThree() {
    const container = document.getElementById(this.containerId);
    if (!container) throw new Error(`Missing #${this.containerId} in HTML`);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(this.background ?? 0x000000, 0.002);
    if (this.background !== null) this.scene.background = new THREE.Color(this.background);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.z = 80;

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.CONFIG.pixelRatioCap));
    this.renderer.toneMapping = THREE.ReinhardToneMapping;

    // canvas không chặn UI
    this.renderer.domElement.style.pointerEvents = "none";

    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    const renderScene = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      this.CONFIG.bloomStrength,
      this.CONFIG.bloomRadius,
      0.85
    );
    this.bloomPass.threshold = this.CONFIG.bloomThreshold;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(renderScene);
    this.composer.addPass(this.bloomPass);

    this._addLights();

    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);
  }

  _addLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.05));

    const sunLight = new THREE.DirectionalLight(0xffaa00, 2);
    sunLight.position.set(50, 50, 50);
    this.scene.add(sunLight);

    const rimLight = new THREE.PointLight(0x00f0ff, 3, 100);
    rimLight.position.set(-20, 10, 20);
    this.scene.add(rimLight);
  }

  _createParticles() {
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.CONFIG.particleCount * 3);
    this.originalPositions = new Float32Array(this.CONFIG.particleCount * 3);

    const colors = new Float32Array(this.CONFIG.particleCount * 3);
    const [inner, outer] = this.CONFIG.particleRadius;

    for (let i = 0; i < this.CONFIG.particleCount; i++) {
      const i3 = i * 3;

      const r = Math.random() * (outer - inner) + inner;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      this.positions[i3] = x; this.positions[i3 + 1] = y; this.positions[i3 + 2] = z;
      this.originalPositions[i3] = x; this.originalPositions[i3 + 1] = y; this.originalPositions[i3 + 2] = z;

      const star = this.CONFIG.starColors[i % this.CONFIG.starColors.length];
      colors[i3] = star.r; colors[i3 + 1] = star.g; colors[i3 + 2] = star.b;
    }

    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // sprite texture
    const canvas = document.createElement("canvas");
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;

    const material = new THREE.PointsMaterial({
      size: 0.8,
      map: texture,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true
    });

    this.particles = new THREE.Points(this.geometry, material);
    this.scene.add(this.particles);
  }

  _loadModel() {
    this.gltfLoader.load(
      this.modelUrl,
      (gltf) => {
        // Bọc model để gốc luôn nằm giữa đáy, dù file GLB đặt gốc ở đâu.
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
        model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));

        if (this.activeModel) this.modelGroup.remove(this.activeModel);
        this.activeModel = new THREE.Group();
        this.activeModel.add(model);
        this.activeModel.scale.setScalar(this.modelSize / Math.max(size.x, size.y, size.z));
        this.activeModel.position.y = this.modelY;

        this.activeModel.traverse((node) => {
          if (node.isMesh && node.material) {
            node.material.emissive = new THREE.Color(0x222244);
            node.material.emissiveIntensity = 0.4;
          }
        });

        this.modelGroup.add(this.activeModel);
      },
      undefined,
      (err) => console.error("Model load error:", err)
    );
  }

  async _startAudio() {
    if (!this.musicUrl) return;

    this.audioEl = new Audio();
    this.audioEl.crossOrigin = "anonymous";
    this.audioEl.loop = true;
    this.audioEl.src = this.musicUrl;
    this.audioEl.volume = 0.75;
    this.audioEl.muted = localStorage.getItem(MUTE_KEY) === "1";
    // expose BGM for UI modules (ducking, etc.)
    window.__ENGSTUDIO_BGM__ = this.audioEl;
    window.dispatchEvent(new CustomEvent("engstudio:bgm", { detail: { audio: this.audioEl } }));

    const setupAnalyser = () => {
      try {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.audioSource = this.audioCtx.createMediaElementSource(this.audioEl);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 256;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.audioSource.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
        this.isPlaying = true;
      } catch (e) {
        console.warn("Audio analyser setup failed:", e);
      }
    };

    try {
      await this.audioEl.play();
      setupAnalyser();
    } catch (e) {
      console.warn("Audio autoplay blocked. Click once to enable audio.", e);

      const unlock = async () => {
        try {
          await this.audioEl.play();
          setupAnalyser();

          window.__ENGSTUDIO_BGM__ = this.audioEl;
          window.dispatchEvent(new CustomEvent("engstudio:bgm", { detail: { audio: this.audioEl } }));

          document.removeEventListener("pointerdown", unlock, true);
          document.removeEventListener("keydown", unlock, true);
        } catch {}
      };
      document.addEventListener("pointerdown", unlock, true);
      document.addEventListener("keydown", unlock, true);
    }
  }

  get muted() { return localStorage.getItem(MUTE_KEY) === "1"; }
  set muted(on) {
    localStorage.setItem(MUTE_KEY, on ? "1" : "0");
    if (this.audioEl) this.audioEl.muted = on;
  }

  _onResize() {
    if (!this.camera || !this.renderer || !this.composer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  // Xoay và nhún theo nhạc. Cảnh nào đặt model theo toạ độ thì phải ghi đè hàm này.
  _animateModel(step) {
    this.modelGroup.rotation.y += 0.005 * step;
    const s = 1 + this.bass * 0.2;
    this.modelGroup.scale.lerp(this._tmpVec3.set(s, s, s), 0.1 * step);
  }

  // hook for subclass
  _postUpdate(/* dt, step */) {}

  _tick() {
    if (!this._running) return;
    this._raf = requestAnimationFrame(this._tick);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this._lastNow) / 1000);
    this._lastNow = now;

    // keep old "feel": trước ~0.6 units/sec (0.01 * 60)
    this.time += dt * 0.6;

    const step = Math.min(2.5, dt * 60);

    // Audio analysis
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteFrequencyData(this.dataArray);

      let b = 0, t = 0;
      for (let i = 0; i < 10; i++) b += this.dataArray[i];
      for (let i = 50; i < 128; i++) t += this.dataArray[i];

      this.bass = (b / 10) / 255;
      this.treble = (t / 78) / 255;
    }

    if (this.activeModel) this._animateModel(step);

    this._postUpdate(dt, step);

    // particles: có thể skip frame nếu muốn
    this._frame++;
    if (this.CONFIG.particleUpdateEvery <= 1 || (this._frame % this.CONFIG.particleUpdateEvery) === 0) {
      this._updateParticles(step);
    }

    this.composer.render();
  }

  _updateParticles(step) {
    if (!this.geometry || !this.particles) return;

    const p = this.geometry.attributes.position.array;
    const c = this.geometry.attributes.color.array;

    const beatScale = 1 + this.bass * 1.5;

    const hs = this.getHandState?.();
    const handOk = !!(hs && hs.isHandDetected && hs.hand3D);

    const hx = handOk ? hs.hand3D.x : 0;
    const hy = handOk ? hs.hand3D.y : 0;

    const isPinching = handOk ? !!hs.isPinching : false;
    const isClosed = handOk ? !!hs.isFist : false;

    // thresholds squared (tránh sqrt)
    const rClose2  = 80 * 80;
    const rPinch2  = 60 * 60;
    const rNear2   = 50 * 50;

    for (let i = 0; i < this.CONFIG.particleCount; i++) {
      const i3 = i * 3;

      let ix = p[i3], iy = p[i3 + 1], iz = p[i3 + 2];
      const ox = this.originalPositions[i3], oy = this.originalPositions[i3 + 1], oz = this.originalPositions[i3 + 2];

      let vx = 0, vy = 0, vz = 0;

      if (handOk) {
        const dx = hx - ix;
        const dy = hy - iy;
        const d2 = dx * dx + dy * dy;

        if (isClosed && d2 < rClose2) {
          vx += dx * 0.1; vy += dy * 0.1;
        } else if (isPinching && d2 < rPinch2) {
          vx += (Math.random() - 0.5) * 5;
          vy += (Math.random() - 0.5) * 5;
          vz += (Math.random() - 0.5) * 5;

          c[i3] = 1; c[i3 + 1] = 1; c[i3 + 2] = 0;
        } else if (d2 < rNear2) {
          vx += dx * 0.05; vy += dy * 0.05;
          c[i3] = 1; c[i3 + 1] = 0; c[i3 + 2] = 0.5;
        }
      }

      ix += (ox * beatScale - ix) * 0.05 * step + vx;
      iy += (oy * beatScale - iy) * 0.05 * step + vy;
      iz += (oz * beatScale - iz) * 0.05 * step + vz;

      p[i3] = ix; p[i3 + 1] = iy; p[i3 + 2] = iz;

      if (!handOk || !isPinching) {
        const flash = this.treble * 0.5;
        const star = this.CONFIG.starColors[i % this.CONFIG.starColors.length];
        c[i3]     += (star.r + flash - c[i3]) * 0.1 * step;
        c[i3 + 1] += (star.g + flash - c[i3 + 1]) * 0.1 * step;
        c[i3 + 2] += (star.b + flash - c[i3 + 2]) * 0.1 * step;
      }
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;

    this.particles.rotation.y += (0.001 + this.bass * 0.01) * step;
  }
}
