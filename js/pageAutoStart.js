// js/pageAutoStart.js
import { HandCursor } from "./handCursor.js";
import { SpaceScene } from "./spaceScene.js";

window.addEventListener("DOMContentLoaded", async () => {
  // ✅ FIX: hỗ trợ cả data-music lẫn data-bmg
  const musicUrl =
    document.body.dataset.music ||
    document.body.dataset.bmg ||
    "";

  const space = new SpaceScene({
    containerId: "canvas-container",
    modelUrl: "assets/models/main.glb",
    musicUrl,
    showModel: false,
    getHandState: () => HandCursor.state,
  });
  space.start();

  try {
    await HandCursor.start({
      mirrorX: true,
      controlHandUser: "Right",
      showPreview: true,
      debugDraw: true,
      maxNumHands: 1,
      modelComplexity: 0,
      hoverSelectors: [".tile", ".back-btn", ".page-badge", "button", "a"],
    });
  } catch (e) {
    console.error("HandCursor.start failed:", e);
  }

  // ✅ NICE: giải phóng camera/audio khi rời page
  window.addEventListener("pagehide", () => {
    try { space.stop(); } catch {}
    try { HandCursor.stop(); } catch {}
  });
});
