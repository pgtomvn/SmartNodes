// js/cameraGate.js
// Không có camera thì chưa chơi được. Lớp phủ này chặn trang cho tới khi nhận tay sẵn sàng.
import { HandCursor } from "./handCursor.js";
import { setText, translatePage } from "./i18n.js";
import { explainCameraError } from "./cameraErrors.js";
import { arrive } from "./iris.js";
import { askConsent, hasConsent } from "./policy.js";

// auto: thử bật ngay khi vào trang. onLost: gọi khi camera ngừng giữa chừng.
// Promise hoàn tất ở lần bật thành công đầu tiên; các lần nối lại sau đó tự đóng lớp phủ.
export function requireCamera({ auto = false, onLost, hand = {} } = {}) {
  const gate = document.createElement("div");
  gate.className = "camera-gate show";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-live", "polite");
  gate.innerHTML = `
    <button class="tool lang-switch" type="button"><img class="icon" src="assets/ui/globe.svg" alt=""><span data-lang-name="full"></span></button>
    <div class="gate-hand"><img class="icon" src="assets/ui/hand.svg" alt=""><img class="icon" src="assets/ui/pinch.svg" alt=""></div>
    <h2 id="gate-title"></h2>
    <p id="gate-help"></p>
    <button id="camera-start" class="cta" type="button"><img class="icon" src="assets/ui/play.svg" alt=""><span></span></button>`;
  document.body.appendChild(gate);
  translatePage();
  const [title, help, button] = ["#gate-title", "#gate-help", "#camera-start"].map((s) => gate.querySelector(s));

  const show = (t, h, label) => {
    setText(title, t);
    setText(help, h);
    setText(button.lastElementChild, label || "");
    button.hidden = !label;
    gate.classList.toggle("busy", !label);
    gate.classList.add("show");
  };
  const fail = (error) => { arrive(); const m = explainCameraError(error); show(m.title, m.help, "gate.retry"); };

  return new Promise((ready) => {
    const begin = async () => {
      show("gate.busy", "gate.busy.help");
      const slow = setTimeout(arrive, 6000); // vòng tròn chuyển cảnh che lúc chờ, nhưng đừng che mãi: có thể trình duyệt đang hỏi
      try {
        await HandCursor.start({ ...hand, onLost: (e) => { fail(e); onLost?.(); } });
        gate.classList.remove("show");
        arrive();
        ready();
      } catch (e) {
        console.warn("Chưa bật được camera:", e);
        fail(e);
      } finally { clearTimeout(slow); }
    };
    button.addEventListener("click", begin);
    // Lần đầu: đọc chính sách và tick đồng ý đã, rồi mới bật camera.
    if (!hasConsent()) { gate.classList.remove("show"); askConsent().then(begin); }
    else if (auto) begin();
    else show("gate.title", "gate.help", "gate.start");
  });
}
