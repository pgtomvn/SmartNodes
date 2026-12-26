import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, solve;
before(async () => { ({ page, solve } = await start("levels2")); });
after(() => page?.close());

test("thắng chương 3: một chương trình đi được cả hai con đường", () => solve("3-3"));
test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
