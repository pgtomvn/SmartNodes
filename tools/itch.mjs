// Gói game cho itch.io.  npm run itch
// Ra dist/itch/ (để butler đẩy lên) và dist/smartnodes-itch.zip (để tải lên bằng tay).
// Chỉ lấy năm trang của game và những gì chúng gọi tới. Thiếu một file là dừng, không gói bản hỏng.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const PAGES = ["index.html", "map.html", "code.html", "policy.html", "stage.html"];
const ART = ["assets/ui", "assets/pixel", "assets/audio"]; // tên file ở đây được ghép lúc chạy nên lấy cả thư mục
const LIMIT = { files: 1000, total: 500e6, one: 200e6, path: 240 }; // https://itch.io/docs/creators/html5
const CALLS = /(?:from\s*|import\s*\(?\s*|new URL\(\s*|@import\s*(?:url\()?\s*|url\(\s*|(?:src|href)=)["'`]?([^"'`)\s>]+)/g;

const inside = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? inside(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

export function gameFiles() {
  const found = new Set(), queue = [...PAGES, ...ART.flatMap(inside)], missing = [];
  while (queue.length) {
    const file = queue.pop();
    if (found.has(file)) continue;
    if (!existsSync(join(ROOT, file))) { missing.push(file); continue; }
    found.add(file);
    if (![".html", ".js", ".css"].includes(extname(file))) continue;
    for (const [, call] of readFileSync(join(ROOT, file), "utf8").matchAll(CALLS)) {
      const path = call.split(/[?#]/)[0];
      if (/^[a-z]+:/i.test(path) || path.includes("$") || !/\.(js|css|html|png|svg|webp|ogg)$/.test(path)) continue;
      // Trong JS, đường dẫn không có dấu chấm đầu là tính từ trang, mà trang nào cũng nằm ở gốc.
      queue.push(extname(file) === ".js" && !path.startsWith(".") ? path : posix.join(posix.dirname(file), path));
    }
  }
  if (missing.length) throw new Error(`Thiếu file: ${missing.join(", ")}`);
  return [...found].sort();
}

// Zip viết tay vì Compress-Archive của Windows ghi đường dẫn bằng dấu \, itch.io không mở được.
export function zip(entries) {
  const body = [], index = [];
  let at = 0;
  for (const [name, data] of entries) {
    const title = Buffer.from(name), packed = deflateRawSync(data, { level: 9 });
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(8, 4); head.writeUInt16LE(0x21, 8); // giờ cố định: cùng nội dung thì ra cùng một zip
    head.writeUInt32LE(crc32(data), 10); head.writeUInt32LE(packed.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(title.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    body.push(Buffer.from("PK\x03\x04", "latin1"), head, title, packed);
    index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), head, tail, title);
    at += 30 + title.length + packed.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(22);
  end.write("PK\x05\x06", 0, "latin1"); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, list, end]);
}

export function check(files) {
  const sizes = files.map((f) => statSync(join(ROOT, f)).size), total = sizes.reduce((a, b) => a + b, 0);
  if (files.length > LIMIT.files || total > LIMIT.total || Math.max(...sizes) > LIMIT.one || files.some((f) => f.length > LIMIT.path)) throw new Error("Vượt giới hạn của itch.io");
  return total;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = gameFiles(), total = check(files), out = join(ROOT, "dist/itch"), pack = join(ROOT, "dist/smartnodes-itch.zip");
  rmSync(out, { recursive: true, force: true });
  for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(ROOT, f), join(out, f)); }
  const data = zip(files.map((f) => [f, readFileSync(join(ROOT, f))]));
  writeFileSync(pack, data);
  console.log(`${files.length} file, ${(total / 1e6).toFixed(1)} MB. Zip ${(data.length / 1e6).toFixed(1)} MB: dist/smartnodes-itch.zip`);
}
