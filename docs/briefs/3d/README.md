# Brief 3D cho SmartNodes

> **Tạm dừng, chưa giao.** Phong cách đồ hoạ đang được chọn lại ([bảng phong cách](../../bang-phong-cach.webp)). Màu và cách tô trong prompt sẽ được viết lại theo phong cách đã chọn.

> **Trạng thái:** game đã có đủ model dựng bằng code (`tools/art/models.py`). Các brief này chỉ cần khi bạn muốn bản đẹp hơn do agent hoặc người làm 3D tạo. Đường chính là Codex với Blender. Higgsfield là tuỳ chọn, tốn credit.

Mỗi file trong thư mục này là một việc độc lập, giao được cho một agent hoặc một người làm 3D. Đọc trang này trước vì các quy định chung chỉ ghi ở đây.

| Thứ tự | Brief | Cần cho | Phụ thuộc |
|---|---|---|---|
| 1 | [Rồng con](01-rong-con.md) | Code Blocks, trang chủ | Bạn duyệt ảnh concept |
| 2 | [Bộ mê cung](02-bo-me-cung.md) | Code Blocks | Dùng cùng phong cách với ảnh concept đã duyệt |
| 3 | [Vật trang trí trang chủ](03-cong-trang-chu.md) | Trang chủ | Như trên |
| 4 | [Công trình biểu tượng của bốn đảo](04-bieu-tuong-dao.md) | Bản đồ | Không. **Nên giao trước** vì bản đồ đang phải dùng lại đồ của màn chơi |
| 5 | [Cây cối theo từng chương](05-cay-theo-chuong.md) | Màn chơi | Không. Hiện bốn chương dùng chung một loại bụi cây |

Brief 4 và 5 có sẵn prompt đầy đủ để dán thẳng cho agent. Nhạc nền có brief riêng: [nhac-nen.md](../nhac-nen.md).

Làm brief 1 đến bước ảnh concept, chờ duyệt, rồi mới làm các phần còn lại. Ảnh đó quyết định phong cách của cả bộ.

## Câu giao việc mẫu

```
Việc: Làm model theo docs/briefs/3d/01-rong-con.md, chỉ đến bước ảnh concept.
Đọc: docs/briefs/3d/README.md, docs/briefs/3d/01-rong-con.md, .agents/skills/higgsfield-3d/SKILL.md, tools/art/models.py
Trả về: ảnh trước, bên, sau của 3 phương án.
Xong khi: có đủ 9 ảnh và chưa tạo GLB nào.
```

## Phong cách chung

- Đồ chơi low-poly: khối to, cạnh bo nhẹ, nhìn rõ hình dáng khi thu còn 100 px.
- Hand-painted ban ngày: bóng đổ và mép sáng vẽ sẵn vào màu, bóng ngả hồng tím hoặc xanh chứ không đen. Xem mục 5 của `docs/AUDIT_AND_PLAN.md`.
- Rồng cam san hô `#FF8A55`, bụng vàng kem `#FFE2A0`, gai xanh ngọc `#4FCFC0`. Đá tím nhạt `#AAB4E2`, cỏ `#8FCB4E`, gỗ `#B98A68`.
- Vui và thân thiện với trẻ em. Không vũ khí, răng nanh nhọn, máu hay vẻ đe doạ.
- Hình dáng tự nghĩ ra, không giống nhân vật của phim, trò chơi hay thương hiệu nào.

Model mới phải đứng cạnh các model hiện có mà không lạc tông. Chụp màn hình game để so.

## Quy định kỹ thuật

| Mục | Yêu cầu |
|---|---|
| Định dạng | Một file `.glb` (glTF 2.0), mọi thứ nằm trong file |
| Đơn vị | 1 ô lưới = 1.0 đơn vị. Ứng dụng tự nhân tỉ lệ |
| Trục | Y hướng lên, mặt trước nhìn về +Z |
| Gốc toạ độ | Giữa đáy vật: đáy ở Y = 0, tâm X và Z = 0 |
| Màu | Vẽ vào màu đỉnh (`COLOR_0`), 1 vật liệu. Shader của game tự lo ánh sáng và chưa đọc texture |
| Không kèm theo | Đèn, camera, nền, vật thể ẩn, plugin riêng |
| Tên | Tiếng Anh, viết liền, đúng như brief ghi |

## Bàn giao

1. File đặt tại `assets/models/incoming/`.
2. Lệnh kiểm tra trong brief báo ĐẠT ở mọi dòng.
3. Một ảnh chụp model trên nền `#9FDCCB`.
4. Một dòng trong `assets/CREDITS.md`: tên file, công cụ, prompt, ngày, điều khoản sử dụng.
