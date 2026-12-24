// js/blockSystem.js
// Kho khối, các ô lệnh và thao tác kéo thả bằng tay.
import { HandCursor } from "./handCursor.js";
import { Spring } from "./motion.js";
import { setLabel } from "./icons.js";

const DROP_MARGIN = 28; // tay hay rung, nên thả gần ô cũng tính

export class BlockSystem {
  // onEdit: gọi khi người chơi bắt đầu thay đổi chương trình.
  constructor(mission, { onEdit } = {}) {
    this.onEdit = onEdit;
    this.types = new Map(mission.blocks.map((b) => [b.id, b]));
    this.commands = Array(mission.slotCount).fill(null); // nguồn dữ liệu duy nhất của chương trình
    this.dragging = null; // { cmd, from, ghost } và các lò xo của khối đang cầm
    this.wasPinching = false;

    this.trash = document.getElementById("trash-zone");
    document.querySelector(".palette-content").replaceChildren(...mission.blocks.map((b, i) => { const el = this._block(b.id); el.style.setProperty("--i", i); return el; }));
    this.slots = this.commands.map((_, i) => {
      const slot = Object.assign(document.createElement("div"), { className: "cmd-slot" });
      slot.dataset.index = i;
      slot.dataset.number = i + 1;
      return slot;
    });
    document.querySelector(".sequence-slots").replaceChildren(...this.slots);

    let last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); this._tick(Math.min(0.05, Math.max(0, now - last) / 1000)); last = now; };
    requestAnimationFrame(loop);
  }

  _block(id) {
    const { icon, label, color } = this.types.get(id);
    const el = Object.assign(document.createElement("div"), { className: "code-block" });
    el.dataset.cmd = id;
    el.style.setProperty("--block", color);
    setLabel(el, icon, label);
    return el;
  }

  // Mọi thay đổi đều đi qua đây, nên ô lệnh trên màn hình luôn khớp với chương trình sẽ chạy.
  _set(index, cmd) {
    this.commands[index] = cmd;
    this.slots[index].replaceChildren(...(cmd ? [this._block(cmd)] : []));
  }

  clear() { this._cancel(); this.commands.forEach((_, i) => this._set(i, null)); }

  highlight(index, type) {
    this.slots.forEach((s, i) => { s.classList.toggle("running", i === index); s.classList.toggle("bumped", i === index && type === "blocked"); });
  }

  _tick(dt) {
    const s = HandCursor.state;
    if (!s.isHandDetected) { this._cancel(); this.wasPinching = false; return; }
    const { cursorX: x, cursorY: y, isPinching } = s;
    if (isPinching && !this.wasPinching) this._grab(x, y);
    else if (!isPinching && this.wasPinching) this._drop(x, y);
    this.wasPinching = isPinching;

    if (!this.dragging) return;
    this._swing(dt, x, y);
    this._mark(this._targetAt(x, y));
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

  _targetAt(x, y) {
    const gap = (el) => { const r = el.getBoundingClientRect(); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
    const [best] = [this.trash, ...this.slots].map((el) => ({ el, d: gap(el) })).sort((a, b) => a.d - b.d);
    return best.d <= DROP_MARGIN ? best.el : null;
  }

  _mark(target) { for (const el of [this.trash, ...this.slots]) el.classList.toggle("drag-hover", el === target); }

  _grab(x, y) {
    const block = document.elementFromPoint(x, y)?.closest(".palette-content .code-block, .cmd-slot .code-block");
    if (!block) return;
    this.onEdit?.();
    const cmd = block.dataset.cmd, slot = block.closest(".cmd-slot"), from = slot ? Number(slot.dataset.index) : null;
    if (from !== null) this._set(from, null);
    const ghost = this._block(cmd);
    ghost.classList.add("ghost");
    document.body.append(ghost);
    this.dragging = { cmd, from, ghost, x: new Spring(x, { frequency: 6 }), y: new Spring(y, { frequency: 6 }), tilt: new Spring(0, { frequency: 2.6, damping: 0.35 }), size: new Spring(0.8, { frequency: 3, damping: 0.4 }) };
    this.dragging.size.target = 1.08;
    this._swing(0, x, y);
  }

  _drop(x, y) {
    if (!this.dragging) return;
    const target = this._targetAt(x, y);
    if (!target) return this._cancel();
    const { cmd, from } = this._finish();
    if (target === this.trash) return;
    const index = Number(target.dataset.index), replaced = this.commands[index];
    this._set(index, cmd);
    if (from !== null && replaced) this._set(from, replaced); // thả lên ô đã có khối thì đổi chỗ
  }

  _finish() {
    const d = this.dragging;
    d.ghost.remove();
    this.dragging = null;
    this._mark(null);
    return d;
  }

  // Thả ra ngoài hoặc mất dấu tay: khối về chỗ cũ.
  _cancel() {
    if (!this.dragging) return;
    const { cmd, from } = this._finish();
    if (from !== null) this._set(from, cmd);
  }
}
