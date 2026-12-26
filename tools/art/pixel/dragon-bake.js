// Chạy trong trình duyệt, do dragon-bake.mjs mở. Dựng assets/models/dragon.glb với ánh sáng của game,
// đặt từng tư thế rồi tô lại ở đúng cỡ điểm ảnh của sprite, theo cùng luật vẽ và bảng màu với các vật khác trong game.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createLight, vinyl } from "../../../js/vinyl.js";
import { C, INK } from "../../../js/pixel/px.js";
import { ACTS, COLS, ROWS, cell } from "../../../js/pixel/dragonSheet.js";

const { sin, cos, PI, max, min, abs } = Math, SS = 5, TALL = 1.36, PITCH = 12 * PI / 180, TURN = [PI, -1.25, 0, 1.25];
const skin = vinyl(createLight(), { gloss: 0.45 }), scene = new THREE.Scene(), root = new THREE.Group(), parts = {};
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true }), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);

/* ---------- mẫu 3D và mắt ---------- */
const model = (await new GLTFLoader().loadAsync("assets/models/dragon.glb")).scene;
model.traverse((n) => { parts[n.name] = n; if (n.isMesh) n.material = skin; });
root.add(model);
scene.add(root);
const flat = (c) => new THREE.MeshBasicMaterial({ color: c }), ball = new THREE.SphereGeometry(1, 28, 18), white = flat("#ffffff"), dark = flat(INK);
const eyes = [-1, 1].map((side) => {
  const socket = new THREE.Group(), open = new THREE.Group(), pupil = new THREE.Group();
  socket.position.set(side * 0.146, 0.277, 0.2);
  socket.rotation.y = side * 0.36;
  const add = (to, m, r, x, y, z) => { const mesh = new THREE.Mesh(ball, m); mesh.position.set(x, y, z); mesh.scale.set(...r); to.add(mesh); };
  add(open, white, [0.094, 0.108, 0.062], 0, 0, 0);
  add(pupil, dark, [0.074, 0.09, 0.034], -side * 0.01, 0, 0.044);
  add(pupil, white, [0.027, 0.03, 0.012], -0.024, 0.034, 0.07);
  open.add(pupil);
  const arc = (up) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 20, PI), dark); m.position.set(0, up ? -0.03 : 0.03, 0.07); m.rotation.z = up ? 0 : PI; return m; };
  const happy = arc(true), shut = arc(false);
  socket.add(open, happy, shut);
  parts.Head.add(socket);
  return { open, pupil, happy, shut };
});

