// js/i18n.js - tiếng Việt và tiếng Anh. Mỗi dòng: khoá: [vi, en].
const TEXT = {
  "app.title": ["SmartNodes", "SmartNodes"],
  "code.title": ["SmartNodes - Khối lệnh", "SmartNodes - Code Blocks"],
  "home.tagline": ["Lập trình cho rồng con bằng chính đôi tay của bạn", "Code a baby dragon with your own two hands"],
  "home.step1": ["Giơ tay", "Raise a hand"], "home.step1.help": ["Chỉ ngón trỏ để di chuyển", "Point your finger to move"],
  "home.step2": ["Chụm ngón", "Pinch"], "home.step2.help": ["Chụm nhanh để bấm hoặc thêm khối", "A quick pinch presses or adds a block"],
  "home.step3": ["Kéo đi", "Drag"], "home.step3.help": ["Giữ chụm để kéo, mở tay để thả", "Keep pinching to drag, open to let go"],
  "home.play": ["Bắt đầu chơi", "Start playing"],

  "nav.home": ["Về nhà", "Home"], "nav.map": ["Bản đồ", "Map"],
  "map.title": ["Chọn một hòn đảo", "Pick an island"], "map.page": ["SmartNodes - Bản đồ", "SmartNodes - Map"],
  "map.locked": ["Nụ hoa này chưa nở. Chơi xong màn trước đã nhé!", "This bud is still closed. Finish the level before it first!"],
  "map.mystery": ["Đảo bí ẩn", "Mystery Island"], "map.mystery.help": ["Mỗi lần một khác", "New every time"],
  "palette": ["Khối lệnh", "Blocks"], "program": ["Chương trình", "Program"], "magicbook": ["Sách phép", "Spell book"], "bin": ["Thả vào đây để bỏ", "Drop here to remove"],
  "run": ["Chạy", "Run"], "stop": ["Dừng", "Stop"], "clear": ["Làm lại", "Start over"], "step": ["Bước", "Step"], "hint": ["Gợi ý", "Hint"],
  "speed.slow": ["Chậm", "Slow"], "speed.normal": ["Vừa", "Medium"], "speed.fast": ["Nhanh", "Fast"],
  "sound.on": ["Bật âm thanh", "Turn sound on"], "sound.off": ["Tắt âm thanh", "Turn sound off"],
  "arenas": ["Các con đường của màn này", "The paths in this level"],

  "say.empty": ["Mình chưa có lệnh nào. Chụm vào một khối trên dây leo nhé!", "I have no commands yet. Pinch a block on the vine!"],
  "say.hollow": ["Bên trong còn trống. Cho mình một lệnh vào đó nhé!", "It's empty inside. Put a command in there!"],
  "say.full": ["Hết chỗ rồi! Thử tìm cách dùng ít khối hơn xem.", "No room left! Can you do it with fewer blocks?"],
  "say.selfbook": ["Sách không thể tự gọi chính nó đâu!", "The book can't call itself!"],
  "say.short": ["Hết lệnh rồi mà mình chưa tới ngôi sao.", "I ran out of commands before the star."],
  "say.bumped": ["Ui da! Mình đụng phải thứ gì đó. Xem khối đang lắc nhé.", "Ouch! I bumped into something. Look at the wobbling block."],
  "say.gems": ["Tới sao rồi, nhưng còn tinh thể chưa nhặt!", "I'm at the star, but some crystals are still out there!"],
  "say.tired": ["Mình cứ đi lòng vòng mãi, chóng mặt quá!", "I keep going round and round. I'm dizzy!"],
  "say.second": ["Được rồi! Giờ thử con đường kia, vẫn chương trình này nhé.", "That works! Now the other path, with the same program."],
  "say.trail": ["Đi theo những đốm sáng này nhé.", "Follow these little lights."],
  "say.blocks": ["Bạn sẽ cần những khối đang sáng.", "You will need the glowing blocks."],

  "win.title": ["Giỏi quá!", "Great job!"], "win.best": ["Gọn gàng tuyệt vời! Không thừa một khối nào.", "Beautifully neat! Not one block wasted."],
  "win.all": ["Bạn đã vượt qua tất cả các màn!", "You finished every level!"], "win.retry": ["Chơi lại", "Play again"], "win.next": ["Màn tiếp theo", "Next level"], "win.another": ["Đảo khác", "Another island"],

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

const boundAria = new WeakMap(), bound = new WeakMap(); // phần tử -> nội dung gốc, để dịch lại khi đổi ngôn ngữ

export function setText(el, text) {
  if (bound.get(el) !== text) {
    bound.set(el, text);
    el.dataset.i18n = typeof text === "string" ? text : "";
  }
  const value = text ? t(text) : "";
  if (el.textContent !== value) el.textContent = value;
}

export function setAria(el, text) {
  boundAria.set(el, text);
  el.dataset.i18nAria = typeof text === "string" ? text : "";
  el.setAttribute("aria-label", t(text));
}

export function translatePage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) setText(el, bound.get(el) ?? el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) setAria(el, boundAria.get(el) ?? el.dataset.i18nAria);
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
