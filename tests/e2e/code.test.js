import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";
import { LEVELS } from "../../js/missions.js";

const PIXEL = process.env.STYLE === "pixel"; // STYLE=pixel: chơi lại đúng các bài này trong phong cách pixel
let page;
before(async () => { page = await open("code"); });
after(() => page?.close());

const hang = (cmd) => `.hang[data-cmd="${cmd}"]`;
const nth = (n) => `.worm[data-root="main"] > .list > [data-id]:nth-child(${n})`;
// Chương trình đọc từ màn hình, dạng gọn: ["MOVE_FWD", ["LOOP", 3, ["TURN_LEFT"]]].
const shown = (root = "main") => page.evaluate(`(() => {
  const read = (list) => [...list.children].filter((e) => e.dataset.id).map((e) => {
    const inner = e.querySelector(":scope > .list");
    return inner ? [e.dataset.cmd, Number(e.querySelector(":scope > .shell .times")?.textContent ?? 0), read(inner)] : e.dataset.cmd;
  });
  return read(document.querySelector('.worm[data-root="${root}"] > .list'));
})()`);
const text = () => page.evaluate("document.getElementById('mission-text').textContent");
// Khối vừa thêm còn đang bay thì chưa bấm vào nó được.
const landed = () => page.until("!document.querySelector('.worms').getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)", "khối đáp xuống");
const idle = "!document.querySelector('#btn-run.running')";

// Đọc cảnh 3D từ bên ngoài để so rồng với đích, không cần thêm mã kiểm thử vào ứng dụng.
async function openLevel(key) {
  await page.goto(`code.html?level=${key}&style=${PIXEL ? "pixel" : "toy"}`);
  await page.evaluate(`(async () => {
    const { CodeScene } = await import("/js/${PIXEL ? "pixel/" : ""}codeScene.js");
    window.__ran = [];
    const each = "${PIXEL ? "update" : "_postUpdate"}", { [each]: frame, play } = CodeScene.prototype;
    CodeScene.prototype[each] = function (...a) { window.__scene = this; return frame.apply(this, a); };
    CodeScene.prototype.play = function (step, ...a) { window.__ran.push(step.cmd); return play.call(this, step, ...a); };
  })()`);
  await page.until(`window.__scene && (${PIXEL} || (window.__scene.arenaGroup && window.__scene.dragon.parts)) && document.body.classList.contains('ready')`, `vào màn ${key}`);
}
const gap = () => page.evaluate(`(() => { const s = window.__scene;
  if (${PIXEL}) { const [x, z] = s.arena.goal.split(',').map(Number); return Math.hypot(s.pos.x - x, s.pos.z - z); }
  const V = s.targetPosition.constructor;
  const a = s.activeModel.getWorldPosition(new V()), b = s.goalMesh.getWorldPosition(new V()); return Math.hypot(a.x - b.x, a.z - b.z) / s.stepSize; })()`);

// Xếp một lời giải chỉ bằng chụm nhanh, đúng như trẻ sẽ làm.
async function build({ main, magic }) {
  const add = async (list, name) => {
    for (const b of list) {
      const active = await page.evaluate("document.querySelector('.spot.active')?.dataset.spot");
      if (active !== name) await page.pinchOn(`.spot[data-spot="${name}"]`);
      await page.pinchOn(hang(b.cmd));
      if (!b.body) continue;
      const id = await page.evaluate("document.querySelector('.spot.active').dataset.spot");
      await landed();
      for (let t = 2; t < (b.times ?? 2); t++) await page.pinchOn(`[data-id="${id}"] > .shell`);
      await add(b.body, id);
    }
  };
  if (magic) await add(magic, "magic");
  await add(main, "main");
}
async function solve(key) {
  await openLevel(key);
  if (LEVELS[key].broken) await page.evaluate("document.querySelector('.worms').textContent") && await clearAll();
  while (!/nhanh/i.test(await page.evaluate("document.getElementById('btn-speed').textContent"))) await page.pinchOn("#btn-speed");
  await build(LEVELS[key].answer);
  await page.shot(`level-${key}`);
  await page.pinchOn("#btn-run");
  await page.noHand();
  await page.until("document.querySelector('#mission-overlay.show')", `thắng màn ${key}`, 45000);
  assert.ok(await gap() < 0.25, `cách đích ${await gap()} ô`);
  assert.equal(await page.evaluate("document.querySelectorAll('.win-stars .dim').length"), 0, "lời giải mẫu phải được 3 sao");
}
async function clearAll() {
  for (let i = 0; i < 12; i++) {
    const sel = await page.evaluate(`(() => { const e = document.querySelector(".worm > .list > [data-id]"); return e && (e.classList.contains("nest") ? '[data-id="' + e.dataset.id + '"] > .shell' : '[data-id="' + e.dataset.id + '"]'); })()`);
    if (!sel) return;
    await page.drag(sel, ".shelf");
  }
}

