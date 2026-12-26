// js/iris.js
// Chuyển trang: vòng tròn khép lại tại chỗ vừa bấm, sang trang mới thì mở ra. Mọi đường link trong game đều đi qua đây.
import { go } from "./fullscreen.js";

const KEY = "smartnodes_iris", calm = matchMedia("(prefers-reduced-motion: reduce)");
try { CSS.registerProperty({ name: "--iris", syntax: "<length>", inherits: false, initialValue: "0px" }); } catch { /* đã đăng ký, hoặc trình duyệt cũ: chuyển cảnh không có hiệu ứng */ }

// track: hàm trả về { x, y, r } của thứ mà vòng tròn phải bám theo. Vòng tròn dừng lại quanh nó một nhịp rồi mới khép hẳn.
function play(x, y, opening, track) {
  const el = Object.assign(document.createElement("div"), { id: "iris" }), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
  el.style.setProperty("--x", `${x}px`);
  el.style.setProperty("--y", `${y}px`);
  document.body.append(el);
  if (track) {
    const { r } = track(), whole = Math.hypot(innerWidth, innerHeight), follow = () => { if (!el.isConnected) return; const at = track(); el.style.setProperty("--x", `${at.x}px`); el.style.setProperty("--y", `${at.y}px`); requestAnimationFrame(follow); };
    follow();
    return el.animate([{ "--iris": `${whole}px`, easing: "cubic-bezier(.3, 0, .2, 1)" }, { "--iris": `${r}px`, offset: 0.48, easing: "ease-in-out" }, { "--iris": `${r * 1.1}px`, offset: 0.62, easing: "ease-in-out" }, { "--iris": `${r}px`, offset: 0.78, easing: "cubic-bezier(.6, 0, .8, .4)" }, { "--iris": "0px" }], { duration: 1350, fill: "both" }).finished.catch(() => {});
  }
  const frames = opening ? [{ "--iris": "0px" }, { "--iris": "90px", offset: 0.35 }, { "--iris": "76px", offset: 0.48 }, { "--iris": `${far}px` }] : [{ "--iris": `${far}px` }, { "--iris": "70px", offset: 0.62 }, { "--iris": "86px", offset: 0.74 }, { "--iris": "0px" }];
  const run = el.animate(frames, { duration: opening ? 760 : 620, easing: "cubic-bezier(.4, 0, .3, 1)", fill: "both" });
  if (opening) run.finished.then(() => el.remove(), () => el.remove());
  return run.finished.catch(() => {});
}

// Đổi cảnh ngay trong trang: khép lại tại (x, y), làm change, rồi mở ra.
export async function swap(x, y, change) {
  if (calm.matches) return change();
  const shut = play(x, y, false);
  await shut;
  await change();
  document.getElementById("iris")?.remove();
  play(innerWidth / 2, innerHeight / 2, true);
}

let leaving = false;
export async function leave(href, x = innerWidth / 2, y = innerHeight / 2, track = null) {
  if (leaving) return;
  leaving = true;
  if (!calm.matches) {
    try { sessionStorage.setItem(KEY, "1"); } catch { /* trang sau chỉ hiện thẳng */ }
    await play(x, y, false, track);
  }
  go(href);
}

// Gọi khi trang mới đã sẵn sàng.
export function arrive(x = innerWidth / 2, y = innerHeight / 2) {
  const came = document.documentElement.classList.contains("arriving");
  try { sessionStorage.removeItem(KEY); } catch { /* không có gì để xoá */ }
  if (came && !calm.matches) play(x, y, true);
  document.documentElement.classList.remove("arriving");
}

document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.getAttribute("aria-disabled") || a.origin !== location.origin || a.getAttribute("href").startsWith("#")) return;
  e.preventDefault();
  leave(a.href, e.clientX, e.clientY);
});
