// js/codeApp.js - trang màn chơi: nối giao diện, luật chơi và cảnh 3D
import { HandCursor } from "./handCursor.js";
import { BlockSystem } from "./blockSystem.js";
import { Program } from "./program.js";
import { icon, setLabel } from "./icons.js";
import { otherLanguage, setAria, setText } from "./i18n.js";
import { requireCamera } from "./cameraGate.js";
import { LEVELS, STEPS, levelFrom, nextLevel } from "./missions.js";
import { randomLevel } from "./mystery.js";
import { coach, halt, leads, lessonFor, skip } from "./coach.js";
import { secret } from "./secret.js";
import { runProgram } from "./programEngine.js";
import { loadGuesses, loadStars, saveGuess, saveSolved, saveStars, starsFor } from "./progress.js";
import { closeBook, hasNewPage, openBook } from "./storybook.js";
import { closeGuide, newBlocks, openGuide } from "./blockGuide.js";
import { STICKERS, stickerAt } from "./story.js";
import { shortcuts } from "./shortcuts.js";
import { closeSettings, repaintSettings, settingsButton, toggleSettings } from "./settings.js";
import { mute, muted, startMusic } from "./music.js";
import { leave } from "./iris.js";
import { sfx } from "./sfx.js";
import { fx } from "./fx.js";

const { CodeScene } = await import("./pixel/codeScene.js");

const SPEEDS = [{ label: "speed.normal", art: "paw", ms: 850 }, { label: "speed.fast", art: "rabbit", ms: 480 }, { label: "speed.slow", art: "turtle", ms: 1500 }];
const QUICK = new Set(["yes", "no", "call", "ring", "peek", "clear"]); // rồng chỉ nghĩ, chưa đi: diễn nhanh hơn

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
document.body.classList.toggle("debug", debug);
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const key = levelFrom(params.get("level"));
const hard = Math.min(3, Math.max(1, Number(params.get("hard")) || 1)), LAST = "smartnodes_last_kind"; // mức của màn bí ẩn, và kiểu màn của lần trước
const lastKind = (kind) => { try { return kind ? sessionStorage.setItem(LAST, kind) : sessionStorage.getItem(LAST); } catch { return null; } };
const level = key === "random" ? randomLevel(Number(params.get("seed")) || Math.floor(Math.random() * 1e9), { hard, stars: loadStars(), last: params.has("seed") ? null : lastKind(), kind: params.get("kind") }) : LEVELS[key];
if (level.kind) lastKind(level.kind);

// Mỗi màn có ba bước, xem js/missions.js. part: bước đang chơi. used: số khối đã dùng ở từng bước, null là chưa xong.
const { steps } = level, before = (params.get("used") ?? "").split("-").map(Number);
let at = Math.min(steps.length, Math.max(1, Number(params.get("step")) || 1)) - 1, part = steps[at];
const used = steps.map((s, i) => (i < at ? before[i] || s.par : null)), saved = [];
let sharp = false; // đã đoán trúng chỗ dừng trong lượt chơi này
setText($("mission-title"), key === "random" ? level.title : { vi: `${key}  ${level.title.vi}`, en: `${key}  ${level.title.en}` });

const say = (text = part.task) => {
  setText($("mission-text"), text);
  $("mission-text").parentElement.classList.toggle("news", text !== part.task);
};
say();
document.body.dataset.theme = level.chapter.id;

// Về bản đồ là về đúng hành tinh của màn này.
const HOME = `map.html#${key === "random" ? "mystery" : level.chapter.id}`;
for (const a of document.querySelectorAll('a[href="map.html"]')) a.href = HOME;

window.addEventListener("pageshow", (e) => e.persisted && location.reload());
await requireCamera({ auto: true, onLost: () => stop(), hand: { debugDraw: debug } });

const scene = new CodeScene({ level: part, viewport: $("viewport-3d"), getHandState: () => HandCursor.state });
const program = new Program(part);
const blocks = new BlockSystem(program, { onEdit: () => { stop(); blocks.highlight(null); say(); }, onSay: say, onSound: sfx, onHistory: (past) => $("btn-undo").classList.toggle("empty", !past) });
scene.start();
startMusic(level.chapter.id);
fx.followHands(HandCursor.hands);
window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });

