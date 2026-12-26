// Kiểm tra PNG pixel trước khi nhận vào game.
// node tools/art/check-sprite.mjs FILE --size 144x360 [--frame 36x36] [--max-colors 32]
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const [file, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].slice(2)] = rest[i + 1];
const pair = (s) => s?.split("x").map(Number);

function decode(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("không phải PNG");
  let at = 8, head, data = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), type = buf.toString("latin1", at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + n);
    if (type === "IHDR") head = { w: body.readUInt32BE(0), h: body.readUInt32BE(4), depth: body[8], kind: body[9], lace: body[12] };
    if (type === "IDAT") data.push(body);
    at += n + 12;
  }
  if (head.depth !== 8 || head.kind !== 6 || head.lace) throw new Error("hãy xuất PNG RGBA 8 bit, không interlace");
  const raw = inflateSync(Buffer.concat(data)), row = head.w * 4, px = Buffer.alloc(row * head.h);
  for (let y = 0, i = 0; y < head.h; y++) {
    const filter = raw[i++];
    for (let x = 0; x < row; x++, i++) {
      const a = x > 3 ? px[y * row + x - 4] : 0, b = y ? px[(y - 1) * row + x] : 0, c = x > 3 && y ? px[(y - 1) * row + x - 4] : 0, p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      px[y * row + x] = raw[i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
    }
  }
  return { ...head, px };
}

let bad = 0;
const say = (ok, text) => { console.log(`${ok ? "ĐẠT" : "HỎNG"}  ${text}`); if (!ok) bad++; };
const { w, h, px } = decode(readFileSync(file)), at = (x, y) => px.readUInt32BE((y * w + x) * 4), solid = (x, y) => px[(y * w + x) * 4 + 3] > 0;
const [W, H] = pair(opt.size), colors = new Set();
let soft = 0, same = 0, blocks = 0;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = at(x, y), a = v & 255; if (a && a < 255) soft++; if (a) colors.add(v); }
for (let y = 0; y + 1 < h; y += 2) for (let x = 0; x + 1 < w; x += 2) if (solid(x, y)) { blocks++; if (at(x, y) === at(x + 1, y) && at(x, y) === at(x, y + 1) && at(x, y) === at(x + 1, y + 1)) same++; }
say(w === W && h === H, `kích thước ${w}x${h}, cần ${W}x${H}`);
say(!soft, `${soft} pixel nửa trong suốt, cần 0`);
say(colors.size <= Number(opt["max-colors"] ?? 32), `${colors.size} màu, tối đa ${opt["max-colors"] ?? 32}`);
say(blocks > 0 && same / blocks < 0.98, "vẽ đúng cỡ 1 pixel, không phải ảnh nhỏ phóng to");
if (opt.frame) {
  const [fw, fh] = pair(opt.frame), empty = [], cut = [];
  for (let r = 0; r < h / fh; r++) for (let c = 0; c < w / fw; c++) {
    let any = false, edge = false;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (solid(c * fw + x, r * fh + y)) { any = true; if (!x || x === fw - 1 || !y) edge = true; }
    if (!any) empty.push(`${r + 1}:${c + 1}`); else if (edge) cut.push(`${r + 1}:${c + 1}`);
  }
  say(!empty.length, `khung trống (hàng:cột): ${empty.join(" ") || "không có"}`);
  say(!cut.length, `khung chạm mép trên, trái hoặc phải: ${cut.join(" ") || "không có"}`);
}
process.exit(bad ? 1 : 0);
