# Rồng con pixel

Bản trong game được ghép từ hình tròn và đa giác nên hơi cứng và hầu như chỉ có một tư thế. Bản mới có hoạt hình từng khung.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ pixel art cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy vẽ bộ hoạt hình cho nhân vật chính, một chú rồng con, bằng script Python dùng Pillow.

ĐỌC TRƯỚC
- docs/briefs/pixel/README.md: phong cách, bảng màu, yêu cầu file
- Xem ảnh docs/briefs/pixel/mau.png: hàng trên cùng là rồng hiện tại
- js/pixel/sprites.js, hàm dragonPx: hình đang dùng

NHÂN VẬT
- Rồng con mũm mĩm, đầu to bằng nửa chiều cao. Thân san hô, bụng và mõm kem, hai sừng trắng, gai lưng xanh ngọc, cánh nhỏ màu kem, má hồng, mắt to màu mực có đốm sáng trắng.
- Giữ đúng nhân vật này, vẽ đẹp hơn: dáng mềm hơn, tay chân rõ, biểu cảm đáng yêu.
- Nhìn từ sau lưng vẫn biết ngay rồng quay về đâu. Trẻ nhìn lưng nó gần như suốt màn chơi, nên hướng lưng quan trọng nhất.

HAI FILE, cùng bố cục, vẽ riêng từng cỡ chứ không phóng to
1. assets/pixel/incoming/dragon-36.png: khung 36x36, cả ảnh 144x360
2. assets/pixel/incoming/dragon-72.png: khung 72x72, cả ảnh 288x720, nhiều chi tiết hơn (dùng ở trang chủ và lúc thắng)

BỐ CỤC: 4 cột là 4 khung hình, 10 hàng là 10 động tác
Hàng 1: đứng thở, nhìn từ sau lưng
Hàng 2: đứng thở, quay sang trái
Hàng 3: đứng thở, nhìn từ trước. Khung 4 nhắm mắt
Hàng 4: nhảy một bước, từ sau lưng: nhún, bật, trên không, chạm đất
Hàng 5: nhảy một bước, sang trái
Hàng 6: nhảy một bước, từ trước
Hàng 7: đụng tường, từ sau lưng: lao tới, dội lại, choáng, lắc đầu
Hàng 8: đụng tường, sang trái
Hàng 9: đụng tường, từ trước
Hàng 10: ăn mừng, từ trước: nhún, giơ hai tay, nhảy xoè cánh cười to, đáp xuống
Không vẽ hướng phải, game tự lật hình.

CĂN KHUNG
- Giữa hai bàn chân nằm ở giữa bề ngang khung. Khi đứng, hàng pixel dưới cùng của bàn chân là hàng áp chót của khung.
- Khung đang ở trên không: chỉ đổi tư thế, không nâng cả hình lên, vì game tự nâng. Chân co lại là đủ.
- Chừa ít nhất 1 pixel trống ở mép trên, trái và phải.
- Khung 1 và khung 4 của hàng đứng thở nối nhau không giật.

BÀN GIAO
- Hai file PNG trên
- tools/art/pixel/dragon.py, chạy lại được bằng một lệnh, ghi lệnh ở đầu file
- .e2e-shots/dragon-pixel.png: cả hai bảng phóng to 4 lần trên nền #7F9DEC
- .e2e-shots/dragon-pixel.gif: các động tác chạy 6 khung mỗi giây, phóng to 4 lần
- Một dòng trong assets/CREDITS.md

TỰ KIỂM TRA, phải ĐẠT mọi dòng
node tools/art/check-sprite.mjs assets/pixel/incoming/dragon-36.png --size 144x360 --frame 36x36 --max-colors 24
node tools/art/check-sprite.mjs assets/pixel/incoming/dragon-72.png --size 288x720 --frame 72x72 --max-colors 24
Sau đó tự mở ảnh và GIF ra xem, sửa ít nhất hai vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa file trong js/ hay css/. Không commit, không push.

TRẢ LỜI: kết quả kiểm tra nguyên văn, đường dẫn ảnh và GIF, điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] Hai lệnh kiểm tra báo ĐẠT.
- [ ] Đẹp hơn rồng hiện tại khi đặt cạnh nhau ở cỡ thật.
- [ ] Che màu đi, vẫn phân biệt được lưng, trái và mặt.

Xong thì nhắn: *"Đã có dragon-36 và dragon-72 trong assets/pixel/incoming, ghép vào game"*.
