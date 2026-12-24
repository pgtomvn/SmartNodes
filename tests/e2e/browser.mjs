// Điều khiển Chrome có sẵn trên máy qua DevTools Protocol, không cần cài thêm gói nào.
// Đặt CHROME_BIN nếu Chrome nằm ở chỗ khác.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../tools/serve.mjs";

const SHOTS = resolve(fileURLToPath(import.meta.url), "../../../.e2e-shots");
const CHROME = [
  process.env.CHROME_BIN,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((p) => p && existsSync(p));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Thay phần nhận tay bằng bàn tay điều khiển được: window.__hand = { x, y, pinch } theo pixel màn hình.
const PUPPET = readFileSync(new URL("../hands.js", import.meta.url), "utf8").replace("export function", "function") + `
  window.__hand = null; window.HAND_CONNECTIONS = [];
  const results = () => {
    const h = window.__hand;
    if (!h) return { multiHandLandmarks: [], multiHandedness: [] };
    const hand = makeHand(h.pinch ? "pinch" : "open", { tipX: 1 - h.x / innerWidth, tipY: h.y / innerHeight });
    return { multiHandLandmarks: [hand], multiHandedness: [{ classification: [{ label: "Left" }] }] };
  };
  class PuppetHands { setOptions() {} onResults(cb) { this.cb = cb; } async send() { this.cb(results()); } close() {} }
  Object.defineProperty(window, "Hands", { get: () => PuppetHands, set() {} });
  const realGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => sessionStorage.denyCamera
    ? Promise.reject(new DOMException("denied", "NotAllowedError")) : realGetUserMedia(c);`;

export async function open(name, { puppet = true } = {}) {
  if (!CHROME) throw new Error("Không tìm thấy Chrome. Đặt biến CHROME_BIN trỏ tới file chạy.");
  const server = await serve(0);
  const base = `http://localhost:${server.address().port}/`;
  const profile = join(tmpdir(), `smartnodes-e2e-${name}`), portFile = join(profile, "DevToolsActivePort");
  rmSync(portFile, { force: true });
  const chrome = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--mute-audio",
    "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--window-size=1366,768", "about:blank",
  ], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 100 && !port; i++) { await sleep(100); if (existsSync(portFile)) port = readFileSync(portFile, "utf8").split("\n")[0]; }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map(), errors = [], requests = [];
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result); }
    else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
    else if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
  };
  const send = (method, params = {}) => new Promise((ok, fail) => { pending.set(++id, { ok, fail }); ws.send(JSON.stringify({ id, method, params })); });
  await Promise.all(["Page.enable", "Runtime.enable", "Network.enable"].map((m) => send(m)));
  const resize = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await resize(1366, 768);
  if (puppet) {
    await send("Network.setBlockedURLs", { urls: ["*/hands.js", "*.mp3"] });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {${PUPPET}})()` });
  }

  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression, what = expression, ms = 20000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await evaluate(expression).catch(() => false)) return;
    throw new Error(`Chờ quá lâu: ${what}. Lỗi trên trang: ${errors.join(" | ") || "không có"}`);
  };
  const goto = async (path) => { await send("Page.navigate", { url: base + path }); await until(`document.readyState === "complete" && location.href === ${JSON.stringify(base + path)}`, `mở ${path}`); };
  const center = (sel) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error("Không có " + ${JSON.stringify(sel)});
    const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);

  const hand = async ({ x, y }, pinch) => {
    await evaluate(`window.__hand = { x: ${x}, y: ${y}, pinch: ${pinch} }`);
    await until(`(() => { const c = document.getElementById("virtual-cursor"); return Math.hypot(parseFloat(c.style.left) - ${x}, parseFloat(c.style.top) - ${y}) < 6 && c.classList.contains("clicking") === ${pinch}; })()`, "con trỏ tay tới nơi", 6000);
    await sleep(50); // cho vòng lặp kéo thả đọc trạng thái mới
  };
  const noHand = () => evaluate("window.__hand = null");
  const pinchOn = async (sel) => { const p = await center(sel); await hand(p, false); await hand(p, true); await hand(p, false).catch(() => {}); };
  const drag = async (from, to) => { const a = await center(from), b = await center(to); await hand(a, false); await hand(a, true); await hand(b, true); await hand(b, false); };
  const mouse = async (sel) => { const { x, y } = await center(sel); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
  const shot = async (file) => { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${file}.png`), Buffer.from((await send("Page.captureScreenshot")).data, "base64")); };
  const close = async () => { await Promise.race([send("Browser.close").catch(() => {}), sleep(1500)]); chrome.kill(); server.closeAllConnections(); server.close(); };
  return { evaluate, until, goto, hand, noHand, pinchOn, drag, mouse, shot, resize, center, close, errors, requests };
}
