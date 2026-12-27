// js/storybook.js
// Cuốn truyện và bộ sưu tập sticker. Mở từ bản đồ, từ màn chơi, và tự mở khi có trang mới.
import { icon, setLabel } from "./icons.js";
import { setAria, setText, t } from "./i18n.js";
import { CHAPTERS, LEVELS } from "./missions.js";
import { currentLevel, isOpen, loadGuesses, loadStars } from "./progress.js";
import { PAGES, PARTS, STICKERS, BOOK_TITLE, pagesOpen, stickerAt } from "./story.js";
import { leave } from "./iris.js";
import { sfx } from "./sfx.js";
import { fx } from "./fx.js";

const LEAF = 4; // sticker và sổ tay: mỗi tờ bốn hành tinh
const KEY = "smartnodes_story"; // số trang đã đọc
const readCount = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return Infinity; } }; // không nhớ được thì đừng tự mở mãi
const remember = (n) => { try { if (n > readCount()) localStorage.setItem(KEY, n); } catch { /* lần sau đọc lại */ } };
export const hasNewPage = () => readCount() < pagesOpen(loadStars());

const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
const button = (className, art, label) => { const b = make("button", { type: "button", className }); setLabel(b, icon(art), label); return b; };

let book = null;

function build() {
  const root = make("div", { id: "storybook" }), art = make("img", { alt: "", draggable: false }), title = make("h2"), text = make("p"), count = make("span", { className: "page-count" });
  const tabs = ["story", "stickers", "notes"].map((name) => { const b = make("button", { type: "button", className: "tab" }); setText(b, `book.${name}`); b.addEventListener("click", () => { sfx("page"); show(name); }); return b; });
  const close = button("tool close", "close"), back = button("tool prev", "back"), next = button("cta next-page", "next", "book.next");
  setAria(close, "book.close");
  setAria(back, "book.back");
  const before = button("tool leaf", "back"), after = button("tool leaf", "next"), leaves = make("span", { className: "leaf" });
  setAria(before, "book.back");
  setAria(after, "book.next");
  root.setAttribute("role", "dialog");
  setAria(root, BOOK_TITLE);
  const page = make("article", { className: "page" }, make("div", { className: "picture" }, art), title, text), album = make("div", { className: "album" }), found = make("p", { className: "found" }), notes = make("div", { className: "notes" });
  const paper = make("div", { className: "paper" }, page, album, notes), nav = make("div", { className: "book-nav" }, back, count, next, before, leaves, after, found);
  root.append(make("div", { className: "tabs" }, ...tabs), close, paper, nav);
  document.body.append(root);

  let at = 0, open = 1, then = null, leaf = 0, tab = "story";
  const cells = Object.entries(STICKERS).map(([key, name], i) => {
    const pic = make("i"), label = make("span"), cell = make("button", { type: "button", className: "sticker" }, pic, label);
    pic.style.backgroundPosition = stickerAt(key);
    cell.dataset.level = key;
    cell.style.setProperty("--i", i % 16);
    cell.addEventListener("click", (e) => {
      if (cell.classList.contains("got")) { sfx("gem"); return fx.burst(e.clientX, e.clientY, { count: 14 }); }
      if (isOpen(key, loadStars())) return leave(`code.html?level=${key}`, e.clientX, e.clientY);
      sfx("no");
    });
    album.append(cell);
    return { key, name, label, cell };
  });

  // Tranh luôn phóng to theo số nguyên để từng ô pixel vẫn vuông.
  const fit = () => {
    // Màn hình rộng thì mở đôi như sách thật: tranh bên trái, chữ bên phải. Hẹp thì chữ nằm dưới tranh.
    const low = innerHeight <= 600, spread = innerWidth >= 1160 || low, k = Math.max(2, Math.min(5, ...(spread ? [Math.floor((innerWidth * 0.94 - 520) / 208), Math.floor((innerHeight - 250) / 112)] : [Math.floor((innerWidth - 150) / 208), Math.floor((innerHeight - 410) / 112)])));
    root.classList.toggle("spread", spread);
    root.style.setProperty("--pw", `${208 * k}px`);
    root.style.setProperty("--ph", `${112 * k}px`);
    root.style.setProperty("--cell", `${low ? 96 : 64 * Math.max(2, Math.min(3, Math.floor((innerWidth * 0.94 - 100) / 512)))}px`); // sticker 64 x 64, cũng phóng theo số nguyên
  };
  addEventListener("resize", fit);

  const turn = (to, way) => {
    at = to;
    art.src = `assets/pixel/story/${String(at).padStart(2, "0")}.png`;
    setText(title, PAGES[at].title);
    setText(text, PAGES[at].text);
    const part = PARTS.findLast((p) => at >= p.from);
    setText(count, { vi: `${part.name.vi} · ${at + 1} / ${PAGES.length}`, en: `${part.name.en} · ${at + 1} / ${PAGES.length}` });
    back.style.visibility = at ? "" : "hidden";
    const last = at === open - 1;
    setText(next.lastElementChild, !last ? "book.next" : then ? "book.go" : at === PAGES.length - 1 ? "book.end" : "book.done");
    remember(at + 1);
    if (way && !matchMedia("(prefers-reduced-motion: reduce)").matches) page.animate([{ transform: `perspective(1400px) rotateY(${way * 24}deg) translateX(${way * 60}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2, .9, .3, 1.15)" });
  };

  // Sổ tay: mỗi hành tinh một cột, thắng màn nào thì câu ghi nhớ của màn đó hiện ra.
  function write(stars) {
    notes.replaceChildren(...CHAPTERS.slice(leaf * LEAF, (leaf + 1) * LEAF).map((c, n) => {
      const i = leaf * LEAF + n;
      const h3 = make("h3"), rows = c.levels.map((l, j) => { const li = make("li", { className: stars[`${i + 1}-${j + 1}`] ? "" : "blank" }); if (li.className) li.textContent = `${i + 1}-${j + 1}`; else setText(li, l.learn); return li; });
      setText(h3, c.idea);
      return make("section", {}, h3, make("ul", {}, ...rows));
    }));
  }

  function flip(to) {
    leaf = to;
    leaves.textContent = `${leaf + 1} / ${Math.ceil(CHAPTERS.length / LEAF)}`;
    before.style.visibility = leaf ? "" : "hidden";
    after.style.visibility = (leaf + 1) * LEAF < CHAPTERS.length ? "" : "hidden";
    for (const { key, cell } of cells) cell.hidden = Math.floor((key.split("-")[0] - 1) / LEAF) !== leaf;
    if (tab === "notes") write(loadStars());
  }
  before.addEventListener("click", () => { sfx("page"); flip(leaf - 1); });
  after.addEventListener("click", () => { sfx("page"); flip(leaf + 1); });

  function show(name) {
    const stars = loadStars();
    tab = name;
    root.classList.toggle("on-album", name === "stickers");
    root.classList.toggle("on-notes", name === "notes");
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(["story", "stickers", "notes"][i] === name)));
    flip(Math.floor((currentLevel(stars).split("-")[0] - 1) / LEAF)); // mở đúng tờ có hành tinh đang chơi
    if (name !== "stickers") return;
    let got = 0;
    for (const { key, name: label, label: el, cell } of cells) {
      const has = stars[key] === 3, ready = isOpen(key, stars);
      got += has;
      cell.classList.toggle("got", has);
      cell.classList.toggle("closed", !has && !ready);
      setText(el, has ? label : { vi: ready ? `Màn ${key}: đủ 3 sao` : `Màn ${key}`, en: ready ? `Level ${key}: get 3 stars` : `Level ${key}` });
      setAria(cell, { vi: has ? label.vi : `Chưa có. Màn ${key}, ${LEVELS[key].title.vi}`, en: has ? label.en : `Missing. Level ${key}, ${LEVELS[key].title.en}` });
    }
    const eyes = Object.keys(loadGuesses()).filter((k) => k in STICKERS).length;
    setText(found, { vi: `Sticker: ${got} / ${cells.length}. Mắt Tinh: đoán trúng ${eyes} màn`, en: `Stickers: ${got} / ${cells.length}. Sharp Eye: ${eyes} right guesses` });
  }

  const hide = () => { root.classList.remove("show"); then = null; };
  close.addEventListener("click", () => { sfx("page"); hide(); });
  back.addEventListener("click", () => { sfx("page"); turn(at - 1, -1); });
  next.addEventListener("click", (e) => {
    sfx("page");
    if (at < open - 1) return turn(at + 1, 1);
    const go = then;
    hide();
    if (go) leave(go, e.clientX, e.clientY);
  });

  return {
    root, hide,
    open(tab, href) {
      open = pagesOpen(loadStars());
      then = href ?? null;
      fit();
      turn(Math.min(readCount(), open - 1), 0); // trang mới đầu tiên, hoặc trang cuối đã đọc
      show(tab);
      root.classList.add("show");
      sfx("page");
    },
  };
}

// then: đọc xong thì đi tới đường dẫn này.
export function openBook(tab = "story", then) { (book ??= build()).open(tab, then); }
export const closeBook = () => { const was = !!book?.root.classList.contains("show"); if (was) book.hide(); return was; };
export const bookTitle = () => t(BOOK_TITLE);