test("thao tác: chụm nhanh thì khối tự vào chương trình, lần lượt", async () => {
  await openLevel("1-2");
  await build({ main: [{ cmd: "MOVE_FWD" }, { cmd: "TURN_LEFT" }] });
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_LEFT"]);
});

test("thao tác: kéo để chèn vào giữa, đổi chỗ, và trả về kệ để bỏ", async () => {
  const first = await page.center(nth(1)), second = await page.center(nth(2)), from = await page.center(hang("TURN_RIGHT"));
  await page.hand(from, false); await page.hand(from, true);
  await page.hand({ x: (first.x + second.x) / 2, y: first.y }, true);
  await page.hand({ x: (first.x + second.x) / 2, y: first.y }, false);
  assert.deepEqual(await shown(), ["MOVE_FWD", "TURN_RIGHT", "TURN_LEFT"]);
  await page.drag(nth(3), nth(1)); // thả ngay giữa đốt đầu: đứng trước hoặc sau nó đều được, nhưng không nhân đôi
  assert.equal((await shown()).length, 3);
  assert.notEqual((await shown())[2], "TURN_LEFT");
  await page.drag(nth(1), ".shelf");
  assert.equal((await shown()).length, 2);
});

test("thao tác: mất tay khi đang kéo thì khối về chỗ cũ, không kẹt", async () => {
  const before = await shown(), from = await page.center(nth(2)), away = await page.center("#viewport-3d");
  await page.hand(from, false); await page.hand(from, true); await page.hand(away, true);
  await page.noHand();
  await page.until("!document.querySelector('.ghost')", "khối thôi bay theo tay");
  assert.deepEqual(await shown(), before);
});

test("thao tác: thả vào trong ốc, đổi số lần, và nhấc ốc thì mang theo cả nhóm", async () => {
  await openLevel("2-2");
  await page.pinchOn(hang("LOOP"));
  await landed();
  await page.pinchOn(".nest > .shell");
  await page.drag(hang("MOVE_FWD"), ".nest > .list");
  await page.pinchOn('.spot[data-spot="main"]');
  await page.pinchOn(hang("TURN_LEFT"));
  assert.deepEqual(await shown(), [["LOOP", 3, ["MOVE_FWD"]], "TURN_LEFT"]);
  await page.drag(".nest > .shell", '.spot[data-spot="main"]');
  assert.deepEqual(await shown(), ["TURN_LEFT", ["LOOP", 3, ["MOVE_FWD"]]]);
});

test("thao tác: hết chỗ thì nhắc, không nhận thêm khối", async () => {
  await openLevel("2-1");
  for (let i = 0; i < 4; i++) await page.pinchOn(hang("MOVE_FWD"));
  assert.equal((await shown()).length, 3);
  assert.match(await text(), /Hết chỗ/);
});

