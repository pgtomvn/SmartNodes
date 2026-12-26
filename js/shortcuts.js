// js/shortcuts.js
// Phím tắt cho người ngồi cạnh. Chỉ bấm được các nút công cụ, còn xếp khối vẫn phải dùng tay.
import { HandCursor } from "./handCursor.js";
import { setText } from "./i18n.js";
import { sfx } from "./sfx.js";
import { toggleFull } from "./fullscreen.js";

const SHOWN = { " ": "Space", Escape: "Esc", ArrowRight: "→", ArrowLeft: "←", "?": "?" };
const letter = (e) => /^Key([A-Z])$/.exec(e.code)?.[1].toLowerCase(); // bộ gõ tiếng Việt có khi nuốt mất e.key

// list: [{ keys, label, run }]. keys gồm e.key viết thường. Trả về hàm mở bảng phím tắt.
export function shortcuts(list) {
  const card = Object.assign(document.createElement("div"), { id: "key-card" });
  card.setAttribute("role", "dialog");
  const title = document.createElement("h2"), rows = document.createElement("dl");
  setText(title, "keys.title");
  const toggle = (on = !card.classList.contains("show")) => { if (on !== card.classList.contains("show")) sfx("page"); card.classList.toggle("show", on); };
  const all = [...list, { keys: ["f"], label: "set.full", run: toggleFull }, { keys: ["?"], label: "keys.title", run: () => toggle() }];
  for (const { keys, label } of all) {
    const name = document.createElement("dt"), what = document.createElement("dd");
    for (const k of keys) name.append(Object.assign(document.createElement("kbd"), { textContent: SHOWN[k] ?? k.toUpperCase() }));
    setText(what, label);
    rows.append(name, what);
  }
  card.append(title, rows);
  card.addEventListener("click", () => toggle(false));
  document.body.append(card);
  addEventListener("show-keys", () => toggle(true)); // nút trong bảng cài đặt

  addEventListener("keydown", (e) => {
    if (!HandCursor.state.started || e.altKey || e.metaKey || e.repeat) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, on = document.activeElement;
    if ((key === " " || key === "Enter") && on?.matches?.("button:focus-visible, a:focus-visible")) return; // đang đi bằng phím Tab thì để nút tự xử lý
    if (key === "Escape" && card.classList.contains("show")) return toggle(false);
    const undo = { z: e.shiftKey ? "y" : "z", y: "y" }[key];
    if (e.ctrlKey && !undo) return;
    const hit = all.find((s) => s.keys.includes(e.ctrlKey ? undo : key)) ?? all.find((s) => s.keys.includes(letter(e)));
    if (!hit) return;
    e.preventDefault();
    on?.blur?.();
    if (hit.keys[0] !== "?") toggle(false);
    hit.run(key);
  });
  return toggle;
}
