// js/fingers.js - ngón tay chạm màn hình, cùng hình dạng với bàn tay trong js/handCursor.js để js/blockSystem.js dùng chung một cách xử lý.
// Chỉ nhận chạm và bút, không nhận chuột: trên máy tính vẫn chơi bằng tay trước camera.
export const fingers = [2, 3].map((id) => ({ id, touch: true, seen: false, x: 0, y: 0, isPinching: false, edges: [], pointer: null }));

const of = (e) => fingers.find((f) => f.pointer === e.pointerId), note = (f, down) => { f.edges = [...f.edges.slice(-7), { down, x: f.x, y: f.y }]; };

// Đã đọc hết các lần chạm: ngón nào nhấc lên rồi thì coi như không còn.
export const settle = (f) => { if (f.pointer === null) f.seen = false; };

let last = null; // ngón vừa chạm gần nhất

if (globalThis.document) {
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || of(e)) return;
    last = e.pointerId;
    const f = fingers.find((o) => o.pointer === null);
    if (!f) return;
    Object.assign(f, { pointer: e.pointerId, x: e.clientX, y: e.clientY, seen: true, isPinching: true });
    note(f, true);
    // Khối bị nhấc khỏi trang lúc đang kéo, nên cho cả trang giữ lấy ngón tay. Nút thì để yên, vì nút còn cần cú bấm.
    if (e.target.closest?.(".hang, .dock")) try { document.documentElement.setPointerCapture(e.pointerId); } catch { /* ngón vừa nhấc lên */ }
  }, true);
  addEventListener("pointermove", (e) => { const f = of(e); if (f) Object.assign(f, { x: e.clientX, y: e.clientY }); }, true);
  addEventListener("pointerup", (e) => { const f = of(e); if (!f) return; Object.assign(f, { x: e.clientX, y: e.clientY, isPinching: false, pointer: null }); note(f, false); }, true);
  addEventListener("pointercancel", (e) => { const f = of(e); if (f) Object.assign(f, { seen: false, isPinching: false, pointer: null, edges: [] }); }, true);
  // Dự phòng: có cú bấm mà không thấy ngón tay hạ xuống thì vẫn tính là một lần chạm nhanh.
  addEventListener("click", (e) => {
    if (!e.isTrusted || e.pointerType !== "touch" || e.pointerId === last) return;
    const f = fingers.find((o) => o.pointer === null);
    if (f) { Object.assign(f, { x: e.clientX, y: e.clientY, seen: true }); note(f, true); note(f, false); }
  }, true);
  // Trình duyệt tưởng mỗi cú kéo là cuộn trang và "trôi theo đà" thêm một giây, trong lúc đó nó nuốt mất cú bấm kế tiếp. Báo trước là không cuộn.
  addEventListener("touchmove", (e) => { if (e.cancelable && !e.target.closest?.(".terms, #policy, #secret")) e.preventDefault(); }, { passive: false });
  // Khối trên đường ray bị gỡ khỏi trang ngay khi nhấc lên, sau đó trang không còn nghe được cú kéo của nó nữa, nên phải báo từ lúc chạm xuống.
  addEventListener("touchstart", (e) => { if (e.target.closest?.(".hang, .dock")) e.preventDefault(); }, { passive: false });
  // Giữ lâu: đừng hiện bảng "lưu hình", đừng kéo hình ra khỏi trang.
  const touching = matchMedia("(pointer: coarse)");
  for (const type of ["contextmenu", "dragstart"]) addEventListener(type, (e) => { if (touching.matches) e.preventDefault(); });
}
