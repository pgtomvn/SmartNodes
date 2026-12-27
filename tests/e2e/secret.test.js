// Nút bí mật của người làm game: bình thường không hiện, mở bằng Ctrl + Alt + V.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, openLevel;
before(async () => { ({ page, openLevel } = await start("secret")); });
after(() => page?.close());
const toggle = () => page.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "v", code: "KeyV", ctrlKey: true, altKey: true, bubbles: true, cancelable: true }))`);
const shown = () => page.evaluate("!!document.querySelector('#btn-secret')?.getClientRects().length"), stars = () => page.evaluate("Object.keys(JSON.parse(localStorage.smartnodes_progress ?? '{}')).length");

test("không ai thấy nút khi chưa mở; mở rồi thì xong màn ngay, đủ ba sao", async () => {
  await page.evaluate(`localStorage.smartnodes_progress = '{"1-1":2}'`);
  await openLevel("1-2", 1);
  assert.equal(await shown(), false);
  await toggle();
  assert.equal(await shown(), true);
  await page.pinchOn("#btn-secret");
  await page.shot("secret");
  const bad = await page.evaluate("[...document.querySelectorAll('#secret button')].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight || r.right > innerWidth || !e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).map((e) => e.textContent)");
  assert.deepEqual(bad, []);
  await page.pinchOn("#secret .secret-now .cta");
  await page.until("document.querySelector('#mission-overlay.show')", "thắng", 15000);
  assert.equal(await page.evaluate("JSON.parse(localStorage.smartnodes_progress)['1-2']"), 3);
});

test("xong một hành tinh bất kỳ, rồi trả lại tiến độ thật", async () => {
  await page.goto("map.html");
  assert.equal(await shown(), true, "nhớ là đã mở");
  await page.evaluate("document.getElementById('btn-secret').click()");
  await page.evaluate("document.querySelectorAll('#secret .secret-name')[4].click()");
  await page.until("location.hash === '#bell' && document.body?.classList.contains('ready')", "tới hành tinh vừa xong");
  assert.equal(await stars(), 20);
  await page.evaluate("document.querySelector('#storybook.show .close')?.click(); document.getElementById('btn-secret').click(); document.querySelector('#secret > .tool:last-child').click()");
  await page.until("Object.keys(JSON.parse(localStorage.smartnodes_progress)).length < 5", "trả lại");
  assert.equal(await stars(), 1);
  await page.until("document.body?.classList.contains('ready')", "tải lại xong");
  await toggle();
  assert.equal(await shown(), false);
});

test("không có lỗi JavaScript", () => assert.deepEqual(page.errors, []));
