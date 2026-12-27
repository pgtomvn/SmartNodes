// js/sfx.js - tiếng động tạo bằng Web Audio, không dùng file âm thanh nào
const MUTE_KEY = "smartnodes_muted"; // chung công tắc với nhạc nền

// Mỗi nốt: [tần số đầu, tần số cuối, bắt đầu (giây), dài (giây), dạng sóng, âm lượng, to dần trong (giây)]
// Dạng "noise" là tiếng ù của động cơ, "hiss" là tiếng gió: đều từ nhiễu trắng lọc quanh tần số ấy.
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
  undo: [[640, 420, 0, 0.12, "sine", 0.2]],
  bell: [[1568, 1560, 0, 0.5, "sine", 0.16], [2093, 2080, 0.02, 0.32, "sine", 0.07], [1568, 1560, 0.16, 0.5, "sine", 0.12]],
  // Thắng màn: nhún lấy đà, vút lên xoay một vòng, đáp xuống bục.
  leap: [[300, 190, 0, 0.18, "sine", 0.2], [260, 1250, 0.2, 0.5, "sine", 0.2], [400, 2600, 0.2, 0.9, "hiss", 0.14, 0.3], ...[784, 988, 1175, 1568, 1976].map((f, i) => [f, f, 0.34 + i * 0.13, 0.22, "triangle", 0.09]), [130, 50, 1.14, 0.24, "sine", 0.38], [700, 150, 1.14, 0.3, "noise", 0.24]],
  // Trang chủ: Rồng Con reo lên, tên lửa nổ máy rồi vút đi, tiếng cánh vỗ theo.
  takeoff: [[620, 1240, 0, 0.16, "triangle", 0.12], [880, 1560, 0.16, 0.2, "triangle", 0.12], [140, 45, 0.04, 0.36, "sine", 0.34], [900, 200, 0.04, 0.34, "noise", 0.34],
    [160, 1500, 0.12, 1.75, "noise", 0.42, 0.6], [900, 3800, 0.4, 1.45, "hiss", 0.12, 0.7], [58, 190, 0.12, 1.6, "sawtooth", 0.05, 0.4], ...[0.42, 0.61, 0.79, 0.96].map((at) => [520, 150, at, 0.14, "hiss", 0.3, 0.03])],
  // Chuyến bay sang hành tinh kế, theo thứ tự nghe thấy.
  descend: [[2600, 500, 0, 1.12, "hiss", 0.12, 0.3], [1200, 170, 0, 1.15, "noise", 0.3, 0.25], [760, 250, 0, 1.05, "sine", 0.05, 0.1]],
  touch: [[125, 48, 0, 0.24, "sine", 0.4], [800, 150, 0, 0.42, "noise", 0.32], [1250, 1190, 0.02, 0.07, "triangle", 0.06]],
  board: [[260, 540, 0, 0.15, "sine", 0.16], [300, 640, 0.33, 0.15, "sine", 0.16], [330, 170, 0.62, 0.09, "triangle", 0.22], [180, 110, 0.64, 0.12, "sine", 0.24]],
  launch: [[150, 45, 0, 0.4, "sine", 0.36], [900, 220, 0, 0.4, "noise", 0.32], [150, 420, 0.05, 0.6, "noise", 0.34, 0.15], [260, 1700, 0.45, 1.5, "noise", 0.44, 0.45], [1000, 4000, 0.6, 1.3, "hiss", 0.12, 0.5], [55, 200, 0.05, 1.8, "sawtooth", 0.05, 0.5]],
  cruise: [[240, 760, 0, 1.3, "noise", 0.16, 0.5], [760, 260, 1.2, 1.5, "noise", 0.16, 0.2], ...[523, 659, 784, 1047, 880, 1175, 1319, 1568].map((f, i) => [f, f, 0.2 + i * 0.27, 0.5, "sine", 0.055])],
  reveal: [[1500, 6000, 0, 0.7, "hiss", 0.09, 0.35], ...[523, 784, 1047, 1319, 1568, 2093].map((f, i) => [f, f, i * 0.075, i === 5 ? 1.1 : 0.45, "triangle", 0.12]), [262, 262, 0, 1.1, "sine", 0.14]],
  tumble: [[1500, 420, 0, 0.72, "sine", 0.12, 0.05], [2400, 700, 0, 0.72, "hiss", 0.06, 0.2]],
  land: [[150, 60, 0, 0.18, "sine", 0.36], [600, 160, 0, 0.2, "noise", 0.2], [240, 520, 0.12, 0.16, "sine", 0.18], [520, 380, 0.27, 0.12, "sine", 0.1]],
  mail: [[700, 1500, 0, 0.18, "sine", 0.12], [1500, 5000, 0, 0.4, "hiss", 0.05, 0.15], [1319, 1319, 0.36, 0.09, "triangle", 0.13], [1760, 1760, 0.45, 0.2, "triangle", 0.13]],
  tick: [[700, 760, 0, 0.05, "triangle", 0.16]],
  flag: [[520, 520, 0, 0.07, "triangle", 0.16], [780, 780, 0.07, 0.14, "triangle", 0.16]],
  page: [[300, 900, 0, 0.12, "triangle", 0.07], [900, 500, 0.08, 0.1, "sine", 0.05]],
  win: [523, 659, 784, 1047, 1319].map((f, i) => [f, f, i * 0.11, i === 4 ? 0.6 : 0.18, "triangle", 0.2]),
};

