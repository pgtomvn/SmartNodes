// Chụp 32 món đồ chơi 3D (assets/models/incoming/stickers và stickers2) thành assets/pixel/stickers.png.   node tools/art/pixel/sticker-bake.mjs
import { open } from "../../../tests/e2e/browser.mjs";
import { Px } from "../../../js/pixel/px.js";
import { savePng } from "./png.mjs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url)), page = await open("stickers", { puppet: false });
try {
  await page.goto("tools/art/pixel/sticker-bake.html");
  await page.until("window.baked", "trang chụp sẵn sàng");
  const { w, h, data, missing, cramped } = await page.evaluate("bake()"), sheet = new Px(w, h);
  data.forEach((c, i) => { if (c >= 0) sheet.a[i] = "#" + c.toString(16).padStart(6, "0"); });
  if (missing.length) console.log("Chưa có mẫu:", missing.join(", "), "(không ghi đè stickers.png)"); else savePng(sheet, `${root}assets/pixel/stickers.png`);
  if (cramped.length) console.log("Sát mép ô:", cramped.join(", "));
  savePng(sheet, `${root}.e2e-shots/art-stickers-3d.png`, { scale: 4, back: "#dcb981" });
} finally { await page.close(); }
process.exit(0);
