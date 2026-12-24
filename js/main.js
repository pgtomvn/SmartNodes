// js/main.js - trang chủ
import { HandCursor } from "./handCursor.js";
import { HomeScene } from "./homeScene.js";
import { requireCamera } from "./cameraGate.js";

const debug = new URLSearchParams(location.search).has("debug");
document.body.classList.toggle("debug", debug);

const scene = new HomeScene({ musicUrl: "assets/audio/soundtrack.mp3", getHandState: () => HandCursor.state });
scene.start();

const play = document.getElementById("btn-play");
play.addEventListener("click", () => {
  document.body.classList.add("leaving");
  scene.warpTo(play, () => { location.href = "code.html"; });
});

window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

await requireCamera({ hand: { debugDraw: debug } });
document.body.classList.add("ready");
