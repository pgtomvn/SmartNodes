import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, CHAPTERS, LEVELS, STEPS, levelFrom, nextLevel, randomLevel } from "../../js/missions.js";
import { CONTAINERS, countBlocks, isBlocked, runProgram, solveFlat, startState } from "../../js/programEngine.js";

const flat = (list = []) => list.flatMap((b) => [b, ...flat(b.body), ...flat(b.other)]);
const all = ({ main, magic, bell }) => [...flat(main), ...flat(magic), ...flat(bell)];
const wins = (program, step) => step.arenas.every((a) => runProgram(program, a).result === "won");
const each = Object.entries(LEVELS).flatMap(([key, level]) => level.steps.map((step, i) => ({ key, i, step, name: `màn ${key} bước ${i + 1}` })));

for (const { key, i, step, name } of each) {
  test(`${name}: lời giải mẫu thắng, không đụng đâu cả, vừa số khối và chỉ dùng khối có trong màn`, () => {
    const runs = step.arenas.map((a) => runProgram(step.answer, a));
    assert.ok(wins(step.answer, step), runs.map((r) => r.result).join());
    assert.ok(runs.every((r) => r.steps.every((s) => s.type !== "blocked")), "lời giải mẫu mà còn va đầu");
    assert.ok(countBlocks(step.answer.main) <= step.slots);
    assert.ok(countBlocks(step.answer.magic ?? []) <= (step.magicSlots ?? 0));
    assert.ok(countBlocks(step.answer.bell ?? []) <= (step.bellSlots ?? 0));
    assert.equal(!!step.bellSlots, step.arenas.some((a) => a.bells.size > 0), "có chuông thì phải có chỗ dặn, và ngược lại");
    for (const { cmd } of all(step.answer)) assert.ok(step.blocks.includes(cmd), cmd);
  });

  test(`${name}: bản đồ hợp lệ, lời nói đủ hai thứ tiếng và vừa khung thoại`, () => {
    for (const a of step.arenas) {
      assert.ok(a.goal && a.start);
      assert.ok(!isBlocked(a, startState(a), a.start.x, a.start.z));
      assert.ok(a.bounds.maxX < 8 && a.bounds.maxZ < 7, "sân quá to thì ô sẽ quá nhỏ");
    }
    for (const text of [step.task, step.hint]) for (const lang of ["vi", "en"]) assert.ok(text[lang].length > 10 && text[lang].length <= 100, `${text[lang]} ${lang}: ${text[lang].length} ký tự`);
  });

  // Cái cốt lõi: nếu xếp thẳng hàng mà vẫn thắng thì bước đó không dạy được khái niệm.
  if (!key.startsWith("1-") && !step.straight) test(`${name}: không thể thắng nếu chỉ xếp lệnh thẳng hàng`, () => {
    const simple = step.blocks.filter((c) => !CONTAINERS.has(c) && c !== "MAGIC");
    assert.equal(solveFlat(step.arenas, simple, step.slots), null);
  });
  else test(`${name}: lời giải mẫu là ngắn nhất`, () => {
    assert.equal(solveFlat(step.arenas, step.blocks, step.slots)?.length, step.par);
  });

  if (step.broken) test(`${name}: phần cho sẵn chưa thắng được, và vẫn vừa chỗ`, () => {
    assert.ok(!step.broken.main || !wins(step.broken, step));
    assert.ok(countBlocks(step.broken.bell ?? []) <= (step.bellSlots ?? 0));
    assert.ok(countBlocks(step.broken.main ?? []) <= step.slots && countBlocks(step.broken.magic ?? []) <= (step.magicSlots ?? 0));
  });
  else assert.ok(i !== 0 || !key.endsWith("-4"), `${name} phải là bài sửa lỗi`);
}

test("mỗi màn có ba bước, mỗi bước chỉ thêm nhiều nhất hai khối chưa gặp, và chỉ gặp khối mới ở bước làm quen hoặc bước chính", () => {
  const met = new Set();
  for (const level of Object.values(LEVELS)) {
    assert.equal(level.steps.length, STEPS.length);
    for (const [i, step] of level.steps.entries()) {
      const fresh = step.blocks.filter((b) => !met.has(b));
      assert.ok(fresh.length <= 2 && (i === 0 || !fresh.length), `${level.key} bước ${i + 1}: ${fresh}`);
      fresh.forEach((b) => met.add(b));
    }
  }
});

test("màn nào dạy khối mới thì được ghi lại, để hiện nút chấm than", () => {
  assert.deepEqual(Object.values(LEVELS).filter((l) => l.news.length).map((l) => `${l.key} ${l.news}`), ["1-1 MOVE_FWD", "1-2 TURN_LEFT,TURN_RIGHT", "2-1 LOOP", "3-1 UNTIL", "3-2 IF_BLOCKED", "3-3 SPELL", "4-1 IF_SNOW", "5-1 BELL", "7-1 MAGIC", "8-1 BAG_LOOP", "8-2 ADD"]);
});

