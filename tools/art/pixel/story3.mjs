// Tranh truyện của Phần 2 (trang 33 tới 41): Hành tinh Mây Trôi và Hành tinh Hải Đăng.
// Dụng cụ vẽ mượn của story.mjs và story2.mjs. Chạy bằng story.mjs, không chạy riêng file này.
import { C, INK, hash } from "../../../js/pixel/px.js";
import { THEMES } from "../../../js/pixel/scene.js";
import { DECOR } from "../../../js/pixel/decorArt.js";
import { CRAG, MOSS } from "../../../js/pixel/landmarkArt.js";
import { beep, cloudlet, granCloud, pip, PUFFS, tica } from "./cast.mjs";
import { GOLD, H, HUES, LIGHT, NIGHT, ORBS, W, arc, blend, curve, dragon, each, glow, land, lay, line, mid, mounts, note, page, puff, put, rays, rim, shadow, sky, spark, spots, stars, step, sun, tint, trail, tufts } from "./story.mjs";
import { arrow, bubble } from "./story2.mjs";

const { cloud, beacon, meadow, night } = THEMES, TAU = Math.PI * 2, VEIL = "#6a4fae"; // VEIL: nét viền tím của mây
const lerp = (a, b, t) => a + (b - a) * t;

/* ================= dụng cụ riêng ================= */
// Đám mây có viền: lưng nhiều búi, bụng phẳng. (x, y) là giữa đáy, w là bề ngang.
const nimbus = (p, x, y, w, cs = PUFFS[0], ink = VEIL, seed = 1) => p.part((q) => {
  const n = Math.max(3, Math.round(w / 13)), lobes = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, r = (w / n) * (0.72 + 0.16 * hash(i, seed)); lobes.push([x - w / 2 + w * t, y - r * 0.72, r]); }
  for (let i = 0; i < n - 1; i++) { const t = (i + 1) / n, r = (w / n) * (0.66 + 0.3 * hash(i, seed + 3)) * (0.7 + 0.5 * Math.sin(t * Math.PI)); lobes.push([x - w / 2 + w * t, y - (w / n) * 0.95, r]); }
  for (const [k, u, v, i] of [[1, 0, 0, 2], [0.88, -0.05, -0.14, 1], [0.54, -0.2, -0.36, 0]]) for (const [a, b, r] of lobes) q.ell(a + r * u, b + r * v, r * k, r * k, cs[i]);
  each(q, 0, y, W, H, (a, b, i) => { q.a[i] = null; });
}, ink);
// Biển mây trải ngang: hàng búi ở mép trên, dưới đậm dần. cs: [sáng, chính, tối].
const floss = (p, y0, cs, r = 9, seed = 1, to = H) => { const top = new Array(W).fill(H); for (let i = -1; i * r * 1.3 < W + r; i++) { const cx = i * r * 1.3 + hash(i, seed) * 5, R = r * (0.8 + 0.5 * hash(i, seed + 2)); for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, cx + R); x++) top[x] = Math.min(top[x], Math.round(y0 + r - Math.sqrt(Math.max(0, R * R - (x + 0.5 - cx) ** 2)))); } each(p, 0, 0, W, to, (x, y, i) => { const d = y - top[x]; if (d < 0) return; p.a[i] = d < 1 ? cs[0] : d < r * 0.5 - (top[(x + 2) % W] - top[x]) ? blend(cs[0], cs[1], 0.4) : blend(cs[1], cs[2], step(d / Math.max(14, to - y0), 5, x, y)); }); return p; };
// Mặt biển: gợn ngang, càng gần càng sẫm. lane: [x giữa, màu] là vệt sáng dưới ngọn đèn hay mặt trời.
const sea = (p, y0, [far, main, deep], lane, seed = 1) => { each(p, 0, y0, W, H, (x, y, i) => { const t = (y - y0) / (H - y0), n = hash(Math.floor((x + hash(y, seed) * 40) / (4 + t * 9)), y * 1.7 + seed); let c = blend(blend(far, main, Math.min(1, t * 2.4)), deep, step(Math.max(0, t - 0.3), 6, x, y)); if (n > 0.86) c = blend(c, "#ffffff", 0.24); else if (n < 0.12) c = blend(c, NIGHT, 0.14); if (lane && Math.abs(x - lane[0]) < 5 + t * 26 && n > 0.36 + t * 0.2) c = blend(c, lane[1], 0.75 - t * 0.3); p.a[i] = y === y0 ? blend(far, "#ffffff", 0.35) : c; }); return p; };
// Thân hải đăng sọc cong. k: chìm vào đêm bao nhiêu, warm: ngả vàng khi đèn sáng.
const STRIPE = [C.coral, C.cream];
const shaft = (p, x, y0, y1, w0, w1, n, k = 0, ink = INK) => p.part((q) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) { const t = (y - y0) / (y1 - y0), w = lerp(w0, w1, t); for (let i = -Math.round(w); i < Math.round(w); i++) { const u = (i + 0.5) / w, c = STRIPE[Math.floor((t - 0.03 * (1 - u * u) + 1) * n) % 2]; q.set(x + i, y, blend(u < -0.42 ? c[0] : u > 0.4 ? c[2] : c[1], NIGHT, k)); } } }, ink);
// Buồng đèn: lan can, kính, mái vòm. (x, y): giữa mặt lan can, w: nửa bề ngang lan can.
const crownOf = (p, x, y, w, lit, k = 0) => {
  const d = (c) => c.map((a) => blend(a, NIGHT, k)), h = w * 0.95;
  if (lit) glow(p, x, y - h * 0.6, w * 4, w * 3.4, GOLD, 1);
  p.part((q) => q.rect(x - w * 0.62, y - h, w * 1.24, h, lit ? C.yellow[0] : d(["", "#5d6aa8", ""])[1])); if (lit) p.ell(x, y - h * 0.5, w * 0.44, h * 0.4, "#ffffff"); else p.ell(x, y - h * 0.46, w * 0.22, h * 0.26, d(C.stone));
  for (const m of [-0.3, 0.3]) p.rect(Math.round(x + m * w), y - h, 1, h, lit ? C.yellow[2] : blend(INK, NIGHT, 0.3));
  p.part((q) => { q.ell(x, y - h, w * 0.8, w * 0.74, d(C.coral)); each(q, 0, Math.ceil(y - h), W, H, (a, b, i) => { q.a[i] = null; }); }).part((q) => q.rect(x - w * 0.9, y - h - 1, w * 1.8, Math.max(2, w * 0.2), d(C.coral))).part((q) => q.ell(x, y - h - w * 0.84, w * 0.17, w * 0.17, d(C.yellow)));
  return p.part((q) => { q.rect(x - w, y, w * 2, Math.max(3, w * 0.34), d(C.stone)); });
};
// Chai thuỷ tinh có tờ giấy cuộn, nghiêng một góc a.
const bottle = (p, x, y, s, a) => { const c = Math.cos(a), n = Math.sin(a), at = ([u, v]) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s], P = (l) => l.map(at); const GLASS = ["#e8fff8", "#a5e6d6", "#5cb9ad"];
  p.part((q) => q.poly(P([[13.4, -2.6], [18, -2.6], [18, 2.6], [13.4, 2.6]]), C.wood));
  p.part((q) => q.poly(P([[-13, -6], [-11, -7.4], [4, -7.4], [8.4, -3.4], [14, -3.4], [14, 3.4], [8.4, 3.4], [4, 7.4], [-11, 7.4], [-13, 6]]), GLASS), "#1f7f78");
  p.part((q) => q.poly(P([[-9.6, -3.4], [4, -3.4], [4, 3.6], [-9.6, 3.6]]), C.cream), C.wood[1]); p.part((q) => q.poly(P([[-4.4, -3.8], [-1.8, -3.8], [-1.8, 4], [-4.4, 4]]), C.red[1]), C.red[2]);
  return p.line(P([[-10, -5.4], [2.4, -5.4]]), Math.max(1, s), "#ffffff"); };
