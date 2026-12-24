import test from "node:test";
import assert from "node:assert/strict";
import { MISSIONS, levelFrom, nextLevel } from "../../js/missions.js";
import { runProgram, startState } from "../../js/programEngine.js";

// Tìm lời giải ngắn nhất chỉ bằng các khối di chuyển có trong màn.
function solve(mission) {
  const moves = mission.blocks.map((b) => b.id).filter((id) => /^(MOVE|TURN)_/.test(id));
  const key = (s) => `${s.x},${s.z},${s.dir}`;
  const queue = [{ state: startState(mission), path: [] }], seen = new Set([key(queue[0].state)]);
  while (queue.length) {
    const { state, path } = queue.shift();
    for (const cmd of moves) {
      const [step] = runProgram([cmd], mission, state);
      if (step.won) return [...path, cmd];
      if (!seen.has(key(step))) { seen.add(key(step)); queue.push({ state: step, path: [...path, cmd] }); }
    }
  }
  return null;
}

for (const [level, mission] of Object.entries(MISSIONS)) {
  test(`màn ${level} giải được trong số ô lệnh cho phép`, () => {
    const answer = solve(mission);
    assert.ok(answer, "không có lời giải");
    assert.ok(answer.length <= mission.slotCount, `cần ${answer.length} lệnh, chỉ có ${mission.slotCount} ô`);
    assert.equal(runProgram(answer, mission).at(-1).won, true);
  });

  test(`màn ${level} đặt điểm xuất phát, đích và tường hợp lệ`, () => {
    const { bounds: b, start, goal, obstacles } = mission.arena;
    const inside = (c) => c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ;
    const walls = new Set(obstacles.map((o) => `${o.x},${o.z}`));
    for (const c of [start, goal, ...obstacles]) assert.ok(inside(c), JSON.stringify(c));
    for (const c of [start, goal]) assert.ok(!walls.has(`${c.x},${c.z}`));
  });

  test(`màn ${level} có tên và mục tiêu để hiển thị`, () => {
    for (const text of [mission.title, mission.objective, ...mission.blocks.map((b) => b.label)]) assert.ok(text.vi && text.en);
  });
}

test("màn cuối không hứa màn tiếp theo", () => {
  const levels = Object.keys(MISSIONS).map(Number);
  assert.equal(nextLevel(Math.min(...levels)), 2);
  assert.equal(nextLevel(Math.max(...levels)), null);
});

test("số màn sai trên đường link thì về màn 1", () => {
  for (const v of ["3", "0", "-1", "abc", "", null, "1.5"]) assert.equal(levelFrom(v), 1, String(v));
  assert.equal(levelFrom("2"), 2);
});
