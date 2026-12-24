// js/missions.js
// Dữ liệu màn chơi. Bản đồ vẽ bằng chữ, nhìn đúng như trên màn hình (hàng trên cùng là phía xa):
//   . ô trống   # đá   g tinh thể phải nhặt   x pha lê chặn đường   * ngôi sao
//   ^ < v >  rồng đứng đó và quay mặt về hướng này     dấu cách: không có ô
import { cellKey, countBlocks, solveFlat } from "./programEngine.js";

const say = (vi, en) => ({ vi, en });
const DIR = { "^": 0, "<": 1, v: 2, ">": 3 };

export function parseMap(rows) {
  const width = Math.max(...rows.map((r) => r.length)), arena = { tiles: new Set(), rocks: new Set(), crystals: new Set(), gems: new Set(), goal: null, start: null };
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === " ") return;
    const x = width - 1 - c, z = rows.length - 1 - r, key = cellKey(x, z); // +x nằm bên trái màn hình
    arena.tiles.add(key);
    if (ch === "#") arena.rocks.add(key);
    if (ch === "x") arena.crystals.add(key);
    if (ch === "g") arena.gems.add(key);
    if (ch === "*") arena.goal = key;
    if (ch in DIR) arena.start = { x, z, dir: DIR[ch] };
  }));
  arena.bounds = { minX: 0, maxX: width - 1, minZ: 0, maxZ: rows.length - 1 };
  return arena;
}

export const BLOCKS = {
  MOVE_FWD: { art: "forward", label: say("Tiến", "Forward") },
  TURN_LEFT: { art: "left", label: say("Quay trái", "Turn left") },
  TURN_RIGHT: { art: "right", label: say("Quay phải", "Turn right") },
  LOOP: { art: "snail", label: say("Ốc Lặp", "Loop snail"), times: 2 },
  UNTIL: { art: "seeker", label: say("Ốc Tìm Sao", "Star seeker") },
  IF_BLOCKED: { art: "mushroom", label: say("Nếu bị chặn", "If blocked") },
  SPELL: { art: "wand", label: say("Phép sao", "Star spell") },
  MAGIC: { art: "book", label: say("Sách phép", "Spell book") },
  COLOR: { art: "drop", label: say("Đổi màu", "Color") },
  DANCE: { art: "note", label: say("Nhảy múa", "Dance") },
};

// Viết gọn chương trình: "F L R" và { LOOP: 3, do: "F L" }. Mỗi khối có id riêng.
const SHORT = { F: "MOVE_FWD", L: "TURN_LEFT", R: "TURN_RIGHT", S: "SPELL", M: "MAGIC" };
let serial = 0;
export const makeBlock = (cmd, extra = {}) => ({ id: `b${++serial}`, cmd, ...(BLOCKS[cmd].times && { times: BLOCKS[cmd].times }), ...extra });
const code = (...parts) => parts.flatMap((p) => typeof p === "string" ? p.split(" ").map((c) => makeBlock(SHORT[c])) : [p]);
const loop = (times, ...body) => makeBlock("LOOP", { times, body: code(...body) });
const until = (...body) => makeBlock("UNTIL", { body: code(...body) });
const ifBlocked = (...body) => makeBlock("IF_BLOCKED", { body: code(...body) });

const WALK = ["MOVE_FWD", "TURN_LEFT", "TURN_RIGHT"];

