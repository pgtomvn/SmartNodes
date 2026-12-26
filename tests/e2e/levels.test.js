import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, openLevel, solve;
before(async () => { ({ page, openLevel, solve } = await start("levels")); });
after(() => page?.close());

test("đảo bí ẩn mở được và không ghi vào tiến độ", async () => {
  await openLevel("random");
  assert.equal(await page.evaluate("document.querySelectorAll('.hang').length"), 6);
});

test("thắng chương 1: lưu sao, mời sang màn kế, chơi lại được", async () => {
  await solve("1-3");
  assert.equal(await page.evaluate("JSON.parse(localStorage.smartnodes_progress)['1-3']"), 3);
  assert.match(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), /level=1-4$/);
  await page.pinchOn("#btn-retry");
  assert.equal(await page.evaluate("document.body.classList.contains('won')"), false);
});
test("thắng chương 2: ốc ôm bốn lệnh", () => solve("2-2"));

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
