// js/pixel/lands.js
// Đồ vật sống động trên mặt đất của từng hành tinh, trò chơi tự vẽ để còn cử động.
// props: [tên trong DECOR, x tính từ giữa màn hình, y tính từ đáy lên tới chân, cỡ].
export const LANDS = {
  meadow: { props: [["launchpad", 136, 142, 1.5], ["satellite", 26, 130, 1.1], ["tree", -168, 112, 1.5], ["pine", -190, 122, 1.4], ["flag", 77, 126, 0.9], ["helmetpot", -76, 36, 0.9], ["rover", -4, 34, 1.1]] },
  hill: { props: [["windmill", -156, 118, 1.5], ["spiraltree", -104, 126, 1.2], ["spiraltree", 22, 130, 1], ["fossil", -76, 36, 0.8], ["bush", -3, 32, 1.2], ["windmill", 180, 132, 1.2]] },
  forest: { props: [["glowshrooms", -108, 124, 1.2], ["fern", -156, 104, 1.3], ["lantern", 78, 128, 1], ["fern", 22, 126, 1], ["glowshrooms", -76, 36, 0.8], ["fern", -2, 34, 1.1], ["glowshrooms", 180, 126, 1.3]] },
  night: { props: [["observatory", 128, 141, 1.3], ["bluecrystal", -168, 106, 1.4], ["lamp", 22, 126, 1.1], ["egg", -76, 36, 0.9], ["meteor", -3, 34, 1], ["crystal", 180, 124, 1.3]] },
  season: { props: [["twotree", 1, 128, 1.25], ["snowpine", -168, 112, 1.4], ["snowpine", -190, 122, 1.1], ["blossom", 182, 126, 1.3], ["snowman", -76, 34, 1], ["tulips", -2, 32, 1]] },
  bell: { props: [["belltower", 136, 142, 1.35], ["clockhouse", -160, 112, 1.3], ["alarm", -76, 34, 0.9], ["bellpost", -2, 31, 1.1], ["clockhouse", 184, 122, 1]] },
  ring: { props: [["orrery", 136, 142, 1.4], ["gear", -162, 110, 1.4], ["ringrock", 22, 130, 1], ["hooptree", -106, 126, 1], ["ringrock", -76, 33, 0.9], ["gear", -2, 32, 0.8], ["hooptree", 184, 124, 1.2]] },
  garden: { props: [["greenhouse", 136, 142, 1.35], ["scarecrow", -160, 110, 1.3], ["sunstar", 22, 128, 1], ["pumpkin", -110, 30, 0.9], ["wateringcan", 48, 32, 1.1], ["sunstar", 184, 122, 1.2]] },
  cloud: { props: [["skydock", 138, 134, 1.3], ["windsock", -160, 92, 1.2], ["balloon", 16, 128, 0.95], ["pinwheel", -76, 32, 1], ["cloudtree", -2, 24, 1.1], ["pinwheel", 206, 124, 1.1]] },
  beacon: { props: [["lighthouse", 138, 140, 1.35], ["palm", -164, 108, 1.3], ["sailboat", 26, 124, 1], ["shell", -76, 34, 1], ["anchor", 96, 38, 1.1], ["buoy", 0, 16, 1.1], ["sailboat", 216, 58, 0.8]] },
  mystery: { props: [["lantern", -56, 122, 1.3], ["lantern", 56, 122, 1.3], ["glowshrooms", -148, 92, 1.3], ["egg", 148, 94, 1.2], ["mushroom", -96, 24, 1.1], ["crystal", 96, 24, 1.1]] },
};
