// js/handCursor.js
export const HandCursor = (() => {
  const state = {
    started: false,
    isHandDetected: false,
    lastHandLabel: "",
    controlHand: null,

    cursorX: window.innerWidth / 2,
    cursorY: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2,

    isPinching: false,
    isClicking: false,

    // ✅ NEW: dùng cho SpaceScene particles
    hand3D: null,     // {x,y,z}
    isFist: false,    // nắm tay (black hole mode)
  };

  let cfg = {
    mirrorX: true,
    controlHandUser: "Right",
    mpVersion: "0.4.1675469240",

    maxNumHands: 2,
    modelComplexity: 0,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,

    smoothing: 0.28,
    deadzonePx: 2,
    pinchThreshold: 0.05,

    // ✅ NEW: giống index
    fistThreshold: 0.25,      // giống FIST_THRESHOLD ở index
    handAnchorIndex: 9,       // giống index dùng landmark 9
    hand3DScaleX: 180,
    hand3DScaleY: 120,

    showPreview: true,
    previewShowClass: "show",

    debugDraw: true,

    hoverSelectors: [".tile", ".back-btn", "button", "a"],
    vhoverClass: "vhover",

    videoId: "video-feed",
    cursorId: "virtual-cursor",
    debugCanvasId: "output-canvas",
    statusElId: "track-display",

    enablePinchClick: true,

    // chống rung pinch
    pinchOnThreshold: 0.05,
    pinchOffThreshold: 0.065,
  };

  let videoEl, cursorEl, debugCanvas, debugCtx, statusEl;
  let hands = null;
  let stream = null;
  let busy = false;
  let rafId = 0;
  let lastHoverEl = null;
  let fatal = false;

  function desiredMediapipeLabel() {
    if (!cfg.mirrorX) return cfg.controlHandUser;
    return cfg.controlHandUser === "Right" ? "Left" : "Right";
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const applyDeadzone = (curr, next, dz) => (Math.abs(next - curr) < dz ? curr : next);

  function setStatus(text, color = "#00ff88") {
    if (!statusEl) return;
    statusEl.innerText = text;
    statusEl.style.color = color;
  }

  function resizeDebugCanvas() {
    if (!debugCanvas) return;
    debugCanvas.width = window.innerWidth;
    debugCanvas.height = window.innerHeight;
  }

  function drawDebug(results) {
    if (!cfg.debugDraw) return;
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

  function closestMatch(el) {
    if (!el) return null;
    const sel = cfg.hoverSelectors.join(",");
    return el.closest?.(sel) || null;
  }

  function updateVHover(x, y) {
    if (!cursorEl || cursorEl.style.display === "none") return;

    cursorEl.style.visibility = "hidden";
    const raw = document.elementFromPoint(x, y);
    cursorEl.style.visibility = "visible";

    const hit = closestMatch(raw);

    if (lastHoverEl && lastHoverEl !== hit) lastHoverEl.classList.remove(cfg.vhoverClass);
    if (hit) {
      hit.classList.add(cfg.vhoverClass);
      lastHoverEl = hit;
    } else {
      lastHoverEl = null;
    }
  }

  function pickClickableTarget(x, y) {
    cursorEl.style.visibility = "hidden";
    const raw = document.elementFromPoint(x, y);
    cursorEl.style.visibility = "visible";
    if (!raw) return null;

    return raw.closest?.("button,a,.tile,.back-btn") || closestMatch(raw) || raw;
  }

  function triggerVirtualClick(x, y) {
    const target = pickClickableTarget(x, y);
    if (!target) return;

    const opts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y };
    target.dispatchEvent(new MouseEvent("mousedown", opts));
    target.dispatchEvent(new MouseEvent("mouseup", opts));
    target.dispatchEvent(new MouseEvent("click", opts));
    target.focus?.();
  }

  function onResults(results) {
    const lms = results.multiHandLandmarks ?? [];
    const handed = results.multiHandedness ?? [];

    state.controlHand = null;
    state.isHandDetected = false;
    state.lastHandLabel = "";
    state.hand3D = null;     // ✅ reset
    state.isFist = false;    // ✅ reset

    if (lms.length > 0) {
      const want = desiredMediapipeLabel();
      let idx = handed.findIndex((h) => (h.classification?.[0]?.label || "") === want);
      if (idx === -1) idx = 0;

      state.controlHand = lms[idx] ?? null;
      state.isHandDetected = !!state.controlHand;
      state.lastHandLabel = handed[idx]?.classification?.[0]?.label || "Unknown";
    }

    if (!state.isHandDetected || !state.controlHand) {
      if (cursorEl) cursorEl.style.display = "none";
      setStatus("NO HAND", "#aaa");
      drawDebug(results);
      return;
    }

    const h = state.controlHand;

    // ✅ NEW: hand3D giống index (landmark 9)
    const anchor = h[cfg.handAnchorIndex] || h[9] || h[0];
    const normX = cfg.mirrorX ? (0.5 - anchor.x) : (anchor.x - 0.5);
    const normY = (0.5 - anchor.y);
    state.hand3D = {
      x: normX * cfg.hand3DScaleX,
      y: normY * cfg.hand3DScaleY,
      z: 0,
    };

    // ✅ NEW: fist detection giống index (12 ↔ 0)
    const dFist = Math.hypot(h[12].x - h[0].x, h[12].y - h[0].y);
    state.isFist = dFist < cfg.fistThreshold;

    // cursor mapping (landmark 8)
    const rawX = (cfg.mirrorX ? (1 - h[8].x) : h[8].x) * window.innerWidth;
    const rawY = h[8].y * window.innerHeight;

    const clampedX = clamp(rawX, 0, window.innerWidth);
    const clampedY = clamp(rawY, 0, window.innerHeight);

    state.targetX = applyDeadzone(state.targetX, clampedX, cfg.deadzonePx);
    state.targetY = applyDeadzone(state.targetY, clampedY, cfg.deadzonePx);

    state.cursorX = lerp(state.cursorX, state.targetX, cfg.smoothing);
    state.cursorY = lerp(state.cursorY, state.targetY, cfg.smoothing);

    if (cursorEl) {
      cursorEl.style.left = `${state.cursorX}px`;
      cursorEl.style.top = `${state.cursorY}px`;
      cursorEl.style.display = "block";
    }

    updateVHover(state.cursorX, state.cursorY);

    // pinch
    const dPinch = Math.hypot(h[8].x - h[4].x, h[8].y - h[4].y);
    state.isPinching = dPinch < cfg.pinchThreshold;

    if (state.isPinching) {
      cursorEl?.classList.add("clicking");
      if (!state.isClicking) {
        state.isClicking = true;
        triggerVirtualClick(state.cursorX, state.cursorY);
      }
    } else {
      cursorEl?.classList.remove("clicking");
      state.isClicking = false;
    }

    // ✅ Status giống index vibe
    if (state.isFist) setStatus(`MODE: BLACK HOLE (mp:${state.lastHandLabel})`, "#ff0055");
    else if (state.isPinching) setStatus(`MODE: INTERACT / CLICK (mp:${state.lastHandLabel})`, "#ffff00");
    else setStatus(`MODE: HOVER (mp:${state.lastHandLabel})`, "#00ff88");

    drawDebug(results);
  }

  async function waitVideoReady() {
    if (!videoEl) return;
    if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) return;
    await new Promise((res) => {
      const done = () => {
        videoEl.removeEventListener("loadeddata", done);
        videoEl.removeEventListener("loadedmetadata", done);
        res();
      };
      videoEl.addEventListener("loadeddata", done, { once: true });
      videoEl.addEventListener("loadedmetadata", done, { once: true });
    });
  }

  async function preflightAssets(base) {
    const mustHave = ["hands_solution_packed_assets.data", "hands_solution_simd_wasm_bin.wasm"];
    for (const f of mustHave) {
      try {
        const r = await fetch(base + f, { method: "HEAD", cache: "no-store" });
        if (!r.ok) throw new Error("bad status");
      } catch (e) {
        setStatus(`MP ASSET FAIL: ${f}`, "#ff0055");
        fatal = true;
        throw e;
      }
    }
  }

  async function start(options = {}) {
    if (state.started) return;
    cfg = { ...cfg, ...options };

    videoEl = document.getElementById(cfg.videoId);
    cursorEl = document.getElementById(cfg.cursorId);
    debugCanvas = document.getElementById(cfg.debugCanvasId);
    debugCtx = debugCanvas ? debugCanvas.getContext("2d") : null;
    statusEl = document.getElementById(cfg.statusElId);

    if (!videoEl || !cursorEl) throw new Error("Missing #video-feed or #virtual-cursor.");

    resizeDebugCanvas();
    window.addEventListener("resize", resizeDebugCanvas);

    if (cfg.showPreview) videoEl.classList.add(cfg.previewShowClass);
    videoEl.style.pointerEvents = "none";

    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    });

    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.playsInline = true;
    await videoEl.play();
    await waitVideoReady();

    const base = `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${cfg.mpVersion}/`;
    await preflightAssets(base);

    hands = new Hands({ locateFile: (file) => base + file });

    hands.setOptions({
      maxNumHands: cfg.maxNumHands,
      modelComplexity: cfg.modelComplexity,
      minDetectionConfidence: cfg.minDetectionConfidence,
      minTrackingConfidence: cfg.minTrackingConfidence,
    });

    hands.onResults(onResults);

    state.started = true;
    setStatus("CAMERA ON - SHOW RIGHT HAND", "#00ff88");

    const loop = async () => {
      if (!state.started || !hands || !videoEl || fatal) return;

      if (videoEl.requestVideoFrameCallback) {
        videoEl.requestVideoFrameCallback(async () => {
          if (!state.started || busy || fatal) return loop();
          busy = true;
          try {
            await hands.send({ image: videoEl });
          } catch (e) {
            console.error("hands.send failed:", e);
            setStatus("MEDIAPIPE ERROR", "#ff0055");
            fatal = true;
          } finally {
            busy = false;
            loop();
          }
        });
      } else {
        rafId = requestAnimationFrame(loop);
        if (busy || fatal) return;
        busy = true;
        try {
          await hands.send({ image: videoEl });
        } catch (e) {
          console.error("hands.send failed:", e);
          setStatus("MEDIAPIPE ERROR", "#ff0055");
          fatal = true;
        } finally {
          busy = false;
        }
      }
    };

    loop();
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;

    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      stream = null;
    }

    fatal = false;
    state.started = false;
    state.isHandDetected = false;
    state.controlHand = null;
    state.hand3D = null;
    state.isFist = false;

    if (cursorEl) cursorEl.style.display = "none";
    if (videoEl) videoEl.classList.remove(cfg.previewShowClass);

    if (lastHoverEl) lastHoverEl.classList.remove(cfg.vhoverClass);
    lastHoverEl = null;

    setStatus("STOPPED", "#aaa");
  }

  return { state, start, stop };
})();
