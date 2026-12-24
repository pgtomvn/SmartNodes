// js/missions.js
// Ô lưới (x, z). Hướng: 0 = +z (đi xa khỏi người chơi), 1 = +x, 2 = -z, 3 = -x.
export const MISSIONS = {
  1: {
    title: "Màn 1: Chuyến bay đầu tiên",
    objective: "Đưa rồng con tới ngôi sao. Kéo khối lệnh xuống các ô bên dưới, rồi bấm CHẠY.",
    slotCount: 8,
    blocks: [
      { id: "MOVE_FWD", icon: "⬆", label: "Tiến", color: "#3DDBD9" },
      { id: "TURN_LEFT", icon: "↰", label: "Quay trái", color: "#FF7A4D" },
      { id: "TURN_RIGHT", icon: "↱", label: "Quay phải", color: "#FF7A4D" },
      { id: "LASER", icon: "✨", label: "Phóng sao", color: "#FFD166" },
      { id: "COLOR", icon: "🌈", label: "Đổi màu", color: "#7BE495" },
      { id: "DANCE", icon: "💃", label: "Nhảy múa", color: "#FF8FB8" },
    ],
    arena: {
      bounds: { minX: 0, maxX: 3, minZ: 0, maxZ: 3 },
      start: { x: 0, z: 0, dir: 0 },
      goal: { x: 2, z: 3 },
      obstacles: [],
    },
  },

  2: {
    title: "Màn 2: Mê cung tín hiệu",
    objective: "Đi vòng qua các tảng đá để tới ngôi sao. NHÌN TRƯỚC rồi NẾU TRỐNG giúp rồng tránh đá.",
    slotCount: 10,
    blocks: [
      { id: "MOVE_FWD", icon: "⬆", label: "Tiến", color: "#3DDBD9" },
      { id: "MOVE_BACK", icon: "⬇", label: "Lùi", color: "#3DDBD9" },
      { id: "TURN_LEFT", icon: "↰", label: "Quay trái", color: "#FF7A4D" },
      { id: "TURN_RIGHT", icon: "↱", label: "Quay phải", color: "#FF7A4D" },
      { id: "SCAN", icon: "👁", label: "Nhìn trước", color: "#FFD166" },
      { id: "IF_CLEAR", icon: "✅", label: "Nếu trống", color: "#FFD166" },
      { id: "REPEAT_2", icon: "🔁", label: "Lại 2 lệnh", color: "#B79CFF" },
      { id: "REPEAT_3", icon: "🔁", label: "Lại 3 lệnh", color: "#B79CFF" },
      { id: "LASER", icon: "✨", label: "Phóng sao", color: "#FFD166" },
      { id: "COLOR", icon: "🌈", label: "Đổi màu", color: "#7BE495" },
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
