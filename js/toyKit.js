// js/toyKit.js
// Bộ đồ chơi dựng bằng hình khối cơ bản. Đơn vị: 1 = một ô sân, đáy ở y = 0, mặt trước nhìn +Z.
// Mỗi món là một hình duy nhất, màu gắn vào từng đỉnh.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const WHITE = "#ffffff", INK = "#1c2b6b", YELLOW = "#ffc21a", CORAL = "#ff6a3d", BLUE = "#3f6bff", PINK = "#ff7ab8", VIOLET = "#8f6bff";
const PALETTE = { leaf: "#19c088", leaf2: "#5fdc8f", tile: "#ffffff", tile2: "#e3e9ff", cap: "#ff4f5e" };
const { sin, cos, PI } = Math;

// Tô màu và đặt một mảnh. color: chuỗi màu, hoặc hàm (x, y, z) => màu, tính trên hình chưa dời chỗ.
function part(geometry, color, { at = [0, 0, 0], size = 1, turn = [0, 0, 0] } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, c = new Float32Array(p.count * 3), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) mix.set(typeof color === "function" ? color(p.getX(i), p.getY(i), p.getZ(i)) : color).toArray(c, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  for (const name of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(name)) g.deleteAttribute(name);
  const [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size];
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(sx, sy, sz)));
}

const ball = (r = 1, detail = 32) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.65));
const capsule = (r, length) => new THREE.CapsuleGeometry(r, length, 8, 24);
const ring = (r, tube, arc = PI * 2) => new THREE.TorusGeometry(r, tube, 14, 48, arc);
const lathe = (points, detail = 48) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), detail);
// Khối tròn xoay có đường cong mượt đi qua các điểm.
const curvy = (points) => lathe(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28).map(({ x, y }) => [Math.max(x, 0.0001), y]), 64);
// Đĩa tròn bo mép: mặt trên ở y = top.
function puck(r, top, height, round = height / 2) {
  const arc = (cy, from) => Array.from({ length: 7 }, (_, i) => { const a = from + (i / 6) * (PI / 2); return [r - round + cos(a) * round, cy + sin(a) * round]; });
  return lathe([[0.0001, top - height], ...arc(top - height + round, -PI / 2), ...arc(top - round, 0), [0.0001, top]], 72);
}
function cut(points, depth, bevel, curve = 5) { // khối dày cắt theo hình phẳng, tâm ở giữa bề dày
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: curve, steps: 1 });
  return g.translate(0, 0, -depth / 2);
}
const starPoints = (R, r = R * 0.52) => Array.from({ length: 10 }, (_, i) => [sin((i * PI) / 5) * (i % 2 ? r : R), cos((i * PI) / 5) * (i % 2 ? r : R)]);
const ARROW = [[0, 0.5], [0.46, 0.04], [0.2, 0.04], [0.2, -0.42], [-0.2, -0.42], [-0.2, 0.04], [-0.46, 0.04]];
const scaled = (points, k) => points.map(([x, y]) => [x * k, y * k]);

// Hố tròn trên thiên thạch và mặt trăng.
const craters = (base, dark, spots) => (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return spots.some(([a, b, c, r]) => Math.hypot(x / l - a, y / l - b, z / l - c) < r) ? dark : base;
};
const SPOTS = [[0.5, 0.75, 0.43, 0.3], [-0.55, 0.62, 0.56, 0.2], [0.05, 0.3, 0.95, 0.24], [-0.85, 0.1, 0.5, 0.26], [0.88, 0.05, 0.47, 0.18], [-0.2, 0.95, -0.2, 0.22], [0.3, -0.4, 0.87, 0.2], [0.4, 0.4, -0.82, 0.3], [-0.6, 0.4, -0.7, 0.24]];
const bands = (...colors) => (_, y) => colors[Math.min(colors.length - 1, Math.floor((y * 0.5 + 0.5) * colors.length))];

function crystals(list, colors) {
  return list.map(([x, z, h, r, lean], i) => {
    const g = lathe([[0.0001, 0], [r * 0.8, 0], [r, h * 0.72], [0.0001, h]], 6).toNonIndexed();
    g.computeVertexNormals();
    return part(g, (_, y) => (y > h * 0.71 ? colors[1] : colors[0]), { at: [x, 0, z], turn: [z * lean, i, -x * lean] });
  });
}

