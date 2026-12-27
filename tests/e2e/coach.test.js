// Tay ảo hướng dẫn: tự ra sau khi đóng bảng giới thiệu khối mới, xem lại bằng nút "Chỉ mình cách làm". Đợi trẻ làm theo, và bỏ qua được.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { GUIDES } from "../../js/guides.js";

let page, openLevel, press, landed;
before(async () => { ({ page, openLevel, press, landed } = await start("coach")); });
after(() => page?.close());

const on = "!!document.querySelector('#coach.show')", note = "document.querySelector('#coach.show p')?.textContent ?? ''";
const forget = (guides) => page.evaluate(`localStorage.smartnodes_coach = "[]"; ${guides ? `localStorage.smartnodes_guides = ${JSON.stringify(JSON.stringify(guides))}` : ""}`);
const says = (re, what) => page.until(`${re}.test(${note})`, what);

const showMe = async () => { if (!(await page.evaluate("!!document.querySelector('#guide.show')"))) await page.pinchOn("#btn-guide"); await page.until("document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)", "bảng đứng yên"); await page.pinchOn("#guide .show-me"); };

test("có khối mới: bảng giới thiệu mở trước, bấm Mình hiểu rồi thì tay ảo ra. Mở lại bằng nút chấm than thì không tự ra nữa", async () => {
  await forget(["MOVE_FWD", "TURN_LEFT", "TURN_RIGHT"]);
  await openLevel("2-1", 1);
  await page.until("document.querySelector('#guide.show')", "bảng giới thiệu");
  assert.equal(await page.evaluate(on), false);
  await page.pinchOn("#guide .next-page");
  await says("/Mời chú Ốc Lặp/", "tay ảo tự ra");
  await page.pinchOn(".coach-skip");
  await page.pinchOn("#btn-guide");
  await page.until("document.querySelector('#guide.show')", "bảng mở lại");
  await page.pinchOn("#guide .next-page");
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(await page.evaluate(on), false);
});

test("màn 1-1: bấm Mình hiểu rồi thì tay ảo cũng ra hướng dẫn, đã xem rồi vẫn ra", async () => {
  await forget([]);
  await openLevel("1-1", 1);
  await page.until("document.querySelector('#guide.show')", "bảng giới thiệu");
  assert.equal(await page.evaluate(on), false);
  await page.pinchOn("#guide .next-page");
  await says("/Chụm ngón cái/", "chỉ cách thêm khối");
  await page.pinchOn(".coach-skip");
  assert.equal(await page.evaluate(on), false);
  await openLevel("1-1", 1); // chơi lại màn đầu: bảng vẫn mở, đóng lại thì tay ảo vẫn ra
  await page.pinchOn("#guide .close");
  await says("/Chụm ngón cái/", "ra lần nữa");
});

test("bấm Chỉ mình cách làm: tay ảo chỉ thêm khối rồi chỉ nút Chạy", async () => {
  await forget([]);
  await openLevel("1-1", 1);
  await page.until("document.querySelector('#guide.show')", "bảng giới thiệu");
  await showMe();
  await says("/Chụm ngón cái/", "chỉ cách thêm khối");
  await page.pinchOn(".hang"); // lớp hướng dẫn không được chặn cú chụm
  await says("/nút Chạy/", "chỉ nút Chạy");
  await page.pinchOn("#btn-run");
  await page.until(`!(${on})`, "tay ảo cất đi");
});

test("màn 1-1 bước Thử sức: tự ra, chỉ cách kéo khối, rồi giới thiệu từng nút. Bước ba thì không", async () => {
  await forget([...Object.keys(GUIDES), "?"]); // thêm một dòng lạ để openLevel không cất tay ảo đi
  await openLevel("1-1", 3);
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(await page.evaluate(on), false);
  await openLevel("1-1", 2);
  await says("/tự đặt khối/", "chỉ cách kéo");
  await page.drag(".hang", '.spot[data-spot="main"]');
  for (const word of ["Gợi ý", "từng khối một", "lùi lại", "dọn hết"]) { await says(`/${word}/`, word); await page.pinchOn(".coach-next"); }
  await page.until(`!(${on})`, "xong bài");
});

test("màn 2-1 và 1-2: các bước có mẹo riêng thì tay ảo cũng tự ra, màn không có khối mới thì không", async () => {
  await openLevel("2-1", 2);
  await says("/Mời chú Ốc Lặp/", "bước Thử sức của 2-1");
  await openLevel("1-2", 2);
  await says("/khối/", "bước Thử sức của 1-2");
  await openLevel("2-2", 1);
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(await page.evaluate(on), false);
});