/* ---------- tư thế: p chạy từ 0 tới 1 ---------- */
const bump = (p, a, b) => (p <= a || p >= b ? 0 : sin(((p - a) / (b - a)) * PI)), glide = (p, a, b) => { const k = max(0, min(1, (p - a) / (b - a))); return k * k * (3 - 2 * k); };
const POSE = {
  idle: (p) => { const a = p * 2 * PI; return { q: 0.018 * sin(a), head: [0.03 * sin(a - 0.7), 0, 0.03 * sin(a)], tail: [0.05 * sin(a), 0.42 * sin(a - 0.5), 0], wing: 0.1 * sin(a - 0.6) + 0.35 * bump(p, 0.55, 0.72) * sin(p * 60), arm: 0.05 * sin(a - 0.4) }; },
  hop: (p) => { const air = bump(p, 0.12, 0.84); return { q: 0.13 * bump(p, 0, 0.22) - 0.1 * air + 0.17 * bump(p, 0.74, 1), lean: 0.12 * air, armUp: 1.35 * air, leg: [-0.75 * air, -0.35 * air], wing: 0.75 * air * sin(p * 2 * PI * 2.6), tail: [-0.45 * air, 0, 0], head: [-0.12 * air + 0.16 * bump(p, 0.74, 1), 0, 0] }; },
  bump: (p) => { const hit = bump(p, 0.05, 0.5), daze = 1 - glide(p, 0.45, 1); return { q: 0.1 * bump(p, 0.25, 0.55), lean: 0.3 * hit - 0.18 * bump(p, 0.45, 0.95), armUp: 0.9 * hit, head: [0.1 * hit, p > 0.4 ? 0.5 * sin((p - 0.4) * 21) * daze : 0, 0], wing: 0.5 * hit, tail: [0, 0.4 * sin(p * 13) * daze, 0], eye: p > 0.25 && p < 0.9 ? "shut" : "open" }; },
  cast: (p) => { const wind = bump(p, 0, 0.45), go = glide(p, 0.3, 0.5) * (1 - glide(p, 0.8, 1)); return { lean: -0.16 * wind + 0.16 * go, armUp: 0.7 * wind, reach: 1.75 * go, wing: 0.9 * go - 0.3 * wind, head: [-0.1 * wind + 0.05 * go, 0, 0], tail: [0.3 * go, 0.3 * wind, 0], leg: [0.35 * go, -0.35 * go] }; },
  cheer: (p) => { const a = p * 2 * PI, up = abs(sin(a)); return { q: 0.1 * (0.5 - up), lift: 0.075 * up, roll: 0.1 * cos(a), armUp: 2.15 + 0.2 * sin(a * 2), head: [-0.12 * up, 0, -0.12 * cos(a)], wing: 0.6 * sin(a * 3), tail: [0, 0.7 * sin(a - 0.6), 0], leg: [0.3 * max(0, cos(a)), 0.3 * max(0, -cos(a))], eye: "happy" }; },
  wave: (p) => { const a = p * 2 * PI; return { q: 0.015 * sin(a), wave: 2.3 + 0.38 * sin(a * 2), head: [0, 0, -0.13 + 0.03 * sin(a)], wing: 0.15 * sin(a), tail: [0, 0.5 * sin(a), 0], arm: 0.04 * sin(a), eye: "happy" }; },
  think: (p) => { const a = p * 2 * PI; return { q: 0.014 * sin(a), chin: 1, head: [-0.1, 0.12, 0.14 + 0.03 * sin(a)], tail: [0, 0.35 * sin(a), 0], wing: 0.06 * sin(a), look: [0.018, 0.03] }; },
  sleep: (p) => { const a = p * 2 * PI; return { q: 0.05 + 0.035 * sin(a), sit: 1, head: [0.3 + 0.04 * sin(a), 0, 0.1], wing: -0.25 + 0.05 * sin(a), tail: [0, 0.9, 0], arm: -0.1, eye: "shut" }; },
};

function pose(act, p) {
  const { q = 0, lean = 0, roll = 0, lift = 0, head = [0, 0, 0], tail = [0, 0, 0], wing = 0, arm = 0, armUp = 0, leg = [0, 0], reach = 0, wave = 0, chin = 0, sit = 0, eye = "open", look = [0, 0] } = POSE[act === "blink" ? "idle" : act](p), rest = 0.26 + arm;
  model.scale.set(1 + q * 0.55, 1 - q, 1 + q * 0.55);
  parts.Body.position.y = lift - 0.13 * sit;
  parts.Body.rotation.set(lean - 0.08 * sit, 0, roll);
  parts.Head.rotation.set(head[0] - lean * 0.6, head[1], head[2]);
  parts.ArmL.rotation.set(-reach, 0, rest + armUp);
  parts.ArmR.rotation.set(-reach - 1.9 * chin, 0, -(rest + armUp + wave) + 0.95 * chin);
  parts.LegL.rotation.set(leg[0] - 1.35 * sit, 0.35 * sit, 0);
  parts.LegR.rotation.set(leg[1] - 1.35 * sit, -0.35 * sit, 0);
  parts.LegL.position.y = parts.LegR.position.y = 0.22 - 0.1 * sit + lift;
  parts.WingL.rotation.set(0, 0.5 + wing, 0);
  parts.WingR.rotation.set(0, -0.5 - wing, 0);
  parts.Tail.rotation.set(...tail);
  for (const e of eyes) {
    const now = act === "blink" ? "shut" : eye;
    e.open.visible = now === "open";
    e.happy.visible = now === "happy";
    e.shut.visible = now === "shut";
    e.pupil.position.set(look[0], look[1], 0);
  }
}

