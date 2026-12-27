// Phần 1, màn hình nhỏ.
import { SMALL, layout } from "./layoutCheck.mjs";

const LIST = [["7-3", 2], ["7-4", 3], ["4-3", 2], ["5-3", 2], ["8-3", 2], ["8-4", 2], ["3-2", 2]], FILLED = ["7-3", "4-3", "5-3", "8-3"];
layout("layout", LIST, FILLED, SMALL);
