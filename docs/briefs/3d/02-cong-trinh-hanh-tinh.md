# Brief 2: Công trình của bốn hành tinh

Mỗi hành tinh trên bản đồ cần một công trình để trẻ nhận ra chương đó từ xa. Hiện bản đồ dùng lại tên lửa, ốc, nấm và pha lê của màn chơi.

**Giao cho:** agent chạy được Blender bằng Python. Làm độc lập với brief 1.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ 3D cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy dựng 4 công trình đồ chơi nhựa bóng cho 4 hành tinh trên bản đồ, bằng Blender chạy qua script Python (blender --background --python).

ĐỌC TRƯỚC
- docs/briefs/3d/README.md: phong cách, bảng màu và quy định kỹ thuật
- js/toyKit.js: các đồ chơi đang có (Rocket, Snail, Mushroom, Crystal) để cùng ngôn ngữ hình khối
- js/vinyl.js: shader nhựa bóng, để hiểu vì sao màu phải phẳng

DỰNG 4 FILE, mỗi file 1 mesh, 1 node
1. landmark-meadow.glb, node LandmarkMeadow: bệ phóng tên lửa. Tháp đỡ xanh dương #3F6BFF bo tròn, tên lửa trắng mũi san hô đứng cạnh, ba bình nhiên liệu tròn vàng ở chân.
2. landmark-hill.glb, node LandmarkHill: trạm vũ trụ hình vỏ ốc khổng lồ, vỏ vàng #FFC21A có đường xoắn san hô nổi, cửa kính tròn xanh nhạt, một ăng-ten đầu bi.
3. landmark-forest.glb, node LandmarkForest: nhà nấm ba tầng, mũ đỏ #FF4F5E chấm trắng to, thân kem, cửa tròn xanh ngọc, hai cửa sổ vàng.
4. landmark-night.glb, node LandmarkNight: đài thiên văn mái vòm tím #8F6BFF có khe mở, kính viễn vọng trắng viền vàng chĩa lên, mọc trên ba khối pha lê xanh nhạt #6FD6FF.

HÌNH KHỐI
- Khối tròn, phồng, mép bo rộng. Không chi tiết mảnh hơn 0,04 đơn vị.
- Thu còn 120 px vẫn phân biệt được cả bốn chỉ bằng bóng đen.

KỸ THUẬT
- Mỗi model tối đa rộng 1.0, cao 1.3, sâu 1.0. Tối đa 6000 tam giác, 350 KB, 1 vật liệu
- Màu nằm trong COLOR_0, mỗi vùng một màu phẳng, không texture, không vẽ sẵn bóng
- Y hướng lên, cửa nhìn về +Z, đáy ở Y = 0, tâm X và Z = 0. Áp dụng hết transform trước khi xuất

BÀN GIAO
- Bốn GLB vào assets/models/incoming/
- tools/art/blender/landmarks.py, chạy lại được bằng một lệnh, ghi lệnh ở đầu file
- .e2e-shots/landmarks.png: cả bốn cạnh nhau, nhìn chéo từ trên xuống 35 độ, nền #A9C6FF
- Một dòng trong assets/CREDITS.md

TỰ KIỂM TRA, chạy cho từng file, phải ĐẠT mọi dòng:
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/landmark-meadow.glb --max-tris 6000 --max-kb 350 --max-size 1.0,1.3,1.0 --max-materials 1 --on-floor
Sau đó tự xem ảnh render và sửa ít nhất một vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa file trong js/, css/ hay GLB đang có. Không commit, không push.

TRẢ LỜI: danh sách file, kết quả kiểm tra nguyên văn của cả bốn, đường dẫn ảnh, và điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] Cả bốn file ĐẠT.
- [ ] Nhìn ảnh, đoán đúng model nào của hành tinh nào mà không đọc tên.

Khi có file, nhắn tôi: *"Đã có landmark trong assets/models/incoming, gắn vào bản đồ"*. Chỗ gắn là danh sách `ISLES` trong `js/mapScene.js`.
