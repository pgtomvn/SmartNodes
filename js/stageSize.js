// js/stageSize.js - tính cỡ trang chơi cho điện thoại và máy tính bảng.
// Trang được dựng ở cỡ rộng rãi hơn rồi thu nhỏ lại, nên chữ, nút và cảnh luôn giữ đúng tỉ lệ với nhau.
const PHONE = 600; // cạnh ngắn nhỏ hơn mức này là điện thoại

// w, h: chỗ có thật. Trả về cỡ trang, tỉ lệ thu nhỏ, và turn: máy đang dựng đứng nên cần xoay ngang.
export function fitStage(w, h) {
  const phone = Math.min(w, h) < PHONE, turn = h > w;
  if (turn) [w, h] = [h, w];
  const scale = phone ? Math.min(1, h / 520, w / 1040) : Math.min(1, w / 1024, h / 650);
  return { width: Math.ceil(w / scale), height: Math.ceil(h / scale), scale, turn };
}

// Một px của trang bằng bao nhiêu điểm ảnh thật. Tranh pixel cần số này để vẽ đúng từng điểm.
export function pixelRatio() {
  let scale = 1;
  try { scale = parent.stageScale ?? 1; } catch { /* trang ngoài thuộc nơi khác */ }
  return (devicePixelRatio || 1) * scale;
}
