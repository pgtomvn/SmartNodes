import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const DEBUG = new URLSearchParams(location.search).has("debug");
document.body.classList.toggle("debug", DEBUG);
window.__ENG_DEBUG__ = DEBUG;

/* ===================== CONFIG ===================== */
const CONFIG = {
  particleCount: 12000,
  baseColor: new THREE.Color("#00f0ff"),
  activeColor: new THREE.Color("#ff0055"),
  bloomStrength: 1.5,
  bloomRadius: 0.5,
  bloomThreshold: 0,
};

/* ===================== ASSETS ===================== */
const ASSETS = {
  music: "assets/audio/soundtrack.mp3",
  model: "assets/models/main.glb",
};

/* ===================== HAND CONTROL ===================== */
const MIRROR_X = true;
const CONTROL_HAND_USER = "Right";

const CURSOR_SMOOTHING = 0.28;
const CURSOR_DEADZONE_PX = 2;
const PINCH_THRESHOLD = 0.05;
const FIST_THRESHOLD = 0.25;

const DEBUG_DRAW_HANDS = true;
const MP_HANDS_VERSION = "0.4.1675469240";

/* ===================== GLOBALS ===================== */
let scene, camera, renderer, composer, bloomPass;
let particles, geometry, material;
let positions, originalPositions;
let modelGroup, activeModel;
let time = 0;

// Audio
let audioCtx, analyser, dataArray, audioSource;
let bass = 0, mid = 0, treble = 0;
let isPlaying = false;

// MediaPipe state
let isHandDetected = false;
let controlHand = null;
let lastHandLabel = "";

// Cursor
const cursorEl = document.getElementById("virtual-cursor");
let cursorX = window.innerWidth / 2;
let cursorY = window.innerHeight / 2;
let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let isClicking = false;

// HUD
const trackDisplay = document.getElementById("track-display");

// Debug canvas
const debugCanvas = document.getElementById("output-canvas");
const debugCtx = debugCanvas ? debugCanvas.getContext("2d") : null;

// mediapipe runtime
let mpFatal = false;
let mpStarted = false;

// Portal UI
const portalUI = document.getElementById("portal-ui");
const btnLang = document.getElementById("btn-language");
const btnCode = document.getElementById("btn-code");

// Transition UI
const transitionEl = document.getElementById("transition-overlay");
const loadingTitleEl = document.getElementById("loading-title");
const loadingFillEl = document.getElementById("loading-fill");

/* ===================== TRANSITION STATE ===================== */
const transitionState = {
  active: false,
  mode: "",
  url: "",
  t0: 0,
  duration: 1400,
  progress: 0,
  target3D: new THREE.Vector3(0, 0, 0),
  color: new THREE.Color("#00f0ff"),
};

let vhoverEl = null;

/* ===================== UTILS ===================== */
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function applyDeadzone(curr, next, dz) {
  return Math.abs(next - curr) < dz ? curr : next;
}
function setHUD(text, color = "#00ff88") {
  if (!trackDisplay) return;
  trackDisplay.innerText = text;
  trackDisplay.style.color = color;
}
function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/* ===================== INIT THREE ===================== */
function init() {
  const container = document.getElementById("canvas-container");

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.002);

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 80;

  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ReinhardToneMapping;
  container.appendChild(renderer.domElement);

  const renderScene = new RenderPass(scene, camera);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
  bloomPass.threshold = CONFIG.bloomThreshold;
  bloomPass.strength = CONFIG.bloomStrength;
  bloomPass.radius = CONFIG.bloomRadius;

  composer = new EffectComposer(renderer);
  composer.addPass(renderScene);
  composer.addPass(bloomPass);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.05));

  const sunLight = new THREE.DirectionalLight(0xffaa00, 2);
  sunLight.position.set(50, 50, 50);
  scene.add(sunLight);

  const rimLight = new THREE.PointLight(0x00f0ff, 3, 100);
  rimLight.position.set(-20, 10, 20);
  scene.add(rimLight);

  // hidden guide
  const handGeo = new THREE.SphereGeometry(3, 32, 32);
  const handMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.0, wireframe: true });
  window.handGuide = new THREE.Mesh(handGeo, handMat);
  window.handGuide.visible = false;
  scene.add(window.handGuide);

  createParticles();
  modelGroup = new THREE.Group();
  scene.add(modelGroup);

  resizeDebugCanvas();
  window.addEventListener("resize", () => {
    onWindowResize();
    resizeDebugCanvas();
  });

  animate();
}

