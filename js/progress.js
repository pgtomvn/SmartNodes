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

// Chỉ ghi khi tốt hơn lần trước. Trả về số sao tốt nhất.
export function saveStars(key, stars, storage = local()) {
  const all = loadStars(storage), best = Math.max(all[key] ?? 0, stars);
  try { storage?.setItem(KEY, JSON.stringify({ ...all, [key]: best })); } catch { /* bộ nhớ bị chặn: vẫn chơi được, chỉ không nhớ */ }
  return best;
}

// 3 sao khi dùng không nhiều khối hơn lời giải mẫu.
export const starsFor = (used, par) => (used <= par ? 3 : used <= par + 2 ? 2 : 1);

// Màn đầu mỗi chương luôn mở, các màn sau mở khi xong màn trước.
export function isOpen(key, stars) {
  if (key === "random") return true;
  const [chapter, level] = key.split("-").map(Number);
  return level === 1 || !!stars[`${chapter}-${level - 1}`];
}

// Màn nên chơi tiếp: màn mở đầu tiên chưa có sao.
export function currentLevel(stars) {
  const keys = CHAPTERS.flatMap((c, i) => c.levels.map((_, j) => `${i + 1}-${j + 1}`));
  return keys.find((k) => !stars[k] && isOpen(k, stars)) ?? keys.at(-1);
}
