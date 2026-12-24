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

test("đổi sang tiếng Anh bằng tay, sang trang khác vẫn nhớ, rồi đổi lại", async () => {
  const words = () => page.evaluate("[document.documentElement.lang, document.getElementById('btn-play').textContent.trim()]");
  assert.deepEqual(await words(), ["vi", "Bắt đầu chơi"]);
  await page.pinchOn(".home > .lang-switch");
  assert.deepEqual(await words(), ["en", "Start playing"]);
  await page.goto("code.html");
  await page.until(`!${gate} && document.querySelector(".palette-content .code-block")?.textContent === "Forward"`, "khối lệnh bằng tiếng Anh");
  // Không còn chữ tiếng Việt nào trên màn chơi.
  assert.doesNotMatch(await page.evaluate("document.querySelector('.game').innerText"), /[ăâđêôơưạảấầậắặẹệịọộợụựỹ]/i);
  await page.pinchOn(".game .lang-switch");
  assert.match(await page.evaluate("document.getElementById('mission-title').textContent"), /^Màn 1/);
  await page.goto("index.html");
  await page.mouse("#camera-start");
  await page.until(`!${gate}`, "về trang chủ");
});

test("trang chủ: chụm tay vào nút chơi thì sang Code Blocks", async () => {
  await page.pinchOn("#btn-play").catch(() => {});
  await page.until("location.pathname.endsWith('/code.html')", "sang Code Blocks", 8000);
});

test("Code Blocks: bị từ chối camera thì hiện hướng dẫn, thử lại được", async () => {
  await deny(true);
  await page.goto("code.html?level=2");
  await page.until(`/cho phép/i.test(${gate}?.textContent)`, "hướng dẫn cho phép camera");
  await page.shot("code-denied");
  await deny(false);
  await page.mouse("#camera-start");
  await page.until(`!${gate} && document.querySelectorAll('.palette-content .code-block').length === 10`, "vào game");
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
