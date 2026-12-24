import test from "node:test";
import assert from "node:assert/strict";
import { countBlocks, runProgram, solveFlat } from "../../js/programEngine.js";
import { parseMap } from "../../js/missions.js";

let n = 0;
const b = (cmd, extra) => ({ id: `t${++n}`, cmd, ...extra });
const F = () => b("MOVE_FWD"), L = () => b("TURN_LEFT"), R = () => b("TURN_RIGHT"), S = () => b("SPELL");
const loop = (times, ...body) => b("LOOP", { times, body }), until = (...body) => b("UNTIL", { body }), ifBlocked = (...body) => b("IF_BLOCKED", { body });
const run = (main, map, magic) => runProgram({ main, magic }, parseMap(map));
const cmds = (r) => r.steps.map((s) => s.cmd);

test("tới đích thì dừng, không chạy các lệnh còn lại", () => {
  const r = run([F(), F(), F()], ["*", ".", "^"]);
  assert.equal(r.result, "won");
  assert.equal(r.steps.length, 2);
});

test("trái và phải khớp với màn hình", () => {
  assert.equal(run([L(), F()], ["*^"]).result, "won");
  assert.equal(run([R(), F()], ["^*"]).result, "won");
});

test("đá, mép sân và chỗ không có ô đều chặn", () => {
  for (const map of [["#", "^"], ["^"], [" ", "^"]]) {
    const r = run([F()], [...map.slice(0, -1), "^*"]);
    assert.deepEqual([r.steps[0].type, r.result], ["blocked", "bumped"]);
  }
});

test("tới sao mà thiếu tinh thể thì chưa thắng", () => {
  assert.equal(run([F()], ["*", "^g"]).result, "gems");
  assert.equal(run([R(), F(), L(), L(), F(), R(), F()], ["*", "^g"].map((r) => r.padEnd(2))).result, "won");
});

test("Phép sao phá pha lê ngay phía trước, chỉ pha lê đó", () => {
  assert.equal(run([F(), F()], ["*", "x", "^"]).result, "bumped");
  assert.equal(run([S(), F(), F()], ["*", "x", "^"]).result, "won");
  assert.equal(run([S(), F(), F(), F()], ["*", "x", "x", "^"]).result, "bumped");
});

test("vòng lặp chạy cả nhóm lệnh rồi mới sang vòng sau", () => {
  const r = run([loop(3, F(), R())], ["...", ".^.", "*.."]);
  assert.deepEqual(cmds(r).slice(0, 4), ["MOVE_FWD", "TURN_RIGHT", "MOVE_FWD", "TURN_RIGHT"]);
  assert.deepEqual(r.steps.map((s) => s.trail[0].round), [1, 1, 2, 2, 3, 3]);
});

test("Ốc Tìm Sao lặp tới khi tới sao, dài ngắn đều được", () => {
  for (const map of [["*", "^"], ["*", ".", ".", ".", "^"]]) assert.equal(run([until(F())], map).result, "won");
});

test("Nấm Nếu chỉ chạy lệnh bên trong khi bị chặn", () => {
  assert.deepEqual(cmds(run([ifBlocked(R()), F()], [".", "^*"])), ["IF_BLOCKED", "MOVE_FWD"]);
  assert.deepEqual(cmds(run([ifBlocked(R()), F()], ["#.", "^*"])), ["IF_BLOCKED", "TURN_RIGHT", "MOVE_FWD"]);
});

test("Sách phép gọi được nhiều lần, và bước bên trong biết ai gọi", () => {
  const call = b("MAGIC"), r = run([call, b("MAGIC")], ["*", ".", "^"], [F()]);
  assert.equal(r.result, "won");
  assert.deepEqual(r.steps[1].trail, [{ id: call.id }]);
});

test("lặp vô tận, vòng rỗng và sách tự gọi mình đều kết thúc", () => {
  assert.equal(run([until(R())], ["*", "^"]).result, "tired");
  assert.equal(run([until()], ["*", "^"]).result, "empty");
  assert.equal(run([until(loop(5))], ["*", "^"]).result, "empty");
  assert.equal(run([b("MAGIC")], ["*", "^"], [b("MAGIC")]).result, "tired");
});

test("đếm khối tính cả khối nằm bên trong", () => assert.equal(countBlocks([F(), loop(2, F(), ifBlocked(R()))]), 5));

test("lệnh lạ thì báo lỗi thay vì im lặng bỏ qua", () => assert.throws(() => run([b("FLY")], ["*^"]), /FLY/));

test("solveFlat tìm lời giải đúng cho mọi sân cùng lúc", () => {
  const maps = [["*", "x", "^g"], ["* ", ". ", "^g"]].map(parseMap);
  const path = solveFlat(maps, ["MOVE_FWD", "TURN_LEFT", "TURN_RIGHT", "SPELL"], 12);
  for (const arena of maps) assert.equal(runProgram({ main: path.map((c) => b(c)) }, arena).result, "won");
});