test("màn có hai bản đồ thì hai bản đồ cần hai cách đi khác nhau", () => {
  for (const { key, step, name } of each) if ("34".includes(key[0]) && step.arenas.length > 1)
    assert.notDeepEqual(...step.arenas.map((a) => solveFlat([a], step.blocks.filter((c) => !CONTAINERS.has(c)), 16)), name);
});

// Vòng lặp chỉ ôm lệnh thẳng hàng, không lồng nhau, không dùng túi. Trả về true nếu cách đó vẫn thắng được trong số khối cho phép.
function solveWithoutNesting({ arenas, blocks, slots }) {
  const simple = blocks.filter((c) => !CONTAINERS.has(c) && c !== "MAGIC" && c !== "ADD"), moves = simple.map((cmd) => ({ cost: 1, list: [{ id: 0, cmd }] })), bodies = [[]];
  for (let n = 1, layer = [[]]; n <= Math.min(4, slots - 1); n++) { layer = layer.flatMap((b) => simple.map((cmd) => [...b, { id: 0, cmd }])); bodies.push(...layer); }
  if (blocks.includes("UNTIL")) for (const body of bodies.slice(1)) moves.push({ cost: 1 + body.length, list: [{ id: 0, cmd: "UNTIL", body }] });
  if (blocks.includes("LOOP")) for (const body of bodies.slice(1)) for (let times = 2; times <= 5; times++) moves.push({ cost: 1 + body.length, list: [{ id: 0, cmd: "LOOP", times, body }] });
  const id = (s) => (s.won ? "xong" : `${s.x},${s.z},${s.dir}|${[...s.gems].sort()}|${[...s.broken].sort()}`), layers = Array.from({ length: slots + 1 }, () => []), seen = new Set();
  layers[0].push(arenas.map((a) => startState(a)));
  for (let used = 0; used <= slots; used++) for (const states of layers[used]) {
    const key = states.map(id).join("/");
    if (seen.has(key)) continue;
    seen.add(key);
    if (states.every((s) => s.won)) return true;
    for (const { cost, list } of moves) if (used + cost <= slots) {
      const after = states.map((s, i) => (s.won ? s : runProgram({ main: list }, arenas[i], { from: s }).steps.at(-1)));
      if (after.every((s) => s.won || s.type !== "blocked")) layers[used + cost].push(after);
    }
  }
  return false;
}

test("hành tinh Chuông, Vành Đai và Vườn Sao: không dặn chuông, không lồng vòng lặp, không dùng túi thì không thắng được", () => {
  assert.deepEqual(each.filter(({ key, step }) => ["5", "6", "8"].includes(key[0]) && solveWithoutNesting(step)).map((e) => e.name), []);
});

test("vòng lặp lồng nhau và sách phép chưa xuất hiện trước hành tinh dạy nó", () => {
  const nests = (list = [], inside = false) => list.some((b) => ["LOOP", "UNTIL", "BAG_LOOP"].includes(b.cmd) ? inside || nests(b.body, true) : nests(b.body, inside) || nests(b.other, inside));
  for (const { key, step, name } of each) {
    if (key < "6") assert.ok(!nests(step.answer.main), name);
    if (key < "7") assert.ok(!step.blocks.includes("MAGIC"), name);
  }
});

test("mỗi hành tinh có 4 màn, màn cuối là sửa lỗi rồi ôn tập", () => {
  for (const c of CHAPTERS) {
    assert.equal(c.levels.length, 4);
    assert.ok(c.levels[3].steps[0].broken && c.levels[3].steps[1].broken && !c.levels[3].steps[2].broken);
    for (const text of [c.title, c.idea, c.about]) assert.ok(text.vi && text.en);
  }
});

test("màn nào cũng có câu ghi nhớ ngắn, đủ hai thứ tiếng", () => {
  for (const l of Object.values(LEVELS)) for (const lang of ["vi", "en"]) assert.ok(l.title[lang] && l.learn[lang].length > 15 && l.learn[lang].length <= 72, `${l.key} ${lang}: ${l.learn[lang].length}`);
});

test("màn kế tiếp nối qua chương sau, màn cuối không hứa thêm", () => {
  assert.equal(nextLevel("1-1"), "1-2");
  assert.equal(nextLevel("1-4"), "2-1");
  assert.equal(nextLevel("4-4"), "5-1");
  assert.equal(nextLevel("8-4"), null);
});

test("đường link sai thì về màn đầu", () => {
  for (const v of ["9-9", "", null, "toString", "2"]) assert.equal(levelFrom(v), "1-1", String(v));
  assert.equal(levelFrom("3-2"), "3-2");
  assert.equal(levelFrom("random"), "random");
});

test("đảo bí ẩn: 40 bản đồ ngẫu nhiên đều giải được, cùng số thì ra cùng bản đồ", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const [step] = randomLevel(seed).steps;
    assert.ok(wins(step.answer, step), `seed ${seed}`);
    assert.ok(step.par <= step.slots);
  }
  assert.deepEqual(randomLevel(7).steps[0].arenas, randomLevel(7).steps[0].arenas);
});

test("mọi khối đều có tên hai thứ tiếng", () => { for (const b of Object.values(BLOCKS)) assert.ok(b.label.vi && b.label.en && b.art); });
