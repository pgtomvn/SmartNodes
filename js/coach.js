// js/coach.js
// Tay ảo hướng dẫn: một bàn tay làm mẫu ngay trên giao diện thật, trẻ làm theo mới sang việc kế.
// Màn dạy khối mới: đóng bảng giới thiệu bằng nút nào thì tay cũng ra (leads). Sau đó muốn xem lại thì bấm "Chỉ mình cách làm".
// Lần đầu tới bản đồ thì tự ra một lần.
// Không bao giờ chỉ ra lời giải của màn, và lúc nào cũng bỏ qua được.
import { setAria, setText } from "./i18n.js";
import { setLabel, icon } from "./icons.js";
import { sfx } from "./sfx.js";
import { easeInOut, clamp01 } from "./motion.js";
import { BLOCKS } from "./missions.js";
import { CONTAINERS } from "./programEngine.js";
import { TIP, glove } from "./pixel/glove.js";

const say = (vi, en) => ({ vi, en }), SEEN = "smartnodes_coach", GLOVE = 3; // GLOVE: phóng to bàn tay mấy lần
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const hang = (cmd) => $(`.hang[data-cmd="${cmd}"]`), spot = (root) => $(`.worm[data-root="${root}"] > .list > .spot`);
const flat = (list = []) => list.flatMap((b) => [b, ...flat(b.body), ...flat(b.other)]), has = (c, cmd) => flat(c.program.main).find((b) => b.cmd === cmd), grew = (c, was) => c.program.size > was.size;

