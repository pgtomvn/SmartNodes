// js/pixel/icons.js
// Biểu tượng và logo pixel. Thay hình cho mọi <img class="icon"> của trang, nên các file khác không cần biết phong cách.
import { C, INK, Px } from "./px.js";
import { planet, starPoints, swirl } from "./sprites.js";
import { PLANETS } from "./scene.js";

const W = "#ffffff", N = 24;
const icon = () => new Px(N, N);
// Phím vuông vát góc, giống ô kỹ năng trong bảng đồ nghề.
const key = (color, ...glyphs) => {
  const p = icon().part((q) => { q.rect(2, 2, 20, 20, color[1]); q.rect(2, 2, 20, 2, color[0]); q.rect(2, 2, 1, 18, color[0]); q.rect(2, 19, 20, 3, color[2]); for (const [x, y] of [[2, 2], [21, 2], [2, 21], [21, 21]]) q.set(x, y, null); });
  const under = icon(), over = icon();
  for (const f of glyphs) { f(over); f(under); }
  return p.draw(under.outline(color[2]), 0, 0).draw(over, 0, 0);
};
const art = (rows, k = 2, x = 0, y = 0, c = W) => (q) => q.put(rows, x, y, { "#": c }, k);
const UP = ["...#...", "..###..", ".#####.", "#######", "..###..", "..###..", "..###.."], TURN = ["..#....", ".##....", "######.", "#######", ".##..##", "..#..##", ".....##"];
const flip = (rows) => rows.map((r) => [...r].reverse().join(""));
const RETRY = [".####.#", "##..###", "#..####", "#......", "#.....#", "##...##", ".#####."];
const erase = (q, x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) q.set(x, y, null); };

const HAND = ["....####............", "...#WWWW#...........", "...#WWWW#...........", "...#WWWW#...........", "...#WWWW####........", "...#WWWWWWWW###.....", "...#WWWW#WWW#WW##...", "...#WWWW#WWW#WW#W#..", ".###WWWW#WWW#WW#W#..", "#WW#WWWWWWWWWWWWW#..", "#WWWWWWWWWWWWWWWW#..", "#WWWWWWWWWWWWWWWW#..", ".#WWWWWWWWWWWWWWw#..", "..#WWWWWWWWWWWWw#...", "...#WWWWWWWWWWww#...", "...#WWWWWWWWWww#....", "....#WWWWWWWww#.....", "....###########....."];
const PINCH = ["......##..##........", ".....#WW##WW#.......", ".....#WW##WW#.......", "......#WW#WW###.....", "......#WWWWW#WW##...", ".......#WWWW#WW#W#..", "......#WWWWW#WW#W#..", ".....#WWWWWWWWWWW#..", "....#WWWWWWWWWWWW#..", "....#WWWWWWWWWWWW#..", "....#WWWWWWWWWWWw#..", ".....#WWWWWWWWWw#...", "......#WWWWWWWww#...", "......#WWWWWWww#....", ".......#WWWWWww#....", ".......########....."];
const skin = { "#": INK, W: C.cream[0], w: C.cream[2] };
const speaker = (q, c) => q.poly([[2, 9], [7, 9], [13, 3], [13, 21], [7, 15], [2, 15]], c);

