import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PAGES, STICKERS, pagesOpen } from "../../js/story.js";
import { CHAPTERS, LEVELS } from "../../js/missions.js";
import { loadGuesses, loadStars, moveOldStars, saveGuess } from "../../js/progress.js";
import { LOBBY, PLANETS, TRACKS } from "../../js/music.js";

const at = (path) => new URL(`../../${path}`, import.meta.url), size = (file) => { const b = readFileSync(at(file)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("mỗi màn có một sticker và một trang truyện, thêm một trang mở đầu", () => {
  assert.deepEqual(Object.keys(STICKERS), Object.keys(LEVELS));
  assert.equal(PAGES.length, Object.keys(LEVELS).length + 2); // mỗi phần có một trang mở đầu
});
test("trang nào cũng đủ hai thứ tiếng, dài từ hai câu, vừa một trang, và có tranh đúng cỡ", () => {
  for (const [i, { title, text }] of PAGES.entries()) {
    for (const lang of ["vi", "en"]) { assert.ok(title[lang] && text[lang], `trang ${i}`); assert.ok(text[lang].length >= 180 && text[lang].length <= 270, `trang ${i} ${lang}: ${text[lang].length} chữ`); assert.ok(text[lang].match(/[.!?…]+”?(\s|$)/g).length >= 2, `trang ${i} ${lang}: ít nhất hai câu`); }
    assert.deepEqual(size(`assets/pixel/story/${String(i).padStart(2, "0")}.png`), [208, 112]);
  }
  assert.deepEqual(size("assets/pixel/stickers.png"), [512, 320]);
});
test("truyện mở tới màn thắng liền mạch cuối cùng", () => {
  assert.equal(pagesOpen({}), 1);
  assert.equal(pagesOpen({ "1-1": 3, "1-2": 1, la: 3 }), 3);
  assert.equal(pagesOpen({ "1-1": 3, "7-1": 2 }), 2);
  assert.equal(pagesOpen(Object.fromEntries(Object.keys(LEVELS).map((k) => [k, 1]))), PAGES.length);
});
test("đoán trúng thì nhớ, dữ liệu hỏng thì coi như chưa có", () => {
  const box = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } };
  saveGuess("1-1", box); saveGuess("2-1", box);
  assert.deepEqual(loadGuesses(box), { "1-1": true, "2-1": true });
  assert.deepEqual(loadGuesses({ getItem: () => "[1" }), {});
});
test("sao cũ của Hành tinh Pha Lê theo nó từ số 4 sang số 7, chỉ dời một lần", () => {
  const box = (data) => ({ data, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = String(v); } });
  const old = box({ smartnodes_progress: '{"3-4":2,"4-1":3,"4-2":1}', smartnodes_guesses: '{"4-1":true}', smartnodes_story: "15" });
  moveOldStars(old); moveOldStars(old);
  assert.deepEqual([loadStars(old), loadGuesses(old), old.data.smartnodes_story], [{ "3-4": 2, "7-1": 3, "7-2": 1 }, { "7-1": true }, "13"]);
  old.data.smartnodes_progress = '{"4-1":3}'; // Hành tinh Hai Mùa chơi sau khi đã dời thì giữ nguyên
  moveOldStars(old);
  assert.deepEqual(loadStars(old), { "4-1": 3 });
});
test("hành tinh nào cũng có nhạc, hai hành tinh liền nhau không trùng bài, và bài nào cũng có file", () => {
  assert.deepEqual(Object.keys(PLANETS), [...CHAPTERS.map((c) => c.id), "mystery"]);
  const order = Object.values(PLANETS);
  assert.ok(order.every((name, i) => name !== order[i + 1]));
  for (const name of [...LOBBY, ...order]) assert.ok(TRACKS[name] && existsSync(at(`assets/audio/${name}.ogg`)), name);
});
