// js/blockSystem.js
// Chương trình là một đoàn tàu tên lửa, mỗi toa là một lệnh. Các lệnh có sẵn nằm trên kệ.
// Chụm nhanh vào khối: khối tự bay vào chỗ đang sáng. Chụm rồi kéo: đặt vào đúng chỗ mình muốn.
// Chạm và kéo bằng ngón tay trên màn hình cũng y như vậy (js/fingers.js).
// Tay nào cũng dùng được. Một tay giữ vỏ ốc, tay kia chụm rồi kéo ra xa hay lại gần: đổi số lần lặp.
import { HandCursor } from "./handCursor.js";
import { fingers, settle } from "./fingers.js";
import { Spring } from "./motion.js";
import { icon } from "./icons.js";
import { setAria, setText } from "./i18n.js";
import { BLOCKS } from "./missions.js";
import { CONTAINERS } from "./programEngine.js";
import { MAX_TIMES, MIN_TIMES } from "./program.js";
import { fx } from "./fx.js";

const DRAG_START = 26;  // tay di chuyển quá mức này mới tính là kéo, vì tay thường xê dịch khi chụm
const TAP_REACH = 84, TAP_TIME = 700; // tay đang lướt mà chụm: nhả sớm (mili giây) và gần chỗ chụm (px) thì vẫn là chụm nhanh, không phải kéo
const REACH = 46;       // thả gần đoàn tàu cũng tính
const SIZES = [84, 80, 76, 72, 68, 64, 60, 56, 52, 48];

const div = (className, ...children) => { const el = document.createElement("div"); el.className = className; el.append(...children); return el; };

