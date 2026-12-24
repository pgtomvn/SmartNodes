// js/blockSystem.js
// Kho khối, các ô lệnh và thao tác kéo thả bằng tay.
import { HandCursor } from "./handCursor.js";

const DROP_MARGIN = 28; // tay hay rung, nên thả gần ô cũng tính

export class BlockSystem {
  // onEdit: gọi khi người chơi bắt đầu thay đổi chương trình.
  constructor(mission, { onEdit } = {}) {
    this.onEdit = onEdit;
    this.types = new Map(mission.blocks.map((b) => [b.id, b]));
    this.commands = Array(mission.slotCount).fill(null); // nguồn dữ liệu duy nhất của chương trình
    this.dragging = null; // { cmd, from, ghost }
    this.wasPinching = false;

    this.trash = document.getElementById("trash-zone");
    document.querySelector(".palette-content").replaceChildren(...mission.blocks.map((b) => this._block(b.id)));
    this.slots = this.commands.map((_, i) => {
      const slot = Object.assign(document.createElement("div"), { className: "cmd-slot" });
      slot.dataset.index = i;
      slot.dataset.number = i + 1;
      return slot;
    });
    document.querySelector(".sequence-slots").replaceChildren(...this.slots);

    const loop = () => { requestAnimationFrame(loop); this._tick(); };
    requestAnimationFrame(loop);
  }

  _block(id) {
    const { icon, label, color } = this.types.get(id);
    const el = Object.assign(document.createElement("div"), { className: "code-block" });
    el.dataset.cmd = id;
    el.style.setProperty("--block", color);
    el.append(Object.assign(document.createElement("span"), { className: "block-icon", textContent: icon }),
      Object.assign(document.createElement("span"), { className: "block-label", textContent: label }));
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

  _tick() {
    const s = HandCursor.state;
    if (!s.isHandDetected) { this._cancel(); this.wasPinching = false; return; }
    const { cursorX: x, cursorY: y, isPinching } = s;
    if (isPinching && !this.wasPinching) this._grab(x, y);
    else if (!isPinching && this.wasPinching) this._drop(x, y);
    this.wasPinching = isPinching;

    if (!this.dragging) return;
    this.dragging.ghost.style.translate = `${x}px ${y}px`;
    this._mark(this._targetAt(x, y));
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
    ghost.style.translate = `${x}px ${y}px`;
    document.body.append(ghost);
    this.dragging = { cmd, from, ghost };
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
