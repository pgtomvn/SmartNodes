// js/blockGuide.js
// Bảng giải thích khối lệnh. Tự mở khi màn có khối chưa gặp bao giờ, và mở lại được bằng nút chấm than.
import { icon, setLabel } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { BLOCKS } from "./missions.js";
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
  const next = make("button", { type: "button", className: "cta next-page" }), close = make("button", { type: "button", className: "tool close" });
  setLabel(close, icon("close"));
  setAria(close, "book.close");
  setText(badge, "guide.new");
  const root = make("div", { id: "guide" }, tabs, close, make("div", { className: "paper" }, make("div", { className: "guide-head" }, name, badge), canvas, sample, text), make("div", { className: "book-nav" }, next));
  root.setAttribute("role", "dialog");
  setAria(root, "guide");
  document.body.append(root);

  const stage = new MiniStage(canvas, (step) => { for (const c of sample.querySelectorAll(".chip")) c.classList.toggle("on", !!step && (c.dataset.id === step.id || !!step.trail?.some((o) => (o.id ?? o) === c.dataset.id))); });
  let list = [], fresh = [], at = 0, sky;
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
    sample.replaceChildren(...chips(guide.main), ...[["magic", "book"], ["bell", "bell"]].filter(([part]) => guide[part]).map(([part, art]) => { const head = make("span", { className: "chip" }, icon(art)); head.dataset.id = part; return make("span", { className: "hold spell" }, head, ...chips(guide[part])); }));
    [...tabs.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    setLabel(next, icon(after() < 0 ? "play" : "next"), after() < 0 ? "guide.ok" : "guide.next");
    stage.play(guide, sky);
  }
  const hide = () => { root.classList.remove("show"); stage.stop(); };
  close.addEventListener("click", () => { sfx("page"); hide(); });
  next.addEventListener("click", () => { sfx("page"); if (after() < 0) hide(); else show(after()); });

  return {
    root, hide,
    open(cmds, news, theme) {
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

const explained = (level) => [...level.blocks, ...(level.bellSlots ? ["BELL"] : [])].filter((cmd) => cmd in GUIDES);
export const newBlocks = (level) => { const known = knownBlocks(); return explained(level).filter((cmd) => !known.has(cmd)); };
export function openGuide(level) { (card ??= build()).open(explained(level), newBlocks(level), level.chapter.id); }
export const closeGuide = () => { const was = !!card?.root.classList.contains("show"); if (was) card.hide(); return was; };
