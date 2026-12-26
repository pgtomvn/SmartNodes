// js/pointer.js
// Toán của con trỏ tay: từ 21 điểm bàn tay ra một điểm mượt trên màn hình. Không biết gì về camera hay trang.
import { follow } from "./motion.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mid = (a, b, t) => a + (b - a) * t;

// Vùng tay thoải mái trong khung hình. Tay chỉ cần đi trong vùng này là tới mọi góc màn hình, nên đỡ mỏi
// và bàn tay không bị ra khỏi khung ở mép.
export const REACH = { left: 0.14, right: 0.86, top: 0.12, bottom: 0.76 };
export const toScreen = ({ x, y }, width, height) => ({
  x: clamp((1 - x - REACH.left) / (REACH.right - REACH.left), 0, 1) * width, // khung hình soi gương nên đảo trái phải
  y: clamp((y - REACH.top) / (REACH.bottom - REACH.top), 0, 1) * height,
});
export const toCamera = ({ x, y }, width, height) => ({
  x: 1 - (REACH.left + (x / width) * (REACH.right - REACH.left)),
  y: REACH.top + (y / height) * (REACH.bottom - REACH.top),
});

// Bộ lọc 1 Euro (Casiez và cộng sự, 2012): đứng yên thì lọc mạnh cho hết rung, đi nhanh thì lọc nhẹ cho bám tay.
export class OneEuro {
  constructor({ minCutoff = 1.2, beta = 0.015, speedCutoff = 4 } = {}) { Object.assign(this, { minCutoff, beta, speedCutoff }); this.value = null; this.speed = 0; }

  push(value, dt) {
    if (this.value === null || dt <= 0) { this.value ??= value; return this.value; }
    const blend = (cutoff) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
    this.speed = mid(this.speed, (value - this.value) / dt, blend(this.speedCutoff));
    this.value = mid(this.value, value, blend(this.minCutoff + this.beta * Math.abs(this.speed)));
    return this.value;
  }
}

const RENDER = 34;     // độ bám khi vẽ, theo nhịp màn hình
const AHEAD = 0.03;   // đoán trước tối đa bấy nhiêu giây giữa hai lần nhận tay

// Một con trỏ. push() khi có kết quả nhận tay mới, at() mỗi khi màn hình vẽ.
export class Pointer {
  constructor() { this.reset(); }

  reset() { this.fx = new OneEuro(); this.fy = new OneEuro(); this.seen = this.drawn = null; this.x = this.y = 0; }

  push(x, y, now) {
    const dt = this.seen === null ? 0 : (now - this.seen) / 1000;
    this.fx.push(x, dt);
    this.fy.push(y, dt);
    if (this.seen === null) { this.x = x; this.y = y; this.drawn = now; }
    this.seen = now;
  }

  at(now) {
    if (this.seen === null) return this;
    const lead = clamp((now - this.seen) / 1000, 0, AHEAD), k = follow(RENDER, Math.max(0, now - this.drawn) / 1000);
    this.x = mid(this.x, this.fx.value + this.fx.speed * lead, k);
    this.y = mid(this.y, this.fy.value + this.fy.speed * lead, k);
    this.drawn = now;
    return this;
  }
}

// Điểm chỉ của bàn tay, theo toạ độ khung hình. Lúc chụm, đầu ngón trỏ cụp xuống khiến con trỏ trượt khỏi chỗ đang chỉ.
// Vì vậy điểm chỉ bám theo gốc ngón trỏ, còn khoảng cách tới đầu ngón thì đứng yên dần khi hai ngón tiến lại gần nhau.
export class Aim {
  constructor() { this.arm = null; }

  // spread: khoảng cách hai ngón chia cho cỡ bàn tay (js/gesture.js).
  push(hand, spread, pinching, dt) {
    const base = hand[5], tip = hand[8], arm = { x: tip.x - base.x, y: tip.y - base.y };
    if (!this.arm) this.arm = arm;
    else if (!pinching) {
      const k = follow(mid(0.6, 16, clamp((spread - 0.5) / 0.35, 0, 1)), dt);
      this.arm = { x: mid(this.arm.x, arm.x, k), y: mid(this.arm.y, arm.y, k) };
    }
    return { x: base.x + this.arm.x, y: base.y + this.arm.y };
  }
}

const palm = (hand) => hand[9], apart = (a, b) => Math.hypot(palm(a).x - palm(b).x, palm(a).y - palm(b).y);
const JUMP = 0.3;

// Ghép các bàn tay vừa thấy với hai chỗ đang theo dõi, để tay nào vẫn là tay nấy khi chúng đổi thứ tự.
// before: [bàn tay hoặc null, bàn tay hoặc null]. Trả về mảng hai phần tử cùng thứ tự đó.
// stale: tay nào chỉ còn là dấu cũ, vì khung hình vừa rồi không thấy nó. Tay còn thấy được chọn trước, để tay đang kéo khối
// đi ngang chỗ tay kia vừa rời đi thì không bị nhận nhầm sang tay kia.
export function matchHands(before, found, stale = [false, false]) {
  const hands = found.filter((h, i) => found.findIndex((o) => apart(o, h) < 0.5 * Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y)) === i).slice(0, 2), now = [null, null]; // một bàn tay đôi khi bị nhận thành hai
  const pairs = hands.flatMap((h) => before.map((b, i) => ({ h, i, d: b ? apart(b, h) : Infinity }))).filter((p) => p.d < JUMP).sort((a, b) => stale[a.i] - stale[b.i] || a.d - b.d);
  const live = [0, 1].filter((i) => before[i] && !stale[i]), only = live.length ? live : [0, 1].filter((i) => before[i]);
  if (hands.length === 1 && only.length === 1) { now[only[0]] = hands[0]; return now; } // chỉ có một tay thì dù đi xa vẫn là tay đó
  const left = new Set(hands);
  for (const { h, i } of pairs) if (left.has(h) && !now[i]) { now[i] = h; left.delete(h); }
  for (const h of left) { const i = [0, 1].find((n) => !now[n] && !before[n]) ?? [0, 1].find((n) => !now[n]); if (i !== undefined) now[i] = h; }
  return now;
}
