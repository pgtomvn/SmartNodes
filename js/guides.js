// js/guides.js
// Lời giải thích từng khối: rồng nói gì, và đoạn lệnh mẫu diễn trên sân nhỏ. Nhiều sân thì diễn lần lượt, vẫn đúng một chương trình.
import { bagLoop, code, ifBlocked, ifSnow, loop, makeBlock, until } from "./missions.js";

const say = (vi, en) => ({ vi, en });
export const GUIDES = {
  MOVE_FWD: { text: say("Mình nhảy tới một ô ở ngay trước mặt. Đi mấy ô thì cần bấy nhiêu khối Tiến.", "I hop to the tile right in front of me. One block for each tile."), maps: [[">.*"]], main: code("F F") },
  TURN_LEFT: { text: say("Mình đứng yên và quay người sang trái. Quay xong nhớ thêm khối Tiến để bước đi nhé!", "I stay where I am and turn to my left. Add Forward after it to walk on!"), maps: [["*.", " ^"]], main: code("F L F") },
  TURN_RIGHT: { text: say("Mình đứng yên và quay người sang phải. Quay xong nhớ thêm khối Tiến để bước đi nhé!", "I stay where I am and turn to my right. Add Forward after it to walk on!"), maps: [[".*", "^ "]], main: code("F R F") },
  LOOP: { text: say("Ốc làm lại những lệnh nó cõng, đúng số lần ghi trên vỏ. Chụm vào vỏ để đổi số.", "The snail repeats the commands it carries, as many times as its shell says. Pinch the shell to change the number."), maps: [[">...*"]], main: [loop(4, "F")] },
  UNTIL: { text: say("Ốc này làm lại mãi cho tới khi mình chạm ngôi sao. Đường ngắn hay dài cũng được, khỏi cần đếm!", "This snail keeps repeating until I reach the star. Short road or long road, no counting needed!"), maps: [[">.*"], [">....*"]], main: [until("F")] },
  IF_BLOCKED: { text: say("Cây nấm nhìn ô trước mặt. Bị chặn thì mình làm lệnh bên trong nấm, đường trống thì bỏ qua.", "The mushroom checks the tile ahead. If the way is blocked, I do what is inside it. If it is clear, I skip it."), maps: [["  *", "  .", ">.."]], main: [until(ifBlocked("L"), "F")] },
  SPELL: { text: say("Phép sao phá bức tường pha lê ngay trước mặt. Tường vỡ rồi thì dùng khối Tiến để đi qua.", "The star spell breaks the crystal wall in front of me. Then use Forward to walk through."), maps: [[">.x*"]], main: code("F S F F") },
  MAGIC: { text: say("Viết một điệu bước vào Sách phép. Mỗi lần gặp khối này, mình làm lại cả điệu bước đó.", "Write a set of moves in the Spell book. Each time I meet this block, I do them all again."), maps: [["  *", " ..", ">. "]], main: code("M M"), magic: code("F L F R") },
  IF_SNOW: { text: say("Nấm nhìn ô dưới chân. Tuyết thì làm ngăn bông tuyết, không thì làm ngăn bông hoa. Luôn đúng một ngăn!", "The mushroom looks at the tile under me. Snow? Do the snowflake side. If not, do the flower side. Always just one!"), maps: [["*s.", " ^ "], ["..*", " ^ "]], main: code("F", ifSnow("L", "R"), "F") },
  BELL: { text: say("Xếp lời dặn vào hàng có hình chuông. Hễ chuông reo là mình làm theo lời dặn, xong rồi mới đi tiếp.", "Put your orders in the row with the bell. Whenever a bell rings, I do them first and then carry on."), maps: [["b.*", ".  ", "^  "]], main: code("F F F F"), bell: code("R") },
  ADD: { text: say("Thêm 1 làm con số trên túi tăng lên một. Đặt nó trước Ốc Đếm Túi để ốc nhìn thấy số mới.", "Add 1 makes the number on the bag go up by one. Put it before the Bag Snail so it sees the new number."), maps: [[">.*"]], main: code("A A", bagLoop("F")) },
  BAG_LOOP: { text: say("Nhặt một hạt sao thì số trên túi tăng một. Ốc này nhìn túi, rồi lặp lại đúng bằng số đó.", "Each star seed makes the number on the bag go up by one. This snail looks at the bag and repeats that many times."), maps: [["o.*", "o  ", "^  "]], main: code("F F R", bagLoop("F")) },
  COLOR: { text: say("Mình khoác một màu mới, rồi đứng nguyên chỗ cũ. Dùng để trang trí cho chuyến đi thêm vui!", "I put on a new colour and stay where I am. Use it to make the trip more fun!"), maps: [[">.*"]], main: [...code("F"), makeBlock("COLOR"), ...code("F")] },
  DANCE: { text: say("Mình nhảy một điệu tại chỗ, không đi đâu cả. Dùng để ăn mừng trên đường nhé!", "I do a little dance on the spot and go nowhere. Use it to celebrate on the way!"), maps: [[">.*"]], main: [...code("F"), makeBlock("DANCE"), ...code("F")] },
};

// Khối đã được giới thiệu trên máy này.
const KEY = "smartnodes_guides";
export function knownBlocks() { try { const list = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return new Set(Array.isArray(list) ? list : []); } catch { return new Set(Object.keys(GUIDES)); } } // không nhớ được thì đừng tự mở mãi
export function learned(cmd) { try { localStorage.setItem(KEY, JSON.stringify([...knownBlocks().add(cmd)])); } catch { /* lần sau giới thiệu lại */ } }
