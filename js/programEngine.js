// js/programEngine.js
// Luật chơi thuần: nhận chương trình và sân chơi, trả về từng bước. Không biết gì về 3D hay giao diện.
//
// Chương trình: { main, magic, bell, pal }, mỗi phần là một danh sách khối. magic: cuốn sách, chạy khi được gọi. bell: lời dặn cho chuông,
// tự chạy khi rồng giẫm lên ô chuông. pal: việc của Bíp, bắt đầu khi nhận tin và chạy cùng lúc với rồng. Khối: { id, cmd, times?, body?, other? }.
// Nhịp: việc nào rồng làm (bước, quay, phép, chờ, nhắn tin) cũng tốn một nhịp, câu hỏi thì không. Mỗi nhịp Bíp làm một việc.
// Khối trong CONTAINERS có body, tức là ôm các khối khác. IF_SNOW có thêm other: việc làm khi câu trả lời là không.

// dir: 0 = +z (đi xa khỏi người chơi), 1 = +x (bên trái màn hình), 2 = -z, 3 = -x. Quay trái là +1.
export const DELTA = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const CONTAINERS = new Set(["LOOP", "UNTIL", "IF_BLOCKED", "IF_SNOW", "BAG_LOOP"]);
const MAX_STEPS = 160, MAX_DEPTH = 12, MAX_WAIT = 12; // chờ quá bấy nhiêu nhịp mà đường không mở thì thôi
export const FERRY = 3; // mây qua lại: cứ ba nhịp ghé một lần

export const cellKey = (x, z) => `${x},${z}`;

export function startState({ start, pal }) {
  return { x: start.x, z: start.z, dir: start.dir, gems: [], broken: [], dust: [], bag: 0, tick: 0, ...(pal && { pal: { ...pal } }) };
}

// Còn mấy nhịp nữa mây mới tới ô này. 0: mây đang ở đây, hoặc ô này không phải chỗ của mây.
export function cloudIn(arena, tick, key) {
  const n = arena.clouds?.get(key);
  return n === undefined ? 0 : n ? Math.max(0, n - tick) : (FERRY - (tick % FERRY)) % FERRY;
}
// Cửa mở khi có bạn đứng trên nút.
export const gatesOpen = (arena, { x, z, pal }) => arena.plates.has(cellKey(x, z)) || (!!pal && arena.plates.has(cellKey(pal.x, pal.z)));

// Ô có đi vào được không. Ngoài sân, đá, pha lê chưa phá, mây chưa tới, cửa đang đóng và bạn kia đều chặn đường.
export function isBlocked(arena, state, x, z, who = "dragon") {
  const key = cellKey(x, z), other = who === "pal" ? state : state.pal;
  return !arena.tiles.has(key) || arena.rocks.has(key) || (arena.crystals.has(key) && !state.broken.includes(key))
    || cloudIn(arena, state.tick, key) > 0 || (!!arena.gates?.has(key) && !gatesOpen(arena, state)) || (!!other && other.x === x && other.z === z);
}

// Việc của Bíp, lấy ra từng nhịp một.
function* palTurns(list, trail = []) {
  for (const block of list) {
    if (block.cmd === "LOOP") for (let i = 1; i <= block.times; i++) yield* palTurns(block.body ?? [], [...trail, { id: block.id, round: i }]);
    else for (let i = block.cmd === "WAIT" ? block.times ?? 1 : 1; i > 0; i--) yield { block, trail };
  }
}

export const countBlocks = (list) => list.reduce((n, b) => n + 1 + countBlocks(b.body ?? []) + countBlocks(b.other ?? []), 0);