/* ===================== PARTICLES ===================== */
function createParticles() {
  geometry = new THREE.BufferGeometry();
  positions = new Float32Array(CONFIG.particleCount * 3);
  originalPositions = new Float32Array(CONFIG.particleCount * 3);
  const colors = new Float32Array(CONFIG.particleCount * 3);
  const sizes = new Float32Array(CONFIG.particleCount);
  const colorObj = new THREE.Color();

  for (let i = 0; i < CONFIG.particleCount; i++) {
    const i3 = i * 3;
    const r = Math.random() * 60 + 20;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi);

    positions[i3] = x; positions[i3 + 1] = y; positions[i3 + 2] = z;
    originalPositions[i3] = x; originalPositions[i3 + 1] = y; originalPositions[i3 + 2] = z;

    colorObj.set(CONFIG.baseColor);
    colors[i3] = colorObj.r; colors[i3 + 1] = colorObj.g; colors[i3 + 2] = colorObj.b;
    sizes[i] = Math.random();
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

  const canvas = document.createElement("canvas");
  canvas.width = 32; canvas.height = 32;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 32, 32);

  const texture = new THREE.Texture(canvas);
  texture.needsUpdate = true;

  material = new THREE.PointsMaterial({
    size: 0.8,
    map: texture,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  });

  particles = new THREE.Points(geometry, material);
  scene.add(particles);
}

/* ===================== MODEL + AUDIO ===================== */
const gltfLoader = new GLTFLoader();

const audioEl = new Audio();
audioEl.crossOrigin = "anonymous";
audioEl.loop = true;
audioEl.src = ASSETS.music;

function loadAutoModel() {
  console.log("Loading model:", ASSETS.model);
  gltfLoader.load(
    ASSETS.model,
    (gltf) => {
      if (activeModel) modelGroup.remove(activeModel);
      activeModel = gltf.scene;

      const box = new THREE.Box3().setFromObject(activeModel);
      const size = new THREE.Vector3();
      box.getSize(size);

      const maxDim = Math.max(size.x, size.y, size.z);
      const scaleFactor = 35 / maxDim;

      activeModel.scale.setScalar(scaleFactor);
      activeModel.position.y = -10;

      activeModel.traverse((node) => {
        if (node.isMesh && node.material) {
          node.material.emissive = new THREE.Color(0x222244);
          node.material.emissiveIntensity = 0.4;
        }
      });

      modelGroup.add(activeModel);
    },
    undefined,
    (error) => {
      console.error("Model load error:", error);
      setHUD("MODEL LOAD FAILED", "#ff0055");
    }
  );
}

/* ===================== ANIMATE LOOP ===================== */
function animate() {
  requestAnimationFrame(animate);
  time += 0.01;

  // Audio analysis
  if (analyser && isPlaying) {
    analyser.getByteFrequencyData(dataArray);
    let b = 0, m = 0, t = 0;
    for (let i = 0; i < 10; i++) b += dataArray[i];
    for (let i = 10; i < 50; i++) m += dataArray[i];
    for (let i = 50; i < 128; i++) t += dataArray[i];
    bass = (b / 10) / 255;
    mid = (m / 40) / 255;
    treble = (t / 78) / 255;
  }

  // Model animation
  if (activeModel) {
    modelGroup.rotation.y += 0.005;
    const targetScale = 1 + bass * 0.2;
    modelGroup.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
  }

  // Transition update
  updateTransition();

  // Particles + cursor
  updateParticles();

  composer.render();
}

