import test from "node:test";
import assert from "node:assert/strict";
import { DECOR, FRAMES, starPoints, swirl } from "../../js/pixel/decorArt.js";

const SIZES = [0.5, 0.6, 0.85, 1, 1.3, 1.5, 1.8];
const NEW = ["launchpad", "snailstation", "mushhouse", "observatory", "flag", "satellite", "rover", "helmetpot", "spiraltree", "fossil", "windmill", "glowshrooms", "fern", "lantern", "bluecrystal", "meteor", "egg"];
const OLD = ["tree", "pine", "bush", "mushroom", "crystal", "rock", "gem", "flower", "tuft", "lamp", "snail", "rocket", "star"];
const filled = (p, xs, ys) => ys.some((y) => xs.some((x) => p.get(x, y)));
const span = (n) => Array.from({ length: n }, (_, i) => i);
// Mọi khung của mọi món ở mọi cỡ.
const each = (fn, sizes = SIZES) => { for (const [name, draw] of Object.entries(DECOR)) for (const s of sizes) for (const f of span(FRAMES[name] ?? 1)) fn(FRAMES[name] ? draw(s, f) : draw(s), `${name} cỡ ${s} khung ${f}`); };

test("đủ tên cũ và mới", () => {
  for (const name of [...OLD, ...NEW]) assert.equal(typeof DECOR[name], "function", name);
  assert.equal(typeof starPoints, "function");
  assert.equal(typeof swirl, "function");
});

test("món nào cũng có hình và chạm hàng cuối", () => each((p, at) => {
  assert.ok(p.a.filter(Boolean).length > 5, `${at} trống`);
  assert.ok(filled(p, span(p.w), [p.h - 1]), `${at} lơ lửng`);
}));

test("không món nào bị cắt ở mép trái, phải, trên", () => each((p, at) => {
  assert.ok(!filled(p, [0], span(p.h)), `${at} chạm mép trái`);
  assert.ok(!filled(p, [p.w - 1], span(p.h)), `${at} chạm mép phải`);
  assert.ok(!filled(p, span(p.w), [0]), `${at} chạm mép trên`);
}));

test("màu nào cũng là mã sáu chữ số", () => each((p, at) => {
  for (const c of p.a) if (c) assert.match(c, /^#[0-9a-f]{6}$/i, at);
}, [0.75]));

test("các khung của một món cùng cỡ, và có chuyển động thật", () => {
  for (const [name, count] of Object.entries(FRAMES)) {
    assert.ok(DECOR[name], `${name} không có trong DECOR`);
    for (const s of SIZES) {
      const list = span(count).map((f) => DECOR[name](s, f));
      assert.equal(new Set(list.map((p) => `${p.w}x${p.h}`)).size, 1, `${name} cỡ ${s} đổi khổ giữa các khung`);
      assert.ok(new Set(list.map((p) => p.a.join())).size > 1, `${name} cỡ ${s} đứng yên`);
      assert.deepEqual(DECOR[name](s).a, list[0].a, `${name} không ghi khung thì phải là khung 0`);
    }
  }
});

test("tham số cũ vẫn dùng được: màu lá, màu pha lê, miệng hố, lửa, độ xoay", () => {
  const leaf = ["#ffc46b", "#f08a35", "#c05c25"], same = (a, b) => a.w === b.w && a.h === b.h && a.a.join() === b.a.join();
  for (const name of ["tree", "pine", "bush", "crystal"]) assert.ok(leaf.some((c) => DECOR[name](1, leaf).a.includes(c)), name);
  assert.ok(DECOR.flower(1, "#ffd75c").a.includes("#ffd75c"));
  assert.ok(!same(DECOR.rock(1, 0), DECOR.rock(1, 1)));
  assert.ok(!same(DECOR.gem(1), DECOR.gem(1, 0.3)));
  assert.ok(!same(DECOR.star(1), DECOR.star(1, 0.8)));
  const [off, low, high] = [0, 2, 4].map((n) => DECOR.rocket(1.5, n));
  assert.ok(!same(off, low) && !same(low, high));
  assert.deepEqual([low.w, low.h, high.w, high.h], [off.w, off.h, off.w, off.h]);
});
