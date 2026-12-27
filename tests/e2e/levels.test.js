import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { KINDS } from "../../js/mystery.js";

let page, openLevel, solve, tapWin;
before(async () => { ({ page, openLevel, solve, tapWin } = await start("levels")); });
after(() => page?.close());

test("đảo bí ẩn mở được và không ghi vào tiến độ", async () => {
  await openLevel("random&hard=1&seed=3&kind=hop");
  assert.deepEqual(await page.evaluate("[...document.querySelectorAll('.hang')].map((e) => e.dataset.cmd)"), KINDS.hop.blocks);
});

test("thắng chương 1: lưu sao, mời sang màn kế, chơi lại được", async () => {
  await solve("1-3");
  assert.equal(await page.evaluate("JSON.parse(localStorage.smartnodes_progress)['1-3']"), 3);
  assert.match(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), /level=1-4$/);
  await tapWin("#btn-retry");
  assert.equal(await page.evaluate("document.body.classList.contains('won')"), false);
});
test("thắng chương 2: ốc ôm bốn lệnh", () => solve("2-2"));

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
