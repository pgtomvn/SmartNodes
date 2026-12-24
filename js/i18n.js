// js/i18n.js - tiếng Việt và tiếng Anh. Mỗi dòng: khoá: [vi, en].
const TEXT = {
  "app.title": ["SmartNodes", "SmartNodes"],
  "code.title": ["SmartNodes - Khối lệnh", "SmartNodes - Code Blocks"],
  "home.tagline": ["Lập trình cho rồng con bằng chính đôi tay của bạn", "Code a baby dragon with your own two hands"],
  "home.step1": ["Giơ tay", "Raise a hand"], "home.step1.help": ["Chỉ ngón trỏ để di chuyển", "Point your finger to move"],
  "home.step2": ["Chụm ngón", "Pinch"], "home.step2.help": ["Chụm để bấm hoặc nhặt khối", "Pinch to press or pick up"],
  "home.step3": ["Thả vào ô", "Drop it"], "home.step3.help": ["Mở tay ra để thả khối", "Open your hand to let go"],
  "home.play": ["Bắt đầu chơi", "Start playing"],

  "nav.home": ["Về nhà", "Home"], "nav.levels": ["Chọn màn", "Choose a level"],
  "palette": ["Khối lệnh", "Blocks"], "program": ["Chương trình", "Program"],
  "run": ["Chạy", "Run"], "stop": ["Dừng", "Stop"], "clear": ["Xoá hết", "Clear all"], "trash": ["Bỏ khối", "Remove"],
  "speed.slow": ["Tốc độ: Chậm", "Speed: Slow"], "speed.normal": ["Tốc độ: Vừa", "Speed: Medium"], "speed.fast": ["Tốc độ: Nhanh", "Speed: Fast"],
  "loop.on": ["Lặp: Bật", "Loop: On"], "loop.off": ["Lặp: Tắt", "Loop: Off"],
  "sound.on": ["Bật nhạc", "Turn music on"], "sound.off": ["Tắt nhạc", "Turn music off"],
  "say.empty": ["Hãy kéo khối lệnh vào các ô trước nhé!", "Drag some blocks into the slots first!"],
  "say.miss": ["Chưa tới ngôi sao. Sửa lại chương trình rồi thử tiếp nhé!", "Not at the star yet. Change your program and try again!"],
  "win.title": ["Giỏi quá!", "Great job!"], "win.level": ["Bạn đã đưa rồng con tới ngôi sao.", "You guided the baby dragon to the star."],
  "win.all": ["Bạn đã vượt qua tất cả các màn!", "You finished every level!"], "win.retry": ["Chơi lại", "Play again"], "win.next": ["Màn tiếp theo", "Next level"],

  "hand.off": ["Camera đang tắt", "Camera is off"], "hand.none": ["Đưa tay phải lên trước camera", "Hold your right hand up to the camera"],
  "hand.holding": ["Đang giữ", "Holding"], "hand.seen": ["Đã thấy tay. Chụm ngón cái và ngón trỏ để bấm", "I see your hand. Pinch thumb and finger to press"],

  "gate.title": ["Chơi bằng đôi tay của bạn", "Play with your own hands"],
  "gate.help": ["SmartNodes cần camera để nhìn thấy tay bạn. Hình ảnh chỉ được xử lý trên máy này.", "SmartNodes needs the camera to see your hand. The video is processed only on this computer."],
  "gate.start": ["Bật camera", "Turn on camera"], "gate.retry": ["Thử lại", "Try again"],
  "gate.busy": ["Đang bật camera…", "Turning on the camera…"],
  "gate.busy.help": ["Nếu trình duyệt hỏi, hãy chọn Cho phép. Lần đầu có thể mất vài giây.", "If the browser asks, choose Allow. The first time can take a few seconds."],
};

const KEY = "smartnodes_lang", NAMES = { vi: "Tiếng Việt", en: "English" };
const stored = () => { try { return globalThis.localStorage?.getItem(KEY); } catch { return null; } };
let lang = stored() === "en" ? "en" : "vi";

// text: một khoá trong bảng trên, hoặc { vi, en }.
export const t = (text) => (typeof text === "object" ? text[lang] : TEXT[text]?.[lang === "en" ? 1 : 0] ?? text);

const bound = new WeakMap(); // phần tử -> nội dung gốc, để dịch lại khi đổi ngôn ngữ

export function setText(el, text) {
  if (bound.get(el) !== text) {
    bound.set(el, text);
    el.dataset.i18n = typeof text === "string" ? text : "";
  }
  const value = text ? t(text) : "";
  if (el.textContent !== value) el.textContent = value;
}

export function setAria(el, text) {
  el.dataset.i18nAria = text;
  el.setAttribute("aria-label", t(text));
}

export function translatePage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) setText(el, bound.get(el) ?? el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) setAria(el, el.dataset.i18nAria);
  for (const el of document.querySelectorAll("[data-lang-name]")) {
    el.textContent = el.dataset.langName === "short" ? lang.toUpperCase() : NAMES[lang];
    el.closest("button").setAttribute("aria-label", lang === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt");
  }
}

// Mọi nút .lang-switch trên trang đều đổi ngôn ngữ, kể cả nút được thêm sau.
if (globalThis.document) {
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".lang-switch")) return;
    lang = lang === "vi" ? "en" : "vi";
    try { localStorage.setItem(KEY, lang); } catch { /* vẫn đổi cho lần mở này */ }
    translatePage();
  });
  translatePage();
}
