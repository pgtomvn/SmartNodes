// js/stage.js - trang vỏ cho điện thoại và máy tính bảng: giữ trang chơi trong một khung vừa khít màn hình.
// Trang vỏ sống suốt buổi chơi, nên quyền camera, âm thanh và toàn màn hình không mất đi mỗi lần đổi trang.
import "./fullscreen.js";
import { setLanguage } from "./i18n.js";
import { fitStage } from "./stageSize.js";

const frame = document.getElementById("stage"), wanted = decodeURI(location.hash.slice(1));

function fit() {
  const { width, height, scale, turn } = fitStage(innerWidth, innerHeight);
  window.stageScale = scale; // js/stageSize.js trong khung đọc số này
  Object.assign(frame.style, { width: `${width}px`, height: `${height}px`, transform: `scale(${scale})` });
  document.body.classList.toggle("turned", turn);
}
fit();
addEventListener("resize", fit);

frame.addEventListener("load", () => {
  const { location: at, document: page } = frame.contentWindow;
  if (at.protocol === "about:") return;
  history.replaceState(null, "", at.href); // tải lại thì vẫn ở đúng chỗ đang chơi
  document.title = page.title;
  frame.contentWindow.focus();
});
frame.src = /^(index|map|code)\.html([?#]|$)/.test(wanted) ? wanted : "index.html"; // chỉ mở trang của game
// Đổi ngôn ngữ trong khung thì lời nhắc xoay máy cũng đổi theo.
addEventListener("storage", (e) => { if (e.key === "smartnodes_lang" && e.newValue) setLanguage(e.newValue); });

// Trang vỏ lúc nào cũng nghe chạm. Thiếu dòng này thì Chrome đôi khi ngừng gửi cú chạm vào trang mới mở trong khung.
addEventListener("touchstart", () => {}, { passive: false });

// Chơi bằng tay trước camera thì không chạm màn hình, nên phải xin máy đừng tự tắt màn hình.
const stayAwake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").catch(() => {}); };
document.addEventListener("visibilitychange", stayAwake);
stayAwake();
