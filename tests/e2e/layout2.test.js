// Phần 2 và Hành tinh Bí Ẩn, màn hình nhỏ.
import { SMALL, layout } from "./layoutCheck.mjs";

const LIST = [["9-3", 3], ["9-4", 3], ["10-1", 3], ["10-3", 2], ["10-4", 3], ["random&hard=2&seed=3&kind=ferry", 1], ["random&hard=3&seed=4&kind=duo", 1]], FILLED = ["9-4", "10-1", "10-3", "10-4"];
layout("layout2", LIST, FILLED, SMALL);
