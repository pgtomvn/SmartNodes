// Đồ dùng chung cho các bài kiểm thử màn chơi: mở màn, xếp khối bằng tay giả lập, đọc chương trình trên màn hình.
import assert from "node:assert/strict";
import { open } from "./browser.mjs";
import { LEVELS } from "../../js/missions.js";
import { GUIDES } from "../../js/guides.js";
import { LESSONS } from "../../js/coach.js";

export const hang = (cmd) => `.hang[data-cmd="${cmd}"]`;
export const nth = (n) => `.worm[data-root="main"] > .list > [data-id]:nth-child(${n})`;
export const idle = "!document.querySelector('#btn-run.running')";

export async function start(name) {
  const page = await open(name);
  // Mặc định: đã đoán mọi màn, đã đọc hết truyện và đã biết mọi khối, để bài kiểm khác không bị hỏi. Bài nào cần thì tự xoá.
  await page.goto("tools/nghe-nhac.html");
  await page.evaluate(`localStorage.smartnodes_story = "42"; localStorage.smartnodes_coach = ${JSON.stringify(JSON.stringify(Object.keys(LESSONS)))}; localStorage.smartnodes_guides = ${JSON.stringify(JSON.stringify(Object.keys(GUIDES)))}; localStorage.smartnodes_guesses = ${JSON.stringify(JSON.stringify(Object.fromEntries([...Object.keys(LEVELS), "random"].map((k) => [k, true]))))}`);

  // Chương trình đọc từ màn hình, dạng gọn: ["MOVE_FWD", ["LOOP", 3, ["TURN_LEFT"]]].
  const shown = (root = "main") => page.evaluate(`(() => {
    const read = (list) => [...list.children].filter((e) => e.dataset.id).map((e) => {
      const inner = e.querySelector(":scope > .list"), sides = [...e.querySelectorAll(":scope > .branch > .list")];
      return sides.length ? [e.dataset.cmd, ...sides.map(read)] : inner ? [e.dataset.cmd, Number(e.querySelector(":scope > .shell .times")?.textContent ?? 0), read(inner)] : e.dataset.cmd;
    });
    return read(document.querySelector('.worm[data-root="${root}"] > .list'));
  })()`);
  const text = () => page.evaluate("document.getElementById('mission-text').textContent");
  // Khối vừa thêm còn đang bay thì chưa bấm vào nó được.
  const landed = () => page.until("!document.querySelector('.worms').getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)", "khối đáp xuống");

  // Đọc cảnh từ bên ngoài để so rồng với đích, không cần thêm mã kiểm thử vào ứng dụng.
  // Màn dạy khối mới luôn mở bảng giới thiệu rồi cho tay ảo ra. Bài nào đã khai là biết hết mọi khối thì cất cả hai đi rồi thử tiếp.
  const quiet = () => page.evaluate(`(async () => { if (JSON.parse(localStorage.smartnodes_guides).length !== ${Object.keys(GUIDES).length}) return; document.querySelector("#guide.show .close")?.click(); (await import("/js/coach.js")).halt(); })()`);
  // step: bước 1, 2 hay 3 của màn. Mặc định là bài chính.
  async function openLevel(key, step = 2) {
    await page.goto(`code.html?level=${key}&step=${step}`);
    await page.evaluate(`(async () => {
      const { CodeScene } = await import("/js/pixel/codeScene.js");
      window.__ran = []; window.__clicks = [];
      addEventListener("click", (e) => window.__clicks.push(Math.round(performance.now()) + " " + (e.target.closest?.("button, a, .hang, [data-id]")?.id || e.target.className)), true);
      const { update, play } = CodeScene.prototype;
      CodeScene.prototype.update = function (...a) { window.__scene = this; return update.apply(this, a); };
      CodeScene.prototype.play = function (step, ...a) { window.__ran.push(step.cmd); return play.call(this, step, ...a); };
    })()`);
    await page.until(`window.__scene && document.body.classList.contains('ready')`, `vào màn ${key}`);
    await quiet();
  }
  const gap = () => page.evaluate(`(() => { const s = window.__scene;
    const [x, z] = s.arena.goal.split(',').map(Number); return Math.hypot(s.pos.x - x, s.pos.z - z); })()`);

  // Xếp một lời giải chỉ bằng chụm nhanh, đúng như trẻ sẽ làm.
  async function build({ main, magic, bell, pal }) {
    const add = async (list, name) => {
      for (const b of list) {
        const active = await page.evaluate("document.querySelector('.spot.active')?.dataset.spot");
        if (active !== name) await page.pinchOn(`.spot[data-spot="${name}"]`);
        await page.pinchOn(hang(b.cmd));
        if (b.cmd === "WAIT" && b.times > 1) {
          await landed();
          const id = await page.evaluate(`[...document.querySelector('[data-list="${name}"]').children].filter((e) => e.dataset.id).at(-1).dataset.id`);
          for (let t = 1; t < b.times; t++) await page.pinchOn(`[data-id="${id}"]`);
        }
        if (!b.body) continue;
        const id = await page.evaluate("document.querySelector('.spot.active').dataset.spot");
        await landed();
        for (let t = 2; t < (b.times ?? 2); t++) await page.pinchOn(`[data-id="${id}"] > .shell`);
        await add(b.body, id);
        if (b.other) await add(b.other, `${id}:other`);
      }
    };
    if (magic) await add(magic, "magic");
    if (bell) await add(bell, "bell");
    if (pal) await add(pal, "pal");
    await add(main, "main");
  }
  async function clearAll() {
    for (let i = 0; i < 12; i++) {
      const sel = await page.evaluate(`(() => { const e = document.querySelector(".worm > .list > [data-id]"); return e && (e.classList.contains("nest") ? '[data-id="' + e.dataset.id + '"] > .shell' : '[data-id="' + e.dataset.id + '"]'); })()`);
      if (!sel) return;
      await page.drag(sel, ".shelf");
    }
  }
  // Chơi trọn một màn: cả ba bước, xếp bằng tay từng bước.
  async function solve(key) {
    const { steps } = LEVELS[key];
    await openLevel(key, 1);
    for (const [i, step] of steps.entries()) {
      if (i) await page.until(`document.body?.dataset.step === "${i + 1}" && document.body.classList.contains("ready")`, `màn ${key} sang bước ${i + 1}`, 30000);
      if (i) await quiet();
      if (step.broken) await clearAll();
      while (!/nhanh/i.test(await page.evaluate("document.getElementById('btn-speed').textContent"))) await page.pinchOn("#btn-speed");
      await build(step.answer);
      await landed();
      await page.shot(`level-${key}-${i + 1}`);
      await page.pinchOn("#btn-run");
      await page.noHand();
    }
    await page.until("document.querySelector('#mission-overlay.show')", `thắng màn ${key}`, 45000);
    assert.ok(await gap() < 0.25, `cách đích ${await gap()} ô`);
    assert.equal(await page.evaluate("document.querySelectorAll('.win-stars .dim').length"), 0, "lời giải mẫu phải được 3 sao");
  }
  const settled = () => page.until("document.querySelector('#mission-overlay.show')", "thẻ chúc mừng", 30000).then(() => new Promise((r) => setTimeout(r, 1350)));
  async function tapWin(sel) {
    await settled();
    await page.hand(await page.center(sel), false);
    await new Promise((r) => setTimeout(r, 400));
    await page.pinchOn(sel);
  }
  const press = (key, code = `Key${key.toUpperCase()}`, more = "") => page.evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, code: ${JSON.stringify(code)}, bubbles: true, cancelable: true${more} }))`);
  return { page, shown, text, landed, openLevel, build, clearAll, solve, press, settled, tapWin };
}
