// Bản đồ ba trang trời, trượt qua lại được, và phong cảnh riêng của từng hành tinh.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { CHAPTERS, LEVELS } from "../../js/missions.js";

const ALL = JSON.stringify(Object.fromEntries(Object.keys(LEVELS).map((k) => [k, 2]))), save = (json) => page.evaluate(`localStorage.smartnodes_progress = ${JSON.stringify(json)}`);
const PLANETS = [...CHAPTERS.map((c) => c.id), "mystery"], from = (n) => PLANETS.slice(n).map((id) => `#${id}`);
let page, press;
before(async () => { ({ page, press } = await start("map")); });
after(() => page?.close());

const ready = () => page.until("document.body.classList.contains('ready') && document.body.classList.contains('placed')", "bản đồ sẵn sàng");
const landed = "document.body.classList.contains('landed') && !document.getElementById('iris')";
const title = () => page.evaluate("document.getElementById('map-title').textContent");
// Phần tử bị che, quá nhỏ hoặc ra ngoài màn hình.
const seen = () => page.evaluate("[...document.querySelectorAll('#islands section')].flatMap((s, i) => s.querySelector('.isle-name').getClientRects().length ? [i] : [])");
const FIRST = [0, 1, 2, 3], SECOND = [4, 5, 6, 7], THIRD = [8, 9, 10];
const settled = (list) => page.until(`JSON.stringify([...document.querySelectorAll('#islands section')].flatMap((s, i) => s.classList.contains('away') ? [] : [i])) === '${JSON.stringify(list)}' && [...document.querySelectorAll('#islands section:not(.away)')].every((s) => Math.abs(parseFloat(s.style.translate) || 0) < 1)`, `tới trang có hành tinh ${list.map((i) => i + 1)}`);
// Tên hành tinh không được đè lên nhau hay lên nút.
const crowded = () => page.evaluate("(() => { const all = [...document.querySelectorAll('.isle-name, .sign, .head-tools .tool, .map-name h1, .corner .mirror')].filter((e) => e.getClientRects().length).map((e) => [e.textContent.trim() || e.className, e.getBoundingClientRect()]); return all.flatMap(([a, p], i) => all.slice(i + 1).filter(([, q]) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1).map(([b]) => a + ' đè lên ' + b)); })()");
const wrong = (sel) => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length).flatMap((e) => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), name = e.dataset.level ?? e.getAttribute("href") ?? e.id; return [r.width < 55 || r.height < 55 ? name + " nhỏ" : "", r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ? name + " ra ngoài" : "", !e.contains(hit) ? name + " bị che bởi " + (hit?.id || hit?.className) : ""].filter(Boolean); })`);

for (const [w, h] of [[1024, 768], [1534, 702], [1920, 1080]])
  test(`${w}x${h}: ba trang hành tinh và mọi màn đều bấm được, không gì đè lên gì`, async () => {
    await page.resize(w, h);
    await save(ALL);
    await page.goto("map.html");
    await ready();
    await page.noHand();
    await page.shot(`map-${w}`);
    for (const list of [THIRD, SECOND, FIRST]) { // xong hết rồi thì rồng đang ở trang ba
      await settled(list);
      await page.noHand();
      assert.deepEqual(await wrong(".planet, .sign, .head-tools .tool"), []);
      assert.deepEqual(await crowded(), []);
      await page.shot(`map-${w}-trang${list[0] / 4 + 1}`);
      if (list[0]) await page.pinchOn("#btn-prev");
    }
    for (const id of PLANETS) {
      await page.goto(`map.html?w=${w}#${id}`);
      await ready();
      await page.until(landed, `tới ${id}`);
      await new Promise((r) => setTimeout(r, 1300));
      await page.shot(`map-${w}-${id}`);
      assert.equal(await page.evaluate("[...document.querySelectorAll('.stone')].filter((e) => e.getClientRects().length).length"), id === "mystery" ? 3 : 4);
      assert.deepEqual(await wrong(".stone, .map-head .sign, .head-tools .tool"), [], id);
    }
  });

