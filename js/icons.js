// js/icons.js - biểu tượng trong assets/ui (vẽ bằng tools/art/icons.mjs)
import { setText } from "./i18n.js";

export const icon = (id) => Object.assign(document.createElement("img"), { className: "icon", src: `assets/ui/${id}.svg`, alt: "", draggable: false });

// Thay nội dung của nút bằng một hình và chữ (khoá i18n hoặc { vi, en }).
export function setLabel(el, picture, text) {
  const parts = [picture];
  if (text) { const span = document.createElement("span"); setText(span, text); parts.push(span); }
  el.replaceChildren(...parts);
}
