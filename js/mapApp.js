// js/mapApp.js - trang bản đồ: chọn màn chơi
import { HandCursor } from "./handCursor.js";
import { icon } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { requireCamera } from "./cameraGate.js";
import { CHAPTERS } from "./missions.js";
import { currentLevel, isOpen, loadStars } from "./progress.js";
import { sfx } from "./sfx.js";

const { MapScene } = await import(document.documentElement.dataset.style === "pixel" ? "./pixel/mapScene.js" : "./mapScene.js");

const stars = loadStars(), here = currentLevel(stars), title = document.getElementById("map-title");
const make = (tag, props, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };

function stone(key, name) {
  const open = isOpen(key, stars), got = stars[key] ?? 0;
  const el = make("a", { className: `stone${open ? "" : " locked"}${key === here ? " here" : ""}`, href: `code.html?level=${key}` });
  el.dataset.level = key;
  if (!open) { el.setAttribute("aria-disabled", "true"); el.append(icon("lock")); }
  else el.append(make("b", { textContent: key === "random" ? "?" : key.split("-")[1] }));
  if (got) el.append(make("span", { className: "got" }, ...Array.from({ length: got }, () => icon("star"))));
  setAria(el, { vi: `${name.vi}${got ? `, ${got} sao` : ""}`, en: `${name.en}${got ? `, ${got} stars` : ""}` });
  el.addEventListener("click", (e) => {
    if (open) return sfx("drop");
    e.preventDefault();
    sfx("no");
    setText(title, "map.locked");
    el.classList.remove("shake");
    void el.offsetWidth; // cho hiệu ứng chạy lại từ đầu
    el.classList.add("shake");
  });
  return el;
}

const isles = [
  ...CHAPTERS.map((c, i) => ({ title: c.title, help: c.idea, stones: c.levels.map((l, j) => stone(`${i + 1}-${j + 1}`, l.title)) })),
  { title: "map.mystery", help: "map.mystery.help", stones: [stone("random", { vi: "Hành tinh Bí Ẩn", en: "Mystery Planet" })] },
].map((isle) => {
  const h2 = make("h2", {}), help = make("p", {});
  setText(h2, isle.title);
  setText(help, isle.help);
  return { ...isle, name: make("div", { className: "isle-name" }, h2, help) };
});
document.getElementById("islands").append(...isles.map((i) => make("section", {}, i.name, ...i.stones)));

const put = (el, { x, y }) => { el.style.left = `${x}px`; el.style.top = `${y}px`; };
const scene = new MapScene({
  here, musicUrl: "assets/audio/soundtrack.mp3", getHandState: () => HandCursor.state,
  onPlace: (places) => {
    for (const [i, p] of places.entries()) { put(isles[i].name, p.name); isles[i].stones.forEach((s, k) => put(s, p.stones[k])); }
    document.body.classList.add("placed");
  },
});
scene.start();
window.addEventListener("pagehide", () => { scene.stop(); HandCursor.stop(); });
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

await requireCamera({ auto: true });
document.body.classList.add("ready");