/* ===================== CURSOR + PARTICLES ===================== */
function updateParticles() {
  if (!geometry) return;

  // nếu đang transition => chạy warp mode
  if (transitionState.active) {
    updateParticlesTransition();
    return;
  }

  const p = geometry.attributes.position.array;
  const c = geometry.attributes.color.array;

  let handPos3D = null;
  let isPinching = false;
  let isClosed = false;

  if (isHandDetected && controlHand) {
    const h = controlHand;

    const rawX = (MIRROR_X ? (1 - h[8].x) : h[8].x) * window.innerWidth;
    const rawY = h[8].y * window.innerHeight;

    const clampedX = clamp(rawX, 0, window.innerWidth);
    const clampedY = clamp(rawY, 0, window.innerHeight);

    targetX = applyDeadzone(targetX, clampedX, CURSOR_DEADZONE_PX);
    targetY = applyDeadzone(targetY, clampedY, CURSOR_DEADZONE_PX);

    cursorX = lerp(cursorX, targetX, CURSOR_SMOOTHING);
    cursorY = lerp(cursorY, targetY, CURSOR_SMOOTHING);

    if (cursorEl) {
      cursorEl.style.left = `${cursorX}px`;
      cursorEl.style.top = `${cursorY}px`;
      cursorEl.style.display = "block";
    }

    // virtual hover portals (mouse-free)
    updateVirtualHover(cursorX, cursorY);

    const dPinch = Math.hypot(h[8].x - h[4].x, h[8].y - h[4].y);
    if (dPinch < PINCH_THRESHOLD) {
      isPinching = true;
      cursorEl?.classList.add("clicking");
      if (!isClicking) {
        isClicking = true;
        triggerVirtualClick(cursorX, cursorY);
      }
    } else {
      cursorEl?.classList.remove("clicking");
      isClicking = false;
    }

    const dFist = Math.hypot(h[12].x - h[0].x, h[12].y - h[0].y);
    if (dFist < FIST_THRESHOLD) isClosed = true;

    const x3D = (0.5 - h[9].x) * 180;
    const y3D = (0.5 - h[9].y) * 120;
    window.handGuide?.position.set(x3D, y3D, 20);
    handPos3D = new THREE.Vector3(x3D, y3D, 0);

    if (isClosed) setHUD("MODE: BLACK HOLE", "#ff0055");
    else if (isPinching) setHUD("MODE: INTERACT / CLICK", "#ffff00");
    else setHUD(`MODE: HOVER (mp:${lastHandLabel} => ${CONTROL_HAND_USER})`, "#00ff88");
  } else {
    if (cursorEl) cursorEl.style.display = "none";
    if (mpStarted) setHUD("NO HAND", "#aaa");
  }

  // particles normal
  for (let i = 0; i < CONFIG.particleCount; i++) {
    const i3 = i * 3;
    let ix = p[i3], iy = p[i3 + 1], iz = p[i3 + 2];
    const ox = originalPositions[i3], oy = originalPositions[i3 + 1], oz = originalPositions[i3 + 2];

    const beatScale = 1 + bass * 1.5;
    let vx = 0, vy = 0, vz = 0;

    if (handPos3D) {
      const dx = handPos3D.x - ix;
      const dy = handPos3D.y - iy;
      const dz = handPos3D.z - iz;
      const dist2D = Math.sqrt(dx * dx + dy * dy);

      if (isClosed && dist2D < 80) {
        vx += dx * 0.1; vy += dy * 0.1; vz += dz * 0.1;
      } else if (isPinching && dist2D < 60) {
        vx += (Math.random() - 0.5) * 5;
        vy += (Math.random() - 0.5) * 5;
        vz += (Math.random() - 0.5) * 5;
        c[i3] = 1; c[i3 + 1] = 1; c[i3 + 2] = 0;
      } else if (dist2D < 50) {
        vx += dx * 0.05; vy += dy * 0.05; vz += dz * 0.05;
        c[i3] = 1; c[i3 + 1] = 0; c[i3 + 2] = 0.5;
      }
    }

    ix += (ox * beatScale - ix) * 0.05 + vx;
    iy += (oy * beatScale - iy) * 0.05 + vy;
    iz += (oz * beatScale - iz) * 0.05 + vz;

    p[i3] = ix; p[i3 + 1] = iy; p[i3 + 2] = iz;

    if (!handPos3D || !isPinching) {
      const flash = treble * 0.5;
      c[i3] += (CONFIG.baseColor.r + flash - c[i3]) * 0.1;
      c[i3 + 1] += (CONFIG.baseColor.g + flash - c[i3 + 1]) * 0.1;
      c[i3 + 2] += (CONFIG.baseColor.b + flash - c[i3 + 2]) * 0.1;
    }
  }

  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;
  particles.rotation.y += 0.001 + bass * 0.01;
}