/* ---------- tô ---------- */
// Tô theo luật vẽ chung của game (js/pixel/px.js), không lấy màu trung bình của ảnh 3D: mỗi ô thuộc đúng một chất liệu,
// ánh sáng chia đúng ba nấc của bảng màu chung, rồi viền mực tách từng bộ phận.
const CORAL = 0, TEAL = 1, WHITE = 2, CREAM = 3, MOUTH = 4, EYE = 5, PUPIL = 6;
const FLAT = [[255, 106, 61], [46, 196, 182], [255, 255, 255], [255, 240, 214], [138, 47, 60], [0, 90, 255], [0, 0, 0]]; // màu đánh dấu chất liệu
const TONES = [C.coral, C.teal, ["#ffffff", "#ffffff", "#dcd6ea"], C.cream, [INK, INK, INK], ["#ffffff", "#ffffff", "#ffffff"], [INK, INK, INK]];
export const PALETTE = [...new Set([INK, ...TONES.flat()])];
const SUN = new THREE.Vector3(-0.5, 0.74, 0.45).normalize();
const paint = { mark: new THREE.MeshBasicMaterial({ vertexColors: true }), normal: new THREE.MeshNormalMaterial(), depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) };
const partNames = ["Body", "Head", "ArmL", "ArmR", "LegL", "LegR", "WingL", "WingR", "Tail"], partSkin = partNames.map((_, i) => flat(`rgb(${(i + 1) * 20}, 0, 0)`));
const partOf = new Map();
root.traverse((n) => { if (!n.isMesh) return; let up = n; while (up && !partNames.includes(up.name)) up = up.parent; partOf.set(n, Math.max(0, partNames.indexOf(up?.name))); });
const eyeMark = new Map();
for (const e of eyes) for (const o of [e.open, e.happy, e.shut]) o.traverse((n) => { if (n.isMesh) eyeMark.set(n, n.material === dark ? flat("#000000") : flat("rgb(0, 90, 255)")); });

// Miệng và mũi của mẫu là nét mảnh, thu nhỏ thì vỡ. Lấy các điểm mốc của chúng để vẽ lại từng ô khi rồng nhìn thẳng.
const mouth = (() => {
  const p = parts.Smile.geometry.attributes.position, all = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i)), top = max(...all.map((v) => v.y)), base = min(...all.map((v) => v.y)), cut = (top + base) / 2;
  const pick = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a)), lips = all.filter((v) => abs(v.x) > 0.075 || v.y < cut), nose = all.filter((v) => !lips.includes(v));
  return { left: pick(lips, (v) => -v.x), right: pick(lips, (v) => v.x), low: pick(lips, (v) => -v.y - abs(v.x)), nose: nose.length ? [-1, 1].map((k) => pick(nose, (v) => k * v.x)) : [] };
})();

