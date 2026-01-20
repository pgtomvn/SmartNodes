// js/handScroll.js
import { HandCursor } from "./handCursor.js";

function getScrollable(startEl) {
  let el = startEl;
  const root = document.scrollingElement || document.documentElement;

  while (el && el !== document.body) {
    const st = getComputedStyle(el);
    const oy = st.overflowY;
    const canScroll = (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 4;
    if (canScroll) return el;
    el = el.parentElement;
  }
  return root;
}

let lastY = null;
let lastX = null;
let wasPinching = false;

function tick() {
  requestAnimationFrame(tick);

  const s = HandCursor?.state;
  if (!s || !s.isHandDetected) return;

  const x = s.cursorX;
  const y = s.cursorY;

  // pinch-start
  if (s.isPinching && !wasPinching) {
    lastY = y;
    lastX = x;
  }

  // pinch-hold => scroll
  if (s.isPinching) {
    if (lastY == null) lastY = y;
    const dy = y - lastY;

    // deadzone để đỡ rung
    if (Math.abs(dy) > 2) {
      const hit = document.elementFromPoint(x, y);
      const target = getScrollable(hit);

      // kéo xuống => dy dương => scroll xuống
      target.scrollTop += dy * 1.25;
      lastY = y;
    }
  } else {
    lastY = null;
    lastX = null;
  }

  wasPinching = s.isPinching;
}

requestAnimationFrame(tick);
