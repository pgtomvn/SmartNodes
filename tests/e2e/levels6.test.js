import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels6")); });
after(() => page?.close());

test("thắng Mây Trôi: chờ đúng số nhịp", () => solve("9-2"));
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
