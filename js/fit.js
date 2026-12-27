// js/fit.js - chạy ngay đầu mỗi trang chơi, trước mọi thứ khác (không phải module để kịp chạy trước khi trang hiện ra).
// Máy cảm ứng: mở trang trong stage.html, nơi co giãn cả trang cho vừa màn hình. Đã ở trong khung của game rồi thì thôi.
(() => {
  let inside = false;
  try { inside = parent !== window && parent.location.origin === location.origin; } catch { /* itch.io: trang ngoài thuộc nơi khác */ }
  if (inside || !matchMedia("(pointer: coarse)").matches) return;
  document.documentElement.style.visibility = "hidden"; // đừng loé trang chưa co giãn
  location.replace(`stage.html#${location.pathname.split("/").pop() || "index.html"}${location.search}${location.hash}`);
})();
