// Hình cho README: banner động docs/banner.svg ghép từ hình vẽ của trang chủ, và docs/planets/*.png.   node tools/art/pixel/banner.mjs
// Mỗi lớp là một ảnh PNG nhúng thẳng vào SVG, chuyển động bằng CSS, nên GitHub hiện được mà không cần tải thêm gì.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { open } from "../../../tests/e2e/browser.mjs";

const W = 320, H = 150, SCALE = 4, out = fileURLToPath(new URL("../../../docs/banner.svg", import.meta.url));

// Chạy trong trang chủ của game: vẽ từng lớp ra canvas rồi trả về dạng PNG.
const layers = async (W, H) => {
  const at = (p) => import(new URL(p, document.baseURI)), { HomeScene } = await at("js/pixel/homeScene.js"), { THEMES } = await at("js/pixel/scene.js");
  const { skyCanvas } = await at("js/pixel/sky.js"), { decor, dragon, isle, loadDragon, cloud } = await at("js/pixel/sprites.js"), { cell } = await at("js/pixel/dragonSheet.js");
  const make = (w, h, draw) => { const el = Object.assign(document.createElement("canvas"), { width: w, height: h }); draw(el.getContext("2d")); return el; };
  const home = new HomeScene({}); Object.assign(home, { W, H }); home.layout();
  const sky = make(W, H, (g) => {
    g.drawImage(skyCanvas(W, H, home.theme.sky), 0, 0);
    const R = home.moon.R, y = 54;
    for (const [k, a] of [[1.62, 0.07], [1.36, 0.1], [1.16, 0.14]]) { const r = Math.round(R * k); g.fillStyle = `rgba(255, 226, 190, ${a})`; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(W / 2 - w, y + j, 2 * w, 1); } }
    g.drawImage(home.moon.img, W / 2 - R - 1, y - R - 1);
  });
  // Một hòn đảo kèm đồ đạc. Trả về ảnh và chỗ đặt sao cho tâm mặt đảo nằm tại (x, y).
  const land = (id, x, y, rx, props, { haze = 0, seed = 0, flowers } = {}) => {
    const ry = Math.round(rx * 0.32), deep = Math.round(rx * 0.6), top = 62, side = 12, { grass, soil, leaf } = THEMES[id];
    const img = make(2 * (rx + side), top + 2 * ry + deep + 8, (g) => {
      g.drawImage(isle(rx, ry, deep, grass, soil, seed), side - 3, top - 3);
      for (const [name, px, py, s] of [...props].sort((a, b) => a[2] - b[2])) { const p = decor(name, s, ...(leaf && ["tree", "pine", "bush"].includes(name) ? [leaf] : [])); g.drawImage(p, Math.round(side + rx + px * rx - p.width / 2), Math.round(top + ry + py * ry - p.height)); }
      for (const [i, c] of (flowers ?? []).entries()) g.drawImage(decor("flower", 1, c), Math.round(side + rx * (0.42 + i * 0.19)), Math.round(top + ry * (1.35 + 0.2 * (i % 2))));
      if (haze) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = haze; g.fillStyle = "#6a4cc0"; g.fillRect(0, 0, 999, 999); }
    });
    return { img, x: x - rx - side, y: y - ry - top };
  };
  const size = 0.88, { w, h } = cell(size);
  await loadDragon(size).ready;
  const strip = make(w * 12, h, (g) => { for (let i = 0; i < 12; i++) g.drawImage(dragon(2, size, "wave", i), i * w, 0); });
  const logo = new Image(); logo.src = document.querySelector(".logo").src; await logo.decode();
  const png = (o) => ({ ...o, w: o.img.width, h: o.img.height, img: (o.img.toDataURL ? o.img : make(o.img.width, o.img.height, (g) => g.drawImage(o.img, 0, 0))).toDataURL("image/png") });
  return {
    sky: png({ img: sky }), logo: png({ img: logo }), dragon: { ...png({ img: strip }), step: w },
    rocket: png({ img: decor("rocket", 0.72, 0) }), cloud: png({ img: cloud(34, 2) }), banks: home.banks.map((b) => png({ img: b.img })),
    far: [land("hill", 34, 42, 21, [["spiraltree", -0.5, -0.3, 0.55], ["windmill", 0.35, -0.35, 0.6], ["snail", -0.1, 0.4, 0.4]], { haze: 0.28 }), land("night", 286, 40, 20, [["crystal", -0.55, -0.2, 0.48], ["observatory", 0.12, -0.3, 0.5], ["bluecrystal", 0.6, 0.35, 0.4]], { haze: 0.28, seed: 1 })].map(png),
    near: [land("meadow", 46, 104, 34, [["pine", -0.62, -0.4, 0.72], ["launchpad", 0.04, -0.4, 0.72], ["flag", 0.7, -0.1, 0.55], ["rover", -0.3, 0.5, 0.55]], { seed: 2 }), land("forest", 274, 103, 34, [["mushroom", 0.62, -0.35, 0.72], ["mushhouse", -0.02, -0.4, 0.72], ["lantern", -0.64, 0.05, 0.6], ["glowshrooms", 0.3, 0.55, 0.55]], { seed: 3 })].map(png),
    stage: png(land("meadow", 160, 131, 50, [["pine", -0.78, -0.3, 0.6], ["pine", 0.82, -0.3, 0.55], ["lantern", -0.5, 0, 0.55], ["bush", -0.72, 0.4, 0.5], ["egg", -0.28, 0.75, 0.42]], { seed: 7, flowers: ["#ff8fb8", "#ffffff", "#ffd75c", "#ff7a5c", "#ffffff", "#ff8fb8"] })),
  };
};

