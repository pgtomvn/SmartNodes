// js/pixel/dragonSheet.js
// Rồng con: mẫu 3D assets/models/dragon.glb chụp sẵn thành khung hình pixel (tools/art/pixel/dragon-bake.mjs).
// Mỗi cỡ một tấm assets/pixel/dragon/<cỡ x 100>.png, mỗi hàng là một động tác nhìn từ một hướng.

// seconds: một lượt. loop: động tác lặp mãi.
export const ACTS = {
  idle: { frames: 12, seconds: 2, loop: true }, hop: { frames: 10, seconds: 0.42 }, bump: { frames: 8, seconds: 0.42 }, cast: { frames: 8, seconds: 0.5 },
  cheer: { frames: 12, seconds: 0.8, loop: true }, wave: { frames: 12, seconds: 1, loop: true }, think: { frames: 12, seconds: 2.4, loop: true }, sleep: { frames: 12, seconds: 3, loop: true },
};
export const SIZES = [0.7, 0.88, 1.02, 1.16, 1.3, 1.45, 1.6, 1.8, 2.1, 2.6], COLS = 12;
// Hướng nhìn: 0 sau lưng, 1 quay trái, 2 chính diện, 3 quay phải. "blink" là lúc đứng mà nhắm mắt.
export const ROWS = [...["idle", "blink", "hop", "bump", "cast", "cheer"].flatMap((act) => [0, 1, 2, 3].map((view) => [act, view])), ["wave", 2], ["think", 2], ["sleep", 2], ["wave", 3], ["think", 3], ["think", 1]];
export const cell = (s) => ({ w: 2 * Math.ceil(27 * s), h: Math.ceil(50 * s) }); // chân chạm hàng cuối, giữa bề ngang
export const nearest = (s) => SIZES.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a));
export const sheetName = (size) => `${Math.round(size * 100)}.png`;

// Ô của một khung hình trong tấm. Động tác chỉ có chính diện mà hỏi hướng khác thì trả về dáng đứng.
export function place(size, view, act, i, blink) {
  let row = ROWS.findIndex(([a, v]) => a === (act === "idle" && blink ? "blink" : act) && v === view);
  if (row < 0) { row = ROWS.findIndex(([a, v]) => a === "idle" && v === view); i = Math.floor((i / (ACTS[act]?.frames ?? COLS)) * ACTS.idle.frames); }
  const { w, h } = cell(size), n = ACTS[ROWS[row][0]]?.frames ?? ACTS.idle.frames;
  return { x: (((i % n) + n) % n) * w, y: row * h, w, h };
}

const sheets = new Map(), cut = new Map(); // cỡ -> { img, ready }; khung hình đã cắt
export function loadDragon(s) {
  const size = nearest(s);
  if (!sheets.has(size)) {
    const img = new Image(), sheet = { img, done: false };
    img.src = new URL(`../../assets/pixel/dragon/${sheetName(size)}`, import.meta.url);
    // Giữ bản đã giải nén, để lần vẽ đầu tiên không làm khựng cảnh.
    sheet.ready = img.decode().then(() => createImageBitmap(img)).then((bitmap) => { sheet.img = bitmap; sheet.done = true; }, (e) => console.warn("Không tải được hình rồng:", e));
    sheets.set(size, sheet);
  }
  return sheets.get(size);
}

// Khung hình dạng canvas. Tấm hình chưa tải xong thì tạm là ô trống, tải xong sẽ tự hiện.
export function dragon(view, s, act = "idle", i = 0, blink = false) {
  const size = nearest(s), sheet = loadDragon(s), { x, y, w, h } = place(size, view, act, i, blink), key = `${size} ${x} ${y}`;
  if (cut.has(key)) return cut.get(key);
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const fill = () => sheet.done && el.getContext("2d").drawImage(sheet.img, -x, -y);
  if (sheet.done) fill(); else sheet.ready.then(fill);
  cut.set(key, el);
  return el;
}