/* ---------- các bài ---------- */
// show: tap chụm, drag kéo thả, stretch hai tay kéo giãn, look chỉ xem rồi bấm Tiếp.
// at: phần tử được chỉ. to: nơi thả. when: chưa đúng lúc thì tay ảo đứng chờ. done(c, was): trẻ đã làm xong, was là trạng thái lúc bắt đầu.
// Việc đầu tiên của một bài phải làm được ngay cả khi đường ray còn trống, nếu không tay ảo sẽ đứng chờ mà chẳng nói gì.
const board = (cmd, text) => ({ show: "tap", text, at: () => hang(cmd), done: (c) => has(c, cmd) });
const other = () => $$(".hang").find((el) => !CONTAINERS.has(el.dataset.cmd) && !["MAGIC", "SEND"].includes(el.dataset.cmd));
const rail = (root, text, fill) => [
  { show: "tap", text, at: () => spot(root), done: (c) => c.blocks.active === root || c.program.list(root).length > 0 },
  { show: "tap", text: fill, at: other, done: (c) => c.program.list(root).length > 0 },
];
const SNAIL = board("LOOP", say("Mời chú Ốc Lặp lên tàu trước đã! Chụm vào chú ấy.", "First, invite the Loop Snail aboard! Pinch it."));
const FILL = { show: "tap", text: say("Giờ chụm một khối nữa để cho vào bụng ốc.", "Now pinch another block to put it inside the snail."), at: other, when: (c) => has(c, "LOOP"), done: (c) => has(c, "LOOP")?.body.length };
const tool = (id, text) => ({ show: "look", text, at: () => $(id) });
export const LESSONS = {
  "1-1/1": [
    { show: "tap", text: say("Chụm ngón cái với ngón trỏ vào khối này. Khối sẽ tự bay lên đoàn tàu!", "Pinch your thumb and finger on this block. It flies onto the train!"), at: () => $(".hang"), done: grew },
    { show: "tap", text: say("Đoàn tàu có khối rồi. Chụm vào nút Chạy, mình sẽ làm theo từng khối!", "The train has a block. Pinch Run, and I'll follow it block by block!"), at: () => $("#btn-run"), when: (c) => c.program.size > 0, done: (c) => c.running() },
  ],
  "1-1/2": [
    { show: "drag", text: say("Muốn tự đặt khối thì chụm giữ, kéo tới đường ray rồi thả tay ra.", "To place a block yourself, pinch and hold, drag it to the track, then let go."), at: () => $(".hang"), to: () => spot("main"), done: grew },
    tool("#btn-hint", say("Bí quá thì chụm vào Gợi ý. Mỗi lần chụm, mình mách thêm một chút.", "Stuck? Pinch Hint. I'll tell you a little more each time.")),
    tool("#btn-step", say("Nút này chạy từng khối một, để xem khối nào làm mình đi lạc.", "This one runs a single block at a time, so you can see where I go wrong.")),
    tool("#btn-undo", say("Lỡ tay thì chụm vào đây để lùi lại một việc.", "Made a slip? Pinch here to take back your last move.")),
    tool("#btn-clear", say("Còn nút này dọn hết đường ray để xếp lại từ đầu.", "And this one clears the track so you can start over.")),
  ],
  "1-2/2": [{ show: "tap", text: say("Thử chụm một khối để đưa lên tàu nhé.", "Try pinching a block to put it on the train."), at: () => $(".hang"), done: (c) => c.program.size > 0 }, { show: "drag", text: say("Có khối thừa? Chụm giữ khối đó, kéo trả về kệ là xong.", "One block too many? Pinch and hold it, then drag it back to the shelf."), at: () => $$('.worm[data-root="main"] > .list > [data-id]').at(-1), to: () => $(".shelf"), when: (c) => c.program.size > 0, done: (c, was) => c.program.size < was.size }],
  "2-1/1": [
    { show: "tap", text: say("Mời chú Ốc Lặp lên tàu nào! Chụm vào chú ấy.", "Invite the Loop Snail aboard! Pinch it."), at: () => hang("LOOP"), done: (c) => has(c, "LOOP") },
    { show: "tap", text: say("Chỗ sáng giờ nằm trong bụng ốc. Khối thêm vào đây sẽ được làm đi làm lại.", "The glowing spot is inside the snail now. Blocks in here get repeated."), at: () => hang("MOVE_FWD"), when: (c) => has(c, "LOOP"), done: (c) => has(c, "LOOP")?.body.length },
    { show: "tap", text: say("Con số là số lần lặp. Chụm vào vỏ ốc để đổi số.", "The number says how many times. Pinch the shell to change it."), at: () => $(".dock .nest .shell"), when: (c) => has(c, "LOOP"), done: (c, was) => has(c, "LOOP") && has(c, "LOOP").times !== was.times },
  ],
  "2-1/2": [SNAIL, { show: "stretch", text: say("Mẹo hai tay: một tay chụm giữ vỏ ốc, tay kia chụm rồi kéo ra xa. Số tăng vèo vèo!", "Two-hand trick: hold the shell with one hand, pinch and pull with the other. Up goes the number!"), at: () => $(".dock .nest .shell"), when: (c) => has(c, "LOOP"), done: (c, was) => has(c, "LOOP") && has(c, "LOOP").times !== was.times }],
  "2-1/3": [SNAIL, FILL, { show: "tap", text: say("Muốn xếp khối ra ngoài ốc thì chụm vào chỗ trống ở cuối đoàn tàu.", "To add blocks outside the snail, pinch the empty spot at the end of the train."), at: () => spot("main"), when: (c) => c.blocks.active !== "main" && has(c, "LOOP")?.body.length, done: (c) => c.blocks.active === "main" }],
  "4-1/1": [
    board("IF_SNOW", say("Đây là nấm hai mùa. Chụm vào nấm để đưa lên tàu.", "This is the two-season mushroom. Pinch it to put it on the train.")),
    { show: "tap", text: say("Nấm có hai ngăn. Chỗ đang sáng là ngăn bông tuyết: chụm một khối để cho vào, mình sẽ làm khi đứng trên tuyết.", "The mushroom has two sides. The glowing spot is the snowflake side: pinch a block to fill it. I do it when I stand on snow."), at: other, when: (c) => has(c, "IF_SNOW"), done: (c) => has(c, "IF_SNOW")?.body.length },
    { show: "tap", text: say("Giờ tới ngăn bông hoa, dành cho lúc không có tuyết. Chụm vào chỗ trống của ngăn ấy.", "Now the flower side, for when there is no snow. Pinch its empty spot."), at: () => $(".nest.season .branch.no .spot"), when: (c) => has(c, "IF_SNOW"), done: (c) => c.blocks.active.endsWith(":other") || has(c, "IF_SNOW")?.other?.length },
    { show: "tap", text: say("Chụm thêm một khối nữa để cho vào ngăn bông hoa.", "Pinch one more block to put it in the flower side."), at: () => $$(".hang").filter((el) => !CONTAINERS.has(el.dataset.cmd)).at(-1), when: (c) => has(c, "IF_SNOW"), done: (c) => has(c, "IF_SNOW")?.other?.length },
  ],
  "5-1/1": rail("bell", say("Hàng có hình chuông là lời dặn khi chuông reo. Chụm vào chỗ trống để xếp khối vào đó.", "The row with the bell runs when the bell rings. Pinch its empty spot to add blocks there."), say("Chụm một khối để làm lời dặn cho chuông.", "Pinch a block to give the bell its orders.")),
  "7-1/1": [
    ...rail("magic", say("Hàng có hình sách là điệu bước trong Sách phép. Chụm vào chỗ trống để viết vào sách.", "The row with the book holds your magic moves. Pinch its empty spot to write in the book."), say("Chụm một khối để viết vào sách.", "Pinch a block to write it in the book.")),
    { show: "tap", text: say("Viết xong thì chụm vào chỗ trống ở hàng tên lửa, để quay lại chương trình chính.", "Done writing? Pinch the empty spot in the rocket row to go back to the main program."), at: () => spot("main"), done: (c) => c.blocks.active === "main" },
    board("MAGIC", say("Chụm khối Sách phép để đưa lên tàu. Gặp khối này là mình làm hết những gì viết trong sách!", "Pinch the Spell book to put it on the train. When I meet it, I do everything written in the book!")),
  ],
  "9-1/1": [
    { show: "tap", text: say("Đây là khối Chờ. Chụm để đưa khối lên tàu.", "This is the Wait block. Pinch it to put it on the train."), at: () => hang("WAIT"), done: (c) => has(c, "WAIT") },
    { show: "tap", text: say("Con số là số nhịp mình đứng chờ. Chụm vào khối để đổi số.", "The number says how many beats I wait. Pinch the block to change it."), at: () => $('.dock [data-cmd="WAIT"]'), when: (c) => has(c, "WAIT"), done: (c, was) => has(c, "WAIT") && has(c, "WAIT").times !== was.times },
  ],
  "10-1/2": rail("pal", say("Hàng có hình Bíp là việc của bạn ấy. Chụm vào chỗ trống để xếp việc cho Bíp.", "The row with Beep is Beep's own program. Pinch its empty spot to add jobs for Beep."), say("Chụm một khối để giao việc cho Bíp.", "Pinch a block to give Beep a job.")),
  map: [
    { show: "tap", text: say("Mỗi hành tinh dạy một điều mới. Chụm vào hành tinh để ghé chơi!", "Every planet teaches something new. Pinch a planet to visit it!"), at: () => $("#islands section:first-child .planet"), done: (c) => c.landed() },
    { show: "tap", text: say("Đây là màn đầu tiên. Chụm vào số 1 để bắt đầu!", "Here is the first level. Pinch number 1 to begin!"), at: () => $("#islands section.open .stone"), when: (c) => c.landed(), done: () => false },
  ],
};

