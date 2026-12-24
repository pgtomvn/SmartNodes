import test from "node:test";
import assert from "node:assert/strict";
import { runProgram } from "../../js/programEngine.js";

// Sân 3x3, bắt đầu ở (0,0) nhìn về +z. Tường ở (1,0). Đích ở (0,2).
const mission = {
  arena: { bounds: { minX: 0, maxX: 2, minZ: 0, maxZ: 2 }, start: { x: 0, z: 0, dir: 0 }, goal: { x: 0, z: 2 }, obstacles: [{ x: 1, z: 0 }] },
};
const last = (steps) => steps.at(-1);

test("tiến hai ô tới đích thì thắng", () => {
  const steps = runProgram(["MOVE_FWD", "MOVE_FWD"], mission);
  assert.deepEqual([last(steps).x, last(steps).z, last(steps).won], [0, 2, true]);
});

test("tới đích thì dừng, không chạy các lệnh còn lại", () => {
  assert.equal(runProgram(["MOVE_FWD", "MOVE_FWD", "MOVE_BACK"], mission).length, 2);
});

test("đụng tường thì đứng yên và báo bị chặn", () => {
  const [, move] = runProgram(["TURN_LEFT", "MOVE_FWD"], mission);
  assert.deepEqual([move.type, move.x, move.z], ["blocked", 0, 0]);
});

test("không đi ra ngoài sân được", () => {
  const [step] = runProgram(["MOVE_BACK"], mission);
  assert.deepEqual([step.type, step.x, step.z], ["blocked", 0, 0]);
});

test("quay trái rồi quay phải thì về hướng cũ", () => {
  assert.equal(last(runProgram(["TURN_LEFT", "TURN_RIGHT"], mission)).dir, 0);
});

test("NẾU TRỐNG bỏ qua lệnh kế tiếp khi NHÌN TRƯỚC thấy tường", () => {
  const steps = runProgram(["TURN_LEFT", "SCAN", "IF_CLEAR", "MOVE_FWD", "TURN_RIGHT"], mission);
  assert.deepEqual(steps.map((s) => s.cmd), ["TURN_LEFT", "SCAN", "IF_CLEAR", "TURN_RIGHT"]);
  assert.equal(steps[1].blocked, true);
});

test("NẾU TRỐNG cho chạy lệnh kế tiếp khi phía trước trống", () => {
  const steps = runProgram(["SCAN", "IF_CLEAR", "MOVE_FWD"], mission);
  assert.deepEqual([last(steps).type, last(steps).z], ["move", 1]);
});

test("LÀM LẠI 2 chạy lại hai lệnh gần nhất", () => {
  const steps = runProgram(["TURN_LEFT", "TURN_LEFT", "REPEAT_2"], mission);
  assert.deepEqual(steps.map((s) => s.cmd), ["TURN_LEFT", "TURN_LEFT", "TURN_LEFT", "TURN_LEFT"]);
  assert.equal(last(steps).dir, 0);
});

test("mỗi bước biết nó thuộc ô lệnh nào, kể cả khi có ô trống xen giữa", () => {
  const steps = runProgram([null, "MOVE_FWD", null, "TURN_LEFT", "REPEAT_2"], mission);
  assert.deepEqual(steps.map((s) => s.slot), [1, 3, 4, 4]);
});

test("chạy tiếp được từ trạng thái cuối của lần trước", () => {
  const first = runProgram(["MOVE_FWD"], mission);
  assert.equal(last(runProgram(["MOVE_FWD"], mission, last(first))).won, true);
});

test("lệnh lạ thì báo lỗi thay vì im lặng bỏ qua", () => {
  assert.throws(() => runProgram(["FLY"], mission), /FLY/);
});
