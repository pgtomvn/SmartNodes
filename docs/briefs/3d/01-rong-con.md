# Brief 1: Rồng con

Nhân vật chính, có mặt ở mọi màn hình. Bản hiện tại (`assets/models/dragon.glb`) dựng bằng code: chạy tốt, nhưng ranh giới màu còn loang và khối chưa mịn như đồ chơi thật.

**Giao cho:** agent chạy được Blender bằng Python. Codex là phù hợp nhất.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ 3D cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi. Hãy dựng lại nhân vật chính, một chú rồng con bằng nhựa bóng, bằng Blender chạy qua script Python (blender --background --python).

ĐỌC TRƯỚC
- docs/briefs/3d/README.md: phong cách, bảng màu và quy định kỹ thuật
- js/toyDragon.js: game điều khiển từng bộ phận bằng code. Tên và tâm xoay phải khớp
- js/vinyl.js: shader nhựa bóng, để hiểu vì sao màu phải phẳng
- Mở assets/models/dragon.glb trong Blender: ghi lại vị trí gốc của từng node và kích thước. Bản mới thay thẳng vào chỗ đó

HÌNH DÁNG
- Hai chân, đầu to bằng khoảng 45% chiều cao, thân hình quả lê, đuôi ngắn mập, cánh nhỏ xinh. Tỉ lệ như búp bê vinyl.
- Mõm ngắn tròn hơi nhô, hai lỗ mũi nhỏ, miệng cười một nét. Má phúng phính.
- Hai sừng ngắn mũm mĩm, đầu tròn, ngả ra sau. Dãy gai tròn từ đỉnh đầu xuống đuôi.
- Nhìn chéo từ trên xuống 52 độ và từ sau lưng, đây là góc camera của game, vẫn biết ngay rồng quay về đâu.
- Bụng là một mảng trơn hơi phồng, không vân vảy.

MÀU, mỗi vùng một màu phẳng, ranh giới sắc nét
- Thân, đầu, tay, chân, đuôi: #FF6A3D. Bụng, mõm dưới, màng cánh: #FFF0D6
- Gai lưng: #2EC4B6. Sừng, móng: #FFFFFF. Lỗ mũi, nét miệng: #8A2F3C

CÁC PHẦN RỜI, tên node đúng từng chữ
- Body, Head, ArmL, ArmR, LegL, LegR, WingL, WingR, Tail, Smile
- Quan hệ cha con, tâm xoay (gốc của từng node) và phía L/R giữ y hệt dragon.glb hiện tại. L là phía +X
- Đầu khớp của mỗi phần là khối tròn cắm sâu vào thân, để xoay 40 độ vẫn không hở
- Mắt do game tự gắn vào Head tại (±0.146, 0.277, 0.2) so với gốc Head, rộng khoảng 0.19. Chừa mặt phẳng nhẹ ở đó, không dựng mắt

KỸ THUẬT
- Bao ngoài tối đa 1.2 x 1.4 x 1.2, chiều cao bằng bản hiện tại (sai lệch dưới 3%). Đáy bàn chân ở Y = 0
- Tối đa 17000 tam giác, 900 KB, 1 vật liệu, màu nằm trong COLOR_0, không texture, không xương, không animation

BÀN GIAO
- assets/models/incoming/dragon.glb
- tools/art/blender/dragon.py, chạy lại được bằng một lệnh, ghi lệnh ở đầu file
- .e2e-shots/dragon.png: bốn góc trước, bên, sau, và chéo từ trên xuống 52 độ, nền #A9C6FF
- Một dòng trong assets/CREDITS.md

TỰ KIỂM TRA
1. node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 17000 --max-kb 900 --max-size 1.2,1.4,1.2 --max-materials 1
2. So tên node và gốc của từng node với bản cũ, in ra bảng chênh lệch. Phải bằng 0, hoặc giải thích.
3. Xoay tay, chân, đuôi, cánh 40 độ hai chiều, render lại, không chỗ nào hở.
4. Xem ảnh render và sửa ít nhất hai vòng trước khi báo xong.

KHÔNG LÀM
- Không sửa js/, css/ hay dragon.glb đang dùng. Không commit, không push.

TRẢ LỜI: kết quả kiểm tra nguyên văn, bảng so gốc node, đường dẫn ảnh, và điều gì bạn chưa hài lòng.
```

## Nghiệm thu

- [ ] Lệnh kiểm tra báo ĐẠT ở mọi dòng.
- [ ] Đẹp hơn bản hiện tại khi đặt hai ảnh cạnh nhau.
- [ ] Che mắt đi, nhìn từ sau vẫn chỉ đúng hướng mặt.

Khi có file, nhắn tôi: *"Đã có dragon.glb trong assets/models/incoming, gắn vào game"*.