/* ---------- chiếc túi có con số, đi theo rồng ---------- */
const bag = Object.assign(document.createElement("div"), { id: "bag" }), bagNumber = document.createElement("b");
bag.append(icon("bag"), bagNumber);
document.body.append(bag);
let bagWait = 0;
// wait: rồng chạm tới hạt sao rồi số mới đổi.
function setBag(n, wait = 0) {
  clearTimeout(bagWait);
  bagWait = setTimeout(() => {
    const more = n > Number(bagNumber.textContent);
    bagNumber.textContent = n;
    if (more && !matchMedia("(prefers-reduced-motion: reduce)").matches) bag.animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: 380, easing: "ease-out" });
  }, wait);
}
const usesBag = () => part.blocks.includes("BAG_LOOP");
function followBag() {
  requestAnimationFrame(followBag);
  bag.hidden = !usesBag();
  if (bag.hidden) return;
  const { x, y } = scene.headAt();
  bag.style.translate = `${x}px ${y}px`;
}
setBag(0);
followBag();
const rewind = () => { scene.reset(); setBag(0); };

/* ---------- chạy chương trình ---------- */
// Một lượt chạy đi qua lần lượt mọi con đường của màn, bắt đầu từ con đường đang hiện.
let play = null; // { order, at, steps, result, i, auto, busy }
let speed = 0;
let asking = null; // đang hỏi "mình sẽ dừng ở ô nào?": hàm nhận câu trả lời, null là bỏ qua

function paintRun() {
  const on = !!play?.auto;
  setLabel($("btn-run"), icon(asking ? "next" : on ? "stop" : "play"), asking ? "skip" : on ? "stop" : "run");
  $("btn-run").classList.toggle("running", on);
}

function stop() {
  play = null;
  asking?.(null);
  paintRun();
}

function load(p) { Object.assign(p, runProgram(program, part.arenas[p.order[p.at]]), { i: 0 }); }

function begin() {
  if (!program.main.length) { say("say.empty"); sfx("no"); return null; }
  const first = scene.arenaIndex, p = { order: [first, ...part.arenas.keys()].filter((n, i) => i === 0 || n !== first), at: 0, auto: false, busy: false };
  load(p);
  if (p.result === "empty") { say("say.hollow"); sfx("no"); return null; }
  say();
  rewind();
  return p;
}

/* ---------- đoán trước rồi chạy ---------- */
// Lần chạy đầu của bài chính, rồng hỏi mình sẽ dừng ở đâu. Trẻ chụm vào một ô, cờ cắm xuống, rồi mới chạy.
const QUIZ = Math.min(1, steps.length - 1);
let guessed = !!loadGuesses()[key];

function ask() {
  guessed = true;
  scene.asking = true;
  say("say.guess");
  sfx("think");
  return new Promise((done) => {
    const pick = (e) => {
      const cell = !e.target.closest?.("button, a") && scene.cellAt(e.clientX, e.clientY);
      if (!cell) return;
      scene.flag = cell;
      sfx("flag");
      fx.burst(e.clientX, e.clientY, { count: 12 });
      asking(cell);
    };
    asking = (cell) => {
      asking = null;
      scene.asking = false;
      removeEventListener("click", pick);
      say();
      paintRun();
      done(cell);
    };
    addEventListener("click", pick);
    paintRun();
  });
}

const treasure = (step) => (step ? step.gems.length + step.dust.length : 0);
const soundOf = (step, before) => treasure(step) > before ? "gem" : { move: "hop", turn: "turn", blocked: "bump", spell: "spell", action: "think", yes: "think", no: "think", call: "spell", send: "mail", wait: "tick", clear: "think", ring: "bell", peek: "think", add: "gem" }[step.type];

// Diễn đúng một bước. Hết bước thì tổng kết.
async function advance(p) {
  p.busy = true;
  const step = p.steps[p.i++];
  blocks.highlight(step);
  scene.play(step);
  setBag(step.bag, step.type === "move" ? 340 : 0);
  sfx(soundOf(step, treasure(p.steps[p.i - 2])));
  await sleep(SPEEDS[speed].ms * (QUICK.has(step.type) ? 0.6 : 1));
  if (play === p && p.i === p.steps.length) await finish(p);
  p.busy = false;
}