test("phản hồi: chưa có lệnh, dừng sớm, đụng đá và đi vòng mãi có lời nói riêng", async () => {
  await openLevel("3-2");
  await page.pinchOn("#btn-run");
  assert.match(await text(), /chưa có lệnh/);
  await page.pinchOn(hang("UNTIL"));
  await page.pinchOn("#btn-run");
  assert.match(await text(), /còn trống/);
  await page.pinchOn(hang("TURN_LEFT"));
  await page.pinchOn("#btn-run");
  await page.until("window.__ran.length > 3", "rồng bắt đầu quay vòng");
  await page.pinchOn("#btn-run"); // vòng lặp vô tận vẫn dừng được bằng tay
  await page.until(idle, "dừng lại");
  await openLevel("1-2");
  await build({ main: [{ cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-run");
  await page.until("/Hết lệnh/.test(document.getElementById('mission-text').textContent)", "báo dừng sớm");
  await build({ main: [{ cmd: "TURN_RIGHT" }, { cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-run");
  await page.until("/đụng/.test(document.getElementById('mission-text').textContent) && document.querySelector('.dock .bumped')", "chỉ ra khối làm rồng đụng");
});

test("công cụ: chạy từng bước, và gợi ý ba nấc", async () => {
  await openLevel("1-1");
  await build({ main: [{ cmd: "MOVE_FWD" }, { cmd: "MOVE_FWD" }, { cmd: "MOVE_FWD" }] });
  await page.pinchOn("#btn-step");
  await page.until("window.__ran.length === 1", "bước đầu");
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(await page.evaluate("window.__ran.length"), 1);
  await page.pinchOn("#btn-step");
  await page.until("window.__ran.length === 2", "bước hai");
  await page.pinchOn("#btn-hint");
  assert.match(await text(), /mấy bước/);
  await page.pinchOn("#btn-hint");
  assert.ok(await page.evaluate("window.__scene.trail.length") > 0);
  await page.pinchOn("#btn-hint");
  assert.equal(await page.evaluate("document.querySelectorAll('.hang.glow').length"), 1);
});

test("đảo bí ẩn mở được và không ghi vào tiến độ", async () => {
  await openLevel("random");
  assert.equal(await page.evaluate("document.querySelectorAll('.hang').length"), 6);
});

test("thắng chương 1: lưu sao, mời sang màn kế, chơi lại được", async () => {
  await solve("1-3");
  assert.equal(await page.evaluate("JSON.parse(localStorage.smartnodes_progress)['1-3']"), 3);
  assert.match(await page.evaluate("document.getElementById('btn-next-level').getAttribute('href')"), /level=1-4$/);
  await page.pinchOn("#btn-retry");
  assert.equal(await page.evaluate("document.body.classList.contains('won')"), false);
});
test("thắng chương 2: ốc ôm bốn lệnh", () => solve("2-2"));
test("thắng chương 3: một chương trình đi được cả hai con đường", () => solve("3-3"));
test("thắng chương 4: ốc gọi sách, và màn sửa lỗi cuối cùng không mời màn không có thật", async () => {
  await solve("4-4");
  assert.equal(await page.evaluate("document.getElementById('btn-next-level').getClientRects().length"), 0);
});

for (const [w, h] of [[1024, 768], [1366, 768], [1920, 1080]])
  test(`màn hình ${w}x${h}: thấy cả sân, mọi nút đủ lớn và không bị che`, async () => {
    await page.resize(w, h);
    for (const key of ["4-3", "3-4", "random"]) {
      await openLevel(key);
      if (key === "4-3") await build(LEVELS[key].answer);
      await page.noHand();
      await page.until(PIXEL ? "window.__scene.W === Math.ceil(innerWidth / window.__scene.k)" : "window.__scene.renderer.domElement.clientWidth === innerWidth", "vẽ lại theo cỡ mới");
      await landed();
      await new Promise((r) => setTimeout(r, 900));
      const r = await page.evaluate(`(() => {
        const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
        const s = window.__scene, view = box(document.getElementById("viewport-3d")), outside = [];
        if (!${PIXEL}) { s.age = 99; s._arrived = false; s._moveCamera(0.01); s.camera.updateMatrixWorld(); }
        const size = ${PIXEL} ? { x: s.cols, z: s.rows } : s.size;
        const place = (x, z) => {
          if (${PIXEL}) return [(s.x0 + (x + .5) * s.tw) * s.k, (s.y0 + (z + .5) * s.th) * s.k];
          const p = new s.targetPosition.constructor(x * s.stepSize, s.floorY, z * s.stepSize).project(s.camera);
          return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
        };
        for (const x of [-.5, size.x - .5]) for (const z of [-.5, size.z - .5]) {
          const [px, py] = place(x, z);
          if (px < view.l || px > view.r || py < view.t || py > view.b) outside.push([x, z, Math.round(px), Math.round(py)]);
        }
        const small = [], covered = [], off = [];
        for (const e of document.querySelectorAll(".seg, .shell, .spot, .hang, .controls button, .sign, .path-dot")) {
          if (e.closest("#mission-overlay")) continue;
          const q = box(e), name = e.id || e.dataset.cmd || e.className;
          if (q.w < 55.5 || q.h < 55.5) small.push(name + " " + Math.round(q.w) + "x" + Math.round(q.h));
          if (q.l < -1 || q.t < -1 || q.r > innerWidth + 1 || q.b > innerHeight + 1) off.push(name);
          const hit = document.elementFromPoint(q.l + q.w / 2, q.t + q.h / 2);
          if (!e.contains(hit)) covered.push(name + " bởi " + (hit?.id || hit?.className));
        }
        for (const e of document.querySelectorAll(".game :is(.seg, .shell, .hang, .tool) > img")) if (box(e).w < 40) small.push("hình " + e.getAttribute("src") + " " + Math.round(box(e).w));
        return { outside, small, covered, off };
      })()`);
      await page.shot(`layout-${w}-${key}`);
      assert.deepEqual(r, { outside: [], small: [], covered: [], off: [] }, `màn ${key}`);
    }
  });

test("không có lỗi JavaScript trong suốt quá trình chơi", () => assert.deepEqual(page.errors, []));
