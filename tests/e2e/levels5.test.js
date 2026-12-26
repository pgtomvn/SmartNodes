import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels5")); });
after(() => page?.close());

test("thắng Vành Đai: ốc ôm ốc", () => solve("6-2"));
test("thắng Pha Lê: ốc gọi sách", () => solve("7-2"));
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