// slots: số khối tối đa của chương trình chính; magicSlots: của sách phép.
// answer: một lời giải tốt; 3 sao khi dùng không nhiều khối hơn nó. broken: chương trình sai cho sẵn ở màn sửa lỗi.
export const CHAPTERS = [
  {
    id: "meadow", title: say("Trạm Khởi Hành", "Launch Planet"), idea: say("Thứ tự", "Order"),
    levels: [
      {
        title: say("Bước đầu tiên", "First steps"), task: say("Đưa mình tới ngôi sao nhé! Chụm vào mũi tên để thêm lệnh.", "Take me to the star! Pinch an arrow to add a command."),
        hint: say("Từ chỗ mình đứng tới ngôi sao cần mấy bước?", "How many steps from me to the star?"),
        maps: [[" * ", " . ", " . ", ".^."]], blocks: ["MOVE_FWD"], slots: 5, answer: { main: code("F F F") },
      },
      {
        title: say("Rẽ ở góc", "Round the corner"), task: say("Đường có khúc rẽ. Mình chỉ quay người, chưa bước đâu nhé!", "The path bends. When I turn, I don't step yet!"),
        hint: say("Khi mình đứng ở góc, ngôi sao ở bên nào của mình?", "When I stand at the corner, which side of me is the star on?"),
        maps: [["...*", ".#  ", "^.  "]], blocks: WALK, slots: 7, answer: { main: code("F F R F F F") },
      },
      {
        title: say("Nhặt tinh thể", "Grab the crystal"), task: say("Nhặt tinh thể trước, rồi mới tới ngôi sao.", "Pick up the crystal first, then go to the star."),
        hint: say("Đường tới sao gần lắm, nhưng tinh thể nằm ở phía nào?", "The star is close, but which way is the crystal?"),
        maps: [["*. ", "^g#"]], blocks: WALK, slots: 8, answer: { main: code("R F L F L F") },
      },
      {
        title: say("Đoàn tàu nhầm lệnh", "Mixed-up train"), task: say("Chương trình này sai một chỗ. Chạy thử rồi sửa giúp mình!", "This program has one mistake. Run it, then fix it!"),
        hint: say("Xem mình đi lệch từ bước nào. Bấm Bước để xem từng bước một.", "Watch where I first go wrong. Press Step to go one move at a time."),
        maps: [[".*.", ".#.", ".^."]], blocks: WALK, slots: 8, broken: { main: code("L F R F R F") }, answer: { main: code("L F R F F R F") },
      },
    ],
  },
  {
    id: "hill", title: say("Hành tinh Ốc Sên", "Snail Planet"), idea: say("Vòng lặp", "Loops"),
    levels: [
      {
        title: say("Đường dài", "The long road"), task: say("Xa quá! Ốc Lặp làm lại những gì nó cõng. Chụm vào số trên vỏ để đổi số lần.", "So far! The Loop Snail repeats what it carries. Pinch the number on its shell to change it."),
        hint: say("Ốc cõng một mũi tên. Phải lặp mấy lần thì tới?", "The snail carries one arrow. How many times should it repeat?"),
        maps: [["*", ".", ".", ".", ".", "^"]], blocks: ["MOVE_FWD", "LOOP"], slots: 3, answer: { main: [loop(5, "F")] },
      },
      {
        title: say("Bậc thang", "Stairs"), task: say("Cầu thang có gì giống nhau ở mỗi bậc nhỉ?", "What is the same about every stair?"),
        hint: say("Đi hết một bậc cần những lệnh nào? Cho ốc cõng cả nhóm đó.", "Which commands climb one stair? Let the snail carry the whole group."),
        maps: [["  .*", " .. ", "..  ", "^   "]], blocks: [...WALK, "LOOP"], slots: 6, answer: { main: [loop(3, "F R F L")] },
      },
      {
        title: say("Vòng quanh hồ", "Round the pond"), task: say("Nhặt đủ tinh thể ở các góc rồi về ngôi sao.", "Collect the crystal at each corner, then reach the star."),
        hint: say("Mỗi cạnh hồ đi giống hệt nhau, kể cả lúc rẽ.", "Every side is walked the same way, even the turn."),
        maps: [["g.g", ".#.", "^*g"]], blocks: [...WALK, "LOOP"], slots: 5, answer: { main: [loop(4, "F F R")] },
      },
      {
        title: say("Ốc đếm sai", "Snail lost count"), task: say("Ốc này vừa đếm sai, vừa quên một lệnh. Sửa giúp nó nhé!", "This snail miscounted and forgot a command. Help it!"),
        hint: say("Sau một vòng, mình có quay mặt về hướng lúc đầu không?", "After one round, am I facing the way I started?"),
        maps: [["*.  ", " .. ", "  ..", "   ^"]], blocks: [...WALK, "LOOP"], slots: 6, broken: { main: [loop(2, "F L F")] }, answer: { main: [loop(3, "F L F R")] },
      },
    ],
  },
  {
    id: "forest", title: say("Hành tinh Nấm", "Mushroom Planet"), idea: say("Nếu… thì…", "If… then…"),
    levels: [
      {
        title: say("Sao ở đâu đó", "Somewhere, a star"), task: say("Có hai con đường, dài ngắn khác nhau. Một chương trình phải đi được cả hai!", "Two paths, different lengths. One program must work on both!"),
        hint: say("Ốc Tìm Sao cứ lặp cho tới khi gặp ngôi sao.", "The Star Seeker keeps repeating until it finds the star."),
        maps: [["*", ".", ".", "^"], ["*", ".", ".", ".", ".", ".", "^"]], blocks: ["MOVE_FWD", "UNTIL"], slots: 3, answer: { main: [until("F")] },
      },
      {
        title: say("Góc rẽ bí mật", "The secret corner"), task: say("Chỗ rẽ mỗi nơi một khác. Cây nấm chỉ làm việc khi phía trước bị chặn.", "The corner keeps moving. The mushroom only works when the way ahead is blocked."),
        hint: say("Khi nào thì cần quay? Khi đường phía trước bị chặn!", "When should I turn? When the way ahead is blocked!"),
        maps: [["#   ", "...*", ".#  ", "^   "], ["#   ", ".*  ", ".   ", ".   ", "^   "]], blocks: [...WALK, "UNTIL", "IF_BLOCKED"], slots: 5, answer: { main: [until(ifBlocked("R"), "F")] },
      },
      {
        title: say("Phá pha lê", "Break the crystal wall"), task: say("Pha lê chặn đường! Phép sao phá được nó, nhưng nó nằm ở đâu?", "A crystal wall blocks the way! The star spell breaks it, but where will it be?"),
        hint: say("Chỉ dùng phép khi bị chặn, rồi đi tiếp như thường.", "Cast only when blocked, then keep walking."),
        maps: [["*", ".", "x", ".", "x", "^"], ["*", "x", "x", ".", ".", "^"]], blocks: ["MOVE_FWD", "SPELL", "UNTIL", "IF_BLOCKED"], slots: 5, answer: { main: [until(ifBlocked("S"), "F")] },
      },
      {
        title: say("Nấm chỉ sai đường", "Wrong-way mushroom"), task: say("Cây nấm này làm mình đi lòng vòng. Tìm khối sai nhé!", "This mushroom sends me round in circles. Find the wrong block!"),
        hint: say("Ở mỗi góc, đường đi tiếp nằm bên trái hay bên phải mình?", "At each corner, does the path go to my left or my right?"),
        maps: [["....", ".  .", ".* .", "   ^"], ["...", ". .", ". .", "* ^"]], blocks: [...WALK, "UNTIL", "IF_BLOCKED"], slots: 5, broken: { main: [until(ifBlocked("R"), "F")] }, answer: { main: [until(ifBlocked("L"), "F")] },
      },
    ],
  },
  {
    id: "night", title: say("Hành tinh Pha Lê", "Crystal Planet"), idea: say("Hàm", "Functions"),
    levels: [
      {
        title: say("Cuốn sách phép", "The spell book"), task: say("Viết một điệu bước vào sách, rồi gọi sách mỗi khi cần.", "Write a move into the book, then call the book whenever you need it."),
        hint: say("Khúc ngoặt nào xuất hiện ba lần? Viết khúc đó vào sách.", "Which zigzag appears three times? Write that into the book."),
        maps: [["*.  ", " .  ", " .  ", " .. ", "  . ", "  ..", "   ^"]], blocks: [...WALK, "MAGIC"], slots: 6, magicSlots: 4, answer: { main: code("M F M F F M"), magic: code("F L F R") },
      },
      {
        title: say("Ba bức tường", "Three walls"), task: say("Ba bức tường pha lê, một câu thần chú.", "Three crystal walls, one spell."),
        hint: say("Làm gì để vượt qua một bức tường? Sách nhớ hộ bạn việc đó.", "What gets me past one wall? Let the book remember it."),
        maps: [["  *", "  x", ".x.", "x  ", "^  "]], blocks: [...WALK, "SPELL", "MAGIC"], slots: 5, magicSlots: 3, answer: { main: code("M R M L M"), magic: code("S F F") },
      },
      {
        title: say("Ốc đọc sách", "The reading snail"), task: say("Ốc Lặp cũng biết gọi sách. Nhặt hết tinh thể nhé!", "The Loop Snail can call the book too. Get every crystal!"),
        hint: say("Một cạnh viết vào sách. Ốc lo phần lặp lại.", "One side goes in the book. The snail handles the repeating."),
        maps: [["g..g", "x  .", ".  x", "^*.g"]], blocks: [...WALK, "SPELL", "LOOP", "MAGIC"], slots: 4, magicSlots: 5, answer: { main: [loop(4, "M R")], magic: code("F S F F") },
      },
      {
        title: say("Trang sách rách", "The torn page"), task: say("Sách bị rách mất một lệnh. Sửa sách, đừng sửa chương trình!", "The book lost a command. Fix the book, not the program!"),
        hint: say("Đọc sách một lần rồi dừng. Mình đứng đúng chỗ, quay đúng hướng chưa?", "Read the book once and stop. Am I in the right spot, facing the right way?"),
        maps: [["  .*", " .x ", ".x  ", "^   "]], blocks: [...WALK, "SPELL", "LOOP", "MAGIC"], slots: 3, magicSlots: 6, broken: { main: [loop(3, "M")], magic: code("F R F L") }, answer: { main: [loop(3, "M")], magic: code("F R S F L") },
      },
    ],
  },
];

