// Điện thoại và máy tính bảng: trang tự co giãn trong stage.html, chạm và kéo khối bằng ngón tay, vuốt bản đồ, xoay máy.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open, sleep } from "./browser.mjs";
import { GUIDES } from "../../js/guides.js";
import { LEVELS } from "../../js/missions.js";

let page;
before(async () => { page = await open("touch", { device: { width: 844, height: 390, dpr: 3 } }); });
after(() => page?.close());

// Mọi thứ của game nằm trong khung, nên đọc và chờ ở trong khung.
const inner = (js) => page.evaluate(`document.getElementById("stage").contentWindow.eval(${JSON.stringify(js)})`);
const until = (js, what, ms) => page.until(`document.getElementById("stage")?.contentWindow.eval(${JSON.stringify(js)})`, what, ms);
const spot = async (sel) => { const [x, y] = await inner(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), s = parent.stageScale; return [(r.left + r.width / 2) * s, (r.top + r.height / 2) * s]; })()`); return { x, y }; };
const touch = (type, ...points) => page.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
const frames = () => inner("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))");
const tap = async (sel) => { const p = await spot(sel); await touch("touchStart", p); await frames(); await touch("touchEnd"); await frames(); };
const slide = async (a, b) => { await touch("touchStart", a); await frames(); for (let i = 1; i <= 6; i++) { await touch("touchMove", { x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 }); await frames(); } await touch("touchEnd"); await frames(); };
// Khối vừa thêm còn đang bay thì chưa cầm được, máy nặng thì bay lâu hơn.
const landed = async () => { await sleep(120); await until("!document.querySelector('.worms').getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)", "khối đáp xuống"); };
const shown = () => inner(`[...document.querySelectorAll('.worm[data-root="main"] > .list > [data-id]')].map((e) => e.dataset.cmd).join()`);
// Đổi trang ở trong khung, y như lúc chơi thật.
const level = async (key, step = 1) => { await inner(`location.href = "code.html?level=${key}&step=${step}"`); await until(`location.search === '?level=${key}&step=${step}' && document.body.classList.contains('ready') && !document.querySelector('#iris, html.arriving')`, `vào màn ${key}`); await sleep(500); };

test("mở index.html trên điện thoại: vào trang vỏ, trang chơi phủ kín màn hình và không bị cắt", async () => {
  await page.send("Page.navigate", { url: page.base + "index.html" });
  await until("!!document.querySelector('.camera-gate.show #camera-start')", "cổng camera");
  await page.evaluate(`localStorage.smartnodes_story = "42"; localStorage.smartnodes_coach = '["map"]'; localStorage.smartnodes_guides = ${JSON.stringify(JSON.stringify(Object.keys(GUIDES)))}; localStorage.smartnodes_guesses = ${JSON.stringify(JSON.stringify(Object.fromEntries(Object.keys(LEVELS).map((k) => [k, true]))))}`);
  assert.deepEqual(await inner("[innerWidth, innerHeight]"), [1126, 520]);
  assert.deepEqual(await page.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, Math.floor(r.right), Math.floor(r.bottom), location.pathname, document.documentElement.scrollWidth <= innerWidth]; })()"), [0, 0, 844, 390, "/index.html", true]);
  // Tranh pixel vẽ đúng số điểm ảnh thật, không vẽ thừa.
  const wide = await inner("document.querySelector('.pixel-view')?.width ?? 0");
  if (wide) assert.ok(wide < 844 * 3 + 12, `tranh rộng ${wide}`);
});

test("chạm bật camera, chạm bắt đầu, vuốt bản đồ, chạm vào hành tinh rồi vào màn", async () => {
  await tap("#camera-start");
  await until("document.body.classList.contains('ready')", "sẵn sàng");
  await page.shot("touch-home");
  await tap("#btn-play");
  await until("location.pathname.endsWith('map.html') && document.body.classList.contains('ready')", "tới bản đồ");
  await sleep(500);
  await slide({ x: 600, y: 330 }, { x: 250, y: 330 });
  await until("document.querySelectorAll('#map-pips i')[1].classList.contains('on')", "sang trang hai");
  await slide({ x: 250, y: 330 }, { x: 600, y: 330 });
  await until("document.querySelectorAll('#map-pips i')[0].classList.contains('on') && document.querySelector('#islands section:first-child').style.translate === '0px'", "về trang một");
  await tap("#islands section:first-child .planet");
  await until("document.body.classList.contains('landed')", "tới hành tinh");
  await sleep(1200);
  await page.shot("touch-land");
  await tap("section.open .stone");
  await until("location.pathname.endsWith('code.html') && document.body.classList.contains('ready')", "vào màn 1-1");
  assert.equal(await page.evaluate("location.pathname"), "/code.html", "địa chỉ đi theo trang đang chơi");
});

test("chạm nhanh thêm khối, kéo khối vào đường ray, kéo trả về kệ", async () => {
  await level("1-2", 2);
  await tap('.hang[data-cmd="MOVE_FWD"]');
  assert.equal(await shown(), "MOVE_FWD");
  await landed();
  await slide(await spot('.hang[data-cmd="TURN_LEFT"], .hang[data-cmd="TURN_RIGHT"]'), await spot('.spot[data-spot="main"]'));
  assert.match(await shown(), /^MOVE_FWD,TURN_/);
  await landed();
  await slide(await spot('.worm[data-root="main"] > .list > [data-id]'), await spot(".shelf"));
  assert.match(await shown(), /^TURN_/);
  assert.equal(await inner("document.querySelectorAll('.ghost').length"), 0);
  await tap("#btn-undo"); // bấm ngay sau khi kéo: cú bấm không được mất
  assert.match(await shown(), /^MOVE_FWD,TURN_/);
});

test("hai ngón tay kéo giãn vỏ ốc để đổi số lần lặp", async () => {
  await level("2-1", 2);
  await tap('.hang[data-cmd="LOOP"]');
  await landed();
  const a = await spot(".dock .nest .shell"), n = () => inner("Number(document.querySelector('.dock .nest .times').textContent)"), was = await n();
  await touch("touchStart", a); await frames();
  await touch("touchStart", a, { x: a.x + 60, y: a.y - 40 }); await frames();
  for (let d = 60; d <= 240; d += 20) { await touch("touchMove", a, { x: a.x + d, y: a.y - 40 }); await frames(); }
  assert.ok(await n() > was, `số lần lặp ${was} phải tăng`);
  await touch("touchEnd"); await frames();
  assert.equal(await inner("document.querySelectorAll('.band').length"), 0);
  assert.equal(await page.evaluate("visualViewport.scale"), 1, "hai ngón tay không được phóng to trang");
});

test("chơi trọn một bước chỉ bằng ngón tay", async () => {
  await level("1-1", 1);
  await tap("#guide .next-page");
  await until("!!document.querySelector('#coach.show')", "tay ảo tự ra ở màn đầu");
  for (const { cmd } of LEVELS["1-1"].steps[0].answer.main) { await tap(`.hang[data-cmd="${cmd}"]`); await landed(); }
  await tap("#btn-run");
  await until("document.body.dataset.step === '2'", "sang bước hai", 30000);
});

test("dựng đứng điện thoại hay máy tính bảng: nhắc xoay ngang, xoay lại thì chơi tiếp", async () => {
  for (const [w, h] of [[820, 1180], [390, 844]]) {
    await page.resize(w, h);
    await page.until(`innerWidth === ${w} && document.querySelector('#turn').getClientRects().length > 0 && !!document.querySelector('#turn h2').textContent`, "lời nhắc xoay");
    await sleep(300);
    await page.shot(`touch-turn-${w}`);
  }
  await page.resize(844, 390);
  await page.until("!document.querySelector('#turn').getClientRects().length", "hết nhắc");
  assert.deepEqual(await inner("[innerWidth, innerHeight]"), [1126, 520]);
});

test("máy tính bảng: các màn đều nằm trong màn hình", async () => {
  for (const [w, h, wide] of [[1180, 820, 1180], [960, 600, 1040]]) {
    await page.resize(w, h);
    await page.send("Page.navigate", { url: page.base + `map.html?${w}#meadow` });
    await until("document.body.classList.contains('landed') && document.body.classList.contains('ready')", "tới hành tinh");
    await sleep(1200);
    await page.shot(`touch-tablet-${w}`);
    assert.equal(await inner("innerWidth"), wide);
    assert.deepEqual(await inner("[...document.querySelectorAll('section.open .stone')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 90 || r.bottom > innerHeight; }).length"), 0);
  }
});

test("trang vỏ chỉ mở trang của game", async () => {
  await page.send("Page.navigate", { url: page.base + "stage.html#https://example.com/" });
  await until("location.pathname.endsWith('/index.html')", "về trang chủ");
});

test("không có lỗi JavaScript", () => assert.deepEqual(page.errors, []));
