import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../../js/missions.js";
import { HARD, KINDS, kindsFor, randomLevel } from "../../js/mystery.js";
import { countBlocks, runProgram } from "../../js/programEngine.js";

const flat = (list = []) => list.flatMap((b) => [b, ...flat(b.body), ...flat(b.other)]);
const all = ({ main, magic, bell, pal }) => [main, magic, bell, pal].flatMap(flat);
const wins = (program, step) => step.arenas.every((a) => runProgram(program, a).result === "won");

for (const [kind, { hard, blocks, task, hint, needs }] of Object.entries(KINDS)) test(`hành tinh Bí Ẩn, kiểu ${kind}: 12 màn đều giải được, đủ chỗ, chỉ dùng khối có trên kệ`, () => {
  assert.ok(needs in LEVELS && HARD[hard - 1]);
  for (const text of [task, hint]) for (const lang of ["vi", "en"]) assert.ok(text[lang] && text[lang].length <= 100, `${lang}: ${text[lang].length} chữ`);
  const maps = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const { steps: [step] } = randomLevel(seed, { hard, kind });
    maps.add(JSON.stringify(step.maps));
    assert.ok(wins(step.answer, step), `seed ${seed}`);
    assert.ok(countBlocks(step.answer.main) <= step.slots && countBlocks(step.answer.magic ?? []) <= (step.magicSlots ?? 0) && countBlocks(step.answer.bell ?? []) <= (step.bellSlots ?? 0) && countBlocks(step.answer.pal ?? []) <= (step.palSlots ?? 0));
    for (const { cmd } of all(step.answer)) assert.ok(blocks.includes(cmd), cmd);
    if (step.broken) assert.ok(!wins({ ...step.answer, ...step.broken }, step), "đoàn tàu hỏng mà vẫn thắng");
  }
  assert.ok(maps.size > 6, `chỉ có ${maps.size} bản đồ khác nhau`);
});

test("hành tinh Bí Ẩn: cùng số thì ra cùng màn, không lặp kiểu vừa chơi, khối chưa học thì không gặp", () => {
  for (const hard of [1, 2, 3]) {
    assert.deepEqual(randomLevel(7, { hard }).steps[0].arenas, randomLevel(7, { hard }).steps[0].arenas);
    const partOne = Object.fromEntries(Object.keys(LEVELS).filter((k) => !LEVELS[k].chapter.part).map((k) => [k, 1])), open = kindsFor(hard, partOne);
    assert.ok(open.length >= 4, `mức ${hard} chỉ có ${open.length} kiểu`);
    for (const k of open) assert.ok(!KINDS[k].blocks.some((b) => ["WAIT", "WAIT_UNTIL", "SEND"].includes(b)), k);
    for (let seed = 1; seed <= 12; seed++) { const { kind } = randomLevel(seed, { hard, stars: partOne, last: open[0] }); assert.ok(open.includes(kind) && kind !== open[0]); }
  }
});
