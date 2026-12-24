// js/cameraGate.js
// Không có camera thì chưa chơi được. Lớp phủ này chặn trang cho tới khi nhận tay sẵn sàng.
import { HandCursor } from "./handCursor.js";
import { explainCameraError } from "./cameraErrors.js";

// auto: thử bật ngay khi vào trang. onLost: gọi khi camera ngừng giữa chừng.
// Promise hoàn tất ở lần bật thành công đầu tiên; các lần nối lại sau đó tự đóng lớp phủ.
export function requireCamera({ auto = false, onLost, hand = {} } = {}) {
  const gate = document.createElement("div");
  gate.className = "camera-gate show";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-live", "polite");
  gate.innerHTML = `
    <div class="gate-card">
      <div class="gate-icon">🖐️</div>
      <h2 id="gate-title"></h2>
      <p id="gate-help"></p>
      <button id="camera-start" class="btn primary" type="button"></button>
    </div>`;
  document.body.appendChild(gate);
  const [title, help, button] = ["#gate-title", "#gate-help", "#camera-start"].map((s) => gate.querySelector(s));

  const show = (t, h, label) => {
    title.textContent = t;
    help.textContent = h;
    button.textContent = label || "";
    button.hidden = !label;
    gate.classList.toggle("busy", !label);
    gate.classList.add("show");
  };
  const fail = (error) => { const m = explainCameraError(error); show(m.title, m.help, "Thử lại"); };

  return new Promise((ready) => {
    const begin = async () => {
      show("Đang bật camera…", "Nếu trình duyệt hỏi, hãy chọn Cho phép. Lần đầu có thể mất vài giây.");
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
    else show("Chơi bằng đôi tay của bạn", "SmartNodes cần camera để nhìn thấy tay bạn. Hình ảnh chỉ được xử lý trên máy này.", "Bật camera");
  });
}
