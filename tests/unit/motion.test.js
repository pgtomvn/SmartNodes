import test from "node:test";
import assert from "node:assert/strict";
import { Spring, follow } from "../../js/motion.js";

const run = (fps, seconds, options) => {
  const s = new Spring(0, options);
  s.target = 1;
  let peak = 0;
  for (let i = 0; i < fps * seconds; i++) peak = Math.max(peak, s.update(1 / fps));
  return { value: s.value, peak };
};

test("lò xo tới đích, và không vọt quá khi damping = 1", () => {
  const { value, peak } = run(60, 2, { frequency: 2 });
  assert.ok(Math.abs(value - 1) < 1e-3);
  assert.ok(peak < 1.001);
});

test("damping nhỏ thì nảy qua đích rồi mới dừng", () => {
  const { value, peak } = run(60, 4, { frequency: 2, damping: 0.4 });
  assert.ok(peak > 1.1);
  assert.ok(Math.abs(value - 1) < 1e-2);
});

test("chuyển động giống nhau ở 20 và 120 khung hình mỗi giây", () => {
  const slow = run(20, 0.3, { frequency: 3, damping: 0.5 }).value, fast = run(120, 0.3, { frequency: 3, damping: 0.5 }).value;
  assert.ok(Math.abs(slow - fast) < 0.03, `${slow} và ${fast}`);
  assert.ok(Math.abs((1 - follow(5, 0.1)) ** 2 - (1 - follow(5, 0.2))) < 1e-9);
});