async function finish(p) {
  // So lá cờ với chỗ rồng vừa dừng. Đi vòng mãi thì không có chỗ dừng nên không tính.
  if (p.guess && p.at === 0 && p.result !== "tired") {
    const { x, z } = p.steps.at(-1);
    p.right = p.guess.x === x && p.guess.z === z;
    say(p.right ? "say.guess.yes" : "say.guess.no");
    if (p.right) { saveGuess(key); sfx("gem"); }
    blocks.highlight(null);
    await sleep(p.right ? 1300 : 1700);
    if (play !== p) return;
  }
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
  if (p.result === "won") return win(p.right);
  blocks.highlight(null);
  const bump = p.steps.map((s) => (s.type === "blocked" ? s : s.palStep)).find((s) => s?.type === "blocked"), his = p.result === "bumped" && !p.steps.some((s) => s.type === "blocked");
  if (p.result === "bumped") blocks.mark(bump.id);
  say(his ? "say.palbumped" : `say.${p.result}`);
  sfx("no");
}

async function run() {
  if (asking) return asking(null);
  if (play?.auto) return stop();
  const p = (play ??= begin());
  if (!p) return;
  if (!guessed && at === QUIZ && p.i === 0) {
    p.guess = await ask();
    if (play !== p) return;
    if (p.guess) await sleep(350);
  }
  p.auto = true;
  paintRun();
  while (play === p && p.auto) {
    if (p.busy) await sleep(30);
    else await advance(p);
  }
}

function stepOnce() {
  if (play?.auto) { play.auto = false; return paintRun(); } // đang chạy thì bấm để dừng lại xem từng bước
  if (asking) stop();
  if (play?.busy) return;
  play ??= begin();
  if (play) advance(play);
}

/* ---------- tay ảo hướng dẫn ---------- */
// Màn dạy khối mới thì bảng giới thiệu luôn tự mở ở bước đầu. Bước khác thì chỉ mở nếu có khối chưa gặp bao giờ.
// Bảng tự mở thì đóng bằng nút nào tay ảo cũng ra. Mở lại bằng nút chấm than thì chỉ ra khi bấm "Chỉ mình cách làm".
const coached = { program, blocks, running: () => !!play?.auto };
const lesson = () => { const id = `${key}/${at + 1}`, list = key === "random" ? null : lessonFor(id, level.news, part.blocks); return list && (() => coach(id, coached, { again: true, list })); };
const taught = key === "random" ? [] : level.news;
const met = new Set(); // các bước đã vào. Chơi lại bước ấy ngay trong lần này thì khỏi giới thiệu lại
const guide = (auto = false) => openGuide(part, taught, lesson(), auto);
const introduce = () => { const first = !met.has(at), auto = first && leads(key, at + 1, taught); met.add(at); if (newBlocks(part, first && at === 0 ? taught : []).length) guide(auto); else if (auto) lesson()(); };

/* ---------- các bước của một màn ---------- */
function paintStep() {
  $("step-tag").hidden = steps.length < 2;
  setText($("step-name"), STEPS[at]);
  $("step-pips").replaceChildren(...steps.map((_, i) => Object.assign(document.createElement("i"), { className: i === at ? "now" : used[i] === null ? "" : "done" })));
  document.body.dataset.step = at + 1;
}

async function enter(i, program) {
  stop();
  halt();
  at = i;
  part = steps[i];
  hints = 0;
  blocks.load(part, program);
  setBag(0);
  paintDots();
  say();
  await scene.load(part);
  paintStep();
  introduce();
}

