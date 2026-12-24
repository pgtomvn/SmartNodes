// js/codeApp.js - trang Code Blocks: nối giao diện, luật chơi và cảnh 3D
import { HandCursor } from "./handCursor.js";
import { CodeScene } from "./codeScene.js";
import { BlockSystem } from "./blockSystem.js";
import { requireCamera } from "./cameraGate.js";
import { MISSIONS, levelFrom, nextLevel } from "./missions.js";
import { runProgram } from "./programEngine.js";

const SPEEDS = [{ label: "Vừa", ms: 900 }, { label: "Nhanh", ms: 500 }, { label: "Chậm", ms: 1500 }];

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
document.body.classList.toggle("debug", debug);
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const level = levelFrom(params.get("level"));
const mission = MISSIONS[level];
$("mission-title").textContent = mission.title;
$("mission-objective").textContent = mission.objective;
$("level-list").replaceChildren(...Object.keys(MISSIONS).map((n) => {
  const a = Object.assign(document.createElement("a"), { className: "level-pip", href: `code.html?level=${n}`, textContent: n, title: MISSIONS[n].title });
  if (Number(n) === level) a.setAttribute("aria-current", "page");
  return a;
}));

window.addEventListener("pageshow", (e) => e.persisted && location.reload());
await requireCamera({ auto: true, onLost: () => stop(), hand: { debugDraw: debug } });

const scene = new CodeScene({ mission, viewport: $("viewport-3d"), musicUrl: "assets/audio/soundtrack3.mp3" });
const blocks = new BlockSystem(mission, { onEdit: () => { stop(); say(""); } });
scene.start();
window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });

function say(text) { $("game-message").textContent = text; }

/* ---------- chạy chương trình ---------- */
let run = null, speed = 0, loop = false;

function stop() {
  if (!run) return;
  run.cancelled = true;
  run = null;
  $("btn-run").textContent = "▶ Chạy";
  $("btn-run").classList.remove("running");
  blocks.highlight(null);
}

async function start() {
  if (!blocks.commands.some(Boolean)) return say("Hãy kéo khối lệnh vào các ô trước nhé!");
  const mine = (run = { cancelled: false });
  $("btn-run").textContent = "■ Dừng";
  $("btn-run").classList.add("running");
  say("");
  scene.reset();

  let state, won = false;
  do {
    const steps = runProgram(blocks.commands, mission, state);
    if (!steps.length) break; // chỉ có khối "Lại" mà chưa có lệnh nào để làm lại
    for (const step of steps) {
      blocks.highlight(step.slot, step.type);
      scene.play(step);
      await sleep(SPEEDS[speed].ms);
      if (mine.cancelled) return;
      state = step;
      won = step.won;
    }
  } while (loop && !won);

  stop();
  if (!won) return say("Chưa tới ngôi sao. Sửa lại chương trình rồi thử tiếp nhé!");
  scene.celebrate();
  await sleep(1500);
  if (run) return; // người chơi đã bấm chạy lại trong lúc rồng ăn mừng
  const next = nextLevel(level);
  $("win-text").textContent = next ? "Bạn đã đưa rồng con tới ngôi sao." : "Bạn đã vượt qua tất cả các màn!";
  $("btn-next-level").hidden = !next;
  if (next) $("btn-next-level").setAttribute("href", `code.html?level=${next}`);
  $("mission-overlay").classList.add("show");
}

$("btn-run").addEventListener("click", () => (run ? stop() : start()));
$("btn-clear").addEventListener("click", () => { stop(); blocks.clear(); scene.reset(); say(""); });
$("btn-retry").addEventListener("click", () => { $("mission-overlay").classList.remove("show"); scene.reset(); });

/* ---------- tuỳ chỉnh ---------- */
const paint = () => {
  $("btn-speed").textContent = `🐢🐇 ${SPEEDS[speed].label}`;
  $("btn-loop").textContent = `🔁 Lặp: ${loop ? "Bật" : "Tắt"}`;
  $("btn-loop").setAttribute("aria-pressed", String(loop));
  $("btn-sound").textContent = scene.muted ? "🔇" : "🔊";
  $("btn-sound").setAttribute("aria-label", scene.muted ? "Bật nhạc" : "Tắt nhạc");
};
$("btn-speed").addEventListener("click", () => { speed = (speed + 1) % SPEEDS.length; paint(); });
$("btn-loop").addEventListener("click", () => { loop = !loop; paint(); });
$("btn-sound").addEventListener("click", () => { scene.muted = !scene.muted; paint(); });
paint();
