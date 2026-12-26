// Chụp rồng 3D thành các tấm hình pixel trong assets/pixel/dragon.   node tools/art/pixel/dragon-bake.mjs [cỡ...]
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { open, sleep } from "../../../tests/e2e/browser.mjs";
import { SIZES, sheetName } from "../../../js/pixel/dragonSheet.js";

const OUT = new URL("../../../assets/pixel/dragon/", import.meta.url), sizes = process.argv.length > 2 ? process.argv.slice(2).map(Number) : SIZES;
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
// PNG bảng màu, màu số 0 trong suốt.
function png({ w, h, data }, palette) {
  const px = Buffer.from(data, "base64"), raw = Buffer.alloc((w + 1) * h), head = Buffer.alloc(13);
  for (let y = 0; y < h; y++) px.copy(raw, y * (w + 1) + 1, y * w, (y + 1) * w);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("PLTE", Buffer.from(["#000000", ...palette].map((c) => c.slice(1)).join(""), "hex")), chunk("tRNS", Buffer.from([0])), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

const page = await open("bake", { puppet: false });
try {
  await page.goto("tools/art/pixel/dragon-bake.html");
  await page.until("window.baked", "mẫu 3D tải xong");
  mkdirSync(OUT, { recursive: true });
  const palette = await page.evaluate("PALETTE");
  for (const s of sizes) {
    const sheet = await page.evaluate(`bake(${s})`), file = png(sheet, palette);
    // Windows có lúc đang giữ file cũ: thử lại vài lần.
    for (let i = 0; ; i++) try { writeFileSync(new URL(sheetName(s), OUT), file); break; } catch (e) { if (i > 20) throw e; await sleep(250); }
    console.log(`${sheetName(s)}  ${sheet.w} x ${sheet.h}  ${Math.round(file.length / 1024)} KB${sheet.clipped.length ? `  BỊ CẮT: ${sheet.clipped.join(", ")}` : ""}`);
  }
} finally { await page.close(); }
process.exit(0);
