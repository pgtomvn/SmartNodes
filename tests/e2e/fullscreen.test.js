// Toàn màn hình: vào ở lần bấm thật đầu tiên, giữ nguyên khi đi qua các trang, và thoát được.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open, sleep } from "./browser.mjs";

let page;
before(async () => { page = await open("fullscreen", { full: true }); });
after(() => page?.close());

const full = () => page.evaluate("!!document.fullscreenElement");
const inside = (what, about) => page.until(`(() => { const w = document.getElementById("stage")?.contentWindow, d = w?.document; return !!d && (${what}); })()`, about, 20000);
const ready = "d.body?.classList.contains('ready') && !d.querySelector('.camera-gate.show') && !d.getElementById('iris')";
// Bàn tay giả lập nằm trong khung, chụm vào giữa một nút của trang trong khung.
const pinch = async (sel) => {
  for (const down of [false, true, false]) {
    await page.evaluate(`(() => { const w = document.getElementById("stage").contentWindow, r = w.document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); w.__hand = { x: r.left + r.width / 2, y: r.top + r.height / 2, pinch: ${down} }; })()`);
    await sleep(450);
  }
};
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), text: type === "keyDown" ? k : undefined }); };

test("mở trang thì chưa toàn màn hình, bấm Bật camera thì vào", async () => {
  await page.goto("index.html");
  await page.evaluate("localStorage.smartnodes_story = '33'; localStorage.smartnodes_guides = JSON.stringify(['MOVE_FWD'])");
  assert.equal(await full(), false);
  await page.mouse("#camera-start");
  await page.until("!!document.fullscreenElement", "vào toàn màn hình");
  await page.until("document.body.classList.contains('ready') && !document.querySelector('.camera-gate.show')", "camera sẵn sàng");
});

test("sang bản đồ, tới hành tinh, vào màn chơi rồi quay ra: vẫn toàn màn hình, camera vẫn chạy", async () => {
  await page.pinchOn("#btn-play").catch(() => {});
  await inside(`${ready} && w.location.pathname.endsWith("/map.html") && d.body.classList.contains("placed")`, "bản đồ trong khung");
  assert.equal(await full(), true);
  assert.equal(await page.evaluate("location.pathname.endsWith('/map.html')"), true, "thanh địa chỉ theo trang đang chơi");
  assert.equal(await page.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; })()"), true);
  await pinch('.planet[href="#meadow"]');
  await inside("d.body.classList.contains('landed') && !d.getElementById('iris')", "tới Trạm Khởi Hành");
  await pinch('.stone[data-level="1-1"]');
  await inside(`${ready} && w.location.search === "?level=1-1"`, "vào màn 1-1");
  assert.equal(await full(), true);
  await pinch("#guide .close"); // màn đầu luôn giới thiệu khối, rồi tay ảo ra
  await pinch(".coach-skip");
  await pinch(".game a.sign");
  await inside(`${ready} && w.location.pathname.endsWith("/map.html")`, "về bản đồ");
  assert.equal(await full(), true);
});

test("tắt trong Cài đặt bằng tay thì thoát, bấm phím F thì vào lại", async () => {
  await inside("d.querySelector('#btn-settings')", "nút cài đặt");
  await pinch("#btn-settings");
  await pinch("#settings .set-row:last-of-type .pick:last-child");
  await page.until("!document.fullscreenElement", "thoát toàn màn hình");
  await page.evaluate("document.getElementById('stage').contentWindow.focus()");
  await key("f", "KeyF");
  await page.until("!!document.fullscreenElement", "phím F vào lại");
  await inside("d.querySelector('#settings .set-row:last-of-type .pick').getAttribute('aria-pressed') === 'true'", "nút Bật sáng lên");
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
