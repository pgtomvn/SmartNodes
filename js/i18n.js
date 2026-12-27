// js/i18n.js - tiếng Việt và tiếng Anh. Mỗi dòng: khoá: [vi, en].
const TEXT = {
  "app.title": ["SmartNodes", "SmartNodes"],
  "code.title": ["SmartNodes - Khối lệnh", "SmartNodes - Code Blocks"],
  "home.tagline": ["Cùng đồng hành với chú khủng long nhỏ trong chuyến phiêu lưu đa vũ trụ", "Join a little dinosaur on an adventure across the multiverse"],
  "home.step1": ["Giơ tay", "Raise a hand"], "home.step1.help": ["Chỉ ngón trỏ để di chuyển", "Point your finger to move"],
  "home.step2": ["Chụm ngón", "Pinch"], "home.step2.help": ["Chụm nhanh để bấm hoặc thêm khối", "A quick pinch presses or adds a block"],
  "home.step3": ["Kéo đi", "Drag"], "home.step3.help": ["Giữ chụm để kéo, mở tay để thả", "Keep pinching to drag, open to let go"],
  "home.play": ["Bắt đầu chơi", "Start playing"],

  "nav.home": ["Về nhà", "Home"], "nav.map": ["Bản đồ", "Map"], "nav.space": ["Các hành tinh", "All planets"],
  "settings": ["Cài đặt", "Settings"], "set.music": ["Nhạc nền", "Music"], "set.sfx": ["Tiếng động", "Sounds"], "set.language": ["Ngôn ngữ", "Language"], "set.full": ["Toàn màn hình", "Full screen"], "set.on": ["Bật", "On"], "set.off": ["Tắt", "Off"], "set.full.tap": ["Bấm chuột, hoặc phím F", "Click, or press F"],
  "map.next": ["Bay tiếp", "Fly on"], "map.prev": ["Quay lại", "Go back"], "keys.pages": ["Xem các hành tinh khác", "See the other planets"],
  "map.skip": ["Chụm tay để tới luôn", "Pinch to skip ahead"],
  "map.title": ["Chọn một hành tinh", "Pick a planet"], "map.page": ["SmartNodes - Bản đồ", "SmartNodes - Map"],
  "map.locked": ["Màn này còn khoá. Chơi xong màn trước đã nhé!", "Still locked. Finish the level before it first!"],
  "step.done": ["Tuyệt! Mình sang bước tiếp theo nhé!", "Great! On to the next step!"], "win.learn": ["Ghi nhớ", "Remember"], "book.notes": ["Ghi nhớ", "Notes"],
  "map.mystery": ["Hành tinh Bí Ẩn", "Mystery Planet"], "map.mystery.help": ["Mỗi lần một khác", "New every time"], "map.mystery.about": ["Ba mức dễ, vừa, khó. Lần nào vào cũng gặp màn mới", "Easy, medium or hard. A new puzzle every time"],
  "coach.skip": ["Bỏ qua hướng dẫn", "Skip the guide"], "coach.again": ["Chỉ mình cách làm", "Show me how"], "coach.next": ["Tiếp", "Next"], "coach": ["Tay ảo hướng dẫn", "Guiding hand"],
  "palette": ["Khối lệnh", "Blocks"], "program": ["Chương trình", "Program"], "magicbook": ["Sách phép", "Spell book"], "bellrail": ["Khi chuông reo", "When the bell rings"], "palrail": ["Khi Bíp nhận tin", "When Beep gets the message"], "bin": ["Thả vào đây để bỏ", "Drop here to remove"],
  "run": ["Chạy", "Run"], "stop": ["Dừng", "Stop"], "clear": ["Làm lại", "Start over"], "step": ["Bước", "Step"], "hint": ["Gợi ý", "Hint"],
  "speed.slow": ["Chậm", "Slow"], "speed.normal": ["Vừa", "Medium"], "speed.fast": ["Nhanh", "Fast"],
  "undo": ["Hoàn tác", "Undo"], "redo": ["Làm lại bước vừa bỏ", "Redo"], "skip": ["Bỏ qua", "Skip"], "book": ["Truyện", "Story"], "speed": ["Đổi tốc độ", "Change speed"], "sound": ["Bật hoặc tắt âm thanh", "Sound on or off"],
  "language": ["Đổi ngôn ngữ", "Switch language"], "keys.title": ["Phím tắt", "Keyboard shortcuts"], "keys.run": ["Chạy hoặc dừng", "Run or stop"], "keys.step": ["Chạy một bước", "Run one step"], "keys.close": ["Đóng, hoặc về bản đồ", "Close, or back to the map"], "keys.home": ["Đóng, hoặc về nhà", "Close, or go home"], "keys.play": ["Chơi màn tiếp theo", "Play the next level"],
  "book.story": ["Truyện", "Story"], "book.stickers": ["Sticker", "Stickers"], "book.close": ["Đóng", "Close"], "book.back": ["Trang trước", "Previous page"], "book.next": ["Trang sau", "Next page"], "book.go": ["Đi tiếp thôi!", "Let's go on!"], "book.done": ["Chơi tiếp thôi!", "Let's play!"], "book.end": ["Hết truyện rồi", "The end"],
  "guide": ["Giải thích các khối", "What the blocks do"], "guide.new": ["Khối mới!", "New block!"], "guide.ok": ["Mình hiểu rồi!", "Got it!"], "guide.next": ["Khối tiếp theo", "Next block"],
  "sound.on": ["Bật âm thanh", "Turn sound on"], "sound.off": ["Tắt âm thanh", "Turn sound off"],
  "arenas": ["Các con đường của màn này", "The paths in this level"],

  "say.empty": ["Mình chưa có lệnh nào. Chụm vào một khối bên trái nhé!", "I have no commands yet. Pinch a block on the left!"],
  "say.hollow": ["Bên trong còn trống. Cho mình một lệnh vào đó nhé!", "It's empty inside. Put a command in there!"],
  "say.full": ["Hết chỗ rồi! Thử tìm cách dùng ít khối hơn xem.", "No room left! Can you do it with fewer blocks?"],
  "say.selfbook": ["Sách không thể tự gọi chính nó đâu!", "The book can't call itself!"],
  "say.palcant": ["Việc này chỉ mình làm được thôi, Bíp chịu!", "Only I can do that one. Beep can't!"],
  "say.stuck": ["Mình chờ mãi mà đường vẫn chưa thông. Hay là quên việc gì rồi?", "I've waited and waited, but the way is still blocked. Did we forget something?"],
  "say.palbumped": ["Ối, Bíp đụng phải thứ gì rồi! Xem khối đang lắc trong hàng của bạn ấy nhé.", "Oh no, Beep bumped into something! Look at the wobbling block in Beep's row."],
  "say.short": ["Hết lệnh mất rồi, mà ngôi sao vẫn còn ở đằng kia!", "That was my last command, and the star is still over there!"],
  "say.bumped": ["Ui da! Mình đụng phải thứ gì đó. Xem khối đang lắc nhé.", "Ouch! I bumped into something. Look at the wobbling block."],
  "say.gems": ["Tới sao rồi! Nhưng khoan, mình còn bỏ sót tinh thể kìa.", "I'm at the star! But wait, we left some crystals behind."],
  "say.tired": ["Mình cứ đi lòng vòng mãi, chóng mặt quá!", "I keep going round and round. I'm dizzy!"],
  "say.second": ["Đường này ổn rồi! Giờ mình giữ nguyên chương trình, thử sang đường kia nhé.", "This path works! Let's keep the same program and try the other one."],
  "say.trail": ["Đi theo những đốm sáng này nhé.", "Follow these little lights."],
  "say.blocks": ["Mấy khối đang sáng kia sẽ giúp mình đấy.", "Those glowing blocks are just what I need."],

  "say.stretch": ["Một tay giữ vỏ ốc, tay kia chụm rồi kéo ra xa: ốc lặp nhiều hơn!", "Hold the shell with one hand, pinch and pull away with the other: more repeats!"],
  "say.guess": ["Theo bạn, mình sẽ dừng ở ô nào? Chụm vào ô đó nhé!", "Which tile will I stop on? Pinch that tile!"],
  "say.guess.yes": ["Bạn đoán trúng rồi! Mắt tinh thật!", "You guessed right! What a sharp eye!"],
  "say.guess.no": ["Ơ, mình lại dừng ở chỗ khác. Hai đứa mình xem lại từng lệnh nhé!", "Oh, I ended up somewhere else. Let's look at the commands together!"],

  "win.eye": ["Mắt Tinh: đoán trúng!", "Sharp Eye: good guess!"], "win.sticker": ["Sticker mới!", "New sticker!"],
  "win.title": ["Giỏi quá!", "Great job!"], "win.best": ["Gọn ghê! Mình đi một mạch tới sao, chẳng thừa khối nào.", "So neat! I went straight to the star, and not one block was wasted."],
  "win.all": ["Vậy là mình đi hết cả mười hành tinh rồi! Không có bạn thì mình chẳng làm được đâu.", "We've been to all ten planets! I could never have done it without you."], "win.retry": ["Chơi lại", "Play again"], "win.next": ["Màn tiếp theo", "Next level"], "win.fly": ["Bay sang hành tinh mới", "Fly to a new planet"], "win.another": ["Hành tinh khác", "Another planet"],

  "hand.off": ["Camera đang tắt", "Camera is off"], "hand.none": ["Đưa tay lên trước camera", "Hold a hand up to the camera"], "hand.both": ["Đã thấy cả hai tay", "I see both hands"],
  "hand.holding": ["Đang giữ", "Holding"], "hand.seen": ["Đã thấy tay. Chụm ngón cái và ngón trỏ để bấm", "I see your hand. Pinch thumb and finger to press"],

  "turn.title": ["Xoay ngang màn hình nhé!", "Turn your screen sideways!"], "turn.help": ["Rồi dựng máy lên bàn, để camera nhìn thấy tay bạn.", "Then stand it on the table so the camera can see your hands."],
  "gate.title": ["Chơi bằng đôi tay của bạn", "Play with your own hands"],
  "gate.help": ["SmartNodes cần camera để nhìn thấy tay bạn. Hình ảnh chỉ được xử lý trên máy này.", "SmartNodes needs the camera to see your hand. The video is processed only on this device."],
  "gate.start": ["Bật camera", "Turn on camera"], "gate.retry": ["Thử lại", "Try again"],
  "gate.busy": ["Đang bật camera…", "Turning on the camera…"],
  "gate.busy.help": ["Nếu trình duyệt hỏi, hãy chọn Cho phép. Lần đầu tiên máy cần khoảng 10 đến 20 giây để làm quen với tay bạn, những lần sau nhanh hơn nhiều.", "If the browser asks, choose Allow. The very first time takes about 10 to 20 seconds to get to know your hands. After that it is much faster."],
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
    el.textContent = NAMES[lang];
    el.closest("button").setAttribute("aria-label", lang === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt");
  }
}

export const language = () => lang;
export const otherLanguage = () => setLanguage(lang === "vi" ? "en" : "vi");
export function setLanguage(id) {
  if (lang === id) return;
  lang = id;
  try { localStorage.setItem(KEY, lang); } catch { /* vẫn đổi cho lần mở này */ }
  translatePage();
}

// Mọi nút .lang-switch trên trang đều đổi ngôn ngữ, kể cả nút được thêm sau.
if (globalThis.document) {
  document.addEventListener("click", (e) => {
    if (e.target.closest?.(".lang-switch")) otherLanguage();
  });
  translatePage();
}
