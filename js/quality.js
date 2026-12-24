// js/quality.js - tự hạ chất lượng hình khi máy vẽ không kịp. Chỉ hạ, không tự nâng lại, để hình không nhấp nháy.
export const LEVELS = [
  { ratio: 1.5, samples: 4, bloom: true },
  { ratio: 1, samples: 2, bloom: true },
  { ratio: 0.8, samples: 0, bloom: false },
  { ratio: 0.55, samples: 0, bloom: false },
];
const SLOW_MS = 30; // chậm hơn khoảng 33 khung hình mỗi giây thì hạ một mức
const WARMUP = 5, WINDOW = 1200;

export class QualityMeter {
  constructor(level = 0) {
    this.level = Math.min(LEVELS.length - 1, Math.max(0, level | 0));
    this.restart();
  }

  restart() { this.frames = -WARMUP; this.elapsed = 0; } // bỏ qua vài khung đầu, lúc còn đang nạp vật liệu

  // ms: thời gian của khung vừa rồi. Trả về true khi vừa đổi mức.
  frame(ms) {
    if (ms > 1000) return false; // thẻ trình duyệt vừa bị ẩn
    if (++this.frames <= 0) return false;
    this.elapsed += ms;
    if (this.elapsed < WINDOW) return false;
    const slow = this.elapsed / this.frames > SLOW_MS;
    this.restart();
    if (!slow || this.level === LEVELS.length - 1) return false;
    this.level++;
    return true;
  }
}
