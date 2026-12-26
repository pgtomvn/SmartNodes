// Bàn tay mẫu cho kiểm thử: 21 điểm theo thứ tự của MediaPipe.
// Toạ độ tính bằng cỡ lòng bàn tay (cổ tay tới gốc ngón giữa = 1), y hướng lên.
const BASE = {
  0: [0, 0], 1: [-0.35, 0.25], 2: [-0.6, 0.5], 3: [-0.8, 0.7], 4: [-0.95, 0.9],
  5: [-0.28, 0.95], 6: [-0.33, 1.35], 7: [-0.36, 1.6], 8: [-0.38, 1.82],
  9: [0, 1], 10: [0, 1.45], 11: [0, 1.75], 12: [0, 2],
  13: [0.24, 0.93], 14: [0.27, 1.35], 15: [0.28, 1.62], 16: [0.3, 1.85],
  17: [0.45, 0.8], 18: [0.52, 1.1], 19: [0.56, 1.3], 20: [0.6, 1.48],
};
const POSES = {
  open: {},
  pinch: { 3: [-0.6, 1], 4: [-0.5, 1.2], 6: [-0.42, 1.35], 7: [-0.5, 1.35], 8: [-0.47, 1.28] },
  loose: { 3: [-0.62, 1], 4: [-0.62, 1.12], 6: [-0.42, 1.38], 7: [-0.48, 1.42], 8: [-0.46, 1.4] },
  fist: { 4: [-0.1, 0.75], 8: [-0.22, 0.6], 12: [0, 0.6], 16: [0.2, 0.6], 20: [0.4, 0.55] },
};

// Trả về điểm đã chuẩn hoá 0..1 như MediaPipe. (tipX, tipY) là vị trí đầu ngón trỏ trong khung hình.
// steady: bàn tay đứng yên khi đổi tư thế, chỉ các ngón cử động, như tay thật lúc chụm.
export function makeHand(pose, { size = 0.18, tipX = 0.5, tipY = 0.5, width = 640, height = 480, steady = false } = {}) {
  const points = { ...BASE, ...POSES[pose] };
  const [ax, ay] = (steady ? BASE : points)[8];
  return Array.from({ length: 21 }, (_, i) => ({
    x: tipX + ((points[i][0] - ax) * size * height) / width,
    y: tipY - (points[i][1] - ay) * size,
    z: 0,
  }));
}
