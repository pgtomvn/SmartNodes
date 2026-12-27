// js/mapApp.js - trang bản đồ: chọn màn chơi
import { HandCursor } from "./handCursor.js";
import { icon } from "./icons.js";
import { otherLanguage, setAria, setText } from "./i18n.js";
import { requireCamera } from "./cameraGate.js";
import { CHAPTERS } from "./missions.js";
import { currentLevel, isOpen, loadSolved, loadStars } from "./progress.js";
import { closeBook, hasNewPage, openBook } from "./storybook.js";
import { shortcuts } from "./shortcuts.js";
import { mute, muted, startMusic } from "./music.js";
import { leave, swap } from "./iris.js";
import { sfx } from "./sfx.js";
import { fx } from "./fx.js";
import "./fingers.js";
import { closeSettings, repaintSettings, settingsButton, toggleSettings } from "./settings.js";
import { coach, skip } from "./coach.js";
import { secret } from "./secret.js";
import { HARD } from "./mystery.js";
import { partCard } from "./partCard.js";
import { PARTS } from "./story.js";
import { MapScene, PAGES } from "./pixel/mapScene.js";

// Bản đồ có hai lớp: nhìn từ xa thấy các hành tinh, bấm vào thì tới phong cảnh riêng của hành tinh đó.

const stars = loadStars(), here = currentLevel(stars), title = document.getElementById("map-title"), idea = document.getElementById("map-idea");
let open = -1; // hành tinh đang đứng, -1 là nhìn từ xa
const make = (tag, props, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };

// Chỗ còn khoá: lắc một cái và nói cần chơi xong gì trước, rồi trả lại tên cũ.
function refuse(el, why) {
  sfx("no");
  setText(title, why);
  clearTimeout(refuse.wait);
  refuse.wait = setTimeout(() => setText(title, open < 0 ? "map.title" : isles[open].title), 2600);
  el.classList.remove("shake");
  void el.offsetWidth; // cho hiệu ứng chạy lại từ đầu
  el.classList.add("shake");
}

// hard: mức của Hành tinh Bí Ẩn. Nơi ấy không có sao, chỉ ghi số màn đã giải.
const solved = loadSolved();
function stone(key, name, hard = 0) {
  const ready = isOpen(key, stars), got = stars[key] ?? 0;
  const el = make("a", { className: `stone${ready ? "" : " locked"}${key === here ? " here" : ""}`, href: `code.html?level=${key}${hard ? `&hard=${hard}` : ""}` });
  el.dataset.level = key + (hard || "");
  if (!ready) { el.setAttribute("aria-disabled", "true"); el.append(icon("lock")); }
  else el.append(make("b", { textContent: hard ? "?".repeat(hard) : key.split("-")[1] }));
  if (got) el.append(make("span", { className: "got" }, ...Array.from({ length: got }, () => icon("star"))));
  if (solved[hard]) el.append(make("span", { className: "got" }, icon("star"), make("i", { textContent: `×${solved[hard]}` })));
  const label = make("span", { className: "stone-name" });
  setText(label, name);
  el.append(label);
  setAria(el, { vi: `${name.vi}${got ? `, ${got} sao` : ""}`, en: `${name.en}${got ? `, ${got} stars` : ""}` });
  el.addEventListener("click", (e) => {
    if (ready) return sfx("drop");
    e.preventDefault();
    refuse(el, "map.locked");
  });
  return el;
}

const isles = [
  ...CHAPTERS.map((c, i) => ({ id: c.id, got: c.levels.reduce((n, _, j) => n + (stars[`${i + 1}-${j + 1}`] ?? 0), 0), all: c.levels.length * 3, title: c.title, help: c.idea, about: c.about, stones: c.levels.map((l, j) => stone(`${i + 1}-${j + 1}`, l.title)) })),
  { id: "mystery", title: "map.mystery", help: "map.mystery.help", about: "map.mystery.about", needs: CHAPTERS.filter((c) => !c.part).at(-1).title, stones: HARD.map((name, i) => stone("random", name, i + 1)) },
].map((isle, i, all) => {
  const h2 = make("h2", {}), help = make("p", {});
  setText(h2, isle.title);
  setText(help, isle.help);
  const name = make("div", { className: "isle-name" }, h2, help), planet = make("a", { className: "planet", href: `#${isle.id}` });
  setAria(planet, isle.title);
  // Chưa xong hành tinh trước thì hành tinh này còn khoá.
  const shut = isle.stones.every((s) => s.classList.contains("locked"));
  if (shut) { planet.classList.add("locked"); planet.setAttribute("aria-disabled", "true"); planet.append(icon("lock")); }
  if (isle.all && !shut) name.append(make("p", { className: "total" }, icon("star"), `${isle.got}/${isle.all}`));
  return { ...isle, name, planet, shut, needs: isle.needs ?? all[i - 1]?.title };
});
const sections = isles.map((i) => make("section", {}, i.planet, i.name, ...i.stones));
document.getElementById("islands").append(...sections);

