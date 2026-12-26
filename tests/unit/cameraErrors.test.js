import test from "node:test";
import assert from "node:assert/strict";
import { explainCameraError } from "../../js/cameraErrors.js";

const named = (name) => Object.assign(new Error("x"), { name });
const cases = [
  ["NotAllowedError", /cho phép/i],
  ["NotFoundError", /không tìm thấy camera/i],
  ["NotReadableError", /ứng dụng khác/i],
  ["TrackerLoadError", /mạng/i],
  ["CameraLostError", /mất kết nối/i],
];
for (const [name, expected] of cases)
  test(`${name} có hướng dẫn riêng bằng hai thứ tiếng`, () => {
    const { title, help } = explainCameraError(named(name));
    assert.match(`${title.vi} ${help.vi}`, expected);
    assert.ok(title.en && help.en && title.en !== title.vi);
  });

test("lỗi lạ vẫn có hướng dẫn", () => {
  const { title, help } = explainCameraError(new Error("boom"));
  assert.ok(title.vi && help.vi && title.en && help.en);
});