// Trả về mảng chỉ số màu cỡ w x h, -1 là trong suốt. low: độ dịch dọc để bàn chân chạm hàng cuối.
function shoot(s, view, act, p, low) {
  const wide = 1 + Math.max(0, 1.3 - s) * 0.45; // cỡ nhỏ thì mắt to hơn, để vẫn thấy rõ con ngươi
  for (const e of eyes) for (const o of [e.open, e.happy, e.shut]) o.scale.setScalar(wide);
  const { w, h } = cell(s), unit = TALL / (40 * s); // một điểm ảnh dài bao nhiêu trong thế giới 3D
  pose(act, p);
  root.rotation.y = TURN[view];
  Object.assign(camera, { left: (-w / 2) * unit, right: (w / 2) * unit, top: h * unit, bottom: 0 });
  camera.position.set(0, 7 * sin(PITCH), 7 * cos(PITCH));
  camera.lookAt(0, 0, 0);
  camera.translateY(low * unit);
  camera.near = 5; camera.far = 9;
  camera.updateProjectionMatrix();
  renderer.setSize(w * SS, h * SS, false);
  const gl = renderer.getContext(), W = w * SS;
  const pass = (pick) => { partOf.forEach((_, n) => { n.material = pick(n); }); renderer.setClearColor(0xffffff, 0); renderer.render(scene, camera); const out = new Uint8Array(W * h * SS * 4); gl.readPixels(0, 0, W, h * SS, gl.RGBA, gl.UNSIGNED_BYTE, out); return out; };
  const mark = pass((n) => eyeMark.get(n) ?? paint.mark), normal = pass(() => paint.normal), part = pass((n) => partSkin[partOf.get(n)]), deep = pass(() => paint.depth);
  const kind = new Int8Array(w * h).fill(-1), tone = new Int8Array(w * h), limb = new Int8Array(w * h).fill(-1), z = new Float32Array(w * h).fill(9);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const count = new Float32Array(7), limbs = new Float32Array(9), light = new Float32Array(7);
    let n = 0, far = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const k = (((h - 1 - y) * SS + j) * W + x * SS + i) * 4;
      if (mark[k + 3] < 128) continue;
      let best = 0, d = 1e9;
      FLAT.forEach((c, m) => { const e = abs(c[0] - mark[k]) + abs(c[1] - mark[k + 1]) + abs(c[2] - mark[k + 2]); if (e < d) { d = e; best = m; } });
      n++;
      count[best]++;
      light[best] += ((normal[k] / 127.5 - 1) * SUN.x + (normal[k + 1] / 127.5 - 1) * SUN.y + (normal[k + 2] / 127.5 - 1) * SUN.z);
      limbs[max(0, min(8, Math.round(part[k] / 20) - 1))]++;
      far += deep[k + 3] / 255 + deep[k + 2] / 65280;
    }
    if (n < (SS * SS) / 2) continue;
    // Miệng là nét mảnh nên chỉ cần chiếm một phần ô. Các chất liệu khác: cái nào nhiều nhất thì thắng.
    const at = y * w + x, m = count[MOUTH] > n * 0.3 ? MOUTH : count.indexOf(max(...count)), lit = light[m] / count[m];
    kind[at] = m;
    limb[at] = limbs.indexOf(max(...limbs));
    tone[at] = lit > 0.88 ? 0 : lit > (m === CREAM || limb[at] === 1 ? -0.06 : 0.14) ? 1 : 2; // mặt và bụng để sáng cho tươi
    z[at] = (far / n) * 4; // mét
  }
  // Mắt mở: mỗi con ngươi là một mảng mực liền, đốm sáng đặt đúng một chỗ ở góc trên bên trái.
  if (kind.includes(EYE)) {
    const seen = new Set();
    for (let i = 0; i < w * h; i++) {
      if (kind[i] !== PUPIL || seen.has(i)) continue;
      const blob = [i];
      seen.add(i);
      for (const k of blob) for (const o of [k - 1, k + 1, k - w, k + w]) if (kind[o] === PUPIL && !seen.has(o)) { seen.add(o); blob.push(o); }
      if (blob.length < 5) continue;
      const xs = blob.map((k) => k % w), ys = blob.map((k) => Math.floor(k / w)), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), big = y1 - y0 > 5 ? 2 : 1;
      for (let y = y0; y <= y1; y++) { const row = blob.filter((k) => Math.floor(k / w) === y).map((k) => k % w); for (let x = min(...row); x <= max(...row); x++) kind[y * w + x] = PUPIL; }
      if (x1 - x0 < 2) continue;
      for (let b = 0; b < big; b++) for (let a = 0; a < big; a++) kind[(y0 + 1 + b) * w + x0 + 1 + a] = EYE;
    }
  }
  if (view === 2) {
    for (let again = true; again; ) { again = false; const old = kind.slice(); for (let i = 0; i < w * h; i++) if (old[i] === MOUTH) { const near = [i - w, i - 1, i + 1, i + w].map((k) => old[k]).filter((k) => k >= 0 && k < MOUTH); if (near.length) { kind[i] = near[0]; tone[i] = 1; again = true; } } }
    const spot = (v) => { const q = parts.Smile.localToWorld(v.clone()).project(camera); return [(q.x + 1) / 2 * w - 0.5, (1 - q.y) / 2 * h - 0.5]; }, dot = (x, y) => { const i = Math.round(y) * w + Math.round(x); if (kind[i] >= 0 && kind[i] < EYE) kind[i] = MOUTH; };
    const [a, b, c] = [mouth.left, mouth.right, mouth.low].map(spot), dip = max((c[1] - (a[1] + b[1]) / 2), s < 1 ? 1.2 : s < 1.5 ? 2 : 2.6), rise = s < 1.2 ? 1 : 0, n = 40;
    for (let k = 0; k <= n; k++) { const q = k / n; dot(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - rise + dip * (1 - (2 * q - 1) ** 2)); }
    if (s > 1.1) for (const v of mouth.nose) { const [x, y] = spot(v); dot(x, y); if (s > 1.9) dot(x, y + 1); }
  }
  // Dọn: ô lẻ loi khác hẳn các ô chung quanh thì theo số đông, để mảng màu gọn như hình vẽ tay.
  const tidy = (a, same) => { const old = a.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (kind[i] < 0 || kind[i] >= MOUTH) continue; const around = [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1].filter((k) => kind[k] >= 0 && kind[k] < MOUTH && same(k, i)), alike = around.filter((k) => old[k] === old[i]).length; if (around.length >= 5 && alike <= 2) { const votes = {}; for (const k of around) votes[old[k]] = (votes[old[k]] ?? 0) + 1; a[i] = Number(Object.entries(votes).sort((p, q) => q[1] - p[1])[0][0]); } } };
  tidy(kind, (k, i) => limb[k] === limb[i]);
  for (let i = 0; i < 2; i++) tidy(tone, (k, i) => kind[k] === kind[i] && limb[k] === limb[i]);
  const out = new Int16Array(w * h).fill(-1), at = (a, x, y, none) => (x < 0 || y < 0 || x >= w || y >= h ? none : a[y * w + x]);
  for (let i = 0; i < w * h; i++) if (kind[i] >= 0) out[i] = PALETTE.indexOf(TONES[kind[i]][tone[i]]);
  // Viền ngoài, và nét mực ở chỗ bộ phận này nằm trước bộ phận kia. Mắt không bị nét nào đè lên.
  const line = out.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, sides = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    if (kind[i] < 0) { if (sides.some(([a, b]) => at(kind, x + a, y + b, -1) >= 0)) line[i] = 0; continue; }
    if (kind[i] >= MOUTH) continue;
    if (sides.some(([a, b]) => { const gap = z[i] - at(z, x + a, y + b, 9); return at(kind, x + a, y + b, -1) >= 0 && (gap > 0.1 || (gap > 0.012 && at(limb, x + a, y + b, -1) !== limb[i])); })) line[i] = 0;
  }
  return { w, h, a: line };
}