LESSONS["5-1/2"] = LESSONS["5-1/3"] = LESSONS["5-1/1"]; // chuông không nằm trên kệ, bước nào cũng chỉ lại đường ray của nó

// Màn không có bài riêng thì chỉ cách đưa khối mới lên tàu, và nếu khối ôm được khối khác thì chỉ luôn cách cho khối vào trong.
const plain = (cmd) => [
  { show: "tap", text: say(`Khối mới đây: ${BLOCKS[cmd].label.vi}. Chụm vào để đưa lên tàu.`, `Here is the new block: ${BLOCKS[cmd].label.en}. Pinch it to put it on the train.`), at: () => hang(cmd), done: (c) => has(c, cmd) },
  ...(CONTAINERS.has(cmd) ? [{ show: "tap", text: say("Chỗ sáng nằm ngay trong khối ấy. Chụm một khối khác để cho vào trong.", "The glowing spot is inside it. Pinch another block to put it in there."), at: other, when: (c) => has(c, cmd), done: (c) => has(c, cmd)?.body.length }] : []),
];
// news: các khối màn này dạy. Trả về bài của một bước, hoặc null nếu không có gì để chỉ.
export function lessonFor(id, news, blocks) { const list = LESSONS[id] ?? news.filter((cmd) => blocks.includes(cmd)).flatMap(plain); return list.length ? list : null; }

