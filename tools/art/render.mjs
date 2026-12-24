// Dựng bản phác thành ảnh PNG trong thư mục tạm, để tools/art/brush.py tô lại. Logo thì ghi luôn vào assets/ui.  node tools/art/render.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { open } from "../../tests/e2e/browser.mjs";

const out = process.env.ART_TMP || join(tmpdir(), "smartnodes-art");
mkdirSync(out, { recursive: true });
const src = (name) => readFileSync(new URL(`src/${name}`, import.meta.url), "utf8");
const save = (name, url) => writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));

const page = await open("art");
try {
  await page.goto("index.html");
  const draw = (svg, w, h) => page.evaluate(`(async () => {
    const image = new Image(${w}, ${h});
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(${JSON.stringify(svg)});
    await image.decode();
    const c = Object.assign(document.createElement("canvas"), { width: ${w}, height: ${h} });
    c.getContext("2d").drawImage(image, 0, 0, ${w}, ${h});
    return c.toDataURL();
  })()`);
  for (const name of ["space", "stars"]) save(name, await draw(src(`${name}.svg`), 1920, 1080));
  for (const [file, prefix] of [["icons", "icon"], ["blocks", "block"]])
    for (const [, id, body] of src(`${file}.svg`).matchAll(/<symbol id="(\w+)" viewBox="0 0 64 64">(.*?)<\/symbol>/g))
      save(`${prefix}-${id}`, await draw(`<svg xmlns="http://www.w3.org/2000/svg" width="432" height="432" viewBox="-4 -4 72 72">${body}</svg>`, 432, 432));
  for (const [, id, w, h, body] of src("cut.svg").matchAll(/<symbol id="([\w-]+)" viewBox="0 0 (\d+) (\d+)">(.*?)<\/symbol>/g))
    save(`cut-${id}`, await draw(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`, w * 2, h * 2));
  // Logo là chữ phẳng nên ghi thẳng vào assets, không cần tô lại.
  const logo = await page.evaluate(`(async () => {
    const font = (s) => "800 " + s + "px 'Baloo 2'", W = 1330, H = 770;
    await document.fonts.load(font(300), "SmartNodes");
    const sheet = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
    const drawing = (g) => {
      const planet = (x, y, r) => { // chữ o là hành tinh có vành
        g.save(); g.translate(x, y); g.rotate(-0.3); g.lineCap = "round";
        g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
        g.globalCompositeOperation = "destination-out"; g.lineWidth = r * 0.52;
        g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 0.42, 0, 0.1, Math.PI - 0.1); g.stroke();
        g.globalCompositeOperation = "source-over"; g.lineWidth = r * 0.24;
        g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 0.42, 0, -0.5, Math.PI + 0.5); g.stroke();
        g.restore();
      };
      const word = (text, x, y, size, moves) => [...text].forEach((ch, i) => {
        const [dy, turn, k] = moves[i];
        if (ch === "o") { planet(x + size * 0.4, y - size * 0.27 + dy, size * 0.27); x += size * 0.8; return; }
        g.font = font(size * k);
        const w = g.measureText(ch).width;
        g.save(); g.translate(x + w / 2, y + dy); g.rotate(turn); g.lineWidth = size * 0.045;
        g.strokeText(ch, -w / 2, 0); g.fillText(ch, -w / 2, 0); g.restore();
        x += w + size * 0.03;
      });
      g.lineJoin = "round"; g.fillStyle = g.strokeStyle = "#fffaf0";
      word("Smart", 60, 320, 340, [[0, -0.06, 1.08], [6, 0.03, 1], [-4, -0.03, 1], [6, 0.05, 1], [-8, -0.05, 1.08]]);
      word("Nodes", 130, 600, 340, [[0, 0.04, 1.06], [0, 0, 1], [2, 0.03, 1.02], [-4, -0.04, 1], [6, 0.06, 1]]);
      // Đuôi rồng gạch dưới, chóp hình lá.
      g.lineCap = "round"; g.lineWidth = 24;
      g.beginPath(); g.moveTo(140, 672); g.bezierCurveTo(400, 730, 700, 640, 1000, 678); g.stroke();
      g.translate(1008, 679); g.rotate(0.1);
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(24, -54, 104, 2); g.quadraticCurveTo(24, 46, -10, 0); g.fill();
    };
    const letters = sheet(), out = sheet(), g = out.getContext("2d");
    drawing(letters.getContext("2d"));
    g.shadowColor = "rgba(28, 98, 104, 0.55)"; g.shadowBlur = 9; g.shadowOffsetY = 11;
    g.drawImage(letters, 0, 0);
    return out.toDataURL("image/webp", 0.9);
  })()`);
  writeFileSync(new URL("../../assets/ui/logo.webp", import.meta.url), Buffer.from(logo.split(",")[1], "base64"));
} finally { await page.close(); }
