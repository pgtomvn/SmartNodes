// js/fx.js
// Bụi sao bay trên giao diện: vệt sau khối đang bay, chùm sáng khi khối đáp, vệt theo tay. Chỉ vẽ khi có hạt.
const CELL = 4, STAR = ["#fff0a0", "#ffd75c", "#ffffff", "#8ff0dc"];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let el = null, g = null, bits = [], last = 0, running = false;

function open() {
  if (el) return;
  el = Object.assign(document.createElement("canvas"), { id: "fx" });
  document.body.append(el);
  g = el.getContext("2d");
  const fit = () => Object.assign(el, { width: innerWidth, height: innerHeight });
  addEventListener("resize", fit);
  fit();
}

function add(bit) {
  if (calm.matches || bits.length > 260) return;
  open();
  bits.push({ t: 0, vx: 0, vy: 0, gravity: 0, size: 2, ...bit });
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  g.clearRect(0, 0, el.width, el.height);
  bits = bits.filter((b) => (b.t += dt) < b.life);
  for (const b of bits) {
    b.vy += b.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const n = Math.max(1, Math.ceil(b.size * (1 - b.t / b.life))) * CELL;
    g.fillStyle = b.color;
    if (b.star) { g.fillRect(b.x - n * 1.5, b.y - CELL / 2, n * 3, CELL); g.fillRect(b.x - CELL / 2, b.y - n * 1.5, CELL, n * 3); }
    g.fillRect(b.x - n / 2, b.y - n / 2, n, n);
  }
  running = bits.length > 0;
  if (running) requestAnimationFrame(tick);
}

export const fx = {
  burst(x, y, { count = 10, colors = STAR, speed = 190, up = 70, gravity = 420, life = 0.55 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.283 + Math.random(), v = speed * (0.45 + Math.random() * 0.7);
      add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, gravity, life: life * (0.6 + Math.random() * 0.7), size: 2 + (i % 2), star: i % 3 === 0, color: colors[i % colors.length] });
    }
  },
  // Rải bụi phía sau một phần tử trong lúc nó bay.
  trail(node, ms) {
    const end = performance.now() + ms, drip = () => {
      if (performance.now() > end || !node.isConnected) return;
      const r = node.getBoundingClientRect();
      for (let i = 0; i < 2; i++) add({ x: r.left + r.width * (0.3 + 0.4 * Math.random()), y: r.top + r.height * (0.3 + 0.4 * Math.random()), vy: 30, life: 0.5, size: 2, color: STAR[Math.floor(Math.random() * 4)] });
      requestAnimationFrame(drip);
    };
    drip();
  },
  // Tay vẫy nhanh thì để lại vệt bụi, chụm thì loé sáng.
  followHands(hands) {
    const was = hands.map(() => null), step = () => {
      requestAnimationFrame(step);
      for (const [i, h] of hands.entries()) {
        const old = was[i];
        was[i] = h.seen ? { x: h.x, y: h.y, pinch: h.isPinching } : null;
        if (!h.seen || !old) continue;
        if (h.isPinching && !old.pinch) this.burst(h.x, h.y, { count: 6, speed: 150, up: 0, gravity: 0, life: 0.35 });
        else if (Math.hypot(h.x - old.x, h.y - old.y) > 7) add({ x: old.x, y: old.y, vy: 24, life: 0.45, size: 2, color: STAR[Math.floor(Math.random() * 4)] });
      }
    };
    requestAnimationFrame(step);
  },
};
