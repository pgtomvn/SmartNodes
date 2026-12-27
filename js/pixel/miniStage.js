// js/pixel/miniStage.js
// Sân khấu nhỏ trong bảng giải thích khối: rồng diễn một chương trình mẫu theo đúng luật chơi, lặp đi lặp lại.
import { C } from "./px.js";
import { skyCanvas } from "./sky.js";
import { ACTS, decor, dragon, loadDragon, slab } from "./sprites.js";
import { PLATE, SNOW, SNOW_SIDE, bag, beats, bell, button, flake, gate, letter, pad, seed } from "./tokens.js";
import { beep } from "./beep.js";
import { parseMap } from "../missions.js";
import { cloudIn, gatesOpen, runProgram, startState } from "../programEngine.js";
import { easeInOut } from "../motion.js";

const W = 216, H = 112, TW = 30, TH = 24, FACE = 5, S = 1.02, BEAT = 0.55, REST = 0.9, JOY = 1.5;
const parse = (key) => key.split(",").map(Number);

export class MiniStage {
  // onStep(step): báo khối đang chạy, null là chưa chạy.
  constructor(canvas, onStep) {
    Object.assign(canvas, { width: W, height: H });
    this.g = canvas.getContext("2d");
    this.onStep = onStep;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._tick = this._tick.bind(this);
    loadDragon(S);
  }

