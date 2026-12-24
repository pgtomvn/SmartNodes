// js/handCursor.js
// Camera + MediaPipe -> con trỏ ảo. Mọi trang dùng chung file này.
import { setText } from "./i18n.js";
import { follow } from "./motion.js";
import { isFist, isPinching } from "./gesture.js";

const MP_HANDS = "https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/";
const MP_DRAWING = "https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1675466124/drawing_utils.js";
const FIRST_RESULT_TIMEOUT = 40_000;
const LOST_GRACE_MS = 350; // mất dấu tay ngắn hơn mức này thì coi như tay vẫn còn

const named = (name, message = name) => Object.assign(new Error(message), { name });
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const deadzone = (curr, next, dz) => (Math.abs(next - curr) < dz ? curr : next);

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = Object.assign(document.createElement("script"), { src, crossOrigin: "anonymous", onload: ok });
    s.onerror = () => { s.remove(); fail(named("TrackerLoadError", `Không tải được ${src}`)); };
    document.head.appendChild(s);
  });
}

export const HandCursor = (() => {
  const state = {
    started: false,
    isHandDetected: false,
    controlHand: null,

    cursorX: window.innerWidth / 2,
    cursorY: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2,

    isPinching: false,

    // dùng cho các hạt trong SpaceScene
    hand3D: null,
    isFist: false,
  };

  let cfg = {
    mirrorX: true,
    controlHandUser: "Right",
    maxNumHands: 2,
    modelComplexity: 0,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,

    followRate: 11, // càng lớn càng bám sát tay, càng nhỏ càng mượt
    deadzonePx: 2,

    handAnchorIndex: 9,
    hand3DScaleX: 180,
    hand3DScaleY: 120,

    showPreview: true,
    debugDraw: false,
    hoverSelectors: [".tile", ".back-btn", "button", "a", ".hang", ".spot", ".seg", ".shell"],

    onLost: null, // gọi khi camera hoặc bộ nhận tay ngừng giữa chừng
  };

  let videoEl, cursorEl, debugCanvas, debugCtx, statusEl;
  let hands = null, stream = null, lastHoverEl = null;
  let session = 0;       // tăng mỗi lần bật hoặc tắt, để vòng lặp cũ tự dừng
  let lastSeen = 0;
  let starting = null;   // { ok, fail } trong lúc chờ khung hình đầu tiên

  function setStatus(text, color) {
    if (!statusEl) return;
    setText(statusEl, text);
    statusEl.style.color = color;
  }

  function resizeDebugCanvas() {
    if (!debugCanvas) return;
    debugCanvas.width = window.innerWidth;
    debugCanvas.height = window.innerHeight;
  }

  function drawDebug(results) {
    if (!cfg.debugDraw || !debugCtx || typeof drawConnectors !== "function") return;
    debugCtx.clearRect(0, 0, debugCanvas.width, debugCanvas.height);
    for (const landmarks of results.multiHandLandmarks ?? []) {
      drawConnectors(debugCtx, landmarks, HAND_CONNECTIONS, { lineWidth: 2 });
      drawLandmarks(debugCtx, landmarks, { lineWidth: 1 });
    }
  }

  function hover(el) {
    if (lastHoverEl === el) return;
    lastHoverEl?.classList.remove("vhover");
    el?.classList.add("vhover");
    lastHoverEl = el;
  }

  function click(x, y) {
    const raw = document.elementFromPoint(x, y);
    const target = raw?.closest("button,a,.tile,.back-btn") || raw;
    if (!target) return;
    const opts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y };
    for (const type of ["mousedown", "mouseup", "click"]) target.dispatchEvent(new MouseEvent(type, opts));
    target.focus?.();
  }

  function releaseHand() {
    state.controlHand = null;
    state.isHandDetected = false;
    state.isPinching = false;
    state.hand3D = null;
    state.isFist = false;
    cursorEl?.classList.remove("clicking");
    if (cursorEl) cursorEl.style.display = "none";
    hover(null);
  }

  // MediaPipe tính nhãn trên ảnh chưa lật, nên tay phải của người chơi mang nhãn "Left".
  function pickHand(results) {
    const list = results.multiHandLandmarks ?? [], labels = results.multiHandedness ?? [];
    const other = { Right: "Left", Left: "Right" };
    const want = cfg.mirrorX ? other[cfg.controlHandUser] : cfg.controlHandUser;
    const i = labels.findIndex((h) => h.classification?.[0]?.label === want);
    return list[Math.max(i, 0)] ?? null;
  }

  function onResults(results) {
    starting?.ok();
    drawDebug(results);

    const h = pickHand(results);
    const now = performance.now();
    if (!h) {
      if (state.isHandDetected && now - lastSeen < LOST_GRACE_MS) return;
      releaseHand();
      setStatus("hand.none", "var(--hot, #9a5a12)");
      return;
    }
    const smooth = follow(cfg.followRate, state.isHandDetected ? (now - lastSeen) / 1000 : 0.033);
    lastSeen = now;
    state.controlHand = h;
    state.isHandDetected = true;

    const anchor = h[cfg.handAnchorIndex];
    state.hand3D = {
      x: (cfg.mirrorX ? 0.5 - anchor.x : anchor.x - 0.5) * cfg.hand3DScaleX,
      y: (0.5 - anchor.y) * cfg.hand3DScaleY,
      z: 0,
    };

    const video = { width: videoEl.videoWidth || 640, height: videoEl.videoHeight || 480 };
    state.isFist = isFist(h, video);

    const rawX = (cfg.mirrorX ? 1 - h[8].x : h[8].x) * window.innerWidth;
    state.targetX = deadzone(state.targetX, clamp(rawX, 0, window.innerWidth), cfg.deadzonePx);
    state.targetY = deadzone(state.targetY, clamp(h[8].y * window.innerHeight, 0, window.innerHeight), cfg.deadzonePx);
    state.cursorX = lerp(state.cursorX, state.targetX, smooth);
    state.cursorY = lerp(state.cursorY, state.targetY, smooth);

    cursorEl.style.left = `${state.cursorX}px`;
    cursorEl.style.top = `${state.cursorY}px`;
    cursorEl.style.display = "block";
    hover(document.elementFromPoint(state.cursorX, state.cursorY)?.closest(cfg.hoverSelectors.join(",")) ?? null);

    const was = state.isPinching;
    state.isPinching = isPinching(h, video, was);
    cursorEl.classList.toggle("clicking", state.isPinching);
    if (state.isPinching && !was) click(state.cursorX, state.cursorY);

    setStatus(state.isPinching ? "hand.holding" : "hand.seen", "var(--ink, #2b7a78)");
  }

  async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) throw named("InsecureContextError");
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
    stream.getVideoTracks()[0].addEventListener("ended", () => lose(named("CameraLostError")));
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;
    await videoEl.play();
  }

  async function openTracker() {
    for (const f of ["hands_solution_packed_assets.data", "hands_solution_simd_wasm_bin.wasm"]) {
      const ok = await fetch(MP_HANDS + f, { method: "HEAD" }).then((r) => r.ok, () => false);
      if (!ok) throw named("TrackerLoadError", `Không tải được ${f}`);
    }
    if (typeof window.Hands !== "function") await loadScript(`${MP_HANDS}hands.js`);
    if (cfg.debugDraw && typeof window.drawConnectors !== "function") await loadScript(MP_DRAWING);

    hands = new window.Hands({ locateFile: (file) => MP_HANDS + file });
    hands.setOptions({
      maxNumHands: cfg.maxNumHands,
      modelComplexity: cfg.modelComplexity,
      minDetectionConfidence: cfg.minDetectionConfidence,
      minTrackingConfidence: cfg.minTrackingConfidence,
    });
    hands.onResults(onResults);
  }

  async function pump(mine) {
    if (mine !== session) return;
    try {
      await hands.send({ image: videoEl });
    } catch (e) {
      console.error("Nhận tay bị lỗi:", e);
      if (mine === session) lose(named("TrackerLoadError", e?.message));
      return;
    }
    if (mine !== session) return;
    if (videoEl.requestVideoFrameCallback) videoEl.requestVideoFrameCallback(() => pump(mine));
    else requestAnimationFrame(() => pump(mine));
  }

  function lose(error) {
    if (starting) return starting.fail(error);
    if (!state.started) return;
    const { onLost } = cfg;
    stop();
    onLost?.(error);
  }

  // Hoàn tất khi MediaPipe đã xử lý xong khung hình đầu tiên. Lỗi thì dọn sạch để gọi lại được.
  async function start(options = {}) {
    if (state.started) return;
    cfg = { ...cfg, ...options };

    videoEl = document.getElementById("video-feed");
    cursorEl = document.getElementById("virtual-cursor");
    statusEl = document.getElementById("track-display");
    debugCanvas = document.getElementById("output-canvas");
    debugCtx = debugCanvas?.getContext("2d") ?? null;
    if (!videoEl || !cursorEl) throw new Error("Thiếu #video-feed hoặc #virtual-cursor.");
    resizeDebugCanvas();
    window.addEventListener("resize", resizeDebugCanvas);

    const mine = ++session;
    let timer;
    try {
      await openCamera();
      await openTracker();
      state.started = true;
      videoEl.classList.toggle("show", cfg.showPreview);
      const ready = new Promise((ok, fail) => {
        starting = { ok, fail };
        timer = setTimeout(() => fail(named("TrackerLoadError", "Bộ nhận tay không phản hồi")), FIRST_RESULT_TIMEOUT);
      });
      pump(mine);
      await ready;
    } catch (e) {
      stop();
      throw e;
    } finally {
      clearTimeout(timer);
      starting = null;
    }
  }

  function stop() {
    session++;
    window.removeEventListener("resize", resizeDebugCanvas);
    for (const t of stream?.getTracks() ?? []) t.stop();
    stream = null;
    hands = null;
    state.started = false;
    videoEl?.classList.remove("show");
    if (videoEl) videoEl.srcObject = null;
    releaseHand();
    setStatus("hand.off", "var(--soft, #4d7480)");
  }

  return { state, start, stop };
})();
