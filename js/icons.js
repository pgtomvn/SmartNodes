// js/icons.js - hình vẽ tay trong assets/ui
import { setText } from "./i18n.js";

const image = (className, src) => Object.assign(document.createElement("img"), { className, src, alt: "", draggable: false });
export const icon = (id) => image("icon", `assets/ui/icons/${id}.webp`);
export const art = (id) => image("art", `assets/ui/blocks/${id}.webp`);

// Thay nội dung của nút bằng một hình và chữ (khoá i18n hoặc { vi, en }).
export function setLabel(el, picture, text) {
  const parts = [picture];
  if (text) { const span = document.createElement("span"); setText(span, text); parts.push(span); }
  el.replaceChildren(...parts);
}
