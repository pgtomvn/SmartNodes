// js/pixel/icons.js
// Biểu tượng và logo pixel. Thay hình cho mọi <img> trỏ tới assets/ui của trang, nên các file khác chỉ cần ghi tên biểu tượng.
import { C, INK, Px } from "./px.js";
import { planet, starPoints, swirl } from "./sprites.js";
import { PLANETS } from "./scene.js";
import { bagArt } from "./tokens.js";
import { beepArt } from "./beep.js";

const W = "#ffffff", N = 24, READ = { willReadFrequently: true };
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
const camera = (p) => p.part((q) => { q.rect(7, 3, 9, 5, C.stone); q.rect(1, 6, 22, 15, C.blue); }).part((q) => q.ell(12, 13.5, 6, 6, C.white)).part((q) => q.ell(12, 13.5, 3.4, 3.4, C.teal)).rect(10, 11, 2, 2, "#ffffff").rect(18, 8, 3, 2, C.yellow[1]);
const speaker = (q, c) => q.poly([[2, 9], [7, 9], [13, 3], [13, 21], [7, 15], [2, 15]], c);

const ICONS = {
  forward: () => key(C.coral, art(UP, 2, 5, 5)),
  left: () => key(C.green, art(TURN, 2, 5, 5)),
  right: () => key(C.blue, art(flip(TURN), 2, 5, 5)),
  snail: () => swirl(icon().part((q) => q.ell(12, 12, 11, 11, C.yellow)), 12, 12, 8, 2),
  seeker: () => icon().part((q) => q.poly(starPoints(12, 12.6, 11.4), C.violet)).part((q) => q.ell(12, 13, 4, 4, C.yellow)),
  mushroom: () => { const p = icon().part((q) => q.rect(8, 13, 8, 9, C.cream)).part((q) => { q.ell(12, 11, 11, 9.6, C.red); erase(q, 0, 14, N, N); }); p.put([".###.", "#...#", "...#.", "..#..", ".....", "..#.."], 9.5, 4, { "#": W }); return p.put([".###.", "#...#", "...#.", "..#..", ".....", "..#.."], 10, 5, { "#": W }); },
  // nấm hai mùa: nửa mũ phủ tuyết, nửa mũ màu hoa
  season: () => { const p = icon().part((q) => q.rect(8, 13, 8, 9, C.cream)).part((q) => { q.ell(12, 11, 11, 9.6, C.pink); erase(q, 0, 14, N, N); for (let y = 0; y < 14; y++) for (let x = 0; x < 12; x++) if (q.get(x, y)) q.set(x, y, y < 7 && x < 9 ? W : y > 11 ? "#9fc3f5" : "#dcebff"); }); return p.put(["#.#.#", ".###.", "#####", ".###.", "#.#.#"], 5, 6, { "#": C.blue[1] }).put([".##.", "#oo#", "#oo#", ".##."], 15, 6, { "#": W, o: C.yellow[1] }); },
  snow: () => icon().part((q) => q.ell(12, 12, 11, 11, ["#ffffff", "#dcebff", "#a9c6ee"])).put(["....#....", "..#.#.#..", "...###...", ".#..#..#.", "#########", ".#..#..#.", "...###...", "..#.#.#..", "....#...."], 7, 7, { "#": C.blue[1] }),
  flower: () => icon().part((q) => { for (let i = 0; i < 5; i++) q.ell(12 + 6 * Math.sin(i * 1.257), 12 - 6 * Math.cos(i * 1.257), 5, 5, C.pink); }).part((q) => q.ell(12, 12, 4, 4, C.yellow), C.pink[2]),
  bell: () => icon().part((q) => q.ell(12, 20, 3, 2.6, C.coral)).part((q) => q.ell(12, 4, 2.4, 2.4, C.yellow)).part((q) => q.poly([[9, 5], [15, 5], [18, 9], [19, 15], [22, 18], [22, 20], [2, 20], [2, 18], [5, 15], [6, 9]], C.yellow)).rect(8, 8, 2, 6, W),
  dust: () => key(C.green, (q) => q.poly(starPoints(9, 11, 6.4), C.yellow[0]), art([".#.", "###", ".#."], 2, 14, 13)),
  bagsnail: () => { const p = icon(); bagArt(p, 12, 1, 1.18); return swirl(p, 12, 14, 5, 2); },
  bag: () => bagArt(icon(), 12, 1, 1.18),
  wand: () => icon().part((q) => q.line([[3, 21], [13, 11]], 2, C.wood[1])).part((q) => q.poly(starPoints(15, 9, 8.4), C.yellow)).part((q) => q.rect(3, 6, 2, 2, C.pink[1])).part((q) => q.rect(19, 19, 2, 2, C.teal[1])),
  book: () => { const p = icon().part((q) => { q.rect(1, 4, 22, 17, C.blue[1]); q.rect(1, 18, 22, 3, C.blue[2]); }).part((q) => { q.rect(3, 3, 8, 14, C.cream[0]); q.rect(13, 3, 8, 14, C.cream[0]); }); p.poly(starPoints(7, 9.6, 3.6), C.coral[1]); for (const y of [6, 9, 12]) p.rect(15, y, 5, 1, C.wood[1]); return p; },
  // đồng hồ cát: khối Chờ
  hourglass: () => { const p = icon().part((q) => { q.poly([[6, 4], [18, 4], [18, 8], [13.4, 12], [18, 16], [18, 20], [6, 20], [6, 16], [10.6, 12], [6, 8]], (u, v, x) => (x < 9 ? "#ffffff" : "#d6ecff")); }).part((q) => { q.rect(4, 2, 16, 3, C.wood[1]); q.rect(4, 2, 16, 1, C.wood[0]); q.rect(4, 19, 16, 3, C.wood[1]); q.rect(4, 19, 16, 1, C.wood[0]); }); p.poly([[8, 7], [16, 7], [12, 11]], C.yellow[1]); p.rect(11, 11, 2, 4, C.yellow[1]); return p.poly([[7.4, 19], [16.6, 19], [12, 14]], C.yellow[1]); },
  // mây có mắt nhìn: khối Chờ thông đường
  watch: () => { const p = icon().part((q) => { q.ell(7, 14, 6, 5.6, C.white); q.ell(17, 14, 6, 5.6, C.white); q.ell(12, 10, 7.6, 7.4, C.white); q.rect(5, 14, 14, 5.4, C.white[1]); }, "#5b62b0"); for (const x of [8.6, 15.4]) p.part((q) => q.ell(x, 12, 3.4, 3.8, "#ffffff"), INK).rect(Math.round(x), 11, 2, 3, INK); return p.rect(11, 16, 2, 1, C.pink[2]); },
  // phong bì có sóng: khối Nhắn Bíp
  mail: () => { const p = icon().part((q) => { q.rect(2, 8, 17, 13, C.cream[0]); q.rect(2, 19, 17, 2, C.cream[2]); }); p.line([[3, 9], [10.5, 15.5], [18, 9]], 1.6, C.wood[1]); p.part((q) => q.ell(10.5, 15, 2.4, 2.2, C.coral)); for (const [r, c] of [[4, C.teal[1]], [7, C.teal[1]]]) for (let a = -1.5; a <= 0.1; a += 0.08) p.rect(Math.round(16 + Math.cos(a) * r), Math.round(8 + Math.sin(a) * r), 1.6, 1.6, c); return p; },
  beep: () => { const p = icon().draw(beepArt(1, 2, "open", true), -2, -1); for (let x = 0; x < N; x++) if (p.get(x, N - 1)) p.set(x, N - 1, INK); return p; },
  leap: () => key(C.violet, (q) => { for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); q.rect(Math.round(11 + Math.cos(a) * 5.6), Math.round(13 - Math.sin(a) * 6), 2, 2, W); } q.poly([[13, 12], [21, 12], [17, 17]], W); }, (q) => q.rect(10, 16, 4, 2, C.violet[2])),
  backward: () => key(C.yellow, art([...UP].reverse(), 2, 5, 5, INK)),
  drop: () => icon().part((q) => { q.ell(12, 15, 7.6, 7.4, C.pink); q.poly([[5.4, 12], [12, 1.5], [18.6, 12]], C.pink[1]); q.rect(8, 11, 2, 4, W); }),
  note: () => icon().part((q) => { q.rect(8, 4, 2, 14, C.teal[1]); q.rect(18, 2, 2, 14, C.teal[1]); q.rect(8, 3, 12, 4, C.teal[1]); q.ell(6.5, 18, 4, 3.3, C.teal); q.ell(16.5, 16, 4, 3.3, C.teal); }),
  head: () => icon().part((q) => q.rect(1, 10, 4, 4, C.yellow), C.red[1]).part((q) => { q.poly([[4, 7], [10, 8], [10, 3], [4, 2]], C.coral); q.poly([[4, 17], [10, 16], [10, 21], [4, 22]], C.coral[2]); }).part((q) => { q.ell(12, 12, 11, 6, C.white); erase(q, 0, 0, 4, N); for (let y = 0; y < N; y++) for (let x = 17; x < N; x++) if (q.get(x, y)) q.set(x, y, y < 11 ? C.coral[0] : C.coral[1]); }).part((q) => q.ell(12, 12, 3, 3, C.blue)),
  snailhead: () => { const p = icon().part((q) => { q.line([[9, 11], [7, 4]], 2, C.cream[1]); q.line([[15, 11], [17, 4]], 2, C.cream[1]); q.ell(12, 16, 8.4, 6.6, C.cream); }).part((q) => q.ell(6.5, 4, 2.6, 2.6, W)).part((q) => q.ell(17.5, 4, 2.6, 2.6, W)); return p.rect(6, 3, 2, 2, INK).rect(17, 3, 2, 2, INK).rect(9, 17, 1, 2, INK).rect(10, 19, 4, 1, INK).rect(14, 17, 1, 2, INK).rect(5, 15, 2, 1, C.pink[1]).rect(17, 15, 2, 1, C.pink[1]); },
  play: () => key(C.coral, (q) => q.poly([[8, 5], [18, 12], [8, 19]], W)),
  stop: () => key(C.ink, (q) => q.rect(8, 8, 8, 8, W)),
  next: () => key(C.coral, art(["...#...", "...##..", "######.", "#######", "######.", "...##..", "...#..."], 2, 5, 5)),
  home: () => icon().part((q) => q.rect(4, 11, 16, 11, C.cream)).part((q) => q.poly([[0.5, 12], [12, 1.5], [23.5, 12]], C.red)).part((q) => q.rect(10, 15, 4, 7, C.wood)),
  // cuộn bản đồ sao: hai đầu cuốn giấy da, trời đêm có hành tinh, đường chấm dẫn tới ghim đỏ
  map: () => icon().part((q) => { q.rect(4, 8, 16, 12, "#34309a"); q.rect(4, 8, 16, 3, "#4a45bd"); q.rect(4, 18, 16, 2, "#25226e"); })
    .part((q) => { q.rect(1, 6, 4, 16, C.cream[1]); q.rect(1, 6, 1, 16, C.cream[0]); q.rect(4, 6, 1, 16, C.cream[2]); q.rect(1, 6, 4, 2, C.wood[1]); q.rect(1, 20, 4, 2, C.wood[1]); })
    .part((q) => { q.rect(19, 6, 4, 16, C.cream[1]); q.rect(19, 6, 1, 16, C.cream[0]); q.rect(22, 6, 1, 16, C.cream[2]); q.rect(19, 6, 4, 2, C.wood[1]); q.rect(19, 20, 4, 2, C.wood[1]); })
    .part((q) => q.ell(9, 16.5, 2.6, 2.6, C.green), "#25226e")
    .put(["#..........", "...........", "........o..", "...........", "......o....", "....o....#."], 7, 10, { "#": W, o: C.yellow[0] })
    .part((q) => { q.ell(15, 5.5, 4, 4, C.red); q.poly([[11.6, 7.4], [18.4, 7.4], [15, 13.5]], C.red[1]); }).ell(15, 5.5, 1.6, 1.6, W),
  retry: () => key(C.blue, art(RETRY, 2, 5, 5)),
  clean: () => key(C.pink, art(flip(RETRY), 2, 5, 5)),
  step: () => key(C.teal, (q) => { q.poly([[6, 6], [14, 12], [6, 18]], W); q.rect(15, 6, 3, 12, W); }),
  hint: () => icon().part((q) => q.rect(8, 16, 8, 6, C.stone)).part((q) => q.ell(12, 9.5, 8.4, 8.4, C.yellow)).put(["#.#", "#.#", "###", ".#."], 10, 10, { "#": C.yellow[2] }),
  rabbit: () => { const p = icon().part((q) => { q.ell(8, 6.5, 2.4, 5.4, C.white); q.ell(16, 6.5, 2.4, 5.4, C.white); q.ell(12, 15.5, 8.6, 6.6, C.white); }); p.rect(7, 4, 2, 6, C.pink[1]).rect(15, 4, 2, 6, C.pink[1]).rect(7, 14, 2, 3, INK).rect(15, 14, 2, 3, INK); return p.rect(11, 17, 2, 1, C.pink[2]).rect(5, 17, 2, 1, C.pink[0]).rect(17, 17, 2, 1, C.pink[0]); },
  turtle: () => { const p = icon().part((q) => { q.ell(20, 13, 3.2, 3.4, C.green[0]); q.rect(4, 17, 4, 4, C.green[0]); q.rect(13, 17, 4, 4, C.green[0]); }).part((q) => { q.ell(10.5, 14, 9.2, 9.4, C.green); erase(q, 0, 18, N, N); }); p.rect(20, 12, 2, 2, INK); for (const [x, y] of [[6, 10], [11, 8], [9, 13], [14, 13]]) p.rect(x, y, 3, 3, C.green[2]); return p; },
  paw: () => key(C.yellow, (q) => { q.ell(12, 14.5, 4.6, 3.8, () => W); for (const [x, y] of [[6.5, 10], [10, 7], [14, 7], [17.5, 10]]) q.ell(x, y, 1.6, 2, () => W); }),
  undo: () => key(C.violet, art(["...#...", "..##...", ".#####.", "#######", ".##..##", "..#..##", "....##."], 2, 5, 5)),
  bang: () => key(C.yellow, art(["##", "##", "##", "##", "..", "##"], 2, 10, 5, INK)),
  close: () => key(C.red, (q) => { q.line([[8, 8], [16, 16]], 2.6, W); q.line([[16, 8], [8, 16]], 2.6, W); }),
  back: () => key(C.blue, art(flip(["...#...", "...##..", "######.", "#######", "######.", "...##..", "...#..."]), 2, 5, 5)),
  eye: () => icon().part((q) => q.poly([[1, 12], [6, 6], [12, 4], [18, 6], [23, 12], [18, 18], [12, 20], [6, 18]], W)).part((q) => q.ell(12, 12, 5, 5, C.teal)).rect(11, 11, 3, 3, INK).rect(10, 9, 2, 2, W),
  lock: () => icon().part((q) => { q.ell(12, 9, 6, 7, C.stone); q.ell(12, 9.5, 3.2, 4.4, () => null); for (let y = 5; y < 14; y++) for (let x = 9; x < 15; x++) q.set(x, y, null); }).part((q) => q.rect(4, 10, 16, 12, C.yellow)).rect(11, 13, 2, 3, INK).rect(11, 16, 2, 3, INK),
  globe: () => icon().part((q) => { q.ell(12, 12, 10.6, 10.6, C.blue); }).put(["..####....", ".######...", "..####..#.", "...##..###", "......####", ".##....##.", ".###......", "..##......"], 6, 6, { "#": C.green[0] }),
  sound: () => icon().part((q) => speaker(q, C.blue)).part((q) => { q.line([[16, 8], [18, 12], [16, 16]], 1.6, C.coral[1]); q.line([[19, 4], [22, 12], [19, 20]], 1.6, C.coral[1]); }),
  // bánh răng tám răng, lỗ tròn ở giữa
  gear: () => { const p = icon().part((q) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4, x = Math.cos(a), y = Math.sin(a), w = 2.6, r = 10.8; q.poly([[12 + x * r - y * w, 12 + y * r + x * w], [12 + x * r + y * w, 12 + y * r - x * w], [12 - x * r + y * w, 12 - y * r - x * w], [12 - x * r - y * w, 12 - y * r + x * w]], C.yellow[1]); } q.ell(12, 12, 8, 8, C.yellow); }); return p.part((q) => q.ell(12, 12, 3.4, 3.4, C.blue)); },
  full: () => key(C.teal, (q) => { for (const [x, y, dx, dy] of [[6, 6, 1, 1], [17, 6, -1, 1], [6, 17, 1, -1], [17, 17, -1, -1]]) { q.rect(Math.min(x, x + dx * 4), Math.min(y, y + dy), 5, 2, W); q.rect(Math.min(x, x + dx), Math.min(y, y + dy * 4), 2, 5, W); } }),
  keys: () => icon().part((q) => { q.rect(1, 6, 22, 13, C.cream[1]); q.rect(1, 6, 22, 1, C.cream[0]); q.rect(1, 16, 22, 3, C.cream[2]); for (let i = 0; i < 5; i++) { q.rect(3 + i * 4, 8, 2, 2, INK); if (i < 4) q.rect(5 + i * 4, 11, 2, 2, INK); } q.rect(7, 14, 10, 2, C.coral[1]); }),
  mute: () => icon().part((q) => speaker(q, C.stone)).part((q) => { q.line([[16, 9], [21, 15]], 2, C.red[1]); q.line([[21, 9], [16, 15]], 2, C.red[1]); }),
  camera: () => camera(icon()),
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
  return p.canvas(READ);
}

const urls = new Map();
function urlOf(name) {
  if (!urls.has(name)) urls.set(name, ICONS[name]().canvas(READ).toDataURL());
  return urls.get(name);
}
function logoUrl() {
  const el = logo(), o = planet(15, ...PLANETS.ringed), g = el.getContext("2d");
  g.drawImage(o, Math.round(66 - o.width / 2), Math.round(66 - o.height / 2));
  return el.toDataURL();
}

function dress(img) {
  const name = /assets\/ui\/(\w+)\.\w+$/.exec(img.getAttribute("src") ?? "")?.[1];
  if (img.matches(".logo:not([src])")) img.src = logoUrl();
  else if (ICONS[name]) img.src = urlOf(name);
}
const all = (root) => { if (root.matches?.("img")) dress(root); root.querySelectorAll?.("img").forEach(dress); };
all(document);
new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach(all); }).observe(document.documentElement, { childList: true, subtree: true });
document.querySelector("link[rel=icon]")?.setAttribute("href", urlOf("star"));
