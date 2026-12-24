# Brief 3D cho SmartNodes

Game đã có đủ model: rồng tạc bằng `tools/art/models.py`, mọi đồ vật khác dựng bằng khối cơ bản trong `js/toyKit.js`. Hai brief dưới đây là chỗ một agent có Blender làm đẹp hơn hẳn được. Ô sân, thiên thạch, cây, nấm đã hợp phong cách, không cần giao.

| Brief | Được gì | Nên giao |
|---|---|---|
| [Rồng con](01-rong-con.md) | Nhân vật chính mịn và sắc nét hơn | Trước |
| [Công trình của bốn hành tinh](02-cong-trinh-hanh-tinh.md) | Bản đồ có điểm nhấn riêng cho mỗi chương | Sau |

Mỗi brief có một prompt dán nguyên khối. Hai việc độc lập, giao song song được. Mở agent ngay trong thư mục SmartNodes. Nhạc nền: [nhac-nen.md](../nhac-nen.md).

## Phong cách: đồ chơi nhựa bóng giữa không gian

- Như đồ chơi nhựa đúc cao cấp: khối tròn, phồng, mép bo rộng, bề mặt nhẵn tuyệt đối. Ít chi tiết, mỗi chi tiết to và rõ.
- **Mỗi vùng một màu phẳng, ranh giới sắc nét.** Không vân, không nhiễu, không vẽ sẵn bóng hay mép sáng, vì shader của game tự lo ánh sáng và độ bóng.
- Vui và thân thiện. Không vũ khí, răng nanh nhọn hay vẻ đe doạ.
- Hình dáng tự nghĩ ra, không giống nhân vật hay công trình của phim, trò chơi, thương hiệu nào. Không chữ, không logo.

| Màu | Mã | Màu | Mã |
|---|---|---|---|
| San hô | `#FF6A3D` | Xanh dương | `#3F6BFF` |
| Vàng | `#FFC21A` | Xanh lá | `#19C088` |
| Xanh ngọc | `#2EC4B6` | Tím | `#8F6BFF` |
| Hồng | `#FF7AB8` | Kem | `#FFF0D6` |
| Trắng | `#FFFFFF` | Xanh đậm | `#1C2B6B` |

## Quy định kỹ thuật

| Mục | Yêu cầu |
|---|---|
| Định dạng | Một file `.glb` (glTF 2.0), mọi thứ nằm trong file |
| Đơn vị | 1 ô lưới = 1.0 đơn vị |
| Trục | Y hướng lên, mặt trước nhìn về +Z |
| Gốc toạ độ | Giữa đáy vật: đáy ở Y = 0, tâm X và Z = 0 |
| Màu | Màu đỉnh `COLOR_0`, 1 vật liệu. Shader (`js/vinyl.js`) không đọc texture |
| Ranh giới màu | Cắt cạnh lưới theo đường đổi màu rồi tách đỉnh, để màu không loang |
| Pháp tuyến | Mượt trên mặt cong, không mặt lật ngược |
| Không kèm theo | Đèn, camera, nền, vật thể ẩn, texture |

File giao đặt tại `assets/models/incoming/`, kèm một dòng trong `assets/CREDITS.md`: tên file, công cụ, ngày, điều khoản.
