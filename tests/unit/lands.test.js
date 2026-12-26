import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LANDS } from "../../js/pixel/lands.js";
import { ALONE, STONES } from "../../js/pixel/mapScene.js";
import { DECOR } from "../../js/pixel/decorArt.js";
import { STOPS } from "../../js/pixel/stopArt.js";
import { CHAPTERS } from "../../js/missions.js";

const IDS = [...CHAPTERS.map((c) => c.id), "mystery"];
const size = (file) => { const b = readFileSync(new URL(`../../assets/pixel/land/${file}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("hành tinh nào cũng có đủ năm lớp phong cảnh đúng cỡ", () => {
  for (const id of IDS) {
    for (const part of ["far", "mid", "near"]) assert.deepEqual(size(`${id}-${part}`), [680, 330], `${id}-${part}`);
    for (const part of ["left", "right"]) assert.deepEqual(size(`${id}-${part}`), [120, 170], `${id}-${part}`);
  }
});

test("đồ vật có thật và không che màn chơi nào", () => {
  for (const id of IDS) for (const [name, x, y] of LANDS[id].props) {
    assert.ok(DECOR[name], `${id}: không có hình ${name}`);
    for (const [sx, sy] of id === "mystery" ? ALONE : STONES) assert.ok(Math.abs(x - sx) >= 30 || y - sy >= 20 || sy - y >= 20, `${id}: ${name} đè lên màn ở (${sx}, ${sy})`);
  }
});

test("ba trạng thái của một trạm cùng cỡ và khác nhau", () => {
  for (const id of IDS) {
    const [locked, open, done] = [0, 1, 2].map((s) => STOPS[id](s));
    for (const p of [open, done]) assert.deepEqual([p.w, p.h], [locked.w, locked.h], id);
    assert.notDeepEqual(locked.a, open.a, id);
    assert.notDeepEqual(open.a, done.a, id);
  }
});
