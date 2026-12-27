// js/mystery.js
// Hành tinh Bí Ẩn: mỗi lần vào là một màn mới, thuộc một trong nhiều kiểu, ba mức dễ, vừa, khó.
// Làm ngược: chọn chương trình trước, cho nó chạy trên khoảng trống để "đục" ra con đường, rồi kiểm lại bằng luật chơi thật.
// Vì vậy màn nào cũng chắc chắn có lời giải, và biết luôn số khối tốt nhất.
import { CONTAINERS, DELTA, cellKey, countBlocks, runProgram, solveFlat } from "./programEngine.js";
import { WALK, bagLoop, code, ifBlocked, ifSnow, loop, parseMap, ready, until } from "./missions.js";
import { MAX_TIMES } from "./program.js";

const say = (vi, en) => ({ vi, en });
export const HARD = [say("Dễ", "Easy"), say("Vừa", "Medium"), say("Khó", "Hard")];
const LOOKS = ["meadow", "hill", "forest", "season", "bell", "ring", "night", "garden", "cloud", "beacon", "mystery"]; // trời và đảo mượn của hành tinh khác

function randomFrom(seed) { // mulberry32: cùng số thì ra cùng dãy
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- đục đường ---------- */
// Chạy thử chương trình khi chưa có sân. Gặp câu hỏi thì tự chọn câu trả lời rồi ghi lại vào sân cho khớp.
// Trả về các hàng chữ như trong js/missions.js, hoặc null nếu đường tự cắn vào nhau.
// rounds: Ốc Tìm Sao lặp mấy vòng. gems: số tinh thể rải thêm. seeds: phần của các ô có hạt sao. bells: phần của các ô có chuông. corners: trước câu hỏi về pha lê cũng có lúc là khúc rẽ.
function carve({ main, magic = [], bell = [] }, { random, pick, rounds = 4, gems = 0, seeds = 0, bells = 0.4, corners = false }) {
  const world = new Map(), fixed = new Set(), walked = [], NO = {}; // fixed: ô đã được hỏi, không đổi loại được nữa
  let x = 0, z = 0, dir = pick(4), tick = 0, bag = 0, steps = 0;
  const ahead = (n = 1) => { const [dx, dz] = DELTA[n < 0 ? (dir + 2) % 4 : dir]; return cellKey(x + dx * Math.abs(n), z + dz * Math.abs(n)); }, need = (ok) => { if (!ok) throw NO; }, beat = () => { tick++; need(++steps < 90); };
  const go = (key) => {
    const was = world.get(key);
    need(was !== " " && was !== "#" && was !== "x");
    beat();
    [x, z] = key.split(",").map(Number);
    const fresh = !walked.includes(key);
    if (was === undefined) world.set(key, ".");
    if (fresh && world.get(key) === "." && !fixed.has(key) && walked.length > 1) { if (seeds && random() < seeds) { world.set(key, "o"); bag++; } else if (bell.length && random() < bells) world.set(key, "b"); }
    walked.push(key);
    if (world.get(key) === "b" && bell.length) { fixed.add(key); run(bell); }
  };
  const start = cellKey(0, 0);
  world.set(start, "^<v>"[dir]); fixed.add(start); walked.push(start);
  const run = (list) => list.forEach(({ cmd, times = 1, body = [], other = [] }) => {
    const front = ahead(), seen = world.get(front);
    if (cmd === "MOVE_FWD") go(front);
    else if (cmd === "MOVE_BACK") go(ahead(-1));
    else if (cmd === "JUMP") { const far = ahead(2); if (seen === undefined) world.set(front, random() < 0.6 ? " " : "#"); go(far); }
    else if (cmd === "TURN_LEFT" || cmd === "TURN_RIGHT") { dir = (dir + (cmd === "TURN_LEFT" ? 1 : 3)) % 4; beat(); }
    else if (cmd === "SPELL") { beat(); if (seen === " ") return; need(seen === undefined || seen === "x"); world.set(front, "X"); } // X: pha lê đã phá, đi qua được
    else if (cmd === "ADD") { bag++; beat(); }
    else if (cmd === "WAIT") { for (let i = 0; i < times; i++) beat(); need(seen === undefined && tick <= 9); world.set(front, String(tick)); }
    else if (cmd === "WAIT_UNTIL") { if (seen !== undefined) return; const late = random() < 0.6 ? 1 + pick(4) : 0; if (late && tick + late <= 9) { world.set(front, String(tick + late)); for (let i = 0; i < late; i++) beat(); } } // không có mây thì để trống, bước tới đó mới thành ô thường hoặc ô chuông
    else if (cmd === "LOOP") for (let i = 0; i < times; i++) run(body);
    else if (cmd === "BAG_LOOP") { seeds = 0; for (let i = bag; i > 0; i--) run(body); } // hạt chỉ nằm ở đoạn đường trước đó
    else if (cmd === "UNTIL") for (let i = 0; i < rounds; i++) run(body);
    else if (cmd === "MAGIC") run(magic);
    else if (cmd === "IF_BLOCKED") {
      const wall = body[0].cmd === "SPELL" && !(corners && random() < 0.5) ? "x" : " ", yes = seen === undefined ? random() < 0.45 : seen === " " || seen === "x";
      if (seen === undefined) { world.set(front, yes ? wall : "."); fixed.add(front); }
      if (yes) run(body);
    } else if (cmd === "IF_SNOW") {
      const here = cellKey(x, z);
      if (!fixed.has(here)) { fixed.add(here); if (random() < 0.5) world.set(here, "s"); }
      run(world.get(here) === "s" ? body : other);
    }
  });
  try { run(main); } catch (e) { if (e === NO) return null; throw e; }
  // Ngôi sao nằm ở ô cuối cùng, và đó phải là lần đầu rồng tới ô ấy.
  const goal = walked.at(-1);
  if (walked.indexOf(goal) !== walked.length - 1 || !/[.sb]/.test(world.get(goal))) return null;
  world.set(goal, "*");
  const free = [...new Set(walked)].filter((k) => world.get(k) === "." && !fixed.has(k));
  for (; gems > 0 && free.length; gems--) world.set(free.splice(pick(free.length), 1)[0], "g");
  const at = [...world.keys()].map((k) => k.split(",").map(Number)), solid = at.filter(([a, b]) => world.get(cellKey(a, b)) !== " "), xs = solid.map((p) => p[0]), zs = solid.map((p) => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  if (x1 - x0 > 6 || z1 - z0 > 5) return null;
  return Array.from({ length: z1 - z0 + 1 }, (_, r) => Array.from({ length: x1 - x0 + 1 }, (_, c) => (world.get(cellKey(x1 - c, z1 - r)) ?? " ").replace("X", "x")).join(""));
}

/* ---------- các kiểu màn ---------- */
const F = "MOVE_FWD", L = "TURN_LEFT", R = "TURN_RIGHT", LOOPS = [...WALK, "LOOP"], PLAY = ["COLOR", "DANCE"];
const flip = (list) => list.map((b) => ({ ...b, cmd: { [L]: R, [R]: L }[b.cmd] ?? b.cmd }));
// Đi bộ ngẫu nhiên: n đoạn, giữa hai đoạn là một khúc rẽ.
const stroll = ({ pick }, n, step = () => "F") => Array.from({ length: n }, (_, i) => [...(i ? ["LR"[pick(2)]] : []), ...Array.from({ length: 1 + pick(2) }, step)].join(" ")).join(" ");

// hard: 1 dễ, 2 vừa, 3 khó. needs: màn đã dạy khối dùng ở đây. make(kit) => { main, magic, bell, pal, broken, paths, carve }.
// paths: số con đường của màn. extra: số chỗ trống dư. free: xếp thẳng hàng cũng được, không cần kiểm khái niệm.
export const KINDS = {
  field: { hard: 1, needs: "1-3", blocks: [...WALK, ...PLAY], free: true, title: say("Cánh đồng tinh thể", "Crystal field"), task: say("Có nhiều đường tới sao lắm. Nhặt hết tinh thể rồi chọn đường gọn nhất!", "There are many ways to the star. Get the crystals and pick the neatest!"), hint: say("Chia đường đi thành từng đoạn: tới tinh thể trước, rồi tới sao.", "Split the trip: crystals first, then the star.") },
  road: { hard: 1, needs: "2-1", blocks: LOOPS, title: say("Hai chặng đường", "Two long roads"), task: say("Hai đoạn thẳng, một khúc rẽ. Mỗi đoạn dài mấy ô nhỉ?", "Two straight roads and a corner. How long is each one?"), hint: say("Mỗi đoạn một chú ốc, khúc rẽ nằm ở giữa.", "One snail for each road, with the turn in between."), make: ({ pick }) => ({ main: code(loop(3 + pick(3), "F"), "LR"[pick(2)], loop(3 + pick(2), "F")), carve: { gems: 1 } }) },
  hop: { hard: 1, needs: "1-3", blocks: [...WALK, "JUMP"], free: true, title: say("Nhảy qua hố", "Mind the gap"), task: say("Đường bị thủng rồi! Khối Nhảy xa đưa mình bay qua đúng một ô.", "The road has holes! Big jump carries me right over one tile."), hint: say("Chỉ nhảy khi ô trước mặt không đi được.", "Jump only when the tile ahead can't be walked on."), make: (kit) => ({ main: code(stroll(kit, 2 + kit.pick(2), () => (kit.random() < 0.55 ? "J" : "F"))), must: "JUMP" }) },
  back: { hard: 1, needs: "1-3", blocks: [...WALK, "MOVE_BACK"], free: true, title: say("Đi lùi cho nhanh", "Walk it back"), task: say("Tinh thể ở trước mặt, ngôi sao ở sau lưng. Thử đi lùi xem!", "The crystal is in front, the star is behind me. Try stepping back!"), hint: say("Đi lùi thì mình vẫn nhìn về phía cũ, khỏi phải quay người.", "When I step back I keep looking the same way, so no turning."), make: ({ pick }) => { const n = 1 + pick(2); return { main: code(Array(n).fill("F").join(" "), Array(n + 1 + pick(2)).fill("B").join(" ")), must: "MOVE_BACK", tip: true }; } },
  wall: { hard: 1, needs: "3-3", blocks: [...WALK, "SPELL"], free: true, title: say("Mê cung pha lê", "Crystal maze"), task: say("Pha lê chắn lối! Đọc phép đúng chỗ rồi đi tiếp nhé.", "Crystal walls in the way! Cast in the right spots, then walk on."), hint: say("Phép chỉ phá bức tường ngay trước mặt.", "The spell only breaks the wall right in front of me."), make: (kit) => ({ main: code(stroll(kit, 2 + kit.pick(2), () => (kit.random() < 0.5 ? "S F" : "F"))), must: "SPELL" }) },
  mixup: { hard: 1, needs: "1-4", blocks: WALK, free: true, title: say("Thợ sửa tàu", "Train doctor"), task: say("Đoàn tàu này có một khối bị lắp ngược. Tìm và sửa giúp mình nhé!", "One block on this train is the wrong way round. Find it and fix it!"), hint: say("Bấm Bước để xem mình đi lệch từ khối nào.", "Press Step and watch where I first go wrong."), make: (kit) => { const main = code(stroll(kit, 3)), turns = main.flatMap((b, i) => (b.cmd === F ? [] : [i])), bad = turns[kit.pick(turns.length)]; return { main, broken: { main: main.map((b, i) => (i === bad ? flip([b])[0] : b)) } }; } },
  cloudy: { hard: 1, needs: "9-1", blocks: [...WALK, "WAIT"], free: true, title: say("Chuyến mây sớm", "The early cloud"), task: say("Mây sắp tới rồi! Tính xem phải chờ mấy nhịp nhé.", "A cloud is on its way! Work out how many beats to wait."), hint: say("Lấy số trên mây trừ đi số việc mình đã làm trước đó.", "Take the number on the cloud, minus the jobs I did before it."), make: ({ pick }) => ({ main: code(["F", "F F", "F L", "R F"][pick(4)], `W${2 + pick(3)}`, ["F F", "F R F", "F L F"][pick(3)]), must: "WAIT", carve: { gems: 0 } }) },

  stairs: { hard: 2, needs: "2-2", blocks: LOOPS, title: say("Bậc thang lạ", "Strange stairs"), task: say("Bậc thang này không giống bậc nào từng gặp. Tìm đoạn lặp lại nhé!", "These stairs are like no others. Find the part that repeats!"), hint: say("Đi hết một bậc rồi dừng: mình có nhìn về hướng lúc đầu không?", "After one stair, am I looking the way I started?"), make: ({ pick }) => ({ main: [loop(2 + pick(2), ["F R F L", "F L F R", "F F R F L", "F L F F R", "F R F F L"][pick(5)])], carve: { gems: pick(3) } }) },
  pond: { hard: 2, needs: "2-3", blocks: LOOPS, title: say("Hồ nước lạ", "The odd pond"), task: say("Quanh hồ có tinh thể rải rác. Cạnh nào giống cạnh nào?", "Crystals lie around this pond. Which sides are the same?"), hint: say("Tìm nhóm khối đi hết một hoặc hai cạnh, rồi cho ốc cõng.", "Find the blocks for one or two sides, then let the snail carry them."), make: ({ pick }) => ({ main: [pick(2) ? loop(3, "F F", "LR"[pick(2)]) : loop(2, ["F F R F R", "F R F F R", "F F L F L", "F F F R F R"][pick(4)])], carve: { gems: 2 } }) },
  feeler: { hard: 2, needs: "3-2", blocks: [...WALK, "UNTIL", "IF_BLOCKED"], title: say("Đường gấp khúc", "The bendy road"), task: say("Hai con đường, khúc rẽ mỗi nơi một khác. Một chương trình cho cả hai!", "Two roads that bend in different places. One program for both!"), hint: say("Bị chặn thì rẽ. Đường luôn rẽ về cùng một bên.", "Blocked? Then turn. The road always bends the same way."), make: ({ pick }) => ({ main: [until(ifBlocked("LR"[pick(2)]), "F")], paths: 2, carve: { rounds: 5 + pick(3) } }) },
  shatter: { hard: 2, needs: "3-3", blocks: [...WALK, "SPELL", "UNTIL", "IF_BLOCKED"], title: say("Tường pha lê chạy", "Wandering walls"), task: say("Tường pha lê mọc lung tung trên cả hai đường. Khi nào thì cần phép?", "Crystal walls pop up anywhere on both roads. When do I need the spell?"), hint: say("Hỏi trước mỗi bước: có bị chặn không?", "Ask before every step: is the way blocked?"), make: ({ pick }) => ({ main: [until(ifBlocked("S"), "F")], paths: 2, carve: { rounds: 4 + pick(2) } }) },
  seasons: { hard: 2, needs: "4-1", blocks: [...WALK, "UNTIL", "IF_SNOW"], title: say("Ô chỉ đường", "Signpost tiles"), task: say("Tuyết một hướng, hoa một hướng. Xem ô dưới chân rồi rẽ nhé!", "Snow means one way, flowers the other. Read each tile, then turn!"), hint: say("Mỗi vòng: tiến một bước, rồi xem mình đang đứng trên gì.", "Each round: one step, then see what I am standing on."), make: ({ pick }) => ({ main: [until("F", pick(2) ? ifSnow("L", "R") : ifSnow("R", "L"))], paths: 2, carve: { rounds: 4 + pick(2) } }) },
  bells: { hard: 2, needs: "5-2", blocks: [...WALK, "UNTIL"], title: say("Phố chuông lạ", "Bell town"), task: say("Chuông mỗi nơi một chỗ. Dặn trước một lần, dùng cho cả hai đường!", "The bells keep moving. Give your orders once, for both roads!"), hint: say("Chương trình chính lo đi, chuông lo phần còn lại.", "The main program walks. The bell does the rest."), make: ({ pick }) => ({ main: [until("F")], bell: code(["R", "L", "L F R", "R F L"][pick(4)]), paths: 2, carve: { rounds: 5 + pick(2) } }) },
  ferry: { hard: 2, needs: "9-3", blocks: [...WALK, "WAIT", "WAIT_UNTIL", "UNTIL"], title: say("Biển mây", "Sea of clouds"), task: say("Mây trôi khắp nơi, đám sớm đám muộn. Bước sao cho khỏi hụt nhé!", "Clouds everywhere, some early, some late. Step without missing!"), hint: say("Trước mỗi bước, chờ cho thông đường.", "Before every step, wait until the way is clear."), make: ({ pick }) => ({ main: [until("U F")], paths: 2, carve: { rounds: 4 + pick(2) } }) },
  dizzy: { hard: 2, needs: "2-4", blocks: LOOPS, title: say("Ốc chóng mặt", "The dizzy snail"), task: say("Chú ốc này đếm nhầm hoặc rẽ nhầm. Xem kỹ rồi sửa giúp nó nhé!", "This snail miscounted or took a wrong turn. Watch closely and fix it!"), hint: say("Xem hết một vòng của ốc trước, rồi mới xem số vòng.", "Watch one round first, then check the number of rounds."), make: ({ pick }) => { const n = 2 + pick(2), body = ["F R F L", "F L F R", "F F R F L"][pick(3)], main = [loop(n, body)]; return { main, broken: { main: pick(2) ? [loop(n + 1 > 3 ? 2 : 5, body)] : [{ ...main[0], body: main[0].body.map((b, i, all) => (i === all.length - 1 ? flip([b])[0] : b)) }] } }; } },

  weave: { hard: 3, needs: "6-1", blocks: LOOPS, title: say("Ốc cõng ốc cõng sao", "Snails within snails"), task: say("Vòng nhỏ nằm trong vòng to, mà chỗ thì ít. Xếp sao cho vừa?", "Small loops inside a big one, and very little room. Can you fit it?"), hint: say("Đoạn thẳng nào cũng dài như nhau. Đó là việc của ốc nhỏ.", "Every straight part has the same length. That is the small snail's job."), make: ({ pick }) => { const n = 2 + pick(2), m = "LR"[pick(2)], o = m === "L" ? "R" : "L"; return { main: [pick(2) ? loop(2, loop(n, "F"), `${m} F ${o}`) : loop(3, loop(n, "F"), m)], carve: { gems: 2 } }; } },
  tome: { hard: 3, needs: "7-1", blocks: [...WALK, "MAGIC"], title: say("Trang sách bí mật", "The secret page"), task: say("Có một điệu bước cứ lặp đi lặp lại, mà không liền nhau. Viết vào sách!", "One set of moves comes back again and again. Write it in the book!"), hint: say("Tìm nhóm bước giống nhau trước, rồi xem giữa chúng có gì.", "Find the moves that repeat, then see what comes between them."), make: ({ pick }) => ({ main: code(["M F M", "M R M", "M L M", "M F M F M", "M R M L M"][pick(5)]), magic: code(["F L F R", "F R F L", "F F L F", "F F R F"][pick(4)]), magicSlots: 4, carve: { gems: 1 } }) },
  pouch: { hard: 3, needs: "8-1", blocks: [...LOOPS, "BAG_LOOP"], title: say("Vườn hạt lạ", "The seed path"), task: say("Đoạn sau dài bằng số hạt nhặt được. Lúc nhiều lúc ít, cứ hỏi chiếc túi!", "The last road is as long as the seeds you find. Just ask the bag!"), hint: say("Đoạn đầu lúc nào cũng dài như nhau, đoạn sau thì không.", "The first road is always the same length. The second is not."), make: ({ pick }) => ({ main: code(loop(4 + pick(2), "F"), "LR"[pick(2)], bagLoop("F")), paths: 2, carve: { seeds: 0.6 } }) },
  spiral: { hard: 3, needs: "8-3", blocks: [...LOOPS, "ADD", "BAG_LOOP"], title: say("Vòng xoáy", "The whirl"), task: say("Đoạn sau dài hơn đoạn trước một bước, xoáy mãi ra ngoài!", "Each road is one step longer than the last, whirling outwards!"), hint: say("Mỗi vòng: thêm 1, đi theo số trong túi, rồi rẽ.", "Each round: add 1, walk as far as the bag says, then turn."), make: ({ pick }) => ({ main: [loop(3 + pick(2), "A", bagLoop("F"), "LR"[pick(2)])], carve: { gems: 2 } }) },
  twoask: { hard: 3, needs: "3-3", blocks: [...WALK, "SPELL", "UNTIL", "IF_BLOCKED"], title: say("Hai câu hỏi", "Two questions"), task: say("Bị chặn thì phá, hay bị chặn thì rẽ? Hai đường này có cả hai!", "Blocked: break it, or turn? These two roads have both!"), hint: say("Thử phép trước. Vẫn còn bị chặn thì đó là khúc rẽ.", "Try the spell first. Still blocked? Then it is a corner."), make: ({ pick }) => ({ main: [until(ifBlocked("S"), ifBlocked("LR"[pick(2)]), "F")], paths: 2, both: true, carve: { rounds: 5 + pick(2), corners: true } }) },
  frost: { hard: 3, needs: "4-2", blocks: [...WALK, "SPELL", "UNTIL", "IF_SNOW"], title: say("Tuyết và pha lê", "Snow and crystal"), task: say("Tuyết báo trước có pha lê, còn hoa thì báo phải rẽ. Đi thôi!", "Snow warns of a crystal wall, flowers tell me to turn. Let's go!"), hint: say("Mỗi ngăn của nấm hai mùa giữ một việc khác nhau.", "Each side of the two-season mushroom holds a different job."), make: ({ pick }) => ({ main: [until("F", ifSnow("S", "LR"[pick(2)]))], paths: 2, both: true, carve: { rounds: 4 + pick(2) } }) },
  tempest: { hard: 3, needs: "9-4", blocks: [...WALK, "WAIT_UNTIL", "UNTIL"], title: say("Bão mây", "Cloud storm"), task: say("Mây đến lúc nào chẳng biết, chuông reo ở đâu cũng chẳng hay!", "Who knows when the clouds come, or where the bells will ring!"), hint: say("Chờ thông đường rồi bước. Khúc rẽ thì dặn chuông.", "Wait until clear, then step. Leave the corners to the bell."), make: ({ pick }) => ({ main: [until("U F")], bell: code("LR"[pick(2)]), paths: 2, both: true, carve: { rounds: 5 + pick(2), bells: 0.35 } }) },
  duo: { hard: 3, needs: "10-3", blocks: [F, "LOOP", "WAIT_UNTIL", "UNTIL", "SEND"], title: say("Bíp giữ cửa", "Beep at the door"), task: say("Mây và cửa chặn đường. Nhắn Bíp giữ nút, còn mình lo nhìn đường!", "Clouds and a door block the way. Ask Beep to hold the button!"), hint: say("Nhắn tin trước tiên, rồi chờ thông đường trước mỗi bước.", "Send the message first, then wait until clear before every step."), make: ({ pick }) => {
    const n = 3 + pick(2), side = () => { const w = 5 + pick(2), row = Array(w).fill("."); row[1 + pick(w - 2)] = "G"; const spot = 1 + pick(w - 2); if (row[spot] === ".") row[spot] = String(3 + pick(5)); return [`>${row.join("").slice(1)}*`, "", `e${".".repeat(n - 1)}P`]; };
    return { main: code("T", until("U F")), pal: [loop(n, "F")], palSlots: 2, paths: 2, rows: side };
  } },
};

/* ---------- ráp thành màn ---------- */
const flat = (list = []) => list.flatMap((b) => [b, ...flat(b.body), ...flat(b.other)]);

// Cánh đồng mở: rải đá, tinh thể và sao, rồi tìm đường ngắn nhất.
function field({ random, pick }) {
  const w = 4 + pick(2), h = 4 + pick(2), grid = Array.from({ length: h }, () => Array(w).fill("."));
  for (const corner of [[0, 0], [0, w - 1], [h - 1, 0], [h - 1, w - 1]]) if (random() < 0.55) grid[corner[0]][corner[1]] = " ";
  const put = (ch) => { for (;;) { const r = pick(h), c = pick(w); if (grid[r][c] === ".") { grid[r][c] = ch; return; } } };
  put("^"); put("*"); put("g");
  if (random() < 0.5) put("g");
  for (let i = 0; i < 3 + pick(3); i++) put("#");
  const rows = grid.map((r) => r.join("")), path = solveFlat([parseMap(rows)], WALK, 11);
  return path && path.length >= 6 ? { maps: [rows], main: path.map((cmd) => code({ MOVE_FWD: "F", TURN_LEFT: "L", TURN_RIGHT: "R" }[cmd])[0]) } : null;
}

function attempt(name, kit) {
  const kind = KINDS[name], plan = name === "field" ? field(kit) : kind.make(kit);
  if (!plan) return null;
  const { main, magic, bell, pal, broken, must, paths = 1, both, tip } = plan;
  if (must && !main.some((b) => b.cmd === must)) return null;
  const maps = plan.maps ?? Array.from({ length: paths }, () => (plan.rows ? plan.rows() : carve(plan, { ...kit, ...plan.carve })));
  if (maps.some((m) => !m) || (paths > 1 && maps[0].join() === maps[1].join())) return null;
  if (tip) { // đi lùi: tinh thể nằm ở chỗ xa nhất phía trước
    const n = main.filter((b) => b.cmd === F).length, a = parseMap(maps[0]), [dx, dz] = DELTA[a.start.dir], w = Math.max(...maps[0].map((r) => r.length)), c = w - 1 - (a.start.x + dx * n), r = maps[0].length - 1 - (a.start.z + dz * n);
    maps[0][r] = maps[0][r].slice(0, c) + "g" + maps[0][r].slice(c + 1);
  }
  const answer = { main, ...(magic && { magic }), ...(bell && { bell }), ...(pal && { pal }) }, slots = countBlocks(main) + (kind.hard === 3 || must === "MOVE_BACK" ? 0 : 1);
  const step = ready({ task: kind.task, hint: kind.hint, maps, blocks: kind.blocks, slots, ...(plan.magicSlots && { magicSlots: plan.magicSlots }), ...(bell && { bellSlots: countBlocks(bell) + 1 }), ...(pal && { palSlots: plan.palSlots }), answer, ...(broken && { broken }) });
  const runs = step.arenas.map((a) => runProgram(answer, a)), all = runs.flatMap((r) => r.steps);
  if (runs.some((r) => r.result !== "won" || r.steps.length < 3 || r.steps.some((s) => s.type === "blocked"))) return null;
  if (broken && step.arenas.every((a) => runProgram(broken, a).result === "won")) return null;
  // Khái niệm của màn phải thật sự được dùng tới: câu hỏi có lúc trả lời có, có lúc không; chuông phải reo; chờ thì phải chờ thật.
  for (const { cmd, id } of flat(main)) if (cmd.startsWith("IF_") && new Set(all.filter((s) => s.id === id).map((s) => s.type)).size < 2) return null;
  if (runs.some((r) => flat(main).some((b) => b.cmd === "IF_BLOCKED" && !r.steps.some((s) => s.id === b.id && s.type === "yes")))) return null;
  if (bell && !runs.every((r) => r.steps.some((s) => s.type === "ring"))) return null;
  if (flat(main).some((b) => b.cmd.startsWith("WAIT")) && !runs.every((r) => r.steps.some((s) => s.type === "wait"))) return null;
  if (both && runs.some((r) => r.steps.length < 9)) return null;
  if (flat(main).some((b) => b.cmd === "BAG_LOOP") && runs.some((r) => !(r.steps.at(-1).bag > 1 && r.steps.at(-1).bag <= MAX_TIMES))) return null;
  if (paths > 1 && kind.needs === "8-1" && runs[0].steps.at(-1).bag === runs[1].steps.at(-1).bag) return null;
  const simple = kind.blocks.filter((c) => !CONTAINERS.has(c) && c !== "MAGIC" && c !== "SEND" && !PLAY.includes(c)), short = solveFlat(step.arenas, simple, kind.free ? step.par - 1 : slots);
  return short ? null : step; // có cách ngắn hơn lời giải mẫu, hoặc xếp thẳng hàng cũng thắng: bỏ
}

// Các kiểu chơi được: đúng mức khó, và mọi khối đều đã học. stars: số sao đã có, null là coi như học hết.
export const kindsFor = (hard, stars = null) => Object.keys(KINDS).filter((k) => KINDS[k].hard === hard && (!stars || stars[KINDS[k].needs]));

// Cùng số thì ra cùng một màn. last: kiểu của lần trước, để không lặp lại ngay.
export function randomLevel(seed, { hard = 1, stars = null, last = null, kind = null } = {}) {
  const random = randomFrom(seed), pick = (n) => Math.floor(random() * n), kit = { random, pick }, open = kindsFor(hard, stars), list = kind ? [kind] : open.length > 1 ? open.filter((k) => k !== last) : open.length ? open : ["field"];
  const look = LOOKS[pick(LOOKS.length)];
  for (let name = list[pick(list.length)], tries = 1; ; tries++) {
    if (tries % 400 === 0) name = list[pick(list.length)]; // kiểu này mãi không ra màn đẹp thì đổi kiểu
    const step = attempt(name, kit), { title, blocks } = KINDS[name];
    if (step) { const chapter = { id: "mystery", title: say("Hành tinh Bí Ẩn", "Mystery Planet") }; return { key: "random", kind: name, hard, look, chapter, title, news: blocks, steps: [{ ...step, chapter }] }; }
  }
}
