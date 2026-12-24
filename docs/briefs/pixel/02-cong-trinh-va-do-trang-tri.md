# Công trình và đồ trang trí pixel

Mỗi hành tinh trên bản đồ cần một công trình riêng để trẻ nhận ra từ xa. Màn chơi cần thêm đồ trang trí đúng chủ đề, vì hiện các chương dùng chung cây và nấm.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ pixel art cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy vẽ 4 công trình và 12 đồ trang trí vũ trụ bằng script Python dùng Pillow.

ĐỌC TRƯỚC
- docs/briefs/pixel/README.md: phong cách, bảng màu, yêu cầu file
- Xem ảnh docs/briefs/pixel/mau.png để vẽ cùng tỉ lệ và cùng kiểu viền
- js/pixel/mapScene.js và js/pixel/scene.js: màu của từng hành tinh

CÔNG TRÌNH, mỗi file 72x80, đặt tại assets/pixel/incoming/
1. landmark-meadow.png: bệ phóng tên lửa trên đồng cỏ. Tháp đỡ xanh dương, tên lửa trắng mũi san hô, ba bình nhiên liệu vàng.
2. landmark-hill.png: trạm vũ trụ hình vỏ ốc sên khổng lồ, vỏ vàng xoắn san hô, cửa kính tròn, một ăng-ten.
3. landmark-forest.png: nhà nấm ba tầng, mũ đỏ chấm kem, cửa tròn xanh ngọc, hai cửa sổ vàng sáng.
4. landmark-night.png: đài thiên văn mái vòm tím có khe mở, kính viễn vọng trắng viền vàng, mọc trên cụm pha lê hồng.

ĐỒ TRANG TRÍ, một file assets/pixel/incoming/decor.png, 4 cột x 3 hàng, khung 40x40, cả ảnh 160x120
Hàng 1: cờ cắm trên đồng cỏ | vệ tinh nhỏ đáp đất | xe tự hành sáu bánh | chậu hoa mũ phi hành gia
Hàng 2: cây xoắn ốc màu cam | tảng đá có hoá thạch ốc | cụm nấm nhỏ phát sáng | cây dương xỉ cuộn xanh ngọc
Hàng 3: cụm pha lê xanh | đèn lồng sao | sao băng rơi cắm xuống đất | trứng rồng chấm bi

CĂN KHUNG
- Vật đứng giữa bề ngang khung, đáy nằm ở hàng pixel áp chót. Chừa ít nhất 1 pixel trống ở mép trên, trái và phải.
- Công trình phân biệt được chỉ bằng bóng đen khi xem ở cỡ thật.
- Cả 16 hình cùng hướng sáng: từ trên bên trái.

BÀN GIAO
- 5 file PNG trên
- tools/art/pixel/props.py, chạy lại được bằng một lệnh, ghi lệnh ở đầu file
- .e2e-shots/props-pixel.png: tất cả phóng to 4 lần trên nền #7F9DEC
- Một dòng trong assets/CREDITS.md

TỰ KIỂM TRA, phải ĐẠT mọi dòng. Chạy lệnh đầu cho cả bốn công trình
node tools/art/check-sprite.mjs assets/pixel/incoming/landmark-meadow.png --size 72x80 --frame 72x80 --max-colors 32
node tools/art/check-sprite.mjs assets/pixel/incoming/decor.png --size 160x120 --frame 40x40 --max-colors 40
Sau đó tự mở ảnh ra xem, sửa ít nhất hai vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa file trong js/ hay css/. Không commit, không push.

TRẢ LỜI: kết quả kiểm tra nguyên văn, đường dẫn ảnh, điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] Năm lệnh kiểm tra báo ĐẠT.
- [ ] Đoán đúng công trình nào của hành tinh nào mà không đọc tên.

Xong thì nhắn: *"Đã có công trình và decor trong assets/pixel/incoming, ghép vào game"*.