const wanted = () => isles.findIndex((i) => `#${i.id}` === location.hash && !i.shut);
const mine = PAGES[here.split("-")[0] - 1]; // trang có hành tinh đang chơi
let page = PAGES[wanted()] ?? mine;

const put = (el, { x, y }) => { el.style.left = `${x}px`; el.style.top = `${y}px`; };
const scene = new MapScene({
  here, page, states: isles.map((i) => i.stones.map((s) => (s.classList.contains("locked") ? 0 : s.querySelector(".got") ? 2 : 1))), getHandState: () => HandCursor.state,
  onPlace: (places, unit) => {
    document.getElementById("islands").style.setProperty("--k", `${unit}px`); // một ô pixel của tranh
    for (const [i, p] of places.entries()) { put(isles[i].name, p.name); put(isles[i].planet, p.planet); isles[i].planet.style.setProperty("--r", `${p.planet.r}px`); isles[i].stones.forEach((s, k) => put(s, p.stones[k])); }
    document.body.classList.add("placed");
  },
  // Nhãn và nút trôi cùng hành tinh. Trang nào đã ra khỏi màn hình thì ẩn hẳn, khỏi bấm nhầm.
  onSlide: (offs, still) => sections.forEach((s, i) => { s.style.translate = `${offs[i]}px`; s.classList.toggle("away", still ? PAGES[i] !== page : Math.abs(offs[i]) >= innerWidth); }),
});
scene.start();

/* ---------- các trang trời ---------- */
const prev = document.getElementById("btn-prev"), next = document.getElementById("btn-next"), last = Math.max(...PAGES), pips = Array.from({ length: last + 1 }, () => make("i"));
document.getElementById("map-pips").append(...pips);
function turn(to, now = false, quiet = now) {
  to = Math.min(last, Math.max(0, to));
  if (to !== page && !quiet) sfx("page");
  page = to;
  scene.slide.to(page, now);
  if (now) scene.settle();
  prev.hidden = page === 0;
  next.hidden = page === last;
  pips.forEach((p, i) => p.classList.toggle("on", i === page));
}
prev.addEventListener("click", () => turn(page - 1));
next.addEventListener("click", () => turn(page + 1));
turn(page, true);

// Chụm vào khoảng trời trống rồi kéo ngang: dải trời trượt theo tay, thả ra thì sang trang.
let grab = null, pinched = false;
(function swipe() {
  requestAnimationFrame(swipe);
  const { isPinching, cursorX: x, cursorY: y } = HandCursor.state;
  if (isPinching && !pinched && open < 0 && !document.elementFromPoint(x, y)?.closest("a, button, [role=dialog], .camera-gate")) grab = { x, by: 0 };
  else if (isPinching && grab) scene.slide.hold((grab.by = (grab.x - x) / innerWidth * 1.3));
  else if (!isPinching && grab) { const to = scene.slide.drop(grab.by); grab = null; turn(to); }
  pinched = isPinching;
})();
// Vuốt ngón tay trên màn hình cảm ứng thì cũng sang trang như vậy.
let swiped = null;
addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && e.isPrimary && open < 0 && !trip && !e.target.closest("button, .sign, [role=dialog], .camera-gate")) swiped = { x: e.clientX, by: 0 }; });
addEventListener("pointermove", (e) => { if (swiped && e.isPrimary) scene.slide.hold((swiped.by = (swiped.x - e.clientX) / innerWidth * 1.3)); });
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => { if (!swiped || !e.isPrimary) return; const to = scene.slide.drop(swiped.by); swiped = null; turn(to); });

/* ---------- hai lớp của bản đồ ---------- */
function show(i, how) {
  open = i;
  if (i >= 0) turn(PAGES[i], true);
  document.body.classList.toggle("landed", i >= 0);
  sections.forEach((s, k) => s.classList.toggle("open", k === i));
  setText(title, i < 0 ? "map.title" : isles[i].title);
  setText(idea, i < 0 ? "" : isles[i].about ?? isles[i].help);
  return i < 0 ? scene.close() : scene.open(i, how);
}
async function go(i, el) {
  if (go.busy) return;
  go.busy = true;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  history.pushState(null, "", i < 0 ? location.pathname : `#${isles[i].id}`);
  sfx("drop");
  if (i >= 0) { scene.load(i); scene.zoomTo(i); }
  await swap(i < 0 ? innerWidth / 2 : x, i < 0 ? innerHeight / 2 : y, () => show(i));
  go.busy = false;
}
const back = () => go(-1, document.getElementById("btn-space"));
isles.forEach((isle, i) => isle.planet.addEventListener("click", (e) => { e.preventDefault(); if (!isle.shut) return go(i, isle.planet); refuse(isle.planet, isle.needs && { vi: `Chơi xong ${isle.needs.vi} đã nhé!`, en: `Finish ${isle.needs.en} first!` }); }));
document.getElementById("btn-space").addEventListener("click", back);
addEventListener("popstate", () => show(wanted()));
// Cảnh hỏi mỗi khung hình: tay hoặc chuột đang chỉ vào đâu.
const aimed = (el) => el.matches(".vhover, :hover, :focus-visible"), look = scene.update.bind(scene);
scene.update = (dt) => { scene.pointed = { globe: open < 0 ? isles.findIndex((i) => aimed(i.planet)) : -1, stone: open < 0 ? -1 : isles[open].stones.findIndex((s) => aimed(s) && !s.classList.contains("locked")) }; look(dt); };

