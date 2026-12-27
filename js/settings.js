// js/settings.js
// Bảng cài đặt: âm lượng nhạc, âm lượng tiếng động, ngôn ngữ, toàn màn hình và bảng phím tắt. Trang nào cũng mở được.
import { icon, setLabel } from "./icons.js";
import { language, setAria, setLanguage, setText } from "./i18n.js";
import { HandCursor } from "./handCursor.js";
import { freshen } from "./music.js";
import { canFull, isFull, setFull } from "./fullscreen.js";
import { closePolicy, openPolicy } from "./policy.js";
import { TOP, isMuted, setMuted, setVolume, sfx, volumeOf } from "./sfx.js";

const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
const button = (className, ...children) => make("button", { type: "button", className }, ...children);
const row = (name, art, ...children) => { const b = make("b"); setText(b, name); return make("div", { className: "set-row" }, icon(art), b, make("div", { className: "set-choice" }, ...children)); };

let card = null;
function build() {
  const title = make("h2"), close = button("tool close", icon("close")), keys = button("tool set-keys"), bars = {};
  setText(title, "settings");
  setAria(close, "book.close");
  setLabel(keys, icon("keys"), "keys.title");
  const policy = button("tool set-keys");
  setLabel(policy, icon("lock"), { vi: "Riêng tư", en: "Privacy" });
  policy.addEventListener("click", () => { hide(); openPolicy(); });

  // Cột âm lượng cao dần. Nút đầu tiên là tắt tiếng. Chụm rồi lướt ngang qua các cột cũng chỉnh được.
  const volume = (kind, name, art) => {
    bars[kind] = Array.from({ length: TOP + 1 }, (_, n) => {
      const b = button(n ? "bar" : "bar off", ...(n ? [] : [icon("mute")]));
      b.style.setProperty("--n", n);
      b.addEventListener("click", () => choose(kind, n));
      return b;
    });
    return row(name, art, ...bars[kind]);
  };
  function choose(kind, n) {
    const mute = isMuted();
    if ((mute ? 0 : volumeOf(kind)) === n) return;
    // Đang tắt hết mà bật lại một loại thì chỉ loại đó có tiếng.
    if (mute) { setMuted(false); for (const k of ["music", "sfx"]) if (k !== kind) setVolume(k, 0); }
    setVolume(kind, n);
    freshen();
    paint();
    if (kind === "sfx") sfx("gem");
  }
  const langs = [["vi", "Tiếng Việt"], ["en", "English"]].map(([id, name]) => { const b = button("pick", name); b.lang = id; b.addEventListener("click", () => { sfx("tick"); setLanguage(id); paint(); }); return b; });
  // Trình duyệt chỉ cho vào toàn màn hình sau một lần bấm thật. Chụm tay mà chưa được thì nút tự nói cần làm gì.
  const fulls = [["set.on", true], ["set.off", false]].map(([name, on]) => { const b = button("pick"); setText(b, name); b.addEventListener("click", async () => { sfx("tick"); const done = await setFull(on); paint(); if (!done) setText(fulls[0], "set.full.tap"); }); return b; });
  addEventListener("fullscreen", () => paint());
  const paper = make("div", { className: "paper" }, title, volume("music", "set.music", "note"), volume("sfx", "set.sfx", "sound"), row("set.language", "globe", ...langs), row("set.full", "full", ...fulls));
  if (!canFull()) paper.lastElementChild.hidden = true;
  keys.classList.add("keys-only"); // máy cảm ứng không có bàn phím thì ẩn, xem pixel.css
  const root = make("div", { id: "settings" }, close, paper, make("div", { className: "book-nav" }, keys, policy));
  root.setAttribute("role", "dialog");
  setAria(root, "settings");
  document.body.append(root);

  function paint() {
    for (const [kind, name] of [["music", { vi: "Nhạc nền", en: "Music" }], ["sfx", { vi: "Tiếng động", en: "Sounds" }]]) {
      const now = isMuted() ? 0 : volumeOf(kind);
      bars[kind].forEach((b, n) => {
        b.classList.toggle("lit", n > 0 && n <= now);
        b.setAttribute("aria-pressed", String(n === now));
        setAria(b, n ? { vi: `${name.vi}: mức ${n}`, en: `${name.en}: level ${n}` } : { vi: `${name.vi}: tắt`, en: `${name.en}: off` });
      });
    }
    setText(fulls[0], "set.on");
    fulls.forEach((b, i) => b.setAttribute("aria-pressed", String(isFull() === !i)));
    langs.forEach((b) => b.setAttribute("aria-pressed", String(b.lang === language())));
  }

  // Tay đang chụm mà lướt sang cột khác của cùng một hàng thì âm lượng đổi theo.
  let kind = null;
  function sweep() {
    if (!root.classList.contains("show")) return;
    requestAnimationFrame(sweep);
    const { isPinching, cursorX, cursorY } = HandCursor.state, under = isPinching ? document.elementFromPoint(cursorX, cursorY)?.closest(".bar") : null, which = under && Object.keys(bars).find((k) => bars[k].includes(under));
    if (!isPinching) kind = null;
    else if (which) { kind ??= which; if (which === kind) choose(kind, bars[kind].indexOf(under)); }
  }
  const hide = () => root.classList.remove("show");
  close.addEventListener("click", () => { sfx("page"); hide(); });
  keys.addEventListener("click", () => { hide(); dispatchEvent(new Event("show-keys")); });
  return { root, hide, paint, open() { paint(); root.classList.add("show"); sfx("page"); sweep(); } };
}

export function openSettings() { (card ??= build()).open(); }
export const closeSettings = () => { if (closePolicy()) return true; const was = !!card?.root.classList.contains("show"); if (was) card.hide(); return was; };
export const toggleSettings = () => closeSettings() || openSettings();
export const repaintSettings = () => card?.paint(); // khi đổi âm thanh hoặc ngôn ngữ bằng phím tắt

// Nút bánh răng của trang.
export function settingsButton(el) {
  setLabel(el, icon("gear"), "settings");
  el.addEventListener("click", openSettings);
}
