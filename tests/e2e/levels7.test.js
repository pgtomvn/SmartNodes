import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { randomLevel } from "../../js/mystery.js";

let page, solve, openLevel, build, landed;
before(async () => { ({ page, solve, openLevel, build, landed } = await start("levels7")); });
after(() => page?.close());

test("thắng Hải Đăng: nhắn Bíp, hai bạn cùng chạy", async () => {
  await solve("10-1");
  assert.match(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), /level=10-2$/);
});
test("thắng màn bí ẩn: đếm thêm một màn ở đúng mức, không ghi sao, màn kế vẫn cùng mức", async () => {
  await openLevel("random&hard=2&seed=5&kind=ferry", 1);
  await build(randomLevel(5, { hard: 2, kind: "ferry" }).steps[0].answer);
  await landed();
  const before = await page.evaluate("localStorage.smartnodes_progress");
  await page.pinchOn("#btn-run");
  await page.noHand();
  await page.until("document.querySelector('#mission-overlay.show')", "thắng", 40000);
  assert.equal(await page.evaluate("localStorage.smartnodes_mystery"), '{"2":1}');
  assert.equal(await page.evaluate("localStorage.smartnodes_progress"), before);
  assert.equal(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), "code.html?level=random&hard=2");
});
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
