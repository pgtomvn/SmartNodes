# Đơn đặt hàng: 14 món đồ chơi 3D để làm sticker

Người dùng rất thích bộ đồ chơi trên trang `tools/art/preview.html` (bệ phóng, vệ tinh, xe tự hành, trứng rồng) do
`tools/art/blender/props.py` dựng. Làm thêm 14 món **cùng một bộ, cùng chất liệu đất nặn bóng, cùng bảng màu**.
Game sẽ tự chụp từng món thành hình pixel cỡ 64 x 64 rồi thêm viền trắng, nên bạn chỉ cần giao mẫu 3D.

## Bối cảnh
SmartNodes là game dạy trẻ 7 đến 10 tuổi lập trình. Mỗi màn đạt 3 sao thì được một sticker.
Bộ sticker cũ để biết từng món là gì: `.e2e-shots/art-stickers.png` (4 cột, thứ tự như dưới đây). Truyện: `js/story.js`.
Hãy giữ ý của từng món, còn hình dáng thì làm đẹp và dễ thương hơn hẳn.

## Giao gì
Mỗi món một file trong `assets/models/incoming/stickers/`, mỗi file 1 node, 1 mesh, màu gắn vào đỉnh như bốn món cũ.

| File | Node | Món | Gợi ý |
|---|---|---|---|
| `1-1.glb` | LittleStar | Sao nhỏ | sao vàng năm cánh mập, cánh bo tròn, có mắt, má hồng, miệng cười |
| `1-2.glb` | PipOwl | Bé Cú | cú con tròn vo màu tím, bụng kem, mắt rất to, mỏ cam, hai cánh nhỏ |
| `1-3.glb` | SingingCrystal | Tinh thể hát | viên tinh thể xanh ngọc có mặt đang hát, một nốt nhạc hồng nổi cạnh |
| `2-1.glb` | UncleSnail | Bác Ốc Vàng | ốc sên già hiền, vỏ vàng xoắn to, thân kem, hàng ria trắng |
| `2-2.glb` | CloudStairs | Bậc thang mây | ba cụm mây trắng xếp thành bậc đi lên, sao vàng ở bậc cao nhất |
| `2-3.glb` | StarPond | Hồ soi sao | hồ tròn nhỏ viền đá, nước xanh, một ngôi sao vàng nằm trên mặt nước, vài cọng cỏ |
| `2-4.glb` | PointingShell | Vỏ ốc chỉ đường | vỏ ốc xoắn vàng cam đặt nghiêng, gắn một mũi tên to màu san hô chỉ sang phải |
| `3-1.glb` | ForestLantern | Đèn lồng rừng | đèn lồng gỗ có quai và mái, bầu kính vàng sáng, bên trong có ngôi sao |
| `3-2.glb` | AskingMushroom | Nấm hay hỏi | nấm mũ đỏ chấm trắng, thân kem có mặt ngạc nhiên, trên mũ là dấu chấm hỏi bằng đất nặn |
| `3-3.glb` | StarWand | Đũa phép sao | đũa gỗ dựng chéo, đầu là ngôi sao vàng to, nơ hồng, vài hạt sáng |
| `3-4.glb` | TicaComet | Tí Tách | sao chổi nhỏ có mặt cười, đuôi dài mập uốn cong ba màu vàng, cam, xanh nhạt |
| `4-1.glb` | SpellBook | Sách phép | sách dày bìa xanh, gáy tím, góc vàng, sao vàng nổi trên bìa, dây đánh dấu đỏ, hơi mở |
| `4-2.glb` | Stardust | Bụi sao | lọ thuỷ tinh mập nút gỗ, bên trong đầy bụi tím và vài ngôi sao nhỏ nhiều màu |
| `4-3.glb` | LightRing | Vòng ánh sáng | vòng tròn vàng dựng đứng trên bệ nhỏ, ba viên tinh thể gắn trên vành, sao ở giữa |

## Yêu cầu
- Đọc ra ngay khi hình chỉ còn 56 điểm ảnh: khối to, ít chi tiết, không chi tiết nào mảnh hơn 0.05. Màu tương phản rõ giữa các phần.
- Món có mặt thì dựng luôn mắt, má, miệng bằng khối, to và rõ. Mắt đen có một đốm trắng.
- Khối lọt trong rộng 1.0, cao 1.0, sâu 0.8. Đáy ở Y = 0, tâm X và Z = 0, mặt đẹp nhất nhìn về +Z và hơi hướng lên.
- Kính trong lọ và đèn lồng thì làm đục màu sáng, vì vật liệu game không có trong suốt.
- Mỗi món tối đa 6000 tam giác, 350 KB, 1 vật liệu.
- Script: `tools/art/blender/stickers.py`, chạy lại được bằng một lệnh ghi ở đầu file. Dùng lại lớp `Toy` của `props.py` bằng cách import, đừng chép.

## Tự kiểm tra
1. Mỗi file: `node .agents/skills/higgsfield-3d/scripts/check-glb.mjs <file> --max-tris 6000 --max-kb 350 --max-size 1.0,1.0,0.8 --max-materials 1 --on-floor` phải ĐẠT.
2. Render bảng xem trước đủ 14 món ra `.e2e-shots/stickers-3d.png`, mở ra xem, tự chê và sửa ít nhất hai vòng.

## Không làm
- Không sửa file nào khác ngoài các file trên. Không đụng `js/`, `css/`, `assets/pixel/`, `tools/art/pixel/`: agent khác đang làm ở đó.
- Không commit, không push, không tải gì từ mạng. Không chữ, không logo. Không mèo, không bò.
- Máy đang thiếu RAM: chỉ chạy một Blender một lúc, không mở trình duyệt.

Trả lời ngắn: danh sách file, kết quả kiểm tra, món nào bạn chưa hài lòng.