// Bước nào tay ảo tự ra: bước đầu của màn dạy khối mới, và những bước sau có mẹo riêng của nó.
export const leads = (key, step, news) => news.length > 0 && key !== "random" && (step === 1 || (Object.hasOwn(LESSONS, `${key}/${step}`) && LESSONS[`${key}/${step}`] !== LESSONS[`${key}/1`]));

const seen = () => { try { const list = JSON.parse(localStorage.getItem(SEEN) ?? "[]"); return Array.isArray(list) ? list : []; } catch { return []; } };
const keep = (id) => { try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...seen(), id])])); } catch { /* lần sau lại hiện, không sao */ } };

/* ---------- diễn ---------- */
const calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)"), COVERED = "#guide.show, #storybook.show, #settings.show, #policy.show, #key-card.show, #mission-overlay.show, .camera-gate.show", PAD = 10;
const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2], between = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
let ui = null, now = null; // now: { id, list, i, c, was, t, base }

function build() {
  const div = (className) => Object.assign(document.createElement("div"), { className }), root = Object.assign(div(""), { id: "coach" });
  const hand = () => { const el = div("coach-hand"); for (const closed of [false, true]) { const src = glove(closed), c = Object.assign(document.createElement("canvas"), { width: src.width, height: src.height }); c.getContext("2d").drawImage(src, 0, 0); el.append(c); } return el; };
  const dim = div("coach-dim"), rings = [div("coach-ring"), div("coach-ring to")], load = div("coach-load"), hands = [hand(), hand()], note = div("coach-note"), text = document.createElement("p"), row = div("coach-row");
  hands[1].classList.add("left");
  const button = (className, label, art, go) => { const b = Object.assign(document.createElement("button"), { type: "button", className }); setLabel(b, icon(art), label); b.addEventListener("click", (e) => { e.stopPropagation(); go(); }); return b; };
  const next = button("tool coach-next", "coach.next", "next", () => { sfx("pick"); forward(); });
  row.append(button("tool coach-skip", "coach.skip", "close", skip), next);
  note.append(text, row);
  note.setAttribute("role", "status");
  setAria(root, "coach");
  root.append(dim, ...rings, load, ...hands, note);
  document.body.append(root);
  return { root, dim, rings, load, hands, note, text, next };
}

const shape = (c) => ({ size: c.program?.size ?? 0, times: flat(c.program?.main).find((b) => b.times)?.times });

