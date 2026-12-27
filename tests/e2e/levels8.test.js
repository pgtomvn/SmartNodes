import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels8")); });
after(() => page?.close());

test("thắng Mây Trôi: ôn tập có mây, phà và chuông", () => solve("9-4"));
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
