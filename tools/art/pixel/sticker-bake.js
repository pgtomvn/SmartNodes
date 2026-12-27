// Chạy trong trình duyệt, do sticker-bake.mjs mở. Dựng 32 món đồ chơi 3D bằng ánh sáng của game, chụp thành hình pixel
// rồi thêm viền trắng như nhãn dán cắt sẵn. Mỗi ô 64 x 64, hình nằm gọn trong 52 x 52.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createLight, vinyl } from "../../../js/vinyl.js";
import { ToyKit } from "../../../js/toyKit.js";
import { INK } from "../../../js/pixel/px.js";
import { STICKERS } from "../../../js/story.js";

const CELL = 64, ART = 52, SS = 5, STEPS = 20, OLD = "assets/models/incoming/stickers/", NEW = "assets/models/incoming/stickers2/", PART2 = "assets/models/incoming/stickers3/";
// Mẫu 3D của từng sticker. Không có tên ở đây thì file trùng số của màn.
const FILES = { "4-1": "puff", "4-2": "sprout", "4-3": "twotree", "4-4": "chime", "5-1": "bell", "5-2": "alarm", "5-3": "chirp", "5-4": "sleepystar", "6-1": "snailsnail", "6-2": "windstairs", "6-3": "carpet", "6-4": "planetclock", "7-4": "telescope", "8-1": "seedbag", "8-2": "hedgehog", "8-3": "spiralflower" };
const LATE = { "9-1": "bottle", "9-2": "granny", "9-3": "foglamp", "9-4": "ferry", "10-1": "beep", "10-2": "basket", "10-3": "twodoor", "10-4": "lighthouse" }; // tám món của Phần 2
const fileOf = (key) => (LATE[key] ? `${PART2}${LATE[key]}.glb` : FILES[key] ? `${NEW}${FILES[key]}.glb` : `${OLD}${key.replace("7-", "4-")}.glb`); // ba mẫu của Hành tinh Pha Lê mang số cũ
const light = createLight(), skin = vinyl(light, { gloss: 0.5 }), renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true }), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
const load = async (url) => { const { scene } = await new GLTFLoader().loadAsync(url); scene.traverse((n) => { if (n.isMesh) n.material = skin; }); return scene; };
const flat = (c) => new THREE.MeshBasicMaterial({ color: c });

// Rồng đội sao: mẫu rồng của game, thêm mắt và ngôi sao trên đầu.
async function crowned() {
  const model = await load("assets/models/dragon.glb"), parts = {}, ball = new THREE.SphereGeometry(1, 28, 18);
  model.traverse((n) => { parts[n.name] = n; });
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.146, 0.277, 0.2);
    eye.rotation.y = side * 0.36;
    for (const [c, r, x, y, z] of [["#ffffff", [0.094, 0.108, 0.062], 0, 0, 0], [INK, [0.07, 0.086, 0.03], -side * 0.01, 0, 0.044], ["#ffffff", [0.027, 0.03, 0.012], -0.024, 0.034, 0.07]]) { const m = new THREE.Mesh(ball, flat(c)); m.position.set(x, y, z); m.scale.set(...r); eye.add(m); }
    parts.Head.add(eye);
  }
  parts.ArmL.rotation.z = 1.35; parts.ArmR.rotation.z = -1.35;
  parts.WingL.rotation.y = 0.7; parts.WingR.rotation.y = -0.7;
  const star = new THREE.Mesh(new ToyKit().get("Star"), skin);
  star.position.set(0, 0.68, 0.1); star.scale.setScalar(0.85);
  parts.Head.add(star);
  return model;
}
const EXTRA = { "1-4": () => new THREE.Mesh(new ToyKit().get("Rocket"), skin), "8-4": crowned };
const TURN = { "1-4": -0.32, "8-4": 0, "2-1": -0.42, "7-1": -0.35 };