// Trả về { steps, result }.
// result: "won", "bumped" (đụng nên dừng), "gems" (tới sao nhưng thiếu tinh thể), "tired" (đi mãi không xong),
//         "stuck" (chờ mãi mà đường không mở), "short" (hết lệnh mà chưa tới), "empty" (không có bước nào).
// Mỗi bước: { cmd, id, type, x, z, dir, gems, broken, dust, bag, tick, won, trail }. bag: con số trên túi. tick: số nhịp đã qua.
// Có Bíp thì thêm pal: { x, z, dir } và palStep: { cmd, id, type, trail } là việc Bíp vừa làm trong nhịp đó.
// trail: các khối đang ôm bước này, kèm số vòng, hoặc other: true khi đang ở ngăn "không thì".
export function runProgram({ main, magic = [], bell = [], pal = [] }, arena, { maxSteps = MAX_STEPS, from = startState(arena) } = {}) {
  const steps = [];
  const { x, z, dir, gems, broken, dust, bag, tick, pal: friend } = from; // from có thể là một bước cũ, chỉ lấy phần trạng thái
  let state = { x, z, dir, gems, broken, dust, bag, tick, ...(friend && { pal: friend }) }, done = false, tired = false, stuck = false, ops = 0, turns = null; // turns: việc Bíp đang làm dở

  // Bíp làm việc của nhịp này.
  const palActs = () => {
    const next = turns?.next();
    if (!next || next.done) { turns = null; return null; }
    const { block, trail } = next.value, { pal: at } = state;
    if (block.cmd === "MOVE_FWD") {
      const [dx, dz] = DELTA[at.dir], x = at.x + dx, z = at.z + dz, key = cellKey(x, z);
      if (isBlocked(arena, state, x, z, "pal")) return { cmd: block.cmd, id: block.id, type: "blocked", trail };
      state = { ...state, pal: { ...at, x, z }, ...(arena.gems.has(key) && !state.gems.includes(key) && { gems: [...state.gems, key] }) };
      return { cmd: block.cmd, id: block.id, type: "move", trail };
    }
    if (block.cmd === "TURN_LEFT" || block.cmd === "TURN_RIGHT") { state = { ...state, pal: { ...at, dir: (at.dir + (block.cmd === "TURN_LEFT" ? 1 : 3)) % 4 } }; return { cmd: block.cmd, id: block.id, type: "turn", trail }; }
    return { cmd: block.cmd, id: block.id, type: "wait", trail };
  };

  // beat: bước này tốn một nhịp, nên Bíp cũng làm một việc.
  const push = (block, type, trail, beat = true) => {
    const palStep = beat && state.pal && type !== "blocked" ? palActs() : null;
    if (beat) state = { ...state, tick: state.tick + 1 };
    const key = cellKey(state.x, state.z), won = arena.goal === key && state.gems.length === arena.gems.size;
    steps.push({ cmd: block.cmd, id: block.id, type, ...state, ...(palStep && { palStep }), won, trail });
    if (won || type === "blocked" || palStep?.type === "blocked") done = true; // va đầu thì dừng ngay, để thấy đúng chỗ sai đầu tiên
    else if (steps.length >= maxSteps) done = tired = true;
  };
  const ahead = (back = false, far = 1) => {
    const [dx, dz] = DELTA[back ? (state.dir + 2) % 4 : state.dir];
    return [state.x + dx * far, state.z + dz * far];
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
    if (cmd === "MOVE_FWD" || cmd === "MOVE_BACK" || cmd === "JUMP") {
      const [x, z] = ahead(cmd === "MOVE_BACK", cmd === "JUMP" ? 2 : 1); // nhảy xa: qua đầu một ô, ô giữa có gì cũng được
      if (isBlocked(arena, state, x, z)) return push(block, "blocked", trail);
      const key = cellKey(x, z), found = arena.gems.has(key) && !state.gems.includes(key), seed = arena.dust.has(key) && !state.dust.includes(key);
      state = { ...state, x, z, ...(found && { gems: [...state.gems, key] }), ...(seed && { dust: [...state.dust, key], bag: state.bag + 1 }) };
      push(block, "move", trail);
      if (arena.bells.has(key) && !done) { push({ id: "bell", cmd: "BELL" }, "ring", trail, false); runList(bell, [...trail, { id: "bell" }], depth + 1); }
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
    if (cmd === "WAIT") { for (let i = block.times ?? 1; i > 0 && !done; i--) push(block, "wait", trail); return; }
    if (cmd === "WAIT_UNTIL") {
      for (let i = 0; !done && isBlocked(arena, state, ...ahead()); i++) { if (i === MAX_WAIT) { done = stuck = true; return; } push(block, "wait", trail); }
      if (!done) push(block, "clear", trail, false);
      return;
    }
    if (cmd === "SEND") { turns = null; push(block, "send", trail); turns = palTurns(pal); return; } // tin tới nơi thì nhịp sau Bíp mới bắt đầu
    if (cmd === "COLOR" || cmd === "DANCE") return push(block, "action", trail);
    if (cmd === "ADD") { state = { ...state, bag: state.bag + 1 }; return push(block, "add", trail); }
    if (cmd === "LOOP" || cmd === "UNTIL" || cmd === "BAG_LOOP") {
      const times = cmd === "LOOP" ? block.times : cmd === "UNTIL" ? Infinity : state.bag; // ốc nhìn túi một lần, lúc bắt đầu
      if (cmd === "BAG_LOOP") push(block, "peek", trail, false);
      for (let i = 1; i <= times && !done; i++) {
        const before = steps.length;
        runList(body, [...trail, { id, round: i, ...(cmd === "BAG_LOOP" && { of: times }) }], depth + 1);
        if (steps.length === before) return; // thân rỗng thì lặp bao nhiêu lần cũng vậy
      }
      return;
    }
    if (cmd === "IF_BLOCKED") {
      const blocked = isBlocked(arena, state, ...ahead());
      push(block, blocked ? "yes" : "no", trail, false);
      if (blocked && !done) runList(body, [...trail, { id }], depth + 1);
      return;
    }
    if (cmd === "IF_SNOW") {
      const snow = arena.snow.has(cellKey(state.x, state.z));
      push(block, snow ? "yes" : "no", trail, false);
      if (!done) runList(snow ? body : block.other ?? [], [...trail, { id, other: !snow }], depth + 1);
      return;
    }
    if (cmd === "MAGIC") {
      push(block, "call", trail, false);
      if (!done) runList(magic, [...trail, { id }], depth + 1);
      return;
    }
    throw new Error(`Lệnh không hợp lệ: ${cmd}`);
  };

  runList(main, [], 0);
  const last = steps.at(-1);
  const result = !last ? "empty" : last.won ? "won" : tired ? "tired" : stuck ? "stuck" : arena.goal === cellKey(last.x, last.z) ? "gems"
    : steps.some((s) => s.type === "blocked" || s.palStep?.type === "blocked") ? "bumped" : "short";
  return { steps, result };
}

// Khối Chờ được thử với đủ các số nhịp. Bíp không chạy trong phép tìm này.
// Đường ngắn nhất chỉ bằng các lệnh thẳng hàng, thắng trên MỌI sân cùng lúc. null nếu không có trong giới hạn.
// Dùng để bảo đảm màn chơi giải được, và để chứng minh màn vòng lặp, điều kiện, hàm thật sự cần khái niệm đó.
export function solveFlat(arenas, cmds, limit) {
  const timed = arenas.some((a) => a.clouds?.size), moves = cmds.flatMap((cmd) => (cmd === "WAIT" ? (timed ? [1, 2, 3, 4, 5].map((times) => ({ id: 0, cmd, times })) : []) : [{ id: 0, cmd }]));
  const id = (s) => `${s.x},${s.z},${s.dir}|${s.gems.length ? [...s.gems].sort() : ""}|${s.broken.length ? [...s.broken].sort() : ""}${timed ? `@${s.tick}` : ""}`;
  const isWon = (s, a) => a.goal === cellKey(s.x, s.z) && s.gems.length === a.gems.size;
  let layer = [{ states: arenas.map((a) => startState(a)), path: [] }];
  const seen = new Set();
  for (let depth = 1; depth <= limit; depth++) {
    const next = [];
    for (const { states, path } of layer)
      for (const move of moves) {
        const { cmd, times } = move;
        const after = states.map((s, i) => (isWon(s, arenas[i]) ? s : runProgram({ main: [move] }, arenas[i], { from: s }).steps.at(-1) ?? s));
        if (after.some((s, i) => s !== states[i] && s.type === "blocked")) continue;
        const key = after.map(id).join("/");
        if (seen.has(key)) continue;
        seen.add(key);
        if (after.every((s, i) => isWon(s, arenas[i]))) return [...path, times ? cmd + times : cmd];
        next.push({ states: after, path: [...path, times ? cmd + times : cmd] });
      }
    layer = next;
  }
  return null;
}
