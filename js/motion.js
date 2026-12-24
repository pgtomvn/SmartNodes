// js/motion.js - chuyển động mượt, không phụ thuộc tốc độ khung hình

// Lò xo giảm chấn. frequency: số nhịp mỗi giây; damping = 1 thì dừng êm, nhỏ hơn 1 thì nảy.
export class Spring {
  constructor(value = 0, { frequency = 2.5, damping = 1 } = {}) {
    this.value = this.target = value;
    this.velocity = 0;
    this.frequency = frequency;
    this.damping = damping;
  }

  set(value) { this.value = this.target = value; this.velocity = 0; }

  update(dt) {
    // Chia nhỏ bước thời gian để vẫn ổn định khi máy tụt khung hình.
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, w = 2 * Math.PI * this.frequency;
    for (let i = 0; i < n; i++) {
      this.velocity += (w * w * (this.target - this.value) - 2 * this.damping * w * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const easeInOut = (x) => x * x * (3 - 2 * x);
export const easeOut = (x) => 1 - (1 - x) ** 3;
// Hệ số trộn theo thời gian thật: 1/rate giây thì đi được khoảng 63% quãng đường.
export const follow = (rate, dt) => 1 - Math.exp(-rate * dt);
