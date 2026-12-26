import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels3")); });
after(() => page?.close());

test("thắng Vườn Sao: màn cuối cùng mời bay sang Hành tinh Bí Ẩn", async () => {
  await solve("8-4");
  assert.equal(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), "map.html?fly=8#garden");
});
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
