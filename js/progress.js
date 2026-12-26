// js/progress.js - sao đã đạt ở từng màn, lưu trên máy này
import { CHAPTERS } from "./missions.js";

const KEY = "smartnodes_progress";
const local = () => { try { return globalThis.localStorage; } catch { return null; } };

export function loadStars(storage = local()) {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

// Trước đây Hành tinh Pha Lê đứng thứ tư, nay đứng thứ bảy. Dời sao và lần đoán trúng của nó sang số mới, đúng một lần.
const MOVED = "smartnodes_planets";
export function moveOldStars(storage = local()) {
  try {
    if (!storage || storage.getItem(MOVED)) return;
    const move = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k.replace(/^4-/, "7-"), v])), stars = loadStars(storage);
    if (Object.keys(stars).some((k) => k[0] === "4") && !Object.keys(stars).some((k) => /^[5-8]-/.test(k))) {
      storage.setItem(KEY, JSON.stringify(move(stars)));
      storage.setItem(GUESSES, JSON.stringify(move(loadGuesses(storage))));
      if (Number(storage.getItem("smartnodes_story")) > 13) storage.setItem("smartnodes_story", 13); // truyện có thêm trang ở giữa
    }
    storage.setItem(MOVED, 8);
  } catch { /* bộ nhớ bị chặn: không có gì để dời */ }
}

// Chỉ ghi khi tốt hơn lần trước. Trả về số sao tốt nhất.
export function saveStars(key, stars, storage = local()) {
  const all = loadStars(storage), best = Math.max(all[key] ?? 0, stars);
  try { storage?.setItem(KEY, JSON.stringify({ ...all, [key]: best })); } catch { /* bộ nhớ bị chặn: vẫn chơi được, chỉ không nhớ */ }
  return best;
}

// Các màn đã đoán trúng chỗ rồng dừng.
const GUESSES = "smartnodes_guesses";
export function loadGuesses(storage = local()) {
  try { const saved = JSON.parse(storage?.getItem(GUESSES) ?? "{}"); return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}; } catch { return {}; }
}
export function saveGuess(key, storage = local()) {
  try { storage?.setItem(GUESSES, JSON.stringify({ ...loadGuesses(storage), [key]: true })); } catch { /* như trên */ }
}

moveOldStars();

// 3 sao khi dùng không nhiều khối hơn lời giải mẫu.
export const starsFor = (used, par) => (used <= par ? 3 : used <= par + 2 ? 2 : 1);

const KEYS = CHAPTERS.flatMap((c, i) => c.levels.map((_, j) => `${i + 1}-${j + 1}`));

// Đi theo thứ tự: xong màn trước mới mở màn sau, xong cả hành tinh mới tới hành tinh kế. Hành tinh Bí Ẩn mở sau cùng.
export function isOpen(key, stars) {
  const i = key === "random" ? KEYS.length : KEYS.indexOf(key);
  return i === 0 || !!stars[key] || !!stars[KEYS[i - 1]];
}

// Màn nên chơi tiếp: màn mở đầu tiên chưa có sao.
export function currentLevel(stars) {
  return KEYS.find((k) => !stars[k] && isOpen(k, stars)) ?? KEYS.at(-1);
}
