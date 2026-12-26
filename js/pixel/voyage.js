// js/pixel/voyage.js
// Chuyến bay sang hành tinh kế, mở ra khi vừa chơi xong màn cuối của một hành tinh. Hai chặng:
// launch: tên lửa đáp xuống, Rồng Con nhảy lên, cả hai cất cánh. cross: bay theo đường sao, tới gần thì hành tinh mới sáng dần lên.
import { ACTS, decor, dragon } from "./sprites.js";
import { Globe, SURFACES } from "./globe.js";
import { cached } from "./px.js";
import { clamp01, easeInOut, easeOut } from "../motion.js";

// Tên lửa xoay theo hướng bay, vẽ sẵn trên đúng lưới pixel để không bị nhoè. turn: phần mười sáu vòng.
const tilted = cached((flame, turn) => ({ canvas() {
  const ship = decor("rocket", 0.62, flame), d = Math.ceil(Math.hypot(ship.width, ship.height)), out = Object.assign(document.createElement("canvas"), { width: d, height: d }), g = out.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(d / 2), Math.round(d / 2));
  g.rotate((turn / 16) * 2 * Math.PI);
  g.drawImage(ship, -Math.round(ship.width / 2), -Math.round(ship.height / 2));
  return out;
} }));

const DOWN = 1.15, HOP = 1.35, SHAKE = 2.05, LIFT = 2.5, GONE = 3.55; // các mốc của chặng cất cánh, tính bằng giây
const FLY = 2.7, LOOK = 1.2; // bay bao lâu, rồi ngắm hành tinh mới sáng lên bao lâu

export class Voyage {
  // fresh: hành tinh mới vừa mở khoá, nên lúc đầu còn tối. onCue: báo ra ngoài để phát tiếng và lật trang trời.
  constructor(scene, from, to, { fresh, onCue }) { Object.assign(this, { scene, from, to, fresh, onCue, part: null, t: 0, cut: false, said: new Set() }); }

  _play(part) { if (this.cut) return Promise.resolve(); Object.assign(this, { part, t: 0 }); return new Promise((done) => { this.done = done; }); }
  launch() { return this._play("launch"); }
  cross() {
    const { scene: s, to } = this, b = s.globes[to];
    if (this.fresh) { this.bright = b.ball; b.ball = new Globe(b.R, SURFACES[b.id], { tilt: (b.tilt * Math.PI) / 180, haze: ["#2c2570", 0.72] }); b.shut = true; s.route = s._route(); }
    return this._play("cross");
  }
  skip() { if (this.cut) return; this.cut = true; this.onSkip?.(); this.part = null; this._unveil(); this.done?.(); }
  _unveil() { if (!this.bright) return; const b = this.scene.globes[this.to]; b.ball = this.bright; b.shut = false; this.bright = null; this.scene.route = this.scene._route(); }
  _cue(name, when) { if (this.t < when || this.said.has(name)) return; this.said.add(name); this.onCue(name); return true; }

  update(dt) {
    if (!this.part) return;
    this.t += dt;
    const { t, scene: s } = this;
    if (this.part === "launch") {
      this._cue("descend", 0);
      if (this._cue("touch", DOWN)) { const [x, y] = this._pad(); s.burst(x, y, { count: 14, colors: ["#fff8e2", "#d8cfe8"], speed: 46, up: 12, gravity: 30, life: 0.7, size: 3 }); }
      this._cue("board", HOP);
      this._cue("launch", SHAKE);
      if (t > GONE) { this.part = "gone"; this.done(); }
    } else if (this.part === "cross") {
      this._cue("cruise", 0);
      this._cue("page", FLY * 0.3);
      if (this._cue("reveal", FLY)) {
        this._unveil();
        const b = s.globes[this.to];
        b.wake = 1;
        s.burst(b.x + b.off, b.y, { count: 26, colors: ["#fff0a0", "#ffffff", "#ffd75c"], speed: b.R * 2.4, up: 10, gravity: 12, life: 1.1, size: 3 });
      }
      if (t > FLY + LOOK) { this.part = "gone"; this.done(); }
    }
  }

