import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { GUIDES } from "../../js/guides.js";

let page, openLevel, press;
before(async () => { ({ page, openLevel, press } = await start("guide")); });
after(() => page?.close());

const open = "!!document.querySelector('#guide.show')";
const know = (list) => page.evaluate(`localStorage.smartnodes_guides = ${JSON.stringify(JSON.stringify(list))}`);
const heading = () => page.evaluate("document.querySelector('.guide-head h2').textContent");

test("vào màn có khối mới thì bảng tự mở ở đúng khối đó, khối đang chạy sáng lên", async () => {
  await know(["MOVE_FWD"]);
  await openLevel("3-1", 1);
  await page.until(open, "bảng tự mở");
  assert.equal(await heading(), "Ốc Tìm Sao");
  assert.equal(await page.evaluate("document.querySelector('.badge').getClientRects().length"), 1);
  await page.until("document.querySelector('.chip.on')", "khối trong đoạn mẫu sáng lên", 6000);
  await page.shot("guide-new");
  await page.pinchOn("#guide .next-page");
  assert.equal(await page.evaluate(open), false);
});

const teaches = () => page.evaluate("document.querySelector('#guide .show-me').getClientRects().length > 0");

test("Hành tinh Hai Mùa: máy đã biết khối rồi thì vào màn vẫn giới thiệu, có nút Chỉ mình cách làm", async () => {
  await know([...Object.keys(GUIDES), "?"]);
  await openLevel("4-1", 1);
  await page.until(open, "bảng tự mở");
  assert.equal(await heading(), await page.evaluate(`(async () => (await import("/js/missions.js")).BLOCKS.IF_SNOW.label.vi)()`));
  assert.equal(await teaches(), true);
  await page.pinchOn("#guide .tab:nth-child(1)");
  assert.equal(await heading(), "Tiến");
  assert.equal(await teaches(), false, "khối cũ thì không có nút Chỉ mình cách làm");
  await page.pinchOn("#guide .close");
});

test("bước sau thì không tự mở nữa, nút chấm than mở lại đúng khối mới của màn", async () => {
  await openLevel("3-1");
  assert.equal(await page.evaluate(open), false);
  await page.pinchOn("#btn-guide");
  assert.equal(await page.evaluate(open), true);
  assert.equal(await heading(), "Ốc Tìm Sao");
  assert.equal(await teaches(), true);
  const bad = await page.evaluate("[...document.querySelectorAll('#guide .tab, #guide .close, #guide .cta')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 55 || r.height < 55 || r.top < 0 || r.bottom > innerHeight; }).length");
  assert.equal(bad, 0);
  await page.pinchOn("#guide .close");
  assert.equal(await page.evaluate(open), false);
});

test("hai khối mới thì giới thiệu lần lượt, phím tắt cũng dùng được", async () => {
  await know(["MOVE_FWD"]);
  await openLevel("1-2", 1);
  await page.until(open, "bảng tự mở");
  assert.equal(await heading(), "Quay trái");
  await press(" ", "Space");
  assert.equal(await heading(), "Quay phải");
  await press(" ", "Space");
  assert.equal(await page.evaluate(open), false);
  await press("i");
  assert.equal(await page.evaluate(open), true);
  await press("Escape", "Escape");
  assert.equal(await page.evaluate(open), false);
  assert.ok(await page.evaluate("location.pathname.endsWith('/code.html')"));
});

test("màn không có khối mới thì không hiện nút chấm than, phím I vẫn mở được", async () => {
  await know(Object.keys(GUIDES));
  await openLevel("2-2");
  assert.equal(await page.evaluate("document.getElementById('btn-guide').getClientRects().length"), 0);
  await press("i");
  assert.equal(await page.evaluate(open), true);
  assert.equal(await teaches(), false);
  await press("i");
  assert.equal(await page.evaluate(open), false);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