async function win(right) {
  used[at] = program.size;
  saved[at] = program.snapshot();
  sharp ||= !!right;
  const todo = [...steps.keys()].filter((i) => used[i] === null), go = todo.find((i) => i > at) ?? todo[0];
  if (go === undefined) return finale();
  scene.cheer();
  sfx("win");
  say("step.done");
  await sleep(1700);
  enter(go);
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
let tale = false; // đi tiếp là sang màn mới, nên được mở trang truyện
async function finale() {
  const stars = starsFor(sum(used), sum(steps.map((s) => s.par))), weak = steps.findIndex((s, i) => used[i] > s.par), had = loadStars(), sticker = STICKERS[key] && stars === 3 && had[key] !== 3, coming = nextLevel(key);
  tale = key !== "random" && !had[coming ?? key]; // màn kế chưa chơi bao giờ. Hết màn thì xét chính màn này
  if (key !== "random") saveStars(key, stars); else saveSolved(hard);
  $("win-eye").hidden = !sharp;
  $("win-sticker").hidden = !sticker;
  if (sticker) { $("win-sticker").firstElementChild.style.backgroundPosition = stickerAt(key); setText($("win-sticker-name"), STICKERS[key]); }
  document.body.classList.add("won");
  sfx("leap");
  await Promise.race([scene.celebrate(), sleep(4000)]); // tới lúc rồng đáp xuống bục
  if (!document.body.classList.contains("won")) return; // đã bấm chơi lại trong lúc rồng ăn mừng
  blocks.highlight(null);
  // Màn cuối của hành tinh: về hành tinh đó rồi bay sang hành tinh kế (js/mapApp.js).
  const next = nextLevel(key), [chapter, nth] = key.split("-").map(Number), leaving = key !== "random" && nth === level.chapter.levels.length, more = key === "random" ? "win.another" : leaving ? "win.fly" : "win.next";
  setText($("win-text"), !next && key !== "random" && stars === 3 ? "win.all" : stars === 3 ? "win.best"
    : { vi: `Tới nơi rồi! Mà này, phần “${STEPS[weak].vi}” mình xếp ${used[weak]} khối. Hình như ${steps[weak].par} khối cũng đủ, bạn thử xem?`, en: `We made it! You know, “${STEPS[weak].en}” took us ${used[weak]} blocks. I think ${steps[weak].par} could do it. Want to try?` });
  $("win-learn").hidden = !level.learn;
  if (level.learn) setText($("win-learn").lastElementChild, level.learn);
  for (const [i, star] of [...document.querySelectorAll(".win-stars .icon")].entries()) star.classList.toggle("dim", i >= stars);
  setText($("btn-next-level").lastElementChild, more);
  $("btn-next-level").setAttribute("href", leaving ? `map.html?fly=${chapter}#${level.chapter.id}` : `code.html?level=${key === "random" ? `random&hard=${hard}` : next}`);
  sfx("win");
  $("mission-overlay").classList.add("show");
  guardActions();
  for (const [i, star] of [...document.querySelectorAll(".win-stars .icon")].entries()) if (i < stars) setTimeout(() => { const r = star.getBoundingClientRect(); if (r.width) fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 18, speed: 300, life: 0.8 }); }, 860 + i * 200); // sao vừa đáp vào thẻ
}

