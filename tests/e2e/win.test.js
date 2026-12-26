// Thắng màn: rồng nhảy lên bục, không khung nào bị nhảy cóc, thẻ khen hiện đúng lúc đáp; chơi lại thì sân trở về.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../../js/missions.js";
import { start } from "./play.mjs";

let game, page;
before(async () => { game = await start("win"); page = game.page; });
after(() => page?.close());
const won = "document.querySelector('#mission-overlay.show')";
const win = async () => { await game.build(LEVELS["1-1"].steps[2].answer); await page.pinchOn("#btn-run"); await page.until(won, "thắng", 30000); };

test("từng khung 1/60 giây: rồng luôn hiện và đi liền mạch từ sân lên bục", async () => {
  await game.openLevel("1-1", 3);
  await new Promise((r) => setTimeout(r, 1500));
  const path = JSON.parse(await page.evaluate(`(async () => {
    const s = window.__scene, out = []; s.stop(); s.celebrate();
    const stand = s.stand; let hero = null;
    s.stand = function (img, x, y, o) { if (img.width > 20 && o?.shade === 0 && !hero) { const d = img.getContext("2d").getImageData(0, 0, img.width, img.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; hero = { x, y, w: img.width * o.sx, n }; } return stand.call(this, img, x, y, o); };
    s._field = () => {};
    for (let i = 0; i < 110; i++) { hero = null; s.time += 1 / 60; s.update(1 / 60); s.draw(1 / 60); out.push({ ...hero, down: s.party.down }); }
    return JSON.stringify({ out, W: s.W, H: s.H });
  })()`));
  const { out, W, H } = path;
  for (const [i, p] of out.entries()) {
    assert.ok(p.n > 100, `khung ${i}: rồng bị trống`);
    if (!i) continue;
    assert.ok(Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y) < H * 0.075, `khung ${i}: rồng nhảy cóc`);
    assert.ok(Math.abs(p.down - out[i - 1].down) < H * 0.08, `khung ${i}: sân nhảy cóc`);
  }
  assert.ok(Math.abs(out.at(-1).x - W * 0.21) < 2 && Math.abs(out.at(-1).y - H * 0.8) < 2 && out.at(-1).down > H, "rồng đứng trên bục, sân đã khuất");
});

test("thắng thật: thẻ khen hiện khi rồng đã đáp, bấm chơi lại thì sân trồi lên và chơi tiếp được", async () => {
  await game.openLevel("1-1", 3);
  await win();
  assert.equal(await page.evaluate("window.__scene.party.landed"), true);
  await new Promise((r) => setTimeout(r, 1500));
  await page.shot("win-card");
  await page.pinchOn("#btn-retry");
  await page.until("!window.__scene.party && window.__scene.sunk === 0 && !document.body.classList.contains('won')", "sân trở về");
  await page.until("document.querySelectorAll('.hang').length > 0", "khối lệnh");
  await page.shot("win-retry");
});

test("giảm chuyển động: không có cú nhảy, rồng đứng sẵn trên bục", async () => {
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await game.openLevel("1-1", 3);
  await win();
  assert.equal(await page.evaluate("window.__scene.party.landed && window.__scene.party.air === 1"), true);
  await page.shot("win-calm");
  await page.send("Emulation.setEmulatedMedia", { features: [] });
  assert.deepEqual(page.errors, []);
});