// Khối mới đã nằm sẵn trên tàu cả rồi thì vẫn chỉ một việc, đừng im lặng.
const READY = { show: "tap", text: say("Khối mới đã ở trên tàu rồi. Chụm vào nút Chạy để xem mình làm nhé!", "The new block is already on the train. Pinch Run to watch me do it!"), at: () => $("#btn-run"), done: (c) => c.running() };
// Bắt đầu từ việc đầu tiên trẻ chưa làm. Xong hết rồi thì là READY.
export function lead(list, c) { const from = list.findIndex((step) => !step.done?.(c, shape(c))); return from < 0 ? [READY] : list.slice(from); }

function begin(i) {
  const step = now.list[i];
  Object.assign(now, { i, t: 0, was: shape(now.c), ready: false, box: "" });
  ui.load.replaceChildren();
  setText(ui.text, step.text);
  ui.next.hidden = step.show !== "look";
}
function forward() { if (!now) return; if (now.i + 1 < now.list.length) begin(now.i + 1); else end(); }
function end() { const { id } = now; now = null; keep(id); ui.root.classList.remove("show"); }

// Bỏ qua cả bài đang xem. Trả về false nếu không có bài nào đang mở.
export function skip() { if (!now) return false; sfx("away"); end(); return true; }
export function halt() { if (!now) return; now = null; ui.root.classList.remove("show"); } // sang bước khác: cất tay đi, lần sau vẫn còn chỉ
export const coaching = () => !!now && ui.root.classList.contains("show");

// c: những gì bài cần hỏi trang: program, blocks, running(), landed(). again: xem lại dù đã xem rồi.
export function coach(id, c, { again = false, list = LESSONS[id] } = {}) {
  if (!list || (!again && seen().includes(id))) return false;
  if (now) end();
  ui ??= build();
  now = { id, list: lead(list, c), c };
  begin(0);
  requestAnimationFrame((t) => tick(t, now));
  return true;
}

let before = 0;
function tick(time, mine) {
  if (now !== mine || !mine) return;
  requestAnimationFrame((t) => tick(t, mine));
  const dt = Math.min(0.05, Math.max(0, time - before) / 1000), step = now.list[now.i], { c } = now;
  before = time;
  const at = step.at(c), to = step.to?.(c), open = !document.querySelector(COVERED) && (!step.when || step.when(c)) && !c.running?.() && at?.getClientRects().length && (!step.to || to);
  if (now.ready && step.done?.(c, now.was)) return forward();
  ui.root.classList.toggle("show", !!open);
  if (!open) { now.t = 0; return; }
  if (!now.ready) { now.ready = true; now.was = shape(c); } // so sánh từ lúc bài thật sự hiện ra
  now.t += dt;
  const rects = [at, to].filter(Boolean).map((el) => el.getBoundingClientRect());
  if (rects[1]?.width > innerWidth * 0.5) rects[1] = new DOMRect(rects[1].left + rects[1].width * 0.6, rects[1].top, 90, rects[1].height); // kệ rất dài: chỉ vào một đoạn thôi
  place(rects, step);
  act(rects, step, at, now.t);
}

