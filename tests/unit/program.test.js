import test from "node:test";
import assert from "node:assert/strict";
import { Program } from "../../js/program.js";
import { LEVELS } from "../../js/missions.js";
import { currentLevel, isOpen, loadStars, saveStars, starsFor } from "../../js/progress.js";

test("đặt khối vào trong ốc, tìm lại được và đếm đủ", () => {
  const p = new Program(LEVELS["2-2"]), snail = p.create("LOOP"), step = p.create("MOVE_FWD");
  p.insert("main", 0, snail);
  p.insert(snail.id, 0, step);
  assert.deepEqual([p.find(step.id).list, p.find(step.id).root, p.size, p.room("main")], [snail.id, "main", 2, 4]);
});

test("nhấc ốc lên thì mang theo cả khối bên trong", () => {
  const p = new Program(LEVELS["2-4"]), { block } = p.remove(p.main[0].id);
  assert.equal(block.body.length, 3);
  assert.equal(p.size, 0);
});

test("hết chỗ thì từ chối, tính cả khối bên trong", () => {
  const p = new Program(LEVELS["1-1"]);
  for (let i = 0; i < 5; i++) { const b = p.create("MOVE_FWD"); assert.equal(p.refuse("main", b), null); p.insert("main", 0, b); }
  assert.equal(p.refuse("main", p.create("MOVE_FWD")), "say.full");
});

test("sách phép không tự gọi mình", () => {
  const p = new Program(LEVELS["4-3"]), snail = p.create("LOOP");
  snail.body.push(p.create("MAGIC"));
  assert.equal(p.refuse("magic", snail), "say.selfbook");
  assert.equal(p.refuse("main", snail), null);
});

test("số trên vỏ ốc quay vòng từ 2 tới 5", () => {
  const p = new Program(LEVELS["2-1"]), snail = p.create("LOOP");
  p.insert("main", 0, snail);
  const seen = [snail.times];
  for (let i = 0; i < 4; i++) { p.turnShell(snail.id); seen.push(snail.times); }
  assert.deepEqual(seen, [2, 3, 4, 5, 2]);
});

test("sửa màn lỗi rồi làm lại thì về đúng chương trình cho sẵn, không đụng dữ liệu gốc", () => {
  const p = new Program(LEVELS["4-4"]);
  p.remove(p.magic[0].id);
  p.turnShell(p.main[0].id);
  p.restart();
  assert.deepEqual([p.magic.length, p.main[0].times], [4, 3]);
});

const storage = (value) => ({ value, getItem() { return this.value ?? null; }, setItem(_, v) { this.value = v; } });

test("tiến độ chỉ ghi khi tốt hơn, dữ liệu hỏng thì coi như chưa chơi", () => {
  const s = storage();
  assert.equal(saveStars("1-1", 3, s), 3);
  assert.equal(saveStars("1-1", 1, s), 3);
  assert.deepEqual(loadStars(s), { "1-1": 3 });
  for (const bad of ["{hỏng", "null", "[1]", "5"]) assert.deepEqual(loadStars(storage(bad)), {});
});

test("số sao theo số khối", () => assert.deepEqual([3, 4, 5, 6, 9].map((n) => starsFor(n, 4)), [3, 3, 2, 2, 1]));

test("mở khoá: đầu chương luôn mở, sau đó theo thứ tự", () => {
  assert.deepEqual(["1-1", "1-2", "3-1", "random"].map((k) => isOpen(k, {})), [true, false, true, true]);
  assert.equal(isOpen("1-2", { "1-1": 1 }), true);
  assert.equal(currentLevel({}), "1-1");
  assert.equal(currentLevel({ "1-1": 1, "1-2": 2, "1-3": 1, "1-4": 1 }), "2-1");
});
