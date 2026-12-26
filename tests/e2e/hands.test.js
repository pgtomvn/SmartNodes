import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { hang, start } from "./play.mjs";

let page, shown, landed, openLevel, build;
before(async () => { ({ page, shown, landed, openLevel, build } = await start("hands")); });
after(() => page?.close());

const times = () => page.evaluate("Number(document.querySelector('.nest .times').textContent)");
const cursors = () => page.evaluate("[...document.querySelectorAll('.hand-cursor.seen')].length");

test("hai tay lên trước camera thì có hai con trỏ, hạ một tay thì còn một", async () => {
  await openLevel("2-2");
  await page.hand({ x: 400, y: 400 }, false);
  assert.equal(await cursors(), 1);
  await page.hand({ x: 900, y: 420 }, false, true);
  await page.until("document.querySelectorAll('.hand-cursor.seen').length === 2", "con trỏ thứ hai");
  await page.evaluate("window.__hand2 = null");
  await page.until("document.querySelectorAll('.hand-cursor.seen').length === 1", "con trỏ thứ hai biến mất");
});

test("tay thứ hai cũng thêm được khối, trong lúc tay thứ nhất đứng yên", async () => {
  await page.hand({ x: 683, y: 420 }, false);
  const at = await page.center(hang("MOVE_FWD"));
  for (const pinch of [false, true, false]) await page.hand(at, pinch, true);
  assert.deepEqual(await shown(), ["MOVE_FWD"]);
});

test("đang kéo bằng một tay thì tay kia chụm không làm rối", async () => {
  await landed();
  await page.evaluate("window.__hand2 = null");
  const from = await page.center(hang("TURN_LEFT"), false), to = await page.center('.spot[data-spot="main"]');
  await page.hand(from, false); await page.hand(from, true); await page.hand({ x: 600, y: 500 }, true);
  const other = await page.center(hang("TURN_RIGHT"));
  for (const pinch of [false, true, false]) await page.hand(other, pinch, true);
  assert.equal(await page.evaluate("document.querySelectorAll('.ghost').length"), 1);
  await page.evaluate("window.__hand2 = null");
  await page.hand(to, true); await page.hand(to, false);
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
});

test("chụm rồi nhả nhanh hơn một khung hình thì vẫn được tính", async () => {
  await openLevel("2-2");
  const at = await page.center(hang("MOVE_FWD"));
  await page.hand(at, false);
  await page.evaluate(`(async () => { const { HandCursor } = await import("/js/handCursor.js"); HandCursor.hands.find((h) => h.seen).edges.push({ down: true, x: ${at.x}, y: ${at.y} }, { down: false, x: ${at.x}, y: ${at.y} }); })()`);
  await page.until("document.querySelector('.dock .seg[data-cmd=MOVE_FWD]')", "khối vừa chụm nhanh");
});

test("hai tay kéo giãn ốc: ra xa thì tăng số lần, lại gần thì giảm, buông tay thì giữ nguyên", async () => {
  await openLevel("2-2");
  await build({ main: [{ cmd: "LOOP", body: [], times: 2 }] });
  await landed();
  const shell = await page.center(".nest > .shell");
  await page.hand(shell, false); await page.hand(shell, true);
  const near = { x: shell.x + 160, y: shell.y - 60 };
  await page.hand(near, false, true); await page.hand(near, true, true);
  await page.until("document.querySelector('.band')", "dây kéo giãn");
  await page.hand({ x: shell.x + 420, y: shell.y - 200 }, true, true);
  assert.equal(await times(), 5);
  await page.shot("hands-stretch");
  await page.hand({ x: shell.x + 250, y: shell.y - 90 }, true, true);
  const kept = await times();
  assert.ok(kept >= 2 && kept < 5, `còn ${kept}`);
  await page.hand({ x: shell.x + 250, y: shell.y - 90 }, false, true);
  await page.hand(shell, false);
  assert.equal(await times(), kept);
  assert.equal(await page.evaluate("document.querySelectorAll('.band, .ghost').length"), 0);
  await page.pinchOn("#btn-undo");
  assert.equal(await times(), 2); // kéo giãn cũng hoàn tác được, tính là một bước
});

test("đang kéo giãn mà mất một tay thì thôi kéo, không kẹt", async () => {
  await page.evaluate("window.__hand2 = null");
  await landed();
  const shell = await page.center(".nest > .shell"), near = { x: shell.x + 200, y: shell.y - 60 };
  await page.hand(shell, false); await page.hand(shell, true);
  await page.hand(near, false, true); await page.hand(near, true, true);
  await page.until("document.querySelector('.band')", "dây kéo giãn");
  await page.noHand();
  await page.until("!document.querySelector('.band')", "dây biến mất");
  await page.pinchOn(hang("MOVE_FWD"));
  assert.equal(JSON.stringify(await shown()).includes("MOVE_FWD"), true);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