// Mười một hành tinh, mỗi hành tinh có công trình của nó đứng trên đỉnh.
const TOPS = { meadow: ["launchpad", 0.62], hill: ["snailstation", 0.6], forest: ["mushhouse", 0.6], season: ["twotree", 0.62], bell: ["belltower", 0.6], ring: ["orrery", 0.62], night: ["observatory", 0.6], garden: ["greenhouse", 0.62], cloud: ["skydock", 0.6], beacon: ["lighthouse", 0.6], mystery: ["star", 0.8] };
const planets = async (tops) => {
  const at = (p) => import(new URL(p, document.baseURI)), { Globe, SURFACES } = await at("js/pixel/globe.js"), { decor } = await at("js/pixel/sprites.js");
  return Object.entries(tops).map(([id, [name, s]]) => {
    const r = 24, w = 72, h = 100, k = 3, ball = new Globe(r, SURFACES[id], { tilt: -0.12 }).draw(0.05), top = decor(name, s), one = Object.assign(document.createElement("canvas"), { width: w, height: h }), big = Object.assign(document.createElement("canvas"), { width: w * k, height: h * k });
    const g = one.getContext("2d"), b = big.getContext("2d");
    g.drawImage(ball, (w - ball.width) / 2 | 0, h - ball.height); g.drawImage(top, Math.round((w - top.width) / 2), h - ball.height + 5 - top.height);
    b.imageSmoothingEnabled = false; b.drawImage(one, 0, 0, w * k, h * k);
    return [id, big.toDataURL("image/png").split(",")[1]];
  });
};

const page = await open("banner", { puppet: false });
let a, balls;
try {
  await page.goto("index.html");
  await page.until("document.querySelector('.logo')?.src.startsWith('data:')", "logo");
  a = await page.evaluate(`(${layers})(${W}, ${H})`);
  balls = await page.evaluate(`(${planets})(${JSON.stringify(TOPS)})`);
} finally { await page.close(); }

mkdirSync(new URL("../../../docs/planets/", import.meta.url), { recursive: true });
for (const [id, data] of balls) writeFileSync(new URL(`../../../docs/planets/${id}.png`, import.meta.url), Buffer.from(data, "base64"));

const pic = (o, x = o.x ?? 0, y = o.y ?? 0) => `<image href="${o.img}" x="${x}" y="${y}" width="${o.w}" height="${o.h}"/>`;
const float = (o, name, delay) => `<g class="${name}" style="animation-delay:${delay}s">${pic(o)}</g>`;
const band = (o, y, seconds) => `<g class="drift" style="--far:-${o.w}px;animation-duration:${seconds}s">${pic(o, 0, y)}${pic(o, o.w, y)}</g>`;
const stars = [[8, 12, 0], [62, 8, 1], [79, 27, 0], [96, 14, 1], [13, 62, 1], [88, 56, 0], [226, 12, 0], [243, 30, 1], [257, 9, 0], [309, 14, 1], [232, 58, 1], [313, 60, 0]]
  .map(([x, y, big], i) => `<path class="star" style="animation-delay:${(-0.37 * i).toFixed(2)}s" fill="${i % 3 === 0 ? "#8ff0dc" : i % 3 === 1 ? "#ffd75c" : "#fff"}" d="${big ? `M${x - 2} ${y}h5v1h-5zM${x} ${y - 2}h1v5h-1z` : `M${x - 1} ${y}h3v1h-3zM${x} ${y - 1}h1v3h-1z`}"/>`).join("");
const dragonX = 160 - Math.round(a.dragon.step / 2) - 5, dragonY = 136 - a.dragon.h;

writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * SCALE}" height="${H * SCALE}" role="img" aria-label="SmartNodes: a baby dragon waves from a floating island between the planets">
<style>
image{image-rendering:pixelated}
.bob,.slow{animation:bob 4s steps(4,jump-none) infinite alternate}.slow{animation-duration:6s}
.drift{animation:drift linear infinite}
.star{animation:blink 2.4s steps(1) infinite}
.wave{animation:wave 1s steps(12) infinite}
.glide{animation:glide 70s linear infinite}
.comet{animation:comet 9s linear infinite;opacity:0}
@keyframes bob{to{transform:translateY(3px)}}
@keyframes drift{to{transform:translateX(var(--far))}}
@keyframes blink{50%{opacity:.35}}
@keyframes wave{to{transform:translateX(-${a.dragon.step * 12}px)}}
@keyframes glide{from{transform:translateX(-50px)}to{transform:translateX(${W + 20}px)}}
@keyframes comet{0%,70%{opacity:0;transform:none}72%{opacity:1}82%,100%{opacity:0;transform:translate(-70px,35px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="5"/></clipPath><clipPath id="one"><rect x="${dragonX}" y="${dragonY}" width="${a.dragon.step}" height="${a.dragon.h}"/></clipPath>
<g clip-path="url(#frame)">
${pic(a.sky)}
${stars}
<path class="comet" fill="#fff" d="M262 4h2v2h-2zM265 2h3v1h-3zM269 0h4v1h-4z"/>
${a.far.map((o, i) => float(o, "slow", -2 * i)).join("\n")}
${band(a.banks[0], 104, 190)}
<g class="glide">${pic(a.cloud, 0, 60)}</g>
${pic(a.logo, Math.round((W - a.logo.w) / 2), 2)}
${a.near.map((o, i) => float(o, "bob", -1.5 * i)).join("\n")}
${band(a.banks[1], 121, 110)}
${pic(a.stage)}
${pic(a.rocket, 176, 134 - a.rocket.h)}
<g clip-path="url(#one)"><g class="wave">${pic(a.dragon, dragonX, dragonY)}</g></g>
${band(a.banks[2], 139, 64)}
</g>
</svg>
`);
console.log(`docs/banner.svg, logo ${a.logo.w}x${a.logo.h}`);
process.exit(0);