/* ===================== TRANSITION PARTICLES ===================== */
function updateParticlesTransition() {
  const p = geometry.attributes.position.array;
  const c = geometry.attributes.color.array;

  const warp = 1 + transitionState.progress * 4;
  const center = transitionState.target3D;
  const tint = transitionState.color;

  for (let i = 0; i < CONFIG.particleCount; i++) {
    const i3 = i * 3;
    let ix = p[i3], iy = p[i3 + 1], iz = p[i3 + 2];

    const dx = center.x - ix;
    const dy = center.y - iy;
    const dist2D = Math.sqrt(dx * dx + dy * dy);

    // hút mạnh dần
    if (dist2D < 140) {
      ix += dx * 0.01 * warp;
      iy += dy * 0.01 * warp;
      iz += (0 - iz) * 0.01 * warp;
    }

    // swirl
    ix += (-dy) * 0.0006 * warp;
    iy += (dx) * 0.0006 * warp;

    // tint
    c[i3]     += (tint.r - c[i3]) * 0.08;
    c[i3 + 1] += (tint.g - c[i3 + 1]) * 0.08;
    c[i3 + 2] += (tint.b - c[i3 + 2]) * 0.08;

    p[i3] = ix; p[i3 + 1] = iy; p[i3 + 2] = iz;
  }

  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;

  particles.rotation.y += 0.02 * warp;
}

/* ===================== VIRTUAL CLICK ===================== */
function triggerVirtualClick(x, y) {
  if (cursorEl) cursorEl.style.visibility = "hidden";
  const element = document.elementFromPoint(x, y);
  if (cursorEl) cursorEl.style.visibility = "visible";
  if (!element) return;

  const eventOpts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y };
  element.dispatchEvent(new MouseEvent("mousedown", eventOpts));
  setTimeout(() => element.dispatchEvent(new MouseEvent("mouseup", eventOpts)), 120);
  element.click?.();
}

/* ===================== VIRTUAL HOVER (PORTALS) ===================== */
function updateVirtualHover(x, y) {
  if (!cursorEl || cursorEl.style.display === "none") return;

  cursorEl.style.visibility = "hidden";
  const el = document.elementFromPoint(x, y);
  cursorEl.style.visibility = "visible";

  const isPortal = el && el.classList && el.classList.contains("portal-btn");

  if (vhoverEl && vhoverEl !== el) vhoverEl.classList.remove("vhover");
  if (isPortal) {
    el.classList.add("vhover");
    vhoverEl = el;
  } else {
    vhoverEl = null;
  }
}

/* ===================== RESIZE ===================== */
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}
function resizeDebugCanvas() {
  if (!debugCanvas) return;
  debugCanvas.width = window.innerWidth;
  debugCanvas.height = window.innerHeight;
}

/* ===================== DEBUG DRAW ===================== */
function drawDebug(results) {
  if (!DEBUG_DRAW_HANDS) return;
  if (!debugCtx || !debugCanvas) return;
  if (typeof drawConnectors !== "function" || typeof drawLandmarks !== "function") return;

  debugCtx.save();
  debugCtx.clearRect(0, 0, debugCanvas.width, debugCanvas.height);

  const lms = results.multiHandLandmarks ?? [];
  for (const landmarks of lms) {
    drawConnectors(debugCtx, landmarks, HAND_CONNECTIONS, { lineWidth: 2 });
    drawLandmarks(debugCtx, landmarks, { lineWidth: 1 });
  }
  debugCtx.restore();
}

