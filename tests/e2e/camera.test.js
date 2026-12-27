import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

let page;
before(async () => { page = await open("camera"); });
after(() => page?.close());
const gate = "document.querySelector('.camera-gate.show')";
const deny = (on) => page.evaluate(on ? "sessionStorage.denyCamera = 1" : "sessionStorage.removeItem('denyCamera')");

test("trang chủ: chưa có camera thì chưa vào được", async () => {
  await page.goto("index.html");
  await page.evaluate("localStorage.smartnodes_story = '33'; localStorage.smartnodes_guides = JSON.stringify(['MOVE_FWD', 'TURN_LEFT', 'TURN_RIGHT', 'LOOP', 'UNTIL', 'IF_BLOCKED', 'SPELL', 'MAGIC'])"); // truyện và bảng giải thích có bài kiểm riêng
  await deny(true);
  await page.mouse("#camera-start");
  await page.until(`/cho phép/i.test(${gate}?.textContent)`, "hướng dẫn cho phép camera");
  assert.equal(await page.evaluate("(() => { const r = document.getElementById('btn-play').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#btn-play'); })()"), false);
  await page.shot("home-denied");
});

test("trang chủ: cho phép camera rồi thử lại thì mở, và không còn Language", async () => {
  await deny(false);
  await page.mouse("#camera-start");
  await page.until(`!${gate}`, "cổng camera mở");
  assert.equal(await page.evaluate("document.querySelectorAll('[href*=language], [data-target*=language]').length"), 0);
  await page.shot("home-ready");
});

test("đổi sang tiếng Anh trong Cài đặt, sang trang khác vẫn nhớ, rồi đổi lại", async () => {
  const pick = async (id) => { await page.pinchOn("#btn-settings"); await page.pinchOn(`#settings .pick[lang=${id}]`); await page.pinchOn("#settings .close"); };
  const words = () => page.evaluate("[document.documentElement.lang, document.getElementById('btn-play').textContent.trim()]");
  assert.deepEqual(await words(), ["vi", "Bắt đầu chơi"]);
  assert.equal(await page.evaluate("document.querySelectorAll('.home-ui .lang-switch, .head-tools .lang-switch').length"), 0);
  await pick("en");
  assert.deepEqual(await words(), ["en", "Start playing"]);
  await page.goto("code.html");
  await page.until(`!${gate} && document.querySelector(".hang")?.textContent === "Forward"`, "khối lệnh bằng tiếng Anh");
  await page.until("document.querySelector('#guide.show')", "màn đầu giới thiệu khối");
  assert.doesNotMatch(await page.evaluate("document.getElementById('guide').innerText"), /[ăâđêôơưạảấầậắặẹệịọộợụựỹ]/i);
  await page.pinchOn("#guide .close");
  await page.until("document.querySelector('#coach.show')", "tay ảo tự ra");
  await page.pinchOn(".coach-skip");
  // Không còn chữ tiếng Việt nào trên màn chơi.
  assert.doesNotMatch(await page.evaluate("document.querySelector('.game').innerText"), /[ăâđêôơưạảấầậắặẹệịọộợụựỹ]/i);
  assert.equal(await page.evaluate("document.querySelectorAll('.game .lang-switch').length"), 0);
  await pick("vi");
  assert.match(await page.evaluate("document.getElementById('mission-title').textContent"), /Bước đầu tiên/);
  await page.goto("index.html");
  await page.mouse("#camera-start");
  await page.until(`!${gate}`, "về trang chủ");
});

test("trang chủ -> bản đồ -> màn chơi, tất cả bằng tay", async () => {
  await page.pinchOn("#btn-play").catch(() => {});
  await page.until("location.pathname.endsWith('/map.html')", "sang bản đồ", 8000);
  await page.until(`!${gate} && document.body.classList.contains("placed") && document.body.classList.contains("ready")`, "bản đồ sẵn sàng");
  const visit = async (id) => { await page.pinchOn(`.planet[href="#${id}"]`); await page.until("document.body.classList.contains('landed') && !document.getElementById('iris')", `tới ${id}`); };
  await visit("meadow");
  await page.pinchOn('.stone[data-level="1-2"]'); // chưa mở: chỉ nhắc, không chuyển trang
  await page.until("/còn khoá/i.test(document.getElementById('map-title').textContent)", "nhắc màn còn khoá");
  assert.ok(await page.evaluate("location.pathname.endsWith('/map.html')"));
  await page.evaluate("localStorage.smartnodes_progress = JSON.stringify({ '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 1 })"); // xong Trạm Khởi Hành thì Hành tinh Ốc Sên mới mở
  await page.goto("map.html?open");
  await page.until(`!${gate} && document.body.classList.contains("placed") && document.body.classList.contains("ready")`, "bản đồ sẵn sàng");
  await visit("meadow");
  await page.pinchOn("#btn-space");
  await page.until("!document.body.classList.contains('landed') && !document.getElementById('iris')", "ra bản đồ");
  await visit("hill");
  await page.pinchOn('.stone[data-level="2-1"]').catch(() => {});
  await page.until("location.href.endsWith('/code.html?level=2-1')", "vào màn 2-1", 8000);
});

test("màn chơi: bị từ chối camera thì hiện hướng dẫn, thử lại được", async () => {
  await deny(true);
  await page.goto("code.html?level=7-3&step=2");
  await page.until(`/cho phép/i.test(${gate}?.textContent)`, "hướng dẫn cho phép camera");
  await page.shot("code-denied");
  await deny(false);
  await page.mouse("#camera-start");
  await page.until(`!${gate} && document.querySelectorAll('.hang').length === 6`, "vào game");
});

test("đang chơi mà rút camera thì dừng lại và báo", async () => {
  await page.evaluate("document.getElementById('video-feed').srcObject.getTracks()[0].dispatchEvent(new Event('ended'))");
  await page.until(`/mất kết nối/i.test(${gate}?.textContent)`, "báo mất camera");
  await page.mouse("#camera-start");
  await page.until(`!${gate}`, "nối lại được");
});

test("MediaPipe thật khởi động được, không cần bàn tay giả lập", async () => {
  const real = await open("mediapipe", { puppet: false });
  try {
    await real.goto("code.html");
    await real.until(`!${gate} && /tay/i.test(document.getElementById('track-display').textContent)`, "MediaPipe sẵn sàng", 40000);
    await real.shot("mediapipe-real");
    assert.deepEqual(real.errors, []);
  } finally { await real.close(); }
});
