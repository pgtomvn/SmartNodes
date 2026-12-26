import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, shown, text, landed, openLevel, build, press;
before(async () => { ({ page, shown, text, landed, openLevel, build, press } = await start("tools")); });
after(() => page?.close());

const FWD = { cmd: "MOVE_FWD" }, LEFT = { cmd: "TURN_LEFT" };
const store = (key, value) => page.evaluate(value === undefined ? `localStorage.removeItem("${key}")` : `localStorage.setItem("${key}", ${JSON.stringify(value)})`);
const visible = (sel) => page.evaluate(`(document.querySelector(${JSON.stringify(sel)})?.getClientRects().length ?? 0) > 0`);

test("hoàn tác và làm lại bằng nút và bằng phím", async () => {
  await openLevel("1-2");
  assert.ok(await page.evaluate("document.getElementById('btn-undo').classList.contains('empty')"));
  await build({ main: [FWD, LEFT, FWD] });
  await landed();
  await page.pinchOn("#btn-undo");
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
  await press("z"); await press("z");
  assert.deepEqual(await shown(), []);
  await press("y");
  assert.deepEqual(await shown(), ["MOVE_FWD"]);
  await press("z", "KeyZ", ", ctrlKey: true, shiftKey: true"); // Ctrl+Shift+Z cũng là làm lại
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
  await press("r");
  assert.deepEqual(await shown(), []);
  await press("z"); // lỡ tay xoá hết vẫn lấy lại được
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
});

test("cài đặt: âm lượng riêng cho nhạc và tiếng động, tắt tiếng, đổi ngôn ngữ, nhớ lại lần sau", async () => {
  await store("smartnodes_volume"); await store("smartnodes_muted");
  await openLevel("1-1");
  const lit = () => page.evaluate("[...document.querySelectorAll('#settings .set-row')].slice(0, 2).map((r) => r.querySelectorAll('.lit').length)"), saved = () => page.evaluate("JSON.parse(localStorage.smartnodes_volume ?? 'null')");
  const bar = (row, n) => `#settings .set-row:nth-of-type(${row}) .set-choice > :nth-child(${n + 1})`;
  await page.pinchOn("#btn-settings");
  await page.until("document.querySelector('#settings.show')", "bảng cài đặt mở");
  assert.deepEqual(await lit(), [4, 4]);
  const small = await page.evaluate("[...document.querySelectorAll('#settings button')].filter((e) => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width < 55 || r.height < 55 || !e.contains(hit); }).map((e) => e.className)");
  assert.deepEqual(small, []);
  await page.pinchOn(bar(1, 2));
  assert.deepEqual([await lit(), await saved()], [[2, 4], { music: 2, sfx: 4 }]);
  // Chụm rồi lướt qua các cột: chỉ hàng đang giữ đổi theo.
  await page.hand(await page.center(bar(2, 5)), false); await page.hand(await page.center(bar(2, 5)), true); await page.hand(await page.center(bar(2, 1)), true);
  await page.until("document.querySelectorAll('#settings .set-row')[1].querySelectorAll('.lit').length === 1", "lướt tay xuống mức 1");
  await page.hand(await page.center(bar(1, 1)), true); // lên thẳng hàng trên, tay đi chéo sẽ lướt qua cột khác của hàng đang giữ
  await page.hand(await page.center(bar(1, 4)), true); await page.hand(await page.center(bar(1, 4)), false);
  assert.deepEqual(await lit(), [2, 1]);
  await press("m"); // tắt hết: hai hàng cùng về 0, mức cũ vẫn nhớ
  assert.deepEqual([await lit(), await saved()], [[0, 0], { music: 2, sfx: 1 }]);
  await press("m");
  assert.deepEqual(await lit(), [2, 1]);
  await page.pinchOn("#settings .pick[lang=en]");
  assert.equal(await page.evaluate("document.querySelector('#settings h2').textContent"), "Settings");
  await page.pinchOn("#settings .pick[lang=vi]");
  await page.pinchOn("#settings .set-keys");
  assert.deepEqual([await visible("#key-card"), await visible("#settings")], [true, false]);
  await press("Escape", "Escape");
  await openLevel("1-1");
  await press("c");
  assert.deepEqual(await lit(), [2, 1]);
  await press("Escape", "Escape");
  assert.deepEqual([await visible("#settings"), await page.evaluate("location.pathname.endsWith('/code.html')")], [false, true]);
  await store("smartnodes_volume");
});

