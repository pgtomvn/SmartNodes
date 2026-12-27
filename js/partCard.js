// js/partCard.js
// Sang phần mới của câu chuyện: sao chổi Tí Tách bay ngang trời, kéo theo tấm biển vải ghi tên phần, dừng giữa màn cho đọc rồi kéo đi.
import { setText } from "./i18n.js";
import { headArt } from "./pixel/comet.js";
import { sfx } from "./sfx.js";

const make = (className, ...children) => { const el = document.createElement("div"); el.className = className; el.append(...children); return el; };
const face = (mood) => { const c = headArt(1.5, mood).canvas(); c.className = "part-comet"; return c; };

// Chạm hoặc chụm vào đâu cũng qua luôn. Trả về lời hứa, xong khi biển đã đi khuất.
export function partCard({ name, title }) {
  const small = document.createElement("p"), big = document.createElement("h2"), cloth = make("part-cloth", small, big), train = make("part-train", face("cheer"), make("part-rope"), cloth), root = make("part-card", train);
  setText(small, name);
  setText(big, title);
  root.setAttribute("role", "status");
  document.body.append(root);
  sfx("reveal");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, far = innerWidth, move = calm
    ? train.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 4200, fill: "both" })
    : train.animate([{ transform: `translateX(${far}px) rotate(-4deg)`, easing: "cubic-bezier(.16, .8, .3, 1)" }, { transform: "translateX(0) rotate(0deg)", offset: 0.3, easing: "linear" }, { transform: "translateX(-14px) rotate(.6deg)", offset: 0.76, easing: "cubic-bezier(.6, 0, .9, .4)" }, { transform: `translateX(${-far * 1.2}px) rotate(3deg)` }], { duration: 5200, fill: "both" });
  const cut = () => move.finish();
  addEventListener("click", cut);
  return move.finished.catch(() => {}).then(() => { removeEventListener("click", cut); root.remove(); });
}
