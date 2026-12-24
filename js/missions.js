// js/missions.js
// Ô lưới (x, z). Hướng: 0 = +z (đi xa khỏi người chơi), 1 = +x, 2 = -z, 3 = -x.
export const MISSIONS = {
  1: {
    title: { vi: "Màn 1: Chuyến bay đầu tiên", en: "Level 1: First flight" },
    objective: { vi: "Đưa rồng con tới ngôi sao. Kéo khối lệnh xuống các ô bên dưới, rồi bấm CHẠY.", en: "Guide the baby dragon to the star. Drag blocks into the slots below, then press RUN." },
    slotCount: 8,
    blocks: [
      { id: "MOVE_FWD", icon: "forward", label: { vi: "Tiến", en: "Forward" }, color: "#6CB6EE" },
      { id: "TURN_LEFT", icon: "left", label: { vi: "Quay trái", en: "Turn left" }, color: "#FF9A76" },
      { id: "TURN_RIGHT", icon: "right", label: { vi: "Quay phải", en: "Turn right" }, color: "#FF9A76" },
      { id: "LASER", icon: "shoot", label: { vi: "Phóng sao", en: "Shoot star" }, color: "#F7BE55" },
      { id: "COLOR", icon: "color", label: { vi: "Đổi màu", en: "Color" }, color: "#8CCB74" },
      { id: "DANCE", icon: "dance", label: { vi: "Nhảy múa", en: "Dance" }, color: "#F593AE" },
    ],
    arena: {
      bounds: { minX: 0, maxX: 3, minZ: 0, maxZ: 3 },
      start: { x: 0, z: 0, dir: 0 },
      goal: { x: 2, z: 3 },
      obstacles: [],
    },
  },

  2: {
    title: { vi: "Màn 2: Mê cung tín hiệu", en: "Level 2: Signal maze" },
    objective: { vi: "Đi vòng qua các tảng đá để tới ngôi sao. NHÌN TRƯỚC rồi NẾU TRỐNG giúp rồng tránh đá.", en: "Go around the rocks to reach the star. LOOK AHEAD then IF CLEAR helps the dragon avoid rocks." },
    slotCount: 10,
    blocks: [
      { id: "MOVE_FWD", icon: "forward", label: { vi: "Tiến", en: "Forward" }, color: "#6CB6EE" },
      { id: "MOVE_BACK", icon: "back", label: { vi: "Lùi", en: "Back" }, color: "#6CB6EE" },
      { id: "TURN_LEFT", icon: "left", label: { vi: "Quay trái", en: "Turn left" }, color: "#FF9A76" },
      { id: "TURN_RIGHT", icon: "right", label: { vi: "Quay phải", en: "Turn right" }, color: "#FF9A76" },
      { id: "SCAN", icon: "scan", label: { vi: "Nhìn trước", en: "Look ahead" }, color: "#F7BE55" },
      { id: "IF_CLEAR", icon: "clear", label: { vi: "Nếu trống", en: "If clear" }, color: "#F7BE55" },
      { id: "REPEAT_2", icon: "repeat2", label: { vi: "Lại 2 lệnh", en: "Redo last 2" }, color: "#AE98EC" },
      { id: "REPEAT_3", icon: "repeat3", label: { vi: "Lại 3 lệnh", en: "Redo last 3" }, color: "#AE98EC" },
      { id: "LASER", icon: "shoot", label: { vi: "Phóng sao", en: "Shoot star" }, color: "#F7BE55" },
      { id: "COLOR", icon: "color", label: { vi: "Đổi màu", en: "Color" }, color: "#8CCB74" },
    ],
    arena: {
      bounds: { minX: -1, maxX: 4, minZ: -1, maxZ: 4 },
      start: { x: 0, z: 0, dir: 0 },
      goal: { x: 3, z: 2 },
      obstacles: [
        { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 1 },
        { x: 0, z: 2 }, { x: 2, z: 3 }, { x: 3, z: 3 },
      ],
    },
  },
};

// Số màn lấy từ đường link. Không hợp lệ thì về màn 1.
export function levelFrom(value) {
  return /^\d+$/.test(value ?? "") && MISSIONS[Number(value)] ? Number(value) : 1;
}

// Màn kế tiếp, hoặc null nếu đây là màn cuối.
export function nextLevel(level) {
  return MISSIONS[level + 1] ? level + 1 : null;
}
