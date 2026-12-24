import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, CHAPTERS, LEVELS, levelFrom, nextLevel, randomLevel } from "../../js/missions.js";
import { CONTAINERS, countBlocks, isBlocked, runProgram, solveFlat, startState } from "../../js/programEngine.js";

const flat = (list) => list.flatMap((b) => [b, ...flat(b.body ?? [])]);
const all = ({ main, magic = [] }) => [...flat(main), ...flat(magic)];
const wins = (program, level) => level.arenas.every((a) => runProgram(program, a).result === "won");

for (const [key, level] of Object.entries(LEVELS)) {
  test(`màn ${key}: lời giải mẫu thắng, vừa số khối và chỉ dùng khối có trong màn`, () => {
    assert.ok(wins(level.answer, level), level.arenas.map((a) => runProgram(level.answer, a).result).join());
    assert.ok(countBlocks(level.answer.main) <= level.slots);
    assert.ok(countBlocks(level.answer.magic ?? []) <= (level.magicSlots ?? 0));
    for (const { cmd } of all(level.answer)) assert.ok(level.blocks.includes(cmd), cmd);
  });

  test(`màn ${key}: bản đồ hợp lệ, có đủ chữ hai thứ tiếng`, () => {
    for (const a of level.arenas) {
      assert.ok(a.goal && a.start);
      assert.ok(!isBlocked(a, startState(a), a.start.x, a.start.z));
    }
    for (const text of [level.title, level.task, level.hint]) assert.ok(text.vi && text.en);
  });

  // Cái cốt lõi: nếu xếp thẳng hàng mà vẫn thắng thì màn đó không dạy được khái niệm.
  if (!key.startsWith("1-")) test(`màn ${key}: không thể thắng nếu chỉ xếp lệnh thẳng hàng`, () => {
    const simple = level.blocks.filter((c) => !CONTAINERS.has(c) && c !== "MAGIC");
    assert.equal(solveFlat(level.arenas, simple, level.slots), null);
  });

  if (level.broken) test(`màn ${key}: chương trình cho sẵn sai thật`, () => {
    assert.ok(!wins(level.broken, level));
    assert.ok(countBlocks(level.broken.main) <= level.slots);
  });
}

test("chương 3: hai bản đồ cần hai cách đi khác nhau", () => {
  for (const [key, l] of Object.entries(LEVELS)) if (key.startsWith("3-") && l.blocks.includes("IF_BLOCKED"))
    assert.notDeepEqual(...l.arenas.map((a) => solveFlat([a], l.blocks.filter((c) => !CONTAINERS.has(c)), 14)), key);
});

test("mỗi chương có 4 màn và kết thúc bằng một màn sửa lỗi", () => {
  for (const c of CHAPTERS) { assert.equal(c.levels.length, 4); assert.ok(c.levels[3].broken); assert.ok(c.title.vi && c.title.en); }
});

test("màn kế tiếp nối qua chương sau, màn cuối không hứa thêm", () => {
  assert.equal(nextLevel("1-1"), "1-2");
  assert.equal(nextLevel("1-4"), "2-1");
  assert.equal(nextLevel("4-4"), null);
});

test("đường link sai thì về màn đầu", () => {
  for (const v of ["9-9", "", null, "toString", "2"]) assert.equal(levelFrom(v), "1-1", String(v));
  assert.equal(levelFrom("3-2"), "3-2");
  assert.equal(levelFrom("random"), "random");
});

test("đảo bí ẩn: 40 bản đồ ngẫu nhiên đều giải được, cùng số thì ra cùng bản đồ", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const level = randomLevel(seed);
    assert.ok(wins(level.answer, level), `seed ${seed}`);
    assert.ok(level.par <= level.slots);
  }
  assert.deepEqual(randomLevel(7).arenas, randomLevel(7).arenas);
});

test("mọi khối đều có tên hai thứ tiếng", () => { for (const b of Object.values(BLOCKS)) assert.ok(b.label.vi && b.label.en && b.art); });