const ICONS = {
  forward: () => key(C.coral, art(UP, 2, 5, 5)),
  left: () => key(C.green, art(TURN, 2, 5, 5)),
  right: () => key(C.blue, art(flip(TURN), 2, 5, 5)),
  snail: () => swirl(icon().part((q) => q.ell(12, 12, 11, 11, C.yellow)), 12, 12, 8, 2),
  seeker: () => icon().part((q) => q.poly(starPoints(12, 12.6, 11.4), C.violet)).part((q) => q.ell(12, 13, 4, 4, C.yellow)),
  mushroom: () => { const p = icon().part((q) => q.rect(8, 13, 8, 9, C.cream)).part((q) => { q.ell(12, 11, 11, 9.6, C.red); erase(q, 0, 14, N, N); }); p.put([".###.", "#...#", "...#.", "..#..", ".....", "..#.."], 9.5, 4, { "#": W }); return p.put([".###.", "#...#", "...#.", "..#..", ".....", "..#.."], 10, 5, { "#": W }); },
  wand: () => icon().part((q) => q.line([[3, 21], [13, 11]], 2, C.wood[1])).part((q) => q.poly(starPoints(15, 9, 8.4), C.yellow)).part((q) => q.rect(3, 6, 2, 2, C.pink[1])).part((q) => q.rect(19, 19, 2, 2, C.teal[1])),
  book: () => { const p = icon().part((q) => { q.rect(1, 4, 22, 17, C.blue[1]); q.rect(1, 18, 22, 3, C.blue[2]); }).part((q) => { q.rect(3, 3, 8, 14, C.cream[0]); q.rect(13, 3, 8, 14, C.cream[0]); }); p.poly(starPoints(7, 9.6, 3.6), C.coral[1]); for (const y of [6, 9, 12]) p.rect(15, y, 5, 1, C.wood[1]); return p; },
  drop: () => icon().part((q) => { q.ell(12, 15, 7.6, 7.4, C.pink); q.poly([[5.4, 12], [12, 1.5], [18.6, 12]], C.pink[1]); q.rect(8, 11, 2, 4, W); }),
  note: () => icon().part((q) => { q.rect(8, 4, 2, 14, C.teal[1]); q.rect(18, 2, 2, 14, C.teal[1]); q.rect(8, 3, 12, 4, C.teal[1]); q.ell(6.5, 18, 4, 3.3, C.teal); q.ell(16.5, 16, 4, 3.3, C.teal); }),
  head: () => icon().part((q) => q.rect(1, 10, 4, 4, C.yellow), C.red[1]).part((q) => { q.poly([[4, 7], [10, 8], [10, 3], [4, 2]], C.coral); q.poly([[4, 17], [10, 16], [10, 21], [4, 22]], C.coral[2]); }).part((q) => { q.ell(12, 12, 11, 6, C.white); erase(q, 0, 0, 4, N); for (let y = 0; y < N; y++) for (let x = 17; x < N; x++) if (q.get(x, y)) q.set(x, y, y < 11 ? C.coral[0] : C.coral[1]); }).part((q) => q.ell(12, 12, 3, 3, C.blue)),
  snailhead: () => { const p = icon().part((q) => { q.line([[9, 11], [7, 4]], 2, C.cream[1]); q.line([[15, 11], [17, 4]], 2, C.cream[1]); q.ell(12, 16, 8.4, 6.6, C.cream); }).part((q) => q.ell(6.5, 4, 2.6, 2.6, W)).part((q) => q.ell(17.5, 4, 2.6, 2.6, W)); return p.rect(6, 3, 2, 2, INK).rect(17, 3, 2, 2, INK).rect(9, 17, 1, 2, INK).rect(10, 19, 4, 1, INK).rect(14, 17, 1, 2, INK).rect(5, 15, 2, 1, C.pink[1]).rect(17, 15, 2, 1, C.pink[1]); },
  play: () => key(C.coral, (q) => q.poly([[8, 5], [18, 12], [8, 19]], W)),
  stop: () => key(C.ink, (q) => q.rect(8, 8, 8, 8, W)),
  next: () => key(C.coral, art(["...#...", "...##..", "######.", "#######", "######.", "...##..", "...#..."], 2, 5, 5)),
  home: () => icon().part((q) => q.rect(4, 11, 16, 11, C.cream)).part((q) => q.poly([[0.5, 12], [12, 1.5], [23.5, 12]], C.red)).part((q) => q.rect(10, 15, 4, 7, C.wood)),
  map: () => { const p = icon().part((q) => { q.rect(2, 4, 20, 16, C.cream[1]); q.rect(8, 4, 1, 16, C.cream[2]); q.rect(15, 4, 1, 16, C.cream[2]); q.rect(3, 13, 7, 5, C.green[0]); q.rect(14, 6, 6, 4, C.blue[0]); }); for (const [x, y] of [[5, 9], [8, 10], [11, 12], [13, 14]]) p.rect(x, y, 2, 1, C.wood[2]); return p.line([[16, 13], [19, 16]], 1.4, C.red[1]).line([[19, 13], [16, 16]], 1.4, C.red[1]); },
  retry: () => key(C.blue, art(RETRY, 2, 5, 5)),
  clean: () => key(C.pink, art(flip(RETRY), 2, 5, 5)),
  step: () => key(C.teal, (q) => { q.poly([[6, 6], [14, 12], [6, 18]], W); q.rect(15, 6, 3, 12, W); }),
  hint: () => icon().part((q) => q.rect(8, 16, 8, 6, C.stone)).part((q) => q.ell(12, 9.5, 8.4, 8.4, C.yellow)).put(["#.#", "#.#", "###", ".#."], 10, 10, { "#": C.yellow[2] }),
  rabbit: () => { const p = icon().part((q) => { q.ell(8, 6.5, 2.4, 5.4, C.white); q.ell(16, 6.5, 2.4, 5.4, C.white); q.ell(12, 15.5, 8.6, 6.6, C.white); }); p.rect(7, 4, 2, 6, C.pink[1]).rect(15, 4, 2, 6, C.pink[1]).rect(7, 14, 2, 3, INK).rect(15, 14, 2, 3, INK); return p.rect(11, 17, 2, 1, C.pink[2]).rect(5, 17, 2, 1, C.pink[0]).rect(17, 17, 2, 1, C.pink[0]); },
  turtle: () => { const p = icon().part((q) => { q.ell(20, 13, 3.2, 3.4, C.green[0]); q.rect(4, 17, 4, 4, C.green[0]); q.rect(13, 17, 4, 4, C.green[0]); }).part((q) => { q.ell(10.5, 14, 9.2, 9.4, C.green); erase(q, 0, 18, N, N); }); p.rect(20, 12, 2, 2, INK); for (const [x, y] of [[6, 10], [11, 8], [9, 13], [14, 13]]) p.rect(x, y, 3, 3, C.green[2]); return p; },
  cat: () => { const p = icon().part((q) => { q.poly([[3, 13], [3, 2.5], [10, 8]], "#2a2230"); q.poly([[21, 13], [21, 2.5], [14, 8]], "#2a2230"); q.ell(12, 14, 10, 7.6, W); }); for (let y = 6; y < 11; y++) for (let x = 5; x < 19; x++) if (p.get(x, y) === W && y < 9 + (x % 4 === 0 ? 1 : 0)) p.set(x, y, "#2a2230"); return p.rect(6, 12, 3, 3, INK).rect(15, 12, 3, 3, INK).set(6, 12, W).set(15, 12, W).rect(11, 15, 2, 1, C.pink[1]).rect(10, 17, 4, 2, "#ff7aa8").rect(4, 16, 2, 1, C.pink[0]).rect(18, 16, 2, 1, C.pink[0]); },
  lock: () => icon().part((q) => { q.ell(12, 9, 6, 7, C.stone); q.ell(12, 9.5, 3.2, 4.4, () => null); for (let y = 5; y < 14; y++) for (let x = 9; x < 15; x++) q.set(x, y, null); }).part((q) => q.rect(4, 10, 16, 12, C.yellow)).rect(11, 13, 2, 3, INK).rect(11, 16, 2, 3, INK),
  globe: () => icon().part((q) => { q.ell(12, 12, 10.6, 10.6, C.blue); }).put(["..####....", ".######...", "..####..#.", "...##..###", "......####", ".##....##.", ".###......", "..##......"], 6, 6, { "#": C.green[0] }),
  sound: () => icon().part((q) => speaker(q, C.blue)).part((q) => { q.line([[16, 8], [18, 12], [16, 16]], 1.6, C.coral[1]); q.line([[19, 4], [22, 12], [19, 20]], 1.6, C.coral[1]); }),
  mute: () => icon().part((q) => speaker(q, C.stone)).part((q) => { q.line([[16, 9], [21, 15]], 2, C.red[1]); q.line([[21, 9], [16, 15]], 2, C.red[1]); }),
  star: () => icon().part((q) => q.poly(starPoints(12, 12.6, 11.4), C.yellow)),
  hand: () => icon().put(HAND, 3, 3, skin),
  pinch: () => icon().put(PINCH, 2, 6, skin).part((q) => q.poly(starPoints(5, 5, 4.4), C.yellow)),
};

