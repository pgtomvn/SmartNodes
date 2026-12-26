// Máy chủ tĩnh nhỏ cho lúc phát triển. Chỉ nghe trên máy này.  npm start  hoặc  node tools/serve.mjs 8080
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp",
};

export function serve(port = 0) {
  const server = createServer((req, res) => {
    let file;
    try {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      file = resolve(join(ROOT, path.endsWith("/") ? `${path}index.html` : path));
      if (!file.startsWith(ROOT + sep) || file.slice(ROOT.length).split(sep).some((p) => p.startsWith("."))) throw 0;
      const { size } = statSync(file);
      const type = TYPES[extname(file).toLowerCase()];
      if (!type) throw 0;
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const from = range ? Number(range[1]) : 0, to = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (from > to) { res.writeHead(416, { "content-range": `bytes */${size}` }).end(); return; }
      res.writeHead(range ? 206 : 200, {
        "content-type": type, "content-length": to - from + 1, "cache-control": "no-cache", "accept-ranges": "bytes",
        ...(range && { "content-range": `bytes ${from}-${to}/${size}` }),
      });
      createReadStream(file, { start: from, end: to }).on("error", () => res.destroy()).pipe(res);
    } catch { res.writeHead(404).end("Not found"); }
  });
  return new Promise((ok, fail) => server.once("error", fail).listen(port, "127.0.0.1", () => ok(server)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2]) || 8000;
  serve(port).then(
    () => console.log(`SmartNodes: http://localhost:${port}`),
    (e) => { console.error(e.code === "EADDRINUSE" ? `Cổng ${port} đang bận. Thử: npm start -- 8080` : e.message); process.exit(1); });
}
