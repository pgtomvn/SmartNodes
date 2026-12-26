// Bảng xem đồ vật trong cảnh: node tools/art/pixel/decor-sheet.mjs [tên...] [--s 0.6,1,1.5] [--scale 4] [--back "#7f9dec"] [--frames] [--shape] [--out tên]
// --frames: mỗi hàng là đủ các khung của một món. --shape: tô đen hết để soi bóng dáng. Ảnh nằm trong .e2e-shots/art-decor-<out>.png.
import { fileURLToPath } from "node:url";
import { DECOR, FRAMES } from "../../../js/pixel/decorArt.js";
import { board, savePng } from "./png.mjs";

const argv = process.argv.slice(2), names = [], opt = { s: "1", scale: "4", back: "#7f9dec", out: "sheet", cols: "8" };
for (let i = 0; i < argv.length; i++) if (argv[i] === "--shape" || argv[i] === "--frames") opt[argv[i].slice(2)] = true; else if (argv[i].startsWith("--")) opt[argv[i].slice(2)] = argv[++i]; else names.push(argv[i]);
const list = names.length ? names : Object.keys(DECOR), sizes = opt.s.split(",").map(Number);

// Mỗi hàng một món: đủ các cỡ, rồi đủ các khung ở cỡ đầu. Một cỡ và không khung thì xếp lưới.
const still = (name, s) => DECOR[name](s), rows = [];
if (opt.frames) for (const n of list) for (const s of sizes) rows.push(Array.from({ length: FRAMES[n] ?? 1 }, (_, f) => DECOR[n](s, f)));
else if (sizes.length > 1) for (const n of list) rows.push(sizes.map((s) => still(n, s)));
else for (let i = 0; i < list.length; i += +opt.cols) rows.push(list.slice(i, i + +opt.cols).map((n) => still(n, sizes[0])));
if (opt.shape) for (const p of rows.flat()) p.a = p.a.map((c) => c && "#141020");
savePng(board(rows, 4), fileURLToPath(new URL(`../../../.e2e-shots/art-decor-${opt.out}.png`, import.meta.url)), { scale: +opt.scale, back: opt.back });
