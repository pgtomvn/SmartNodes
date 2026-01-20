import { HandCursor } from "./handCursor.js";

export class BlockSystem {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.mission = opts.mission;
    this.level = opts.level || 1;

    this.slots = [];
    this.commandSequence = [];

    this.dragging = null;
    this.ghostEl = null;
    this.isPinching = false;

    
    this.hoverSlotIndex = null;
    this.hoverTrash = false;

    this.slotRects = [];
    this._needsRectRefresh = true;

    this.readoutEl = document.getElementById("sequence-readout");
    this.trashEl = document.getElementById("trash-zone");

    this.searchEl = document.getElementById("block-search");
    this.loopToggle = document.getElementById("loop-toggle");
    this.speedRange = document.getElementById("speed-range");
    this.speedVal = document.getElementById("speed-val");

    this.intervalMs = 1000;
    this.loop = false;

    this._initUI();
    this._bindUI();

    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _initUI() {
    this.blockTypes = this.mission?.blocks || [];

    this.paletteContainer = document.querySelector(".palette-content");
    this._renderPalette("");

    const slotCount = this.mission?.slotCount ?? 8;
    this.commandSequence = Array(slotCount).fill(null);

    const slotContainer = document.querySelector(".sequence-slots");
    slotContainer.innerHTML = "";
    this.slots = [];
    for (let i = 0; i < slotCount; i++) {
      const slot = document.createElement("div");
      slot.className = "cmd-slot";
      slot.dataset.index = i;
      slotContainer.appendChild(slot);
      this.slots.push(slot);
    }

    document.getElementById("btn-run")?.addEventListener("click", () => this.runSequence());
    document.getElementById("btn-clear")?.addEventListener("click", () => this.clearSequence());

    this._syncReadout();
    this._needsRectRefresh = true;
  }

  _bindUI() {
    const markRectsDirty = () => (this._needsRectRefresh = true);
    window.addEventListener("resize", markRectsDirty);
    document.addEventListener("scroll", markRectsDirty, true);

    this.searchEl?.addEventListener("input", () => {
      this._renderPalette(this.searchEl.value || "");
      this._needsRectRefresh = true;
    });

    this.loopToggle?.addEventListener("change", () => {
      this.loop = !!this.loopToggle.checked;
    });

    const updateSpeed = () => {
      const v = parseFloat(this.speedRange?.value || "1");
      this.speedVal.textContent = `${v.toFixed(2)}x`;
      this.intervalMs = Math.round(1000 / v);
    };
    this.speedRange?.addEventListener("input", updateSpeed);
    updateSpeed();
  }

  _renderPalette(q) {
    if (!this.paletteContainer) return;
    const query = (q || "").trim().toLowerCase();

    const filtered = !query
      ? this.blockTypes
      : this.blockTypes.filter(b => {
          const hay = `${b.id} ${b.label} ${(b.tags || []).join(" ")}`.toLowerCase();
          return hay.includes(query);
        });

    this.paletteContainer.innerHTML = "";
    filtered.forEach(type => {
      const el = document.createElement("div");
      el.className = "code-block";
      el.dataset.cmd = type.id;
      el.style.borderColor = type.color;
      el.innerHTML =
        `<span class="block-icon">${type.label.split(" ")[0]}</span>
         <span class="block-label">${type.label.split(" ").slice(1).join(" ")}</span>`;
      this.paletteContainer.appendChild(el);
    });
  }

  _cacheSlotRects() {
    this.slotRects = this.slots.map(s => {
      const r = s.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    });
    this._needsRectRefresh = false;
  }

