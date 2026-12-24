// js/sfx.js - tiếng động tạo bằng Web Audio, không dùng file âm thanh nào
const MUTE_KEY = "smartnodes_muted"; // chung công tắc với nhạc nền

// Mỗi nốt: [tần số đầu, tần số cuối, bắt đầu (giây), dài (giây), dạng sóng, âm lượng]
const SOUNDS = {
  pick: [[420, 640, 0, 0.09, "sine", 0.22]],
  drop: [[300, 170, 0, 0.12, "sine", 0.3], [900, 500, 0, 0.03, "triangle", 0.1]],
  away: [[420, 160, 0, 0.18, "sine", 0.18]],
  no: [[220, 180, 0, 0.12, "triangle", 0.2], [196, 150, 0.13, 0.16, "triangle", 0.2]],
  hop: [[260, 520, 0, 0.14, "sine", 0.14]],
  turn: [[380, 440, 0, 0.08, "triangle", 0.12]],
  bump: [[150, 70, 0, 0.18, "sine", 0.4]],
  gem: [[988, 988, 0, 0.09, "triangle", 0.16], [1319, 1319, 0.08, 0.26, "triangle", 0.16]],
  spell: [[500, 1500, 0, 0.24, "triangle", 0.12], [1800, 900, 0.2, 0.2, "sine", 0.1]],
  think: [[620, 620, 0, 0.07, "sine", 0.14], [780, 780, 0.09, 0.09, "sine", 0.14]],
  win: [523, 659, 784, 1047, 1319].map((f, i) => [f, f, i * 0.11, i === 4 ? 0.6 : 0.18, "triangle", 0.2]),
};

let ctx = null;

export function sfx(name) {
  try {
    if (localStorage.getItem(MUTE_KEY) === "1") return;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {}); // trình duyệt có thể chờ một lần bấm thật
    if (ctx.state !== "running") return;
    for (const [from, to, at, length, type, volume] of SOUNDS[name]) {
      const start = ctx.currentTime + at, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  } catch { /* không có âm thanh thì vẫn chơi được */ }
}
