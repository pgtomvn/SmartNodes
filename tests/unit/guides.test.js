import test from "node:test";
import assert from "node:assert/strict";
import { GUIDES } from "../../js/guides.js";
import { BLOCKS, LEVELS, parseMap, randomLevel } from "../../js/missions.js";
import { runProgram } from "../../js/programEngine.js";

test("khối nào có trong một màn cũng có lời giải thích", () => {
  const used = new Set([...Object.values(LEVELS), ...[1, 2, 3, 4, 5].map(randomLevel)].flatMap((l) => l.steps.flatMap((s) => s.blocks)));
  for (const cmd of used) assert.ok(GUIDES[cmd], `thiếu ${cmd}`);
});

test("đoạn mẫu chạy đúng luật và tới được ngôi sao trên mọi sân của nó", () => {
  for (const [cmd, { maps, main, magic, bell }] of Object.entries(GUIDES)) {
    const all = (list = []) => list.flatMap((b) => [b.cmd, ...all(b.body), ...all(b.other)]);
    assert.ok(cmd === "BELL" ? bell?.length : all(main).includes(cmd), `${cmd}: đoạn mẫu phải dùng chính khối này`);
    for (const rows of maps) {
      assert.equal(runProgram({ main, magic, bell }, parseMap(rows)).result, "won", `${cmd} trên ${JSON.stringify(rows)}`);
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
