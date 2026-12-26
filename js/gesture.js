// js/gesture.js
// Nhận cử chỉ từ 21 điểm bàn tay. Mọi khoảng cách chia cho cỡ bàn tay nên ngồi gần hay xa đều như nhau.
const PINCH_ON = 0.28;  // bắt đầu chụm
const PINCH_OFF = 0.42; // phải mở rộng hơn mức này mới tính là nhả, để khối không rơi khi tay rung
const FIST = 1.3;       // đầu ngón giữa cách cổ tay chưa tới 1,3 lần lòng bàn tay

const dist = (a, b, v) => Math.hypot((a.x - b.x) * v.width, (a.y - b.y) * v.height);

// Lấy số đo lớn hơn giữa chiều dài và bề ngang lòng bàn tay, vì tay nghiêng sẽ làm một trong hai ngắn lại.
function handSize(h, video) {
  return Math.max(dist(h[0], h[9], video), dist(h[5], h[17], video) * 1.3, 1);
}

// Khoảng cách đầu ngón cái tới đầu ngón trỏ, tính bằng cỡ bàn tay.
export const pinchSpread = (hand, video) => dist(hand[4], hand[8], video) / handSize(hand, video);

export function isPinching(hand, video, wasPinching) {
  return pinchSpread(hand, video) < (wasPinching ? PINCH_OFF : PINCH_ON);
}

export function isFist(hand, video) {
  return dist(hand[12], hand[0], video) / handSize(hand, video) < FIST;
}
