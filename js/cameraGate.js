// js/cameraGate.js
// Không có camera thì chưa chơi được. Lớp phủ này chặn trang cho tới khi nhận tay sẵn sàng.
import { HandCursor } from "./handCursor.js";
import { setText, translatePage } from "./i18n.js";
import { explainCameraError } from "./cameraErrors.js";

// auto: thử bật ngay khi vào trang. onLost: gọi khi camera ngừng giữa chừng.
// Promise hoàn tất ở lần bật thành công đầu tiên; các lần nối lại sau đó tự đóng lớp phủ.
export function requireCamera({ auto = false, onLost, hand = {} } = {}) {
  const gate = document.createElement("div");
  gate.className = "camera-gate show";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-live", "polite");
  gate.innerHTML = `
    <button class="btn lang-switch" type="button"><img class="icon" src="assets/ui/icons/globe.webp" alt=""><span data-lang-name="full"></span></button>
    <div class="gate-card card">
      <div class="gate-icon badge"><img class="icon" src="assets/ui/icons/hand.webp" alt=""><img class="icon" src="assets/ui/icons/pinch.webp" alt=""></div>
      <h2 id="gate-title" class="ribbon"></h2>
      <p id="gate-help"></p>
      <button id="camera-start" class="btn primary" type="button"></button>
    </div>`;
  document.body.appendChild(gate);
  translatePage();
  const [title, help, button] = ["#gate-title", "#gate-help", "#camera-start"].map((s) => gate.querySelector(s));

  const show = (t, h, label) => {
    setText(title, t);
    setText(help, h);
    setText(button, label || "");
    button.hidden = !label;
    gate.classList.toggle("busy", !label);
    gate.classList.add("show");
  };
  const fail = (error) => { const m = explainCameraError(error); show(m.title, m.help, "gate.retry"); };

  return new Promise((ready) => {
    const begin = async () => {
      show("gate.busy", "gate.busy.help");
      try {
        await HandCursor.start({ ...hand, onLost: (e) => { fail(e); onLost?.(); } });
        gate.classList.remove("show");
        ready();
      } catch (e) {
        console.warn("Chưa bật được camera:", e);
        fail(e);
      }
    };
    button.addEventListener("click", begin);
    if (auto) begin();
    else show("gate.title", "gate.help", "gate.start");
  });
}