/* ---------- bay sang hành tinh kế ---------- */
// Vừa xong màn cuối của một hành tinh thì trang chơi mở map.html?fly=N: đứng ở hành tinh thứ N, rồi bay sang hành tinh sau nó.
const goal = Number(new URLSearchParams(location.search).get("fly")), flight = isles[goal - 1] && isles[goal] && !isles[goal].shut ? { from: goal - 1, to: goal } : null;
let trip = null;
if (flight) {
  history.replaceState(null, "", `${location.pathname}#${isles[flight.to].id}`); // tải lại trang thì đứng luôn ở hành tinh mới
  document.body.classList.add("flying");
  scene.load(flight.to);
  await show(flight.from, { at: isles[flight.from].stones.length - 1 });
} else if (wanted() >= 0) await show(wanted());

async function fly({ from, to }) {
  const arrive = () => { scene.trip = trip = null; document.body.classList.remove("flying"); document.body.classList.add("arrived"); return show(to, { drop: true }); };
  let hush = () => {}; // tắt tiếng đang kêu khi trẻ chụm để tới luôn
  scene.onFall = () => sfx("tumble");
  scene.onLand = () => sfx("land");
  if (scene.calm) return arrive();
  trip = scene.depart(from, to, { fresh: !isles[to].got, onCue: (name) => { if (name === "page") { if (PAGES[to] !== page) turn(PAGES[to], false, true); } else hush = sfx(name); } });
  trip.onSkip = () => hush();
  const cut = () => trip?.skip();
  addEventListener("click", cut);
  await trip.launch();
  if (!trip.cut) { await swap(innerWidth / 2, innerHeight / 3, () => show(-1)); await trip.cross(); }
  removeEventListener("click", cut);
  if (open < 0) scene.zoomTo(to);
  const { x, y, off = 0 } = scene.globes[to];
  await swap(...(open < 0 ? [(x + off) * scene.k, y * scene.k] : [innerWidth / 2, innerHeight / 2]), arrive);
}
secret();
startMusic("home");
fx.followHands(HandCursor.hands);
document.getElementById("btn-book").addEventListener("click", () => openBook());
settingsButton(document.getElementById("btn-settings"));
const reading = () => document.querySelector("#storybook.show, #settings.show, #policy.show"), flip = (way) => () => { if (open < 0 && !reading()) turn(page + way); };
shortcuts([
  { keys: [" "], label: "keys.play", run: () => { if (trip) return trip.skip(); const page = document.querySelector("#storybook.show .next-page"); if (page?.getClientRects().length) page.click(); else if (reading()) return; else if (open < 0 && page !== mine) turn(mine); else (open < 0 ? isles[here.split("-")[0] - 1].planet : document.querySelector("section.open .stone.here") ?? document.querySelector("section.open .stone:not(.locked)") ?? document.querySelector(".stone.here")).click(); } },
  { keys: ["ArrowLeft", "ArrowRight"], label: "keys.pages", run: (key) => flip(key === "ArrowLeft" ? -1 : 1)() },
  { keys: ["b"], label: "book", run: () => closeBook() || openBook() },
  { keys: ["m"], label: "sound", run: () => { mute(!muted()); repaintSettings(); } },
  { keys: ["l"], label: "language", run: () => { otherLanguage(); repaintSettings(); } },
  { keys: ["c"], label: "settings", run: toggleSettings },
  { keys: ["Escape"], label: "keys.home", run: () => { if (trip) return trip.skip(); return closeSettings() || closeBook() || skip() || (open >= 0 ? back() : leave("index.html")); } },
]);
window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

await requireCamera({ auto: true });
document.body.classList.add("ready");
if (flight) await fly(flight);
if (flight && CHAPTERS[flight.to]?.part) { const part = PARTS[CHAPTERS[flight.to].part - 1]; if (CHAPTERS[flight.from].part !== CHAPTERS[flight.to].part) await partCard(part); } // vừa sang phần mới: Tí Tách kéo tấm biển tên ngang trời
if (hasNewPage() && !(flight && isles[flight.to].got)) openBook(); // lần đầu tới bản đồ: đọc trang mở đầu. Bay tới hành tinh đã chơi rồi thì thôi
if (here === "1-1" && page === 0) coach("map", { landed: () => open >= 0 }); // chưa chơi màn nào: tay ảo chỉ cách vào hành tinh
