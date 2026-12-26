import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start, hang, idle, nth } from "./play.mjs";

let page, shown, text, landed, openLevel, build;
before(async () => { ({ page, shown, text, landed, openLevel, build } = await start("blocks")); });
after(() => page?.close());

test("thao tác: chụm nhanh thì khối tự vào chương trình, lần lượt", async () => {
  await openLevel("1-2");
  await build({ main: [{ cmd: "MOVE_FWD" }, { cmd: "TURN_LEFT" }] });
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
});

test("thao tác: kéo để chèn vào giữa, đổi chỗ, và trả về kệ để bỏ", async () => {
  const first = await page.center(nth(1)), second = await page.center(nth(2)), from = await page.center(hang("TURN_RIGHT"));
  await page.hand(from, false); await page.hand(from, true);
  await page.hand({ x: (first.x + second.x) / 2, y: first.y }, true);
  await page.hand({ x: (first.x + second.x) / 2, y: first.y }, false);
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_RIGHT", "TURN_LEFT"]);
  await page.drag(nth(3), nth(1)); // thả ngay giữa đốt đầu: đứng trước hoặc sau nó đều được, nhưng không nhân đôi
  assert.equal((await shown()).length, 3);
  assert.notEqual((await shown())[2], "TURN_LEFT");
  await page.drag(nth(1), ".shelf");
  assert.equal((await shown()).length, 2);
});

test("thao tác: mất tay khi đang kéo thì khối về chỗ cũ, không kẹt", async () => {
  const before = await shown(), from = await page.center(nth(2)), away = await page.center("#viewport-3d");
  await page.hand(from, false); await page.hand(from, true); await page.hand(away, true);
  await page.noHand();
  await page.until("!document.querySelector('.ghost')", "khối thôi bay theo tay");
  assert.deepEqual(await shown(), before);
});

test("thao tác: thả vào trong ốc, đổi số lần, và nhấc ốc thì mang theo cả nhóm", async () => {
  await openLevel("2-2");
  await page.pinchOn(hang("LOOP"));
  await landed();
  await page.pinchOn(".nest > .shell");
  await page.drag(hang("MOVE_FWD"), ".nest > .list");
  await page.pinchOn('.spot[data-spot="main"]');
  await page.pinchOn(hang("TURN_LEFT"));
  assert.deepEqual(await shown(), [["LOOP", 3, ["MOVE_FWD"]], "TURN_LEFT"]);
  await page.drag(".nest > .shell", '.spot[data-spot="main"]');
  assert.deepEqual(await shown(), ["TURN_LEFT", ["LOOP", 3, ["MOVE_FWD"]]]);
});

test("thao tác: hết chỗ thì nhắc, không nhận thêm khối", async () => {
  await openLevel("2-1");
  for (let i = 0; i < 4; i++) await page.pinchOn(hang("MOVE_FWD"));
  assert.equal((await shown()).length, 3);
  assert.match(await text(), /Hết chỗ/);
});

test("phản hồi: chưa có lệnh, dừng sớm, đụng đá và đi vòng mãi có lời nói riêng", async () => {
  await openLevel("3-2");
  await page.pinchOn("#btn-run");
  assert.match(await text(), /chưa có lệnh/);
  await page.pinchOn(hang("UNTIL"));
  await page.pinchOn("#btn-run");
  assert.match(await text(), /còn trống/);
  await page.pinchOn(hang("TURN_LEFT"));
  await page.pinchOn("#btn-run");
  await page.until("window.__ran.length > 3", "rồng bắt đầu quay vòng");
  await page.pinchOn("#btn-run"); // vòng lặp vô tận vẫn dừng được bằng tay
  await page.until(idle, "dừng lại");
  await openLevel("1-2");
  await build({ main: [{ cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-run");
  await page.until("/Hết lệnh/.test(document.getElementById('mission-text').textContent)", "báo dừng sớm");
  await build({ main: [{ cmd: "TURN_RIGHT" }, { cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-run");
  await page.until("/đụng/.test(document.getElementById('mission-text').textContent) && document.querySelector('.dock .bumped')", "chỉ ra khối làm rồng đụng");
});

test("công cụ: chạy từng bước, và gợi ý ba nấc", async () => {
  await openLevel("1-1");
  await build({ main: [{ cmd: "MOVE_FWD" }, { cmd: "MOVE_FWD" }, { cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-step");
  await page.until("window.__ran.length === 1", "bước đầu");
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(await page.evaluate("window.__ran.length"), 1);
  await page.pinchOn("#btn-step");
  await page.until("window.__ran.length === 2", "bước hai");
  await page.pinchOn("#btn-hint");
  assert.match(await text(), /mấy bước/);
  await page.pinchOn("#btn-hint");
  assert.ok(await page.evaluate("window.__scene.trail.length") > 0);
  await page.pinchOn("#btn-hint");
  assert.equal(await page.evaluate("document.querySelectorAll('.hang.glow').length"), 1);
});

test("thao tác: tay còn đang lướt mà đã chụm rồi nhả thì vẫn là chụm nhanh", async () => {
  await openLevel("2-2");
  const at = await page.center(hang("MOVE_FWD")), glide = async ({ x, y }) => {
    await page.hand({ x, y: y - 40 }, false);
    // Chụm, trôi thêm 40 px trong lúc còn chụm, rồi nhả, tất cả trong chưa tới nửa giây.
    await page.evaluate(`(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); window.__hand = { x: ${x}, y: ${y - 40}, pinch: true }; await wait(110); window.__hand = { x: ${x}, y: ${y}, pinch: true }; await wait(150); window.__hand = { x: ${x}, y: ${y}, pinch: false }; await wait(350); })()`);
  };
  await glide({ x: at.x, y: at.y + 14 });
  assert.deepEqual(await shown(), ["MOVE_FWD"]);
  await page.pinchOn(hang("LOOP"));
  await landed();
  const id = await page.evaluate("document.querySelector('.worms .nest').dataset.id"), shell = await page.center(`[data-id="${id}"] > .shell`);
  await glide({ x: shell.x, y: shell.y + 14 });
  assert.deepEqual(await shown(), ["MOVE_FWD", ["LOOP", 3, []]]);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
