// js/handCursor.js
// Camera -> luồng nhận tay (js/handWorker.js) -> hai con trỏ trên màn hình. Mọi trang dùng chung file này.
import { setText } from "./i18n.js";
import { isFist, isPinching, pinchSpread } from "./gesture.js";
import { connect } from "./handTracker.js";
import { Aim, Pointer, matchHands, toScreen } from "./pointer.js";

const LOAD_TIMEOUT = 60_000, FIRST_RESULT_TIMEOUT = 40_000;
const LOST_GRACE_MS = 350; // mất dấu tay ngắn hơn mức này thì coi như tay vẫn còn
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17, 0], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

const named = (name, message = name) => Object.assign(new Error(message), { name });

export const HandCursor = (() => {
  // Hai bàn tay, mỗi tay một con trỏ. points: 21 điểm gốc, null khi không thấy tay.
  // edges: các lần chụm và nhả chưa ai đọc, { down, x, y }. Nhờ vậy cú chụm nhanh không bị sót khi màn hình vẽ chậm.
  const hands = [0, 1].map((id) => ({ id, seen: false, x: innerWidth / 2, y: innerHeight / 2, isPinching: false, armed: false, edges: [], points: null, last: 0, pointer: new Pointer(), aim: new Aim(), el: null, over: null }));

  // Tay đang dẫn: tay vừa chụm gần nhất, hoặc tay duy nhất đang thấy. Dành cho nơi chỉ cần một con trỏ.
  const state = { started: false, isHandDetected: false, cursorX: innerWidth / 2, cursorY: innerHeight / 2, isPinching: false, hand3D: null, isFist: false, lead: 0 };

  let cfg = {
    showPreview: true,
    debugDraw: false,
    hoverSelectors: [".tile", ".back-btn", "button", "a", ".hang", ".spot", ".seg", ".shell"],
    onLost: null, // gọi khi camera hoặc bộ nhận tay ngừng giữa chừng
  };

  let videoEl, debugCanvas, statusEl, worker = null, stream = null;
  let busy = false, fresh = false;
  let session = 0;     // tăng mỗi lần bật hoặc tắt, để vòng lặp cũ tự dừng
  let starting = null; // { ok, fail } trong lúc chờ kết quả đầu tiên

  function status(text, color) {
    if (!statusEl) return;
    setText(statusEl, text);
    statusEl.style.color = color;
  }

  /* ---------- con trỏ ---------- */
  function hover(h, el) {
    if (h.over === el) return;
    const old = h.over;
    h.over = el;
    if (old && !hands.some((o) => o.over === old)) old.classList.remove("vhover"); // tay kia còn chỉ vào đó thì giữ
    el?.classList.add("vhover");
  }

  function click(x, y) {
    const raw = document.elementFromPoint(x, y), target = raw?.closest("button,a,.tile,.back-btn") || raw;
    if (!target) return;
    const opts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y };
    for (const type of ["mousedown", "mouseup", "click"]) target.dispatchEvent(new MouseEvent(type, opts));
  }

  function release(h) {
    h.seen = h.isPinching = h.armed = false;
    h.points = null;
    h.edges = [];
    h.pointer.reset();
    h.aim = new Aim();
    h.el?.classList.remove("seen", "clicking");
    hover(h, null);
  }

  function follow() {
    if (!hands[state.lead].seen && hands[1 - state.lead].seen) state.lead = 1 - state.lead;
    const h = hands[state.lead];
    Object.assign(state, { isHandDetected: h.seen, cursorX: h.x, cursorY: h.y, isPinching: h.isPinching });
    if (!h.seen) state.hand3D = null;
  }

  // Vẽ con trỏ theo nhịp màn hình, nên vẫn mượt dù camera chậm hơn.
  function paint(mine, now) {
    if (mine !== session) return;
    requestAnimationFrame((t) => paint(mine, t));
    for (const h of hands) {
      if (!h.seen) continue;
      Object.assign(h, (({ x, y }) => ({ x, y }))(h.pointer.at(performance.now())));
      h.el.style.translate = `${h.x}px ${h.y}px`;
      hover(h, document.elementFromPoint(h.x, h.y)?.closest(cfg.hoverSelectors.join(",")) ?? null);
    }
    follow();
  }

  /* ---------- kết quả nhận tay ---------- */
  function onHands(found) {
    const now = performance.now(), video = { width: videoEl.videoWidth || 640, height: videoEl.videoHeight || 480 };
    const latest = Math.max(...hands.map((h) => h.last)), matched = matchHands(hands.map((h) => h.points), found, hands.map((h) => h.last < latest));
    for (const [i, h] of hands.entries()) {
      const points = matched[i];
      if (!points) { if (h.seen && now - h.last > LOST_GRACE_MS) release(h); continue; }
      const dt = h.seen ? (now - h.last) / 1000 : 0, was = h.isPinching;
      h.points = points;
      h.last = now;
      // Tay vừa hiện ra mà đang chụm sẵn thì chưa tính: phải thấy tay mở một lần đã. Nhờ vậy camera mất dấu tay
      // giữa lúc đang chụm rồi thấy lại cũng không thành hai lần bấm.
      const pinch = isPinching(points, video, was);
      h.armed ||= !pinch;
      h.isPinching = h.armed && pinch;
      const at = toScreen(h.aim.push(points, pinchSpread(points, video), h.isPinching, dt), innerWidth, innerHeight);
      h.pointer.push(at.x, at.y, now);
      if (!h.seen) { h.seen = true; Object.assign(h, at); h.el.style.translate = `${h.x}px ${h.y}px`; h.el.classList.add("seen"); }
      h.el.classList.toggle("clicking", h.isPinching);
      if (h.isPinching !== was) h.edges = [...h.edges.slice(-7), { down: h.isPinching, x: h.x, y: h.y }];
      if (h.isPinching && !was) { state.lead = i; click(h.x, h.y); }
    }
    follow();
    const lead = hands[state.lead];
    if (lead.seen) {
      state.hand3D = { x: (0.5 - lead.points[9].x) * 180, y: (0.5 - lead.points[9].y) * 120, z: 0 };
      state.isFist = isFist(lead.points, video);
    }
    const count = hands.filter((h) => h.seen).length;
    status(!count ? "hand.none" : hands.some((h) => h.isPinching) ? "hand.holding" : count === 2 ? "hand.both" : "hand.seen", count ? "var(--ink, #2b7a78)" : "var(--hot, #9a5a12)");
    if (cfg.debugDraw) drawDebug(found);
  }

  function drawDebug(found) {
    if (!debugCanvas) return;
    Object.assign(debugCanvas, { width: innerWidth, height: innerHeight });
    const g = debugCanvas.getContext("2d");
    Object.assign(g, { lineWidth: 3, strokeStyle: "#ffd75c" });
    for (const hand of found) for (const bone of BONES) {
      g.beginPath();
      for (const i of bone) g.lineTo(hand[i].x * innerWidth, hand[i].y * innerHeight);
      g.stroke();
    }
  }

  /* ---------- camera và luồng nhận tay ---------- */
  async function openCamera(mine) {
    if (!navigator.mediaDevices?.getUserMedia) throw named("InsecureContextError");
    const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480, frameRate: { ideal: 30 } }, audio: false });
    if (mine !== session) { for (const t of got.getTracks()) t.stop(); return; } // đã huỷ trong lúc chờ cho phép
    stream = got;
    stream.getVideoTracks()[0].addEventListener("ended", () => lose(named("CameraLostError")));
    Object.assign(videoEl, { srcObject: stream, muted: true, playsInline: true });
    await videoEl.play();
  }

  function openTracker() {
    worker = connect();
    const mine = worker, broken = (message) => named("TrackerLoadError", message);
    let slow;
    return new Promise((ok, fail) => {
      slow = setTimeout(() => fail(broken("Tải bộ nhận tay quá lâu")), LOAD_TIMEOUT);
      mine.onError = (message) => { fail(broken(message)); lose(broken(message)); };
      mine.onMessage = (data) => {
        if (mine !== worker) return;
        if (data.type === "ready") return ok();
        if (data.type === "error") { fail(broken(data.message)); return lose(broken(data.message)); }
        busy = false;
        starting?.ok();
        onHands(data.hands);
        send();
      };
      mine.post({ type: "open" });
    }).finally(() => clearTimeout(slow));
  }

  // Luôn gửi khung hình mới nhất. Khung nào tới lúc luồng kia còn bận thì bỏ, để không bao giờ dồn ứ.
  async function send() {
    if (busy || !fresh || !worker) return;
    busy = true;
    fresh = false;
    const mine = session;
    try {
      const image = await createImageBitmap(videoEl);
      if (mine !== session) return image.close();
      worker.post({ type: "frame", image }, [image]);
    } catch { busy = false; } // video chưa có hình: đợi khung sau
  }

  function watch(mine) {
    if (mine !== session) return;
    fresh = true;
    send();
    if (videoEl.requestVideoFrameCallback) videoEl.requestVideoFrameCallback(() => watch(mine));
    else setTimeout(() => watch(mine), 33);
  }

  function lose(error) {
    if (starting) return starting.fail(error);
    if (!state.started) return;
    const { onLost } = cfg;
    stop();
    onLost?.(error);
  }

  // Hoàn tất khi đã nhận xong khung hình đầu tiên. Lỗi thì dọn sạch để gọi lại được.
  async function start(options = {}) {
    if (state.started) return;
    cfg = { ...cfg, ...options };
    videoEl = document.getElementById("video-feed");
    statusEl = document.getElementById("track-display");
    debugCanvas = document.getElementById("output-canvas");
    hands[0].el = document.getElementById("virtual-cursor");
    if (!videoEl || !hands[0].el) throw new Error("Thiếu #video-feed hoặc #virtual-cursor.");
    if (!hands[1].el) { hands[1].el = hands[0].el.cloneNode(true); hands[1].el.id = "virtual-cursor-2"; hands[0].el.after(hands[1].el); }
    for (const h of hands) h.el.classList.add("hand-cursor");

    const mine = ++session;
    let timer;
    try {
      await Promise.all([openCamera(mine), openTracker()]);
      state.started = true;
      videoEl.classList.toggle("show", cfg.showPreview);
      const ready = new Promise((ok, fail) => {
        starting = { ok, fail };
        timer = setTimeout(() => fail(named("TrackerLoadError", "Bộ nhận tay không phản hồi")), FIRST_RESULT_TIMEOUT);
      });
      watch(mine);
      await ready;
      requestAnimationFrame((t) => paint(mine, t));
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
    worker?.close();
    worker = null;
    busy = fresh = false;
    for (const t of stream?.getTracks() ?? []) t.stop();
    stream = null;
    state.started = false;
    videoEl?.classList.remove("show");
    if (videoEl) videoEl.srcObject = null;
    for (const h of hands) release(h);
    follow();
    status("hand.off", "var(--soft, #4d7480)");
  }

  return { state, hands, start, stop };
})();
