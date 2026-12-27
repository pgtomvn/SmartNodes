// Xong màn cuối của một hành tinh: về hành tinh đó, rồi bay sang hành tinh kế.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, openLevel, build, press, settled, tapWin;
before(async () => { ({ page, openLevel, build, press, settled, tapWin } = await start("voyage")); });
after(() => page?.close());

const stars = (keys) => page.evaluate(`localStorage.smartnodes_planets = "8"; localStorage.smartnodes_story = "42"; localStorage.smartnodes_progress = ${JSON.stringify(JSON.stringify(Object.fromEntries(keys.map((k) => [k, 3]))))}`);
const upTo = (n) => Array.from({ length: n }, (_, c) => [1, 2, 3, 4].map((l) => `${c + 1}-${l}`)).flat();
const go = async (n) => { await page.evaluate(`location.href = "/map.html?fly=${n}"`); await page.until("document.body?.classList.contains('flying') && document.body.classList.contains('ready')", "bắt đầu bay"); };
const landed = (id) => page.until(`location.hash === "#${id}" && !location.search && document.body.classList.contains("arrived") && document.body.classList.contains("landed") && !document.getElementById("iris")`, `tới ${id}`, 25000);
const seen = (sel) => page.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!e?.getClientRects().length && getComputedStyle(e.closest("#islands") ?? e).opacity > 0.9; })()`);

test("thắng 1-4 thì nút đi tiếp dẫn về Trạm Khởi Hành, bay tới Hành tinh Ốc Sên, rồi chơi tiếp được", async () => {
  await stars(["1-1", "1-2", "1-3"]);
  await openLevel("1-4", 3);
  const answer = await page.evaluate("import('/js/missions.js').then((m) => JSON.stringify(m.LEVELS['1-4'].steps[2].answer))");
  await press("r");
  while (await page.evaluate("document.querySelectorAll('.dock .seg').length")) { const s = await page.center(".dock .seg"); await page.drag(s, await page.center(".shelf")); }
  await build(JSON.parse(answer));
  await press("t");
  await press(" ", "Space");
  await page.until("document.querySelector('#mission-overlay.show')", "thắng", 30000);
  assert.match(await page.evaluate("document.getElementById('btn-next-level').textContent"), /Bay sang hành tinh mới/);
  await tapWin("#btn-next-level");
  await page.until("location.pathname.endsWith('/map.html') && document.body?.classList.contains('flying')", "về bản đồ");
  assert.match(await page.evaluate("document.getElementById('map-title').textContent"), /Trạm Khởi Hành/);
  await landed("hill");
  await page.until("getComputedStyle(document.getElementById('islands')).opacity > 0.95", "nhãn hiện lại");
  assert.match(await page.evaluate("document.getElementById('map-title').textContent"), /Hành tinh Ốc Sên/);
  await page.pinchOn('.stone[data-level="2-1"]');
  await page.until("location.search === '?level=2-1' && document.body?.classList.contains('ready')", "vào màn 2-1", 15000);
});

test("chụm tay hoặc bấm phím cách thì tới luôn", async () => {
  await stars(upTo(4));
  await go(4);
  const from = Date.now();
  await page.hand({ x: 600, y: 300 }, false); await page.hand({ x: 600, y: 300 }, true); await page.hand({ x: 600, y: 300 }, false);
  await landed("bell");
  assert.ok(Date.now() - from < 6000);
  await go(4);
  await press(" ", "Space");
  await landed("bell");
  assert.ok(await seen("#btn-space"));
});

test("mỗi đoạn của chuyến bay có tiếng riêng, đúng thứ tự", async () => {
  await stars(upTo(1));
  const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__cues = []; addEventListener("sfx", (e) => { window.__cues.push(e.detail); sessionStorage.heard = (sessionStorage.heard ?? "") + e.detail + " "; });` });
  await go(1);
  await landed("hill");
  await page.until("window.__cues.includes('land')", "đáp xuống có tiếng");
  assert.deepEqual(await page.evaluate("window.__cues.filter((n) => n !== 'page')"), ["descend", "touch", "board", "launch", "cruise", "reveal", "tumble", "land"]);
  await page.goto("index.html");
  await page.mouse("#camera-start");
  await page.until("document.body.classList.contains('ready') && !document.querySelector('.camera-gate.show')", "trang chủ");
  await page.pinchOn("#btn-play").catch(() => {});
  await page.until("location.pathname.endsWith('/map.html') && sessionStorage.heard.split(' ').filter((n) => n === 'takeoff').length === 1", "tên lửa ở trang chủ có tiếng, đúng một lần");
  await page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
});

test("đang bay thì không bấm nhầm được gì, và sang trang trời thứ hai", async () => {
  await stars(upTo(4));
  await go(4);
  assert.deepEqual(await page.evaluate(`[...document.querySelectorAll(".map-head a, .map-head button, #islands a, .turn")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).length`), 0);
  await landed("bell");
  await page.pinchOn("#btn-space");
  await page.until("!document.body.classList.contains('landed') && !document.getElementById('iris')", "nhìn từ xa");
  assert.equal(await page.evaluate("[...document.querySelectorAll('#map-pips i')].findIndex((i) => i.classList.contains('on'))"), 1);
});

test("bay sang Phần 2 thì Tí Tách kéo biển tên ngang trời, rồi biển đi mất", async () => {
  await stars(upTo(8));
  await go(8);
  await landed("cloud");
  await page.until("document.querySelector('.part-card h2')?.textContent === 'Ngọn đèn cuối trời'", "biển tên phần mới");
  await page.until("!document.querySelector('.part-card')", "biển đi khuất", 9000);
});

test("hành tinh kế còn khoá, hoặc số lạ, thì không bay", async () => {
  await stars(["1-1"]);
  for (const n of ["1", "9", "abc"]) {
    await page.evaluate(`location.href = "/map.html?fly=${n}"`);
    await page.until(`location.search === "?fly=${n}" && document.body?.classList.contains("ready")`, "bản đồ");
    assert.equal(await page.evaluate("document.body.classList.contains('flying')"), false);
  }
});

test("giảm chuyển động thì tới thẳng, không có cảnh bay", async () => {
  await stars(upTo(2));
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page.evaluate(`location.href = "/map.html?fly=2"`);
  await page.until("location.hash === '#forest' && document.body?.classList.contains('arrived')", "tới Hành tinh Nấm");
  assert.equal(await page.evaluate("document.body.classList.contains('flying')"), false);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
