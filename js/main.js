// js/main.js - trang chủ
import { HandCursor } from "./handCursor.js";
import { requireCamera } from "./cameraGate.js";
import { wakeTracker } from "./handTracker.js";
import { shortcuts } from "./shortcuts.js";
import { mute, muted, startMusic } from "./music.js";
import { otherLanguage } from "./i18n.js";
import { arrive, leave } from "./iris.js";
import { hasConsent } from "./policy.js";
import { fx } from "./fx.js";
import { sfx } from "./sfx.js";
import { closeSettings, repaintSettings, settingsButton, toggleSettings } from "./settings.js";

const debug = new URLSearchParams(location.search).has("debug");
document.body.classList.toggle("debug", debug);
if (hasConsent()) wakeTracker(); // chưa đồng ý thì chưa tải bộ nhận tay
const camera = requireCamera({ hand: { debugDraw: debug } }); // hiện ngay, không đợi cảnh tải xong

const { HomeScene } = await import("./pixel/homeScene.js");

const scene = new HomeScene({ getHandState: () => HandCursor.state });
scene.start();
arrive();
startMusic("home");
fx.followHands(HandCursor.hands);
settingsButton(document.getElementById("btn-settings"));

const play = document.getElementById("btn-play");
play.addEventListener("click", () => {
  if (document.body.classList.contains("leaving")) return;
  document.body.classList.add("leaving");
  sfx("takeoff");
  if (scene.calm) return leave("map.html");
  scene.warpTo(() => leave("map.html", 0, 0, () => scene.flyer));
});
shortcuts([
  { keys: [" "], label: "home.play", run: () => document.querySelector("#settings.show, #policy.show") || play.click() },
  { keys: ["m"], label: "sound", run: () => { mute(!muted()); repaintSettings(); } },
  { keys: ["l"], label: "language", run: () => { otherLanguage(); repaintSettings(); } },
  { keys: ["c"], label: "settings", run: toggleSettings },
  { keys: ["Escape"], label: "book.close", run: closeSettings },
]);

window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

await camera;
document.body.classList.add("ready");
