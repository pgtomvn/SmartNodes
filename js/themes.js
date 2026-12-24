// js/themes.js - mỗi chương một giờ trong ngày: nền trời và màu nắng, màu bóng
export const THEMES = {
  meadow: { sky: "assets/ui/space.webp", light: {} },
  hill: { sky: "assets/ui/sky/sunset.webp", light: { fog: 0xf3cf9c, sunColor: [1.16, 0.96, 0.68], shadeColor: [0.92, 0.82, 0.96] } },
  forest: { sky: "assets/ui/sky/dusk.webp", light: { fog: 0xb9a6da, sunColor: [0.98, 0.84, 0.92], shadeColor: [0.92, 0.84, 1.14], dapple: 0.25 } },
  night: { sky: "assets/ui/sky/night.webp", light: { fog: 0x8c9ce0, sunColor: [0.68, 0.82, 1.08], shadeColor: [0.72, 0.82, 1.22], dapple: 0.15 } },
};
THEMES.mystery = THEMES.meadow;
