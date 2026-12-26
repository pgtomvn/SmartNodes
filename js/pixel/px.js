// js/pixel/px.js
// Bảng vẽ pixel: mỗi ô một màu, khối tròn tự chia ba nấc sáng, viền mực vẽ sau cùng.
export const INK = "#3a2414";
export const C = { // [sáng, chính, tối]
  coral: ["#ff9a6e", "#ec5a34", "#b93a20"], cream: ["#fff8e2", "#fbe7b8", "#dcb981"], teal: ["#8ff0dc", "#38c4ae", "#1f8f86"], white: ["#ffffff", "#f4f1ea", "#c9c5d6"],
  yellow: ["#fff0a0", "#f8c93c", "#d9922a"], blue: ["#8fc0ff", "#3f7ee0", "#2a55ab"], green: ["#a5e67a", "#4fb34a", "#2c7f3f"], pink: ["#ffc6da", "#f583ab", "#c4527f"],
  violet: ["#c9b2ff", "#8f6fe0", "#6246ad"], red: ["#ff8d80", "#e0403c", "#a3262e"], wood: ["#d9a066", "#b3763f", "#7d4a2a"], stone: ["#c6cdf2", "#959fdb", "#6670b3"], ink: ["#6b4a30", INK, INK],
};

export class Px {
  constructor(w, h) { this.w = Math.ceil(w); this.h = Math.ceil(h); this.a = new Array(this.w * this.h).fill(null); }

  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.a[y * this.w + x]; }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; return this; }

  // color(u, v, x, y): u, v chạy từ -1 tới 1 trong khung bao của hình.
  _paint(x0, y0, x1, y1, inside, color) {
    const shade = Array.isArray(color) ? (u, v) => { const t = u * 0.55 + v * 0.85; return color[t < -0.52 ? 0 : t > 0.46 ? 2 : 1]; } : typeof color === "function" ? color : () => color;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.w, x1); x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      const c = shade((2 * (x + 0.5 - x0)) / (x1 - x0) - 1, (2 * (y + 0.5 - y0)) / (y1 - y0) - 1, x, y);
      if (c) this.a[y * this.w + x] = c;
    }
    return this;
  }

  ell(cx, cy, rx, ry, color) { return this._paint(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, color); }
  rect(x, y, w, h, color) { return this._paint(x, y, x + w, y + h, (px, py) => px >= x && py >= y && px <= x + w && py <= y + h, color); }
  poly(points, color) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    return this._paint(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let odd = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) { const [xi, yi] = points[i], [xj, yj] = points[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd; }
      return odd;
    }, color);
  }
  line(points, w, color) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2) + 1;
      for (let k = 0; k <= n; k++) this.rect(ax + ((bx - ax) * k) / n - w / 2, ay + ((by - ay) * k) / n - w / 2, w, w, color);
    }
    return this;
  }
  // Mỗi ký tự một pixel, '.' là trong suốt.
  put(rows, x, y, colors, k = 1) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== "." && colors[ch]) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) this.set(x + i * k + a, y + j * k + b, colors[ch]); }));
    return this;
  }
  draw(o, x = 0, y = 0) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.a[j * o.w + i]; if (c) this.set(x + i, y + j, c); } return this; }
  outline(color = INK) {
    const edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push(y * this.w + x);
    for (const i of edge) this.a[i] = color;
    return this;
  }
  // Vẽ một bộ phận có viền riêng, đè lên những gì đã có.
  part(fn, ink = INK) { const q = new Px(this.w, this.h); fn(q); return this.draw(q.outline(ink)); }

  // options: { willReadFrequently: true } khi còn đọc lại điểm ảnh, ví dụ để lấy toDataURL.
  canvas(options) {
    const el = Object.assign(document.createElement("canvas"), { width: this.w, height: this.h }), g = el.getContext("2d", options), img = g.createImageData(this.w, this.h), out = new Uint32Array(img.data.buffer);
    this.a.forEach((c, i) => { if (c) out[i] = rgba(c); });
    g.putImageData(img, 0, 0);
    return el;
  }
}

const packed = new Map(); // "#rrggbb" -> số 32 bit theo thứ tự của ImageData
const rgba = (c) => { let v = packed.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); packed.set(c, (v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0)); } return v; };

export const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
// Số ngẫu nhiên cố định theo toạ độ, để cảnh lần nào cũng giống nhau.
export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const cached = (fn) => { const made = new Map(); return (...args) => { const key = JSON.stringify(args); if (!made.has(key)) made.set(key, fn(...args).canvas()); return made.get(key); }; };