// Một tấm hình đủ mọi động tác ở một cỡ. Trả về chỉ số màu (0 là trong suốt, còn lại cộng 1) dạng base64 và các khung bị cắt.
export function bake(s) {
  const { w, h } = cell(s), sheet = new Uint8Array(w * COLS * h * ROWS.length), clipped = [];
  const lows = TURN.map((_, view) => { const f = shoot(s, view, "idle", 0, -6 * s); let y = h - 1; while (y > 0 && !f.a.subarray(y * w, (y + 1) * w).some((c) => c >= 0)) y--; return -6 * s + (h - 1 - y); });
  ROWS.forEach(([act, view], row) => {
    const { frames, loop } = ACTS[act] ?? ACTS.idle;
    for (let i = 0; i < frames; i++) {
      const f = shoot(s, view, act, loop ? i / frames : i / (frames - 1), lows[view]);
      let edge = false;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f.a[y * w + x]; if (c < 0) continue; if (!x || !y || x === w - 1) edge = true; sheet[(row * h + y) * w * COLS + i * w + x] = c + 1; }
      if (edge) clipped.push(`${act} ${view} khung ${i}`);
    }
  });
  let text = "";
  for (let i = 0; i < sheet.length; i += 32768) text += String.fromCharCode(...sheet.subarray(i, i + 32768));
  return { w: w * COLS, h: h * ROWS.length, data: btoa(text), clipped };
}
Object.assign(window, { bake, PALETTE, baked: true });
