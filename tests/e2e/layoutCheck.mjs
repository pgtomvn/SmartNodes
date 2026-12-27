// Bài kiểm bố cục dùng chung cho layout.test.js và layout2.test.js: mỗi file một nhóm màn, để chạy song song được.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { start } from "./play.mjs";
import { LEVELS } from "../../js/missions.js";

// list: các [màn, bước]. filled: những màn cần xếp sẵn lời giải trước khi đo.
// sizes: nhỏ hoặc lớn, mỗi file hai cỡ màn hình cho nhanh.
export const SMALL = [[1024, 768], [1366, 650]], LARGE = [[1534, 702], [1920, 1080]];
// Cỡ trang sau khi co giãn (js/stageSize.js): điện thoại nằm ngang, và máy tính bảng nằm ngang.
export const PHONE = [[1040, 520], [1156, 520]], TABLET = [[1024, 650], [1180, 820]];
export function layout(name, list, filled, sizes) {
let page, landed, openLevel, build;
before(async () => { ({ page, landed, openLevel, build } = await start(name)); });
after(() => page?.close());

// 1534x702: màn hình 1920x1080 phóng 125%, trừ thanh của trình duyệt. 1366x650: laptop nhỏ, cũng trừ thanh của trình duyệt.
for (const [w, h] of sizes)
  test(`màn hình ${w}x${h}: thấy cả sân, mọi nút đủ lớn và không bị che`, async () => {
    await page.resize(w, h);
    for (const [key, step] of list) {
      await openLevel(key, step);
      if (filled.includes(key)) await build(LEVELS[key].steps[step - 1].answer);
      await page.noHand();
      await page.until("window.__scene.W === Math.ceil(innerWidth / window.__scene.k)", "vẽ lại theo cỡ mới");
      await landed();
      await new Promise((r) => setTimeout(r, 900));
      const r = await page.evaluate(`(() => {
        const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
        const s = window.__scene, view = box(document.getElementById("viewport-3d")), outside = [];
        const size = { x: s.cols, z: s.rows };
        const place = (x, z) => {
          return [(s.x0 + (x + .5) * s.tw) * s.k, (s.y0 + (z + .5) * s.th) * s.k];
        };
        for (const x of [-.5, size.x - .5]) for (const z of [-.5, size.z - .5]) {
          const [px, py] = place(x, z);
          if (px < view.l || px > view.r || py < view.t || py > view.b) outside.push([x, z, Math.round(px), Math.round(py)]);
        }
        const small = [], covered = [], off = [];
        for (const e of document.querySelectorAll(".seg, .shell, .spot, .hang, .controls button, #btn-guide, .sign, .path-dot")) {
          if (e.closest("#mission-overlay") || !e.getClientRects().length) continue;
          const q = box(e), name = e.id || e.dataset.cmd || e.className;
          if (q.w < 55.5 || q.h < 55.5) small.push(name + " " + Math.round(q.w) + "x" + Math.round(q.h));
          if (q.l < -1 || q.t < -1 || q.r > innerWidth + 1 || q.b > innerHeight + 1) off.push(name);
          const hit = document.elementFromPoint(q.l + q.w / 2, q.t + q.h / 2);
          if (!e.contains(hit)) covered.push(name + " bởi " + (hit?.id || hit?.className));
        }
        const talk = box(document.querySelector(".speech"));
        if (Math.abs(talk.l + talk.r - innerWidth) > 3) off.push("khung lời thoại lệch giữa");
        // Không khung nào được chồng lên khung nào.
        const parts = [".game a.sign", ".speech", ".game-head .tools", ".mirror", "#track-display", ".side .tools", "#btn-run", ".shelf", ".dock .worms"].map((s) => [s, box(document.querySelector(s))]);
        for (const [i, [a, p]] of parts.entries()) for (const [b, q] of parts.slice(i + 1)) if (Math.min(p.r, q.r) - Math.max(p.l, q.l) > 1 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 1) covered.push(a + " chồng lên " + b);
        for (const e of document.querySelectorAll(".game :is(.seg, .shell, .hang, .tool) > img")) if (e.getClientRects().length && box(e).w < 40) small.push("hình " + e.getAttribute("src") + " " + Math.round(box(e).w));
        return { outside, small, covered, off };
      })()`);
      await page.shot(`layout-${w}-${key.replace(/&/g, "_")}`);
      assert.deepEqual(r, { outside: [], small: [], covered: [], off: [] }, `màn ${key}`);
    }
  });

test("không có lỗi JavaScript trong suốt lúc chơi", () => assert.deepEqual(page.errors, []));
}
