// Vẽ toàn bộ biểu tượng của game thành SVG nhựa bóng trong assets/ui.   node tools/art/icons.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../../assets/ui/", import.meta.url);
const CORAL = "#ff6a3d", BLUE = "#3f6bff", GREEN = "#14b87f", YELLOW = "#ffc21a", PINK = "#ff5c9e", VIOLET = "#8a63f5", TEAL = "#17b8b0", CREAM = "#fff3dc", INK = "#1c2b6b", WHITE = "#ffffff";

const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
let defs = {};
// Màu nhựa: sáng ở trên, đậm dần xuống dưới.
function shine(color) {
  const id = "g" + color.slice(1);
  defs[id] ??= `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(color, WHITE, 0.24)}"/><stop offset=".5" stop-color="${color}"/><stop offset="1" stop-color="${mix(color, "#2a1a8a", 0.2)}"/></linearGradient>`;
  return `url(#${id})`;
}
const P = (d, color, extra = "") => `<path d="${d}" fill="${shine(color)}" ${extra}/>`;
const flat = (d, color, extra = "") => `<path d="${d}" fill="${color}" ${extra}/>`;
const C = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${shine(color)}"/>`;
const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const L = (d, color, w, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const lamp = (x, y, rx, ry, turn = 0, o = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${turn} ${x} ${y})"/>`;
const round = (d, color, w) => `<path d="${d}" fill="${shine(color)}" stroke="${shine(color)}" stroke-width="${w}" stroke-linejoin="round"/>`;
const star = (x, y, R, r = R * 0.52) => "M" + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r : R, a = (i * Math.PI) / 5; return `${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`; }).join("L") + "Z";
const ball = (color, glyph = "", r = 28) => C(32, 32, r, color) + lamp(32, 32 - r * 0.62, r * 0.55, r * 0.2) + glyph;
const white = (d, w = 5) => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`;
const eyes = (a, b, y, r = 3.6) => [a, b].map((x) => dot(x, y, r, INK) + dot(x - 1, y - 1.2, r * 0.35, WHITE)).join("");

const UP = "M32 17 46 32H38V46H26V32H18Z", TURN = "M27 17 16 28 27 39V32Q37 31 38 47H46Q47 24 27 24Z";
const HAND = "M22 58Q12 48 9 37 9 32 14 33L19 39V15Q19 10 23.500 10T28 15V29H29V10Q29 5 33.500 5T38 10V29H39V14Q39 9 43 9T47 14V32H48V23Q48 18 52 18T56 23V42Q55 58 42 59H28Q24 59 22 58Z".replaceAll(".500", ".5");

const ICONS = {
  // khối lệnh
  forward: ball(CORAL, white(UP)),
  left: ball(GREEN, white(TURN)),
  right: ball(BLUE, `<g transform="matrix(-1 0 0 1 64 0)">${white(TURN)}</g>`),
  snail: ball(YELLOW, L("M32 32Q32 25 39 27 46 31 42 40 35 49 24 44 13 36 18 24 26 12 40 15 50 20 52 30", mix(YELLOW, CORAL, 0.55), 4), 29),
  seeker: round(star(32, 34, 26, 18), VIOLET, 9) + lamp(26, 14, 9, 3.4, -28) + P(star(32, 33, 14), YELLOW),
  mushroom: round("M24 38H40Q38 48 42 56H22Q26 48 24 38Z", CREAM, 4) + round("M8 34Q8 9 32 8 56 9 56 34 56 39 49 39H15Q8 39 8 34Z", "#ff4f5e", 4) + lamp(23, 14, 10, 3.6, -22) + L("M26 21Q26 15 32 15T38 21Q38 25 32 27V29", WHITE, 4.6) + dot(32, 35, 2.8, WHITE),
  season: round("M24 38H40Q38 48 42 56H22Q26 48 24 38Z", CREAM, 4) + round("M8 34Q8 9 32 8 56 9 56 34 56 39 49 39H15Q8 39 8 34Z", "#ff8fb8", 4) + flat("M32 6Q6 7 6 34 6 41 15 41H32Z", "#dff0ff") + L("M19 17V33M12 21 26 29M26 21 12 29", BLUE, 3) + dot(44, 18, 4, WHITE) + dot(51, 25, 4, WHITE) + dot(48, 33, 4, WHITE) + dot(40, 33, 4, WHITE) + dot(37, 25, 4, WHITE) + dot(44, 26, 4.4, YELLOW),
  snow: C(32, 32, 28, "#cfe4ff") + L("M32 12V52M14.7 22 49.3 42M49.3 22 14.7 42M26 16 32 22 38 16M26 48 32 42 38 48", BLUE, 4),
  flower: [0, 1, 2, 3, 4].map((i) => C(32 + 15 * Math.sin(i * 1.257), 32 - 15 * Math.cos(i * 1.257), 13, PINK)).join("") + C(32, 32, 9, YELLOW),
  bell: C(32, 54, 7, CORAL) + round("M32 8Q16 10 15 30 15 42 8 48H56Q49 42 49 30 48 10 32 8Z", YELLOW, 6) + C(32, 8, 5, YELLOW) + lamp(24, 24, 4, 11, 12),
  dust: round("M14 7H50Q57 7 57 14V50Q57 57 50 57H14Q7 57 7 50V14Q7 7 14 7Z", TEAL, 4) + P(star(27, 30, 18), YELLOW) + L("M46 38V54M38 46H54", WHITE, 6),
  bag: round("M22 6H42L38 17Q56 30 56 46 56 58 44 58H20Q8 58 8 46 8 30 26 17Z", "#b3763f", 5) + L("M22 18H42", CORAL, 6) + lamp(20, 36, 4, 9, 20),
  bagsnail: round("M22 6H42L38 17Q56 30 56 46 56 58 44 58H20Q8 58 8 46 8 30 26 17Z", "#b3763f", 5) + L("M22 18H42", CORAL, 6) + L("M32 40Q32 35 37 36 42 39 39 45 34 50 26 47 18 41 22 33 28 25 38 27 45 31 46 38", YELLOW, 4),
  wand: L("M12 54 30 34", INK, 8) + L("M12.5 52 28 35", mix(INK, WHITE, 0.35), 2.4) + round(star(40, 24, 18), YELLOW, 7) + lamp(34, 14, 5, 2.4, -40) + dot(14, 22, 3.4, PINK) + dot(54, 50, 3.6, TEAL) + dot(22, 10, 2.6, BLUE),
  book: round("M32 14Q20 7 7 11V50Q20 47 32 54 44 47 57 50V11Q44 7 32 14Z", BLUE, 6) + flat("M32 18Q21 12 12 15V44Q22 42 32 48 42 42 52 44V15Q43 12 32 18Z", WHITE) + L("M32 19V46", "#c9d5ff", 2.4) + P(star(22, 29, 8), YELLOW) + L("M39 25 47 23M39 32 47 30M39 39 47 37", "#a9bbff", 2.8),
  drop: round("M32 7Q50 30 49 41A17 17 0 0 1 15 41Q14 30 32 7Z", PINK, 5) + lamp(24, 34, 4, 8, 20) + flat("M19 45Q26 40 32 44T45 44A14 14 0 0 1 19 45Z", "#ffd1e4"),
  note: L("M23 47V15L48 9V40", TEAL, 7) + round("M23 14 48 8V17L23 23Z", TEAL, 5) + C(17, 48, 9.5, TEAL) + C(42, 42, 9.5, TEAL) + lamp(14, 44.5, 3.4, 2, -20) + lamp(39, 38.5, 3.4, 2, -20),
  // đoàn tàu: đầu tàu là tên lửa, và đầu ốc ở cuối vòng lặp
  head: P("M12 18Q2 20 4 32 2 44 12 46L22 40V24Z", CORAL) + P("M10 26Q0 32 10 38Z", YELLOW) + round("M16 22Q34 12 50 24 58 30 58 32 58 34 50 40 34 52 16 42Z", WHITE, 4) + flat("M47 22Q59 30 60 32 59 34 47 42 51 32 47 22Z", CORAL, `stroke="${CORAL}" stroke-width="3" stroke-linejoin="round"`) + C(33, 32, 9, INK) + C(33, 32, 6.4, "#7fd4ff") + lamp(31, 29, 2.6, 1.6, -30, 0.9) + lamp(32, 17.5, 10, 1.8, 4, 0.9) + P("M18 22Q18 10 30 10L28 19ZM18 42Q18 54 30 54L28 45Z", CORAL),
  snailhead: L("M24 28Q22 16 18 13M38 28Q41 16 46 13", "#ffd08a", 5) + dot(17, 12, 6, WHITE) + dot(47, 12, 6, WHITE) + dot(18.5, 12.5, 3.2, INK) + dot(48, 12.5, 3.2, INK) + P("M4 60Q2 26 30 25 56 25 57 43 57 60 38 60Z", "#ffd08a") + dot(47, 45, 3.6, "#ff9f8a") + L("M35 46Q40 50 44 47", "#b0602a", 2.8),
  // nút và đồ vật
  play: ball(CORAL, white("M26 20 46 32 26 44Z", 6), 30),
  stop: ball(INK, white("M23 23H41V41H23Z", 6), 30),
  next: ball(CORAL, white("M20 27H32V18L46 32 32 46V37H20Z"), 30),
  home: ball(BLUE, white("M32 17 47 31H43V45H36V36H28V45H21V31H17Z", 4)),
  map: C(32, 32, 19, VIOLET) + lamp(27, 21, 8, 3, -25) + L("M12 44Q2 54 12 53 34 48 54 18 58 8 48 13", YELLOW, 6),
  retry: ball(BLUE, L("M43 24A14 14 0 1 0 46 35", WHITE, 6) + white("M47 15V27H35Z", 3)),
  clean: ball(PINK, L("M21 24A14 14 0 1 1 18 35", WHITE, 6) + white("M17 15V27H29Z", 3)),
  step: ball(TEAL, white("M20 22 34 32 20 42Z", 5) + L("M43 21V43", WHITE, 7)),
  hint: P("M23 48H41V54Q41 60 32 60T23 54Z", INK) + C(32, 28, 22, YELLOW) + lamp(24, 16, 8, 4, -38, 0.7) + L("M26 30 30 34V46M38 30 34 34V46", mix(YELLOW, CORAL, 0.6), 3),
  rabbit: round("M21 28Q15 5 22 5T29 26H34Q36 3 43 6T42 28Q52 38 47 48 42 58 31 58T16 48Q12 37 21 28Z", WHITE, 2) + L("M23 11V22M41 12 39 22", PINK, 3.6) + eyes(25, 38, 41) + dot(31.5, 47, 2.8, PINK),
  turtle: round("M10 44Q9 19 30 18 50 19 51 44Z", GREEN, 4) + lamp(24, 24, 9, 3.4, -18) + round("M47 34Q60 26 61 37 60 45 50 45Z", "#9be3a6", 3) + round("M13 48H21V54H14ZM39 48H47V54H40Z", "#9be3a6", 4) + L("M20 41 25 30H36L41 41", mix(GREEN, INK, 0.3), 3.2) + dot(55, 35, 2.4, INK),
  paw: ball(YELLOW, [[18, 27, 4.6], [27, 19, 5], [38, 19, 5], [47, 27, 4.6]].map(([x, y, r]) => dot(x, y, r, WHITE)).join("") + white("M32 31Q42 33 43 42 41 48 32 46 23 48 21 42 22 33 32 31Z", 3)),
  undo: ball(VIOLET, white("M26 15 14 27 26 39V32Q40 30 42 40 42 46 36 49 50 48 49 37 46 22 26 23Z", 3)),
  camera: round("M22 12H42L46 20H58V52H6V20H18Z", BLUE, 6) + C(32, 35, 11, WHITE) + C(32, 35, 6, TEAL),
  bang: ball(YELLOW, L("M32 17V35", WHITE, 8) + L("M32 46V46.5", WHITE, 8)),
  close: ball(CORAL, L("M22 22 42 42M42 22 22 42", WHITE, 7)),
  back: ball(BLUE, `<g transform="matrix(-1 0 0 1 64 0)">${white("M20 27H32V18L46 32 32 46V37H20Z")}</g>`),
  eye: round("M5 32Q18 13 32 13T59 32Q46 51 32 51T5 32Z", WHITE, 5) + C(32, 32, 12, TEAL) + dot(32, 32, 6, INK) + dot(29, 28.5, 2.6, WHITE),
  lock: round("M16 30H48V54H16Z", "#9aa8e8", 7) + `<g opacity="1">${L("M21 28V20Q21 9 32 9T43 20V28", "#6f7fcf", 6)}</g>` + dot(32, 39, 4.4, INK) + L("M32 40V47", INK, 4) + lamp(26, 31, 8, 2.2),
  globe: C(32, 32, 27, "#36a9f5") + flat("M12 20Q22 10 32 15T30 28 22 32 19 42 8 36 12 20ZM40 26Q54 22 57 32 55 46 45 48T38 38 40 26Z", "#5fdc8f") + lamp(27, 13, 12, 4, -12),
  sound: round("M8 25H18L32 13V51L18 39H8Z", BLUE, 5) + L("M42 24Q48 32 42 40M50 17Q60 32 50 47", CORAL, 5.4),
  gear: Array.from({ length: 4 }, (_, i) => `<g transform="rotate(${i * 45} 32 32)">${round("M27 6H37V58H27Z", YELLOW, 4)}</g>`).join("") + C(32, 32, 20, YELLOW) + lamp(27, 20, 9, 3.4, -18) + dot(32, 32, 8.5, WHITE) + dot(32, 32, 5.4, BLUE),
  full: ball(TEAL, L("M19 27V19H27M37 19H45V27M45 37V45H37M27 45H19V37", WHITE, 5.4)),
  keys: round("M7 18H57V48H7Z", CREAM, 7) + [13, 22.5, 32, 41.5, 51].map((x) => dot(x, 24, 2.8, INK)).join("") + [17.5, 27, 36.5, 46].map((x) => dot(x, 33, 2.8, INK)).join("") + L("M22 43H42", CORAL, 5),
  mute: round("M8 25H18L32 13V51L18 39H8Z", "#9aa8e8", 5) + L("M43 25 56 39M56 25 43 39", CORAL, 5.4),
  star: round(star(32, 34, 25), YELLOW, 8) + lamp(25, 21, 6, 2.6, -48, 0.65),
  hand: round(HAND, CREAM, 3) + L("M28 30V40M38.500 30V40M47.500 33V40".replaceAll(".500", ".5"), "#f0c9a0", 2),
  pinch: round("M20 60Q12 50 13 36 14 24 24 19 30 16 32 20 32 23 26 26 32 27 38 33L46 37Q54 42 53 52L51 60Z", CREAM, 3) + L("M27 26Q36 20 45 12M36 31Q46 26 55 21M42 36Q52 34 59 32", mix(CREAM, "#f0a868", 0.12), 9) + P(star(18, 13, 10), YELLOW),
  // Khối của Phần 2 và của Hành tinh Bí Ẩn. Trò chơi vẽ lại bằng pixel trong js/pixel/icons.js, đây là hình thay tạm.
  hourglass: round("M16 12H48V18L36 32 48 46V52H16V46L28 32 16 18Z", CREAM, 5) + P("M22 20H42L32 31ZM20 50H44L32 38Z", YELLOW),
  watch: round("M18 26Q20 12 32 12T46 26Q58 28 56 40T44 50H20Q8 50 8 40T18 26Z", WHITE, 4) + eyes(24, 40, 34, 5),
  mail: round("M8 20H54V52H8Z", CREAM, 5) + L("M10 22 31 38 52 22", CORAL, 4),
  beep: C(32, 36, 24, CREAM) + round("M18 28H46V44H18Z", "#24387c", 6) + dot(26, 36, 4, YELLOW) + dot(38, 36, 4, YELLOW) + dot(32, 9, 5, CORAL),
  leap: ball(VIOLET, L("M16 38Q20 18 32 18T46 34", WHITE, 6) + white("M38 34H54L46 44Z", 2)),
  backward: ball(YELLOW, `<g transform="rotate(180 32 32)">${white(UP)}</g>`),
  planet: C(32, 32, 20, CORAL) + lamp(26, 19, 9, 3.4, -22) + L("M14 27Q32 33 50 25", "#ffb08a", 3.4) + L("M13 41Q3 52 13 52 36 47 55 22 61 11 50 14", YELLOW, 6.4),
};

mkdirSync(OUT, { recursive: true });
for (const [name, body] of Object.entries(ICONS)) {
  defs = {};
  // Vẽ lại phần thân để gom đúng các màu mà riêng biểu tượng này dùng.
  for (const [, id] of body.matchAll(/url\(#g(\w{6})\)/g)) shine(`#${id}`);
  writeFileSync(new URL(`${name}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${Object.values(defs).join("")}</defs>${body}</svg>\n`);
}
writeFileSync(new URL("favicon.svg", OUT), readFileSync(new URL("planet.svg", OUT), "utf8"));
console.log(Object.keys(ICONS).length, "biểu tượng");
