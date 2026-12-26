import test from "node:test";
import assert from "node:assert/strict";
import { Slide } from "../../js/slide.js";

const run = (s, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) s.update(1 / 60); return s.value; };

test("sang trang thì trượt êm rồi dừng đúng chỗ, không vượt quá trang cuối", () => {
  const s = new Slide(0, 1);
  s.to(1);
  const early = run(s, 0.1);
  assert.ok(early > 0 && early < 0.5 && s.moving);
  assert.equal(run(s, 2), 1);
  assert.equal(s.moving, false);
  s.to(5);
  assert.equal(s.page, 1);
  s.to(0, true);
  assert.equal(s.value, 0);
});

test("kéo tay: dải trời đi theo, kéo quá mép thì nặng, thả ra thì sang trang hoặc trả về", () => {
  const s = new Slide(0, 1);
  s.hold(0.3);
  assert.equal(s.update(1 / 60), 0.3);
  s.hold(-0.4);
  assert.equal(s.update(1 / 60), -0.1);
  assert.deepEqual([0.05, 0.2, -0.2].map((by) => s.drop(by)), [0, 1, 0]);
  s.to(s.drop(0.05));
  assert.equal(run(s, 2), 0);
});
