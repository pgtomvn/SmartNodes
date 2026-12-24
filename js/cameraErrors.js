// js/cameraErrors.js - mỗi lỗi có tiêu đề và cách sửa, bằng tiếng Việt và tiếng Anh
const say = (vi, en) => ({ vi, en });
const MESSAGES = {
  NotAllowedError: [say("Camera chưa được cho phép", "The camera is blocked"),
    say("Bấm vào biểu tượng camera hoặc ổ khoá trên thanh địa chỉ, chọn Cho phép, rồi bấm Thử lại.", "Click the camera or lock icon in the address bar, choose Allow, then press Try again.")],
  NotFoundError: [say("Không tìm thấy camera", "No camera found"),
    say("Cắm webcam vào máy, chờ vài giây rồi bấm Thử lại.", "Plug in a webcam, wait a few seconds, then press Try again.")],
  NotReadableError: [say("Camera đang bận", "The camera is busy"),
    say("Có thể ứng dụng khác đang dùng camera, như Zoom hoặc Teams. Đóng ứng dụng đó rồi bấm Thử lại.", "Another app, such as Zoom or Teams, may be using it. Close that app, then press Try again.")],
  TrackerLoadError: [say("Chưa tải được phần nhận tay", "Hand tracking did not load"),
    say("Kiểm tra kết nối mạng rồi bấm Thử lại.", "Check your network connection, then press Try again.")],
  CameraLostError: [say("Camera vừa mất kết nối", "The camera was disconnected"),
    say("Kiểm tra dây cắm webcam rồi bấm Thử lại.", "Check the webcam cable, then press Try again.")],
  InsecureContextError: [say("Trình duyệt chặn camera ở địa chỉ này", "The browser blocks the camera on this address"),
    say("Mở trang bằng http://localhost hoặc https rồi thử lại.", "Open the page with http://localhost or https, then try again.")],
};
const OTHER = [say("Chưa bật được camera", "The camera did not start"),
  say("Tải lại trang rồi thử lại. Nếu vẫn lỗi, hãy thử trình duyệt Chrome hoặc Edge.", "Reload the page and try again. If it still fails, try Chrome or Edge.")];

export function explainCameraError(error) {
  const [title, help] = MESSAGES[error?.name] || OTHER;
  return { title, help };
}