// Khoét sáng quanh chỗ cần nhìn, và đặt lời dặn ở nơi ít che nhất.
function place(rects, step) {
  const box = rects.map((r) => [r.left, r.top, r.width, r.height].map(Math.round)).join("|") + innerWidth + document.documentElement.lang;
  if (box === now.box) return;
  now.box = box;
  const hole = rects.map((r) => ({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 })), path = hole.map(({ x, y, w, h }) => `M${x} ${y}h${w}v${h}h${-w}z`).join("");
  ui.dim.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z${path}")`;
  ui.rings.forEach((ring, i) => { const h = hole[i]; ring.hidden = !h; if (h) Object.assign(ring.style, { left: `${h.x}px`, top: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` }); });
  const w = ui.note.offsetWidth, h = ui.note.offsetHeight, a = hole[0], [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2], gap = 86, fit = (x, y) => [Math.min(innerWidth - w - 16, Math.max(16, x)), Math.min(innerHeight - h - 16, Math.max(16, y))];
  const spots = [[cx - w / 2, a.y - h - (step.show === "stretch" ? 150 : 24)], [cx - w / 2, a.y + a.h + gap], [a.x + a.w + gap, cy - h / 2], [a.x - w - 24, cy - h / 2]].map(([x, y]) => fit(x, y));
  const over = ([x, y]) => [...hole, ...(step.show === "stretch" ? [{ x: a.x - 60, y: a.y - 130, w: 420, h: 130 }] : []), ...(step.to ? [{ x: Math.min(hole[0].x, hole[1].x), y: Math.min(hole[0].y, hole[1].y), w: Math.abs(hole[0].x - hole[1].x), h: Math.abs(hole[0].y - hole[1].y) }] : [])].reduce((n, o) => n + Math.max(0, Math.min(x + w, o.x + o.w) - Math.max(x, o.x)) * Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y)), 0);
  const [x, y] = spots.map((p) => [p, over(p)]).sort((p, q) => p[1] - q[1])[0][0];
  ui.note.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
}

function put(hand, [x, y], closed, alpha, flip = false) {
  hand.style.opacity = alpha;
  hand.classList.toggle("closed", closed);
  hand.style.transform = `translate(${x}px, ${y}px)${flip ? " scaleX(-1)" : ""} translate(${-TIP[0] * GLOVE}px, ${-TIP[1] * GLOVE}px)`;
}

function act(rects, step, at, t) {
  const a = mid(rects[0]), still = calm.matches, ease = (from, to) => easeInOut(clamp01((t % step_length(step) - from) / (to - from))), q = t % step_length(step), out = [innerWidth / 2 > a[0] ? 90 : -40, innerHeight / 2 > a[1] ? 110 : -40];
  const far = [a[0] + out[0], a[1] + out[1]], [one, two] = ui.hands;
  let pressed = false;
  two.hidden = step.show !== "stretch";
  ui.load.hidden = true;
  if (step.show === "tap") { pressed = still || (q > 0.95 && q < 1.45); put(one, still ? a : between(far, a, ease(0, 0.85)), pressed, still ? 1 : Math.min(1, q * 4, (2.3 - q) * 4)); }
  else if (step.show === "look") put(one, still ? a : [a[0] + Math.sin(t * 4) * 3, a[1] + Math.abs(Math.sin(t * 4)) * 8], false, 1);
  else if (step.show === "drag") {
    const b = mid(rects[1]), k = still ? 1 : ease(1.05, 2.15), p = q < 0.9 && !still ? between(far, a, ease(0, 0.8)) : between(a, b, k);
    if (!still) p[1] -= Math.sin(k * Math.PI) * 46;
    pressed = still || (q > 0.9 && q < 2.4);
    put(one, p, pressed, still ? 1 : Math.min(1, q * 4, (3.1 - q) * 4));
    if (!ui.load.firstChild) { const src = at.querySelector("img, canvas"); if (src) ui.load.append(src.cloneNode()); }
    ui.load.hidden = !pressed;
    ui.load.style.translate = `${p[0]}px ${p[1]}px`;
  } else { // stretch
    const k = still ? 1 : ease(1.1, 2.3), way = a[0] < innerWidth / 2 ? 1 : -1, b = [a[0] + way * (80 + 170 * k), a[1] - 40 - 50 * k];
    pressed = still || (q > 0.9 && q < 2.7);
    const alpha = still ? 1 : Math.min(1, q * 4, (3.4 - q) * 4);
    put(one, still ? b : between([b[0] + 60 * way, b[1] + 80], b, ease(0, 0.8)), pressed, alpha);
    put(two, still ? a : between([a[0] - 70, a[1] + 80], a, ease(0, 0.8)), pressed, alpha, true);
  }
  ui.rings[0].classList.toggle("hit", pressed);
}
const step_length = ({ show }) => ({ tap: 2.4, drag: 3.3, stretch: 3.6 })[show] ?? 1;
