# Brief 3D cho SmartNodes

Mỗi file trong thư mục này là một việc độc lập, giao được cho một agent hoặc một người làm 3D. Đọc trang này trước vì các quy định chung chỉ ghi ở đây.

| Thứ tự | Brief | Cần cho | Phụ thuộc |
|---|---|---|---|
| 1 | [Rồng con](01-rong-con.md) | Code Blocks, trang chủ | Bạn duyệt ảnh concept |
| 2 | [Bộ mê cung](02-bo-me-cung.md) | Code Blocks | Dùng cùng phong cách với ảnh concept đã duyệt |
| 3 | [Hai cổng trang chủ](03-cong-trang-chu.md) | Trang chủ | Như trên |

Làm brief 1 đến bước ảnh concept, chờ duyệt, rồi mới làm các phần còn lại. Ảnh đó quyết định phong cách của cả bộ.

## Câu giao việc mẫu

```
Việc: Làm model theo docs/briefs/3d/01-rong-con.md, chỉ đến bước ảnh concept.
Đọc: docs/briefs/3d/README.md, docs/briefs/3d/01-rong-con.md, .agents/skills/higgsfield-3d/SKILL.md
Trả về: ảnh trước, bên, sau của 3 phương án, kèm số credit đã dùng.
Xong khi: có đủ 9 ảnh và chưa tạo GLB nào.
```

## Phong cách chung

- Đồ chơi low-poly: khối to, cạnh bo nhẹ, nhìn rõ hình dáng khi thu còn 100 px.
- Màu phẳng, ấm và tươi trên nền không gian xanh tím đậm `#1B1840`. Rồng màu cam san hô `#FF7A4D`, bụng vàng `#FFD166`. Điểm nhấn là xanh ngọc `#3DDBD9` và tím `#9B7BFF`.
- Vui và thân thiện với trẻ em. Không vũ khí, răng nanh nhọn, máu hay vẻ đe doạ.
- Hình dáng tự nghĩ ra, không giống nhân vật của phim, trò chơi hay thương hiệu nào.

Các màu này là đề xuất, sẽ chốt khi bạn duyệt ảnh concept.

## Quy định kỹ thuật

| Mục | Yêu cầu |
|---|---|
| Định dạng | Một file `.glb` (glTF 2.0), mọi thứ nằm trong file |
| Đơn vị | 1 ô lưới = 1.0 đơn vị. Ứng dụng tự nhân tỉ lệ |
| Trục | Y hướng lên, mặt trước nhìn về +Z |
| Gốc toạ độ | Giữa đáy vật: đáy ở Y = 0, tâm X và Z = 0 |
| Vật liệu | PBR metallic-roughness, tối đa 2 vật liệu |
| Texture | Tối đa 1024×1024, dạng PNG hoặc WebP |
| Không kèm theo | Đèn, camera, nền, vật thể ẩn, plugin riêng |
| Tên | Tiếng Anh, viết liền, đúng như brief ghi |

## Bàn giao

1. File đặt tại `assets/models/incoming/`.
2. Lệnh kiểm tra trong brief báo ĐẠT ở mọi dòng.
3. Một ảnh chụp model trên nền `#1B1840`.
4. Một dòng trong `assets/CREDITS.md`: tên file, công cụ, prompt, ngày, điều khoản sử dụng.
