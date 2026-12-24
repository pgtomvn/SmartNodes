// js/cameraErrors.js
const MESSAGES = {
  NotAllowedError: ["Camera chưa được cho phép", "Bấm vào biểu tượng camera hoặc ổ khoá trên thanh địa chỉ, chọn Cho phép, rồi bấm Thử lại."],
  NotFoundError: ["Không tìm thấy camera", "Cắm webcam vào máy, chờ vài giây rồi bấm Thử lại."],
  NotReadableError: ["Camera đang bận", "Có thể ứng dụng khác đang dùng camera, như Zoom hoặc Teams. Đóng ứng dụng đó rồi bấm Thử lại."],
  TrackerLoadError: ["Chưa tải được phần nhận tay", "Kiểm tra kết nối mạng rồi bấm Thử lại."],
  CameraLostError: ["Camera vừa mất kết nối", "Kiểm tra dây cắm webcam rồi bấm Thử lại."],
  InsecureContextError: ["Trình duyệt chặn camera ở địa chỉ này", "Mở trang bằng http://localhost hoặc https rồi thử lại."],
};

export function explainCameraError(error) {
  const [title, help] = MESSAGES[error?.name] || ["Chưa bật được camera", "Tải lại trang rồi thử lại. Nếu vẫn lỗi, hãy thử trình duyệt Chrome hoặc Edge."];
  return { title, help };
}
