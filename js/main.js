// js/main.js - trang chủ
import { HandCursor } from "./handCursor.js";
import { requireCamera } from "./cameraGate.js";

const debug = new URLSearchParams(location.search).has("debug");
document.body.classList.toggle("debug", debug);
const camera = requireCamera({ hand: { debugDraw: debug } }); // hiện ngay, không đợi cảnh tải xong

const { HomeScene } = await import(document.documentElement.dataset.style === "pixel" ? "./pixel/homeScene.js" : "./homeScene.js");

const scene = new HomeScene({ musicUrl: "assets/audio/soundtrack.mp3", getHandState: () => HandCursor.state });
scene.start();

const play = document.getElementById("btn-play");
play.addEventListener("click", () => {
  document.body.classList.add("leaving");
  scene.warpTo(play, () => { location.href = "map.html"; });
});

window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

await camera;
document.body.classList.add("ready");
