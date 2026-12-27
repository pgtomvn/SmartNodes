import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";

let page, openLevel, build, press, settled, tapWin;
before(async () => { ({ page, openLevel, build, press, settled, tapWin } = await start("story")); });
after(() => page?.close());

const FWD = { cmd: "MOVE_FWD" };
const store = (key, value) => page.evaluate(value === undefined ? `localStorage.removeItem("${key}")` : `localStorage.setItem("${key}", ${JSON.stringify(value)})`);
const open = "!!document.querySelector('#storybook.show')";
const visible = (sel) => page.evaluate(`(document.querySelector(${JSON.stringify(sel)})?.getClientRects().length ?? 0) > 0`);

test("lần đầu tới bản đồ thì đọc trang mở đầu, lần sau không mở nữa", async () => {
  await store("smartnodes_story"); await store("smartnodes_progress");
  await page.goto("map.html");
  await page.until(open, "truyện tự mở");
  assert.match(await page.evaluate("document.querySelector('#storybook h2').textContent"), /Đêm trời tắt sao/);
  await page.until("document.querySelector('.picture img').naturalWidth === 208", "tranh tải xong");
  await page.pinchOn(".next-page");
  await page.until(`!(${open})`, "đóng truyện");
  await page.goto("map.html");
  await page.until("document.body.classList.contains('ready')", "bản đồ");
  assert.equal(await page.evaluate(open), false);
});

test("thắng màn thì mở trang mới, đọc xong mới sang màn kế", async () => {
  await store("smartnodes_guesses", '{"1-1":true}');
  await openLevel("1-1", 3); // bước cuối của màn
  await build({ main: [FWD, FWD, FWD, FWD] });
  await press("t");
  await press(" ", "Space");
  await page.until("document.querySelector('#mission-overlay.show')", "thắng", 20000);
  assert.ok(await visible("#win-sticker"));
  assert.match(await page.evaluate("document.getElementById('win-sticker').textContent"), /Sao nhỏ/);
  assert.match(await page.evaluate("document.getElementById('win-learn').textContent"), /Mỗi khối là một việc/);
  // Chụm lỡ tay ngay khi thẻ vừa hiện, hoặc chụm lúc tay còn đang lướt qua nút: không tính.
  const next = await page.center("#btn-next-level");
  await page.evaluate(`document.getElementById("btn-next-level").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: ${next.x}, clientY: ${next.y} }))`);
  await new Promise((r) => setTimeout(r, 1500));
  await page.evaluate(`document.getElementById("btn-next-level").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: ${next.x}, clientY: ${next.y} }))`);
  assert.equal(await page.evaluate(open), false, "chưa bấm hẳn hoi thì truyện không được mở");
  assert.equal(await page.evaluate("location.search.includes('level=1-1') && !document.getElementById('iris')"), true);
  await tapWin("#btn-next-level");
  await page.until(open, "mở truyện");
  assert.match(await page.evaluate("document.querySelector('#storybook h2').textContent"), /Ngôi sao đầu tiên/);
  assert.match(await page.evaluate("document.querySelector('.next-page').textContent"), /Đi tiếp/);
  await page.pinchOn(".next-page").catch(() => {});
  await page.until("location.search === '?level=1-2' && document.body?.classList.contains('ready')", "sang màn 1-2", 15000);
});

test("màn kế đã chơi rồi thì đi thẳng, dù còn trang truyện chưa đọc", async () => {
  await store("smartnodes_progress", '{"1-1":3,"1-2":2}');
  await store("smartnodes_story", "1");
  await openLevel("1-1", 3); // bước cuối của màn
  await build({ main: [FWD, FWD, FWD, FWD] });
  await press("t");
  await press(" ", "Space");
  await page.until("document.querySelector('#mission-overlay.show')", "thắng", 20000);
  assert.ok(!(await visible("#win-sticker")));
  await settled();
  await press(" ", "Space");
  await page.until("location.search === '?level=1-2'", "sang màn 1-2", 15000);
  assert.equal(await page.evaluate("localStorage.smartnodes_story"), "1", "trang ấy vẫn để dành");
});

