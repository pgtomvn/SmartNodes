// js/program.js
// Chương trình người chơi đang xếp: một cây khối. Mỗi danh sách có tên: "main", "magic", hoặc id của khối đang ôm nó.
import { CONTAINERS, countBlocks } from "./programEngine.js";
import { makeBlock } from "./missions.js";

const copy = (list = []) => list.map((b) => makeBlock(b.cmd, { ...(b.times && { times: b.times }), ...(b.body && { body: copy(b.body) }) }));
const MAX_TIMES = 5;

export class Program {
  constructor(level) {
    this.level = level;
    this.limits = { main: level.slots, ...(level.magicSlots && { magic: level.magicSlots }) };
    this.restart();
  }

  // Màn sửa lỗi bắt đầu bằng chương trình sai cho sẵn, các màn khác bắt đầu trống.
  restart() {
    this.main = copy(this.level.broken?.main);
    this.magic = copy(this.level.broken?.magic);
  }

  create(cmd) { return makeBlock(cmd, CONTAINERS.has(cmd) ? { body: [] } : {}); }

  // Tìm khối: { block, list, index, root } với list là tên danh sách chứa nó.
  find(id, name = null, root = name) {
    if (name === null) return this.find(id, "main") ?? this.find(id, "magic");
    const list = this.list(name);
    for (const [index, block] of list.entries()) {
      if (block.id === id) return { block, list: name, index, root };
      const inside = block.body && this.find(id, block.id, root);
      if (inside) return inside;
    }
    return null;
  }

  list(name) { return name === "main" || name === "magic" ? this[name] : this._all().find((b) => b.id === name).body; }

  _all(list = [...this.main, ...this.magic]) { return list.flatMap((b) => [b, ...(b.body ? this._all(b.body) : [])]); }

  has(name) { return name in this.limits || this._all().some((b) => b.id === name && b.body); }

  rootOf(name) { return name in this.limits ? name : this.find(name).root; }

  // Số chỗ còn lại của chương trình chính hoặc sách phép.
  room(root) { return this.limits[root] - countBlocks(this[root]); }

  // null nếu đặt được; nếu không thì trả về lý do.
  refuse(name, block) {
    const root = this.rootOf(name);
    if (root === "magic" && [block, ...this._all(block.body ?? [])].some((b) => b.cmd === "MAGIC")) return "say.selfbook";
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
    block.times = block.times >= MAX_TIMES ? 2 : block.times + 1;
  }

  get size() { return countBlocks(this.main) + countBlocks(this.magic); }
}
