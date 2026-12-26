// js/programEngine.js
// Luật chơi thuần: nhận chương trình và sân chơi, trả về từng bước. Không biết gì về 3D hay giao diện.
//
// Chương trình: { main, magic, bell }, mỗi phần là một danh sách khối. magic: cuốn sách, chạy khi được gọi. bell: lời dặn cho chuông,
// tự chạy khi rồng giẫm lên ô chuông. Khối: { id, cmd, times?, body?, other? }.
// Khối trong CONTAINERS có body, tức là ôm các khối khác. IF_SNOW có thêm other: việc làm khi câu trả lời là không.

// dir: 0 = +z (đi xa khỏi người chơi), 1 = +x (bên trái màn hình), 2 = -z, 3 = -x. Quay trái là +1.
export const DELTA = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const CONTAINERS = new Set(["LOOP", "UNTIL", "IF_BLOCKED", "IF_SNOW", "BAG_LOOP"]);
const MAX_STEPS = 160, MAX_DEPTH = 12;

export const cellKey = (x, z) => `${x},${z}`;

export function startState({ start }) {
  return { x: start.x, z: start.z, dir: start.dir, gems: [], broken: [], dust: [], bag: 0 };
}

// Ô có đi vào được không. Ngoài sân, đá và pha lê chưa phá đều chặn đường.
export function isBlocked(arena, state, x, z) {
  const key = cellKey(x, z);
  return !arena.tiles.has(key) || arena.rocks.has(key) || (arena.crystals.has(key) && !state.broken.includes(key));
}

export const countBlocks = (list) => list.reduce((n, b) => n + 1 + countBlocks(b.body ?? []) + countBlocks(b.other ?? []), 0);

