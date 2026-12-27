// js/blockGuide.js
// Bảng giải thích khối lệnh. Tự mở ở đầu màn dạy khối mới, và mở lại được bằng nút chấm than.
// Nút "Chỉ mình cách làm" chỉ có ở khối mà chính màn này dạy, khối cũ thì chỉ xem lại lời giải thích.
import { icon, setLabel } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { BLOCKS, ownRails } from "./missions.js";
import { GUIDES, knownBlocks, learned } from "./guides.js";
import { MiniStage } from "./pixel/miniStage.js";
import { THEMES } from "./pixel/scene.js";
import { sfx } from "./sfx.js";

const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
// Đoạn lệnh mẫu: khối ôm khối khác thì vẽ thành khung ôm lấy phần bên trong.
const chips = (list) => list.map((b) => {
  const pic = make("span", { className: "chip" }, icon(BLOCKS[b.cmd].art), ...(b.times ? [make("b", { textContent: b.times })] : []));
  pic.dataset.id = b.id;
  const mark = (name) => make("span", { className: "chip mark" }, icon(name));
  if (b.other) return make("span", { className: "hold" }, pic, mark("snow"), ...chips(b.body), mark("flower"), ...chips(b.other));
  return b.body ? make("span", { className: "hold" }, pic, ...chips(b.body)) : pic;
});

let card = null;
function build() {
  const canvas = make("canvas", { className: "demo" }), sample = make("div", { className: "sample" }), badge = make("span", { className: "badge" }), name = make("h2"), text = make("p"), tabs = make("div", { className: "tabs" });
  const next = make("button", { type: "button", className: "cta next-page" }), show_me = make("button", { type: "button", className: "tool show-me" }), close = make("button", { type: "button", className: "tool close" });
  setLabel(close, icon("close"));
  setAria(close, "book.close");
  setText(badge, "guide.new");
  const root = make("div", { id: "guide" }, tabs, close, make("div", { className: "paper" }, make("div", { className: "guide-head" }, name, badge), canvas, sample, text), make("div", { className: "book-nav" }, show_me, next));
  setLabel(show_me, icon("hand"), "coach.again");
  root.setAttribute("role", "dialog");
  setAria(root, "guide");
  document.body.append(root);

  const stage = new MiniStage(canvas, (step) => { for (const c of sample.querySelectorAll(".chip")) c.classList.toggle("on", [step, step?.palStep].some((s) => s && (c.dataset.id === s.id || s.trail?.some((o) => o.id === c.dataset.id))) || (c.dataset.id === "pal" && !!step?.palStep)); });
  let own = [], list = [], fresh = [], at = 0, sky;
  const fit = () => { const k = Math.max(2, Math.min(4, Math.floor((innerWidth - 120) / 216), Math.floor((innerHeight - 400) / 112))); root.style.setProperty("--pw", `${216 * k}px`); root.style.setProperty("--ph", `${112 * k}px`); };
  addEventListener("resize", fit);
  const after = () => list.findIndex((cmd, i) => i > at && fresh.includes(cmd));

  function show(i) {
    at = i;
    const cmd = list[i], guide = GUIDES[cmd];
    learned(cmd);
    setText(name, BLOCKS[cmd].label);
    setText(text, guide.text);
    badge.hidden = !fresh.includes(cmd);
    show_me.hidden = !teach || !own.includes(cmd);
    sample.replaceChildren(...chips(guide.main), ...[["magic", "book"], ["bell", "bell"], ["pal", "beep"]].filter(([part]) => guide[part]).map(([part, art]) => { const head = make("span", { className: "chip" }, icon(art)); head.dataset.id = part; return make("span", { className: "hold spell" }, head, ...chips(guide[part])); }));
    [...tabs.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    setLabel(next, icon(after() < 0 ? "play" : "next"), after() < 0 ? "guide.ok" : "guide.next");
    stage.play(guide, sky);
  }
  let teach = null, always = false; // always: đóng bảng bằng cách nào thì tay ảo cũng ra hướng dẫn
  const hide = (then = always && teach) => { root.classList.remove("show"); stage.stop(); if (then) then(); };
  show_me.addEventListener("click", () => { sfx("page"); hide(teach); });
  close.addEventListener("click", () => { sfx("page"); hide(); });
  next.addEventListener("click", () => { sfx("page"); if (after() < 0) hide(); else show(after()); });

  return {
    root, hide,
    // lesson: bài tay ảo của bước này, có thì hiện nút "Chỉ mình cách làm".
    open(cmds, news, taught, theme, lesson, auto) {
      own = taught;
      teach = lesson; always = auto;
      list = cmds; fresh = news; sky = (THEMES[theme] ?? THEMES.mystery).sky;
      tabs.replaceChildren(...list.map((cmd, i) => { const b = make("button", { type: "button", className: "tab" }, icon(BLOCKS[cmd].art)); setAria(b, BLOCKS[cmd].label); b.addEventListener("click", () => { sfx("page"); show(i); }); return b; }));
      tabs.hidden = list.length < 2;
      fit();
      show(Math.max(0, list.findIndex((c) => fresh.includes(c))));
      root.classList.add("show");
      sfx("page");
    },
  };
}

const explained = (level) => [...level.blocks, ...ownRails(level)].filter((cmd) => cmd in GUIDES);
// taught: các khối màn này dạy. Khối ấy luôn được coi là mới ở đây, dù máy này đã từng mở bảng.
export const newBlocks = (level, taught = []) => { const known = knownBlocks(); return explained(level).filter((cmd) => taught.includes(cmd) || !known.has(cmd)); };
export function openGuide(level, taught, lesson = null, auto = false) { (card ??= build()).open(explained(level), newBlocks(level, taught), taught, level.look ?? level.chapter.id, lesson, auto); }
export const closeGuide = () => { const was = !!card?.root.classList.contains("show"); if (was) card.hide(); return was; };
