// js/missions.js
// Dữ liệu màn chơi. Bản đồ vẽ bằng chữ, nhìn đúng như trên màn hình (hàng trên cùng là phía xa):
//   . ô trống   # đá   g tinh thể phải nhặt   x pha lê chặn đường   * ngôi sao
//   s ô tuyết   b ô chuông   o hạt sao, nhặt được thì số trên túi tăng một
//   1 tới 9: mây tới sau bấy nhiêu nhịp   ~ mây qua lại   G cửa   P nút mở cửa   n w u e: Bíp, quay mặt lên, trái, xuống, phải
//   ^ < v >  rồng đứng đó và quay mặt về hướng này     dấu cách: không có ô
import { cellKey, countBlocks } from "./programEngine.js";

const say = (vi, en) => ({ vi, en });
const DIR = { "^": 0, "<": 1, v: 2, ">": 3 }, PAL = { n: 0, w: 1, u: 2, e: 3 };

export function parseMap(rows) {
  const width = Math.max(...rows.map((r) => r.length)), arena = { tiles: new Set(), rocks: new Set(), crystals: new Set(), gems: new Set(), snow: new Set(), bells: new Set(), dust: new Set(), clouds: new Map(), gates: new Set(), plates: new Set(), goal: null, start: null, pal: null };
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === " ") return;
    const x = width - 1 - c, z = rows.length - 1 - r, key = cellKey(x, z); // +x nằm bên trái màn hình
    arena.tiles.add(key);
    if (ch === "#") arena.rocks.add(key);
    if (ch === "x") arena.crystals.add(key);
    if (ch === "g") arena.gems.add(key);
    if (ch === "s") arena.snow.add(key);
    if (ch === "b") arena.bells.add(key);
    if (ch === "o") arena.dust.add(key);
    if (ch === "*") arena.goal = key;
    if (/[1-9~]/.test(ch)) arena.clouds.set(key, Number(ch) || 0);
    if (ch === "G") arena.gates.add(key);
    if (ch === "P") arena.plates.add(key);
    if (ch in PAL) arena.pal = { x, z, dir: PAL[ch] };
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
  IF_SNOW: { art: "season", label: say("Nếu tuyết, không thì", "If snow, else") },
  BELL: { art: "bell", label: say("Khi chuông reo", "When the bell rings") }, // không nằm trên kệ, là đường ray riêng
  ADD: { art: "dust", label: say("Thêm 1", "Add 1") },
  BAG_LOOP: { art: "bagsnail", label: say("Ốc Đếm Túi", "Bag snail") },
  SPELL: { art: "wand", label: say("Phép sao", "Star spell") },
  MAGIC: { art: "book", label: say("Sách phép", "Spell book") },
  WAIT: { art: "hourglass", label: say("Chờ", "Wait"), times: 1 },
  WAIT_UNTIL: { art: "watch", label: say("Chờ thông đường", "Wait until clear") },
  SEND: { art: "mail", label: say("Nhắn Bíp", "Message Beep") },
  PAL: { art: "beep", label: say("Khi Bíp nhận tin", "When Beep gets it") }, // cũng là một đường ray riêng
  JUMP: { art: "leap", label: say("Nhảy xa", "Big jump") },
  MOVE_BACK: { art: "backward", label: say("Đi lùi", "Step back") },
  COLOR: { art: "drop", label: say("Đổi màu", "Color") },
  DANCE: { art: "note", label: say("Nhảy múa", "Dance") },
};

// Viết gọn chương trình: "F L R", "W3" là chờ ba nhịp, và { LOOP: 3, do: "F L" }. Mỗi khối có id riêng.
const SHORT = { F: "MOVE_FWD", L: "TURN_LEFT", R: "TURN_RIGHT", S: "SPELL", M: "MAGIC", A: "ADD", W: "WAIT", U: "WAIT_UNTIL", T: "SEND", J: "JUMP", B: "MOVE_BACK" };
let serial = 0;
export const makeBlock = (cmd, extra = {}) => ({ id: `b${++serial}`, cmd, ...(BLOCKS[cmd].times && { times: BLOCKS[cmd].times }), ...extra });
export const code = (...parts) => parts.flatMap((p) => typeof p === "string" ? p.split(" ").map((c) => makeBlock(SHORT[c[0]], c[1] ? { times: Number(c[1]) } : {})) : [p]);
export const loop = (times, ...body) => makeBlock("LOOP", { times, body: code(...body) });
export const until = (...body) => makeBlock("UNTIL", { body: code(...body) });
export const ifBlocked = (...body) => makeBlock("IF_BLOCKED", { body: code(...body) });
export const ifSnow = (yes, no) => makeBlock("IF_SNOW", { body: code(...[yes].flat()), other: code(...[no].flat()) });
export const bagLoop = (...body) => makeBlock("BAG_LOOP", { body: code(...body) });

export const WALK = ["MOVE_FWD", "TURN_LEFT", "TURN_RIGHT"];

// Mỗi màn dạy một ý nhỏ và có ba bước, đi từ dễ tới khó:
//   1. Làm quen: chỉ có ý mới, sân nhỏ.   2. Thử sức: bài chính.   3. Nhớ lại: trộn ý mới với những điều đã học ở màn trước.
// learn: câu ghi nhớ, hiện khi thắng màn và nằm lại trong sổ tay.
// Từng bước: slots là số khối tối đa của chương trình chính, magicSlots của sách phép, bellSlots của lời dặn cho chuông, palSlots của Bíp. answer: một lời giải tốt;
// 3 sao khi cả ba bước dùng không nhiều khối hơn nó. broken: phần cho sẵn, có thể là chương trình sai cần sửa, hoặc cuốn sách đã viết.
// straight: bước này dạy một lệnh mới, nên xếp thẳng hàng là đủ.
const F = "MOVE_FWD", LOOPS = [...WALK, "LOOP"], ASK = [...WALK, "UNTIL", "IF_BLOCKED"], TWO = [...WALK, "IF_SNOW"], COUNT = [...LOOPS, "SPELL", "IF_BLOCKED", "ADD", "BAG_LOOP"], BREAK = [F, "SPELL", "UNTIL", "IF_BLOCKED"], BOOK = [...WALK, "MAGIC"], CASTER = [...WALK, "SPELL", "LOOP", "MAGIC"];
export const STEPS = [say("Làm quen", "Warm up"), say("Thử sức", "Try it"), say("Nhớ lại", "Remember")];