/* ---------- logo: chữ khối hai tông màu, bóng đổ lệch, chữ O là hành tinh ---------- */
const FONT = { S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."], M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"], A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"], T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."], N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"], D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."], E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"] };
function logo() {
  const k = 5, p = new Px(180, 96);
  const word = (text, x, y, [light, dark], drop) => {
    const ink = new Px(p.w, p.h), low = new Px(p.w, p.h);
    [...text].forEach((ch, i) => (FONT[ch] ?? []).forEach((row, j) => [...row].forEach((c, n) => {
      if (c !== "#") return;
      const a = x + i * 6 * k + n * k, b = y + j * k;
      low.rect(a + 3, b + 4, k, k, drop);
      ink.rect(a, b, k, k, j < 3 ? light : dark);
      if (!FONT[ch][j - 1] || FONT[ch][j - 1][n] !== "#") ink.rect(a, b, k, 1, "#ffffff");
    })));
    p.draw(low.outline().draw(ink.outline()));
  };
  word("SMART", 4, 5, ["#ff8a5c", "#dd4a2c"], "#ffd75c");
  word("N DES", 22, 48, ["#ffe27a", "#f5a92e"], "#c8472c");
  return p.canvas();
}

const urls = new Map();
function urlOf(name) {
  if (!urls.has(name)) urls.set(name, ICONS[name]().canvas().toDataURL());
  return urls.get(name);
}
function logoUrl() {
  const el = logo(), o = planet(15, ...PLANETS.ringed), g = el.getContext("2d");
  g.drawImage(o, Math.round(66 - o.width / 2), Math.round(66 - o.height / 2));
  return el.toDataURL();
}

function dress(img) {
  const name = /assets\/ui\/(\w+)\.\w+$/.exec(img.getAttribute("src") ?? "")?.[1];
  if (name === "logo") img.src = logoUrl();
  else if (ICONS[name]) img.src = urlOf(name);
}
const all = (root) => { if (root.matches?.("img")) dress(root); root.querySelectorAll?.("img").forEach(dress); };
all(document);
new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach(all); }).observe(document.documentElement, { childList: true, subtree: true });
document.querySelector("link[rel=icon]")?.setAttribute("href", urlOf("star"));
