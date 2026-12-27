// js/pixel/beep.js
// Bíp, bạn rô-bốt nhỏ gác hải đăng: thân viên thuốc màu kem, mặt màn hình, hai mắt vàng, ăng-ten có quả cầu san hô.
import { C, INK, Px, cached, mix } from "./px.js";

const NIGHT = ["#3d5aa8", "#24387c", "#182658"], GLOW = ["#fff6c4", "#ffd75c", "#f0a83c"];
export const MOODS = ["open", "blink", "happy", "ask"];

// view: 0 nhìn từ sau, 1 quay trái, 2 nhìn thẳng, 3 quay phải. mood: một tên trong MOODS. lit: quả cầu ăng-ten đang sáng.
export function beepArt(s = 1, view = 2, mood = "open", lit = false) {
  const p = new Px(26 * s + 2, 33 * s + 2), x = p.w / 2, y = p.h - 1, side = view === 1 ? -1 : view === 3 ? 1 : 0, one = Math.max(1, Math.round(s));
  const E = (q, a, b, rx, ry, c) => q.ell(x + a * s, y - b * s, rx * s, ry * s, c), B = (q, a, b, w, h, c) => q.rect(Math.round(x + a * s), Math.round(y - b * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c);
  // Ăng-ten và quả cầu.
  p.part((q) => B(q, -0.8 - side, 28, 1.6, 5, C.stone[1]));
  p.part((q) => E(q, -side, 29.4, 2.6, 2.6, lit ? GLOW : C.coral));
  if (lit) B(p, -side - 1.2, 30.8, 1.2, 1.2, "#ffffff");
  // Hai bánh xe thấp.
  p.part((q) => { if (side) { E(q, -4.2, 3, 3.4, 3, C.ink); E(q, 4.2, 3, 3.4, 3, C.ink); } else { B(q, -8, 5.6, 4.4, 5.4, C.ink[0]); B(q, 3.6, 5.6, 4.4, 5.4, C.ink[0]); } });
  if (side) for (const k of [-4.2, 4.2]) E(p, k, 3, 1.3, 1.2, C.yellow[1]);
  // Thân.
  p.part((q) => { E(q, 0, 9.6, 8.6, 7, C.cream); B(q, -8.6, 15, 17.2, 5.6, C.cream[1]); E(q, 0, 16.4, 9.6, 8.6, C.cream); });
  p.part((q) => { for (let j = 0; j < Math.round(3 * s); j++) for (let i = -Math.round(8 * s); i <= Math.round(8 * s); i++) { const a = Math.round(x + i), b = Math.round(y - 8 * s + j); if (p.get(a, b) && p.get(a, b) !== INK) q.set(a, b, i < -3 * s ? C.teal[0] : i > 4 * s ? C.teal[2] : C.teal[1]); } }, null);
  // Mặt màn hình; nhìn từ sau thì là nắp máy có hai đinh tán.
  if (view === 0) { p.part((q) => E(q, 0, 16.8, 5.4, 4.2, C.cream[2]), mix(C.cream[2], INK, 0.35)); for (const k of [-3, 3]) B(p, k - 0.5, 17.4, one / s, one / s, C.wood[2]); }
  else {
    const m = side * 3.2, w = side ? 5.6 : 7.4;
    p.part((q) => E(q, m, 16.6, w, 5.6, NIGHT));
    for (const k of side ? [-0.2 + side * 1.6, side * 4.6] : [-3, 3]) {
      const a = side ? k : k, h = mood === "ask" ? 3.4 : 3;
      if (mood === "happy") p.line([[x + (a - 1.4) * s, y - 16 * s], [x + a * s, y - 17.8 * s], [x + (a + 1.4) * s, y - 16 * s]], one, GLOW[1]);
      else if (mood === "blink") B(p, a - 1.4, 16.8, 2.8, 1, GLOW[1]);
      else { B(p, a - 1.1, 18.4, 2.2, h, GLOW[1]); B(p, a - 1.1, 18.4, 1, 1, "#ffffff"); }
    }
    if (mood === "ask") E(p, m + side * 0.6, 13.2, 0.9, 0.8, GLOW[1]); else p.line([[x + (m - 1.4) * s, y - 14 * s], [x + m * s, y - 13.2 * s], [x + (m + 1.4) * s, y - 14 * s]], one, GLOW[1]);
    for (const k of side ? [side * 8 - side * 9.4] : [-7.6, 7.6]) if (!side) E(p, k, 12.4, 1.2, 0.8, C.pink[1]);
  }
  // Tay.
  const up = mood === "happy";
  p.part((q) => { for (const k of side ? [-side * 1.6] : [-1, 1]) { if (side) E(q, k, up ? 12.6 : 9.6, 2, 3, C.teal); else E(q, k * 10, up ? 15.4 : 10.6, 2, 3.2, C.teal); } });
  return p;
}
export const beep = cached(beepArt);