  play({ maps, main, magic, bell, pal }, sky) {
    this.sky = skyCanvas(W, H, sky);
    this.shows = maps.map((rows) => { const arena = parseMap(rows); return { arena, steps: runProgram({ main, magic, bell, pal }, arena).steps }; });
    this.show = 0;
    this._begin();
    cancelAnimationFrame(this.raf);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._tick);
  }
  stop() { cancelAnimationFrame(this.raf); }

  _begin() { this.t = -REST; this.at = -1; this.time ??= 0; this.onStep(null); }

  _tick(now) {
    this.raf = requestAnimationFrame(this._tick);
    if (now - this.last < 10) return;
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000)), { steps } = this.shows[this.show];
    this.last = now;
    this.time += dt;
    this.t += dt;
    const at = Math.min(steps.length, Math.floor(this.t / BEAT));
    if (at !== this.at) { this.at = at; this.onStep(steps[at] ?? null); }
    if (this.t > steps.length * BEAT + JOY) { this.show = (this.show + 1) % this.shows.length; this._begin(); }
    this._draw();
  }

  _draw() {
    const { g, time, calm } = this, { arena, steps } = this.shows[this.show], i = Math.max(-1, Math.min(this.at, steps.length)), done = i >= steps.length;
    const start = startState(arena), now = i < 0 ? start : steps[Math.min(i, steps.length - 1)], was = done ? now : steps[i - 1] ?? start, p = i < 0 || done ? 1 : (this.t / BEAT) % 1;
    const cols = arena.bounds.maxX + 1, rows = arena.bounds.maxZ + 1, x0 = Math.round((W - cols * TW) / 2), y0 = Math.round((H - rows * TH) / 2 + 9), at = (x, z) => [x0 + (cols - 1 - x + 0.5) * TW, y0 + (rows - 1 - z + 0.5) * TH];
    const put = (img, x, y) => g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height + 1)), shade = (x, y, r) => { g.fillStyle = "rgba(38, 24, 80, .3)"; for (let j = -3; j <= 3; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 3.6) ** 2)); g.fillRect(Math.round(x) - w, Math.round(y) + j, 2 * w, 1); } };
    g.drawImage(this.sky, 0, 0);
    const things = [], tiles = [...arena.tiles].map(parse).sort((a, b) => b[1] - a[1]);
    for (const [x, z] of tiles) {
      const [px, py] = at(x, z), key = `${x},${z}`, first = x === arena.start.x && z === arena.start.z;
      const snow = arena.snow.has(key), ring = arena.bells.has(key), here = (s) => s && s.x === x && s.z === z;
      if (arena.clouds.has(key)) {
        const n = cloudIn(arena, was.tick, key), came = !n || here(now) || here(was), img = pad(TW, TH, (x + z) & 1);
        if (came) g.drawImage(img, Math.round(px - img.width / 2), Math.round(py - TH / 2 - FACE - 1)); else { g.fillStyle = "rgba(74, 80, 170, .55)"; for (let i = 0; i < TW - 6; i += 5) { g.fillRect(Math.round(px - TW / 2) + 3 + i, Math.round(py - TH / 2) - FACE + 3, 3, 1); g.fillRect(Math.round(px - TW / 2) + 3 + i, Math.round(py + TH / 2) - FACE - 3, 3, 1); } const b = beats(n, 1); g.drawImage(b, Math.round(px - b.width / 2), Math.round(py - FACE - b.height / 2)); }
        continue;
      }
      g.drawImage(slab(TW, TH, FACE, first ? C.blue : snow ? SNOW : ring ? PLATE : (x + z) & 1 ? ["#fffdf2", "#fff1cd", "#ecd29a"] : ["#fff3d0", "#f6dda6", "#dcb979"], first ? C.ink : snow ? SNOW_SIDE : C.wood), Math.round(px - TW / 2), Math.round(py - TH / 2 - FACE));
      if (snow) g.drawImage(flake(), Math.round(px - 4), Math.round(py - 4 - FACE));
      if (arena.plates.has(key)) put(button(0.95, here(now) || here(now.pal)), px, py + 5);
      if (arena.gates.has(key)) things.push([py - 3, () => { shade(px, py + 1, 9); put(gate(0.95, gatesOpen(arena, p > 0.7 ? now : was) ? 4 : 0), px, py + 2); }]);
      if (ring) things.push([py - 6, () => put(bell(0.95, now.type === "ring" && i >= 0 && !done && !calm ? Math.round(Math.sin(time * 22) * 2) / 2 : 0), px, py - 3)]);
      if (arena.dust.has(key) && !(p > 0.8 || done ? now : was).dust.includes(key)) things.push([py, () => { shade(px, py + 1, 6); put(seed(0.9), px, py - 3 - (calm ? 0 : Math.sin(time * 4 + x) * 1.2)); }]);
      if (arena.goal === key) things.push([py, () => { const lift = 5 + (calm ? 0 : Math.sin(time * 4) * 1.5) + (done ? 34 : 0); shade(px, py + 1, 8); put(decor("star", 0.8, [1, 0.8, 1, 0.8][calm ? 0 : Math.floor(time * 2.4) % 4]), px, py - lift); }]);
      // Tường vỡ giữa nhịp của phép sao.
      if (arena.crystals.has(key) && !(p > 0.6 ? now : was).broken.includes(key)) things.push([py, () => { shade(px, py + 2, 9); put(decor("crystal", 0.95), px, py + 4); }]);
    }
    const from = at(was.x, was.z), to = at(now.x, now.z), moves = was.x !== now.x || was.z !== now.z, q = moves && !calm ? easeInOut(p) : 1, hx = from[0] + (to[0] - from[0]) * q, hy = from[1] + (to[1] - from[1]) * q + 5;
    const act = done ? "cheer" : moves ? "hop" : now.cmd === "SPELL" && i >= 0 ? "cast" : now.cmd === "DANCE" && i >= 0 ? "cheer" : "idle", { frames, seconds, loop } = ACTS[act], frame = calm ? 0 : loop ? Math.floor((time / seconds) * frames) % frames : Math.min(frames - 1, Math.floor(p * frames));
    const hue = steps.slice(0, i + 1).filter((s) => s.cmd === "COLOR").length * 200;
    things.push([hy + 0.5, () => { shade(hx, hy, 10); if (hue) g.filter = `hue-rotate(${hue}deg)`; put(dragon(done ? 2 : p > 0.25 ? now.dir : was.dir, S, act, frame, !calm && time % 3.4 > 3.25), hx, hy - (moves && !calm ? Math.sin(p * Math.PI) * (now.cmd === "JUMP" ? 22 : 11) : 0)); g.filter = "none"; if (now.type === "wait" && i >= 0 && !done) for (let k = 0; k < 3; k++) { g.fillStyle = Math.floor(p * 4) > k ? "#ffd75c" : "#ffffff"; g.fillRect(Math.round(hx) - 6 + k * 5, Math.round(hy) - 38, 3, 3); } }]);
    if (arena.pal) { const a = at(was.pal.x, was.pal.z), b = at(now.pal.x, now.pal.z), k = calm ? 1 : easeInOut(p), bx = a[0] + (b[0] - a[0]) * k, by = a[1] + (b[1] - a[1]) * k + 5, sent = now.type === "send" && i >= 0 && !done; things.push([by + 0.4, () => { shade(bx, by, 9); put(beep(0.95, now.pal.dir, done ? "happy" : "open", sent), bx, by); if (sent && !calm) put(letter(1), hx + (bx - hx) * p, hy + (by - hy) * p - 16 - Math.sin(p * Math.PI) * 14); }]); }
    things.sort((a, b) => a[0] - b[0]).forEach(([, go]) => go());
    if (steps.some((s) => s.bag)) put(bag((p > 0.8 || done ? now : was).bag), Math.min(W - 14, hx + 25), hy - 12);
    if (act === "cast" && p > 0.35 && p < 0.85) { const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][now.dir], [sx, sy] = at(now.x + dx * p * 1.3, now.z + dz * p * 1.3); put(decor("star", 0.45), sx, sy); }
  }
}
