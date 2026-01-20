// js/missions.js
export const MISSIONS = {
  1: {
    title: "MISSION 1: NAVIGATION",
    badge: "LEVEL 1",
    objective: "Dùng các khối chips để điều khiển drone di chuyển trên lưới tọa độ.",
    slotCount: 8,
    blocks: [
      { id: "MOVE_FWD", label: "⬆ MOVE",  color: "#00f0ff", tags: ["move","forward"] },
      { id: "TURN_LEFT", label: "↰ LEFT",  color: "#ff0055", tags: ["left","turn"] },
      { id: "TURN_RIGHT",label: "↱ RIGHT", color: "#ff0055", tags: ["right","turn"] },
      { id: "LASER",     label: "💥 LASER", color: "#ff8800", tags: ["laser","shoot"] },
      { id: "COLOR",     label: "🌈 COLOR", color: "#00ff88", tags: ["color"] },
      { id: "DANCE",     label: "💃 DANCE", color: "#da00ff", tags: ["dance"] },
    ],
    arena: {
      goal: null,
      obstacles: []
    }
  },

  2: {
    title: "MISSION 2: SIGNAL MAZE",
    badge: "LEVEL 2",
    objective:
      "Chạm BEACON trong mê cung. Dùng SCAN + IF CLEAR để tránh tường. Dùng REP2/REP3 để tối ưu lệnh.",
    slotCount: 10,
    blocks: [
      { id: "MOVE_FWD",  label: "⬆ MOVE",   color: "#00f0ff", tags: ["move","forward"] },
      { id: "MOVE_BACK", label: "⬇ BACK",   color: "#00bcd4", tags: ["back"] },

      { id: "TURN_LEFT",  label: "↰ LEFT",  color: "#ff0055", tags: ["left","turn"] },
      { id: "TURN_RIGHT", label: "↱ RIGHT", color: "#ff0055", tags: ["right","turn"] },

      { id: "SCAN",      label: "👁 SCAN",     color: "#ffee55", tags: ["scan","sensor"] },
      { id: "IF_CLEAR",  label: "✅ IF CLEAR", color: "#55ffcc", tags: ["if","condition"] },

      { id: "REPEAT_2",  label: "🔁 REP2", color: "#cda0ff", tags: ["repeat","loop"] },
      { id: "REPEAT_3",  label: "🔁 REP3", color: "#cda0ff", tags: ["repeat","loop"] },

      { id: "LASER",     label: "💥 LASER", color: "#ff8800", tags: ["laser"] },
      { id: "COLOR",     label: "🌈 COLOR", color: "#00ff88", tags: ["color"] },
    ],

    // Grid cell (cx, cz). Start ở (0,0). Goal beacon ở (3,2).
    arena: {
      goal: { x: 3, z: 2 },
      obstacles: [
        { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 1 },
        { x: 0, z: 2 }, { x: 2, z: 3 }, { x: 3, z: 3 }
      ]
    }
  }
};
