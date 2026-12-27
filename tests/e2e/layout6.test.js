// Phần 6, máy tính bảng nằm ngang.
import { TABLET, layout } from "./layoutCheck.mjs";

const LIST = [["1-1", 1], ["7-3", 2], ["7-4", 3], ["4-3", 2], ["5-3", 2], ["8-3", 2], ["10-2", 2]], FILLED = ["7-3", "4-3", "5-3", "8-3", "10-2"];
layout("layout6", LIST, FILLED, TABLET);
