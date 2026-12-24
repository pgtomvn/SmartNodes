// js/codeApp.js - trang màn chơi: nối giao diện, luật chơi và cảnh 3D
import { HandCursor } from "./handCursor.js";
import { BlockSystem } from "./blockSystem.js";
import { Program } from "./program.js";
import { icon, setLabel } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { requireCamera } from "./cameraGate.js";
import { LEVELS, levelFrom, nextLevel, randomLevel } from "./missions.js";
import { runProgram } from "./programEngine.js";
import { saveStars, starsFor } from "./progress.js";
import { sfx } from "./sfx.js";

const { CodeScene } = await import(document.documentElement.dataset.style === "pixel" ? "./pixel/codeScene.js" : "./codeScene.js");

const SPEEDS = [{ label: "speed.normal", art: "cat", ms: 850 }, { label: "speed.fast", art: "rabbit", ms: 480 }, { label: "speed.slow", art: "turtle", ms: 1500 }];
const QUICK = new Set(["yes", "no", "call"]); // rồng chỉ nghĩ, chưa đi: diễn nhanh hơn

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
document.body.classList.toggle("debug", debug);
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const key = levelFrom(params.get("level"));
const level = key === "random" ? randomLevel(Number(params.get("seed")) || Math.floor(Math.random() * 1e9)) : LEVELS[key];
const { arenas } = level;
setText($("mission-title"), key === "random" ? level.title : { vi: `${key}  ${level.title.vi}`, en: `${key}  ${level.title.en}` });

const say = (text = level.task) => {
  setText($("mission-text"), text);
  $("mission-text").parentElement.classList.toggle("news", text !== level.task);
};
say();
document.body.dataset.theme = level.chapter.id;

window.addEventListener("pageshow", (e) => e.persisted && location.reload());
await requireCamera({ auto: true, onLost: () => stop(), hand: { debugDraw: debug } });

const scene = new CodeScene({ level, viewport: $("viewport-3d"), musicUrl: "assets/audio/soundtrack3.mp3" });
const program = new Program(level);
const blocks = new BlockSystem(program, { onEdit: () => { stop(); blocks.highlight(null); say(); }, onSay: say, onSound: sfx });
scene.start();
window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });

/* ---------- chạy chương trình ---------- */
// Một lượt chạy đi qua lần lượt mọi con đường của màn, bắt đầu từ con đường đang hiện.
let play = null; // { order, at, steps, result, i, auto, busy }
let speed = 0;

function paintRun() {
  const on = !!play?.auto;
  setLabel($("btn-run"), icon(on ? "stop" : "play"), on ? "stop" : "run");
  $("btn-run").classList.toggle("running", on);
}

function stop() {
  play = null;
  paintRun();
}

function load(p) { Object.assign(p, runProgram(program, arenas[p.order[p.at]]), { i: 0 }); }

function begin() {
  if (!program.main.length) { say("say.empty"); sfx("no"); return null; }
  const first = scene.arenaIndex, p = { order: [first, ...arenas.keys()].filter((n, i) => i === 0 || n !== first), at: 0, auto: false, busy: false };
  load(p);
  if (p.result === "empty") { say("say.hollow"); sfx("no"); return null; }
  say();
  scene.reset();
  return p;
}

const soundOf = (step, before) => step.gems.length > before ? "gem" : { move: "hop", turn: "turn", blocked: "bump", spell: "spell", action: "think", yes: "think", no: "think", call: "spell" }[step.type];

// Diễn đúng một bước. Hết bước thì tổng kết.
async function advance(p) {
  p.busy = true;
  const step = p.steps[p.i++];
  blocks.highlight(step);
  scene.play(step);
  sfx(soundOf(step, p.steps[p.i - 2]?.gems.length ?? 0));
  await sleep(SPEEDS[speed].ms * (QUICK.has(step.type) ? 0.6 : 1));
  if (play === p && p.i === p.steps.length) await finish(p);
  p.busy = false;
}

async function finish(p) {
  if (p.result === "won" && p.at < p.order.length - 1) {
    p.at++;
    say("say.second");
    sfx("gem");
    blocks.highlight(null);
    await showArena(p.order[p.at]);
    if (play === p) load(p);
    return;
  }
  stop();
  if (p.result === "won") return win();
  blocks.highlight(null);
  const bump = p.steps.find((s) => s.type === "blocked");
  if (p.result === "bumped") blocks.mark(bump.id);
  say(`say.${p.result}`);
  sfx("no");
}

