# Brief 4: Công trình biểu tượng của bốn đảo

> **Tạm dừng, chưa giao.** Phong cách đồ hoạ đang được chọn lại ([bảng phong cách](../../bang-phong-cach.webp)). Màu và cách tô trong prompt sẽ được viết lại theo phong cách đã chọn.

Mỗi đảo trên bản đồ cần một công trình để trẻ nhận ra chương đó từ xa. Hiện bản đồ dùng lại bụi cây, ốc, nấm và tinh thể của màn chơi.

**Giao cho:** agent chạy được Blender bằng Python (Codex là phù hợp nhất). Cần mở agent ngay trong thư mục SmartNodes.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ 3D cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy dựng 4 model GLB làm công trình biểu tượng cho 4 hòn đảo trên bản đồ, bằng Blender chạy qua script Python (blender --background --python).

ĐỌC TRƯỚC
- docs/briefs/3d/README.md: phong cách chung và quy định kỹ thuật
- js/paint.js: shader của game, để hiểu vì sao màu phải nằm trong màu đỉnh
- tools/art/models.py: bảng màu và cách tô bóng đang dùng
- Mở assets/models/kit.glb và assets/models/world.glb trong Blender để so phong cách

DỰNG 4 FILE, mỗi file 1 mesh, 1 node
1. landmark-meadow.glb, node LandmarkMeadow: cối xay gió nhỏ tròn trịa, thân kem #FBECCB, mái san hô #F0896A, bốn cánh vải, cửa gỗ tròn. Cánh đứng yên và là một phần của mesh.
2. landmark-hill.glb, node LandmarkHill: ngôi nhà nằm trong vỏ ốc sên khổng lồ, vỏ cam vàng #FFAB4A có đường xoắn #DD6F38, cửa tròn, ống khói nhỏ, hai cửa sổ sáng.
3. landmark-forest.glb, node LandmarkForest: nhà cây nấm ba tầng, mũ đỏ hồng #F2695F đốm kem, cầu thang gỗ quấn quanh thân, cửa sổ vàng ấm.
4. landmark-night.glb, node LandmarkNight: đài thiên văn mái vòm đặt trên cụm tinh thể tím #9A86F0, kính viễn vọng đồng chĩa lên trời, viền mái có sao nhỏ.

HÌNH KHỐI
- Đồ chơi vẽ tay: khối to, tròn, hơi méo như nặn bằng tay. Không có cạnh sắc, không có chi tiết mảnh hơn 0,03 đơn vị.
- Thu ảnh còn 120 px vẫn phân biệt được cả bốn chỉ bằng bóng đen.
- Thiết kế tự nghĩ ra, không giống công trình của game hay phim nào. Không chữ, không logo.

MÀU
- Vẽ vào thuộc tính màu đỉnh COLOR_0. Không texture, vì shader của game không đọc texture.
- Vẽ sẵn bóng: mặt trên sáng ngả vàng #FFF3C4, hốc và mặt dưới tối ngả hồng tím (màu gốc nhân 0.66, 0.50, 0.74). Không dùng màu đen.
- Mép lồi có viền sáng ấm mỏng.

KỸ THUẬT
- Mỗi model tối đa rộng 1.0, cao 1.3, sâu 1.0 đơn vị. Tối đa 4000 tam giác, 250 KB, 1 vật liệu.
- Y hướng lên, cửa chính nhìn về +Z, đáy ở Y = 0, tâm X và Z = 0. Áp dụng hết transform trước khi xuất.
- Pháp tuyến mượt, không mặt lật ngược, không mặt trong vô hình.
- Không kèm đèn, camera, nền hay animation.

BÀN GIAO
- GLB vào assets/models/incoming/
- Script dựng vào tools/art/blender/landmarks.py, chạy lại được bằng một lệnh, ghi lệnh đó ở đầu file.
- Ảnh .e2e-shots/landmarks.png: cả bốn model cạnh nhau, nhìn chéo từ trên xuống 35 độ, nền #9FDCCB.
- Thêm một dòng vào assets/CREDITS.md: tên file, công cụ, ngày.

TỰ KIỂM TRA, chạy cho từng file, phải ĐẠT mọi dòng:
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/landmark-meadow.glb --max-tris 4000 --max-kb 250 --max-size 1.0,1.3,1.0 --max-materials 1 --on-floor
Sau đó tự xem ảnh render và sửa ít nhất một vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa file trong js/, css/ hay các GLB đang có. Không commit, không push.

TRẢ LỜI: danh sách file, kết quả kiểm tra nguyên văn của cả bốn, đường dẫn ảnh, và điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] Cả bốn file ĐẠT.
- [ ] Nhìn ảnh, đoán đúng model nào của đảo nào mà không đọc tên.
- [ ] Đặt cạnh `Snail` và `Mushroom` không lạc tông.

Khi có file, nhắn tôi: *"Đã có landmark trong assets/models/incoming, gắn vào bản đồ"*. Chỗ gắn là danh sách `ISLES` trong `js/mapScene.js`.
