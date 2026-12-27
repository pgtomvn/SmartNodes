// js/program.js
// Chương trình người chơi đang xếp: một cây khối. Mỗi danh sách có tên: "main", "magic", "bell", "pal", hoặc id của khối đang ôm nó.
// Ngăn "không thì" của khối nếu có tên là id kèm đuôi ":other".
import { CONTAINERS, countBlocks } from "./programEngine.js";
import { makeBlock } from "./missions.js";

const copy = (list = []) => list.map((b) => makeBlock(b.cmd, { ...(b.times && { times: b.times }), ...(b.body && { body: copy(b.body) }), ...(b.other && { other: copy(b.other) }) }));
const ROOTS = ["main", "magic", "bell", "pal"], OTHER = ":other", within = (b) => [...(b.body ?? []), ...(b.other ?? [])];
export const MIN_TIMES = 2, MAX_TIMES = 5;
// Việc Bíp làm được. Những khối khác thuộc về rồng.
export const PAL_CAN = new Set(["MOVE_FWD", "TURN_LEFT", "TURN_RIGHT", "LOOP", "WAIT"]);

export class Program {
  constructor(level) { this.load(level); }

  // level: một bước của màn chơi, xem js/missions.js.
  load(level) {
    this.level = level;
    this.limits = { main: level.slots, ...(level.magicSlots && { magic: level.magicSlots }), ...(level.bellSlots && { bell: level.bellSlots }), ...(level.palSlots && { pal: level.palSlots }) };
    this.restart();
  }

  // Bài sửa lỗi bắt đầu bằng phần cho sẵn, các bài khác bắt đầu trống.
  restart() { for (const root of ROOTS) this[root] = copy(this.level.broken?.[root]); }

  create(cmd) { return makeBlock(cmd, CONTAINERS.has(cmd) ? { body: [], ...(cmd === "IF_SNOW" && { other: [] }) } : {}); }

  // Tìm khối: { block, list, index, root } với list là tên danh sách chứa nó.
  find(id, name = null, root = name) {
    if (name === null) return ROOTS.map((r) => this.find(id, r)).find(Boolean) ?? null;
    const list = this.list(name);
    for (const [index, block] of list.entries()) {
      if (block.id === id) return { block, list: name, index, root };
      const inside = (block.body && this.find(id, block.id, root)) || (block.other && this.find(id, block.id + OTHER, root));
      if (inside) return inside;
    }
    return null;
  }

  list(name) {
    if (ROOTS.includes(name)) return this[name];
    const other = name.endsWith(OTHER), block = this._all().find((b) => b.id === (other ? name.slice(0, -OTHER.length) : name));
    return other ? block?.other : block?.body;
  }

  _all(list = ROOTS.flatMap((r) => this[r])) { return list.flatMap((b) => [b, ...this._all(within(b))]); }

  has(name) { return name in this.limits || (!ROOTS.includes(name) && !!this.list(name)); }

  rootOf(name) { return name in this.limits ? name : this.find(name.replace(OTHER, "")).root; }

  // Số chỗ còn lại của chương trình chính, sách phép hoặc lời dặn cho chuông.
  room(root) { return this.limits[root] - countBlocks(this[root]); }

  // null nếu đặt được; nếu không thì trả về lý do.
  refuse(name, block) {
    const root = this.rootOf(name);
    if (root === "magic" && this._all([block]).some((b) => b.cmd === "MAGIC")) return "say.selfbook";
    if (root === "pal" && this._all([block]).some((b) => !PAL_CAN.has(b.cmd))) return "say.palcant";
    return countBlocks([block]) > this.room(root) ? "say.full" : null;
  }

  insert(name, index, block) { this.list(name).splice(index, 0, block); }

  remove(id) {
    const at = this.find(id);
    this.list(at.list).splice(at.index, 1);
    return at;
  }

  turnShell(id) {
    const { block } = this.find(id);
    block.times = block.times >= MAX_TIMES ? (block.cmd === "WAIT" ? 1 : MIN_TIMES) : block.times + 1;
  }

  // Bản chụp để hoàn tác. Giữ nguyên id của từng khối.
  snapshot() { return JSON.stringify(ROOTS.map((r) => this[r])); }
  restore(shot) { JSON.parse(shot).forEach((list, i) => { this[ROOTS[i]] = list; }); }

  get size() { return ROOTS.reduce((n, r) => n + countBlocks(this[r]), 0); }
}
