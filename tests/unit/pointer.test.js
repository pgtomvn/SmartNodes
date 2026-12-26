import test from "node:test";
import assert from "node:assert/strict";
import { Aim, Pointer, matchHands, toCamera, toScreen } from "../../js/pointer.js";
import { pinchSpread } from "../../js/gesture.js";
import { makeHand } from "../hands.js";

const VIDEO = { width: 640, height: 480 };

// Tay đi 700 px trong 0,6 giây rồi đứng yên, có rung. Trả về các chỗ con trỏ được vẽ.
function follow(cursor, period, delay) {
  let seed = 7, next = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => (rnd() + rnd() + rnd() - 1.5) * 5, queue = [], drawn = [];
  const path = (t) => { const p = Math.max(0, Math.min(1, (t - 500) / 600)); return 200 + 700 * (10 * p ** 3 - 15 * p ** 4 + 6 * p ** 5); };
  for (let t = 0; t < 2600; t += 1000 / 144) {
    if (t >= next) { queue.push([t + delay, path(t) + noise()]); next += period; }
    while (queue.length && queue[0][0] <= t) cursor.push(queue.shift()[1], t);
    drawn.push([t, cursor.at(t) ?? 200]);
  }
  const moving = drawn.filter(([t]) => t > 500 && t < 1250), still = drawn.filter(([t]) => t > 1800).map(([, x]) => x), mean = still.reduce((a, b) => a + b) / still.length;
  return {
    off: Math.sqrt(moving.reduce((s, [t, x]) => s + (x - path(t)) ** 2, 0) / moving.length),
    leap: Math.max(...drawn.slice(1).map(([, x], i) => Math.abs(x - drawn[i][1]))),
    shake: Math.sqrt(still.reduce((s, x) => s + (x - mean) ** 2, 0) / still.length),
    past: Math.max(...drawn.map(([, x]) => x)) - 900,
  };
}
const fresh = () => { const p = new Pointer(); return { push: (x, t) => p.push(x, 0, t), at: (t) => (p.seen === null ? null : p.at(t).x) }; };
// Con trỏ của bản trước: trộn theo thời gian và chỉ vẽ khi có kết quả nhận tay.
const old = () => { let x = null, goal = 0, last = 0; return { push(v, t) { if (x === null) { x = goal = v; last = t - 33; } if (Math.abs(v - goal) >= 2) goal = v; x += (goal - x) * (1 - Math.exp((-11 * (t - last)) / 1000)); last = t; }, at: () => x }; };

for (const [name, period, delay] of [["một tay", 33, 30], ["hai tay", 50, 50]])
  test(`con trỏ mới bám tay sát hơn và không giật, chế độ ${name}`, () => {
    const now = follow(fresh(), period, delay), before = follow(old(), 56, 55);
    assert.ok(now.off < before.off * 0.75, `lệch ${now.off} so với ${before.off}`);
    assert.ok(now.leap < before.leap * 0.25, `bước nhảy ${now.leap} so với ${before.leap}`);
    assert.ok(now.shake < 2, `rung ${now.shake} px lúc đứng yên`);
    assert.ok(now.past < 15, `vượt đích ${now.past} px`);
  });

test("đổi qua lại giữa khung hình và màn hình thì về đúng chỗ", () => {
  for (const [x, y] of [[0, 0], [683, 384], [1366, 768]]) {
    const back = toScreen(toCamera({ x, y }, 1366, 768), 1366, 768);
    assert.ok(Math.hypot(back.x - x, back.y - y) < 1e-6);
  }
  assert.deepEqual(toScreen({ x: 0.99, y: 0.99 }, 1000, 500), { x: 0, y: 500 }); // ra khỏi vùng thì dừng ở mép
});

test("lúc chụm, điểm chỉ không trượt khỏi chỗ đang chỉ", () => {
  const aim = new Aim(), at = { tipX: 0.5, tipY: 0.4, steady: true }, open = makeHand("open", at), loose = makeHand("loose", at), pinch = makeHand("pinch", at);
  const before = aim.push(open, pinchSpread(open, VIDEO), false, 0);
  aim.push(loose, pinchSpread(loose, VIDEO), false, 0.03);
  const after = aim.push(pinch, pinchSpread(pinch, VIDEO), true, 0.03), tip = Math.hypot(pinch[8].x - open[8].x, pinch[8].y - open[8].y);
  assert.ok(tip > 0.08, "đầu ngón trỏ thật sự có dịch");
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < tip * 0.05);
});

test("đang chụm mà cả bàn tay di chuyển thì điểm chỉ đi theo", () => {
  const aim = new Aim(), a = makeHand("pinch", { tipX: 0.3, steady: true }), b = makeHand("pinch", { tipX: 0.6, steady: true });
  const p = aim.push(a, 0.2, true, 0), q = aim.push(b, 0.2, true, 0.03);
  assert.ok(Math.abs(q.x - p.x - 0.3) < 1e-9);
});

const A = makeHand("open", { tipX: 0.3 }), B = makeHand("open", { tipX: 0.7 });
test("hai tay đổi thứ tự trong kết quả thì tay nào vẫn là tay nấy", () => {
  const near = makeHand("open", { tipX: 0.33 }), far = makeHand("open", { tipX: 0.68 });
  assert.deepEqual(matchHands([A, B], [far, near]), [near, far]);
});
test("mất một tay thì tay kia không đổi chỗ, tay mới vào chỗ trống", () => {
  assert.deepEqual(matchHands([A, B], [B]), [null, B]);
  assert.deepEqual(matchHands([null, B], [B, A]), [A, B]);
  assert.deepEqual(matchHands([null, null], [A]), [A, null]);
  assert.deepEqual(matchHands([A, null], [B]), [B, null]); // chỉ có một tay thì dù đi xa vẫn là tay đó
});
test("một bàn tay bị nhận thành hai thì chỉ tính một", () => assert.deepEqual(matchHands([A, null], [A, makeHand("open", { tipX: 0.31 })]).filter(Boolean).length, 1));
test("tay kia vừa rời khung: tay đang kéo đi ngang chỗ đó vẫn là tay cũ", () => {
  const passing = makeHand("pinch", { tipX: 0.33 }); // sát dấu cũ của tay thứ nhất, xa chỗ vừa rồi của chính nó
  const dragging = makeHand("pinch", { tipX: 0.5 });
  assert.deepEqual(matchHands([A, dragging], [passing], [true, false]), [null, passing]);
  assert.deepEqual(matchHands([A, dragging], [passing, dragging], [true, false]), [passing, dragging]); // tay cũ quay lại thì về chỗ cũ
});
test("chỉ thấy một tay, và chỉ một tay còn dấu mới: dù nhảy xa vẫn là tay đó", () => {
  const dragging = makeHand("pinch", { tipX: 0.95 }), far = makeHand("pinch", { tipX: 0.36 }); // nhảy quá xa, lại rơi sát dấu cũ của tay kia
  assert.deepEqual(matchHands([A, dragging], [far], [true, false]), [null, far]);
});
