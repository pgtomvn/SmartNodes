// Người mới tới: chính sách hiện lên trước, chưa tick thì chưa bật camera và chưa tải bộ nhận tay.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

let page;
before(async () => { page = await open("policy", { consent: false }); await page.goto("policy.html"); await page.evaluate("localStorage.clear(); sessionStorage.clear(); localStorage.smartnodes_full = '0'; localStorage.smartnodes_story = '33'"); });
after(() => page?.close());
const shown = "document.querySelector('#policy.show')", spy = "window.__asked = 0; { const m = navigator.mediaDevices, g = m.getUserMedia; m.getUserMedia = function (...a) { window.__asked++; return g.apply(this, a); }; }";
const camera = () => page.evaluate("[window.__asked, !!document.getElementById('video-feed')?.srcObject]");

test("lần đầu vào trang chủ thì hiện chính sách, chưa tick thì nút còn khoá và camera chưa bật", async () => {
  const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: spy });
  page.spy = identifier;
  page.requests.length = 0;
  await page.goto("index.html");
  await page.until(shown, "chính sách hiện lên");
  await page.shot("policy-short");
  assert.match(await page.evaluate("document.querySelector('.promises').textContent"), /Không ghi lại thông tin của bạn/);
  assert.equal(await page.evaluate("document.querySelector('#policy .cta').disabled"), true);
  await page.mouse("#policy .cta");
  await new Promise((r) => setTimeout(r, 1200));
  assert.ok(await page.evaluate(`!!${shown}`));
  assert.deepEqual(await camera(), [0, false]);
  assert.deepEqual(page.requests.filter((u) => /mediapipe|jsdelivr/.test(u)), []);
});

test("vào thẳng bản đồ hay màn chơi cũng phải đồng ý trước", async () => {
  for (const path of ["map.html", "code.html?level=1-1"]) {
    await page.goto(path);
    await page.until(shown, `chính sách ở ${path}`);
    assert.deepEqual(await camera(), [0, false]);
  }
});

test("ba thẻ, hai thứ tiếng, không gì bị cắt; mục lục đưa tới đúng mục", async () => {
  await page.goto("index.html");
  await page.until(shown, "chính sách");
  for (const [w, h] of [[1534, 702], [1366, 650], [1920, 1080], [1024, 768]]) {
    await page.resize(w, h);
    for (const lang of ["vi", "en"]) {
      assert.equal(await page.evaluate("document.documentElement.lang"), lang, `${w}x${h}: nút đổi ngôn ngữ`);
      for (const n of [1, 2, 3]) {
        await page.mouse(`#policy .tab:nth-child(${n})`);
        const bad = await page.evaluate(`[...document.querySelectorAll("#policy :is(h2, .paper, .tab, .promises li, .note, .contents button, .terms, .tick, .cta, .lang-switch)")].filter((e) => { const r = e.getBoundingClientRect(), p = document.querySelector("#policy .paper").getBoundingClientRect(), inside = e.closest(".paper") && !e.matches(".paper"); return r.width && (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth || (inside && (r.bottom > p.bottom || r.right > p.right)) || (!e.matches(".terms") && e.scrollWidth > e.clientWidth + 2)); }).map((e) => e.className || e.tagName + " " + e.textContent.slice(0, 20))`);
        assert.deepEqual(bad, [], `${w}x${h} ${lang} thẻ ${n}`);
        await new Promise((r) => setTimeout(r, 300));
        await page.shot(`policy-${w}-${lang}-${n}`);
      }
      await page.mouse("#policy .lang-switch");
    }
  }
  await page.resize(1366, 768);
  await page.mouse("#policy .tab:nth-child(2)");
  await page.mouse(".contents button:nth-child(3)");
  await page.until("Math.abs(document.querySelector('.terms section:nth-of-type(3)').getBoundingClientRect().top - document.querySelector('.terms').getBoundingClientRect().top) < 20", "tới mục 3");
  await page.shot("policy-google");
  assert.match(await page.evaluate("document.querySelector('.terms section:nth-of-type(3)').textContent"), /MediaPipe.*Google.*số liệu kỹ thuật/s);
  assert.match(await page.evaluate("document.querySelector('.terms').textContent"), /Hệ thống không ghi lại thông tin của người chơi/);
  assert.equal(await page.evaluate("[...document.querySelectorAll('#policy a')].every((a) => a.target === '_blank' && a.rel.includes('noopener'))"), true);
  await page.mouse("#policy .tab:nth-child(1)");
});

test("tick rồi đồng ý thì camera bật ngay, và lần sau không hỏi nữa", async () => {
  await page.mouse(".tick");
  assert.equal(await page.evaluate("document.querySelector('#policy .cta').disabled"), false);
  await page.mouse("#policy .cta");
  await page.until("document.body.classList.contains('ready') && !document.querySelector('.camera-gate.show')", "vào trang chủ");
  assert.equal((await camera())[1], true);
  await page.goto("map.html");
  await page.until("document.body.classList.contains('ready')", "bản đồ");
  assert.equal(await page.evaluate(`!!${shown}`), false);
});

test("trong Cài đặt đọc lại được bằng tay, và ngừng đồng ý thì hỏi lại từ đầu", async () => {
  await page.pinchOn("#btn-settings");
  await page.pinchOn("#settings .set-keys:last-child");
  await page.until("document.querySelector('#policy.show.read')", "mở lại chính sách");
  await page.shot("policy-read");
  await page.pinchOn("#policy .close");
  assert.equal(await page.evaluate(`!!${shown}`), false);
  await page.pinchOn("#btn-settings");
  await page.pinchOn("#settings .set-keys:last-child");
  await page.pinchOn("#policy .stop-it").catch(() => {});
  await page.until(`location.pathname.endsWith("/index.html") && ${shown}`, "hỏi lại");
  assert.deepEqual([await page.evaluate("localStorage.smartnodes_consent ?? null"), ...(await camera())], [null, 0, false]);
});

test("policy.html đọc được mà không cần camera", async () => {
  await page.goto("policy.html");
  await page.until("document.querySelector('#policy.show.alone[data-tab=adults]')", "trang chính sách");
  for (const [w, h] of [[1366, 768], [1534, 702]]) {
    await page.resize(w, h);
    await new Promise((r) => setTimeout(r, 900));
    assert.deepEqual(await page.evaluate("[...document.querySelectorAll('#policy .paper, #policy .cta, #policy .lang-switch')].map((e) => e.getBoundingClientRect()).filter((r) => r.top < 0 || r.bottom > innerHeight).length + ''"), "0", `${w}x${h}`);
  }
  await page.shot("policy-page");
  assert.deepEqual(await camera(), [0, false]);
  assert.deepEqual(page.errors, []);
});
