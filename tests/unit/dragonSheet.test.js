import test from "node:test";
import assert from "node:assert/strict";
import { ACTS, COLS, ROWS, SIZES, cell, nearest, place, sheetName } from "../../js/pixel/dragonSheet.js";
import { readSheet } from "../../tools/art/pixel/png.mjs";
import { C, INK } from "../../js/pixel/px.js";

const sheets = new Map(SIZES.map((s) => [s, readSheet(new URL(`../../assets/pixel/dragon/${sheetName(s)}`, import.meta.url))]));
const frames = SIZES.flatMap((s) => ROWS.flatMap(([act, view]) => Array.from({ length: (ACTS[act] ?? ACTS.idle).frames }, (_, i) => ({ s, act, view, i, px: sheets.get(s)(place(s, view, act === "blink" ? "idle" : act, i, act === "blink")) }))));
const name = ({ s, act, view, i }) => `${act} khung ${i}, hướng ${view}, cỡ ${s}`;

test("khung nào cũng có rồng, không bị cắt ở hai bên hay trên đầu", () => {
  for (const f of frames) {
    const { a, w, h } = f.px;
    assert.ok(a.filter(Boolean).length > w * h * 0.2, `${name(f)}: gần như trống`);
    assert.ok(!a.some((c, i) => c && (i < w || i % w === 0 || i % w === w - 1)), `${name(f)}: chạm mép`);
  }
});

test("lúc đứng thì chân chạm đáy ô và người ở giữa", () => {
  for (const f of frames.filter((f) => f.act === "idle")) {
    const { a, w, h } = f.px, feet = a.slice(w * (h - 2)).map((c, i) => (c ? i % w : -1)).filter((x) => x >= 0);
    assert.ok(feet.length, `${name(f)}: chân lơ lửng`);
    if (f.view % 2 === 0) assert.ok(Math.abs((Math.min(...feet) + Math.max(...feet) + 1) / 2 - w / 2) <= 1.5, `${name(f)}: lệch tâm`);
  }
});

test("chỉ dùng màu trong bảng màu chung của game", () => {
  const allowed = new Set([INK, "#ffffff", "#dcd6ea", ...C.coral, ...C.teal, ...C.cream]);
  for (const f of frames) for (const c of f.px.a) if (c) assert.ok(allowed.has(c), `${name(f)}: màu lạ ${c}`);
});

test("động tác không có ở một hướng thì trả về dáng đứng ở hướng đó", () => {
  const idle = ROWS.findIndex(([a, v]) => a === "idle" && v === 0), { h } = cell(1.45);
  assert.equal(place(1.45, 0, "sleep", 3).y, idle * h);
  assert.ok(place(1.45, 0, "sleep", 11).x < COLS * cell(1.45).w);
  assert.equal(nearest(1.5), 1.45);
});