export const CHAPTERS = [
  {
    id: "meadow", title: say("Trạm Khởi Hành", "Launch Planet"), idea: say("Thứ tự", "Order"), about: say("Lệnh nào đứng trước thì chạy trước", "The first command runs first"),
    levels: [
      {
        title: say("Bước đầu tiên", "First steps"), learn: say("Mỗi khối là một việc. Mình làm lần lượt từ trái sang phải.", "Each block is one job. I do them in order, left to right."),
        steps: [
          { task: say("Đưa mình tới ngôi sao nhé! Chụm vào mũi tên để thêm lệnh, rồi bấm Chạy.", "Take me to the star! Pinch the arrow to add a command, then press Run."), hint: say("Ngôi sao ở ngay trước mặt mình. Một mũi tên là một bước.", "The star is right in front of me. One arrow is one step."),
            maps: [[" * ", ".^."]], blocks: [F], slots: 3, answer: { main: code("F") } },
          { task: say("Ngôi sao ở xa hơn rồi. Đếm ô trước khi xếp nhé!", "The star is further away now. Count the tiles first!"), hint: say("Từ chỗ mình đứng tới ngôi sao cần mấy bước?", "How many steps from me to the star?"),
            maps: [[" * ", " . ", " . ", ".^."]], blocks: [F], slots: 5, answer: { main: code("F F F") } },
          { task: say("Lần này mình nhìn sang phải. Tiến là đi về phía mình đang nhìn đấy!", "Now I am looking to the right. Forward means the way I am looking!"), hint: say("Mình không cần quay. Đếm số ô ở trước mặt mình thôi.", "I don't need to turn. Just count the tiles in front of me."),
            maps: [[">...*"]], blocks: [F], slots: 6, answer: { main: code("F F F F") } },
        ],
      },
      {
        title: say("Rẽ ở góc", "Round the corner"), learn: say("Quay chỉ đổi hướng nhìn. Muốn đi thì phải thêm Tiến.", "Turning only changes where I look. To walk, add Forward."),
        steps: [
          { task: say("Ngôi sao ở bên phải mình. Quay trước, rồi mới đi!", "The star is on my right. Turn first, then walk!"), hint: say("Quay xong mình vẫn đứng nguyên một chỗ. Sau đó cần mấy bước?", "After turning I am still on the same tile. How many steps then?"),
            maps: [["^.*"]], blocks: WALK, slots: 5, answer: { main: code("R F F") } },
          { task: say("Đường có khúc rẽ. Mình chỉ quay người, chưa bước đâu nhé!", "The path bends. When I turn, I don't step yet!"), hint: say("Khi mình đứng ở góc, ngôi sao ở bên nào của mình?", "When I stand at the corner, which side of me is the star on?"),
            maps: [["...*", ".#  ", "^.  "]], blocks: WALK, slots: 7, answer: { main: code("F F R F F F") } },
          { task: say("Hai khúc rẽ, một bên phải, một bên trái. Đi chậm mà chắc nhé!", "Two corners, one right and one left. Slow and steady!"), hint: say("Tưởng tượng bạn đang đứng sau lưng mình rồi đi theo từng ô.", "Imagine you are standing right behind me, and follow each tile."),
            maps: [["  *", "...", "^  "]], blocks: WALK, slots: 8, answer: { main: code("F R F F L F") } },
        ],
      },
      {
        title: say("Nhặt tinh thể", "Grab the crystal"), learn: say("Đổi thứ tự các khối là đổi cả chuyến đi.", "Change the order of the blocks and the whole trip changes."),
        steps: [
          { task: say("Đi ngang qua tinh thể là nhặt được. Có tinh thể thì ngôi sao mới sáng!", "Walk over a crystal to pick it up. Then the star lights up!"), hint: say("Tinh thể nằm ngay trên đường tới ngôi sao.", "The crystal is right on the way to the star."),
            maps: [[" * ", " g ", ".^."]], blocks: WALK, slots: 4, answer: { main: code("F F") } },
          { task: say("Nhặt tinh thể trước, rồi mới tới ngôi sao.", "Pick up the crystal first, then go to the star."), hint: say("Đường tới sao gần lắm, nhưng tinh thể nằm ở phía nào?", "The star is close, but which way is the crystal?"),
            maps: [["*. ", "^g#"]], blocks: WALK, slots: 8, answer: { main: code("R F L F L F") } },
          { task: say("Tinh thể một bên, ngôi sao một bên. Mình phải quay ngược lại!", "Crystal on one side, star on the other. I have to turn all the way round!"), hint: say("Quay một lần được một góc. Quay ngược hẳn lại thì cần mấy lần?", "One turn is one corner. How many turns to face backwards?"),
            maps: [["*^g"]], blocks: WALK, slots: 8, answer: { main: code("R F R R F F") } },
        ],
      },
      {
        title: say("Đoàn tàu nhầm lệnh", "Mixed-up train"), learn: say("Sai thì chạy từng bước, tìm chỗ lệch đầu tiên rồi sửa.", "When it goes wrong, step through it and fix the first mistake."),
        steps: [
          { task: say("Chương trình này sai một khối. Chạy thử xem khối nào nhé!", "One block in this program is wrong. Run it and find out which!"), hint: say("Ở khúc rẽ, ngôi sao nằm bên phải hay bên trái mình?", "At the corner, is the star on my right or my left?"),
            maps: [[".*", "^."]], blocks: WALK, slots: 4, broken: { main: code("F L F") }, answer: { main: code("F R F") } },
          { task: say("Chương trình này thiếu một khối. Bấm Bước để xem mình đi lệch ở đâu!", "This program is missing one block. Press Step to see where I go wrong!"), hint: say("Xem mình đi lệch từ bước nào. Khối còn thiếu nằm ngay chỗ đó.", "Watch where I first go wrong. The missing block belongs right there."),
            maps: [[".*.", ".#.", ".^."]], blocks: WALK, slots: 8, broken: { main: code("L F R F R F") }, answer: { main: code("L F R F F R F") } },
          { task: say("Bài ôn của Trạm Khởi Hành: nhặt hai tinh thể rồi tới ngôi sao!", "Launch Planet review: get both crystals, then the star!"), hint: say("Chia đường thành ba đoạn thẳng. Xếp xong đoạn này hãy sang đoạn kia.", "Split the way into three straight parts. Finish one before the next."),
            maps: [["*.g", "  .", "^.g"]], blocks: WALK, slots: 10, answer: { main: code("R F F L F F L F F") } },
        ],
      },
    ],
  },
  {
    id: "hill", title: say("Hành tinh Ốc Sên", "Snail Planet"), idea: say("Vòng lặp", "Loops"), about: say("Việc giống nhau thì để ốc làm lại", "Let the snail repeat what is the same"),
    levels: [
      {
        title: say("Đường dài", "The long road"), learn: say("Việc nào làm đi làm lại thì giao cho vòng lặp.", "When you do the same thing again and again, use a loop."),
        steps: [
          { task: say("Ốc Lặp làm lại những gì nó cõng. Cho ốc cõng một mũi tên nhé!", "The Loop Snail repeats what it carries. Give it one arrow!"), hint: say("Chụm vào số trên vỏ ốc để đổi số lần. Tới ngôi sao cần mấy bước?", "Pinch the number on the shell to change it. How many steps to the star?"),
            maps: [["*", ".", ".", "^"]], blocks: [F, "LOOP"], slots: 2, answer: { main: [loop(3, "F")] } },
          { task: say("Xa quá! Nhưng vẫn chỉ cần một chú ốc và một mũi tên thôi.", "So far! But one snail and one arrow are still enough."), hint: say("Ốc cõng một mũi tên. Phải lặp mấy lần thì tới?", "The snail carries one arrow. How many times should it repeat?"),
            maps: [["*", ".", ".", ".", ".", "^"]], blocks: [F, "LOOP"], slots: 3, answer: { main: [loop(5, "F")] } },
          { task: say("Hai đoạn thẳng và một khúc rẽ. Mỗi đoạn một chú ốc!", "Two straight roads and a corner. One snail for each road!"), hint: say("Khúc rẽ chỉ có một lần, nên nó nằm giữa hai chú ốc.", "The corner happens only once, so it goes between the two snails."),
            maps: [["...*", ".   ", ".   ", ".   ", "^   "]], blocks: LOOPS, slots: 5, answer: { main: [loop(4, "F"), ...code("R"), loop(3, "F")] } },
        ],
      },
      {
        title: say("Bậc thang", "Stairs"), learn: say("Vòng lặp cõng được cả một nhóm khối, không chỉ một khối.", "A loop can carry a whole group of blocks, not just one."),
        steps: [
          { task: say("Ốc cõng được cả nhóm khối! Mỗi vòng: tiến, rồi quay.", "The snail can carry a group! Each round: step, then turn."), hint: say("Cho ốc cõng Tiến và Quay phải. Đi mấy cạnh thì tới sao?", "Let the snail carry Forward and Turn right. How many sides to the star?"),
            maps: [["gg", "^*"]], blocks: LOOPS, slots: 3, answer: { main: [loop(3, "F R")] } },
          { task: say("Cầu thang có gì giống nhau ở mỗi bậc nhỉ?", "What is the same about every stair?"), hint: say("Đi hết một bậc cần những lệnh nào? Cho ốc cõng cả nhóm đó.", "Which commands climb one stair? Let the snail carry the whole group."),
            maps: [["  .*", " .. ", "..  ", "^   "]], blocks: LOOPS, slots: 6, answer: { main: [loop(3, "F R F L")] } },
          { task: say("Hết cầu thang còn một đoạn thẳng. Ốc nào lo phần nào?", "After the stairs comes a straight road. Which snail does which part?"), hint: say("Chú ốc thứ nhất cõng một bậc thang. Chú thứ hai chỉ cõng mũi tên.", "The first snail carries one stair. The second carries just an arrow."),
            maps: [["  *", "  .", "  .", " ..", ".. ", "^  "]], blocks: LOOPS, slots: 8, answer: { main: [loop(2, "F R F L"), loop(3, "F")] } },
        ],
      },
      {
        title: say("Vòng quanh hồ", "Round the pond"), learn: say("Tìm đoạn giống nhau trước, rồi mới cho lặp.", "Find the part that repeats first, then loop it."),
        steps: [
          { task: say("Đi quanh ba cạnh hồ. Cạnh nào cũng giống nhau!", "Walk three sides of the pond. Every side is the same!"), hint: say("Đi hết một cạnh rồi quay. Đó là một vòng của ốc.", "Walk one side, then turn. That is one round for the snail."),
            maps: [["g.g", ".#.", "^ *"]], blocks: LOOPS, slots: 4, answer: { main: [loop(3, "F F R")] } },
          { task: say("Nhặt đủ tinh thể ở các góc rồi về ngôi sao.", "Collect the crystal at each corner, then reach the star."), hint: say("Mỗi cạnh hồ đi giống hệt nhau, kể cả lúc rẽ.", "Every side is walked the same way, even the turn."),
            maps: [["g.g", ".#.", "^*g"]], blocks: LOOPS, slots: 5, answer: { main: [loop(4, "F F R")] } },
          { task: say("Hồ này có cạnh ngắn, cạnh dài. Đi hết hai cạnh thì mọi thứ lặp lại!", "This pond has short and long sides. After two sides, it all repeats!"), hint: say("Cho ốc cõng cả hai cạnh: cạnh ngắn, rẽ, cạnh dài, rẽ.", "Let the snail carry both sides: short side, turn, long side, turn."),
            maps: [["g..g", ".##.", "^*.g"]], blocks: LOOPS, slots: 8, answer: { main: [loop(2, "F F R F F F R")] } },
        ],
      },
      {
        title: say("Ốc đếm sai", "Snail lost count"), learn: say("Vòng lặp sai thì xem hai chỗ: số lần, và những gì nó cõng.", "If a loop is wrong, check two things: the number and what it carries."),
        steps: [
          { task: say("Chú ốc này đếm sai. Đếm lại giúp nó nhé!", "This snail miscounted. Count again for it!"), hint: say("Đếm số ô từ mình tới ngôi sao, rồi đổi số trên vỏ.", "Count the tiles from me to the star, then change the number."),
            maps: [["*", ".", ".", ".", "^"]], blocks: [F, "LOOP"], slots: 3, broken: { main: [loop(2, "F")] }, answer: { main: [loop(4, "F")] } },
          { task: say("Ốc này vừa đếm sai, vừa quên một lệnh. Sửa giúp nó nhé!", "This snail miscounted and forgot a command. Help it!"), hint: say("Sau một vòng, mình có quay mặt về hướng lúc đầu không?", "After one round, am I facing the way I started?"),
            maps: [["*.  ", " .. ", "  ..", "   ^"]], blocks: LOOPS, slots: 6, broken: { main: [loop(2, "F L F")] }, answer: { main: [loop(3, "F L F R")] } },
          { task: say("Bài ôn của Hành tinh Ốc Sên: tìm đoạn giống nhau, rồi cho ốc cõng!", "Snail Planet review: find the part that repeats, then loop it!"), hint: say("Từ chỗ mình tới tinh thể thứ hai là một đoạn. Đoạn sau có giống vậy không?", "From me to the second crystal is one part. Is the next part the same?"),
            maps: [["  ..*", "  .  ", "g.g  ", ".    ", "^    "]], blocks: LOOPS, slots: 8, answer: { main: [loop(2, "F F R F F L")] } },
        ],
      },
    ],
  },
  {
    id: "forest", title: say("Hành tinh Nấm", "Mushroom Planet"), idea: say("Nếu… thì…", "If… then…"), about: say("Nhìn đường rồi mới quyết định", "Look first, then decide"),
    levels: [
      {
        title: say("Sao ở đâu đó", "Somewhere, a star"), learn: say("Không biết phải lặp mấy lần thì lặp cho tới khi xong.", "If you don't know how many times, repeat until it is done."),
        steps: [
          { task: say("Ốc Tìm Sao không cần đếm. Nó cứ lặp cho tới khi gặp ngôi sao!", "The Star Seeker doesn't count. It repeats until it finds the star!"), hint: say("Cho Ốc Tìm Sao cõng một mũi tên là đủ.", "Give the Star Seeker one arrow. That is enough."),
            maps: [["*", ".", ".", ".", ".", ".", "^"]], blocks: [F, "UNTIL"], slots: 2, answer: { main: [until("F")] } },
          { task: say("Có hai con đường, dài ngắn khác nhau. Một chương trình phải đi được cả hai!", "Two paths, different lengths. One program must work on both!"), hint: say("Ốc Tìm Sao cứ lặp cho tới khi gặp ngôi sao.", "The Star Seeker keeps repeating until it finds the star."),
            maps: [["*", ".", ".", "^"], ["*", ".", ".", ".", ".", ".", "^"]], blocks: [F, "UNTIL"], slots: 3, answer: { main: [until("F")] } },
          { task: say("Cầu thang quen thuộc đây rồi, nhưng không biết có mấy bậc!", "Our old friend the stairs, but nobody knows how many!"), hint: say("Nhớ một bậc thang gồm những khối nào không? Cho Ốc Tìm Sao cõng.", "Remember the blocks for one stair? Give them to the Star Seeker."),
            maps: [[" .*", ".. ", "^  "], ["  .*", " .. ", "..  ", "^   "]], blocks: [...WALK, "UNTIL"], slots: 6, answer: { main: [until("F R F L")] } },
        ],
      },
      {
        title: say("Góc rẽ bí mật", "The secret corner"), learn: say("Nếu… thì…: chỉ làm khi câu trả lời là có.", "If… then…: do it only when the answer is yes."),
        steps: [
          { task: say("Cây nấm hỏi: phía trước có bị chặn không? Có thì mới làm việc bên trong nấm.", "The mushroom asks: is the way blocked? Only then it does what's inside."), hint: say("Bị chặn thì quay phải, không thì cứ tiến. Để cả hai trong Ốc Tìm Sao.", "Blocked? Turn right. If not, go forward. Put both in the Star Seeker."),
            maps: [["....", ".  .", "^ *."]], blocks: ASK, slots: 5, answer: { main: [until(ifBlocked("R"), "F")] } },
          { task: say("Chỗ rẽ mỗi nơi một khác. Cây nấm chỉ làm việc khi phía trước bị chặn.", "The corner keeps moving. The mushroom only works when the way ahead is blocked."), hint: say("Khi nào thì cần quay? Khi đường phía trước bị chặn!", "When should I turn? When the way ahead is blocked!"),
            maps: [["#   ", "...*", ".#  ", "^   "], ["#   ", ".*  ", ".   ", ".   ", "^   "]], blocks: ASK, slots: 5, answer: { main: [until(ifBlocked("R"), "F")] } },
          { task: say("Đường cụt! Nhặt tinh thể rồi quay ngược lại tìm sao.", "A dead end! Get the crystal, then turn back to find the star."), hint: say("Quay ngược hẳn lại cần mấy lần quay? Cho hết vào cây nấm.", "How many turns to face backwards? Put them all in the mushroom."),
            maps: [["g.<..*"], ["g...<.*"]], blocks: ASK, slots: 6, answer: { main: [until(ifBlocked("R R"), "F")] } },
        ],
      },
      {
        title: say("Phá pha lê", "Break the crystal wall"), learn: say("Đặt câu hỏi trong vòng lặp thì vòng nào cũng được hỏi lại.", "Put a question inside a loop and it is asked again every round."),
        steps: [
          { task: say("Pha lê chặn đường! Đứng ngay trước nó rồi dùng Phép sao.", "A crystal wall! Stand right in front of it and use the Star spell."), hint: say("Phép chỉ phá pha lê, mình vẫn đứng yên. Phá xong nhớ tiến nhé.", "The spell breaks the wall but I stay put. Then remember to walk."),
            maps: [["*", "x", ".", "^"]], blocks: [F, "SPELL"], slots: 5, straight: true, answer: { main: code("F S F F") } },
          { task: say("Pha lê mỗi nơi một chỗ. Khi nào thì mới cần dùng phép?", "The walls are never in the same place. When do I need the spell?"), hint: say("Chỉ dùng phép khi bị chặn, rồi đi tiếp như thường.", "Cast only when blocked, then keep walking."),
            maps: [["*", ".", "x", ".", "x", "^"], ["*", "x", "x", ".", ".", "^"]], blocks: BREAK, slots: 5, answer: { main: [until(ifBlocked("S"), "F")] } },
          { task: say("Vừa có pha lê, vừa có khúc rẽ. Mình cần hỏi hai lần!", "Crystal walls and a corner too. I need to ask twice!"), hint: say("Bị chặn thì dùng phép. Vẫn còn bị chặn thì đó là khúc rẽ.", "Blocked? Cast. Still blocked? Then it must be the corner."),
            maps: [["..x*", "x   ", ".   ", "^   "], ["...x*", "x    ", "^    "]], blocks: [...WALK, "SPELL", "UNTIL", "IF_BLOCKED"], slots: 7, answer: { main: [until(ifBlocked("S"), ifBlocked("R"), "F")] } },
        ],
      },
      {
        title: say("Nấm chỉ sai đường", "Wrong-way mushroom"), learn: say("Thử trên nhiều con đường mới biết chương trình đúng thật.", "Test on more than one path to be sure a program really works."),
        steps: [
          { task: say("Gặp pha lê mà cứ húc đầu vào! Đổi khối bên trong cây nấm nhé.", "It keeps bumping the crystal! Change the block inside the mushroom."), hint: say("Khối nào phá được pha lê?", "Which block can break crystal?"),
            maps: [["*", "x", ".", "x", "^"]], blocks: BREAK, slots: 5, broken: { main: [until(ifBlocked("F"), "F")] }, answer: { main: [until(ifBlocked("S"), "F")] } },
          { task: say("Cây nấm này làm mình đi lòng vòng. Tìm khối sai nhé!", "This mushroom sends me round in circles. Find the wrong block!"), hint: say("Ở mỗi góc, đường đi tiếp nằm bên trái hay bên phải mình?", "At each corner, does the path go to my left or my right?"),
            maps: [["....", ".  .", ".* .", "   ^"], ["...", ". .", ". .", "* ^"]], blocks: ASK, slots: 5, broken: { main: [until(ifBlocked("R"), "F")] }, answer: { main: [until(ifBlocked("L"), "F")] } },
          { task: say("Bài ôn của Hành tinh Nấm: cầu thang luôn có hai bậc, đoạn sau lúc dài lúc ngắn!", "Mushroom Planet review: always two stairs, then a road that keeps changing!"), hint: say("Biết trước số lần thì dùng Ốc Lặp. Không biết thì dùng Ốc Tìm Sao.", "Know how many? Use the Loop Snail. Don't know? Use the Star Seeker."),
            maps: [["  *", "  .", " ..", ".. ", "^  "], ["  *", "  .", "  .", " ..", ".. ", "^  "]], blocks: [...WALK, "LOOP", "UNTIL"], slots: 8, answer: { main: [loop(2, "F R F L"), until("F")] } },
        ],
      },
    ],
  },
  {
    id: "season", title: say("Hành tinh Hai Mùa", "Two-Season Planet"), idea: say("Nếu… không thì…", "If… else…"), about: say("Mỗi ô đúng một việc: việc này hoặc việc kia", "One job per tile: this one or that one"),
    levels: [
      {
        title: say("Tuyết hay hoa", "Snow or flowers"), learn: say("Nếu… không thì…: lúc nào cũng có đúng một việc được làm.", "If… else…: exactly one of the two jobs is always done."),
        steps: [
          { task: say("Ô trước mặt lúc là tuyết, lúc thì không. Tuyết thì quay trái, không thì quay phải!", "The tile ahead may be snow or not. On snow turn left, else turn right!"), hint: say("Ngăn bông tuyết để Quay trái, ngăn bông hoa để Quay phải.", "Turn left goes on the snowflake side, Turn right on the flower side."),
            maps: [["*s ", " ^ "], [" .*", " ^ "]], blocks: TWO, slots: 5, answer: { main: code("F", ifSnow("L", "R"), "F") } },
          { task: say("Đi xa hơn một chút. Tới ngã rẽ, mình nhìn xuống ô dưới chân rồi mới quyết định!", "A little further. At the junction I look at the tile under my feet, then decide!"), hint: say("Trước ngã rẽ có mấy bước? Sau ngã rẽ có mấy bước?", "How many steps before the junction? How many after it?"),
            maps: [["*.s  ", "  .  ", "  ^  "], ["  ..*", "  .  ", "  ^  "]], blocks: TWO, slots: 8, answer: { main: code("F F", ifSnow("L", "R"), "F F") } },
          { task: say("Ô nào cũng rẽ! Cho Ốc Tìm Sao cõng câu hỏi để ô nào cũng được hỏi lại.", "Every tile is a turn! Let the Star Seeker carry the question and ask it each time."), hint: say("Mỗi vòng: tiến một bước, rồi hỏi xem mình đang đứng trên gì.", "Each round: take one step, then ask what I am standing on."),
            maps: [["*s ", " .s", "  ^"], ["  *", " .s", ".s ", "^  "]], blocks: [...TWO, "UNTIL"], slots: 6, answer: { main: [until("F", ifSnow("L", "R"))] } },
        ],
      },
      {
        title: say("Hai việc khác nhau", "Two different jobs"), learn: say("Mỗi ngăn giữ một việc. Chỉ ngăn đúng với câu trả lời mới chạy.", "Each side holds a job. Only the side that matches the answer runs."),
        steps: [
          { task: say("Đứng trên tuyết thì trước mặt là pha lê. Không thì ngôi sao ở bên trái!", "On snow there is a crystal wall ahead. Otherwise the star is on the left!"), hint: say("Ngăn tuyết: phá pha lê. Ngăn hoa: quay. Sau đó cả hai đều đi tiếp hai bước.", "Snow side: break the wall. Flower side: turn. Then both walk two steps."),
            maps: [["*", "x", "s", "^"], ["*..", "  ^"]], blocks: [...TWO, "SPELL"], slots: 6, answer: { main: code("F", ifSnow("S", "L"), "F F") } },
          { task: say("Ô tuyết nào cũng có pha lê phía trước. Ô khác thì đều rẽ phải!", "Every snow tile has a wall ahead. Every other tile is a right turn!"), hint: say("Tiến một bước rồi hỏi. Ốc Tìm Sao lo phần lặp lại.", "Take one step, then ask. The Star Seeker does the repeating."),
            maps: [["xsx", "s *", "^  "], [".sx", "^ *"]], blocks: [...TWO, "SPELL", "UNTIL"], slots: 6, answer: { main: [until("F", ifSnow("S", "R"))] } },
          { task: say("Ba đoạn đường, đoạn nào cũng hai bước. Cuối mỗi đoạn có một ô chỉ đường!", "Three roads, two steps each. At the end of each one a tile shows the way!"), hint: say("Biết trước có ba đoạn thì dùng Ốc Lặp. Mỗi đoạn gồm những gì?", "You know there are three roads, so use the Loop Snail. What is in each one?"),
            maps: [["*  ", ".  ", "..s", "  .", "  ^"], ["  *", "  .", "..s", ".  ", "^  "]], blocks: [...TWO, "LOOP"], slots: 7, answer: { main: [loop(3, "F F", ifSnow("L", "R"))] } },
        ],
      },
      {
        title: say("Mỗi ngăn một nhóm", "A group on each side"), learn: say("Ngăn nào cũng chứa được cả một nhóm khối.", "Either side can hold a whole group of blocks."),
        steps: [
          { task: say("Gặp tuyết thì sao ở gần, bên trái. Không thì sao ở xa hơn, bên phải!", "On snow the star is near, on the left. Otherwise it is further, on the right!"), hint: say("Ngăn tuyết cần quay rồi đi một bước. Ngăn hoa thì đi mấy bước?", "The snow side turns and takes one step. How many for the flower side?"),
            maps: [["*s..", " ^  "], ["...*", " ^  "]], blocks: TWO, slots: 7, answer: { main: code("F", ifSnow(["L F"], ["R F F"])) } },
          { task: say("Tuyết là chỗ phải lách sang trái một ô. Còn lại thì cứ đi thẳng!", "Snow means: sidestep one tile to the left. Otherwise, just walk on!"), hint: say("Lách sang trái: quay trái, tiến, rồi quay lại hướng cũ.", "To sidestep: turn left, step, then turn back the way you were."),
            maps: [["*  ", ".  ", ".s ", " . ", " .s", "  ^"], ["* ", ".s", " .", " ^"]], blocks: [...TWO, "UNTIL"], slots: 7, answer: { main: [until(ifSnow("L F R", "F"))] } },
          { task: say("Tuyết thì phá pha lê rồi đi qua. Không thì rẽ phải và bước tới!", "On snow, break the wall and walk through. Otherwise turn right and step!"), hint: say("Đi qua một bức tường: phá, rồi bước mấy bước?", "To pass a wall: break it, then how many steps?"),
            maps: [["^sx.", "   s", "   x", "   *"], ["^.", " s", " x", "*."]], blocks: [...TWO, "SPELL", "UNTIL"], slots: 8, answer: { main: [until(ifSnow("S F F", "R F"))] } },
        ],
      },
      {
        title: say("Nhầm ngăn", "The wrong side"), learn: say("Sửa “nếu… không thì…” thì phải thử cả hai trường hợp.", "To fix an “if… else…”, test both cases."),
        steps: [
          { task: say("Bông và Mầm đứng nhầm ngăn rồi! Đổi chỗ lại cho đúng nhé.", "Puff and Sprout are on the wrong sides! Swap them back."), hint: say("Trên tuyết, ngôi sao ở bên trái hay bên phải mình?", "On snow, is the star on my left or my right?"),
            maps: [["*.s  ", "  ^  "], ["  ..*", "  ^  "]], blocks: TWO, slots: 6, broken: { main: code("F", ifSnow("R", "L"), "F F") }, answer: { main: code("F", ifSnow("L", "R"), "F F") } },
          { task: say("Một ngăn đúng, một ngăn sai. Chạy cả hai con đường để biết ngăn nào!", "One side is right, one is wrong. Run both paths to find out which!"), hint: say("Khi đứng trên ô không có tuyết, đường đi tiếp nằm ở bên nào?", "On a tile with no snow, which way does the path go?"),
            maps: [["xs.", "s *", "^  "], ["..", "^*"]], blocks: [...TWO, "SPELL", "UNTIL"], slots: 6, broken: { main: [until("F", ifSnow("S", "L"))] }, answer: { main: [until("F", ifSnow("S", "R"))] } },
          { task: say("Bài ôn của Hành tinh Hai Mùa: nhặt tinh thể, xem ô chỉ đường, đi tới sao!", "Two-Season review: get the crystals, read the tiles, reach the star!"), hint: say("Các đoạn đường dài bằng nhau, nhưng số đoạn thì không biết trước.", "All the roads are the same length, but nobody knows how many there are."),
            maps: [["*  ", "g  ", "..s", "  g", "  ^"], ["  .g*", "  .  ", ".gs  ", ".    ", "^    "]], blocks: [...TWO, "LOOP", "UNTIL"], slots: 8, answer: { main: [until("F F", ifSnow("L", "R"))] } },
        ],
      },
    ],
  },
  {
    id: "bell", title: say("Hành tinh Chuông", "Bell Planet"), idea: say("Sự kiện", "Events"), about: say("Dặn trước, chuông reo thì mới làm", "Say it first, do it when the bell rings"),
    levels: [
      {
        title: say("Reng! Rẽ thôi", "Ding! Time to turn"), learn: say("Sự kiện: dặn trước việc phải làm, chuông reo thì mới chạy.", "Event: say what to do beforehand. It runs when the bell rings."),
        steps: [
          { task: say("Đường đi đã xếp sẵn. Hãy dặn mình phải làm gì mỗi khi giẫm lên chuông!", "The walk is ready. Now tell me what to do whenever I step on a bell!"), hint: say("Chụm vào hàng có hình chuông rồi thêm một khối. Tới chuông thì rẽ bên nào?", "Pinch the row with the bell, then add one block. Which way at the bell?"),
            maps: [["b.*", ".  ", "^  "]], blocks: WALK, slots: 4, bellSlots: 2, broken: { main: code("F F F F") }, answer: { main: code("F F F F"), bell: code("R") } },
          { task: say("Chuông mỗi nơi một chỗ, nhưng chỉ cần dặn một lần là đủ!", "The bell keeps moving, but telling me once is enough!"), hint: say("Chương trình chính chỉ lo tiến. Việc rẽ để chuông lo.", "The main program only walks. The bell takes care of the turn."),
            maps: [["*.b", "  .", "  .", "  ^"], ["*...b", "    ^"]], blocks: WALK, slots: 5, bellSlots: 2, answer: { main: code("F F F F F"), bell: code("L") } },
          { task: say("Nhiều chuông quá! Ốc Tìm Sao lo đi, còn chuông lo rẽ.", "So many bells! The Star Seeker walks, the bells do the turning."), hint: say("Chuông reo bao nhiêu lần thì lời dặn chạy bấy nhiêu lần.", "However many times it rings, that is how many times your orders run."),
            maps: [["b.b", ". *", "^  "], ["b..b", "^  .", "*..b"]], blocks: [...WALK, "UNTIL"], slots: 3, bellSlots: 2, answer: { main: [until("F")], bell: code("R") } },
        ],
      },
      {
        title: say("Dặn trước", "Say it beforehand"), learn: say("Lời dặn cho chuông có thể là cả một nhóm khối.", "What a bell starts can be a whole group of blocks."),
        steps: [
          { task: say("Trước mỗi bức tường pha lê có một cái chuông. Dặn mình đọc phép nhé!", "There is a bell before every crystal wall. Tell me to cast the spell!"), hint: say("Mình không cần nhìn tường. Cứ nghe chuông là đọc phép.", "I don't need to look for walls. When I hear the bell, I cast."),
            maps: [["*", "x", "b", "x", "b", "^"]], blocks: [F, "SPELL", "UNTIL"], slots: 2, bellSlots: 2, answer: { main: [until("F")], bell: code("S") } },
          { task: say("Chuông reo thì lách sang trái một ô, rồi đi tiếp hướng cũ!", "When it rings, sidestep one tile to the left, then walk on as before!"), hint: say("Lách sang trái cần ba khối. Nhớ quay lại hướng cũ nhé!", "A sidestep takes three blocks. Remember to face the old way again!"),
            maps: [["* ", ". ", ".b", " .", " ^"], ["*  ", ".  ", ".b ", " .b", "  ^"]], blocks: [...WALK, "UNTIL"], slots: 3, bellSlots: 4, answer: { main: [until("F")], bell: code("L F R") } },
          { task: say("Lại đi quanh hồ! Ốc Lặp lo cạnh hồ, chuông lo pha lê.", "Round the pond again! The Loop Snail does the sides, the bells do the walls."), hint: say("Quên pha lê đi. Nếu không có tường thì đi quanh hồ thế nào?", "Forget the walls. How would you walk round the pond without them?"),
            maps: [["x.g", "b#b", "^*x"]], blocks: [...WALK, "SPELL", "LOOP"], slots: 4, bellSlots: 2, answer: { main: [loop(4, "F F R")], bell: code("S") } },
        ],
      },
      {
        title: say("Hỏi và nghe", "Ask and listen"), learn: say("Câu hỏi thì mình tự hỏi. Chuông thì tự gọi mình.", "A question is something I ask. A bell calls me by itself."),
        steps: [
          { task: say("Cây nấm đã lo các khúc rẽ. Còn pha lê thì dặn chuông giúp nhé!", "The mushroom handles the corners. Let the bell handle the crystal!"), hint: say("Chuông reo ngay trước pha lê. Lúc đó cần khối nào?", "The bell rings right before the crystal. Which block do I need then?"),
            maps: [["...", "x *", "b  ", "^  "]], blocks: [...ASK, "SPELL"], slots: 5, bellSlots: 2, broken: { main: [until(ifBlocked("R"), "F")] }, answer: { main: [until(ifBlocked("R"), "F")], bell: code("S") } },
          { task: say("Giờ tự xếp cả hai: câu hỏi cho khúc rẽ, lời dặn cho pha lê!", "Now build both: a question for the corners, orders for the crystals!"), hint: say("Bị chặn thì rẽ phải, không thì tiến. Chuông reo thì đọc phép.", "Blocked? Turn right, then step. When the bell rings, cast the spell."),
            maps: [["xbx*", "b   ", "^   "], ["...", "b .", "^ b", "  x", "  *"]], blocks: [...ASK, "SPELL"], slots: 5, bellSlots: 2, answer: { main: [until(ifBlocked("R"), "F")], bell: code("S") } },
          { task: say("Ô tuyết, pha lê và chuông cùng một lúc! Chia việc ra là dễ ngay.", "Snow tiles, crystals and bells all at once! Split the work and it gets easy."), hint: say("Đoạn nào cũng hai bước rồi xem ô chỉ đường. Pha lê thì để chuông lo.", "Every road is two steps, then read the tile. Leave the crystals to the bell."),
            maps: [["x.g", "b#b", "^*x"], ["*  ", ".  ", "xbs", "  .", "  ^"]], blocks: [...TWO, "SPELL", "UNTIL"], slots: 6, bellSlots: 2, answer: { main: [until("F F", ifSnow("L", "R"))], bell: code("S") } },
        ],
      },
      {
        title: say("Chuông bị dặn nhầm", "The mixed-up bells"), learn: say("Chuông reo mà làm sai thì sửa lời dặn, đừng sửa đường đi.", "If a bell does the wrong thing, fix its orders, not the walk."),
        steps: [
          { task: say("Chuông reo là mình chạy sai hướng! Sửa lời dặn cho chuông nhé.", "When the bell rings I run the wrong way! Fix the bell's orders."), hint: say("Ở mỗi chuông, đường đi tiếp nằm bên trái hay bên phải mình?", "At each bell, does the path go to my left or my right?"),
            maps: [["b..b", "^  *"]], blocks: [...WALK, "UNTIL"], slots: 3, bellSlots: 2, broken: { main: [until("F")], bell: code("L") }, answer: { main: [until("F")], bell: code("R") } },
          { task: say("Việc của chuông bị để nhầm vào chương trình chính. Dọn lại giúp nhé!", "The bell's job was put in the main program by mistake. Move it!"), hint: say("Bước nào mình cũng rẽ, trong khi chỉ được rẽ lúc chuông reo.", "I turn after every step, but I should only turn when the bell rings."),
            maps: [["b.b", ". .", "^ *"]], blocks: [...WALK, "UNTIL"], slots: 3, bellSlots: 2, broken: { main: [until("F R")] }, answer: { main: [until("F")], bell: code("R") } },
          { task: say("Bài ôn của Hành tinh Chuông: bậc thang dài, tinh thể, pha lê và chuông!", "Bell Planet review: long stairs, crystals, walls and bells!"), hint: say("Một bậc thang: hai bước, rẽ phải, hai bước, rẽ trái.", "One stair: two steps, turn right, two steps, turn left."),
            maps: [["  .g*", "  g  ", "xbx  ", "b    ", "^    "]], blocks: [...WALK, "SPELL", "LOOP"], slots: 8, bellSlots: 2, answer: { main: [loop(2, "F F R F F L")], bell: code("S") } },
        ],
      },
    ],
  },
  {
    id: "ring", title: say("Hành tinh Vành Đai", "Ring Planet"), idea: say("Lặp trong lặp", "Nested loops"), about: say("Vòng nhỏ quay trong vòng to", "Small loops inside big loops"),
    levels: [
      {
        title: say("Ốc cõng ốc", "A snail on a snail"), learn: say("Ốc nhỏ đi hết các vòng của nó thì ốc to mới xong một vòng.", "The small snail does all its rounds before the big one finishes one."),
        steps: [
          { task: say("Một cạnh hồ đã xếp sẵn. Lấy thêm một chú ốc to để cõng tất cả!", "One side of the pond is ready. Add a big snail to carry it all!"), hint: say("Kéo ốc nhỏ và khối rẽ vào trong ốc to. Phải đi mấy cạnh?", "Drag the small snail and the turn into the big snail. How many sides?"),
            maps: [["g..g", ".##.", ".##.", "^  *"]], blocks: LOOPS, slots: 4, broken: { main: [loop(3, "F"), ...code("R")] }, answer: { main: [loop(3, loop(3, "F"), "R")] } },
          { task: say("Đi trọn một vòng hồ, nhặt đủ tinh thể ở các góc!", "Go all the way round the pond and get the crystal at every corner!"), hint: say("Ốc nhỏ đi hết một cạnh. Ốc to cõng ốc nhỏ và khúc rẽ.", "The small snail walks one side. The big one carries it, plus the turn."),
            maps: [["g..g", ".##.", ".##.", "^*.g"]], blocks: LOOPS, slots: 4, answer: { main: [loop(4, loop(3, "F"), "R")] } },
          { task: say("Cạnh nào cũng ba bước, nhưng không biết có mấy cạnh. Ốc nào cõng ốc nào?", "Every side is three steps, but how many sides? Which snail carries which?"), hint: say("Biết số lần thì dùng Ốc Lặp, không biết thì dùng Ốc Tìm Sao.", "Know the number? Loop Snail. Don't know it? Star Seeker."),
            maps: [["...*", ".   ", ".   ", "^   "], ["....", ".  .", ".  .", "^  *"]], blocks: [...LOOPS, "UNTIL"], slots: 4, answer: { main: [until(loop(3, "F"), "R")] } },
        ],
      },
      {
        title: say("Bậc thang dài", "Long stairs"), learn: say("Tìm chỗ lặp nhỏ trước, rồi mới tìm chỗ lặp to.", "Find the small repeat first, then look for the big one."),
        steps: [
          { task: say("Bậc thang này cao tận ba ô! Việc leo giao cho ốc nhỏ.", "These stairs are three tiles high! Leave the climbing to a small snail."), hint: say("Một bậc: leo ba ô, rẽ phải, tiến một ô, rẽ trái.", "One stair: climb three, turn right, one step, turn left."),
            maps: [[" .*", " . ", " . ", ".. ", ".  ", ".  ", "^  "]], blocks: LOOPS, slots: 6, answer: { main: [loop(2, loop(3, "F"), "R F L")] } },
          { task: say("Bậc thang này thấp mà dài. Lần này ốc nhỏ đứng ở đâu?", "These stairs are low but long. Where does the small snail go this time?"), hint: say("Đoạn nào có ba bước giống nhau? Chỗ đó cần ốc nhỏ.", "Which part has three steps the same? That is where the small snail goes."),
            maps: [["   ...*", "....   ", "^      "]], blocks: LOOPS, slots: 6, answer: { main: [loop(2, "F R", loop(3, "F"), "L")] } },
          { task: say("Bậc thang khổng lồ, vừa cao vừa dài! Trong ốc to có mấy ốc nhỏ?", "Giant stairs, high and long! How many small snails go in the big one?"), hint: say("Đoạn leo lên cần một ốc nhỏ, đoạn đi ngang cần một ốc nhỏ nữa.", "Going up needs one small snail, going across needs another."),
            maps: [["   ...*", "   .   ", "   .   ", "....   ", ".      ", ".      ", "^      "]], blocks: LOOPS, slots: 8, answer: { main: [loop(2, loop(3, "F"), "R", loop(3, "F"), "L")] } },
        ],
      },
      {
        title: say("Dệt thảm sao", "The star carpet"), learn: say("Vòng nhỏ đi hết một hàng, vòng to đưa mình sang hàng mới.", "The small loop does one row. The big loop moves on to a new row."),
        steps: [
          { task: say("Tấm thảm có hai hàng. Đi hết một hàng, vòng xuống, rồi đi hàng kia!", "The carpet has two rows. Do one row, turn down, then do the other!"), hint: say("Hết một hàng: rẽ phải, tiến, rẽ phải. Hàng kia có đi y như vậy không?", "At the end of a row: right, step, right. Is the other row just the same?"),
            maps: [[">ggg", "*ggg"]], blocks: LOOPS, slots: 6, answer: { main: [loop(2, loop(3, "F"), "R F R")] } },
          { task: say("Thảm bốn hàng! Hàng đi sang phải đã xong, giờ xếp thêm hàng đi về.", "Four rows! The row going right is done. Now add the row coming back."), hint: say("Hàng đi về cũng ba bước, nhưng cuối hàng phải rẽ trái, tiến, rẽ trái.", "The row back is three steps too, but it ends with left, step, left."),
            maps: [[">ggg", "gggg", "gggg", "*ggg"]], blocks: LOOPS, slots: 11, broken: { main: [loop(2, loop(3, "F"), "R F R")] }, answer: { main: [loop(2, loop(3, "F"), "R F R", loop(3, "F"), "L F L")] } },
          { task: say("Ba tia sáng! Đi ra đầu tia, quay về giữa, rồi sang tia kế tiếp.", "Three rays of light! Walk out, come back to the middle, then do the next one."), hint: say("Một tia: ba bước ra, quay ngược lại, ba bước về, rồi rẽ phải.", "One ray: three steps out, turn right round, three steps back, turn right."),
            maps: [["   g", "   .", "   .", "g..^", "   .", "   .", "   *"]], blocks: LOOPS, slots: 9, answer: { main: [loop(3, loop(3, "F"), "R R", loop(3, "F"), "R")] } },
        ],
      },
      {
        title: say("Đồng hồ chạy sai", "The wrong clock"), learn: say("Sai ở vòng nhỏ hay vòng to? Xem hết một vòng to là biết.", "Small loop or big loop? Watch one big round and you will know."),
        steps: [
          { task: say("Đồng hồ sai một con số. Số trên ốc to hay số trên ốc nhỏ?", "One number on the clock is wrong. Is it the big snail or the small one?"), hint: say("Một cạnh có mấy bước? Ốc nào lo việc đi hết một cạnh?", "How many steps on one side? Which snail walks a side?"),
            maps: [["g...g", ".###.", ".###.", ".###.", "^*..g"]], blocks: LOOPS, slots: 4, broken: { main: [loop(4, loop(2, "F"), "R")] }, answer: { main: [loop(4, loop(4, "F"), "R")] } },
          { task: say("Khối rẽ chui nhầm vào ốc nhỏ rồi. Đưa nó về đúng chỗ nhé!", "The turn crawled into the small snail by mistake. Put it where it belongs!"), hint: say("Mỗi bước rẽ một lần, hay hết một cạnh mới rẽ?", "Do I turn after every step, or only at the end of a side?"),
            maps: [["g..g", ".##.", ".##.", "g.*^"]], blocks: LOOPS, slots: 4, broken: { main: [loop(4, loop(3, "F L"))] }, answer: { main: [loop(4, loop(3, "F"), "L")] } },
          { task: say("Bài ôn của Hành tinh Vành Đai: đoạn nào cũng ba bước, cuối đoạn có ô chỉ đường!", "Ring Planet review: every road is three steps, then a tile shows the way!"), hint: say("Ốc nhỏ đi ba bước. Nấm hai mùa xem ô. Ai lặp lại cả hai việc đó?", "A small snail walks three. The mushroom reads the tile. Who repeats both?"),
            maps: [["*   ", ".   ", ".   ", "...s", "   .", "   .", "   ^"], ["...*", ".   ", ".   ", "^   "]], blocks: [...TWO, "LOOP", "UNTIL"], slots: 6, answer: { main: [until(loop(3, "F"), ifSnow("L", "R"))] } },
        ],
      },
    ],
  },
  {
    id: "night", title: say("Hành tinh Pha Lê", "Crystal Planet"), idea: say("Hàm", "Functions"), about: say("Viết một lần, gọi nhiều lần", "Write it once, call it many times"),
    levels: [
      {
        title: say("Cuốn sách phép", "The spell book"), learn: say("Hàm là một nhóm khối có tên. Viết một lần, gọi nhiều lần.", "A function is a group of blocks with a name. Write once, call often."),
        steps: [
          { task: say("Sách nhớ hộ mình. Viết ba bước vào sách, rồi gọi sách hai lần!", "The book remembers for me. Write three steps in it, then call it twice!"), hint: say("Khối Sách phép là lời gọi. Giữa hai lần gọi có một khúc rẽ.", "The Spell book block is the call. Between the two calls there is a corner."),
            maps: [["...*", ".   ", ".   ", "^   "]], blocks: BOOK, slots: 3, magicSlots: 3, answer: { main: code("M R M"), magic: code("F F F") } },
          { task: say("Viết một điệu bước vào sách, rồi gọi sách mỗi khi cần.", "Write a move into the book, then call the book whenever you need it."), hint: say("Khúc ngoặt nào xuất hiện ba lần? Viết khúc đó vào sách.", "Which zigzag appears three times? Write that into the book."),
            maps: [["*.  ", " .  ", " .  ", " .. ", "  . ", "  ..", "   ^"]], blocks: BOOK, slots: 6, magicSlots: 4, answer: { main: code("M F M F F M"), magic: code("F L F R") } },
          { task: say("Ba khúc rẽ giống hệt nhau. Viết một khúc vào sách nhé!", "Three corners, all the same. Write one corner in the book!"), hint: say("Một khúc rẽ là: tiến, quay, rồi tiến. Giữa các khúc rẽ có gì?", "A corner is: step, turn, step. What comes between the corners?"),
            maps: [["....", "^  .", "   .", "  *."]], blocks: BOOK, slots: 6, magicSlots: 3, answer: { main: code("M F M F M"), magic: code("F R F") } },
        ],
      },
      {
        title: say("Ba bức tường", "Three walls"), learn: say("Muốn dùng một hàm, chỉ cần biết nó làm được việc gì.", "To use a function, you only need to know what it does."),
        steps: [
          { task: say("Hai bức tường, làm hai lần y như nhau. Sách nhớ giúp mình nhé!", "Two walls, the same thing twice. Let the book remember it!"), hint: say("Qua một bức tường: phá, rồi bước mấy bước?", "To pass one wall: break it, then how many steps?"),
            maps: [["*", "x", ".", "x", "^"]], blocks: [F, "SPELL", "MAGIC"], slots: 3, magicSlots: 3, answer: { main: code("M M"), magic: code("S F F") } },
          { task: say("Ba bức tường pha lê, một câu thần chú.", "Three crystal walls, one spell."), hint: say("Làm gì để vượt qua một bức tường? Sách nhớ hộ bạn việc đó.", "What gets me past one wall? Let the book remember it."),
            maps: [["  *", "  x", ".x.", "x  ", "^  "]], blocks: [...WALK, "SPELL", "MAGIC"], slots: 5, magicSlots: 3, answer: { main: code("M R M L M"), magic: code("S F F") } },
          { task: say("Sách đã viết sẵn rồi. Đọc xem sách làm gì, rồi chỉ việc gọi thôi!", "This book is already written. Read what it does, then just call it!"), hint: say("Gọi sách một lần thì mình đứng ở đâu, nhìn về phía nào?", "After one call, where am I standing and which way do I look?"),
            maps: [["gxg", "x#x", "* ^"]], blocks: [...WALK, "SPELL", "MAGIC"], slots: 3, magicSlots: 4, broken: { magic: code("S F F L") }, answer: { main: code("M M M"), magic: code("S F F L") } },
        ],
      },
      {
        title: say("Ốc đọc sách", "The reading snail"), learn: say("Vòng lặp và hàm ghép được với nhau, chương trình sẽ rất gọn.", "Loops and functions work together to keep programs short."),
        steps: [
          { task: say("Lại là cầu thang! Viết một bậc vào sách, rồi cho ốc gọi sách.", "Stairs again! Write one stair in the book, then let the snail call it."), hint: say("Ốc chỉ cần cõng một khối: Sách phép.", "The snail needs to carry just one block: the Spell book."),
            maps: [["  .*", " .. ", "..  ", "^   "]], blocks: [...WALK, "LOOP", "MAGIC"], slots: 2, magicSlots: 4, answer: { main: [loop(3, "M")], magic: code("F R F L") } },
          { task: say("Ốc Lặp cũng biết gọi sách. Nhặt hết tinh thể nhé!", "The Loop Snail can call the book too. Get every crystal!"), hint: say("Một cạnh viết vào sách. Ốc lo phần lặp lại.", "One side goes in the book. The snail handles the repeating."),
            maps: [["g..g", "x  .", ".  x", "^*.g"]], blocks: CASTER, slots: 4, magicSlots: 5, answer: { main: [loop(4, "M R")], magic: code("F S F F") } },
          { task: say("Lên núi rồi xuống núi, chỉ với một cuốn sách!", "Up the mountain and down again, with a single book!"), hint: say("Trên đỉnh núi, quay phải một lần. Lúc đó một bậc thang lại đi xuống.", "At the top, turn right once. Then the very same stair goes down."),
            maps: [[" ... ", ".. ..", "^   *"]], blocks: [...WALK, "LOOP", "MAGIC"], slots: 5, magicSlots: 4, answer: { main: [loop(2, "M"), ...code("R"), loop(2, "M")], magic: code("F R F L") } },
        ],
      },
      {
        title: say("Trang sách rách", "The torn page"), learn: say("Sửa một chỗ trong hàm là mọi lần gọi đều đúng.", "Fix a function once and every call is fixed."),
        steps: [
          { task: say("Sách mất một khối nên lần nào mình cũng đi thiếu. Sửa sách nhé!", "The book lost a block, so I always stop short. Fix the book!"), hint: say("Mỗi đoạn đường cần mấy bước? Trong sách có mấy bước?", "How many steps is each road? How many are in the book?"),
            maps: [["...*", ".   ", ".   ", "^   "]], blocks: BOOK, slots: 3, magicSlots: 4, broken: { main: code("M R M"), magic: code("F F") }, answer: { main: code("M R M"), magic: code("F F F") } },
          { task: say("Sách bị rách mất một lệnh. Sửa sách, đừng sửa chương trình!", "The book lost a command. Fix the book, not the program!"), hint: say("Đọc sách một lần rồi dừng. Mình đứng đúng chỗ, quay đúng hướng chưa?", "Read the book once and stop. Am I in the right spot, facing the right way?"),
            maps: [["  .*", " .x ", ".x  ", "^   "]], blocks: CASTER, slots: 3, magicSlots: 6, broken: { main: [loop(3, "M")], magic: code("F R F L") }, answer: { main: [loop(3, "M")], magic: code("F R S F L") } },
          { task: say("Bài ôn của Hành tinh Pha Lê: vòng lặp, câu hỏi và sách phép, mang hết ra nào!", "Crystal Planet review: loops, questions and the spell book. Use them all!"), hint: say("Viết vào sách: hỏi về pha lê, hỏi về khúc rẽ, rồi tiến. Ai sẽ gọi sách mãi cho tới sao?", "In the book: ask about crystal, ask about corners, then step. Who calls it until the star?"),
            maps: [["....", ".  .", "x  x", "^ *."], ["..x.", ".  .", "^ *."]], blocks: [...WALK, "SPELL", "LOOP", "UNTIL", "IF_BLOCKED", "MAGIC"], slots: 3, magicSlots: 6, answer: { main: [until("M")], magic: code(ifBlocked("S"), ifBlocked("R"), "F") } },
        ],
      },
    ],
  },
  {
    id: "garden", title: say("Hành tinh Vườn Sao", "Star Garden Planet"), idea: say("Biến", "Variables"), about: say("Chiếc túi nhớ giúp mình một con số", "A bag that remembers a number for me"),
    levels: [
      {
        title: say("Chiếc túi nhớ số", "The bag that counts"), learn: say("Biến là chiếc túi giữ một con số, và số đó đổi được.", "A variable is a bag that holds a number, and it can change."),
        steps: [
          { task: say("Nhặt một hạt sao, số trên túi tăng một. Ốc Đếm Túi lặp đúng bằng số đó!", "Pick up a star seed and the bag goes up by one. The Bag Snail repeats that often!"), hint: say("Đi hết đoạn đầu thì túi có mấy hạt? Đoạn sau dài mấy bước?", "How many seeds after the first road? How long is the second road?"),
            maps: [["o..*", "o   ", "o   ", "^   "]], blocks: [...WALK, "BAG_LOOP"], slots: 6, answer: { main: code("F F F R", bagLoop("F")) } },
          { task: say("Lúc hai hạt, lúc bốn hạt. Đi ngang đúng bằng số hạt rồi mới rẽ xuống sao!", "Sometimes two seeds, sometimes four. Walk across that many, then turn down!"), hint: say("Đoạn đầu lúc nào cũng bốn bước. Đoạn đi ngang thì hỏi chiếc túi.", "The first road is always four steps. For the road across, ask the bag."),
            maps: [[".....", "o *  ", ".    ", "o    ", "^    "], ["o....", "o   *", "o    ", "o    ", "^    "]], blocks: [...LOOPS, "BAG_LOOP"], slots: 7, answer: { main: [loop(4, "F"), ...code("R", bagLoop("F"), "R F")] } },
          { task: say("Dùng số trong túi hai lần. Xem xong, con số vẫn còn nguyên đấy!", "Use the number twice. Looking at it does not use it up!"), hint: say("Sau khi nhặt hạt, hai đoạn đường còn lại dài bằng nhau.", "After the seeds, the two roads that are left have the same length."),
            maps: [["o...", "o . ", ". * ", "^   "], ["o...", "o  .", "o  .", "^  *"]], blocks: [...LOOPS, "BAG_LOOP"], slots: 8, answer: { main: [loop(3, "F"), ...code("R", bagLoop("F"), "R", bagLoop("F"))] } },
        ],
      },
      {
        title: say("Thêm một hạt", "One more seed"), learn: say("Thêm 1 làm số đổi ngay. Túi chỉ nhớ con số mới nhất.", "Add 1 changes the number at once. The bag keeps only the newest."),
        steps: [
          { task: say("Đường dài hơn số hạt đúng một bước. Dùng khối Thêm 1 trước khi đi nhé!", "The road is one step longer than the seeds. Use Add 1 before you walk!"), hint: say("Thêm 1 phải đứng trước Ốc Đếm Túi, để ốc nhìn thấy số mới.", "Add 1 goes before the Bag Snail, so the snail sees the new number."),
            maps: [["o..*", "o   ", ".   ", "^   "], ["o...*", "o    ", "o    ", "^    "]], blocks: [...WALK, "ADD", "BAG_LOOP"], slots: 7, answer: { main: code("F F F A R", bagLoop("F")) } },
          { task: say("Phá được bức tường nào thì tự thêm 1. Rồi đi ngang đúng số đó và rẽ xuống sao!", "Add 1 for every wall you break. Walk across that many, then turn down!"), hint: say("Chỉ thêm 1 khi bị chặn, nên khối Thêm 1 nằm trong cây nấm.", "Only add 1 when blocked, so Add 1 goes inside the mushroom."),
            maps: [[".....", "x *  ", ".    ", "x    ", "^    "], ["x....", ".  * ", "x    ", "x    ", "^    "]], blocks: COUNT, slots: 10, broken: { main: [loop(4, ifBlocked("S"), "F")] }, answer: { main: [loop(4, ifBlocked("S A"), "F"), ...code("R", bagLoop("F"), "R F")] } },
          { task: say("Đoạn cuối dài hơn đoạn giữa một bước. Khi nào thì thêm 1?", "The last road is one step longer than the middle one. When do you add 1?"), hint: say("Đi đoạn giữa bằng số cũ, thêm 1, rồi mới đi đoạn cuối.", "Walk the middle road with the old number, add 1, then walk the last one."),
            maps: [["o...", "o . ", ". . ", "^ * "], ["o...", "o  .", "o  .", "^  .", "   *"]], blocks: [...LOOPS, "ADD", "BAG_LOOP"], slots: 9, answer: { main: [loop(3, "F"), ...code("R", bagLoop("F"), "A R", bagLoop("F"))] } },
        ],
      },
      {
        title: say("Vườn xoắn ốc", "The spiral garden"), learn: say("Đổi số trong vòng lặp thì mỗi vòng sẽ khác vòng trước.", "Change the number inside a loop and every round is different."),
        steps: [
          { task: say("Một bước, hai bước, rồi ba bước! Đoạn sau luôn dài hơn đoạn trước một bước.", "One step, two steps, three! Each road is one step longer than the last."), hint: say("Mỗi vòng: thêm 1, đi theo số trong túi, rồi rẽ phải.", "Each round: add 1, walk as far as the bag says, then turn right."),
            maps: [["g.g", "^ .", "  .", "  *"]], blocks: [...LOOPS, "ADD", "BAG_LOOP"], slots: 5, answer: { main: [loop(3, "A", bagLoop("F"), "R")] } },
          { task: say("Cả một vườn xoắn ốc mười lăm bước, mà chỉ cần năm khối thôi!", "A whole spiral garden, fifteen steps long, with only five blocks!"), hint: say("Vẫn là ba việc quen thuộc ở mỗi vòng. Đếm xem có mấy đoạn đường.", "The same three jobs in every round. Count how many roads there are."),
            maps: [["*    ", ".    ", ". g.g", ". ^ .", ".   .", "g...g"]], blocks: [...LOOPS, "ADD", "BAG_LOOP"], slots: 6, answer: { main: [loop(5, "A", bagLoop("F"), "R")] } },
          { task: say("Vòng xoắn bắt đầu từ số hạt nhặt được, và không biết có mấy đoạn!", "The spiral starts from the seeds you find, and nobody knows how many roads!"), hint: say("Hai bước đầu để nhặt hạt. Sau đó lặp cho tới sao: rẽ, đi, thêm 1.", "Two steps to get seeds. Then repeat until the star: turn, walk, add 1."),
            maps: [["  ..", "  o.", "*.^."], ["o..", "o .", "^ .", "  *"]], blocks: [...WALK, "UNTIL", "ADD", "BAG_LOOP"], slots: 7, answer: { main: code("F F", until("R", bagLoop("F"), "A")) } },
        ],
      },
      {
        title: say("Túi đếm nhầm", "The bag miscounts"), learn: say("Túi sai thì chạy từng bước, xem con số đổi lúc nào.", "If the bag is wrong, step through and watch when the number changes."),
        steps: [
          { task: say("Đoạn nào cũng chỉ đi một bước! Khối Thêm 1 đang đứng nhầm chỗ.", "Every road is only one step long! The Add 1 block is in the wrong place."), hint: say("Số phải tăng ở mỗi vòng, nên Thêm 1 phải nằm trong ốc.", "The number must grow every round, so Add 1 belongs inside the snail."),
            maps: [["  g.g", "  ^ .", "    .", "*...g"]], blocks: [...LOOPS, "ADD", "BAG_LOOP"], slots: 5, broken: { main: code("A", loop(4, bagLoop("F"), "R")) }, answer: { main: [loop(4, "A", bagLoop("F"), "R")] } },
          { task: say("Phải đếm số tường phá được, sao túi lúc nào cũng là bốn?", "It should count the walls I break, so why is the bag always four?"), hint: say("Bị chặn thì mới thêm 1. Khối Thêm 1 đang nằm ngoài cây nấm.", "Add 1 only when blocked. Right now Add 1 is outside the mushroom."),
            maps: [["x....", ". *  ", "x    ", ".    ", "^    "], ["x....", "x  * ", ".    ", "x    ", "^    "]], blocks: COUNT, slots: 10, broken: { main: [loop(4, ifBlocked("S"), "A F"), ...code("R", bagLoop("F"), "R F")] }, answer: { main: [loop(4, ifBlocked("S A"), "F"), ...code("R", bagLoop("F"), "R F")] } },
          { task: say("Bài cuối cùng! Lặp, hỏi, sách phép và chiếc túi, mang hết ra nào!", "The very last one! Loops, questions, the spell book and the bag. Use them all!"), hint: say("Viết vào sách: thêm 1, đi theo túi, xem ô chỉ đường. Ai gọi sách mãi?", "In the book: add 1, walk by the bag, read the tile. Who keeps calling it?"),
            maps: [["*  ", ".  ", ".  ", "g.s", "  ^"], ["..g    ", "^ .    ", "  .    ", "  s...*"]], blocks: [...TWO, "UNTIL", "ADD", "BAG_LOOP", "MAGIC"], slots: 3, magicSlots: 7, answer: { main: [until("M")], magic: code("A", bagLoop("F"), ifSnow("L", "R")) } },
        ],
      },
    ],
  },
  {
    id: "cloud", part: 2, title: say("Hành tinh Mây Trôi", "Cloud Planet"), idea: say("Chờ đợi", "Waiting"), about: say("Đúng lúc rồi hãy bước", "Step at just the right moment"),
    levels: [
      {
        title: say("Đợi mây tới", "Wait for the cloud"), learn: say("Khối Chờ: đứng yên cho hết số nhịp rồi mới làm việc tiếp theo.", "Wait: stand still for that many beats, then do the next job."),
        steps: [
          { task: say("Số trên mây là còn mấy nhịp nữa mây mới tới. Chờ mây rồi hẵng bước!", "The number says how many beats until the cloud comes. Wait, then step!"), hint: say("Chụm vào khối Chờ để đổi số nhịp. Mây cần mấy nhịp nữa?", "Pinch the Wait block to change its beats. How many does the cloud need?"),
            maps: [["*", "2", "^"]], blocks: [F, "WAIT"], slots: 4, straight: true, answer: { main: code("W2 F F") } },
          { task: say("Mây ở xa hơn. Lúc mình đang đi thì nhịp vẫn trôi đấy nhé!", "The cloud is further away. The beats keep going while I walk!"), hint: say("Đi hai bước là hết hai nhịp. Vậy còn phải chờ mấy nhịp nữa?", "Two steps use up two beats. How many more do I have to wait?"),
            maps: [["*", ".", "5", ".", ".", "^"]], blocks: [F, "WAIT"], slots: 6, straight: true, answer: { main: code("F F W3 F F F") } },
          { task: say("Có khúc rẽ trước đám mây. Nhớ là quay người cũng mất một nhịp!", "There is a corner before the cloud. Turning takes a beat too!"), hint: say("Hai bước, một lần quay: vậy là đã qua mấy nhịp rồi?", "Two steps and one turn: how many beats have gone by?"),
            maps: [[".4*", ".  ", "^  "]], blocks: [...WALK, "WAIT"], slots: 6, straight: true, answer: { main: code("F F R W F F") } },
        ],
      },
      {
        title: say("Gật đầu đếm nhịp", "Nod to the beat"), learn: say("Bước, quay hay đọc phép đều mất một nhịp. Nhớ đếm cả những nhịp ấy.", "A step, a turn or a spell takes one beat each. Count them all."),
        steps: [
          { task: say("Quay một cái, bước một bước, rồi chờ. Đếm thật khớp nhé!", "One turn, one step, then wait. Count carefully!"), hint: say("Lấy số trên mây trừ đi số nhịp đã dùng.", "Take the number on the cloud, minus the beats already used."),
            maps: [["^.5*"]], blocks: [...WALK, "WAIT"], slots: 5, straight: true, answer: { main: code("R F W3 F F") } },
          { task: say("Phá pha lê, băng qua, rồi đón mây. Đọc phép cũng mất một nhịp!", "Break the wall, walk through, catch the cloud. A spell takes a beat too!"), hint: say("Đọc phép một nhịp, đi hai nhịp. Mây tới ở nhịp thứ sáu.", "One beat for the spell, two for walking. The cloud comes on beat six."),
            maps: [["*", "6", ".", "x", "^"]], blocks: [F, "SPELL", "WAIT"], slots: 6, straight: true, answer: { main: code("S F F W3 F F") } },
          { task: say("Đường dài mà ít chỗ. Ốc Lặp lo phần đi, khối Chờ lo phần đợi!", "A long road and little room. The snail walks, the Wait block waits!"), hint: say("Mỗi vòng của ốc là một bước, cũng là một nhịp.", "Each round of the snail is one step, and also one beat."),
            maps: [[">...8..*"]], blocks: [F, "LOOP", "WAIT"], slots: 5, answer: { main: [loop(3, "F"), ...code("W5"), loop(4, "F")] } },
        ],
      },
      {
        title: say("Ánh đèn trong sương", "A light in the fog"), learn: say("Không biết phải chờ bao lâu thì chờ tới khi đường thông.", "If you don't know how long to wait, wait until the way is clear."),
        steps: [
          { task: say("Lâu quá, chờ mấy nhịp cho đủ? Khối này tự nhìn, thấy đường thông mới đi!", "So long! This block watches for you and goes on when the way is clear."), hint: say("Khối Chờ thông đường nhìn ô ngay trước mặt mình.", "Wait until clear looks at the tile right in front of me."),
            maps: [["*", "9", "^"]], blocks: [F, "WAIT", "WAIT_UNTIL"], slots: 3, straight: true, answer: { main: code("U F F") } },
          { task: say("Lúc mây tới sớm, lúc mây tới muộn. Một chương trình phải kịp cả hai!", "Sometimes the cloud is early, sometimes late. One program for both!"), hint: say("Đi tới sát mép rồi mới chờ, vì mình chỉ nhìn được một ô phía trước.", "Walk to the edge first. I can only see one tile ahead."),
            maps: [["*", "3", ".", "^"], ["*", "7", ".", "^"]], blocks: [F, "WAIT", "WAIT_UNTIL"], slots: 4, straight: true, answer: { main: code("F U F F") } },
          { task: say("Nhiều mây quá, mỗi đám một giờ! Ốc Tìm Sao biết phải làm gì đấy.", "So many clouds, all at different times! The Star Seeker can help."), hint: say("Trước mỗi bước, mình đều chờ cho thông đường.", "Before every single step, I wait until the way is clear."),
            maps: [["*", "8", ".", "4", ".", "^"], ["*", "9", "5", "2", "^"]], blocks: [F, "WAIT", "WAIT_UNTIL", "UNTIL"], slots: 3, answer: { main: [until("U F")] } },
        ],
      },
      {
        title: say("Chuyến phà mây", "The cloud ferry"), learn: say("Lỡ nhịp thì chạy từng bước, xem mình tới sớm hay tới muộn.", "Missed the beat? Step through it: were you too early or too late?"),
        steps: [
          { task: say("Mình bước hụt mất rồi! Mây chưa tới mà mình đã đi. Sửa giúp nhé!", "I stepped too soon! The cloud was not there yet. Please fix it!"), hint: say("So số trên khối Chờ với số trên mây.", "Compare the number on the Wait block with the number on the cloud."),
            maps: [["*", ".", "4", "^"]], blocks: [F, "WAIT"], slots: 4, straight: true, broken: { main: code("W2 F F F") }, answer: { main: code("W4 F F F") } },
          { task: say("Phà mây cứ ba nhịp ghé một lần. Khối chờ đang đứng nhầm chỗ!", "The cloud ferry comes every three beats. The waiting block is misplaced!"), hint: say("Chờ một lần lúc đầu, hay lần nào bước cũng phải chờ?", "Wait only once at the start, or before every step?"),
            maps: [["*", "~", ".", "~", "^"], ["*", "~", "~", "~", ".", "^"]], blocks: [F, "WAIT_UNTIL", "UNTIL"], slots: 3, broken: { main: code("U", until("F")) }, answer: { main: [until("U F")] } },
          { task: say("Bài ôn của Hành tinh Mây Trôi: mây, phà và chuông ở mỗi khúc rẽ!", "Cloud Planet review: clouds, ferries, and a bell at every corner!"), hint: say("Chương trình chính lo chờ và bước. Khúc rẽ để chuông lo.", "The main program waits and walks. Let the bell do the corners."),
            maps: [["b~.*", "5   ", ".   ", "^   "], ["b.~b", "6  .", "^  *"]], blocks: [...WALK, "WAIT_UNTIL", "UNTIL"], slots: 3, bellSlots: 2, answer: { main: [until("U F")], bell: code("R") } },
        ],
      },
    ],
  },
  {
    id: "beacon", part: 2, title: say("Hành tinh Hải Đăng", "Lighthouse Planet"), idea: say("Phối hợp", "Teamwork"), about: say("Hai bạn cùng chạy, nhắn nhau một tiếng", "Two friends run together and send a message"),
    levels: [
      {
        title: say("Bíp ơi!", "Hey, Beep!"), learn: say("Nhắn tin một tiếng là việc của bạn kia bắt đầu chạy.", "Send a message, and your friend's program starts to run."),
        steps: [
          { task: say("Bíp đứng lên nút thì cửa mở. Việc của Bíp xếp sẵn rồi, nhắn bạn ấy đi!", "The door opens when Beep stands on the button. Send Beep a message!"), hint: say("Bíp chỉ chạy khi nhận được tin. Nhắn trước hay đi trước nhỉ?", "Beep only moves after the message. Send it first, or walk first?"),
            maps: [[">.G*", "    ", "eP  "]], blocks: [F, "SEND"], slots: 4, palSlots: 1, broken: { pal: code("F") }, answer: { main: code("T F F F"), pal: code("F") } },
          { task: say("Lần này bạn viết việc cho Bíp nhé! Chụm vào hàng có hình Bíp.", "This time you write Beep's program! Pinch the row with Beep on it."), hint: say("Bíp cần mấy bước mới tới nút?", "How many steps does Beep need to reach the button?"),
            maps: [[">..G*", "     ", "e.P  "]], blocks: [F, "SEND"], slots: 5, palSlots: 3, answer: { main: code("T F F F F"), pal: code("F F") } },
          { task: say("Nút ở xa quá, Bíp chạy chưa kịp. Mình phải chờ bạn ấy một chút!", "The button is far, and Beep needs time. I have to wait a little!"), hint: say("Bíp mất bốn nhịp mới tới nút. Trong lúc ấy mình làm được mấy việc?", "Beep needs four beats. How many jobs can I do meanwhile?"),
            maps: [[" *   ", " G   ", ">.   ", "     ", "e...P"]], blocks: [...LOOPS, "WAIT", "SEND"], slots: 6, palSlots: 3, answer: { main: code("T F L W2 F F"), pal: [loop(4, "F")] } },
        ],
      },
      {
        title: say("Hai đứa hai việc", "Two friends, two jobs"), learn: say("Hai chương trình chạy cùng một lúc, mỗi nhịp mỗi bạn một việc.", "Two programs run at the same time, one job each on every beat."),
        steps: [
          { task: say("Mình đi tới sao, còn Bíp nhặt tinh thể. Hai đứa cùng làm một lúc!", "I walk to the star while Beep gets the crystal. Both at once!"), hint: say("Bíp nhặt cũng tính là đã nhặt. Bạn ấy cần mấy bước?", "If Beep picks it up, it counts. How many steps does Beep need?"),
            maps: [[">...*", "     ", "e.g  "]], blocks: [F, "SEND"], slots: 5, palSlots: 2, answer: { main: code("T F F F F"), pal: code("F F") } },
          { task: say("Bíp đứng chắn ngay giữa đường! Nhắn bạn ấy tránh sang một bên nhé.", "Beep is standing right in the way! Ask Beep to step aside."), hint: say("Bíp đang nhìn về phía viên tinh thể. Bạn ấy cần làm một việc thôi.", "Beep is looking at the crystal. Just one job is enough."),
            maps: [["  g   ", ">.n..*"]], blocks: [F, "LOOP", "SEND"], slots: 3, palSlots: 2, answer: { main: code("T", loop(5, "F")), pal: code("F") } },
          { task: say("Ba viên tinh thể của Bíp nằm quanh một góc. Bạn ấy cũng biết dùng ốc đấy!", "Beep's three crystals go round a corner. Beep can use a snail too!"), hint: say("Bíp đi một bước rồi rẽ phải, cứ thế ba lần.", "Beep steps, then turns right, three times over."),
            maps: [[">g.g.*", "      ", "  eg  ", "  gg  "]], blocks: [...LOOPS, "SEND"], slots: 3, palSlots: 3, answer: { main: code("T", loop(5, "F")), pal: [loop(3, "F R")] } },
        ],
      },
      {
        title: say("Chờ nhau một nhịp", "Wait for me"), learn: say("Chạy cùng lúc thì phải biết chờ nhau, kẻo lệch nhịp.", "When you run together, wait for each other to stay in step."),
        steps: [
          { task: say("Lúc cửa ở gần, lúc cửa ở xa. Mình tới cửa thì chờ Bíp mở nhé!", "The door may be near or far. When I reach it, I wait for Beep!"), hint: say("Trước mỗi bước, chờ cho thông đường. Cửa đóng cũng là chặn đường.", "Wait until clear before every step. A closed door blocks the way too."),
            maps: [[">G* ", "    ", "e.P "], [">.G*", "    ", "e.P "]], blocks: [F, "WAIT_UNTIL", "UNTIL", "SEND"], slots: 4, palSlots: 2, answer: { main: code("T", until("U F")), pal: code("F F") } },
          { task: say("Giờ tới lượt mình giữ nút! Đứng yên cho Bíp qua cửa rồi hẵng đi.", "My turn to hold the button! Stay on it until Beep is through the door."), hint: say("Đứng lên nút rồi mới nhắn. Bíp cần một nhịp để bước vào cửa.", "Send the message from the button. Beep needs one beat to enter the door."),
            maps: [[">.P..*", "      ", "eGg   "]], blocks: [F, "LOOP", "WAIT", "SEND"], slots: 7, palSlots: 2, answer: { main: code("F F T W", loop(3, "F")), pal: code("F F") } },
          { task: say("Vừa có mây, vừa có cửa! Bíp lo giữ nút, mình lo nhìn đường.", "Clouds and a door! Beep holds the button, and I watch the way."), hint: say("Mây hay cửa thì cũng chỉ cần chờ cho thông đường.", "Cloud or door, it is all the same: wait until the way is clear."),
            maps: [[">~.G* ", "      ", "e..P  "], [">.4.G*", "      ", "e..P  "]], blocks: [F, "LOOP", "WAIT_UNTIL", "UNTIL", "SEND"], slots: 4, palSlots: 2, answer: { main: code("T", until("U F")), pal: [loop(3, "F")] } },
        ],
      },
      {
        title: say("Thắp đèn lên!", "Light it up!"), learn: say("Hai bạn lệch nhịp thì xem từng bạn một: ai sớm, ai muộn?", "Out of step? Watch one friend at a time: who is early, who is late?"),
        steps: [
          { task: say("Mình đâm sầm vào cửa! Bíp nhận tin muộn quá. Sửa giúp hai đứa nhé!", "I walked into the door! Beep got the message too late. Fix it, please!"), hint: say("Tin nhắn phải gửi lúc nào để Bíp kịp tới nút?", "When must the message go out so that Beep gets there in time?"),
            maps: [[">.G*", "    ", "eP  "]], blocks: [F, "SEND"], slots: 4, palSlots: 1, broken: { main: code("F F T F"), pal: code("F") }, answer: { main: code("T F F F"), pal: code("F") } },
          { task: say("Lần này mình đi đúng, còn Bíp thì rẽ nhầm. Sửa việc của Bíp nhé!", "I'm right this time, but Beep takes a wrong turn. Fix Beep's program!"), hint: say("Bíp đang nhìn sang phải màn hình. Nút nằm bên nào của Bíp?", "Beep is facing right. Which side of Beep is the button on?"),
            maps: [[">...G*", "      ", "e.    ", " P    "]], blocks: [...LOOPS, "SEND"], slots: 3, palSlots: 3, broken: { main: code("T", loop(5, "F")), pal: code("F L F") }, answer: { main: code("T", loop(5, "F")), pal: code("F R F") } },
          { task: say("Lên đỉnh tháp nào! Phà mây, cửa, ô tuyết và Bíp, tất cả cùng lúc!", "To the top of the tower! Ferries, a door, snow tiles and Beep, all at once!"), hint: say("Mỗi vòng: chờ thông đường, bước, rồi gặp tuyết thì rẽ phải.", "Each round: wait until clear, step, and on snow turn right."),
            maps: [["s~.*", "G   ", ".   ", "^   ", "    ", "e.gP"], ["s.~s", ".  G", "^  *", "    ", "e.gP"]], blocks: [F, "TURN_RIGHT", "LOOP", "UNTIL", "IF_SNOW", "WAIT_UNTIL", "SEND"], slots: 6, palSlots: 2, answer: { main: code("T", until("U F", ifSnow("R", []))), pal: [loop(3, "F")] } },
        ],
      },
    ],
  },
];

