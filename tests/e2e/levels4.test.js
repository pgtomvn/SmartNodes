import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels4")); });
after(() => page?.close());

test("thắng Hai Mùa: khối hai ngăn", () => solve("4-2"));
test("thắng Chuông: xếp lời dặn vào hàng chuông", () => solve("5-2"));
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
