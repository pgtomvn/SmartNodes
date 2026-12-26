// Đi qua đủ mọi bước của mọi màn: sân nào cũng phải mở được, ô đủ to, nằm trọn trong khung, và kệ khối không tràn.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { CHAPTERS } from "../../js/missions.js";

let page, openLevel;
before(async () => { ({ page, openLevel } = await start("tour")); await page.resize(1534, 702); });
after(() => page?.close());

// TOUR=1234 hoặc TOUR=5678: chỉ đi các hành tinh ấy, để chia bài kiểm thành phần ngắn.
for (const [c, chapter] of CHAPTERS.entries()) if ((process.env.TOUR ?? "12345678").includes(c + 1)) test(`${chapter.title.vi}: 12 bước`, async () => {
  for (const [l, { steps }] of chapter.levels.entries()) for (const i of steps.keys()) {
    const key = `${c + 1}-${l + 1}`;
    await openLevel(key, i + 1);
    await new Promise((r) => setTimeout(r, 500));
    const seen = await page.evaluate(`(() => {
      const s = window.__scene, v = document.getElementById("viewport-3d").getBoundingClientRect(), bad = [];
      const left = s.x0 * s.k, top = s.y0 * s.k, right = (s.x0 + s.cols * s.tw) * s.k, bottom = (s.y0 + s.rows * s.th) * s.k;
      if (left < v.left || right > v.right || top < v.top || bottom > v.bottom) bad.push("sân tràn khung");
      if (s.tw * s.k < 46) bad.push("ô nhỏ " + Math.round(s.tw * s.k));
      const dock = document.querySelector(".dock").getBoundingClientRect().top, p = document.getElementById("mission-text"), talk = p.closest(".speech").getBoundingClientRect();
      for (const e of document.querySelectorAll(".hang")) if (e.getBoundingClientRect().bottom > dock + 2) bad.push("kệ chạm đường ray: " + e.dataset.cmd);
      const words = p.getBoundingClientRect(); if (words.bottom > talk.bottom || words.height > 64) bad.push("lời thoại quá dài");
      return bad;
    })()`);
    await page.shot(`tour-${key}-${i + 1}`);
    assert.deepEqual(seen, [], `${key} bước ${i + 1}`);
  }
});

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