/* ===================== MEDIAPIPE ===================== */
async function startMediaPipe() {
  const videoElement = document.getElementById("video-feed");
  videoElement.classList.add("show");

  const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${MP_HANDS_VERSION}/`;

  // preflight nhẹ (tránh abort do mismatch)
  const mustHave = ["hands_solution_packed_assets.data", "hands_solution_simd_wasm_bin.wasm"];
  for (const f of mustHave) {
    try {
      const r = await fetch(MP_BASE + f, { method: "HEAD", cache: "no-store" });
      if (!r.ok) throw new Error("bad status");
    } catch {
      setHUD(`MP ASSET FAIL: ${f}`, "#ff0055");
      mpFatal = true;
      return;
    }
  }

  const hands = new Hands({ locateFile: (file) => MP_BASE + file });

  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 0,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
  });

  hands.onResults((results) => {
    const lms = results.multiHandLandmarks ?? [];
    const handed = results.multiHandedness ?? [];

    // tay phải người dùng: mirror => label Left
    const want = (MIRROR_X ? "Left" : "Right");
    let idx = handed.findIndex(h => (h.classification?.[0]?.label || "") === want);
    if (idx === -1) idx = 0;

    controlHand = lms[idx] ?? null;
    isHandDetected = !!controlHand;
    lastHandLabel = handed[idx]?.classification?.[0]?.label || "Unknown";

    drawDebug(results);
  });

  const cam = new Camera(videoElement, {
    onFrame: async () => {
      if (mpFatal) return;
      try {
        await hands.send({ image: videoElement });
      } catch (err) {
        console.error("hands.send failed:", err);
        setHUD("MEDIAPIPE RUNTIME ABORT", "#ff0055");
        mpFatal = true;
      }
    },
    width: 640,
    height: 480
  });

  cam.start();
  mpStarted = true;
  setHUD("MEDIAPIPE OK - SHOW RIGHT HAND", "#00ff88");
}

/* ===================== PORTAL TRANSITION ===================== */
function beginTransition(mode, url, btnEl) {
  if (transitionState.active) return;

  transitionState.active = true;
  transitionState.mode = mode;
  transitionState.url = url;
  transitionState.t0 = performance.now();
  transitionState.progress = 0;

  transitionState.color.set(mode === "code" ? "#ff0055" : "#00f0ff");

  // portal center => map sang 3D
  const rect = btnEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const screenX = cx / window.innerWidth;
  const screenY = cy / window.innerHeight;

  const rawX = MIRROR_X ? (1 - screenX) : screenX;
  const rawY = screenY;

  const x3D = (0.5 - rawX) * 180;
  const y3D = (0.5 - rawY) * 120;
  transitionState.target3D.set(x3D, y3D, 0);

  // show overlay
  transitionEl?.classList.add("show");
  if (loadingTitleEl) {
    loadingTitleEl.textContent = mode === "code" ? "ĐANG VÀO CODE BLOCKS..." : "ĐANG VÀO LANGUAGE...";
  }
  if (loadingFillEl) loadingFillEl.style.width = "0%";

  // fade portal UI
  if (portalUI) portalUI.style.opacity = "0.0";

  // cinematic: hide cursor
  if (cursorEl) cursorEl.style.display = "none";
}

function updateTransition() {
  if (!transitionState.active) return;

  const now = performance.now();
  const p = clamp((now - transitionState.t0) / transitionState.duration, 0, 1);
  transitionState.progress = p;
  const e = easeInOut(p);

  if (loadingFillEl) loadingFillEl.style.width = `${Math.floor(p * 100)}%`;

  // bloom warp
  if (bloomPass) {
    bloomPass.strength = 1.5 + e * 3.0;
    bloomPass.radius = 0.5 + e * 0.8;
  }

  if (transitionEl) transitionEl.style.opacity = `${0.85 + e * 0.15}`;

  if (p >= 1) window.location.href = transitionState.url;
}

function setupPortalUI() {
  // portal UI ẩn mặc định (CSS hidden)
  // chỉ show sau khi start camera
  const langUrl = btnLang?.dataset?.target || "language.html";
  const codeUrl = btnCode?.dataset?.target || "code.html";

  btnLang?.addEventListener("click", () => beginTransition("language", langUrl, btnLang));
  btnCode?.addEventListener("click", () => beginTransition("code", codeUrl, btnCode));
}
setupPortalUI();

/* ===================== START BUTTON ===================== */
const startBtn = document.getElementById("start-btn");
const overlay = document.getElementById("setup-screen");

if (startBtn) {
  startBtn.addEventListener("click", async () => {
    overlay && (overlay.style.opacity = 0);
    setTimeout(() => overlay && (overlay.style.display = "none"), 800);

    setHUD("SYSTEM ACTIVE - LOADING ASSETS...", "#00ff88");

    // show portal UI AFTER start
    if (portalUI) {
      portalUI.classList.remove("hidden");
      portalUI.classList.add("show");
      portalUI.style.opacity = "1.0";
    }

    // persist: để pages auto-start (bạn làm ở page sau)
    localStorage.setItem("engstudio_cam_ready", "1");

    loadAutoModel();

    // audio
    try {
      await audioEl.play();
      setHUD("SYSTEM ONLINE - AUDIO PLAYING", "#00ff88");

      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioSource = audioCtx.createMediaElementSource(audioEl);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      audioSource.connect(analyser);
      analyser.connect(audioCtx.destination);
      isPlaying = true;
    } catch (e) {
      console.warn("Audio blocked:", e);
      setHUD("AUDIO BLOCKED (INTERACT TO PLAY)", "#ffff00");
    }

    await startMediaPipe();
  });
}

/* ===================== BOOT ===================== */
init();
