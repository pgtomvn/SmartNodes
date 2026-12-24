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
  test(`${name} có hướng dẫn riêng bằng tiếng Việt`, () => {
    const { title, help } = explainCameraError(named(name));
    assert.match(`${title} ${help}`, expected);
  });

test("lỗi lạ vẫn có hướng dẫn", () => {
  const { title, help } = explainCameraError(new Error("boom"));
  assert.ok(title && help);
});