test("bỏ qua bằng nút hoặc phím Esc", async () => {
  await openLevel("2-1", 1);
  await showMe();
  await page.until(on, "tay ảo");
  const r = await page.evaluate("(() => { const r = document.querySelector('.coach-skip').getBoundingClientRect(); return [r.width >= 55, r.height >= 55, r.left >= 0, r.bottom <= innerHeight]; })()");
  assert.deepEqual(r, [true, true, true, true]);
  await page.pinchOn(".coach-skip");
  assert.equal(await page.evaluate(on), false);
  await showMe(); // gọi lại được, và lần này làm theo tới cùng
  await page.pinchOn('.hang[data-cmd="LOOP"]');
  await says("/bụng ốc/", "việc thứ hai");
  await page.pinchOn('.hang[data-cmd="MOVE_FWD"]');
  await says("/số lần lặp/", "việc thứ ba");
  await press("Escape", "Escape");
  assert.equal(await page.evaluate(on), false);
  assert.ok(await page.evaluate("location.pathname.endsWith('/code.html')"), "Esc chỉ tắt hướng dẫn, không rời màn");
  await page.noHand();
});

test("màn nào có khối mới cũng có nút Chỉ mình cách làm", async () => {
  await openLevel("3-1", 1);
  await showMe();
  await says("/Khối mới đây: Ốc Tìm Sao/", "đưa khối mới lên tàu");
  await page.pinchOn('.hang[data-cmd="UNTIL"]');
  await says("/ngay trong khối ấy/", "cho khối vào trong");
  await page.pinchOn('.hang[data-cmd="MOVE_FWD"]');
  await page.until(`!(${on})`, "xong bài");
});

test("Hành tinh Hai Mùa: tay ảo chỉ đủ từng việc với nấm hai mùa, từ lúc đường ray còn trống", async () => {
  await openLevel("4-1", 1);
  await showMe();
  await says("/Đây là nấm hai mùa/", "đưa nấm lên tàu");
  await page.shot("coach-season");
  await page.pinchOn('.hang[data-cmd="IF_SNOW"]');
  await says("/ngăn bông tuyết/", "ngăn tuyết");
  await landed();
  await page.pinchOn('.hang[data-cmd="TURN_LEFT"]');
  await says("/Giờ tới ngăn bông hoa/", "ngăn hoa");
  await landed();
  await page.pinchOn(".nest.season .branch.no .spot");
  await says("/thêm một khối nữa/", "cho khối vào ngăn hoa");
  await page.pinchOn('.hang[data-cmd="TURN_RIGHT"]');
  await page.until(`!(${on})`, "xong bài");
  await landed();
  await showMe(); // nấm đã nằm sẵn trên tàu: vẫn phải chỉ một việc
  await says("/đã ở trên tàu rồi/", "chỉ nút Chạy");
  await page.pinchOn(".coach-skip");
});

test("Hành tinh Pha Lê: viết vào sách, quay lại hàng tên lửa, rồi đưa Sách phép lên tàu", async () => {
  await openLevel("7-1", 1);
  await showMe();
  await says("/Hàng có hình sách/", "chỗ trống của sách");
  await page.pinchOn('.spot[data-spot="magic"]');
  await says("/viết vào sách/", "thêm khối vào sách");
  await page.pinchOn('.hang[data-cmd="MOVE_FWD"]');
  await says("/quay lại chương trình chính/", "về hàng tên lửa");
  await landed();
  await page.pinchOn('.spot[data-spot="main"]');
  await says("/Chụm khối Sách phép/", "đưa Sách phép lên tàu");
  await page.pinchOn('.hang[data-cmd="MAGIC"]');
  await page.until(`!(${on})`, "xong bài");
});

test("lần đầu tới bản đồ: tay ảo chỉ cách vào hành tinh, một lần thôi", async () => {
  await forget();
  await page.evaluate("localStorage.removeItem('smartnodes_progress')");
  await page.goto("map.html");
  await says("/Mỗi hành tinh/", "chỉ hành tinh đầu");
  await page.pinchOn(".coach-skip");
  await page.goto("map.html?2");
  await new Promise((r) => setTimeout(r, 800));
  assert.equal(await page.evaluate(on), false);
});

test("không có lỗi JavaScript", () => assert.deepEqual(page.errors, []));
