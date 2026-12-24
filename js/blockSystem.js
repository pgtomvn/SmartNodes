// js/blockSystem.js
// Chương trình là một đoàn tàu tên lửa, mỗi toa là một lệnh. Các lệnh có sẵn nằm trên kệ.
// Chụm nhanh vào khối: khối tự bay vào chỗ đang sáng. Chụm rồi kéo: đặt vào đúng chỗ mình muốn.
import { HandCursor } from "./handCursor.js";
import { Spring } from "./motion.js";
import { icon } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { BLOCKS } from "./missions.js";
import { CONTAINERS } from "./programEngine.js";

const DRAG_START = 26;  // tay di chuyển quá mức này mới tính là kéo, vì tay thường xê dịch khi chụm
const REACH = 46;       // thả gần đoàn tàu cũng tính
const SIZES = [84, 80, 76, 72, 68, 64, 60, 56, 52, 48];

const div = (className, ...children) => { const el = document.createElement("div"); el.className = className; el.append(...children); return el; };

export class BlockSystem {
  // onEdit: chương trình sắp thay đổi. onSay: lời nhắc (khoá i18n). onSound: tên tiếng động.
  constructor(program, { onEdit, onSay, onSound } = {}) {
    Object.assign(this, { program, onEdit, onSay, onSound });
    this.press = null;     // { block, el, x, y }: đang chụm nhưng chưa kéo
    this.dragging = null;  // { block, from, ghost, ... }
    this.active = "main";  // danh sách nhận khối khi chụm nhanh
    this.wasPinching = false;

    this.shelf = document.querySelector(".shelf");
    this.dock = document.querySelector(".dock");
    this.shelf.querySelector(".shelf-blocks").replaceChildren(...program.level.blocks.map((cmd, i) => {
      const label = document.createElement("span"), el = div("hang", icon(BLOCKS[cmd].art), label);
      setText(label, BLOCKS[cmd].label);
      el.dataset.cmd = cmd;
      el.style.setProperty("--i", i);
      return el;
    }));
    this.worms = Object.keys(program.limits).reverse().map((root) => { // sách phép nằm trên, chương trình chính nằm dưới
      const worm = div("worm");
      worm.dataset.root = root;
      setAria(worm, root === "main" ? "program" : "magicbook");
      return worm;
    });
    document.querySelector(".worms").replaceChildren(...this.worms);
    this.render();
    window.addEventListener("resize", () => this._fit());

    let last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); this._tick(Math.min(0.05, Math.max(0, now - last) / 1000)); last = now; };
    requestAnimationFrame(loop);
  }

  /* ---------- vẽ ---------- */
  // Vẽ lại từ chương trình, nên màn hình luôn khớp với những gì sẽ chạy.
  render(freshId) {
    if (!this.program.has(this.active)) this.active = "main";
    for (const worm of this.worms) {
      const root = worm.dataset.root, seeds = div("seeds");
      for (let i = 0; i < this.program.room(root); i++) seeds.append(document.createElement("i"));
      worm.replaceChildren(div("worm-head", icon(root === "main" ? "head" : "book")), this._list(root, root), seeds);
    }
    if (freshId) this.dock.querySelector(`[data-id="${freshId}"]`)?.classList.add("fresh");
    this._fit();
  }

  _list(name, root) {
    const list = div("list", ...this.program.list(name).map((b) => this._segment(b, root)));
    list.dataset.list = name;
    if (this.program.room(root) > 0) {
      const spot = div("spot");
      spot.dataset.spot = name;
      spot.classList.toggle("active", name === this.active);
      list.append(spot);
    }
    return list;
  }

  _segment(block, root) {
    const { cmd, id } = block, picture = icon(BLOCKS[cmd].art);
    let el;
    if (CONTAINERS.has(cmd)) {
      const shell = div("shell", picture);
      if (cmd === "LOOP") shell.append(Object.assign(document.createElement("b"), { className: "times", textContent: block.times }));
      el = div(`nest ${BLOCKS[cmd].art}`, shell, this._list(id, root));
      if (cmd !== "IF_BLOCKED") el.append(div("nest-head", icon("snailhead")));
    } else el = div("seg", picture);
    el.dataset.id = id;
    el.dataset.cmd = cmd;
    setAria(el, BLOCKS[cmd].label);
    return el;
  }

  // Chọn cỡ đốt lớn nhất mà cả đoàn tàu vẫn nằm vừa trên đường ray.
  _fit() {
    const max = window.innerHeight < 860 || this.worms.length > 1 ? 72 : 84;
    for (const size of SIZES) {
      if (size > max) continue;
      this.dock.style.setProperty("--s", `${size}px`);
      if (this.worms.every((w) => w.lastElementChild.getBoundingClientRect().right <= w.getBoundingClientRect().right + 1)) break;
    }
  }

  restart() { this._cancel(); this.press = null; this.program.restart(); this.active = "main"; this.render(); }

  // Bước đang chạy: khối sáng lên, và các khối đang ôm nó hiện số vòng.
  highlight(step) {
    for (const el of this.dock.querySelectorAll(".running, .bumped, .inside")) el.classList.remove("running", "bumped", "inside");
    for (const badge of this.dock.querySelectorAll(".round")) badge.remove();
    if (!step) return;
    const find = (id) => this.dock.querySelector(`[data-id="${id}"]`), el = find(step.id);
    el?.classList.add("running");
    el?.classList.toggle("bumped", step.type === "blocked");
    for (const { id, round } of step.trail) {
      const holder = find(id);
      holder?.classList.add("inside");
      if (round) holder?.querySelector(".shell").append(Object.assign(document.createElement("b"), { className: "round", textContent: round }));
    }
  }

  // Khối gây ra lỗi lắc nhẹ, để người chơi biết nhìn vào đâu.
  mark(id) { this.dock.querySelector(`[data-id="${id}"]`)?.classList.add("bumped"); }

  // Gợi ý nấc ba: các khối cần dùng sáng lên trên kệ.
  glow(cmds) { for (const el of this.shelf.querySelectorAll(".hang")) el.classList.toggle("glow", cmds.has(el.dataset.cmd)); }

  /* ---------- tay ---------- */
  _tick(dt) {
    const s = HandCursor.state;
    if (!s.isHandDetected) { this._cancel(); this.press = null; this.wasPinching = false; return; }
    const { cursorX: x, cursorY: y, isPinching } = s;
    if (isPinching && !this.wasPinching) this._press(x, y);
    else if (!isPinching && this.wasPinching) this._release(x, y);
    this.wasPinching = isPinching;

    if (this.press && Math.hypot(x - this.press.x, y - this.press.y) > DRAG_START) this._lift(x, y);
    if (!this.dragging) return;
    this._swing(dt, x, y);
    this._aim(x, y);
  }

  _press(x, y) {
    const hit = document.elementFromPoint(x, y);
    const spot = hit?.closest(".spot"), hang = hit?.closest(".hang"), owned = hit?.closest(".dock [data-id]");
    if (spot) this.press = { spot: spot.dataset.spot, x, y };
    else if (hang) this.press = { cmd: hang.dataset.cmd, el: hang, x, y };
    else if (owned) this.press = { id: owned.dataset.id, el: owned, x, y };
    if (this.press) this.onSound?.("pick");
  }

  _lift(x, y) {
    const { cmd, id, el } = this.press;
    this.press = null;
    if (!cmd && !id) return;
    this.onEdit?.();
    const size = parseFloat(getComputedStyle(this.dock).getPropertyValue("--s"));
    let block, from = null, ghost;
    if (cmd) { block = this.program.create(cmd); ghost = div("ghost", icon(BLOCKS[cmd].art)); }
    else {
      const picture = this.dock.querySelector(`[data-id="${id}"]`).cloneNode(true);
      from = this.program.remove(id);
      block = from.block;
      ghost = div("ghost", picture);
      this.render();
    }
    ghost.style.setProperty("--s", `${size}px`);
    document.body.append(ghost);
    this.dragging = { block, from, ghost, target: null, x: new Spring(x, { frequency: 6 }), y: new Spring(y, { frequency: 6 }), tilt: new Spring(0, { frequency: 2.6, damping: 0.35 }), size: new Spring(0.8, { frequency: 3, damping: 0.4 }) };
    this.dragging.size.target = 1.1;
    this.shelf.classList.toggle("bin", !!from);
    this._swing(0, x, y);
  }

  // Khối bay theo tay bằng lò xo, nghiêng theo tốc độ như vật có sức nặng.
  _swing(dt, x, y) {
    const d = this.dragging;
    d.x.target = x;
    d.y.target = y;
    d.x.update(dt);
    d.y.update(dt);
    d.tilt.target = Math.max(-24, Math.min(24, d.x.velocity * 0.022));
    d.ghost.style.translate = `${d.x.value}px ${d.y.value}px`;
    d.ghost.style.transform = `rotate(${d.tilt.update(dt) - 3}deg) scale(${d.size.update(dt)})`;
  }

  // Chỗ sẽ rơi xuống: { list, index }, "bin" khi trả khối về kệ, hoặc null.
  _targetAt(x, y) {
    const inside = (r, mx, my) => x >= r.left - mx && x <= r.right + mx && y >= r.top - my && y <= r.bottom + my;
    if (this.dragging.from && inside(this.shelf.getBoundingClientRect(), 0, 0)) return "bin";
    const gap = (r) => Math.max(r.top - y, 0, y - r.bottom);
    const worm = this.worms.map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => inside(r, REACH, REACH)).sort((a, b) => gap(a.r) - gap(b.r))[0];
    if (!worm) return null;
    // querySelectorAll đi từ ngoài vào trong, nên phần tử cuối cùng khớp là danh sách sâu nhất.
    // Từ nửa sau của vỏ ốc trở đi là "vào trong ốc".
    const holds = (l) => { const shell = l.parentElement.firstElementChild.getBoundingClientRect(), r = l.getBoundingClientRect(); return inside({ left: shell.left + shell.width / 2, right: r.right, top: r.top, bottom: r.bottom }, 0, REACH); };
    const lists = [...worm.el.querySelectorAll(".list")], list = lists.slice(1).filter(holds).at(-1) ?? lists[0];
    const index = [...list.children].filter((c) => c.dataset.id && (({ left, width }) => left + width / 2 < x)(c.getBoundingClientRect())).length;
    return { list: list.dataset.list, index };
  }

  _aim(x, y) {
    // Đo khi không có khe trống, nếu không chính khe đó đẩy các khối đi và làm lệch chỗ rơi.
    if (this.gap) this.gap.hidden = true;
    const d = this.dragging, target = this._targetAt(x, y);
    if (this.gap) this.gap.hidden = false;
    d.target = target;
    d.refused = target?.list ? this.program.refuse(target.list, d.block) : null;
    d.ghost.classList.toggle("no", !!d.refused);
    this.shelf.classList.toggle("drag-hover", target === "bin");
    const place = target?.list && !d.refused ? `${target.list}/${target.index}` : null;
    if (place === d.place) return;
    d.place = place;
    this.gap?.remove();
    this.gap = null;
    this.dock.classList.toggle("placing", !!place);
    if (!place) return;
    const list = this.dock.querySelector(`[data-list="${target.list}"]`);
    this.gap = div("gap");
    list.insertBefore(this.gap, [...list.children].filter((c) => c.dataset.id)[target.index] ?? list.querySelector(":scope > .spot"));
  }

  _release(x, y) {
    if (this.dragging) { this._aim(x, y); return this._drop(); }
    const press = this.press;
    this.press = null;
    if (!press) return;
    if (press.spot) { this.active = press.spot; this.render(); }
    else if (press.cmd) this._add(press.cmd, press.el);
    else if (this.program.find(press.id)?.block.cmd === "LOOP") {
      this.onEdit?.();
      this.program.turnShell(press.id);
      this.render();
      this.dock.querySelector(`[data-id="${press.id}"]`).classList.add("turned");
    }
  }

  // Chụm nhanh: khối bay từ kệ vào chỗ đang sáng. Vừa thêm ốc hay nấm thì khối sau sẽ chui vào trong nó.
  _add(cmd, source) {
    const block = this.program.create(cmd), refused = this.program.refuse(this.active, block);
    if (refused) return this._refuse(refused);
    this.onEdit?.();
    const from = source.getBoundingClientRect();
    this.program.insert(this.active, this.program.list(this.active).length, block);
    if (block.body) this.active = block.id;
    this.render(block.id);
    const el = this.dock.querySelector(`[data-id="${block.id}"]`), to = el.getBoundingClientRect();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.pointerEvents = "none"; // khối đang bay không được che cú chụm kế tiếp
      el.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px`, scale: 1.3 }, { translate: `${(from.left - to.left) * 0.4}px ${(from.top - to.top) * 0.7 - 70}px`, scale: 1.2, offset: 0.5 }, { translate: "0 0", scale: 1 }], { duration: 420, easing: "ease-in-out" }).onfinish = () => { el.style.pointerEvents = ""; };
    }
    this.onSound?.("drop");
  }

  _refuse(reason) { this.onSay?.(reason); this.onSound?.("no"); }

  _drop() {
    const { target, refused } = this.dragging;
    if (refused) { this._cancel(); return this._refuse(refused); }
    if (!target) return this._cancel();
    const { block } = this._finish();
    if (target === "bin") { this.render(); return this.onSound?.("away"); }
    this.program.insert(target.list, target.index, block);
    if (block.body && !block.body.length) this.active = block.id;
    this.render(block.id);
    this.onSound?.("drop");
  }

  _finish() {
    const d = this.dragging;
    d.ghost.remove();
    this.gap?.remove();
    this.gap = this.dragging = null;
    this.dock.classList.remove("placing");
    this.shelf.classList.remove("bin", "drag-hover");
    return d;
  }

  // Thả ra ngoài hoặc mất dấu tay: khối về chỗ cũ.
  _cancel() {
    if (!this.dragging) return;
    const { block, from } = this._finish();
    if (from) this.program.insert(from.list, from.index, block);
    this.render();
  }
}
