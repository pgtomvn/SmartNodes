// js/secret.js
// Nút bí mật của người làm game: xong ngay một màn, một hành tinh, hoặc nhảy tới bất kỳ đâu. Bình thường không hiện.
// Bấm Ctrl + Alt + V để hiện hoặc giấu. Máy nào đã mở thì nhớ trên máy đó. Đây là lối tắt để thử game, không phải khoá bảo mật:
// ai đọc mã nguồn cũng tìm ra được, và nó chỉ đổi tiến độ trong trình duyệt của chính người bấm.
import { CHAPTERS, LEVELS } from "./missions.js";
import { icon, setLabel } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { loadStars, saveStars } from "./progress.js";
import { pagesOpen } from "./story.js";
import { sfx } from "./sfx.js";

const say = (vi, en) => ({ vi, en }), ON = "smartnodes_owner", BACKUP = "smartnodes_owner_backup", SAVED = ["smartnodes_progress", "smartnodes_story", "smartnodes_guesses", "smartnodes_mystery"];
const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } }, put = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* bộ nhớ bị chặn: nút không có tác dụng */ } };
const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };

// Cất tiến độ thật trước lần đổi đầu tiên, để còn trả lại được.
const keep = () => { if (get(BACKUP) === null) put(BACKUP, JSON.stringify(SAVED.map(get))); };
export function giveBack() {
  const old = get(BACKUP);
  if (old === null) return false;
  JSON.parse(old).forEach((value, i) => put(SAVED[i], value));
  put(BACKUP, null);
  return true;
}
// Đánh dấu xong mọi màn từ đầu tới màn này, đủ ba sao, vì các màn mở theo thứ tự. Truyện thì chỉ để dành trang mới nhất.
export function finishUpTo(key) {
  keep();
  for (const k of Object.keys(LEVELS)) { saveStars(k, 3); if (k === key) break; }
  put("smartnodes_story", String(Math.max(Number(get("smartnodes_story")) || 0, pagesOpen(loadStars()) - 1)));
}

// here: { key, chapter, win } khi đang trong màn chơi. win: diễn cảnh thắng ngay.
export function secret(here = null) {
  let tab = null, card = null;
  const go = (href) => { location.href = href; if (href.split("#")[0] === location.pathname.split("/").at(-1)) location.reload(); };
  const button = (className, label, run) => { const b = make("button", { type: "button", className }); if (typeof label === "string") b.textContent = label; else setText(b, label); b.addEventListener("click", (e) => { e.stopPropagation(); sfx("gem"); run(b); }); return b; };
  const hide = () => { const was = !!card?.classList.contains("show"); card?.classList.remove("show"); return was; };

  function build() {
    const title = make("h2"), note = make("p"), close = make("button", { type: "button", className: "tool close" }), stars = loadStars();
    setText(title, say("Nút bí mật", "Secret button"));
    setText(note, say("Chụm vào tên hành tinh: xong hết hành tinh đó. Chụm vào số: xong tới màn đó. Các màn trước nó cũng được tính là xong.", "Pinch a planet's name to finish all of it, or a number to finish up to that level. Everything before it counts as finished too."));
    setLabel(close, icon("close"));
    setAria(close, "book.close");
    close.addEventListener("click", (e) => { e.stopPropagation(); sfx("page"); hide(); });
    const rows = CHAPTERS.map((c, i) => make("div", { className: "secret-row" }, button("secret-name", c.title, () => { finishUpTo(`${i + 1}-${c.levels.length}`); go(`map.html#${c.id}`); }),
      ...c.levels.map((_, j) => { const key = `${i + 1}-${j + 1}`, b = button(`secret-level${stars[key] ? " done" : ""}`, key, () => { finishUpTo(key); go(`map.html#${c.id}`); }); b.dataset.level = key; return b; })));
    const now = here ? [button("cta", say("Xong màn này", "Finish this level"), () => { hide(); keep(); here.win(); }), ...(here.chapter ? [button("cta", say("Xong hành tinh này", "Finish this planet"), () => { finishUpTo(`${here.chapter}-${CHAPTERS[here.chapter - 1].levels.length}`); location.href = `map.html?fly=${here.chapter}#${CHAPTERS[here.chapter - 1].id}`; })] : [])] : [];
    const undo = button("tool", say("Trả lại tiến độ thật", "Put my real progress back"), () => { if (giveBack()) go("map.html"); });
    undo.hidden = get(BACKUP) === null;
    card = make("div", { id: "secret" }, close, make("div", { className: "paper" }, title, ...(now.length ? [make("div", { className: "secret-now" }, ...now)] : []), note, make("div", { className: "secret-grid" }, ...rows)), undo);
    card.setAttribute("role", "dialog");
    document.body.append(card);
  }

  function paint() {
    const on = get(ON) === "1";
    if (on && !tab) {
      tab = make("button", { id: "btn-secret", type: "button" }, icon("star"));
      setAria(tab, say("Nút bí mật", "Secret button"));
      tab.addEventListener("click", (e) => { e.stopPropagation(); sfx("page"); if (hide()) return; card?.remove(); build(); card.classList.add("show"); });
      document.body.append(tab);
    }
    if (tab) tab.hidden = !on;
    if (!on) hide();
  }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && e.code === "KeyV" && !e.repeat) { e.preventDefault(); put(ON, get(ON) === "1" ? null : "1"); sfx("reveal"); paint(); }
    else if (e.key === "Escape" && hide()) e.stopImmediatePropagation();
  }, true);
  paint();
}