export class BlockSystem {
  // onEdit: chương trình sắp thay đổi. onSay: lời nhắc (khoá i18n). onSound: tên tiếng động.
  // onHistory: số bước hoàn tác được và làm lại được vừa thay đổi.
  constructor(program, { onEdit, onSay, onSound, onHistory } = {}) {
    Object.assign(this, { program, onEdit, onSay, onSound, onHistory });
    this.hands = [...HandCursor.hands, ...fingers]; // số 0 và 1 là hai bàn tay, 2 và 3 là hai ngón tay chạm màn hình
    this.grips = this.hands.map(() => ({ was: false, press: null })); // từng tay. press { id hoặc cmd, el, x, y }: đang chụm nhưng chưa kéo
    this.dragging = null;  // { hand, block, from, ghost, ... }. Mỗi lúc chỉ một tay kéo
    this.stretch = null;   // { id, from, times, band }: hai tay đang kéo giãn một con ốc
    this.told = false;     // đã mách cách kéo giãn ốc chưa
    this.shelf = document.querySelector(".shelf");
    this.dock = document.querySelector(".dock");
    this._build();
    window.addEventListener("resize", () => this._fit());

    let last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); this._tick(Math.min(0.05, Math.max(0, now - last) / 1000)); last = now; };
    requestAnimationFrame(loop);
  }

  // Sang bài khác của cùng màn: kệ khối, đường ray và chương trình đều làm lại từ đầu.
  load(level, saved) {
    this._idle();
    this.program.load(level);
    if (saved) this.program.restore(saved);
    this._build();
    this.onHistory?.(0, 0);
  }

  _build() {
    const { program } = this;
    this.active = "main";  // danh sách nhận khối khi chụm nhanh
    this.past = [];
    this.future = [];
    this.shelf.querySelector(".shelf-blocks").replaceChildren(...program.level.blocks.map((cmd, i) => {
      const label = document.createElement("span"), el = div("hang", icon(BLOCKS[cmd].art), label);
      setText(label, BLOCKS[cmd].label);
      el.dataset.cmd = cmd;
      el.style.setProperty("--i", i);
      return el;
    }));
    this.worms = Object.keys(program.limits).reverse().map((root) => { // sách phép hoặc lời dặn cho chuông nằm trên, chương trình chính nằm dưới
      const worm = div("worm");
      worm.dataset.root = root;
      setAria(worm, { main: "program", magic: "magicbook", bell: "bellrail", pal: "palrail" }[root]);
      return worm;
    });
    document.querySelector(".worms").replaceChildren(...this.worms);
    this.render();
  }

  /* ---------- vẽ ---------- */
  // Vẽ lại từ chương trình, nên màn hình luôn khớp với những gì sẽ chạy.
  render(freshId) {
    if (!this.program.has(this.active)) this.active = "main";
    for (const worm of this.worms) {
      const root = worm.dataset.root, seeds = div("seeds");
      for (let i = 0; i < this.program.room(root); i++) seeds.append(document.createElement("i"));
      worm.replaceChildren(div("worm-head", icon({ main: "head", magic: "book", bell: "bell", pal: "beep" }[root])), this._list(root, root), seeds);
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
      if (cmd === "BAG_LOOP") shell.append(Object.assign(document.createElement("b"), { className: "times", textContent: "?" })); // chạy tới nơi mới biết túi có mấy
      // Nấm hai mùa có hai ngăn, mỗi ngăn đứng sau hình của nó: bông tuyết là có, bông hoa là không.
      el = cmd === "IF_SNOW"
        ? div(`nest ${BLOCKS[cmd].art}`, shell, div("branch yes", icon("snow"), this._list(id, root)), div("branch no", icon("flower"), this._list(`${id}:other`, root)))
        : div(`nest ${BLOCKS[cmd].art}`, shell, this._list(id, root));
      if (!cmd.startsWith("IF_")) el.append(div("nest-head", icon("snailhead")));
    } else {
      el = div("seg", picture);
      if (cmd === "WAIT") el.append(Object.assign(document.createElement("b"), { className: "times", textContent: block.times }));
    }
    el.dataset.id = id;
    el.dataset.cmd = cmd;
    setAria(el, BLOCKS[cmd].label);
    return el;
  }

  // Đường ray chỉ dài vừa đủ chỗ còn lại, nên màn hình thoáng. Chọn cỡ toa lớn nhất mà cả đoàn tàu vẫn vừa bề ngang.
  _fit() {
    const two = this.worms.length > 1, max = two ? (innerHeight < 760 ? 60 : 68) : innerHeight < 860 ? 72 : 84, edge = this.worms[0].parentElement.getBoundingClientRect().right - 12;
    for (const size of SIZES) {
      if (size > max) continue;
      this.dock.style.setProperty("--s", `${size}px`);
      if (this.worms.every((w) => w.lastElementChild.getBoundingClientRect().right <= edge)) break;
    }
  }

  _idle() { this._cancel(); this._unstretch(); for (const g of this.grips) g.press = null; }

  restart() {
    this._idle();
    const before = this.program.snapshot();
    this.program.restart();
    this._remember(before);
    this.active = "main";
    this.render();
  }

  /* ---------- hoàn tác ---------- */
  _remember(before) {
    this.past = [...this.past, before].slice(-60);
    this.future = [];
    this.onHistory?.(this.past.length, 0);
  }

  _travel(from, to) {
    this._idle();
    if (!from.length) return this.onSound?.("no");
    this.onEdit?.();
    to.push(this.program.snapshot());
    this.program.restore(from.pop());
    this.render();
    this.onSound?.("undo");
    this.onHistory?.(this.past.length, this.future.length);
  }
  undo() { this._travel(this.past, this.future); }
  redo() { this._travel(this.future, this.past); }

  // Bước đang chạy: khối sáng lên, và các khối đang ôm nó hiện số vòng.
  highlight(step) {
    for (const el of this.dock.querySelectorAll(".running, .bumped, .inside")) el.classList.remove("running", "bumped", "inside");
    for (const badge of this.dock.querySelectorAll(".round")) badge.remove();
    for (const el of this.dock.querySelectorAll(".chose-yes, .chose-no")) el.classList.remove("chose-yes", "chose-no");
    for (const n of this.dock.querySelectorAll('[data-cmd="BAG_LOOP"] > .shell > .times')) n.textContent = "?";
    if (step?.palStep) this._light({ bag: step.bag, ...step.palStep });
    if (step) this._light(step);
  }

  _light(step) {
    const find = (id) => this.dock.querySelector(id === "bell" ? '[data-root="bell"]' : `[data-id="${id}"]`), el = find(step.id);
    const chose = (holder, no) => holder?.classList.add(no ? "chose-no" : "chose-yes"), read = (holder, n) => { const b = holder?.querySelector(":scope > .shell > .times"); if (b) b.textContent = n; };
    if (step.cmd === "IF_SNOW") chose(el, step.type === "no");
    if (step.type === "peek") read(el, step.bag);
    el?.classList.add("running");
    el?.classList.toggle("bumped", step.type === "blocked");
    for (const { id, round, of, other } of step.trail) {
      const holder = find(id);
      if (of !== undefined) read(holder, of);
      if (other !== undefined) chose(holder, other);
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
    for (const hand of this.hands) {
      const grip = this.grips[hand.id], { seen, x, y } = hand;
      if (!seen) {
        Object.assign(grip, { was: false, press: null });
        if (this.dragging?.hand === hand) this._cancel();
        if (this.stretch?.pair.includes(hand)) this._unstretch();
        continue;
      }
      for (const { down, ...at } of hand.edges.splice(0)) {
        if (down === grip.was) continue;
        if (down) this._press({ id: hand.id, ...at }, grip); else this._release(hand, grip);
        grip.was = down;
      }
      if (hand.touch) settle(hand);
      if (grip.press && !this.dragging && Math.hypot(x - grip.press.x, y - grip.press.y) > (grip.press.spot ? TAP_REACH : DRAG_START)) this._lift(hand, grip);
    }
    if (!this.told && HandCursor.hands.every((h) => h.seen && !h.isPinching) && this.dock.querySelector('[data-cmd="LOOP"]')) { this.told = true; this.onSay?.("say.stretch"); }
    if (this.stretch) { this.told = true; this._pull(); }
    if (!this.dragging) return;
    const { x, y } = this.dragging.hand;
    this._swing(dt, x, y);
    this._aim(x, y);
  }

  _press({ id: me, x, y }, grip) {
    if (this.dragging || this.stretch) return; // tay kia đang bận kéo
    const hit = document.elementFromPoint(x, y);
    const spot = hit?.closest(".spot"), hang = hit?.closest(".hang"), owned = hit?.closest(".dock [data-id]");
    if (spot) grip.press = { spot: spot.dataset.spot, x, y };
    else if (hang) grip.press = { cmd: hang.dataset.cmd, el: hang, x, y };
    else if (owned) grip.press = { id: owned.dataset.id, el: owned, x, y };
    const other = this.grips[me ^ 1], loop = other.was && [grip.press, other.press].find((p) => p?.id && this.program.find(p.id)?.block.cmd === "LOOP");
    if (loop) return this._grab(loop.id, [this.hands[me & 2], this.hands[me | 1]]);
    if (!grip.press) return;
    grip.press.at = performance.now();
    this.onSound?.("pick");
  }

  /* ---------- hai tay kéo giãn ốc ---------- */
  _grab(id, pair) {
    for (const g of this.grips) g.press = null;
    const [a, b] = pair, band = div("band", document.createElement("b"));
    document.body.append(band);
    this.onEdit?.();
    this.stretch = { id, band, pair, from: Math.hypot(a.x - b.x, a.y - b.y), times: this.program.find(id).block.times, before: this.program.snapshot() };
    this.onSound?.("pick");
  }

  _pull() {
    const { id, band, from, times, pair: [a, b] } = this.stretch, far = Math.hypot(a.x - b.x, a.y - b.y), { block } = this.program.find(id);
    const now = Math.max(MIN_TIMES, Math.min(MAX_TIMES, times + Math.round((far - from) / Math.max(70, innerWidth * 0.06))));
    Object.assign(band.style, { width: `${far}px`, translate: `${a.x}px ${a.y}px`, rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` });
    band.firstChild.style.rotate = `${-Math.atan2(b.y - a.y, b.x - a.x)}rad`;
    band.firstChild.textContent = now;
    if (now === block.times) return;
    block.times = now;
    this.dock.querySelector(`[data-id="${id}"] > .shell .times`).textContent = now;
    this.onSound?.("tick");
    fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { count: 8 });
  }

  _unstretch() {
    if (!this.stretch) return;
    const { band, before } = this.stretch;
    band.remove();
    this.stretch = null;
    if (before !== this.program.snapshot()) this._remember(before);
    this.render();
  }

  _lift(hand, grip) {
    const { press } = grip, { cmd, id, el } = press, { x, y } = hand, before = this.program.snapshot();
    grip.press = null;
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
    this.dragging = { hand, press, before, block, from, ghost, target: null, x: new Spring(x, { frequency: 6 }), y: new Spring(y, { frequency: 6 }), tilt: new Spring(0, { frequency: 2.6, damping: 0.35 }), size: new Spring(0.8, { frequency: 3, damping: 0.4 }) };
    this.dragging.size.target = 1.1;
    this.shelf.classList.toggle("bin", !!from);
    this._swing(0, x, y);
  }

  // Khối bay theo tay bằng lò xo, nghiêng theo tốc độ như vật có sức nặng.
  _swing(dt, x, y) {
    const d = this.dragging;
    d.x.target = x;
    d.y.target = y - (d.hand.touch ? 34 : 0); // ngón tay che mất khối nên nhấc khối lên một chút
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
    const { right } = this.worms[0].parentElement.getBoundingClientRect(); // thả quá đuôi đường ray cũng được
    const worm = this.worms.map((el) => { const { left, top, bottom } = el.getBoundingClientRect(); return { el, r: { left, top, bottom, right } }; }).filter(({ r }) => inside(r, REACH, REACH)).sort((a, b) => gap(a.r) - gap(b.r))[0];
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

  _release(hand, grip) {
    if (this.stretch?.pair.includes(hand)) return this._unstretch();
    if (this.dragging) {
      if (this.dragging.hand !== hand) return;
      this._aim(hand.x, hand.y);
      const { press, target, from } = this.dragging, home = !target || (target.list === from?.list && target.index === from?.index);
      if (!home || performance.now() - press.at > TAP_TIME || Math.hypot(hand.x - press.x, hand.y - press.y) > TAP_REACH) return this._drop();
      this._cancel();
      return this._tap(press);
    }
    const { press } = grip;
    grip.press = null;
    if (press) this._tap(press);
  }

  // Chụm nhanh: chọn chỗ trống, thêm khối từ kệ, hoặc đổi số trên vỏ ốc và trên khối Chờ.
  _tap(press) {
    if (press.spot) { this.active = press.spot; this.render(); }
    else if (press.cmd) this._add(press.cmd, press.el);
    else if (["LOOP", "WAIT"].includes(this.program.find(press.id)?.block.cmd)) {
      this.onEdit?.();
      const before = this.program.snapshot();
      this.program.turnShell(press.id);
      this._remember(before);
      this.render();
      this.dock.querySelector(`[data-id="${press.id}"]`).classList.add("turned");
    }
  }

  // Chụm nhanh: khối bay từ kệ vào chỗ đang sáng. Vừa thêm ốc hay nấm thì khối sau sẽ chui vào trong nó.
  _add(cmd, source) {
    const block = this.program.create(cmd), refused = this.program.refuse(this.active, block);
    if (refused) return this._refuse(refused);
    this.onEdit?.();
    const from = source.getBoundingClientRect(), before = this.program.snapshot();
    this.program.insert(this.active, this.program.list(this.active).length, block);
    if (block.body) this.active = block.id;
    this._remember(before);
    this.render(block.id);
    const el = this.dock.querySelector(`[data-id="${block.id}"]`), to = el.getBoundingClientRect();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.pointerEvents = "none"; // khối vừa rời kệ không được che cú chụm kế tiếp, gần tới nơi thì chụm vào được ngay
      setTimeout(() => { el.style.pointerEvents = ""; }, 280);
      el.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px`, scale: 1.3 }, { translate: `${(from.left - to.left) * 0.4}px ${(from.top - to.top) * 0.7 - 70}px`, scale: 1.2, offset: 0.5 }, { translate: "0 0", scale: 1 }], { duration: 420, easing: "ease-in-out" }).onfinish = () => { const r = el.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 9 }); };
      fx.trail(el, 420);
    }
    this.onSound?.("drop");
  }

  _refuse(reason) { this.onSay?.(reason); this.onSound?.("no"); }

  _drop() {
    const { target, refused, before, hand } = this.dragging;
    if (refused) { this._cancel(); return this._refuse(refused); }
    if (!target) return this._cancel();
    const { block } = this._finish();
    if (target === "bin") { this._remember(before); this.render(); fx.burst(hand.x, hand.y, { count: 14, colors: ["#fff8e2", "#c9c5d6"], up: 20 }); return this.onSound?.("away"); }
    this.program.insert(target.list, target.index, block);
    if (before !== this.program.snapshot()) this._remember(before);
    fx.burst(hand.x, hand.y, { count: 9 });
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