let ctx = null;
export const audioContext = () => (ctx ??= new AudioContext()); // tiếng động và nhạc nền dùng chung
export const isMuted = () => { try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; } };
export const setMuted = (on) => { try { localStorage.setItem(MUTE_KEY, on ? "1" : "0"); } catch { /* chỉ có tác dụng cho lần mở này */ } };

// Âm lượng riêng của nhạc và tiếng động: 0 là tắt, TOP là to nhất. Mức 4 là độ to gốc của các bài.
export const TOP = 5;
const VOLUME_KEY = "smartnodes_volume", GAINS = [0, 0.16, 0.36, 0.64, 1, 1.5], USUAL = 4;
let volumes = null;
const allVolumes = () => { if (!volumes) { let saved; try { saved = JSON.parse(localStorage.getItem(VOLUME_KEY)); } catch { /* dùng mức thường */ } volumes = Object.fromEntries(["music", "sfx"].map((k) => [k, Number.isInteger(saved?.[k]) && saved[k] in GAINS ? saved[k] : USUAL])); } return volumes; };
export const volumeOf = (kind) => allVolumes()[kind];
export const gainOf = (kind) => (isMuted() ? 0 : GAINS[volumeOf(kind)]);
export function setVolume(kind, n) { allVolumes()[kind] = n; try { localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes)); } catch { /* chỉ có tác dụng cho lần mở này */ } }

const noises = new WeakMap();
function noiseOf(ctx) {
  if (!noises.has(ctx)) { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noises.set(ctx, b); }
  return noises.get(ctx);
}

// Xếp các nốt của một tiếng vào ctx. Trả về nút âm lượng chung.
export function perform(ctx, name, loud) {
  const all = ctx.createGain();
  all.gain.value = loud;
  all.connect(ctx.destination);
  for (const [from, to, at, length, type, volume, rise = 0.012] of SOUNDS[name]) {
    const start = ctx.currentTime + at, gain = ctx.createGain(), rough = type === "noise" || type === "hiss";
    let source, pitch;
    if (rough) {
      source = Object.assign(ctx.createBufferSource(), { buffer: noiseOf(ctx), loop: true });
      const filter = Object.assign(ctx.createBiquadFilter(), { type: type === "noise" ? "lowpass" : "bandpass" });
      source.connect(filter).connect(gain);
      pitch = filter.frequency;
    } else {
      source = Object.assign(ctx.createOscillator(), { type });
      source.connect(gain);
      pitch = source.frequency;
    }
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    if (rise >= 0.1) { // tiếng dài: to dần, giữ một lúc rồi nhỏ dần
      gain.gain.linearRampToValueAtTime(volume, start + rise);
      gain.gain.setValueAtTime(volume, start + Math.max(rise, length * 0.6));
      gain.gain.linearRampToValueAtTime(0.0001, start + length);
    } else {
      gain.gain.exponentialRampToValueAtTime(volume, start + rise);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    }
    gain.connect(all);
    if (rough) source.start(start, Math.random()); else source.start(start);
    source.stop(start + length + 0.02);
  }
  return all;
}
export const soundNames = Object.keys(SOUNDS);

// Trả về hàm tắt sớm, dùng khi cảnh bị bỏ qua giữa chừng.
export function sfx(name) {
  dispatchEvent(new CustomEvent("sfx", { detail: name })); // cho bài test biết tiếng nào vừa kêu
  try {
    const loud = gainOf("sfx");
    if (!loud) return () => {};
    audioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {}); // trình duyệt có thể chờ một lần bấm thật
    if (ctx.state !== "running") return () => {};
    const all = perform(ctx, name, loud);
    return () => all.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  } catch { return () => {}; } // không có âm thanh thì vẫn chơi được
}