  /* ---------- cất cánh ---------- */
  // Chỗ đáp ở bên phải màn cuối. Màn hình hẹp thì dịch vào trong.
  _pad() { const { W, H } = this.scene; return [W / 2 + Math.min(164, W / 2 - 24), H - 106]; }
  // Vẽ trên phong cảnh. Trả về danh sách vật kèm độ sâu, để xếp chung với cây cối.
  props(sx, sy) {
    const { t, scene: s } = this, { H } = s, [px, py] = this._pad(), up = clamp01((t - LIFT) / (GONE - LIFT)), out = [];
    const y = this.part === "gone" ? -200 : t < DOWN ? py - (1 - easeOut(clamp01(t / DOWN))) * (H + 40) : py - up * up * up * (H + 70), shaking = t > SHAKE && t < LIFT + 0.3;
    const x = px + (shaking ? Math.round(Math.sin(t * 60)) : 0), flame = t < DOWN || t > SHAKE ? 2 + 2 * (Math.floor(t * 12) % 2) : 0;
    if (t > SHAKE && t < GONE && Math.random() < 0.6) s.burst(x + sx, y + sy, { count: 2, colors: ["#fff8e2", "#ffd75c", "#ff9a6e", "#d8cfe8"], speed: 26, up: -18, gravity: 20, life: 0.8, size: 4 });
    out.push({ y: py + 1, go: () => { s.shadow(px + sx, py + sy, 13 * clamp01(1 - (py - y) / 140), 0.3); s.stand(decor("rocket", 1, flame), x + sx, y + sy, { shade: 0 }); } });
    // Rồng Con reo mừng, rồi nhảy hai bước vào tên lửa.
    const hop = clamp01((t - HOP) / (SHAKE - HOP - 0.05)), h = s.hero;
    if (h && hop < 1 && this.part === "launch") {
      const act = hop ? "hop" : "cheer", { frames, seconds } = ACTS[act], x0 = s.W / 2 + h.x, y0 = H - h.y, beat = hop * 2, small = hop > 0.8 ? 1 - (hop - 0.8) * 3.4 : 1;
      out.push({ y: py + 2, go: () => { if (!hop) s.shadow(x0 + sx, y0 + sy, 12); s.stand(dragon(hop ? 3 : 2, 1.02, act, hop ? 2 + Math.floor((beat % 1) * 6) : Math.floor((s.time / seconds) * frames) % frames, false), x0 + (px - x0) * hop + sx, y0 + (py - 10 - y0) * hop - Math.abs(Math.sin(beat * Math.PI)) * 20 + sy, { shade: 0, sx: small, sy: small }); } });
    }
    return out;
  }

  /* ---------- bay giữa trời ---------- */
  draw(sx, sy) {
    if (this.part !== "cross") return;
    const { scene: s, t } = this, [a, b] = [s.globes[this.from], s.globes[this.to]], q = easeInOut(clamp01(t / FLY));
    if (q >= 1) return;
    // Đường bay tính trên màn hình. Sang trang trời khác thì tên lửa ở gần giữa, còn bầu trời trôi ngược lại phía sau.
    const { W, H } = s, A = { x: a.x, y: a.y }, B = { x: b.x, y: b.y }, far = Math.hypot(B.x - A.x, B.y - A.y) || 1, bend = -Math.min(70, far * 0.3), over = a.page !== b.page;
    const cx = over ? W * 0.55 : (A.x + B.x) / 2 - ((B.y - A.y) / far) * bend, cy = over ? H * 0.12 : Math.max(26, (A.y + B.y) / 2 + ((B.x - A.x) / far) * bend);
    const x = (1 - q) ** 2 * A.x + 2 * q * (1 - q) * cx + q * q * B.x, y = (1 - q) ** 2 * A.y + 2 * q * (1 - q) * cy + q * q * B.y;
    // Mũi tên lửa hướng theo chuyển động so với bầu trời, không phải so với màn hình.
    const world = x + s.pan * W, was = this.was ?? [world - (cx - A.x) / 60, y - (cy - A.y) / 60, s.pan], v = this.speed ?? [cx - A.x, cy - A.y].map((d) => d / 60);
    this.speed = [v[0] * 0.86 + (world - was[0]) * 0.14, v[1] * 0.86 + (y - was[1]) * 0.14];
    for (const d of s.bits) d.x -= (s.pan - was[2]) * W; // vệt sáng nằm lại trên trời
    this.was = [world, y, s.pan];
    const turn = (Math.round((Math.atan2(this.speed[1], this.speed[0]) / (2 * Math.PI) + 0.25) * 16) + 16) % 16;
    const size = Math.min(1, q * 7, (1 - q) * 7), img = tilted(2 + 2 * (Math.floor(t * 12) % 2), turn), w = Math.max(1, Math.round(img.width * size));
    if (size > 0.4) s.burst(x + sx, y + sy, { count: 1, colors: ["#fff0a0", "#ffd75c", "#ffffff", "#8be8e0"], speed: 9, up: 0, gravity: 0, life: 1.1, size: 3 });
    s.g.drawImage(img, s.snap(x + sx - w / 2), s.snap(y + sy - w / 2), w, w);
  }
}
