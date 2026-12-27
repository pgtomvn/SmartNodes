import test from "node:test";
import assert from "node:assert/strict";
import { GUIDES } from "../../js/guides.js";
import { BLOCKS, LEVELS, ownRails, parseMap } from "../../js/missions.js";
import { KINDS } from "../../js/mystery.js";
import { Program } from "../../js/program.js";
import { lead, lessonFor } from "../../js/coach.js";
import { runProgram } from "../../js/programEngine.js";

test("khối nào có trong một màn cũng có lời giải thích", () => {
  const used = new Set([...Object.values(LEVELS).flatMap((l) => l.steps.flatMap((s) => [...s.blocks, ...ownRails(s)])), ...Object.values(KINDS).flatMap((k) => k.blocks)]);
  for (const cmd of used) assert.ok(GUIDES[cmd], `thiếu ${cmd}`);
});

// Bảng tự mở ở bước một, nên khối mới phải có mặt ngay từ bước ấy, và phải có bài cho tay ảo chỉ.
test("khối nào lần đầu xuất hiện cũng được giới thiệu ngay ở bước một và có bài hướng dẫn", () => {
  const seen = new Set();
  for (const [key, { news, steps }] of Object.entries(LEVELS)) {
    const [first, ...later] = steps.map((s) => [...s.blocks, ...ownRails(s)]), fresh = first.filter((cmd) => !seen.has(cmd));
    assert.deepEqual([...new Set(fresh)], news, key);
    fresh.forEach((cmd) => seen.add(cmd));
    for (const cmd of later.flat()) assert.ok(seen.has(cmd), `${key}: ${cmd} chỉ mới có ở bước sau`);
    if (news.length) assert.ok(lessonFor(`${key}/1`, news, steps[0].blocks), `${key} thiếu bài hướng dẫn`);
  }
});

// Bấm "Chỉ mình cách làm" lúc nào thì tay ảo cũng phải chỉ ra ngay một việc, dù đường ray trống hay đã có sẵn khối.
test("bài hướng dẫn nào cũng có việc để chỉ ngay khi vừa bấm", () => {
  let checked = 0;
  for (const [key, { news, steps }] of Object.entries(LEVELS)) for (const [i, step] of steps.entries()) {
    const list = news.length && lessonFor(`${key}/${i + 1}`, news, step.blocks);
    if (!list) continue;
    for (const program of [new Program(step), Object.assign(new Program(step), structuredClone(step.answer))]) {
      const c = { program, blocks: { active: "main" }, running: () => false }, [first] = lead(list, c);
      assert.ok(!first.when || first.when(c), `${key} bước ${i + 1}: tay ảo đứng chờ ở "${first.text.vi}"`);
      checked++;
    }
  }
  assert.ok(checked > 60, `${checked}`);
});

test("đoạn mẫu chạy đúng luật và tới được ngôi sao trên mọi sân của nó", () => {
  for (const [cmd, { maps, main, magic, bell, pal }] of Object.entries(GUIDES)) {
    const all = (list = []) => list.flatMap((b) => [b.cmd, ...all(b.body), ...all(b.other)]);
    assert.ok(cmd === "BELL" ? bell?.length : cmd === "PAL" ? pal?.length : all(main).includes(cmd), `${cmd}: đoạn mẫu phải dùng chính khối này`);
    for (const rows of maps) {
      assert.equal(runProgram({ main, magic, bell, pal }, parseMap(rows)).result, "won", `${cmd} trên ${JSON.stringify(rows)}`);
      assert.ok(rows.length <= 3 && Math.max(...rows.map((r) => r.length)) <= 6, `${cmd}: sân quá to`);
    }
  }
});

test("lời giải thích ngắn, có cả hai thứ tiếng", () => {
  for (const [cmd, { text }] of Object.entries(GUIDES)) {
    assert.ok(BLOCKS[cmd]);
    for (const lang of ["vi", "en"]) assert.ok(text[lang].length > 20 && text[lang].length <= 125, `${cmd} ${lang}: ${text[lang].length} ký tự`);
  }
});
