// js/pixel/sky.js
// Trời gradient vẽ kiểu pixel: ít nấc màu, chỗ giáp nhau pha chấm 4x4. Không cần trình duyệt, nên script vẽ tranh cũng dùng được.
import { mix } from "./px.js";

export const SHADES = 26;
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// stops: màu từ đỉnh trời xuống chân trời.
export const shades = (stops) => Array.from({ length: SHADES + 1 }, (_, i) => {
  const at = (i / SHADES) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(at));
  return mix(stops[k], stops[k + 1], at - k);
});

// Điểm ảnh này thuộc nấc màu nào. Hoạ tiết lặp lại sau mỗi 4 điểm theo chiều ngang.
export function shadeAt(x, y, height) {
  const level = Math.min(1, y / Math.max(1, height - 1)) * SHADES, base = Math.floor(level);
  return Math.min(SHADES, level - base > (DOTS[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? base + 1 : base);
}

export function skyCanvas(width, height, stops) {
  const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const strip = make(4, height), s = strip.getContext("2d"), img = s.createImageData(4, height), colors = shades(stops).map((c) => parseInt(c.slice(1), 16));
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < 4; x++, i += 4) { const c = colors[shadeAt(x, y, height)]; img.data.set([c >> 16, (c >> 8) & 255, c & 255, 255], i); }
  s.putImageData(img, 0, 0);
  const el = make(width, height), g = el.getContext("2d");
  g.fillStyle = g.createPattern(strip, "repeat-x");
  g.fillRect(0, 0, width, height);
  return el;
}
