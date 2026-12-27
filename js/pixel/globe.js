// js/pixel/globe.js
// Quả cầu pixel tự quay. Hoạ tiết tính theo điểm trên mặt cầu nên không thấy đường nối; mỗi khung chỉ tra bảng nên rất nhẹ.
import { INK, hash, mix } from "./px.js";

const { PI, sin, cos, abs, asin, atan2, floor, sqrt, hypot, min, max } = Math, DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgba = (c) => { const n = parseInt(c.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const SHADES = [(c) => mix(c, "#ffffff", 0.45), (c) => mix(c, "#ffffff", 0.16), (c) => c, (c) => mix(c, "#2a1a6a", 0.24), (c) => mix(c, "#21145a", 0.46)];

export class Globe {
  // layers: [{ paint(x, y, z) => màu hoặc null, speed }], lớp trên cùng đứng đầu. haze: [màu, mức] cho hành tinh ở xa.
  constructor(r, layers, { tilt = 0, haze = null } = {}) {
    this.r = r;
    this.size = 2 * r + 3;
    this.el = Object.assign(document.createElement("canvas"), { width: this.size, height: this.size });
    this.g = this.el.getContext("2d");
    this.img = this.g.createImageData(this.size, this.size);
    this.out = new Uint32Array(this.img.data.buffer);
    const TW = (this.TW = 4 * r), TH = 2 * r, colors = [null], tone = (c) => (haze ? mix(c, haze[0], haze[1]) : c);
    this.layers = layers.map(({ paint, speed }) => {
      const tex = new Uint8Array(TW * TH);
      for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
        const lat = ((v + 0.5) / TH - 0.5) * PI, lon = (u / TW) * 2 * PI, c = paint(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
        if (c) { let i = colors.indexOf(c); if (i < 0) i = colors.push(c) - 1; tex[v * TW + u] = i; }
      }
      return { tex, speed };
    });
    this.lut = Uint32Array.from(colors.flatMap((c) => SHADES.map((f) => (c ? rgba(tone(f(c))) : 0))));
    // Mỗi điểm trong đĩa tròn: cột và hàng trong hoạ tiết, và nấc sáng. Nắng từ trên bên trái.
    this.at = []; this.u = []; this.v = []; this.lit = [];
    const mid = r + 1, inside = (x, y) => hypot(x - mid, y - mid) <= r - 0.2;
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) {
      const i = y * this.size + x;
      if (!inside(x, y)) { if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) this.out[i] = rgba(tone(INK)); continue; }
      const a = (x - mid) / r, b = (y - mid) / r, z = sqrt(max(0, 1 - a * a - b * b)), p = a * cos(tilt) + b * sin(tilt), q = b * cos(tilt) - a * sin(tilt);
      const light = -0.56 * a - 0.62 * b + 0.55 * z + (DOTS[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.16;
      this.at.push(i);
      this.u.push((floor((atan2(p, z) / (2 * PI)) * TW) + TW) % TW);
      this.v.push(min(TH - 1, floor((asin(max(-1, min(1, q))) / PI + 0.5) * TH)) * TW);
      this.lit.push(light > 0.93 ? 0 : light > 0.62 ? 1 : light > 0.16 ? 2 : light > -0.2 ? 3 : 4);
    }
  }

  // turn: đã quay bao nhiêu vòng.
  draw(turn) {
    const { TW, at, u, v, lit, out, lut, layers } = this, shift = layers.map((l) => ((floor(-turn * l.speed * TW) % TW) + TW) % TW), key = shift.join();
    if (key === this.key) return this.el;
    this.key = key;
    for (let i = 0; i < at.length; i++) for (let l = 0; l < layers.length; l++) {
      const c = layers[l].tex[v[i] + ((u[i] + shift[l]) % TW)];
      if (c) { out[at[i]] = lut[c * 5 + lit[i]]; break; }
    }
    this.g.putImageData(this.img, 0, 0);
    return this.el;
  }
}

/* ---------- hoạ tiết từng hành tinh, theo màu của chương ---------- */
const wave = (x, y, z, f, s) => sin(x * f + s) + sin(y * f * 1.1 + s * 2.3 + 1.5 * sin(z * f * 0.7)) + sin(z * f * 0.9 + s * 1.7 + x * 2);
// Các điểm rải đều trên mặt cầu.
const scatter = (n, seed) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + seed, c = sqrt(1 - y * y); return [c * cos(a), y, c * sin(a), hash(i, seed)]; });
// Điểm gần nhất trong list: [khoảng cách, góc quanh điểm ấy, phần tử].
const near = (list, x, y, z) => { let d = 9, best; for (const p of list) { const e = hypot(p[0] - x, p[1] - y, p[2] - z); if (e < d) { d = e; best = p; } } const h = hypot(best[0], best[2]) || 1, right = (x * best[2] - z * best[0]) / h; return [d, atan2(y - best[1], right), best]; };
const SHELLS = scatter(9, 1.3), CAPS = scatter(13, 0.4), FACETS = scatter(46, 2.2), STARS = scatter(15, 3.1), BELLS = scatter(8, 0.7), COGS = scatter(7, 2), PUFFS = scatter(30, 1.1), PLOTS = scatter(9, 0.9), ISLES = scatter(17, 1.7), FLOATS = scatter(9, 2.6);