// Danh sách phẳng: khoá "chương-màn", ví dụ "2-3".
export const LEVELS = Object.fromEntries(CHAPTERS.flatMap((chapter, c) => chapter.levels.map((level, i) => {
  const key = `${c + 1}-${i + 1}`;
  return [key, { ...level, key, chapter, arenas: level.maps.map(parseMap), par: countBlocks(level.answer.main) + countBlocks(level.answer.magic ?? []) }];
})));

const ORDER = Object.keys(LEVELS);
export const nextLevel = (key) => ORDER[ORDER.indexOf(key) + 1] ?? null;

// Màn lấy từ đường link. "random" là hành tinh bí ẩn; không hợp lệ thì về màn 1-1.
export function levelFrom(value) {
  return value === "random" || Object.hasOwn(LEVELS, value ?? "") ? value : "1-1";
}

/* ---------- hành tinh bí ẩn ---------- */
function randomFrom(seed) { // mulberry32: cùng số thì ra cùng dãy
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function randomLevel(seed) {
  const random = randomFrom(seed), pick = (n) => Math.floor(random() * n);
  for (;;) {
    const w = 4 + pick(2), h = 4 + pick(2), grid = Array.from({ length: h }, () => Array(w).fill("."));
    for (const corner of [[0, 0], [0, w - 1], [h - 1, 0], [h - 1, w - 1]]) if (random() < 0.55) grid[corner[0]][corner[1]] = " ";
    const put = (ch) => { for (;;) { const r = pick(h), c = pick(w); if (grid[r][c] === ".") { grid[r][c] = ch; return; } } };
    put("^"); put("*"); put("g");
    if (random() < 0.5) put("g");
    for (let i = 0; i < 3 + pick(3); i++) put("#");
    const arena = parseMap(grid.map((r) => r.join("")));
    const path = solveFlat([arena], WALK, 12);
    if (!path || path.length < 7) continue;
    return {
      key: "random", chapter: { id: "mystery", title: say("Hành tinh Bí Ẩn", "Mystery Planet") }, title: say("Hành tinh Bí Ẩn", "Mystery Planet"),
      task: say("Hành tinh này mỗi lần một khác. Nhặt hết tinh thể rồi tới ngôi sao!", "This planet is new every time. Get the crystals, then the star!"),
      hint: say("Chia đường đi thành từng đoạn: tới tinh thể trước, rồi tới sao.", "Split the trip: crystals first, then the star."),
      arenas: [arena], blocks: [...WALK, "LOOP", "COLOR", "DANCE"], slots: 12, par: path.length, answer: { main: path.map((c) => makeBlock(c)) },
    };
  }
}
