// js/slide.js
// Lật trang bản đồ như trượt một dải ngân hà. Hai phong cách dùng chung: value là trang đang ở giữa màn hình, có phần lẻ lúc đang trượt.
import { Spring } from "./motion.js";

export class Slide {
  constructor(page, last) { this.page = page; this.last = last; this.spring = new Spring(page, { frequency: 1.15, damping: 0.92 }); this.pull = null; }
  get value() { return this.spring.value; }
  get moving() { return this.pull !== null || Math.abs(this.value - this.page) > 0.002; }

  to(page, now = false) { this.page = Math.min(this.last, Math.max(0, page)); this.pull = null; if (now) this.spring.set(this.page); }
  // Tay đang chụm và kéo: dải trời đi theo tay. Kéo quá trang đầu hay trang cuối thì nặng dần.
  hold(by) { const at = this.page + by, edge = Math.min(this.last, Math.max(0, at)); this.pull = edge + (at - edge) * 0.25; }
  // Thả tay: kéo đủ xa thì sang trang, chưa đủ thì trả về. Trả về trang sẽ tới.
  drop(by) { return Math.min(this.last, Math.max(0, this.page + (by > 0.12 ? 1 : by < -0.12 ? -1 : 0))); }

  update(dt) {
    if (this.pull !== null) this.spring.set(this.pull);
    else if (!this.moving) this.spring.set(this.page);
    else { this.spring.target = this.page; this.spring.update(dt); }
    return this.value;
  }
}
