# Đơn đặt hàng: 8 món đồ chơi 3D cho Phần 2 của truyện

Người dùng rất thích 30 món trong `docs/briefs/3d/01-sticker.md` và `02-sticker-moi.md` (file ở `assets/models/incoming/stickers/`
và `stickers2/`, script `tools/art/blender/stickers.py`, `stickers2.py`). Làm thêm 8 món **cùng một bộ, cùng chất liệu đất nặn bóng,
cùng bảng màu, cùng cỡ**. Game tự chụp từng món thành hình pixel 64 x 64 rồi thêm viền trắng, nên bạn chỉ cần giao mẫu 3D.

## Bối cảnh
SmartNodes là game dạy trẻ 7 đến 10 tuổi lập trình. Phần 2 "Ngọn đèn cuối trời": Rồng Con nhận được lá thư trong chai của Bíp, một bạn
rô-bốt nhỏ gác hải đăng. Cả nhóm đi qua Hành tinh Mây Trôi rồi tới Hành tinh Hải Đăng để thắp lại ngọn đèn.

## Giao gì
Mỗi món một file trong thư mục mới `assets/models/incoming/stickers3/`, mỗi file 1 node, 1 mesh, màu gắn vào đỉnh như hai bộ cũ.

| File | Node | Món | Gợi ý |
|---|---|---|---|
| `bottle.glb` | LetterBottle | Thư trong chai | chai mập màu xanh ngọc nhạt nằm nghiêng, nút bần nâu, cuộn giấy kem buộc dây đỏ nhìn rõ qua mặt trước (đặt nổi ra ngoài, không làm trong suốt), một ngôi sao vàng nhỏ dán trên thân chai |
| `granny.glb` | GrannyCloud | Bà Mây Chậm | cụm mây trắng tròn phồng có mặt cười hiền, má hồng, kính tròn vàng, khăn choàng tím nhạt, búi tóc bằng một cục mây nhỏ |
| `foglamp.glb` | FogLantern | Đèn trong sương | đèn lồng xách tay khung đồng, kính vàng ấm, đứng giữa hai cụm sương xanh nhạt |
| `ferry.glb` | CloudFerry | Phà mây | chiếc thuyền đáy bằng mây trắng, mạn gỗ thấp, cột buồm có buồm kem in ngôi sao san hô, cờ đỏ nhỏ |
| `beep.glb` | Beep | Bíp | rô-bốt nhỏ thấp tròn: thân hình viên thuốc màu kem, dải bụng xanh ngọc, mặt là màn hình tròn xanh đậm với hai mắt vàng to sáng và miệng cười, ăng-ten ngắn có quả cầu san hô, hai tay ngắn xanh ngọc giơ lên, hai bánh xe tròn thấp |
| `basket.glb` | CrystalBasket | Giỏ tinh thể | giỏ đan nâu có quai, đầy tinh thể xanh ngọc, hồng, tím to nhỏ khác nhau |
| `twodoor.glb` | TwoFriendDoor | Cửa hai người | cổng vòm đá tím có cánh cửa xanh hé mở, hai bên là hai nút tròn san hô và vàng, trên đỉnh có trái tim hồng |
| `lighthouse.glb` | Lighthouse | Hải đăng sáng | tháp mập sọc kem và san hô, buồng đèn vàng sáng, mái chóp xanh dương, hai vệt sáng vàng mập toả hai bên, chân là mỏm đá |

## Yêu cầu, tự kiểm tra, không làm
Giống hệt `docs/briefs/3d/01-sticker.md`: khối to ít chi tiết, đọc ra ở 56 điểm ảnh, mặt nhân vật bằng khối to và rõ, lọt trong
1.0 x 1.0 x 0.8, đáy ở Y = 0, mặt đẹp nhất nhìn về +Z, tối đa 6000 tam giác, 350 KB, 1 vật liệu, không trong suốt.
- Script mới: `tools/art/blender/stickers3.py`, dùng lại lớp và hàm có sẵn như `stickers2.py` đã làm; không chép, không sửa các file cũ.
- Mỗi file phải ĐẠT: `node .agents/skills/higgsfield-3d/scripts/check-glb.mjs <file> --max-tris 6000 --max-kb 350 --max-size 1.0,1.0,0.8 --max-materials 1 --on-floor`
- Render bảng xem trước 8 món ra `.e2e-shots/stickers3-3d.png`, mở ra xem, tự chê và sửa ít nhất hai vòng.
- Không sửa file nào khác. Không commit, không push, không đổi nhánh, không tải gì từ mạng. Không chữ, không số, không logo, không mèo, không bò.
- Máy đang thiếu RAM: chỉ chạy một Blender một lúc, không mở trình duyệt.

Trả lời ngắn: danh sách file, kết quả kiểm tra, món nào bạn chưa hài lòng.