test("sang trang bằng nút, bằng phím mũi tên và bằng cách chụm vào trời rồi kéo", async () => {
  await page.resize(1534, 702);
  await save('{"1-1":3}');
  await page.goto("map.html?pages");
  await ready();
  await settled(FIRST);
  assert.deepEqual(await wrong(".sign, .head-tools .tool"), []);
  assert.deepEqual(await crowded(), []);
  await page.pinchOn("#btn-next");
  await settled(SECOND);
  assert.deepEqual(await wrong(".sign, .head-tools .tool"), []);
  assert.deepEqual(await crowded(), []);
  assert.deepEqual(await page.evaluate("['btn-prev', 'btn-next'].map((id) => document.getElementById(id).hidden)"), [false, false]);
  await press("ArrowRight", "ArrowRight");
  await settled(THIRD);
  assert.deepEqual(await page.evaluate("['btn-prev', 'btn-next'].map((id) => document.getElementById(id).hidden)"), [false, true]);
  await press("ArrowRight", "ArrowRight"); // trang cuối: đứng yên
  assert.deepEqual(await seen(), THIRD);
  await press("ArrowLeft", "ArrowLeft");
  await settled(SECOND);
  await press("ArrowLeft", "ArrowLeft");
  await settled(FIRST);
  const pull = async (from, to) => { await page.hand({ x: from, y: 655 }, false); await page.hand({ x: from, y: 655 }, true); await page.hand({ x: to, y: 655 }, true); await page.hand({ x: to, y: 655 }, false); };
  await pull(620, 560); // kéo có một chút thì trời trôi về chỗ cũ
  await settled(FIRST);
  await pull(700, 380);
  await settled(SECOND);
  await pull(550, 780);
  await settled(FIRST);
  assert.equal(await page.evaluate("location.pathname.endsWith('/map.html') && !document.body.classList.contains('landed')"), true);
});

test("tên hành tinh ghi đầy đủ", async () => assert.deepEqual(await page.evaluate("[...document.querySelectorAll('.isle-name h2')].map((e) => e.textContent)"), [...CHAPTERS.map((c) => c.title.vi), "Hành tinh Bí Ẩn"]));

test("chưa xong hành tinh này thì hành tinh sau còn khoá, xong rồi thì mở", async () => {
  await page.resize(1534, 702);
  await save('{"1-1":3,"1-2":2,"1-3":1}');
  await page.goto("map.html?lock");
  await ready();
  const shut = () => page.evaluate("[...document.querySelectorAll('.planet.locked')].map((e) => e.getAttribute('href'))");
  assert.deepEqual(await shut(), from(1));
  await page.pinchOn('.planet[href="#hill"]');
  assert.match(await title(), /Chơi xong Trạm Khởi Hành/);
  assert.equal(await page.evaluate("document.body.classList.contains('landed') || location.hash !== ''"), false);
  await page.goto("map.html?direct#night"); // gõ thẳng địa chỉ cũng không vượt được
  await ready();
  assert.equal(await page.evaluate("document.body.classList.contains('landed')"), false);
  await save('{"1-1":3,"1-2":2,"1-3":1,"1-4":1}');
  await page.goto("map.html?next");
  await ready();
  assert.deepEqual(await shut(), from(2));
});

test("bấm hành tinh thì tới nơi, bấm Bản đồ thì quay ra, nút lùi của trình duyệt cũng đúng", async () => {
  await page.resize(1366, 768);
  await page.goto("map.html");
  await ready();
  await page.pinchOn('.planet[href="#hill"]');
  await page.until(landed, "tới Hành tinh Ốc Sên");
  assert.equal(await title(), "Hành tinh Ốc Sên");
  assert.equal(await page.evaluate("location.hash"), "#hill");
  await page.pinchOn("#btn-space");
  await page.until("!document.body.classList.contains('landed') && !document.getElementById('iris')", "ra bản đồ");
  assert.equal(await title(), "Chọn một hành tinh");
  await page.evaluate("history.back()");
  await page.until(landed, "lùi lại thì về Hành tinh Ốc Sên");
  await press("Escape", "Escape");
  await page.until("!document.body.classList.contains('landed')", "Esc ra bản đồ");
});

test("chỉ tay vào màn nào thì rồng nhảy tới màn đó và biển tên hiện ra", async () => {
  await page.evaluate(`localStorage.smartnodes_progress = '{"1-1":3,"1-2":2}'`);
  await page.goto("map.html?again=1#meadow");
  await ready();
  const sign = (key) => page.evaluate(`Number(getComputedStyle(document.querySelector('.stone[data-level="${key}"] .stone-name')).opacity)`);
  await page.noHand();
  await page.until(`Number(getComputedStyle(document.querySelector('.stone[data-level="1-3"] .stone-name')).opacity) === 1`, "biển tên của màn đang chơi");
  const at = await page.evaluate("(() => { const r = document.querySelector('.stone[data-level=\"1-1\"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()");
  await page.hand(at, false);
  await page.until(`Number(getComputedStyle(document.querySelector('.stone[data-level="1-1"] .stone-name')).opacity) === 1`, "biển tên đổi theo tay");
  assert.equal(await sign("1-3"), 0);
});

test("về bản đồ từ một màn thì tới đúng hành tinh của màn đó", async () => {
  await page.goto("code.html?level=3-2");
  await page.until("document.body.classList.contains('ready')", "vào màn");
  assert.ok((await page.evaluate("document.querySelector('.game a.sign').href")).endsWith("map.html#forest"));
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
