# Đơn đặt hàng: 16 món đồ chơi 3D cho bốn hành tinh mới

Người dùng rất thích 14 món trong `docs/briefs/3d/01-sticker.md` (file ở `assets/models/incoming/stickers/`, script
`tools/art/blender/stickers.py`). Làm thêm 16 món **cùng một bộ, cùng chất liệu đất nặn bóng, cùng bảng màu, cùng cỡ**.
Game tự chụp từng món thành hình pixel 64 x 64 rồi thêm viền trắng, nên bạn chỉ cần giao mẫu 3D.

## Bối cảnh
SmartNodes là game dạy trẻ 7 đến 10 tuổi lập trình. Có tám hành tinh, mỗi hành tinh một khái niệm. Truyện: `js/story.js`.

## Giao gì
Mỗi món một file trong thư mục mới `assets/models/incoming/stickers2/`, mỗi file 1 node, 1 mesh, màu gắn vào đỉnh như bộ cũ.

| File | Node | Món | Gợi ý |
|---|---|---|---|
| `puff.glb` | Puff | Bông | quả cầu tuyết nhỏ có mặt cười, má hồng, đội mũ len xanh có quả bông |
| `sprout.glb` | Sprout | Mầm | hạt giống tròn màu xanh lá có mặt cười, trên đầu hai lá non và một bông hoa hồng |
| `twotree.glb` | TwoSeasonTree | Cây hai mùa | cây tán tròn: nửa trái trắng phủ tuyết, nửa phải hồng nở hoa, thân nâu mập |
| `chime.glb` | WindChime | Chuông gió | mái gỗ nhỏ treo ba ống xanh, vàng, san hô dài ngắn khác nhau, ngôi sao vàng ở giữa |
| `bell.glb` | GoldenBell | Chuông vàng | chuông vàng to bóng, nơ đỏ trên đỉnh, quả lắc tròn, hai vạch rung hai bên |
| `alarm.glb` | AlarmClock | Đồng hồ báo thức | đồng hồ tròn san hô có hai tai chuông vàng, hai chân ngắn, mặt kem, hai kim to, có mắt cười |
| `chirp.glb` | Chirp | Dế Reng | chú dế xanh lá mập đứng thẳng, mắt to, hai râu cong mập, đội mũ gác cổng đỏ, tay cầm chuông nhỏ |
| `sleepystar.glb` | SleepyStar | Sao ngủ nướng | sao vàng mập nhắm mắt, đội mũ ngủ xanh có quả bông, tựa trên gối trắng |
| `snailsnail.glb` | SnailOnSnail | Ốc cõng ốc | ốc vàng to cười, trên lưng vỏ là một chú ốc con màu cam cũng cười |
| `windstairs.glb` | WindingStairs | Cầu thang vòng | bậc thang tím xoắn quanh một cột kem, đỉnh có ngôi sao |
| `carpet.glb` | StarCarpet | Thảm sao | tấm thảm bay đỏ viền vàng hơi uốn lượn, trên mặt có 3 hàng x 3 ngôi sao, tua rua hai đầu |
| `planetclock.glb` | PlanetClock | Đồng hồ hành tinh | quả cầu tím có hai vành lồng nhau vàng và xanh, mặt đồng hồ kem ở giữa, hai kim |
| `telescope.glb` | Telescope | Kính thiên văn | ống kính xanh dương vòng vàng, ba chân gỗ, chĩa chéo lên, ngôi sao ở đầu ống |
| `seedbag.glb` | SeedBag | Túi hạt sao | túi vải nâu phồng buộc dây đỏ, miệng túi đầy hạt sao vàng, trước bụng có miếng vá tròn kem |
| `hedgehog.glb` | GrandmaHedgehog | Bà Nhím | nhím tròn gai nâu, mặt kem, kính tròn, khăn trùm hồng, cầm bình tưới nhỏ xanh |
| `spiralflower.glb` | SpiralFlower | Hoa xoắn ốc | bông hoa to cuộn xoắn như vỏ ốc, từ hồng ra vàng, thân xanh hai lá, chậu san hô |

## Yêu cầu, tự kiểm tra, không làm
Giống hệt `docs/briefs/3d/01-sticker.md`: khối to ít chi tiết, đọc ra ở 56 điểm ảnh, mặt nhân vật bằng khối to và rõ, lọt trong
1.0 x 1.0 x 0.8, đáy ở Y = 0, mặt đẹp nhất nhìn về +Z, tối đa 6000 tam giác, 350 KB, 1 vật liệu, không trong suốt.
- Script mới: `tools/art/blender/stickers2.py`, import lớp `Toy` và các hàm dùng chung từ `props.py`, `stickers.py`; không chép, không sửa hai file đó.
- Mỗi file phải ĐẠT: `node .agents/skills/higgsfield-3d/scripts/check-glb.mjs <file> --max-tris 6000 --max-kb 350 --max-size 1.0,1.0,0.8 --max-materials 1 --on-floor`
- Render bảng xem trước 16 món ra `.e2e-shots/stickers2-3d.png`, mở ra xem, tự chê và sửa ít nhất hai vòng.
- Không sửa file nào khác. Không commit, không push, không tải gì từ mạng. Không chữ, không số, không logo, không mèo, không bò.
- Máy đang thiếu RAM: chỉ chạy một Blender một lúc, không mở trình duyệt.

Trả lời ngắn: danh sách file, kết quả kiểm tra, món nào bạn chưa hài lòng.