  _getSlotIndexAt(x, y) {
    for (let i = 0; i < this.slotRects.length; i++) {
      const r = this.slotRects[i];
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return null;
  }

  _getTrashHover(x, y) {
    if (!this.trashEl) return false;
    const r = this.trashEl.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  _setGhostPos(x, y) {
    if (!this.ghostEl) return;
    const ox = 22, oy = 22;
    this.ghostEl.style.transform = `translate3d(${x - ox}px, ${y - oy}px, 0) scale(1.05)`;
  }

  _setHoverSlot(idx) {
    if (this.hoverSlotIndex === idx) return;
    if (this.hoverSlotIndex !== null) this.slots[this.hoverSlotIndex]?.classList.remove("drag-hover");
    this.hoverSlotIndex = idx;
    if (this.hoverSlotIndex !== null) this.slots[this.hoverSlotIndex]?.classList.add("drag-hover");
  }

  _setTrashHover(on) {
    if (this.hoverTrash === on) return;
    this.hoverTrash = on;
    this.trashEl?.classList.toggle("hover", on);
  }

  _loop() {
    requestAnimationFrame(this._loop);

    const state = HandCursor.state;
    if (!state?.isHandDetected) return;

    if (this._needsRectRefresh) this._cacheSlotRects();

    if (state.isPinching && !this.isPinching) this._onPinchStart(state.cursorX, state.cursorY);
    else if (!state.isPinching && this.isPinching) this._onPinchEnd(state.cursorX, state.cursorY);
    this.isPinching = state.isPinching;

    if (this.dragging && this.ghostEl) {
      this._setGhostPos(state.cursorX, state.cursorY);
      this._setHoverSlot(this._getSlotIndexAt(state.cursorX, state.cursorY));
      this._setTrashHover(this._getTrashHover(state.cursorX, state.cursorY));
    }
  }

  _onPinchStart(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return;

    const paletteBlock = el.closest(".palette-content .code-block");
    if (paletteBlock) {
      this._startDragging({
        cmd: paletteBlock.dataset.cmd,
        html: paletteBlock.innerHTML,
        color: paletteBlock.style.borderColor || "#00f0ff",
        fromIndex: null
      }, x, y);
      return;
    }

    const slot = el.closest(".cmd-slot");
    if (slot && slot.classList.contains("filled")) {
      const idx = parseInt(slot.dataset.index, 10);
      const block = slot.querySelector(".code-block");
      if (!block) return;

      this._startDragging({
        cmd: block.dataset.cmd,
        html: block.innerHTML,
        color: block.style.borderColor || "#00f0ff",
        fromIndex: idx
      }, x, y);

      this._clearSlot(idx, { keepModel: true });
      this._syncReadout();
    }
  }

  _startDragging(payload, x, y) {
    this.dragging = payload;

    this.ghostEl = document.createElement("div");
    this.ghostEl.className = "code-block ghost";
    this.ghostEl.dataset.cmd = payload.cmd;
    this.ghostEl.style.borderColor = payload.color;
    this.ghostEl.innerHTML = payload.html;
    document.body.appendChild(this.ghostEl);

    this._setGhostPos(x, y);
    this._setHoverSlot(null);
    this._setTrashHover(false);
  }

  _onPinchEnd(x, y) {
    if (!this.dragging) return;

    const dropSlotIdx = this._getSlotIndexAt(x, y);
    const dropTrash = this._getTrashHover(x, y);

    if (dropTrash) {
      this._finishDrag();
      this._syncReadout();
      return;
    }

    if (dropSlotIdx !== null) {
      this._fillSlot(dropSlotIdx, this.dragging.cmd, this.dragging.html, this.dragging.color);
      this._finishDrag();
      this._syncReadout();
      return;
    }

    if (this.dragging.fromIndex !== null) {
      this._fillSlot(this.dragging.fromIndex, this.dragging.cmd, this.dragging.html, this.dragging.color);
    }

    this._finishDrag();
    this._syncReadout();
  }

  _finishDrag() {
    this._setHoverSlot(null);
    this._setTrashHover(false);
    this.ghostEl?.remove();
    this.ghostEl = null;
    this.dragging = null;
  }

  _fillSlot(index, cmd, html, color) {
    const slot = this.slots[index];
    if (!slot) return;

    slot.innerHTML = "";
    const newBlock = document.createElement("div");
    newBlock.className = "code-block mini";
    newBlock.dataset.cmd = cmd;
    newBlock.style.borderColor = color;
    newBlock.innerHTML = html;
    slot.appendChild(newBlock);

    slot.classList.add("filled");
    this.commandSequence[index] = cmd;
  }

  _clearSlot(index, { keepModel = false } = {}) {
    const slot = this.slots[index];
    if (!slot) return;
    slot.innerHTML = "";
    slot.classList.remove("filled");
    if (!keepModel) this.commandSequence[index] = null;
  }

  _syncReadout() {
    if (!this.readoutEl) return;
    const seq = this.commandSequence
      .map((c, i) => (c ? `${String(i + 1).padStart(2, "0")}. ${c}` : null))
      .filter(Boolean);
    this.readoutEl.textContent = seq.length ? seq.join("\n") : "—";
  }

  runSequence() {
    const cmds = this.commandSequence.filter(Boolean);
    if (!cmds.length) return;

    this.scene.executeSequence(cmds, {
      intervalMs: this.intervalMs,
      loop: this.loop
    });
  }

  clearSequence() {
    this.commandSequence = Array(this.commandSequence.length).fill(null);
    this.slots.forEach(s => { s.innerHTML = ""; s.classList.remove("filled"); });
    this._syncReadout();
    this.scene.resetDrone();
  }
}