// Thẻ chúc mừng vừa hiện thì tay còn đang chụm dở hoặc đang đưa đi. Cú chụm lỡ trúng nút không được tính:
// phải qua một lúc, và tay phải dừng trên nút rồi mới chụm. Phím và chuột thì chỉ cần qua lúc đầu.
const SETTLE = 1200, REST = 220, resting = new Map(); // mili giây
let shownAt = 0;
function guardActions() {
  shownAt = performance.now();
  resting.clear();
  (function watch() {
    if (!$("mission-overlay").classList.contains("show")) return;
    requestAnimationFrame(watch);
    for (const el of document.querySelectorAll(".win-actions > *")) if (!el.matches(".vhover")) resting.delete(el); else if (!resting.has(el)) resting.set(el, performance.now());
  })();
}
document.querySelector(".win-actions").addEventListener("click", (e) => {
  const el = e.target.closest(".win-actions > *"), now = performance.now(), byHand = !e.isTrusted && (e.clientX || e.clientY);
  if (now - shownAt > SETTLE && (!byHand || now - (resting.get(el) ?? now) > REST)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);

// Sang màn mới mà có trang truyện chưa đọc thì đọc xong mới đi tiếp. Sang màn đã chơi rồi thì đi thẳng.
for (const a of document.querySelectorAll(".win-actions a")) a.addEventListener("click", (e) => {
  if (!tale || !hasNewPage()) return;
  e.preventDefault();
  openBook("story", a.href);
});

$("btn-run").addEventListener("click", run);
$("btn-step").addEventListener("click", stepOnce);
$("btn-clear").addEventListener("click", () => { stop(); blocks.highlight(null); blocks.restart(); rewind(); say(); sfx("away"); });
$("btn-undo").addEventListener("click", () => blocks.undo());
$("btn-book").addEventListener("click", () => { stop(); openBook(); });
$("btn-retry").addEventListener("click", () => {
  $("mission-overlay").classList.remove("show");
  document.body.classList.remove("won");
  // Còn bước nào chưa gọn thì quay lại đúng bước đó, chương trình cũ vẫn còn. Gọn hết rồi thì chơi lại từ đầu.
  const weak = steps.findIndex((s, i) => used[i] > s.par);
  if (weak < 0) { used.fill(null); saved.length = 0; } else used[weak] = null;
  enter(Math.max(0, weak), saved[weak]);
});

/* ---------- các con đường ---------- */
async function showArena(index) {
  for (const [i, dot] of [...$("arena-dots").children].entries()) dot.setAttribute("aria-pressed", String(i === index));
  setBag(0);
  await scene.showArena(index);
}
function paintDots() {
  $("arena-dots").replaceChildren(...(part.arenas.length < 2 ? [] : part.arenas).map((_, i) => {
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
  if (nth === 0) return say(part.hint);
  stop();
  rewind();
  if (nth === 1) { scene.showTrail(runProgram(part.answer, part.arenas[scene.arenaIndex]).steps); return say("say.trail"); }
  const used = new Set(), collect = (list = []) => { for (const b of list) { used.add(b.cmd); collect(b.body); collect(b.other); } };
  collect(part.answer.main);
  collect(part.answer.magic);
  collect(part.answer.bell);
  collect(part.answer.pal);
  blocks.glow(used);
  say("say.blocks");
});

/* ---------- đồ vật ---------- */
const paintTools = () => {
  setLabel($("btn-speed"), icon(SPEEDS[speed].art), SPEEDS[speed].label);
};
setLabel($("btn-hint"), icon("hint"), "hint");
setLabel($("btn-step"), icon("step"), "step");
setLabel($("btn-clear"), icon("clean"), "clear");
setLabel($("btn-undo"), icon("undo"), "undo");
setLabel($("btn-book"), icon("book"), "book");
setLabel($("btn-guide"), icon("bang"));
setAria($("btn-guide"), "guide");
$("btn-guide").hidden = !level.news.length; // màn không có khối mới thì ẩn đi cho gọn, phím I vẫn mở được
$("btn-guide").addEventListener("click", () => { stop(); guide(); });
$("btn-undo").classList.add("empty");
$("btn-speed").addEventListener("click", () => { speed = (speed + 1) % SPEEDS.length; paintTools(); });
settingsButton($("btn-settings"));

/* ---------- phím tắt ---------- */
const press = (id) => () => $(id).click(), won = () => $("mission-overlay").classList.contains("show");
// Lúc đang ăn mừng thì chỉ còn đi tiếp, chơi lại và đóng.
const playing = (go) => () => { if (!document.body.classList.contains("won") && !document.querySelector("#storybook.show, #guide.show, #settings.show, #policy.show")) go(); };
shortcuts([
  { keys: [" "], label: "keys.run", run: () => { const page = document.querySelector("#storybook.show .next-page, #guide.show .next-page"); if (page?.getClientRects().length) page.click(); else if (won()) $("btn-next-level").click(); else playing(run)(); } },
  { keys: ["s", "ArrowRight"], label: "keys.step", run: playing(stepOnce) },
  { keys: ["z"], label: "undo", run: playing(() => blocks.undo()) },
  { keys: ["y"], label: "redo", run: playing(() => blocks.redo()) },
  { keys: ["r"], label: "clear", run: () => (won() ? press("btn-retry")() : playing(press("btn-clear"))()) },
  { keys: ["h"], label: "hint", run: playing(press("btn-hint")) },
  { keys: ["i"], label: "guide", run: () => closeGuide() || playing(press("btn-guide"))() },
  { keys: ["t"], label: "speed", run: playing(press("btn-speed")) },
  { keys: ["m"], label: "sound", run: () => { mute(!muted()); repaintSettings(); } },
  { keys: ["l"], label: "language", run: () => { otherLanguage(); repaintSettings(); } },
  { keys: ["c"], label: "settings", run: toggleSettings },
  { keys: ["b"], label: "book", run: () => closeBook() || press("btn-book")() },
  { keys: ["Escape"], label: "keys.close", run: () => closeSettings() || closeBook() || closeGuide() || skip() || leave(HOME) },
]);
paintTools();
paintRun();
paintDots();
paintStep();
secret({ chapter: key === "random" ? null : Number(key.split("-")[0]), win() { stop(); halt(); steps.forEach((s, i) => { used[i] ??= s.par; }); finale(); } });
document.body.classList.add("ready");
introduce();
