#!/usr/bin/env node
// Kiểm tra file GLB theo tiêu chí trong brief. Node 18+, không cần cài gói.
//   node check-glb.mjs model.glb --max-tris 8000 --max-kb 1500 --max-size 0.8,1.2,0.8 --max-materials 2 --anims Idle,Walk --on-floor
// Mã thoát: 0 = đạt, 1 = không đạt, 2 = file hoặc tham số sai.
import { readFileSync } from "node:fs";

const [file, ...argv] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i++) {
  const k = argv[i].replace(/^--/, "");
  if (!["max-tris", "max-kb", "max-size", "max-materials", "anims", "on-floor"].includes(k)) { console.error(`Tham số lạ: ${argv[i]}`); process.exit(2); }
  opt[k] = k === "on-floor" ? true : argv[++i];
}
if (!file) { console.error("Thiếu đường dẫn file .glb"); process.exit(2); }

let buf, gltf;
try {
  buf = readFileSync(file);
  if (buf.toString("latin1", 0, 4) !== "glTF" || buf.readUInt32LE(4) !== 2) throw new Error("không phải GLB phiên bản 2");
  gltf = JSON.parse(buf.toString("utf8", 20, 20 + buf.readUInt32LE(12)));
} catch (e) { console.error(`Không đọc được ${file}: ${e.message}`); process.exit(2); }

// Ma trận 4x4 theo cột, đúng quy ước glTF.
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}

const acc = gltf.accessors || [], nodes = gltf.nodes || [], meshes = gltf.meshes || [];
let tris = 0;
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
function visit(i, parent) {
  const n = nodes[i], m = mul(parent, local(n));
  for (const p of n.mesh === undefined ? [] : meshes[n.mesh].primitives) {
    const pos = acc[p.attributes.POSITION], count = p.indices === undefined ? pos.count : acc[p.indices].count;
    const mode = p.mode ?? 4;
    tris += mode === 4 ? Math.floor(count / 3) : mode === 5 || mode === 6 ? Math.max(0, count - 2) : 0;
    for (let c = 0; c < 8; c++) {
      const v = [0, 1, 2].map((k) => ((c >> k) & 1 ? pos.max[k] : pos.min[k]));
      for (let r = 0; r < 3; r++) { const q = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]; min[r] = Math.min(min[r], q); max[r] = Math.max(max[r], q); }
    }
  }
  for (const c of n.children || []) visit(c, m);
}
for (const i of gltf.scenes?.[gltf.scene || 0]?.nodes || []) visit(i, I);
if (!tris) { console.error("File không có tam giác nào trong scene mặc định."); process.exit(2); }

const f = (x) => +x.toFixed(3);
const size = max.map((v, i) => f(v - min[i])), kb = Math.round(buf.length / 1024);
const names = (gltf.animations || []).map((a) => a.name || "(không tên)");
const mats = (gltf.materials || []).length;
const rows = [];
const add = (label, actual, ok, want) => rows.push([ok === null ? "INFO" : ok ? "ĐẠT" : "LỖI", label, actual, want || ""]);

add("Tam giác", tris, opt["max-tris"] ? tris <= +opt["max-tris"] : null, opt["max-tris"] && `tối đa ${opt["max-tris"]}`);
add("Dung lượng KB", kb, opt["max-kb"] ? kb <= +opt["max-kb"] : null, opt["max-kb"] && `tối đa ${opt["max-kb"]}`);
const lim = opt["max-size"]?.split(",").map(Number);
add("Kích thước X,Y,Z", size.join(", "), lim ? size.every((s, i) => s <= lim[i] + 1e-3) : null, lim && `tối đa ${lim.join(", ")}`);
add("Vật liệu", mats, opt["max-materials"] ? mats <= +opt["max-materials"] : null, opt["max-materials"] && `tối đa ${opt["max-materials"]}`);
if (opt.anims) { const miss = opt.anims.split(",").filter((a) => !names.includes(a)); add("Animation", names.join(", ") || "không có", !miss.length, miss.length ? `thiếu ${miss.join(", ")}` : "đủ"); }
else add("Animation", names.join(", ") || "không có", null);
const mid = [f((min[0] + max[0]) / 2), f((min[2] + max[2]) / 2)], tol = 0.05 * Math.max(...size);
add("Đáy Y; tâm X,Z", `${f(min[1])}; ${mid.join(", ")}`, opt["on-floor"] ? Math.abs(min[1]) <= tol && mid.every((v) => Math.abs(v) <= tol) : null, opt["on-floor"] && "đáy ở 0, tâm ở 0");

for (const r of rows) console.log(`${r[0].padEnd(5)}${r[1].padEnd(20)}${String(r[2]).padEnd(34)}${r[3]}`);
if (gltf.skins?.length) console.log("Lưu ý: model có xương, kích thước tính ở tư thế gốc nên chỉ gần đúng.");
process.exit(rows.some((r) => r[0] === "LỖI") ? 1 : 0);
