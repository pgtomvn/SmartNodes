// js/pixel/glove.js
// Bàn tay ảo đeo găng trắng, dùng để chỉ cách chơi. Đầu ngón trỏ và ngón cái chạm nhau ở TIP.
import { C, Px, cached } from "./px.js";

export const TIP = [7, 8];
export const glove = cached((closed) => {
  const p = new Px(34, 34), tip = closed ? [7, 8] : [9, 4], thumb = closed ? [8, 10] : [4, 16];
  p.part((q) => q.poly([[21, 27], [28, 20], [33, 25], [26, 32]], C.coral)); // cổ găng
  p.part((q) => { q.ell(24, 11.5, 3.6, 3.4, C.white); q.ell(27.6, 15, 3.4, 3.4, C.white); q.ell(28.6, 19, 3.2, 3, C.white); }); // ba ngón còn lại nắm hờ
  p.part((q) => { q.ell(21, 19.5, 7.4, 7, C.white); q.line([[18.5, 16], [closed ? 14 : 15, closed ? 7.5 : 8], tip], 4.2, C.white[1]); });
  p.part((q) => { q.line([[18, 23], [closed ? 11 : 9.5, closed ? 18 : 20.5], thumb], 4, C.white[1]); q.ell(19.5, 21.5, 5, 4.4, C.white[1]); });
  return p.line([[21, 15], [24.5, 19]], 1, C.white[2]);
});