test("mỗi tab chỉ hiện đúng phần của nó, nằm gọn trong khung, ở mọi cỡ màn hình", async () => {
  await store("smartnodes_story", "42");
  await page.goto("map.html");
  await page.until("document.body.classList.contains('ready')", "bản đồ");
  await press("b");
  await page.until(open, "mở sổ");
  for (const [w, h] of [[1896, 1076], [1534, 702], [1366, 650], [1024, 768]]) {
    await page.resize(w, h);
    for (const [i, part] of [".page", ".album", ".notes"].entries()) {
      await page.evaluate(`document.querySelectorAll("#storybook .tab")[${i}].click()`);
      await page.until("document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)", "hiện xong");
      const found = JSON.parse(await page.evaluate(`JSON.stringify((() => {
        const box = (e) => e.getBoundingClientRect(), paper = box(document.querySelector("#storybook .paper")), nav = box(document.querySelector("#storybook .book-nav")), part = document.querySelector("#storybook ${part}");
        return { shown: [".page", ".album", ".notes"].filter((s) => document.querySelector("#storybook " + s).getClientRects().length), out: [...part.querySelectorAll("img, h2, p, h3, li, .sticker")].filter((e) => e.getClientRects().length).filter((e) => { const r = box(e); return r.right > paper.right + 1 || r.left < paper.left - 1 || r.bottom > paper.bottom + 1; }).length, over: Math.round(Math.max(0, paper.bottom - nav.top, nav.bottom - innerHeight, -paper.top)) };
      })())`));
      assert.deepEqual(found, { shown: [part], out: 0, over: 0 }, `${w}x${h} ${part}`);
      if (w > 1500) await page.shot(`tab-${w}-${i}`);
    }
  }
  await page.resize(1366, 768);
  await press("b");
});

test("bộ sticker: có đủ 40 ô, mỗi tờ tối đa 16 ô, cái chưa có chỉ là bóng đen, cái chưa có dẫn tới đúng màn của nó", async () => {
  await store("smartnodes_progress", '{"1-1":3,"1-2":2}');
  await page.goto("map.html");
  await page.until("document.body.classList.contains('ready')", "bản đồ");
  await page.evaluate("document.querySelector('#storybook.show .close')?.click()");
  await page.pinchOn("#btn-book");
  await page.pinchOn(".tab:nth-child(2)");
  assert.deepEqual(await page.evaluate("[document.querySelectorAll('.sticker').length, document.querySelectorAll('.sticker.got').length]"), [40, 1]);
  assert.deepEqual(await page.evaluate("['1-1', '1-2', '4-4'].map((k) => getComputedStyle(document.querySelector(`.sticker[data-level=\"${k}\"] i`)).filter.startsWith('brightness(0)'))"), [false, true, true]);
  const leaf = () => page.evaluate("[...document.querySelectorAll('.sticker')].filter((e) => e.getClientRects().length).map((e) => e.dataset.level).filter((_, i, a) => !i || i === a.length - 1)");
  assert.deepEqual(await leaf(), ["1-1", "4-4"]);
  await page.pinchOn("button.leaf:last-of-type");
  assert.deepEqual(await leaf(), ["5-1", "8-4"]);
  await page.pinchOn("button.leaf:last-of-type");
  assert.deepEqual(await leaf(), ["9-1", "10-4"]);
  await page.pinchOn("button.leaf");
  await page.pinchOn("button.leaf");
  const small = await page.evaluate("[...document.querySelectorAll('.sticker, .tab, #storybook .close')].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.width < 55 || r.height < 55 || r.bottom > innerHeight; }).length");
  assert.equal(small, 0);
  await page.pinchOn('.sticker[data-level="4-4"]'); // chưa mở: đứng yên
  assert.ok(await page.evaluate("location.pathname.endsWith('/map.html')"));
  await page.pinchOn('.sticker[data-level="1-2"]').catch(() => {});
  await page.until("location.search === '?level=1-2'", "tới màn 1-2", 15000);
});

test("sổ tay ghi nhớ: thắng màn nào thì hiện câu của màn đó", async () => {
  await store("smartnodes_progress", '{"1-1":3,"1-2":1}');
  await page.goto("map.html?notes");
  await page.until("document.body.classList.contains('ready')", "bản đồ");
  await page.pinchOn("#btn-book");
  await page.pinchOn(".tab:nth-child(3)");
  assert.deepEqual(await page.evaluate("[document.querySelectorAll('.notes li').length, document.querySelectorAll('.notes li.blank').length]"), [16, 14]);
  assert.match(await page.evaluate("document.querySelector('.notes li').textContent"), /Mỗi khối là một việc/);
  assert.deepEqual(await page.evaluate("[...document.querySelectorAll('.notes li')].filter((e) => { const r = e.getBoundingClientRect(), p = e.closest('.paper').getBoundingClientRect(); return r.bottom > p.bottom - 6 || r.bottom > innerHeight || e.scrollHeight > e.clientHeight + 1; }).length"), 0);
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