// Danh sách phẳng: khoá "chương-màn", ví dụ "2-3".
export const ready = (step) => ({ ...step, arenas: step.arenas ?? step.maps.map(parseMap), par: ["main", "magic", "bell", "pal"].reduce((n, r) => n + countBlocks(step.answer[r] ?? []), 0) });
export const ownRails = (step) => [...(step.bellSlots ? ["BELL"] : []), ...(step.palSlots ? ["PAL"] : [])]; // khối không nằm trên kệ mà có đường ray riêng
const met = new Set(); // các khối đã gặp ở những màn trước
const firstSeen = (steps) => { const list = [...new Set(steps.flatMap((s) => [...s.blocks, ...ownRails(s)]))].filter((b) => !met.has(b)); list.forEach((b) => met.add(b)); return list; };
export const LEVELS = Object.fromEntries(CHAPTERS.flatMap((chapter, c) => chapter.levels.map((level, i) => {
  const key = `${c + 1}-${i + 1}`;
  return [key, { ...level, key, chapter, news: firstSeen(level.steps), steps: level.steps.map((step) => ready({ ...step, chapter })) }];
})));

const ORDER = Object.keys(LEVELS);
export const nextLevel = (key) => ORDER[ORDER.indexOf(key) + 1] ?? null;

// Màn lấy từ đường link. "random" là hành tinh bí ẩn; không hợp lệ thì về màn 1-1.
export function levelFrom(value) {
  return value === "random" || Object.hasOwn(LEVELS, value ?? "") ? value : "1-1";
}
