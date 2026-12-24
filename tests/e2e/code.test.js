import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

let page;
before(async () => { page = await open("code"); });
after(() => page?.close());

const block = (cmd) => `.palette-content .code-block[data-cmd="${cmd}"]`;
const slot = (n) => `.cmd-slot[data-index="${n - 1}"]`;
const filled = () => page.evaluate(`[...document.querySelectorAll(".cmd-slot")].flatMap((s, i) => s.querySelector(".code-block") ? [i + 1 + ":" + s.querySelector(".code-block").dataset.cmd] : [])`);

// Đọc cảnh 3D từ bên ngoài để so rồng với đích, không cần thêm mã kiểm thử vào ứng dụng.
async function openLevel(n) {
  await page.goto(`code.html?level=${n}`);
  await page.evaluate(`(async () => {
    const { CodeScene } = await import("/js/codeScene.js");
    window.__ran = [];
    const { _postUpdate, play } = CodeScene.prototype;
    CodeScene.prototype._postUpdate = function (...a) { window.__scene = this; return _postUpdate.apply(this, a); };
    CodeScene.prototype.play = function (step, ...a) { window.__ran.push(step.cmd); return play.call(this, step, ...a); };
  })()`);
  await page.until("window.__scene?.activeModel && !document.querySelector('.camera-gate.show')", `vào màn ${n}`);
}
const gap = () => page.evaluate(`(() => { const s = window.__scene, V = s.targetPosition.constructor;
  const a = s.activeModel.getWorldPosition(new V()), b = s.goalMesh.getWorldPosition(new V()); return Math.hypot(a.x - b.x, a.z - b.z) / s.stepSize; })()`);
async function build(cmds) { for (const [i, c] of cmds.entries()) await page.drag(block(c), slot(i + 1)); await page.noHand(); }

test("chuyển khối sang ô khác thì chỉ còn một khối", async () => {
  await openLevel(1);
  await page.drag(block("DANCE"), slot(1));
  assert.deepEqual(await filled(), ["1:DANCE"]);
  await page.drag(slot(1), slot(4));
  assert.deepEqual(await filled(), ["4:DANCE"]);
  await page.pinchOn("#btn-run");
  await page.until("window.__ran.length > 0 && !document.querySelector('#btn-run.running')", "chạy xong");
  assert.deepEqual(await page.evaluate("window.__ran"), ["DANCE"]);
});

test("khối đã bỏ vào thùng rác thì không chạy nữa", async () => {
  await page.evaluate("window.__ran.length = 0");
  await page.drag(slot(4), "#trash-zone");
  assert.deepEqual(await filled(), []);
  await page.pinchOn("#btn-run");
  await page.until("/khối/i.test(document.getElementById('game-message').textContent)", "nhắc kéo khối");
  assert.deepEqual(await page.evaluate("window.__ran"), []);
});

test("mất tay khi đang kéo thì khối về chỗ cũ, không kẹt", async () => {
  await page.drag(block("COLOR"), slot(2));
  const from = await page.center(slot(2)), away = await page.center("#viewport-3d");
  await page.hand(from, false); await page.hand(from, true); await page.hand(away, true);
  await page.noHand();
  await page.until("!document.querySelector('.code-block.ghost')", "khối thôi bay theo tay");
  assert.deepEqual(await filled(), ["2:COLOR"]);
});

test("nút tốc độ và lặp bấm được bằng tay", async () => {
  const before = await page.evaluate("document.getElementById('btn-speed').textContent");
  await page.pinchOn("#btn-speed");
  assert.notEqual(await page.evaluate("document.getElementById('btn-speed').textContent"), before);
  await page.pinchOn("#btn-loop");
  assert.equal(await page.evaluate("document.getElementById('btn-loop').getAttribute('aria-pressed')"), "true");
});

test("màn 1 thắng được bằng tay, rồng đứng đúng trên ngôi sao", async () => {
  await openLevel(1);
  await build(["MOVE_FWD", "MOVE_FWD", "MOVE_FWD", "TURN_LEFT", "MOVE_FWD", "MOVE_FWD"]);
  await page.shot("level1-ready");
  await page.pinchOn("#btn-run"); await page.noHand();
  await page.until("document.querySelector('#mission-overlay.show')", "báo thắng", 15000);
  assert.ok(await gap() < 0.25, `cách đích ${await gap()} ô`);
  assert.match(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), /level=2$/);
  await page.shot("level1-win");
});

test("màn 2 là màn cuối: thắng rồi không mời sang màn không có thật", async () => {
  await openLevel(2);
  await page.shot("level2-start");
  await build(["MOVE_BACK", "TURN_LEFT", "MOVE_FWD", "MOVE_FWD", "MOVE_FWD", "TURN_RIGHT", "MOVE_FWD", "MOVE_FWD", "MOVE_FWD"]);
  await page.pinchOn("#btn-run"); await page.noHand();
  await page.until("document.querySelector('#mission-overlay.show')", "báo thắng", 20000);
  assert.ok(await gap() < 0.25, `cách đích ${await gap()} ô`);
  assert.equal(await page.evaluate("document.getElementById('btn-next-level').getClientRects().length"), 0);
});

test("bật Lặp với chương trình không sinh bước nào thì không treo trang", async () => {
  await openLevel(2);
  await page.pinchOn("#btn-loop");
  await page.drag(block("REPEAT_2"), slot(1));
  await page.pinchOn("#btn-run");
  await page.until("document.getElementById('game-message').textContent && !document.querySelector('#btn-run.running')", "dừng và nhắc", 5000);
});

for (const [w, h] of [[1024, 768], [1366, 768], [1920, 1080]])
  test(`màn hình ${w}x${h}: thấy cả sân và mọi ô lệnh`, async () => {
    await page.resize(w, h);
    await openLevel(2);
    await page.until("window.__scene.renderer.domElement.clientWidth === innerWidth", "vẽ lại theo cỡ mới");
    const r = await page.evaluate(`(() => {
      const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const s = window.__scene, V = s.targetPosition.constructor, view = box(document.getElementById("viewport-3d"));
      const { minX, maxX, minZ, maxZ } = s.mission.arena.bounds;
      const outside = [];
      for (const x of [minX - .5, maxX + .5]) for (const z of [minZ - .5, maxZ + .5]) {
        const p = new V(x * s.stepSize, s.floorY, z * s.stepSize).project(s.camera), px = (p.x + 1) / 2 * innerWidth, py = (1 - p.y) / 2 * innerHeight;
        if (px < view.l || px > view.r || py < view.t || py > view.b) outside.push([x, z, Math.round(px), Math.round(py)]);
      }
      const small = [], covered = [];
      for (const e of document.querySelectorAll(".cmd-slot, .palette-content .code-block, .controls button, #trash-zone")) {
        const q = box(e), name = e.id || e.dataset.cmd || "ô " + (Number(e.dataset.index) + 1);
        if (q.w < 56 || q.h < 56) small.push(name + " " + Math.round(q.w) + "x" + Math.round(q.h));
        for (const [x, y] of [[q.l + 4, q.t + q.h / 2], [q.r - 4, q.t + q.h / 2], [q.l + q.w / 2, q.t + 4], [q.l + q.w / 2, q.b - 4]]) if (!e.contains(document.elementFromPoint(x, y))) covered.push(name);
      }
      return { outside, small, covered };
    })()`);
    await page.shot(`layout-${w}`);
    assert.deepEqual(r, { outside: [], small: [], covered: [] });
  });

test("không có lỗi JavaScript trong suốt quá trình chơi", () => assert.deepEqual(page.errors, []));
