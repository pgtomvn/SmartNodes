// js/icons.js - biểu tượng vẽ tay trong assets/ui/icons
import { setText } from "./i18n.js";

export const icon = (id) => Object.assign(document.createElement("img"), { className: "icon", src: `assets/ui/icons/${id}.webp`, alt: "", draggable: false });

// Thay nội dung của nút bằng biểu tượng và chữ (khoá i18n hoặc { vi, en }).
export function setLabel(el, id, text) {
  const parts = [icon(id)];
  if (text) { const span = document.createElement("span"); setText(span, text); parts.push(span); }
  el.replaceChildren(...parts);
}
