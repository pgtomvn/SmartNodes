# Brief 5: Cây cối theo từng chương

> **Tạm dừng, chưa giao.** Phong cách đồ hoạ đang được chọn lại ([bảng phong cách](../../bang-phong-cach.webp)). Màu và cách tô trong prompt sẽ được viết lại theo phong cách đã chọn.

Bốn chương đang dùng chung một loại bụi cây xanh, chỉ khác màu nắng. Bộ này cho mỗi chương một loại cây riêng để bối cảnh đổi hẳn.

**Giao cho:** agent chạy được Blender bằng Python. Làm độc lập với brief 4.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ 3D cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy dựng một file GLB chứa 6 loại cây trang trí cho 3 chương, bằng Blender chạy qua script Python (blender --background --python).

ĐỌC TRƯỚC
- docs/briefs/3d/README.md: phong cách chung và quy định kỹ thuật
- tools/art/models.py: xem bush(), grass(), flowers(), mushroom() để biết cách làm lá và màu hiện tại
- js/paint.js: phần uWind. Game tự làm cây đung đưa; đỉnh càng xa gốc toạ độ càng lắc nhiều, nên gốc cây phải nằm đúng tại (0, 0, 0)

FILE: assets/models/incoming/flora.glb, 6 node cấp cao nhất, mỗi node 1 mesh, tất cả đặt tại gốc toạ độ
Chương 2, đồi buổi chiều
1. BushHill: bụi tròn lá mùa thu, từ cam #F0934A tới vàng #FFD866
2. GrassHill: cụm bông lau vàng kem, 8–12 bông
Chương 3, rừng chạng vạng
3. BushForest: bụi dương xỉ tròn, xanh ngọc #3F9A8C tới tím nhạt #B9A6DA
4. GrassForest: cụm 5 nấm nhỏ mũ xanh ngọc sáng #7FF5EA, thân trắng
Chương 4, đêm tinh thể
5. BushNight: bụi tròn, giữa các lá là tinh thể nhỏ hồng tím #C58BFF, lá xanh lam #5F7FD0
6. GrassNight: cụm hoa chuông phát sáng #CFE0FF, cuống cong

HÌNH KHỐI
- Khối tròn trịa, lá to và rõ, xếp như vảy. Nhìn từ trên xuống 50 độ vẫn đẹp vì đó là góc camera của game.
- Bush: rộng và sâu tối đa 1.0, cao tối đa 0.9. Grass: rộng và sâu tối đa 0.8, cao tối đa 0.7.

MÀU
- Vẽ vào COLOR_0, không texture. Ngọn sáng ấm, phần khuất tối ngả xanh hoặc tím, không dùng màu đen.
- Tông tươi và thân thiện, kể cả chương đêm. Không u ám.

KỸ THUẬT
- Bush tối đa 2000 tam giác mỗi node, Grass tối đa 600. Cả file tối đa 9000 tam giác, 600 KB, 1 vật liệu.
- Y hướng lên, đáy ở Y = 0. Lá là mặt đơn, game vẽ hai mặt. Pháp tuyến của lá hướng ra ngoài khối để ánh sáng mềm.
- Không kèm đèn, camera, nền hay animation.

BÀN GIAO
- flora.glb như trên, script dựng tại tools/art/blender/flora.py chạy lại được bằng một lệnh
- Ảnh .e2e-shots/flora.png: 6 cây thành hai hàng, nhìn từ trên xuống 50 độ, nền #C99A6C
- Thêm một dòng vào assets/CREDITS.md: tên file, công cụ, ngày

TỰ KIỂM TRA, phải ĐẠT mọi dòng:
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/flora.glb --max-tris 9000 --max-kb 600 --max-size 1.0,0.9,1.0 --max-materials 1
Sau đó tự xem ảnh render và sửa ít nhất một vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa file trong js/, css/ hay các GLB đang có. Không commit, không push.

TRẢ LỜI: số tam giác từng node, kết quả kiểm tra nguyên văn, đường dẫn ảnh, và điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] File ĐẠT và đủ 6 node đúng tên.
- [ ] Nhìn ảnh chụp, phân biệt được ba chương chỉ bằng cây.
- [ ] Trên nền đất nâu của sân chơi, cây không lấn át lối đi và ngôi sao.

Khi có file, nhắn tôi: *"Đã có flora.glb trong assets/models/incoming, gắn vào màn chơi"*. Chỗ gắn là `_buildClearing` trong `js/codeScene.js` và `js/themes.js`.
