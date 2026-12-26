// Nhạc nền thật, không giả lập: sảnh chờ luân phiên hai bài, sang trang thì nghe tiếp, hành tinh nào cũng phát được bài của mình.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

let page;
before(async () => { page = await open("music", { puppet: false }); });
after(() => page?.close());
const load = () => page.evaluate(`(async () => { window.M = await import("/js/music.js"); window.S = await import("/js/sfx.js"); })()`);
const on = (name) => `(() => { const p = M.playing(); return p?.name === "${name}" && p.at !== null; })()`;

test("sảnh chờ: hết bài này tới bài kia rồi quay lại, sang trang thì nghe tiếp chỗ đang dở", async () => {
  await page.goto("tools/nghe-nhac.html");
  await page.mouse("h1"); // bấm thật thì trình duyệt mới cho phát
  await load();
  await page.evaluate(`M.TRACKS["a-home"].rounds = 0.2; M.TRACKS["b-home"].rounds = 0.04; M.startMusic("home")`);
  await page.until(on("a-home"), "bài thứ nhất");
  await page.until(on("b-home"), "sang bài thứ hai");
  await page.until(on("a-home"), "quay lại bài thứ nhất");
  await page.evaluate("M.TRACKS['a-home'].rounds = 4");
  await page.until("sessionStorage.smartnodes_music_spot.includes('\"lobby\":0')", "nhớ đang ở bài nào");
  await page.evaluate("M.stopMusic()");
  await page.evaluate(`sessionStorage.smartnodes_music_spot = JSON.stringify({ lobby: 1, "b-home": 50 })`);
  await page.goto("tools/nghe-nhac.html");
  await load();
  await page.evaluate(`M.startMusic("home")`);
  await page.until(on("b-home"), "nghe tiếp bài thứ hai");
  assert.ok(await page.evaluate("M.playing().at") >= 50);
});

test("bài nào của hành tinh cũng giải mã và phát được", async () => {
  for (const [id, name] of Object.entries(JSON.parse(await page.evaluate("JSON.stringify(M.PLANETS)")))) {
    await page.evaluate(`M.startMusic("${id}")`);
    await page.until(on(name), `nhạc của ${id}`);
  }
});

test("tiếng động nào cũng nghe được, và để mức to nhất cũng không bị rè", async () => {
  const all = JSON.parse(await page.evaluate(`(async () => {
    const out = {};
    for (const name of S.soundNames) {
      const ctx = new OfflineAudioContext(1, 24000 * 3, 24000);
      S.perform(ctx, name, 1.5);
      const d = (await ctx.startRendering()).getChannelData(0), part = Array.from({ length: 12 }, (_, i) => { let s = 0; for (let k = 0; k < 6000; k++) s += d[i * 6000 + k] ** 2; return Math.round(10 * Math.log10(s / 6000 + 1e-9)); });
      out[name] = { peak: Number(d.reduce((a, v) => Math.max(a, Math.abs(v)), 0).toFixed(2)), part };
    }
    return JSON.stringify(out);
  })()`));
  if (process.env.SHOW) for (const [name, { peak, part }] of Object.entries(all)) console.log(name.padEnd(9), peak, part.join(" "));
  for (const [name, { peak, part }] of Object.entries(all)) assert.ok(peak < 1 && Math.max(...part) > -45, `${name}: đỉnh ${peak}, to nhất ${Math.max(...part)} dB`);
});

test("không có lỗi JavaScript", () => assert.deepEqual(page.errors, []));
