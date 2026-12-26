// js/handTracker.js
// Nối trang với luồng nhận tay. Trình duyệt giữ được luồng sống qua lần chuyển trang thì chỉ phải khởi động một lần.
const URL_OF = new URL("./handWorker.js", import.meta.url), NAME = "smartnodes-hands-1";

// Trả về { post, onMessage, onError, close }.
export function connect() {
  const link = { onMessage: null, onError: null };
  let port, stop;
  if (globalThis.SharedWorker) {
    const shared = new SharedWorker(URL_OF, { name: NAME, extendedLifetime: true });
    shared.onerror = (e) => link.onError?.(e.message);
    port = shared.port;
    stop = () => port.close();
  } else {
    port = new Worker(URL_OF);
    port.onerror = (e) => { e.preventDefault?.(); link.onError?.(e.message); };
    stop = () => port.terminate();
  }
  port.onmessage = ({ data }) => link.onMessage?.(data);
  link.post = (message, transfer) => port.postMessage(message, transfer);
  link.close = () => { link.onMessage = link.onError = null; stop(); };
  return link;
}

// Khởi động trước, lúc người lớn còn đang đọc màn hình chờ. Trình duyệt không có luồng dùng chung thì khởi động ở đây cũng phí.
export function wakeTracker() { if (globalThis.SharedWorker) connect().post({ type: "open" }); }
