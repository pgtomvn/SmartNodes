// js/fullscreen.js
// Toàn màn hình ngay từ lần bấm hoặc gõ phím thật đầu tiên (trình duyệt không cho tự bật sớm hơn, và chụm tay không tính là bấm thật).
// Trình duyệt thoát toàn màn hình mỗi khi đổi trang. Vì vậy trang đầu tiên đứng làm vỏ, các trang sau mở trong một khung phủ kín nó.
const KEY = "smartnodes_full", LEFT = "smartnodes_left_full";
const read = (store, key) => { try { return globalThis[store].getItem(key); } catch { return null; } }, write = (store, key, v) => { try { globalThis[store].setItem(key, v); } catch { /* chỉ có tác dụng cho lần mở này */ } };

// Trang vỏ: cửa sổ ngoài cùng còn là trang của game. Trên itch.io, game nằm trong khung của một trang khác nên phải dừng trước trang đó.
const shell = (() => {
  let w = window;
  try { while (w.parent !== w && w.parent.location.origin === location.origin) w = w.parent; } catch { /* trang ngoài thuộc nơi khác */ }
  return w;
})();
let frame = null, asked = false; // frame: khung đang chứa trang chơi, chỉ trang vỏ mới có. asked: vừa bấm thoát trong bảng cài đặt

export const canFull = () => !!shell.document.fullscreenEnabled; // iPhone không cho trang web vào toàn màn hình
export const isFull = () => !!shell.document.fullscreenElement;
export const wantsFull = () => read("localStorage", KEY) !== "0"; // mặc định là có

async function enter() {
  if (isFull()) return true;
  try {
    await shell.document.documentElement.requestFullscreen({ navigationUI: "hide" });
    if (shell.document.body.classList.contains("stage")) shell.screen.orientation?.lock?.("landscape").catch(() => {}); // điện thoại, máy tính bảng tự xoay ngang, máy nào không cho thì có lời nhắc ở stage.html
    shell.navigator.keyboard?.lock?.(["Escape"]).catch(() => {}); // Esc vẫn dùng để đóng bảng trong game, giữ lâu mới thoát toàn màn hình
    return true;
  } catch { return false; }
}

// Bật hoặc tắt trong bảng cài đặt. Trả về false khi trình duyệt còn đòi một lần bấm thật.
export async function setFull(on) {
  write("localStorage", KEY, on ? "1" : "0");
  write("sessionStorage", LEFT, "");
  if (on) return enter();
  asked = true;
  if (isFull()) await shell.document.exitFullscreen().catch(() => {});
  asked = false;
  return true;
}
export const toggleFull = () => setFull(!isFull());

// Trẻ đã tự thoát thì thôi, không kéo vào lại trong lần chơi này.
const auto = (e) => { if (e.isTrusted && wantsFull() && !read("sessionStorage", LEFT)) enter(); };
addEventListener("click", auto, true);
addEventListener("keydown", (e) => { if (!["Escape", "Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key) && !/^F\d+$/.test(e.key) && e.code !== "KeyF" && !e.ctrlKey && !e.altKey && !e.metaKey) auto(e); }, true);

const changed = () => {
  // Hộp xin quyền camera có thể làm trình duyệt thoát ra, lúc ấy không phải ý của người chơi.
  if (shell === window && !isFull() && !asked && !((frame ?? document.getElementById("stage"))?.contentDocument ?? document).querySelector(".camera-gate.show")) write("sessionStorage", LEFT, "1");
  dispatchEvent(new Event("fullscreen"));
};
shell.document.addEventListener("fullscreenchange", changed);
addEventListener("pagehide", () => { if (shell !== window) shell.document.removeEventListener("fullscreenchange", changed); });

// Đi tới trang khác. Đang toàn màn hình thì trang vỏ dọn hết đồ của mình rồi mở trang mới trong khung.
export function go(href) {
  if (shell !== window || !isFull()) { location.href = href; return; }
  const url = new URL(href, location.href).href;
  dispatchEvent(new Event("pagehide")); // tắt cảnh, nhạc và camera của trang này, y như lúc rời trang
  frame = Object.assign(document.createElement("iframe"), { id: "stage", src: url, allow: "camera; microphone; autoplay; fullscreen" });
  frame.addEventListener("load", () => {
    const { location: at, document: page } = frame.contentWindow;
    history.replaceState(null, "", at.href); // tải lại trang thì vẫn ở đúng chỗ đang chơi
    document.title = page.title;
    frame.contentWindow.focus();
  });
  document.documentElement.classList.remove("arriving");
  document.body.replaceChildren(frame);
  addEventListener("popstate", () => location.reload());
}
