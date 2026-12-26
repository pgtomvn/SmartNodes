// Ghi hình Px (js/pixel/px.js) ra file PNG, không cần cài gói nào.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { crc32, deflateSync, inflateSync } from "node:zlib";
import { Px } from "../../../js/pixel/px.js";

export function savePng(px, file, { scale = 1, back = null } = {}) {
  const w = px.w * scale, h = px.h * scale, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = px.a[Math.floor(y / scale) * px.w + Math.floor(x / scale)] ?? back;
    if (c) raw.writeUInt32BE(((parseInt(c.slice(1), 16) << 8) | 255) >>> 0, y * (w * 4 + 1) + 1 + x * 4);
  }
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

// Đọc PNG bảng màu do dragon-bake.mjs ghi (8 bit, không lọc dòng). Trả về hàm cắt một ô ra Px.
export function readSheet(file) {
  const b = readFileSync(file), w = b.readUInt32BE(16), idat = [];
  let colors = [];
  for (let i = 8; i < b.length; ) { const n = b.readUInt32BE(i), type = b.toString("latin1", i + 4, i + 8), data = b.subarray(i + 8, i + 8 + n); if (type === "PLTE") colors = Array.from({ length: n / 3 }, (_, k) => "#" + data.toString("hex", k * 3, k * 3 + 3)); if (type === "IDAT") idat.push(data); i += n + 12; }
  const raw = inflateSync(Buffer.concat(idat));
  return ({ x, y, w: cw, h: ch }) => { const p = new Px(cw, ch); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const c = raw[(y + j) * (w + 1) + 1 + x + i]; if (c) p.a[j * cw + i] = colors[c]; } return p; };
}

// Xếp nhiều hình thành bảng: rows là mảng các hàng, mỗi hàng là mảng Px. Hình đứng trên đáy ô của nó.
export function board(rows, gap = 2) {
  const cw = Math.max(...rows.flat().map((p) => p.w)) + gap, ch = Math.max(...rows.flat().map((p) => p.h)) + gap, out = new Px(cw * Math.max(...rows.map((r) => r.length)), ch * rows.length);
  rows.forEach((row, j) => row.forEach((p, i) => out.draw(p, i * cw + Math.floor((cw - p.w) / 2), (j + 1) * ch - p.h)));
  return out;
}
