import test from "node:test";
import assert from "node:assert/strict";
import { isFist, isPinching } from "../../js/gesture.js";
import { makeHand } from "../hands.js";

const VIDEO = { width: 640, height: 480 };
// Cỡ lòng bàn tay theo chiều cao khung hình: ngồi gần, vừa, xa.
const SIZES = [0.35, 0.18, 0.08];

for (const size of SIZES) {
  test(`tay mở, cỡ ${size}: không chụm, không nắm`, () => {
    const hand = makeHand("open", { size });
    assert.equal(isPinching(hand, VIDEO, false), false);
    assert.equal(isFist(hand, VIDEO), false);
  });
  test(`tay chụm, cỡ ${size}: nhận là chụm`, () => {
    assert.equal(isPinching(makeHand("pinch", { size }), VIDEO, false), true);
  });
  test(`tay nắm, cỡ ${size}: nhận là nắm`, () => {
    assert.equal(isFist(makeHand("fist", { size }), VIDEO), true);
  });
}

test("đang chụm thì hé nhẹ vẫn giữ, đang mở thì hé nhẹ chưa tính là chụm", () => {
  const loose = makeHand("loose", { size: 0.18 });
  assert.equal(isPinching(loose, VIDEO, true), true);
  assert.equal(isPinching(loose, VIDEO, false), false);
});
