import test from "node:test";
import assert from "node:assert/strict";
import { fitStage } from "../../js/stageSize.js";

// Cỡ thật của vài máy, đã trừ thanh của trình duyệt ở vài dòng.
const PHONES = [[667, 375], [667, 331], [844, 390], [932, 430], [800, 360], [800, 304], [915, 412]], TABLETS = [[1024, 768], [1133, 744], [1180, 820], [1280, 800], [1366, 1024]];

test("điện thoại nằm ngang: trang rộng ít nhất 1040 x 520 và phủ kín màn hình", () => {
  for (const [w, h] of PHONES) {
    const s = fitStage(w, h);
    assert.ok(s.width >= 1040 && s.height >= 520 && s.scale <= 1, `${w}x${h}`);
    assert.ok(s.width * s.scale >= w - 1e-6 && s.height * s.scale >= h - 1e-6 && s.width * s.scale < w + 1 && s.height * s.scale < h + 1, `${w}x${h} vừa khít`);
    assert.equal(s.turn, false);
  }
});

test("dựng đứng thì máy nào cũng nhắc xoay, trang giữ cỡ như lúc nằm ngang", () => {
  assert.deepEqual(fitStage(390, 844), { ...fitStage(844, 390), turn: true });
  assert.deepEqual(fitStage(820, 1180), { ...fitStage(1180, 820), turn: true });
});

test("máy tính bảng: rộng ít nhất 1024, máy lớn thì giữ nguyên cỡ", () => {
  for (const [w, h] of TABLETS) { const s = fitStage(w, h); assert.ok(s.width >= 1024 && s.height >= 650 && !s.turn, `${w}x${h}`); }
  assert.deepEqual(fitStage(1180, 820), { width: 1180, height: 820, scale: 1, turn: false });
});