const SHAPES = {
  // sân chơi
  TileA: (c) => [part(new RoundedBoxGeometry(0.95, 0.36, 0.95, 5, 0.12), c.tile, { at: [0, -0.18, 0] })],
  TileB: (c) => [part(new RoundedBoxGeometry(0.95, 0.36, 0.95, 5, 0.12), c.tile2, { at: [0, -0.18, 0] })],
  Pad: () => [part(puck(0.42, 0.07, 0.1), BLUE), part(cut(scaled(ARROW, 0.5), 0.03, 0.025), WHITE, { at: [0, 0.08, 0.01], turn: [PI / 2, 0, 0] })],
  Shrine: () => [part(puck(0.41, 0.09, 0.12), CORAL), part(puck(0.28, 0.16, 0.12), YELLOW)],
  Star: () => [part(cut(starPoints(0.3), 0.1, 0.07, 8), YELLOW)],
  Gem: () => { const g = lathe([[0.0001, -0.3], [0.25, 0.04], [0.15, 0.2], [0.0001, 0.2]], 8).toNonIndexed(); g.computeVertexNormals(); return [part(g, (x, y) => (y > 0.19 ? "#e2fffb" : y > 0.03 ? "#6ff2e6" : "#1fd3cf"))]; },
  Rock1: () => [part(ball(0.38, 48), craters("#8c96f2", "#6b74d8", SPOTS), { at: [0, 0.3, 0], size: [1.05, 0.9, 1] })],
  Rock2: () => [part(ball(0.4, 48), craters("#a48bf5", "#8069dd", SPOTS.map(([a, b, c, r]) => [c, b, -a, r])), { at: [0, 0.34, 0], size: [0.95, 1, 1] })],
  Rock3: () => [part(ball(0.33, 48), craters("#7fa3fb", "#5f83e2", SPOTS), { at: [-0.06, 0.26, 0], size: [1, 0.92, 1] }), part(ball(0.17, 24), "#7fa3fb", { at: [0.27, 0.14, 0.12] })],
  Wall: () => crystals([[0, 0, 0.84, 0.2, 0], [0.26, 0.1, 0.54, 0.15, 1], [-0.26, 0.08, 0.6, 0.16, 1], [0.1, -0.26, 0.5, 0.15, 1], [-0.15, -0.24, 0.42, 0.13, 1], [0.03, 0.3, 0.38, 0.13, 1]], [PINK, "#ffc4e2"]),

  // trang trí
  Tree: (c) => [part(capsule(0.055, 0.4), WHITE, { at: [0, 0.22, 0] }), part(ball(0.33), c.leaf, { at: [0, 0.74, 0] })],
  Tree2: (c) => [part(capsule(0.055, 0.3), WHITE, { at: [0, 0.18, 0] }), part(ball(0.31), c.leaf, { at: [0, 0.54, 0] }), part(ball(0.23), c.leaf2, { at: [0, 0.92, 0] })],
  Cone: (c) => [part(capsule(0.055, 0.2), WHITE, { at: [0, 0.12, 0] }), ...[[0.36, 0.2, 0.5], [0.27, 0.52, 0.44]].map(([r, y, h], i) => part(lathe([[0.0001, 0], [r * 0.85, 0], [r, 0.05], [r * 0.94, 0.11], [0.06, h - 0.02], [0.0001, h]]), i ? c.leaf2 : c.leaf, { at: [0, y, 0] }))],
  Bush: (c) => [part(ball(0.27), c.leaf, { at: [0, 0.2, 0] }), part(ball(0.2), c.leaf2, { at: [0.27, 0.15, 0.06] }), part(ball(0.18), c.leaf2, { at: [-0.25, 0.14, 0.08] })],
  Flower: (c) => [part(capsule(0.022, 0.24), c.leaf, { at: [0, 0.14, 0] }), ...Array.from({ length: 5 }, (_, i) => part(ball(0.075, 18), PINK, { at: [cos(i * 1.257) * 0.1, 0.32, sin(i * 1.257) * 0.1], size: [1, 0.6, 1] })), part(ball(0.07, 18), YELLOW, { at: [0, 0.345, 0] })],
  Mushroom: (c) => [part(capsule(0.1, 0.24), "#fff4e4", { at: [0, 0.18, 0] }),
    part(curvy([[0.0001, 0.3], [0.3, 0.29], [0.38, 0.34], [0.36, 0.45], [0.28, 0.6], [0.14, 0.7], [0.0001, 0.73]]), c.cap),
    ...[[0, 0.72, 0, 0.09], [0.22, 0.6, 0.14, 0.07], [-0.2, 0.58, 0.18, 0.08], [0.02, 0.5, 0.33, 0.06], [-0.12, 0.6, -0.22, 0.08], [0.24, 0.52, -0.18, 0.07], [-0.33, 0.48, -0.02, 0.055]].map(([x, y, z, r]) => part(ball(r, 18), WHITE, { at: [x, y, z], size: [1, 0.6, 1] }))],
  Crystal: () => crystals([[0, 0, 0.7, 0.15, 0], [0.2, 0.06, 0.44, 0.11, 1], [-0.18, 0.05, 0.38, 0.1, 1]], ["#6fd6ff", "#d8f6ff"]),
  Lamp: () => [part(puck(0.14, 0.06, 0.08), INK), part(capsule(0.035, 0.75), WHITE, { at: [0, 0.42, 0] }), part(ball(0.17), "#ffd95a", { at: [0, 0.96, 0] }), part(ring(0.17, 0.02), INK, { at: [0, 0.96, 0], turn: [PI / 2, 0, 0] })],
  Snail: () => [part(capsule(0.13, 0.62), "#ffe0a8", { at: [0.02, 0.12, 0], turn: [0, 0, PI / 2], size: [0.9, 1, 1.1] }), part(ball(0.17), "#ffe0a8", { at: [0.42, 0.34, 0] }),
    ...[-1, 1].flatMap((s) => [part(capsule(0.022, 0.16), "#ffe0a8", { at: [0.46, 0.54, s * 0.08], turn: [s * 0.25, 0, -0.2] }), part(ball(0.055, 18), WHITE, { at: [0.485, 0.65, s * 0.105] }), part(ball(0.032, 14), INK, { at: [0.525, 0.655, s * 0.115] })]),
    part(ball(0.32), YELLOW, { at: [-0.1, 0.46, 0], size: [1, 1, 0.72] }),
    ...[-1, 1].flatMap((s) => [[0.21, 0.19], [0.115, 0.225]].map(([r, z]) => part(ring(r, 0.024), CORAL, { at: [-0.1, 0.46, s * z] })))],
  Rocket: () => [part(curvy([[0.15, 0.15], [0.2, 0.28], [0.23, 0.5], [0.21, 0.7], [0.172, 0.82]]), WHITE), part(curvy([[0.172, 0.82], [0.12, 0.95], [0.055, 1.05], [0.0001, 1.085]]), CORAL),
    part(lathe([[0.0001, 0.06], [0.12, 0.06], [0.15, 0.17], [0.0001, 0.18]]), INK), part(ball(0.1), "#7fd4ff", { at: [0, 0.6, 0.2], size: [1, 1, 0.5] }), part(ring(0.1, 0.028), YELLOW, { at: [0, 0.6, 0.232] }),
    ...[0, 1, 2].map((i) => part(cut([[0.14, 0.44], [0.34, 0.2], [0.36, 0.02], [0.15, 0.16]], 0.04, 0.025), CORAL, { turn: [0, (i * PI * 2) / 3 + PI / 2, 0] }))],

  // trời: bán kính 1, tâm ở gốc
  Planet: () => [part(ball(1, 72), bands("#ff8f6b", "#ffb08a", "#ff9d78", "#ffd3a8", "#ff9d78", "#ffb79a")), part(ring(1.55, 0.13), "#ffe08a", { turn: [PI / 2, 0, 0], size: [1, 1, 0.35] })],
  Planet2: () => [part(ball(1, 72), bands("#3fc9d8", "#64dbe0", "#8debe4", "#64dbe0", "#45c3df"))],
  Moon: () => [part(ball(1, 72), craters("#d9d2ff", "#bcb0f7", SPOTS))],
  Ball: () => [part(ball(1), WHITE)],

  // bản đồ và trang chủ
  Disc: () => [part(puck(0.98, 0, 0.16), WHITE)],
  Rim: () => [part(ring(0.99, 0.055), WHITE, { at: [0, -0.07, 0], turn: [PI / 2, 0, 0] }), part(lathe([[0.0001, -0.5], [0.5, -0.44], [0.8, -0.3], [0.96, -0.1]]), WHITE)],
  Stone: () => [part(puck(0.42, 0.1, 0.16), WHITE)],
  Arrow: () => [part(cut(scaled(ARROW, 0.9), 0.14, 0.07, 8), WHITE)],
};

export class ToyKit {
  constructor(colors = {}) { this.colors = { ...PALETTE, ...colors }; this.made = new Map(); }

  get(name) {
    if (!this.made.has(name)) this.made.set(name, mergeGeometries(SHAPES[name](this.colors)));
    return this.made.get(name);
  }
}