// Trả về { steps, result }.
// result: "won", "bumped" (đụng nên dừng), "gems" (tới sao nhưng thiếu tinh thể), "tired" (đi mãi không xong),
//         "short" (hết lệnh mà chưa tới), "empty" (không có bước nào).
// Mỗi bước: { cmd, id, type, x, z, dir, gems, broken, dust, bag, won, trail }. bag: con số trên túi.
// trail: các khối đang ôm bước này, kèm số vòng, hoặc other: true khi đang ở ngăn "không thì".
export function runProgram({ main, magic = [], bell = [] }, arena, { maxSteps = MAX_STEPS, from = startState(arena) } = {}) {
  const steps = [];
  let state = from, done = false, tired = false, ops = 0;

  const push = (block, type, trail) => {
    const key = cellKey(state.x, state.z), won = arena.goal === key && state.gems.length === arena.gems.size;
    steps.push({ cmd: block.cmd, id: block.id, type, ...state, won, trail });
    if (won || type === "blocked") done = true; // va đầu thì dừng ngay, để thấy đúng chỗ sai đầu tiên
    else if (steps.length >= maxSteps) done = tired = true;
  };
  const ahead = (back = false) => {
    const [dx, dz] = DELTA[back ? (state.dir + 2) % 4 : state.dir];
    return [state.x + dx, state.z + dz];
  };

  const runList = (list, trail, depth) => {
    for (const block of list) {
      if (done) return;
      if (++ops > maxSteps * 8 || depth > MAX_DEPTH) { done = tired = true; return; } // vòng lặp rỗng hoặc sách tự gọi mình
      runBlock(block, trail, depth);
    }
  };

  const runBlock = (block, trail, depth) => {
    const { cmd, id, body = [] } = block;
    if (cmd === "MOVE_FWD" || cmd === "MOVE_BACK") {
      const [x, z] = ahead(cmd === "MOVE_BACK");
      if (isBlocked(arena, state, x, z)) return push(block, "blocked", trail);
      const key = cellKey(x, z), found = arena.gems.has(key) && !state.gems.includes(key), seed = arena.dust.has(key) && !state.dust.includes(key);
      state = { ...state, x, z, ...(found && { gems: [...state.gems, key] }), ...(seed && { dust: [...state.dust, key], bag: state.bag + 1 }) };
      push(block, "move", trail);
      if (arena.bells.has(key) && !done) { push({ id: "bell", cmd: "BELL" }, "ring", trail); runList(bell, [...trail, { id: "bell" }], depth + 1); }
      return;
    }
    if (cmd === "TURN_LEFT" || cmd === "TURN_RIGHT") {
      state = { ...state, dir: (state.dir + (cmd === "TURN_LEFT" ? 1 : 3)) % 4 };
      return push(block, "turn", trail);
    }
    if (cmd === "SPELL") {
      const key = cellKey(...ahead());
      if (arena.crystals.has(key) && !state.broken.includes(key)) state = { ...state, broken: [...state.broken, key] };
      return push(block, "spell", trail);
    }
    if (cmd === "COLOR" || cmd === "DANCE") return push(block, "action", trail);
    if (cmd === "ADD") { state = { ...state, bag: state.bag + 1 }; return push(block, "add", trail); }
    if (cmd === "LOOP" || cmd === "UNTIL" || cmd === "BAG_LOOP") {
      const times = cmd === "LOOP" ? block.times : cmd === "UNTIL" ? Infinity : state.bag; // ốc nhìn túi một lần, lúc bắt đầu
      if (cmd === "BAG_LOOP") push(block, "peek", trail);
      for (let i = 1; i <= times && !done; i++) {
        const before = steps.length;
        runList(body, [...trail, { id, round: i, ...(cmd === "BAG_LOOP" && { of: times }) }], depth + 1);
        if (steps.length === before) return; // thân rỗng thì lặp bao nhiêu lần cũng vậy
      }
      return;
    }
    if (cmd === "IF_BLOCKED") {
      const blocked = isBlocked(arena, state, ...ahead());
      push(block, blocked ? "yes" : "no", trail);
      if (blocked && !done) runList(body, [...trail, { id }], depth + 1);
      return;
    }
    if (cmd === "IF_SNOW") {
      const snow = arena.snow.has(cellKey(state.x, state.z));
      push(block, snow ? "yes" : "no", trail);
      if (!done) runList(snow ? body : block.other ?? [], [...trail, { id, other: !snow }], depth + 1);
      return;
    }
    if (cmd === "MAGIC") {
      push(block, "call", trail);
      if (!done) runList(magic, [...trail, { id }], depth + 1);
      return;
    }
    throw new Error(`Lệnh không hợp lệ: ${cmd}`);
  };

  runList(main, [], 0);
  const last = steps.at(-1);
  const result = !last ? "empty" : last.won ? "won" : tired ? "tired" : arena.goal === cellKey(last.x, last.z) ? "gems"
    : steps.some((s) => s.type === "blocked") ? "bumped" : "short";
  return { steps, result };
}

// Đường ngắn nhất chỉ bằng các lệnh thẳng hàng, thắng trên MỌI sân cùng lúc. null nếu không có trong giới hạn.
// Dùng để bảo đảm màn chơi giải được, và để chứng minh màn vòng lặp, điều kiện, hàm thật sự cần khái niệm đó.
export function solveFlat(arenas, cmds, limit) {
  const id = (s) => `${s.x},${s.z},${s.dir}|${s.gems.length ? [...s.gems].sort() : ""}|${s.broken.length ? [...s.broken].sort() : ""}`;
  const isWon = (s, a) => a.goal === cellKey(s.x, s.z) && s.gems.length === a.gems.size;
  let layer = [{ states: arenas.map((a) => startState(a)), path: [] }];
  const seen = new Set();
  for (let depth = 1; depth <= limit; depth++) {
    const next = [];
    for (const { states, path } of layer)
      for (const cmd of cmds) {
        const after = states.map((s, i) => (isWon(s, arenas[i]) ? s : runProgram({ main: [{ id: 0, cmd }] }, arenas[i], { from: s }).steps[0]));
        if (after.some((s, i) => s !== states[i] && s.type === "blocked")) continue;
        const key = after.map(id).join("/");
        if (seen.has(key)) continue;
        seen.add(key);
        if (after.every((s, i) => isWon(s, arenas[i]))) return [...path, cmd];
        next.push({ states: after, path: [...path, cmd] });
      }
    layer = next;
  }
  return null;
}
