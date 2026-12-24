// js/programEngine.js
// Luật chơi thuần: nhận chương trình và màn chơi, trả về từng bước. Không biết gì về 3D hay giao diện.

// dir: 0 = +z, 1 = +x, 2 = -z, 3 = -x. Quay trái là +1.
const DELTA = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const REPEAT = { REPEAT_2: 2, REPEAT_3: 3 };
const ACTIONS = new Set(["LASER", "COLOR", "DANCE"]);

export function startState(mission) {
  const { x, z, dir } = mission.arena.start;
  return { x, z, dir, blocked: false };
}

function isBlocked({ bounds: b, obstacles }, x, z) {
  return x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ || obstacles.some((o) => o.x === x && o.z === z);
}

// commands: mảng theo ô lệnh, ô trống là null.
// Mỗi bước: { cmd, slot, type, x, z, dir, blocked, won }. Dừng ngay khi tới đích.
export function runProgram(commands, mission, from = startState(mission)) {
  const { arena } = mission;
  const queue = commands.map((cmd, slot) => ({ cmd, slot })).filter((c) => c.cmd);
  const steps = [];
  const history = [];
  let state = { x: from.x, z: from.z, dir: from.dir, blocked: !!from.blocked };

  const push = (cmd, slot, type) => {
    const won = state.x === arena.goal.x && state.z === arena.goal.z;
    steps.push({ cmd, slot, type, ...state, won });
    return won;
  };

  const execute = (cmd, slot) => {
    if (cmd === "MOVE_FWD" || cmd === "MOVE_BACK") {
      const [dx, dz] = DELTA[cmd === "MOVE_FWD" ? state.dir : (state.dir + 2) % 4];
      if (isBlocked(arena, state.x + dx, state.z + dz)) return push(cmd, slot, "blocked");
      state = { ...state, x: state.x + dx, z: state.z + dz };
      return push(cmd, slot, "move");
    }
    if (cmd === "TURN_LEFT" || cmd === "TURN_RIGHT") {
      state = { ...state, dir: (state.dir + (cmd === "TURN_LEFT" ? 1 : 3)) % 4 };
      return push(cmd, slot, "turn");
    }
    if (cmd === "SCAN") {
      const [dx, dz] = DELTA[state.dir];
      state = { ...state, blocked: isBlocked(arena, state.x + dx, state.z + dz) };
      return push(cmd, slot, "scan");
    }
    if (ACTIONS.has(cmd)) return push(cmd, slot, "action");
    throw new Error(`Lệnh không hợp lệ: ${cmd}`);
  };

  for (let i = 0; i < queue.length; i++) {
    const { cmd, slot } = queue[i];
    if (cmd === "IF_CLEAR") {
      if (push(cmd, slot, "check")) return steps;
      if (state.blocked) i++; // phía trước bị chặn: bỏ qua lệnh kế tiếp
    } else if (REPEAT[cmd]) {
      for (const again of history.slice(-REPEAT[cmd])) if (execute(again, slot)) return steps;
    } else {
      if (execute(cmd, slot)) return steps;
      history.push(cmd);
    }
  }
  return steps;
}