const hex = (r, g, b) => (r << 16) | (g << 8) | b, INK_N = parseInt(INK.slice(1), 16), WHITE = 0xffffff, EDGE = 0xd9d2e6;
function shoot(object, turn = -0.18) {
  const scene = new THREE.Scene(), root = new THREE.Group();
  object.rotation.y += turn;
  root.add(object);
  scene.add(root);
  scene.updateMatrixWorld(true);
  // Tìm khung nhìn vừa khít hình theo góc máy, rồi mới chụp.
  const pitch = 0.3, dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)), up = new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch)), v = new THREE.Vector3(), box = [9, -9, 9, -9];
  scene.traverse((n) => { if (!n.isMesh) return; const p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); const y = v.dot(up); box[0] = Math.min(box[0], v.x); box[1] = Math.max(box[1], v.x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y); } });
  const span = Math.max(box[1] - box[0], box[3] - box[2]), half = (span / 2) * (CELL / ART), mid = up.clone().multiplyScalar((box[2] + box[3]) / 2).add(new THREE.Vector3((box[0] + box[1]) / 2, 0, 0));
  Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far: 20 });
  camera.position.copy(mid).addScaledVector(dir, 8);
  camera.up.copy(up);
  camera.lookAt(mid);
  camera.updateProjectionMatrix();
  const N = CELL * SS, gl = renderer.getContext(), px = new Uint8Array(N * N * 4);
  renderer.setSize(N, N, false);
  renderer.setClearColor(0, 0);
  renderer.render(scene, camera);
  gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // Lấy trung bình từng ô rồi gộp về ít nấc màu, tối nhất là nâu mực của game.
  const out = new Int32Array(CELL * CELL).fill(-1), level = (c) => Math.min(255, Math.round((Math.round((c / 255) * STEPS) / STEPS) * 255));
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    let n = 0, r = 0, g = 0, b = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = (((CELL - 1 - y) * SS + j) * N + x * SS + i) * 4; if (px[k + 3] < 128) continue; n++; r += px[k]; g += px[k + 1]; b += px[k + 2]; }
    if (n >= (SS * SS) / 2) out[y * CELL + x] = hex(level(r / n), level(g / n), level(b / n));
  }
  return out;
}

// Viền: một nét mực sát hình, ba điểm trắng, rồi một nét xám nhạt làm mép giấy. Lỗ hở bên trong cũng lấp trắng.
function cutOut(art) {
  const at = (a, x, y) => (x < 0 || y < 0 || x >= CELL || y >= CELL ? -1 : a[y * CELL + x]);
  const grow = (a, color, square) => { const b = a.slice(); for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (a[y * CELL + x] < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1], ...(square ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [])].some(([i, j]) => at(a, x + i, y + j) >= 0)) b[y * CELL + x] = color; return b; };
  let a = grow(art, INK_N, false);
  a = grow(grow(grow(a, WHITE, true), WHITE, false), WHITE, true);
  const out = new Set([0]), todo = [0];
  while (todo.length) { const i = todo.pop(), x = i % CELL; for (const j of [x ? i - 1 : -1, x < CELL - 1 ? i + 1 : -1, i - CELL, i + CELL]) if (j >= 0 && j < CELL * CELL && !out.has(j) && a[j] < 0) { out.add(j); todo.push(j); } }
  a.forEach((c, i) => { if (c < 0 && !out.has(i)) a[i] = WHITE; });
  return grow(a, EDGE, false);
}

export async function bake() {
  const keys = Object.keys(STICKERS), COLS = 8, W = CELL * COLS, H = CELL * Math.ceil(keys.length / COLS), sheet = new Int32Array(W * H).fill(-1), missing = [], cramped = [];
  for (const [i, key] of keys.entries()) {
    let object;
    try { object = await (EXTRA[key]?.() ?? load(fileOf(key))); } catch { missing.push(key); continue; }
    const pic = cutOut(shoot(object, TURN[key]));
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const c = pic[y * CELL + x]; if (c >= 0 && (!x || !y || x === CELL - 1 || y === CELL - 1)) cramped.push(key); sheet[(Math.floor(i / COLS) * CELL + y) * W + (i % COLS) * CELL + x] = c; }
  }
  return { w: W, h: H, data: [...sheet], missing, cramped: [...new Set(cramped)] };
}
Object.assign(window, { bake, baked: true });