export const SURFACES = {
  meadow: [
    { speed: 1.5, paint: (x, y, z) => (wave(x, y * 2.4, z, 3.4, 5) > 1.75 ? "#ffffff" : null) },
    { speed: 1, paint: (x, y, z) => { const n = wave(x, y, z, 2.7, 1) + 0.35 * wave(x, y, z, 7, 4); return Math.abs(y) > 0.93 ? "#ffffff" : n > 1.5 ? "#5aab41" : n > 0.45 ? "#86cf55" : n > 0.28 ? "#f4e2a4" : n > -0.5 ? "#4fb0ea" : "#3f8adf"; } },
  ],
  hill: [{ speed: 1, paint: (x, y, z) => { const [d, a] = near(SHELLS, x, y, z); if (d < 0.5) return d > 0.46 ? "#c05c25" : sin(d * 26 - a) > 0 ? "#ffe08a" : "#f08a35"; return wave(x, y, z, 4, 2) > 0.7 ? "#dc9334" : "#f7bd4d"; } }],
  forest: [{ speed: 1, paint: (x, y, z) => { const [d, a, p] = near(CAPS, x, y, z), R = 0.26 + 0.13 * p[3]; if (d < R) return d > R - 0.045 ? "#a3262e" : d < R * 0.24 || (d > R * 0.5 && d < R * 0.78 && sin(a * 5) > 0.45) ? "#fff8e2" : "#e0403c"; const n = wave(x, y, z, 5, 3); return n > 0.9 ? "#8fe3b0" : n < -0.9 ? "#2fa07c" : "#52bd8a"; } }],
  night: [{ speed: 1, paint: (x, y, z) => { const [d, a, p] = near(FACETS, x, y, z); return p[3] > 0.82 ? (sin(a + 1) > 0 ? "#d8f6ff" : "#7fc4ff") : ["#8f7bdc", "#7d6bd0", "#a492ea", "#6d5cc4"][floor(((a / PI + 1) / 2) * 2.99 + p[3] * 4) % 4]; } }],
  // Mặt phẳng nghiêng chia đôi quả cầu nên quay tới đâu cũng thấy cả hai mùa.
  season: [{ speed: 1, paint: (x, y, z) => {
    const s = 0.8 * x - 0.6 * y + 0.05 * sin(z * 9 + y * 5), [d, , p] = near(PUFFS, x, y, z), r = 0.13 + 0.07 * p[3];
    if (s < -0.035) return d < r ? (y - p[1] < -0.03 ? "#ffffff" : "#5fa3bd") : wave(x, y, z, 4, 1) > 0.9 ? "#b9d8f6" : "#e8f2ff";
    if (s < 0.035) return "#8fc9ef";
    return d < r * 1.15 ? (d < r * 0.45 ? "#ffe6f0" : "#ff9dc0") : wave(x, y, z, 5, 3) > 0.7 ? "#d6f2a0" : "#9bd264";
  } }],
  // Mái ngói đỏ xếp như vảy cá, in hình chuông vàng.
  bell: [{ speed: 1, paint: (x, y, z) => {
    const [d, a] = near(BELLS, x, y, z), u = d * cos(a), v = d * sin(a), w = v < -0.2 ? 0 : v < 0.12 ? 0.09 + 0.13 * sqrt(max(0, 1 - ((v - 0.12) / 0.33) ** 2)) : v < 0.22 ? 0.3 : 0;
    if (abs(u) < w) return u < -w * 0.35 ? "#fff3ae" : v > 0.12 && v < 0.145 ? "#d18a28" : "#fac83f";
    if (hypot(u, v - 0.25) < 0.06) return "#d18a28";
    if (d < 0.43) return d > 0.39 ? "#fff0d6" : "#6c4a9c";
    const row = floor((y + 1) * 9), n = max(6, floor(sqrt(1 - y * y) * 26)), t = (atan2(x, z) / (2 * PI)) * n + (row % 2) / 2, q = (y + 1) * 9 - row;
    return q > 0.62 + 0.38 * cos((t - floor(t) - 0.5) * 5) ? "#ab3338" : row % 5 === 2 ? "#ff9a7a" : "#e2553f";
  } }],
  // Bánh răng đồng tâm: vòng trong vòng.
  ring: [{ speed: 1, paint: (x, y, z) => {
    const [d, a, p] = near(COGS, x, y, z), R = 0.4 + 0.1 * p[3], e = d / (R + 0.035 * (cos(a * 9) > 0 ? 1 : -1));
    if (e < 1) return e > 0.8 ? "#ffd9a8" : e > 0.7 ? "#a85f45" : e > 0.5 ? "#f2ab6c" : e > 0.4 ? "#a85f45" : e > 0.22 ? "#ffd9a8" : "#4fc6d6";
    return sin(y * 17 + 0.8 * sin(atan2(x, z) * 2)) > 0.3 ? "#8d6fd1" : "#6b50ad";
  } }],
  // Những thửa ruộng chạy luống khác chiều nhau, sao vàng mọc thẳng hàng.
  garden: [{ speed: 1, paint: (x, y, z) => {
    const [d, a, p] = near(PLOTS, x, y, z), q = p[3] * 6.28, u = d * cos(a - q), v = d * sin(a - q), g = near(PLOTS.filter((o) => o !== p), x, y, z)[0] - d;
    if (g < 0.07) return "#fff3b8";
    const i = u / 0.29, j = v / 0.29, s = hypot(i - floor(i) - 0.5, j - floor(j) - 0.5), t = atan2(j - floor(j) - 0.5, i - floor(i) - 0.5);
    if (p[3] < 0.62 && s < 0.27 + 0.12 * cos(t * 5)) return s < 0.13 ? "#fff6c0" : "#ffd23f";
    return p[3] < 0.62 ? (abs(j - floor(j) - 0.5) < 0.3 ? "#834d37" : "#a56a48") : wave(x, y, z, 6, 2) > 0.5 ? "#d4ee7a" : "#9ccc48";
  } }],
  // Từng hàng mây bông lưng gợn trên nền trời xanh, hàng này trôi lệch hàng kia.
  cloud: [
    { speed: 1.5, paint: (x, y, z) => { const [d, a, p] = near(FLOATS, x, y, z), u = d * cos(a), v = d * sin(a), w = 0.17 + 0.13 * p[3], t = v / (w * (v < 0 ? 0.8 : 0.42) * (0.8 + 0.3 * abs(cos(u * 13 + p[3] * 6)))), e = hypot(u / w, t); return e > 1 ? null : t > 0.3 ? "#cdbcf2" : e < 0.78 ? "#ffffff" : "#fff0f5"; } },
    { speed: 1, paint: (x, y, z) => {
      const lon = atan2(x, z), q = (y + 1) * 2.9 + 0.16 * sin(lon * 2 + y * 3), row = floor(q), n = [4, 7, 9, 9, 7, 4][row] ?? 4, e = q - row - 0.5 + 0.36 * sqrt(abs(sin(lon * n * 0.5 + row * 1.7))) + 0.08 * sin(lon * 2 + row), [hi, main, lo] = [["#ffffff", "#ffeedd", "#ffcfc6"], ["#fff2f7", "#ffc9de", "#ef9fc6"], ["#ffffff", "#e6d9ff", "#bda6ec"]][(row + 3) % 3];
      return e < 0 ? (e > -0.07 ? "#b9d2ff" : "#7f9df0") : e < 0.13 ? hi : e < 0.44 ? main : lo;
    } },
  ],
  // Biển xanh ngọc gợn sóng, đảo nhỏ phủ rêu viền cát, đảo nào có người thì sáng một ngọn đèn.
  beacon: [{ speed: 1, paint: (x, y, z) => {
    const [d, a, p] = near(ISLES, x, y, z), R = (0.15 + 0.15 * p[3]) * (1 + 0.16 * sin(a * 3 + p[3] * 9) + 0.08 * sin(a * 7)), lit = p[3] > 0.4;
    if (lit && d < 0.055) return "#fffbe0";
    if (lit && d < 0.1) return "#ffc84a";
    if (d < R) return sin(a) * d < -R * 0.3 ? "#b8eda6" : sin(a - 0.6) * d > R * 0.42 ? "#378a78" : "#66c08a";
    if (d < R + 0.045) return "#ffdca8";
    if (d < R + 0.085) return "#c9fbf0";
    return sin(y * 24 + 1.6 * sin(atan2(x, z) * 3 + y * 5)) > 0.82 && wave(x, y, z, 5, 4) > -0.4 ? "#7fdcd8" : wave(x, y, z, 2.6, 6) > 0.5 ? "#2f9fb0" : "#26839f";
  } }],
  mystery: [
    { speed: 1.4, paint: (x, y, z) => { const [d, a] = near(STARS, x, y, z); return d < 0.075 + 0.055 * cos(a * 5) ? "#fff0a0" : null; } },
    { speed: 1, paint: (x, y, z) => ["#f79abf", "#ffc9dd", "#c98be0", "#f79abf", "#e87fb4"][floor((y + 1) * 3.4 + 0.5 * sin(atan2(x, z) * 3 + y * 4) + 5) % 5] },
  ],
};