const DOTS = (p, x, y, n, on, gap = 11) => { for (let i = 0; i < n; i++) { const hot = i < on; if (hot) glow(p, x + i * gap, y, 9, 9, C.yellow[0], 0.7); p.part((q) => q.ell(x + i * gap, y, 3.4, 3.4, hot ? C.yellow : [cloud.sky[2], cloud.sky[1], cloud.sky[0]]), hot ? INK : NIGHT); } return p; };
const whoosh = (p, list, c = "#ffffff") => { for (const [x, y, w] of list) line(p, x, y, x + w, y, 1, c); return p; };
const crystal = (p, x, y, s, c, r = 0) => put(p, DECOR.crystal(s, c), x, y, r);

/* ================= trang 33 tới 41 ================= */
export const LIGHTHOUSE = [
  // 33. Tí Tách bay về ôm chiếc chai, Bé Cú mở thư: trong thư vẽ ngọn hải đăng tối và một bạn nhỏ; Rồng Con bật dậy
  () => {
    const p = sky(page(), [NIGHT, night.sky[0], night.sky[1], meadow.sky[0], cloud.sky[1]]);
    stars(p, 190, 1201, 92, 1); for (const [x, y, v] of spots(14, 1211, 70)) spark(p, x, y, v > 0.5 ? 2 : 1, HUES[Math.floor(v * 40) % 4]);
    ORBS[3](p, 190, 18, 8); ORBS[6](p, 14, 26, 6); mounts(p, [[16, 78], [70, 84], [134, 76], [196, 82]], blend(night.sky[2], NIGHT, 0.35), blend(night.sky[1], NIGHT, 0.3), 0.5);
    land(p, (x) => 90 + 3 * Math.sin(x * 0.04 + 1), meadow.grass.map((c) => blend(c, night.sky[0], 0.48)), { deep: 0.9 }); tufts(p, [[92, 100], [120, 96], [10, 97], [194, 100]], blend(meadow.grass[0], night.sky[0], 0.3));
    // Vệt bay cầu vồng từ góc trời xuống.
    trail(p, curve(60, (t) => [214 - 92 * t, 2 + 26 * t ** 1.6, 1 + 3 * t]), [C.violet[1], C.pink[0], "#ffffff"], 1); glow(p, 104, 34, 54, 42, C.teal[0], 0.75);
    mid(p, tica(1.6, "wow", [26, -12], 5), 108, 26); bottle(p, 100, 44, 1.25, -0.2); for (const [x, y] of [[91, 46], [110, 41]]) p.part((q) => q.ell(x, y, 3, 2.6, ["#ffffff", blend(C.blue[0], "#ffffff", 0.5), C.blue[0]]), C.blue[2]);
    for (const [x, y, n] of [[78, 30, 1], [128, 48, 2], [84, 58, 1]]) spark(p, x, y, n);
    // Tờ thư mở rộng trước ngực Bé Cú.
    glow(p, 48, 84, 46, 34, C.yellow[0], 0.5); shadow(p, 46, 107, 17); put(p, pip(1.6, "wow"), 46, 106);
    p.part((q) => q.poly([[28, 81], [45, 84], [64, 81], [65, 103], [46, 106], [27, 103]], [LIGHT, LIGHT, C.cream[1]]), C.wood[2]); p.part((q) => { q.ell(28, 81, 2.6, 2.2, C.cream); q.ell(64, 81, 2.6, 2.2, C.cream); }, C.wood[2]);
    p.poly([[37, 100], [38.4, 89], [42.4, 89], [44, 100]], "#7a78a8").rect(37, 87, 7, 2, NIGHT).rect(39, 84.6, 3, 3, NIGHT).rect(38, 92, 5, 2, "#b9b7d8").rect(38, 96, 6, 2, "#b9b7d8"); p.ell(53, 97, 4, 3.8, C.coral[0]).rect(51, 95, 5, 3, NIGHT).set(52, 96, C.yellow[0]).set(54, 96, C.yellow[0]).rect(53, 91, 1, 2, NIGHT).rect(50, 101, 2, 1, NIGHT).rect(54, 101, 2, 1, NIGHT); line(p, 32, 101, 58, 102, 1, C.blue[0]);
    for (const x of [28, 64]) p.part((q) => q.ell(x, 93, 3, 4, C.violet));
    shadow(p, 164, 107, 15, 0.4); put(p, dragon(1, 1.6, "hop", 4), 164, 98); for (const x of [150, 164, 178]) line(p, x, 101, x, 104, 1, LIGHT);
    return p;
  },
  // 34. Trên bến gỗ, Bà Mây Chậm giữ Rồng Con lại, đám mây êm đang trôi vào đúng chỗ
  () => {
    const p = sky(page(), [cloud.sky[0], cloud.sky[1], cloud.sky[2], cloud.sky[3], cloud.sky[4]], 0, 88);
    sun(p, 170, 58, 12); rays(p, 170, 58, 15, 120, LIGHT, 0.5, 0.2); puff(p, 60, 20, 44, 3, ["#ffffff", "#f8dcf0", "#dcb6ea"]); puff(p, 196, 30, 36, 6, ["#ffffff", "#ffe3e6", "#f3bcd9"]);
    put(p, tint(DECOR.balloon(0.62), cloud.sky[2], 0.3), 196, 48); for (const [x, y, w] of [[120, 78, 40], [196, 80, 50], [156, 74, 26]]) nimbus(p, x, y, w, [LIGHT, "#ffdfe4", "#eab5dc"], "#c98ccb", x);
    floss(p, 78, ["#fff6ee", "#f7cfe4", "#b99be6"], 8, 3); floss(p, 94, ["#ffffff", "#e6d6fb", "#8f7bdc"], 10, 7);
    // Mây khách trôi vào mép bến.
    whoosh(p, [[182, 82, 24], [188, 88, 18], [178, 95, 28]], LIGHT); nimbus(p, 146, 104, 62, PUFFS[0], VEIL, 5); for (const m of [-1, 1]) { line(p, 144 + m * 7 - 2, 93, 144 + m * 7, 91, 1, INK); line(p, 144 + m * 7, 91, 144 + m * 7 + 2, 93, 1, INK); p.ell(144 + m * 13, 96, 2.6, 1.4, C.pink[1]); } line(p, 142, 96, 146, 96, 1, C.pink[2]);
    // Bến gỗ, dây cờ, ba nhịp chờ.
    for (const x of [20, 62, 100]) p.part((q) => q.rect(x - 3, 88, 6, 26, C.wood)); p.part((q) => q.rect(-4, 84, 114, 9, (u, v, x, y) => (y < 86 ? C.wood[0] : y > 90 ? C.wood[2] : x % 12 === 0 ? C.wood[2] : C.wood[1])));
    p.part((q) => q.rect(4, 26, 4, 60, C.wood)); p.line(curve(20, (t) => [7 + 80 * t, 30 + 9 * Math.sin(t * Math.PI) - 9 * t]), 1, C.wood[2]); for (let i = 0; i < 6; i++) { const x = 9 + i * 13, y = 31 + 9 * Math.sin((i + 0.5) / 6 * Math.PI) - i * 1.5; p.part((q) => q.poly([[x, y], [x + 9, y + 0.6], [x + 4.4, y + 9]], [C.coral, C.yellow, C.teal, C.pink][i % 4][1])); }
    put(p, granCloud(1.3, "wow", 9), 44, 86, 24); put(p, dragon(3, 1.45, "hop", 2), 94, 84, 15);
    p.part((q) => { q.line([[70, 70], [79, 68]], 5, PUFFS[0][1]); q.ell(80, 68, 4.4, 4.2, PUFFS[0]); });
    DOTS(p, 118, 18, 3, 2, 14); return p;
  },
  // 35. Bé Cú gật đầu tới rơi cả sách; bước là một nhịp, quay cũng một nhịp; bàn chân và đám mây gặp nhau vừa khít
  () => {
    const p = sky(page(), [cloud.sky[1], cloud.sky[2], cloud.sky[3], cloud.sky[4]], 0, 92);
    puff(p, 88, 44, 34, 2, ["#ffffff", "#ffe6ea", "#f2bcd8"]); puff(p, 196, 56, 40, 5, ["#ffffff", "#ffe6ea", "#f2bcd8"]); floss(p, 84, [LIGHT, "#fbd3e2", "#c3a0e8"], 9, 5);
    // Bé Cú to ở phía trước, vệt cong theo cái gật đầu.
    glow(p, 44, 50, 56, 50, LIGHT, 0.6); nimbus(p, 42, 116, 92, PUFFS[0], VEIL, 9); put(p, pip(2.1, "happy"), 44, 100);
    for (const m of [-1, 1]) for (const [r, k] of [[42, 1], [47, 0.7]]) for (const o of [0, 0.7]) arc(p, 44, 62, r + o, m > 0 ? -0.75 : Math.PI + 0.25, m > 0 ? -0.25 : Math.PI + 0.75, C.violet[1], k);
    p.part((q) => { q.poly([[70, 90], [92, 82], [98, 94], [76, 102]], C.blue); }).part((q) => q.poly([[73, 91], [91, 84.6], [93, 88], [75, 95]], LIGHT), C.wood[2]); line(p, 76, 97, 96, 90, 1, C.yellow[1]); for (const [x, y] of [[74, 80], [82, 77], [90, 75]]) line(p, x, y, x, y + 4, 1, C.violet[1]);
    // Hai bong bóng: đi thẳng một nhịp, quay một nhịp.
    for (const [x, turn] of [[112, 0], [160, 1]]) { bubble(p, x, 17, 21, 12.6, x + (turn ? -6 : 12), 38); DOTS(p, x + 10, 17, 1, 1); if (turn) arrow(p, [[x - 9, 22], [x - 9, 13], [x - 3, 11], [x + 1, 15]], 2.6, C.green); else arrow(p, [[x - 14, 17], [x - 2, 17]], 3, C.coral); }
    // Bàn chân vừa chạm mây.
    for (const [x, y, w, h] of [[118, 98, 32, 1], [198, 84, 34, 2]]) nimbus(p, x, y, w, PUFFS[h], VEIL, x); glow(p, 158, 90, 40, 22, C.yellow[0], 1); nimbus(p, 158, 100, 44, PUFFS[0], VEIL, 4);
    for (const r of [17, 23]) arc(p, 158, 90, r + 4, 0, TAU, "#ffffff", 0.9, 0.34); put(p, dragon(3, 1.3, "hop", 9), 156, 90);
    for (const [x, y, n] of [[134, 84, 2], [182, 80, 2], [140, 74, 1], [176, 70, 1]]) spark(p, x, y, n); note(p, 78, 12, C.yellow[1]); note(p, 98, 58, C.pink[1], true); return p;
  },
  // 36. Sương dày đặc, Rồng Con đứng yên nín thở; xa tít một đốm vàng nhấp nháy
  () => {
    const p = sky(page(), ["#5d5c94", "#7d7bb2", "#a5a0cc", "#c8bfe0", "#b4a9d6"]), L = [160, 36], fog = "#b9b2da";
    // Bóng ngọn hải đăng gần như tan trong sương.
    p.poly([[155, 88], [157, 44], [164, 44], [166, 88]], "#7f79b2").rect(153, 42, 15, 2, "#7a74ac").rect(157, 34, 7, 8, "#7a74ac").poly([[155, 34], [160.5, 28], [166, 34]], "#7a74ac");
    each(p, 130, 58, 200, 92, (x, y, i) => { const k = (y - 58) / 34; p.a[i] = blend(p.a[i], fog, step(k, 8, x, y)); });
    for (const [r, k] of [[16, 0.5], [27, 0.32], [40, 0.18]]) for (const o of [0, 0.7]) arc(p, ...L, r + o, 0, TAU, C.yellow[0], k * 1.3, 1, 4);
    glow(p, ...L, 62, 48, [C.yellow[1], C.yellow[0]], 0.8, 1.3); glow(p, ...L, 16, 15, "#ffffff", 0.9); p.ell(L[0] + 0.5, L[1] + 0.5, 4, 4, "#ffffff"); spark(p, ...L, 8, "#fffbe0"); 
    // Từng dải sương trôi ngang, dải gần sáng hơn.
    const bands = (y0, y1, c, k, seed) => each(p, 0, y0, W, y1, (x, y, i) => { const n = hash(Math.floor((x + y * 7) / 34), Math.floor(y / 5) + seed), e = Math.sin(((y - y0) / (y1 - y0)) * Math.PI) * (0.55 + 0.45 * Math.sin(x * 0.03 + seed + y * 0.12)); p.a[i] = blend(p.a[i], c, step(Math.max(0, k * e + (n - 0.5) * 0.06), 9, x, y)); });
    bands(56, 84, "#d9d2ee", 0.7, 3); for (const [x, y, w] of [[130, 82, 40], [196, 90, 46]]) nimbus(p, x, y, w, ["#d3cbea", "#bdb4de", "#a39ace"], "#9d94ca", x); bands(66, 104, "#e4def4", 0.8, 8);
    // Rồng Con và Tí Tách nhìn từ sau lưng, ngả màu sương.
    nimbus(p, 52, 114, 108, ["#e6e0f6", "#c5bbe6", "#8f86c4"], "#5a5290", 2); put(p, rim(tint(dragon(0, 2.1), "#7d77b4", 0.26), "#ffe9a8", 1, -1, 0.75), 50, 104, 20); mid(p, rim(tint(tica(1.35, "wow", [-20, -10], -5), "#a49cd4", 0.2), "#ffe9a8", 1, -1, 0.6), 100, 58);
    bands(96, 118, "#eee9fa", 0.75, 5); for (const [x, y] of [[119, 52], [123, 50], [127, 49]]) p.rect(x, y, 2, 2, "#f4f0fd"); return p;
  },
  // 37. Bà Mây Chậm gom lũ mây con thành chiếc phà trắng, cả nhóm nhắm hướng ngọn hải đăng
  () => {
    const p = sky(page(), [cloud.sky[0], cloud.sky[1], cloud.sky[2], beacon.sky[3], beacon.sky[4]], 0, 90);
    stars(p, 30, 1301, 34, 0.7); sun(p, 186, 74, 9); wisp(p); mounts(p, [[186, 71, 0.4]], "#b98ac4", "#9a72b8", 0.4, 90);
    // Hải đăng xa ở chân trời, đang tắt.
    p.poly([[182, 74], [183.4, 50], [188.6, 50], [190, 74]], "#8468ae").rect(183, 55, 6, 4, "#a98ac8").rect(183, 64, 7, 4, "#a98ac8").rect(181, 48, 10, 2, "#6b5296").rect(183, 42, 6, 6, "#6b5296").poly([[181, 42], [186, 37], [191, 42]], "#6b5296");
    floss(p, 80, [LIGHT, "#fbcfdc", "#c99be0"], 7, 4); floss(p, 95, ["#ffffff", "#dcc6f6", "#8a74d8"], 10, 9);
    // Thân phà là cả đàn mây con nắm tay nhau.
    whoosh(p, [[2, 88, 14], [0, 95, 10], [4, 101, 12]]); for (const [x, w, h] of [[38, 44, 0], [128, 46, 0], [84, 66, 0]]) nimbus(p, x, 104, w, PUFFS[h], VEIL, x + 2); p.part((q) => q.poly([[16, 82], [152, 82], [146, 91], [22, 91]], (u, v, x) => (v < -0.4 ? C.wood[0] : v > 0.4 ? C.wood[2] : x % 13 === 0 ? C.wood[2] : C.wood[1])));
    [[30, 1, "cheer"], [54, 3, "happy"], [80, 2, "cheer"], [106, 1, "happy"], [132, 0, "cheer"]].forEach(([x, h, m], i) => put(p, cloudlet(1.05, m, h), x, 106 + (i % 2) * 2));
    // Cột buồm, cánh buồm sọc, dây cờ.
    p.part((q) => q.rect(83, 4, 4, 80, C.wood)); p.part((q) => q.poly([[88, 12], [126, 18], [122, 48], [88, 46]], (u, v) => (Math.floor((v + 1) * 2.6) % 2 ? C.pink[0] : LIGHT))); p.part((q) => q.poly([[87, 3], [98, 6], [87, 9.6]], C.coral)); for (let i = 0; i < 5; i++) { const x = 28 + i * 11, y = 54 - i * 9.4 + 5 * Math.sin(((i + 0.5) / 5) * Math.PI); p.part((q) => q.poly([[x, y], [x + 7, y - 4], [x + 6, y + 5]], [C.coral, C.yellow, C.teal, C.pink][i % 4][1])); }
    put(p, granCloud(1.2, "cheer"), 46, 84, 22); put(p, pip(0.95, "cheer"), 102, 83, 9); put(p, dragon(3, 1.3, "cast", 5), 128, 84, 12); mid(p, tica(0.95, "happy", [-22, 8], -4), 160, 30);
    for (const [x, y, n] of [[70, 20, 1], [20, 24, 1], [150, 56, 1]]) spark(p, x, y, n); return p;
  },
  // 38. Dưới chân tháp tối om, Bíp bé xíu ngồi bó gối, hai mắt sáng lên khi Rồng Con cúi xuống
  () => {
    const p = sky(page(), [NIGHT, beacon.sky[0], beacon.sky[1], blend(beacon.sky[2], beacon.sky[1], 0.4)], 0, 84), dim = (cs, k) => cs.map((c) => blend(c, NIGHT, k));
    stars(p, 60, 1351, 70, 0.8); sea(p, 74, [blend(beacon.sky[2], NIGHT, 0.2), blend(beacon.sky[1], NIGHT, 0.1), beacon.sky[0]], null, 3);
    land(p, (x) => 88 + 3 * Math.sin(x * 0.05) - 7 * Math.exp(-(((x - 150) / 70) ** 2)), dim(MOSS, 0.42), { deep: 0.9 });
    // Tháp khổng lồ choán nửa phải, cửa đóng im.
    shaft(p, 156, -30, 90, 40, 52, 3.4, 0.5); p.part((q) => { q.ell(168, 48, 19, 20, dim(C.stone, 0.4)); q.rect(149, 48, 38, 40, dim(C.stone, 0.4)[1]); }); p.part((q) => { q.ell(168, 50, 14, 16, dim(C.teal, 0.42)); q.rect(154, 50, 28, 38, (u) => dim(C.teal, 0.42)[u < -0.5 ? 0 : u > 0.4 ? 2 : 1]); }); for (const x of [163, 172]) line(p, x, 38, x, 87, 1, blend(C.teal[2], NIGHT, 0.6)); p.part((q) => q.ell(177, 66, 2, 2, dim(C.yellow, 0.3)));
    p.part((q) => { q.rect(100, 86, 100, 6, dim(C.stone, 0.32)); q.rect(94, 91, 112, 7, dim(C.stone, 0.42)); });
    // Nút giữ cửa cạnh tháp.
    p.part((q) => q.rect(192, 56, 10, 12, dim(C.wood, 0.2))); p.part((q) => q.ell(197, 62, 3, 3, dim(C.coral, 0.1)));
    // Bíp: đầu gối co, hai tay ôm, mắt sáng vàng.
    glow(p, 126, 70, 58, 44, [C.coral[0], C.yellow[0]], 0.95, 1.2); shadow(p, 126, 91, 18, 0.5); put(p, rim(beep(1.35, "ask", 1), C.yellow[0], -1, 0, 0.5), 126, 91); p.part((q) => { for (const k of [-1, 1]) q.ell(118 + k * 6, 86, 5, 5.4, C.cream); }).part((q) => { q.line([[131, 80], [124, 85], [115, 86]], 4, C.teal[1]); q.ell(114, 86, 3, 2.6, C.teal); });
    put(p, rim(dragon(3, 1.8, "cast", 4), C.yellow[0], 1, 0, 0.7), 54, 108, 22);
    for (const [x, y] of [[94, 46], [98, 40], [104, 36]]) p.rect(x, y, 2, 2, LIGHT); for (const [x, y, n] of [[142, 44, 1], [108, 56, 1], [88, 62, 1]]) spark(p, x, y, n, C.yellow[0]); 
    p.part((q) => { q.ell(2, 112, 16, 10, dim(MOSS, 0.5)); q.ell(98, 114, 14, 8, dim(CRAG, 0.4)); }); return p;
  },
  // 39. Cả hai cùng chạy một lúc: Rồng Con nhặt bên trái, Bíp nhặt bên phải, tháp vẫn tối ở giữa
  () => {
    const p = sky(page(), [beacon.sky[1], beacon.sky[2], beacon.sky[3], beacon.sky[4]], 0, 66), T = 104;
    sun(p, 150, 50, 9); puff(p, 176, 22, 44, 3, [LIGHT, "#ffd6b4", "#f0a48e"]); puff(p, 22, 20, 34, 6, [LIGHT, "#ffd6b4", "#f0a48e"]); sea(p, 56, ["#ffcf9c", "#5cbcb8", "#2a8ea2"], [150, "#fff0b8"], 5);
    // Đảo tròn nhìn hơi từ trên xuống, rìa đá.
    for (let d = 9; d >= 0; d--) p.ell(T, 84 + d, 101, 27, d > 7 ? "#d9fff4" : d > 5 ? CRAG[2] : CRAG[1]); each(p, 0, 80, W, H, (x, y, i) => { if (p.a[i] === CRAG[1] && hash(x >> 1, y >> 2) > 0.8) p.a[i] = CRAG[0]; });
    p.ell(T, 83, 101, 27, (u, v, x, y) => { const d = Math.hypot(u, v), n = hash(x * 1.3, y * 2.1); return d > 0.965 ? MOSS[0] : n > 0.97 ? MOSS[0] : n < 0.035 ? MOSS[2] : blend(MOSS[1], MOSS[2], step(Math.max(0, v * 0.5), 4, x, y)); });
    shaft(p, T, 22, 74, 9, 14, 3.6, 0.1); crownOf(p, T, 19, 11, false, 0.1); p.part((q) => { q.ell(T, 66, 5, 5, C.teal); q.rect(T - 5, 66, 10, 9, C.teal); }); shadow(p, T, 76, 22, 0.25);
    // Vạch chia đôi đảo bằng đá nhỏ, mỗi bên một việc.
    for (const y of [82, 90, 99]) p.part((q) => q.ell(T, y, 3 + (y - 80) * 0.06, 1.8, C.cream), C.wood[2]);
    for (const [x, y, s, c] of [[18, 82, 0.5, C.teal], [34, 72, 0.4, C.pink], [88, 106, 0.6, C.violet], [190, 82, 0.5, C.pink], [172, 70, 0.4, C.teal], [120, 106, 0.6, C.teal]]) { glow(p, x, y - 6, 14, 12, c[0], 0.7); crystal(p, x, y, s, c, 7 * s + 2); }
    // Tinh thể ôm đầy tay, vệt chạy ngược hướng nhau.
    whoosh(p, [[74, 68, 10], [78, 74, 9], [74, 94, 9]], LIGHT); whoosh(p, [[124, 70, 10], [122, 77, 12], [126, 94, 9]], LIGHT);
    put(p, dragon(1, 1.45, "hop", 3), 52, 98, 17); for (const [x, y, s, c] of [[34, 78, 0.44, C.pink], [40, 76, 0.5, C.teal], [37, 82, 0.4, C.violet]]) put(p, DECOR.gem(s * 1.5), x, y); 
    put(p, beep(1.35, "happy", 3, true), 158, 98, 16); for (const [x, y] of [[170, 80], [177, 82], [173, 86]]) put(p, DECOR.gem(0.68), x, y);
    for (const [x, y, n] of [[26, 66, 2], [186, 64, 2], [30, 90, 1], [184, 92, 1]]) spark(p, x, y, n); return p;
  },
  // 40. Lòng tháp cắt dọc: Rồng Con đứng chờ bên cửa mở, Bíp giữ nút ở tầng trên, cầu thang lên tới buồng đèn
  () => {
    const p = page(), wall = ["#8d6a86", "#755273", "#5a3d61"], warm = [C.coral[0], C.yellow[0]];
    each(p, 0, 0, W, H, (x, y, i) => { const row = Math.floor(y / 6), e = (x + (row % 2) * 7) % 14, n = hash(Math.floor((x + (row % 2) * 7) / 14), row); p.a[i] = y % 6 === 0 || e === 0 ? wall[2] : n > 0.82 ? wall[0] : n < 0.2 ? blend(wall[1], wall[2], 0.5) : wall[1]; });
    // Hai vách tháp sọc ở mép tranh.
    for (const m of [0, 1]) p.part((q) => q.rect(m ? 194 : -2, -2, 16, 118, (u, v, x, y) => STRIPE[Math.floor((y + 8) / 22) % 2][m ? 2 : 0]));
    // Cửa sổ tròn nhìn ra trời đêm.
    for (const [x, y] of [[34, 22], [182, 84]]) { p.part((q) => q.ell(x, y, 9, 9, C.wood)); p.ell(x, y, 6.6, 6.6, NIGHT); for (const [a, b] of [[-3, -2], [2, 1], [0, 4], [3, -4]]) p.set(x + a, y + b, LIGHT); }
    const floor = (y, x0, x1) => p.part((q) => q.rect(x0, y, x1 - x0, 6, (u, v, x, b) => (b < y + 2 ? C.wood[0] : b > y + 4 ? C.wood[2] : x % 15 === 0 ? C.wood[2] : C.wood[1]))), stairs = (x, y, n, m) => { for (let i = 0; i < n; i++) p.part((q) => q.rect(x + i * m * 7 - (m < 0 ? 7 : 0), y - i * 6.6 - 6.6, 8, 5, [C.stone[0], C.stone[1], C.stone[2]])); };
    glow(p, 60, 86, 80, 44, warm, 0.6); glow(p, 146, 34, 84, 46, warm, 0.8);
    floor(106, 12, 196); floor(56, 60, 196); floor(4, 12, 126); stairs(20, 106, 7, 1); stairs(186, 56, 8, -1);
    // Cửa sập: cửa dưới đã kéo lên, cửa trên còn đóng.
    const gate = (x, y, h, open) => { p.part((q) => { q.rect(x - 3, y - h - 5, 22, 5, C.stone); q.rect(x - 3, y - h, 4, h, C.stone); q.rect(x + 15, y - h, 4, h, C.stone); }); if (!open) p.part((q) => q.rect(x + 1, y - h, 14, h, (u) => C.teal[u < -0.4 ? 0 : u > 0.4 ? 2 : 1])); else p.part((q) => q.rect(x + 1, y - h - 1, 14, 6, C.teal)); };
    gate(150, 106, 38, true); gate(132, 56, 38, false); glow(p, 158, 90, 22, 26, C.yellow[0], 0.7);
    // Bíp đứng trên nút, dây sáng chạy từ nút xuống cửa.
    p.part((q) => q.rect(88, 53, 24, 3, C.coral)); glow(p, 100, 52, 28, 12, C.yellow[0], 1); for (const [a, b, c, d] of [[100, 62, 100, 64], [100, 64, 158, 64], [158, 64, 158, 62]]) line(p, a, b, c, d, 1, C.yellow[0]); p.part((q) => q.rect(156, 60, 5, 4, C.yellow));
    put(p, beep(1.2, "happy", 2, true), 100, 53); shadow(p, 118, 105, 13); put(p, rim(dragon(3, 1.02, "cheer", 1), C.yellow[0], 1, -1, 0.5), 118, 106);
    // Đèn bão treo và mũi tên chờ nhau.
    for (const [x, y] of [[72, 20], [86, 76]]) { line(p, x, y - 10, x, y - 4, 1, INK); glow(p, x, y, 22, 20, C.yellow[0], 0.8); p.part((q) => q.ell(x, y, 3.4, 4, C.yellow)).part((q) => q.rect(x - 3, y - 5, 7, 2, C.coral)); }
    for (const [x, y, n] of [[80, 34, 1], [122, 30, 1], [142, 78, 1]]) spark(p, x, y, n, LIGHT); return p;
  },
  // 41. Đèn sáng: luồng vàng quét ngang trời đêm, sao khắp nơi nhấp nháy đáp lại, hai bạn nắm tay trên ban công
  () => {
    const p = sky(page(), [NIGHT, "#1b1c56", beacon.sky[0], beacon.sky[1], blend(beacon.sky[2], NIGHT, 0.15)], 0, 88), L = [26, 29];
    stars(p, 170, 1401, 84, 1); ORBS[0](p, 80, 8, 4); ORBS[1](p, 166, 82, 4); ORBS[5](p, 116, 78, 3); sea(p, 88, [blend(beacon.sky[2], NIGHT, 0.1), beacon.sky[1], beacon.sky[0]], null, 7);
    // Luồng sáng: lõi trắng, thân vàng, rìa ngả hồng.
    each(p, L[0], 0, W, H, (x, y, i) => { const t = (x - L[0]) / (W - L[0]), c = L[1] - 2 * t, w = 4 + 27 * t, d = Math.abs(y - c) / w; if (d < 1) p.a[i] = lay(p.a[i], [C.coral[0], C.yellow[0]], step(Math.min(1, (1 - d ** 2.4) * (1.15 - 0.42 * t)), 10, x, y)); if (d < 0.45) p.a[i] = blend(p.a[i], "#fffbe0", step((0.45 - d) * 2.2 * (1 - 0.55 * t), 6, x, y)); });
    each(p, 60, 88, W, H, (x, y, i) => { const n = hash(Math.floor((x + hash(y, 3) * 30) / 9), y); if (n > 0.55 && Math.abs(x - 140) < 66) p.a[i] = blend(p.a[i], C.yellow[0], 0.5); });
    // Sao to đáp lại, ngôi nào cũng có quầng.
    for (const [x, y, n, h] of [[58, 9, 3, 1], [98, 6, 2, 2], [140, 5, 3, 3], [196, 8, 3, 2], [118, 62, 4, 2], [150, 72, 3, 0], [182, 78, 3, 3], [196, 62, 2, 1], [6, 40, 2, 2], [170, 64, 2, 1], [134, 82, 2, 1]]) { glow(p, x, y, n * 4, n * 4, HUES[h], 0.8); spark(p, x, y, n, HUES[h]); p.set(x, y, "#ffffff"); }
    // Hòn đảo nhỏ, tháp sáng bừng, hai bạn đứng trên ban công nhìn theo.
    p.part((q) => q.ell(36, 114, 58, 14, blendAll(CRAG, 0.3))); p.ell(36, 104, 44, 3, blend(MOSS[1], NIGHT, 0.2)); shaft(p, L[0], 42, 108, 13, 19, 3.1, 0.1); crownOf(p, L[0], 37, 16, true); glow(p, ...L, 24, 20, "#ffffff", 0.7); spark(p, ...L, 7, "#ffffff");
    for (const [a, b] of [[44, 98], [60, 96]]) p.part((q) => q.line([[a - 8, b], [a + 10, 82]], 3, blend(C.wood[1], NIGHT, 0.2))); p.part((q) => q.rect(2, 80, 100, 6, C.stone)); for (let x = 5; x < 100; x += 6) p.rect(x, 81, 2, 4, C.stone[2]);
    put(p, rim(dragon(3, 1.02, "cheer", 1), C.yellow[0], 1, -1, 0.6), 60, 80); put(p, rim(beep(0.92, "happy", 1, true), C.yellow[0], 0, -1, 0.6), 81, 80); p.part((q) => q.ell(71, 68, 2.6, 2.4, C.teal));
    mid(p, tica(0.95, "cheer", [-20, 10], -5), 152, 28); return p;
  },
];
function wisp(p) { for (const [x, y, w] of [[60, 34, 60], [140, 18, 50], [120, 62, 70]]) { line(p, x - w / 2, y, x + w / 2, y, 1, LIGHT); line(p, x - w / 3, y + 1, x + w / 2.4, y + 1, 1, "#f3b6d6"); } return p; }
function blendAll(cs, k) { return cs.map((c) => blend(c, NIGHT, k)); }
