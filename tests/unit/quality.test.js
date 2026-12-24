import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS, QualityMeter } from "../../js/quality.js";

const run = (meter, ms, seconds) => { for (let t = 0; t < seconds * 1000; t += ms) meter.frame(ms); return meter.level; };

test("máy vẽ kịp thì giữ nguyên chất lượng", () => assert.equal(run(new QualityMeter(), 16.7, 30), 0));
test("máy chậm thì hạ dần tới mức thấp nhất rồi dừng", () => assert.equal(run(new QualityMeter(), 90, 30), LEVELS.length - 1));
test("vài khung chậm lúc mới nạp, hoặc thẻ bị ẩn, thì không hạ", () => {
  const meter = new QualityMeter();
  for (let i = 0; i < 4; i++) meter.frame(400);
  meter.frame(60_000);
  assert.equal(run(meter, 16.7, 10), 0);
});