test("phím tắt: chạy, từng bước, gợi ý, âm thanh, ngôn ngữ, bảng phím", async () => {
  await openLevel("1-1");
  await build({ main: [FWD, FWD, FWD] });
  await press("t"); await press("t"); // tốc độ chậm, để kịp thấy nút đổi thành Dừng
  await press("s");
  await page.until("window.__ran.length === 1", "phím S chạy một bước");
  await press("h");
  assert.match(await text(), /mấy bước/);
  const muted = () => page.evaluate("localStorage.smartnodes_muted === '1'"), before = await muted();
  await press("m");
  assert.equal(await muted(), !before);
  await press("m");
  await press("l");
  assert.equal(await page.evaluate("document.documentElement.lang"), "en");
  await press("Process", "KeyL"); // bộ gõ tiếng Việt nuốt mất ký tự
  assert.equal(await page.evaluate("document.documentElement.lang"), "vi");
  await press("?", "Slash");
  assert.ok(await visible("#key-card dl"));
  await press("Escape", "Escape");
  assert.ok(!(await visible("#key-card dl")));
  await press(" ", "Space");
  await page.until("document.querySelector('#btn-run.running')", "Space chạy");
  await press(" ", "Space");
  await page.until("!document.querySelector('#btn-run.running')", "Space dừng");
});

test("phím tắt không thay được bàn tay: không có phím nào thêm khối", async () => {
  await openLevel("1-2");
  for (const k of "acdefgijknopquvwx1234567890") await press(k, /\d/.test(k) ? `Digit${k}` : undefined);
  await press("Enter", "Enter"); await press("ArrowUp", "ArrowUp");
  assert.deepEqual(await shown(), []);
});

test("đoán trước rồi chạy: chụm vào ô, cờ cắm xuống, đoán trúng thì được ghi", async () => {
  await store("smartnodes_guesses");
  await openLevel("1-1");
  await build({ main: [FWD, FWD] });
  await page.pinchOn("#btn-run");
  await page.until("window.__scene.asking", "rồng hỏi");
  assert.match(await text(), /dừng ở ô nào/);
  assert.equal(await page.evaluate("window.__ran.length"), 0);
  const cell = await page.evaluate("(() => { const s = window.__scene, { x, z } = s.arena.start, p = s.at(x, z + 2); return { x: p.x * s.k, y: p.y * s.k }; })()");
  await page.pinchOn("body").catch(() => {});
  await page.hand(cell, false); await page.hand(cell, true); await page.hand(cell, false);
  assert.deepEqual(await page.evaluate("(() => { const s = window.__scene; return [s.flag.x - s.arena.start.x, s.flag.z - s.arena.start.z]; })()"), [0, 2]);
  await page.until("/đoán trúng/.test(document.getElementById('mission-text').textContent)", "khen đoán trúng");
  assert.equal(await page.evaluate("JSON.parse(localStorage.smartnodes_guesses)['1-1']"), true);
});

test("đoán sai thì động viên, bỏ qua cũng được, và mỗi lượt vào màn chỉ hỏi một lần", async () => {
  await store("smartnodes_guesses");
  await openLevel("1-1");
  await build({ main: [FWD] });
  await page.pinchOn("#btn-run");
  await page.until("window.__scene.asking", "rồng hỏi");
  const start = await page.evaluate("(() => { const s = window.__scene, p = s.at(s.arena.start.x, s.arena.start.z); return { x: p.x * s.k, y: p.y * s.k }; })()");
  await page.hand(start, false); await page.hand(start, true); await page.hand(start, false);
  await page.until("/dừng ở chỗ khác/.test(document.getElementById('mission-text').textContent)", "động viên");
  await page.until("/Hết lệnh/.test(document.getElementById('mission-text').textContent)", "rồi mới nói lý do dừng");
  await page.pinchOn("#btn-run");
  await page.until("window.__ran.length === 2", "lần hai chạy ngay");
  await openLevel("1-1");
  await build({ main: [FWD] });
  await page.pinchOn("#btn-run");
  await page.until("window.__scene.asking", "rồng hỏi");
  await page.pinchOn("#btn-run"); // nút đang là "Bỏ qua"
  await page.until("window.__ran.length === 1", "bỏ qua thì chạy luôn");
  assert.equal(await page.evaluate("localStorage.getItem('smartnodes_guesses')"), null);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
