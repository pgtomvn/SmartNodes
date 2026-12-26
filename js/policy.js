// js/policy.js
// Chính sách riêng tư. Lần đầu vào trò chơi thì hiện lên, tick đồng ý rồi camera mới được bật và bộ nhận tay mới được tải.
// Ba thẻ: cho bé, cho ba mẹ và thầy cô, chơi an toàn. Đọc lại trong Cài đặt, hoặc ở policy.html. Chữ nằm trong js/policyText.js.
import { icon, setLabel } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { HandCursor } from "./handCursor.js";
import { arrive, leave } from "./iris.js";
import { sfx } from "./sfx.js";
import { ADULTS, CONTACT, GOOGLE_NOTE, INTRO, PROMISES, SAFETY, UPDATED, VERSION } from "./policyText.js";

const KEY = "smartnodes_consent", TABS = ["kids", "adults", "safety"];
const say = (vi, en) => ({ vi, en });

let agreedNow = false; // trình duyệt không cho lưu thì chỉ nhớ được trong trang này
export const hasConsent = () => { try { return agreedNow || localStorage.getItem(KEY) === VERSION; } catch { return agreedNow; } };
function setConsent(on) {
  agreedNow = on;
  try { if (on) localStorage.setItem(KEY, VERSION); else localStorage.removeItem(KEY); } catch { /* lần sau hỏi lại */ }
}

const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
const words = (tag, text, props) => { const el = make(tag, props); setText(el, text); return el; };
const button = (className, art, label) => { const b = make("button", { type: "button", className }); setLabel(b, icon(art), label); return b; };

const cards = (className, list) => make("ul", { className: `promises ${className}` }, ...list.map(([art, head, text]) => make("li", {}, icon(art), words("b", head), words("span", text))));
const block = (b) => b.list ? make("ul", {}, ...b.list.map((text) => words("li", text)))
  : b.table ? make("table", {}, make("tbody", {}, ...b.table.map((row, i) => make("tr", {}, ...row.map((text) => words(i ? "td" : "th", text))))))
  : b.links ? make("p", { className: "links" }, ...b.links.map(([text, href]) => words("a", text, { href, target: "_blank", rel: "noopener noreferrer" })))
  : words("p", b);

let card = null;
function build() {
  const title = make("h2");
  const kids = make("div", { className: "part kids" }, cards("", PROMISES), words("p", GOOGLE_NOTE, { className: "note" }));
  const sections = ADULTS.map(([head, ...blocks], i) => { const h = words("h3", head); h.dataset.n = i + 1; return make("section", {}, h, ...blocks.map(block)); });
  const full = make("div", { className: "terms", tabIndex: 0 }, words("p", INTRO, { className: "intro" }), ...sections, make("p", { className: "dated" }, words("span", UPDATED), ...(CONTACT ? [` · ${CONTACT}`] : [])));
  // Mục lục bên trái: bấm hoặc chụm vào mục nào thì tới mục đó.
  const contents = make("nav", { className: "contents" }, ...ADULTS.map(([head], i) => { const b = words("button", head, { type: "button" }); b.dataset.n = i + 1; b.addEventListener("click", () => { sfx("tick"); full.scrollTo({ top: sections[i].offsetTop - 4, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }); return b; }));
  const adults = make("div", { className: "part adults" }, contents, full), safety = make("div", { className: "part safety" }, cards("six", SAFETY));
  const tabs = [say("Cho bé", "For kids"), say("Cho ba mẹ, thầy cô", "For grown-ups"), say("Chơi an toàn", "Play safely")].map((name, i) => { const b = words("button", name, { type: "button", className: "tab" }); b.addEventListener("click", () => { sfx("page"); turn(TABS[i]); }); return b; });
  const box = make("input", { type: "checkbox", id: "policy-tick" }), tick = make("label", { className: "tick", htmlFor: "policy-tick" }, box, make("i"), words("span", say("Ba mẹ hoặc thầy cô đã đọc cùng mình và đồng ý", "My parent or teacher read this with me and agrees")));
  const yes = button("cta", "play", say("Đồng ý và bật camera", "Agree and turn on camera"));
  const stopIt = make("button", { type: "button", className: "link stop-it" }), close = button("tool close", "close"), lang = button("tool lang-switch", "globe", say("English", "Tiếng Việt"));
  const foot = make("div", { className: "policy-foot" }, lang, tick, yes), paper = make("div", { className: "paper" }, title, kids, adults, safety, stopIt);
  setText(stopIt, say("Ngừng đồng ý và tắt camera", "Stop agreeing and turn off the camera"));
  setAria(close, "book.close");
  const root = make("div", { id: "policy" }, close, make("div", { className: "tabs" }, ...tabs), paper, foot);
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  setAria(root, say("Chính sách riêng tư", "Privacy policy"));
  document.body.append(root);

  let agree = null;
  const HEADS = { kids: say("Trước khi cất cánh", "Before we take off"), adults: say("Chính sách riêng tư", "Privacy policy"), safety: say("Chơi vui, chơi an toàn", "Play safe, have fun") };
  function turn(tab) {
    root.dataset.tab = tab;
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(TABS[i] === tab)));
    setText(title, HEADS[tab]);
    full.scrollTop = 0;
  }
  box.addEventListener("change", () => { sfx(box.checked ? "gem" : "tick"); yes.disabled = !box.checked; });
  yes.addEventListener("click", () => { if (!box.checked) return; setConsent(true); sfx("gem"); root.classList.remove("show"); agree?.(); });
  const hide = () => { root.classList.remove("show"); };
  close.addEventListener("click", () => { sfx("page"); hide(); });
  stopIt.addEventListener("click", () => { setConsent(false); leave("index.html"); });

  // Giữ chụm rồi kéo lên xuống để đọc tiếp, khi màn hình thấp không hiện hết chữ.
  let last = null;
  const drag = () => {
    if (!root.classList.contains("show")) return;
    requestAnimationFrame(drag);
    const { isPinching, cursorX, cursorY } = HandCursor.state;
    if (isPinching && last !== null && full.contains(document.elementFromPoint(cursorX, cursorY))) full.scrollTop += last - cursorY;
    last = isPinching ? cursorY : null;
  };
  const show = (mode, tab) => { root.className = `show ${mode}`; box.checked = false; yes.disabled = true; turn(tab); drag(); };
  return { root, hide, ask: () => new Promise((ok) => { agree = ok; show("ask", "kids"); arrive(); }), read: (mode) => show(mode, mode === "alone" ? "adults" : "kids") };
}

// Hiện lần đầu. Hoàn tất khi đã tick và bấm đồng ý.
export const askConsent = () => (card ??= build()).ask();
// Đọc lại. mode: "read" mở từ Cài đặt, "alone" là trang policy.html.
export const openPolicy = (mode = "read") => { sfx("page"); (card ??= build()).read(mode); };
export const closePolicy = () => { const was = !!card?.root.classList.contains("show") && card.root.classList.contains("read"); if (was) card.hide(); return was; };
