// js/themes.js - mỗi hành tinh một bộ màu: trời, mặt sân, viền, cây và đồ trang trí
export const THEMES = {
  meadow: { sky: ["#a9c6ff", "#eef0ff"], disc: 0xb9cdff, rim: 0x3f6bff, big: ["Tree", "Tree2", "Tree", "Tree2"], small: ["Flower", "Bush", "Rock3", "Flower"], kit: {} },
  hill: { sky: ["#ffc3a1", "#fff1dc"], disc: 0xfff0dc, rim: 0xff7a3d, big: ["Tree2", "Snail", "Tree", "Tree2"], small: ["Bush", "Flower", "Rock1", "Bush"],
    kit: { leaf: "#ff9f2e", leaf2: "#ffc94a", tile2: "#ffeccb" }, light: { shadeColor: [0.86, 0.68, 0.84], groundGlow: 0xffc9a8 } },
  forest: { sky: ["#9fe3d6", "#f0fff5"], disc: 0xd9f7ea, rim: 0x12b59a, big: ["Mushroom", "Cone", "Mushroom", "Cone"], small: ["Mushroom", "Bush", "Lamp", "Flower"],
    kit: { leaf: "#17a589", leaf2: "#4fd0a5", tile2: "#d5f5ea" }, light: { shadeColor: [0.58, 0.76, 0.86], groundGlow: 0x9fe3d0 } },
  night: { sky: ["#3b3fae", "#9a86f2"], disc: 0xbfc1ff, rim: 0xffc21a, big: ["Crystal", "Lamp", "Crystal", "Rocket"], small: ["Rock2", "Crystal", "Lamp", "Rock1"],
    kit: { leaf: "#5f8bff", leaf2: "#8fb0ff", tile2: "#d9d6ff" }, light: { sunColor: [0.98, 0.97, 1.05], shadeColor: [0.5, 0.52, 0.96], groundGlow: 0x8f86f0 } },
  mystery: { sky: ["#ffb3d4", "#fff0f8"], disc: 0xffe3f0, rim: 0xff5c9e, big: ["Tree", "Mushroom", "Cone", "Snail"], small: ["Rock2", "Flower", "Bush", "Crystal"], kit: { leaf: "#b07bff", leaf2: "#d3adff", tile2: "#ffe4f1" } },
  space: { sky: ["#86a8ff", "#efe6ff"], kit: {} }, // trang chủ và bản đồ
};
