# Chạy thử: rồng con và bốn món đồ chơi

Một lượt giao nhỏ để xem agent làm đẹp tới đâu trước khi giao hết. Kết quả gồm rồng mới, một công trình, ba món trang trí và một trang xem thử có rồng cũ đứng cạnh rồng mới.

**Giao cho:** Codex. Antigravity hoặc Claude Code cũng được. Mở agent ngay trong thư mục SmartNodes.

Bản này đã gồm rồng của [brief 1](01-rong-con.md) và bệ phóng tên lửa của [brief 2](02-cong-trinh-hanh-tinh.md), đừng giao trùng cùng lúc.

## Prompt, dán nguyên khối

```
Bạn là hoạ sĩ 3D cho SmartNodes, một game dạy lập trình cho trẻ 7–10 tuổi, điều khiển bằng tay qua camera. Hãy dựng thử 5 model đồ chơi nhựa bóng bằng Blender chạy qua script Python, rồi làm một trang xem thử.

ĐỌC TRƯỚC
- docs/briefs/3d/README.md: phong cách, bảng màu, quy định kỹ thuật, cách chạy Blender trên máy này
- js/vinyl.js: shader nhựa bóng của game. Nó chỉ đọc màu đỉnh và pháp tuyến, tự lo bóng râm và độ bóng
- js/toyDragon.js: game xoay từng bộ phận của rồng bằng code
- js/toyKit.js: đồ chơi đang có. Đồ mới phải đứng cạnh mà không lạc

A. RỒNG CON: assets/models/incoming/dragon.glb
Nhập assets/models/dragon.glb vào Blender và render ra xem trước. Bản đó có bốn điểm yếu cần sửa: màu loang ở ranh giới, bụng sần vảy, sừng và gai nhọn, cánh rách mép như dơi.

Hình dáng
- Búp bê vinyl mũm mĩm: đầu to gần nửa chiều cao, thân quả lê, tay chân ngắn, đuôi ngắn mập.
- Mõm ngắn tròn, má phính, miệng cười một nét, hai lỗ mũi nhỏ.
- Hai sừng ngắn, mập, đầu tròn. Dãy gai tròn từ đỉnh đầu xuống đuôi. Cánh nhỏ, mép lượn tròn. Bụng là một mảng trơn hơi phồng.
- Trẻ nhìn rồng từ sau lưng, chéo từ trên xuống 52 độ, gần suốt màn chơi. Nhìn góc đó phải biết ngay rồng quay về đâu.

Màu, mỗi vùng một màu phẳng
- Thân, đầu, tay, chân, đuôi #FF6A3D. Bụng, mõm dưới, màng cánh #FFF0D6
- Gai #2EC4B6. Sừng, móng #FFFFFF. Lỗ mũi, nét miệng #8A2F3C

Các node, tên đúng từng chữ. Gốc node là tâm xoay, tính theo node cha, trục glTF (Y lên, mặt trước +Z)
- Dragon (node rỗng): 0, 0, 0
- Body, con của Dragon: 0, 0, 0
- LegL / LegR, con của Dragon: ±0.135, 0.218, 0.01
- Head, con của Body: 0, 0.66, 0.02
- ArmL / ArmR, con của Body: ±0.19, 0.55, 0.06
- WingL / WingR, con của Body: ±0.075, 0.56, -0.15
- Tail, con của Body: 0, 0.27, -0.17
- Smile, con của Head: 0, 0, 0 (miệng và lỗ mũi)
- L ở phía +X. Mọi node không xoay, không phóng.

Tư thế gốc: tay buông thẳng xuống, cánh xoè ngang hai bên, đuôi hướng ra sau. Game tự xoay từ tư thế này.

Khớp và mắt
- Đầu khớp của mỗi phần là khối tròn cắm sâu vào thân, xoay 40 độ mọi chiều vẫn không hở.
- Không dựng mắt. Game gắn mắt vào Head tại (±0.146, 0.277, 0.2), mỗi mắt rộng 0.19, cao 0.22. Chừa mặt phẳng nhẹ ở đó để mắt không chìm vào đầu.

Cỡ: cao 1.36 (sai lệch dưới 3%), đáy bàn chân ở Y = 0.

B. BỐN MÓN ĐỒ CHƠI, mỗi file 1 node, 1 mesh, đặt tại assets/models/incoming/
1. landmark-meadow.glb, node LandmarkMeadow: bệ phóng tên lửa. Tháp đỡ #3F6BFF bo tròn, tên lửa trắng mũi #FF6A3D đứng cạnh, ba bình nhiên liệu tròn #FFC21A ở chân. Tối đa rộng 1.0, cao 1.3, sâu 1.0.
2. decor-satellite.glb, node DecorSatellite: vệ tinh nhỏ đáp trên ba chân mập. Thân #FFFFFF, hai cánh pin #3F6BFF, chảo ăng-ten #FFC21A.
3. decor-rover.glb, node DecorRover: xe tự hành sáu bánh tròn to. Thân #2EC4B6, bánh #1C2B6B, một ống nhòm hai mắt tròn trên đầu.
4. decor-egg.glb, node DecorEgg: trứng rồng #FFF0D6 có chấm to #FF7AB8, nằm trong ổ tròn #8F6BFF.
Món 2 đến 4 tối đa rộng 0.8, cao 1.0, sâu 0.8.
Mọi món: đáy ở Y = 0, tâm X và Z = 0, mặt đẹp nhất nhìn về +Z. Không chi tiết mảnh hơn 0.04. Thu còn 80 px vẫn nhận ra.

C. TRANG XEM THỬ: tools/art/preview.html, mở bằng http://localhost:8000/tools/art/preview.html
- Dùng đúng createLight và vinyl của js/vinyl.js, nền #A9C6FF, camera chéo 52 độ, kéo chuột để xoay. Chép importmap từ tools/art/logo.html và thêm <base href="/">.
- Hàng trên: rồng đang dùng bên trái, rồng mới bên phải, cùng chạy một động tác. Có nút: đứng, walk, wave, bump, dance, celebrate, air. Có nút xem từ sau lưng.
- Hàng dưới: bốn món mới xen với Rocket, Snail, Mushroom của ToyKit để so phong cách.
- Để ToyDragon nạp rồng mới mà không sửa js/: tạo rồng cũ, chờ ready, rồi gọi THREE.DefaultLoadingManager.setURLModifier đổi "assets/models/dragon.glb" thành "assets/models/incoming/dragon.glb" trước khi tạo rồng thứ hai.
- Thiếu file nào thì ghi tên file đó lên màn hình, phần còn lại vẫn chạy.

BÀN GIAO
- 5 file GLB và trang xem thử ở trên
- tools/art/blender/dragon.py và tools/art/blender/props.py. Mỗi script chạy lại được bằng một lệnh, ghi lệnh ở đầu file
- .e2e-shots/dragon.png: bốn góc trước, bên, sau, và sau lưng chéo xuống 52 độ
- .e2e-shots/preview.png: ảnh chụp trang xem thử. Dùng open, goto, shot trong tests/e2e/browser.mjs để chụp
- Thêm dòng cho các file mới vào assets/CREDITS.md

TỰ KIỂM TRA
1. Mọi dòng phải ĐẠT:
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 17000 --max-kb 900 --max-size 1.2,1.4,1.2 --max-materials 1
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/landmark-meadow.glb --max-tris 6000 --max-kb 350 --max-size 1.0,1.3,1.0 --max-materials 1 --on-floor
Với ba file decor, dùng: --max-tris 3000 --max-kb 180 --max-size 0.8,1.0,0.8 --max-materials 1 --on-floor
2. So tên, node cha và gốc của từng node trong rồng mới với bản cũ, in bảng chênh lệch. Phải bằng 0.
3. Xoay tay, chân, cánh, đuôi 40 độ hai chiều rồi render. Không chỗ nào hở.
4. Mở ảnh ra xem, tự chê, sửa ít nhất hai vòng. Rồng mới phải đẹp hơn rồng cũ khi đứng cạnh nhau trong trang xem thử.
5. npm test vẫn đạt, và trang xem thử không có lỗi trong console.

KHÔNG LÀM
- Không sửa file nào trong js/, css/, hay GLB đang có trong assets/models/.
- Không tải model từ mạng, không bắt chước nhân vật có sẵn. Không chữ, không logo, không vũ khí.
- Không commit, không push.

TRẢ LỜI: kết quả kiểm tra nguyên văn, bảng so gốc node, đường dẫn các ảnh, và những điểm bạn chưa hài lòng.
```

## Bạn xem gì khi agent xong

Mở <http://localhost:8000/tools/art/preview.html>.

- [ ] Rồng mới đẹp hơn rồng cũ, màu không loang.
- [ ] Bấm xem từ sau lưng, vẫn biết rồng quay về đâu.
- [ ] Bấm *celebrate* và *air*: vai, hông, cánh không hở.
- [ ] Bốn món mới trông cùng một bộ với tên lửa, ốc, nấm đang có.

Ưng thì nhắn: *"Gắn model trong assets/models/incoming vào game"*. Chưa ưng thì chụp màn hình trang này, khoanh chỗ cần sửa và gửi lại cho agent.
