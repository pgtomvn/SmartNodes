// js/handWorker.js
// Nhận bàn tay ở một luồng riêng để trang không bao giờ phải đứng chờ. Trang gửi khung hình, luồng này trả về các điểm.
// Luồng dùng chung cho mọi trang và sống qua lần chuyển trang (js/handTracker.js), vì lần nhận tay đầu tiên trên GPU
// mất khoảng 10 giây để biên dịch, còn các lần sau chỉ vài chục mili giây.
const LIBRARY = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let opening = null, task = null, clock = 0;

async function load() {
  const vision = await import(`${LIBRARY}/vision_bundle.mjs`), files = await vision.FilesetResolver.forVisionTasks(`${LIBRARY}/wasm`);
  const model = new Uint8Array(await (await fetch(MODEL)).arrayBuffer());
  const wake = async (delegate) => {
    const made = await vision.HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: "VIDEO", numHands: 2,
      minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.5,
      ...(delegate === "GPU" && { canvas: new OffscreenCanvas(1, 1) }),
    });
    const blank = new OffscreenCanvas(64, 48);
    blank.getContext("2d").fillRect(0, 0, 64, 48);
    look(made, blank.transferToImageBitmap()); // một ảnh trống là đủ để GPU biên dịch xong
    return made;
  };
  try { task = await wake("GPU"); } catch (e) { console.warn("Không dùng được GPU, chuyển sang CPU:", e); task = await wake("CPU"); }
}

// Thời gian phải luôn tăng, kể cả khi đổi sang trang khác, nên dùng đồng hồ của luồng này.
const look = (by, image) => { clock = Math.max(clock + 1, performance.now()); const found = by.detectForVideo(image, clock).landmarks; image.close(); return found; };

const serve = (port) => {
  port.onmessage = async ({ data }) => {
    try {
      if (data.type === "open") { await (opening ??= load()); return port.postMessage({ type: "ready" }); }
      const from = performance.now(), hands = look(task, data.image);
      port.postMessage({ type: "hands", hands, ms: performance.now() - from });
    } catch (e) {
      opening = null; // lần thử lại sau sẽ dựng lại từ đầu
      port.postMessage({ type: "error", message: String(e?.message ?? e) });
    }
  };
};
if ("onconnect" in self) self.onconnect = (e) => serve(e.ports[0]); else serve(self);
