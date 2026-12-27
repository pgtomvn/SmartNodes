// Điều khiển Chrome có sẵn trên máy qua DevTools Protocol, không cần cài thêm gói nào.
// Đặt CHROME_BIN nếu Chrome nằm ở chỗ khác.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../tools/serve.mjs";
import { REACH } from "../../js/pointer.js";

const SHOTS = resolve(fileURLToPath(import.meta.url), "../../../.e2e-shots");
const CHROME = [
  process.env.CHROME_BIN,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((p) => p && existsSync(p));
const POLICY = /VERSION = "(.+?)"/.exec(readFileSync(new URL("../../js/policyText.js", import.meta.url), "utf8"))[1]; // bản chính sách đang dùng
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Thay luồng nhận tay bằng bàn tay điều khiển được: window.__hand và window.__hand2 = { x, y, pinch } theo pixel màn hình.
const PUPPET = readFileSync(new URL("../hands.js", import.meta.url), "utf8").replace("export function", "function") + `
  window.__hand = window.__hand2 = null;
  const R = ${JSON.stringify(REACH)};
  const shape = (h) => makeHand(h.pinch ? "pinch" : "open", { steady: true, tipX: 1 - (R.left + h.x / innerWidth * (R.right - R.left)), tipY: R.top + h.y / innerHeight * (R.bottom - R.top) });
  window.SharedWorker = undefined;
  window.Worker = class {
    postMessage(m) { setTimeout(() => { m.image?.close(); this.onmessage?.({ data: m.type === "open" ? { type: "ready" } : { type: "hands", hands: [window.__hand, window.__hand2].filter(Boolean).map(shape) } }); }, 10); }
    terminate() { this.onmessage = null; }
  };
  const realGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => sessionStorage.denyCamera
    ? Promise.reject(new DOMException("denied", "NotAllowedError")) : realGetUserMedia(c);`;

// full: để game tự vào toàn màn hình như thật. Các bài khác tắt đi, vì khi đó mọi trang mở trong một khung.
// device: { width, height, dpr } giả làm điện thoại hay máy tính bảng, có màn hình cảm ứng.
export async function open(name, { puppet = true, full = false, consent = true, device = null } = {}) {
  if (!CHROME) throw new Error("Không tìm thấy Chrome. Đặt biến CHROME_BIN trỏ tới file chạy.");
  const server = await serve(0);
  const base = `http://localhost:${server.address().port}/`;
  const profile = join(tmpdir(), `smartnodes-e2e-${name}`), portFile = join(profile, "DevToolsActivePort");
  rmSync(portFile, { force: true });
  const chrome = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--mute-audio",
    "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-component-update", "--disable-background-networking", "--disable-features=Translate,OptimizationHints,MediaRouter", // bỏ việc nền để mở nhanh hơn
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
  const resize = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: device?.dpr ?? 1, mobile: !!device });
  await resize(device?.width ?? 1366, device?.height ?? 768);
  if (device) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (full) { await send("Emulation.clearDeviceMetricsOverride"); await send("Page.bringToFront"); } // trang phải ở phía trước thì trình duyệt mới cho toàn màn hình
  else await send("Page.addScriptToEvaluateOnNewDocument", { source: 'try { localStorage.smartnodes_full ??= "0"; } catch { /* trang trống */ }' });
  // Mặc định là đã đồng ý với chính sách. tests/e2e/policy.test.js thì bắt đầu như người mới tới.
  if (consent) await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.smartnodes_consent = ${JSON.stringify(POLICY)}; } catch { /* trang trống */ }` });
  if (puppet) {
    await send("Network.setBlockedURLs", { urls: ["*.mp3", "*.ogg"] });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {${PUPPET}})()` });
  }

  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression, what = expression, ms = 20000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await evaluate(expression).catch(() => false)) return;
    await shot("timeout").catch(() => {}); // chụp lại lúc kẹt để còn biết vì sao
    const seen = await evaluate("[location.search, document.body.className, document.body.dataset.step, document.getElementById('mission-text')?.textContent, document.querySelector('#btn-run.running') ? 'đang chạy' : '', window.__ran?.length, JSON.stringify(window.__hand), window.__clicks?.slice(-4).join()].join(' | ')").catch((e) => e.message);
    const eyes = await evaluate(`(async () => { const { HandCursor: H } = await import("/js/handCursor.js"), v = document.getElementById("video-feed"); return JSON.stringify({ started: H.state.started, hands: H.hands.map((h) => [h.seen, h.isPinching, Math.round(h.x), Math.round(h.y), Math.round(performance.now() - h.last)]), video: v && [v.paused, v.readyState, v.currentTime, v.srcObject?.active] }); })()`).catch(() => "không đọc được");
    throw new Error(`Chờ quá lâu: ${what}. Trang: ${seen}. Camera: ${eyes}. Lỗi trên trang: ${errors.join(" | ") || "không có"}`);
  };
  const goto = async (path) => { await send("Page.navigate", { url: base + path }); await until(`document.readyState === "complete" && location.href === ${JSON.stringify(base + path)}`, `mở ${path}`); };
  const center = (sel) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error("Không có " + ${JSON.stringify(sel)});
    const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);

  const hand = async ({ x, y }, pinch, second = false) => {
    await evaluate(`window.${second ? "__hand2" : "__hand"} = { x: ${x}, y: ${y}, pinch: ${pinch} }`);
    const there = () => until(`(async () => (await import("/js/handCursor.js")).HandCursor.hands.some((h) => h.seen && h.isPinching === ${pinch} && Math.hypot(h.x - ${x}, h.y - ${y}) < 5))()`, "con trỏ tay tới nơi", 6000);
    await there();
    await sleep(50);
    // Khối chỉ dời chỗ ở khung hình kế tiếp. Máy nặng thì khung ấy tới trễ, nên phải đợi vẽ xong mới đo chỗ bấm sau.
    await evaluate("new Promise((r) => { setTimeout(r, 3000); requestAnimationFrame(() => requestAnimationFrame(() => r())); })").catch(() => {}); // cú chụm vừa rồi có thể đã sang trang khác
    if (!pinch) await there().catch(() => {}); // máy nặng: con trỏ có khi chỉ vừa lướt ngang qua đích, chưa dừng hẳn
  };
  const noHand = () => evaluate("window.__hand = window.__hand2 = null");
  const pinchOn = async (sel) => { const p = await center(sel); await hand(p, false); await hand(p, true); await hand(p, false).catch(() => {}); };
  const drag = async (from, to) => { const a = await center(from), b = await center(to); await hand(a, false); await hand(a, true); await hand(b, true); await hand(b, false); };
  const mouse = async (sel) => { const { x, y } = await center(sel); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
  const shot = async (file) => { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${file}.png`), Buffer.from((await send("Page.captureScreenshot")).data, "base64")); };
  const close = async () => { await Promise.race([send("Browser.close").catch(() => {}), sleep(1500)]); chrome.kill(); server.closeAllConnections(); server.close(); };
  return { base, send, evaluate, until, goto, hand, noHand, pinchOn, drag, mouse, shot, resize, center, close, errors, requests };
}