async function run() {
  if (play?.auto) return stop();
  const p = (play ??= begin());
  if (!p) return;
  p.auto = true;
  paintRun();
  while (play === p && p.auto) {
    if (p.busy) await sleep(30);
    else await advance(p);
  }
}

function stepOnce() {
  if (play?.auto) { play.auto = false; return paintRun(); } // đang chạy thì bấm để dừng lại xem từng bước
  if (play?.busy) return;
  play ??= begin();
  if (play) advance(play);
}

async function win() {
  const used = program.size, stars = starsFor(used, level.par);
  if (key !== "random") saveStars(key, stars);
  document.body.classList.add("won");
  scene.celebrate();
  sfx("win");
  await sleep(1300);
  if (!document.body.classList.contains("won")) return; // đã bấm chơi lại trong lúc rồng ăn mừng
  blocks.highlight(null);
  const next = nextLevel(key), more = key === "random" ? "win.another" : "win.next";
  setText($("win-text"), !next && key !== "random" && stars === 3 ? "win.all" : stars === 3 ? "win.best"
    : { vi: `Bạn dùng ${used} khối. Có cách chỉ cần ${level.par} khối đấy!`, en: `You used ${used} blocks. There is a way with only ${level.par}!` });
  for (const [i, star] of [...document.querySelectorAll(".win-stars .icon")].entries()) star.classList.toggle("dim", i >= stars);
  $("btn-next-level").hidden = !next && key !== "random";
  setText($("btn-next-level").lastElementChild, more);
  $("btn-next-level").setAttribute("href", `code.html?level=${key === "random" ? "random" : next}`);
  $("mission-overlay").classList.add("show");
}

$("btn-run").addEventListener("click", run);
$("btn-step").addEventListener("click", stepOnce);
$("btn-clear").addEventListener("click", () => { stop(); blocks.highlight(null); blocks.restart(); scene.reset(); say(); sfx("away"); });
$("btn-retry").addEventListener("click", () => {
  $("mission-overlay").classList.remove("show");
  document.body.classList.remove("won");
  scene.reset();
  say();
});

/* ---------- các con đường ---------- */
async function showArena(index) {
  for (const [i, dot] of [...$("arena-dots").children].entries()) dot.setAttribute("aria-pressed", String(i === index));
  await scene.showArena(index);
}
if (arenas.length > 1) {
  $("arena-dots").append(...arenas.map((_, i) => {
    const dot = Object.assign(document.createElement("button"), { type: "button", className: "path-dot", textContent: i + 1 });
    dot.setAttribute("aria-pressed", String(i === 0));
    dot.addEventListener("click", () => { stop(); blocks.highlight(null); say(); showArena(i); });
    return dot;
  }));
}

/* ---------- gợi ý ba nấc: câu hỏi, đường đi, khối cần dùng ---------- */
let hints = 0;
$("btn-hint").addEventListener("click", () => {
  sfx("think");
  const nth = hints++ % 3;
  if (nth === 0) return say(level.hint);
  stop();
  scene.reset();
  if (nth === 1) { scene.showTrail(runProgram(level.answer, arenas[scene.arenaIndex]).steps); return say("say.trail"); }
  const used = new Set(), collect = (list = []) => { for (const b of list) { used.add(b.cmd); collect(b.body); } };
  collect(level.answer.main);
  collect(level.answer.magic);
  blocks.glow(used);
  say("say.blocks");
});

/* ---------- đồ vật ---------- */
const paintTools = () => {
  setLabel($("btn-speed"), icon(SPEEDS[speed].art), SPEEDS[speed].label);
  setLabel($("btn-sound"), icon(scene.muted ? "mute" : "sound"));
  setAria($("btn-sound"), scene.muted ? "sound.on" : "sound.off");
};
setLabel($("btn-hint"), icon("hint"), "hint");
setLabel($("btn-step"), icon("step"), "step");
setLabel($("btn-clear"), icon("clean"), "clear");
$("btn-speed").addEventListener("click", () => { speed = (speed + 1) % SPEEDS.length; paintTools(); });
$("btn-sound").addEventListener("click", () => { scene.muted = !scene.muted; paintTools(); });
paintTools();
paintRun();
document.body.classList.add("ready");
