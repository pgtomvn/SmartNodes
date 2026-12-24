# Quy định chung cho hình pixel

![Hình và bảng màu đang dùng trong game](mau.png)

Ảnh trên phóng to 4 lần từ hình thật trong game. Hình mới phải đứng cạnh chúng mà không lạc.

## Phong cách

- Game nhập vai 16-bit trong vũ trụ, tươi và thân thiện, góc nhìn chéo từ trên xuống (thấy mặt trước và một phần mặt trên).
- Viền ngoài liền 1 pixel màu `#3A2414`. Các bộ phận chồng nhau cũng tách bằng viền này.
- Mỗi màu ba nấc: sáng ở trên bên trái, chính, tối ở dưới bên phải. Không chuyển màu mượt. Chỉ rải hạt so le ở mảng lớn.
- Cụm pixel gọn, không có pixel lẻ. Đường cong bậc đều.
- Không răng nhọn, vũ khí hay vẻ đe doạ. Không chữ, không logo. Hình tự nghĩ ra, không giống nhân vật có sẵn.

## Bảng màu, chỉ dùng các màu này

| Tên | Sáng | Chính | Tối |
|---|---|---|---|
| San hô | `#FF9A6E` | `#EC5A34` | `#B93A20` |
| Kem | `#FFF8E2` | `#FBE7B8` | `#DCB981` |
| Xanh ngọc | `#8FF0DC` | `#38C4AE` | `#1F8F86` |
| Trắng | `#FFFFFF` | `#F4F1EA` | `#C9C5D6` |
| Vàng | `#FFF0A0` | `#F8C93C` | `#D9922A` |
| Xanh dương | `#8FC0FF` | `#3F7EE0` | `#2A55AB` |
| Xanh lá | `#A5E67A` | `#4FB34A` | `#2C7F3F` |
| Hồng | `#FFC6DA` | `#F583AB` | `#C4527F` |
| Tím | `#C9B2FF` | `#8F6FE0` | `#6246AD` |
| Đỏ | `#FF8D80` | `#E0403C` | `#A3262E` |
| Gỗ | `#D9A066` | `#B3763F` | `#7D4A2A` |
| Đá | `#C6CDF2` | `#959FDB` | `#6670B3` |
| Mực | `#6B4A30` | `#3A2414` | `#3A2414` |

## File

- PNG RGBA 8 bit, nền trong suốt, đúng cỡ 1:1, không phóng to. Mỗi pixel hoặc đặc hoàn toàn hoặc trong suốt hoàn toàn.
- **Vẽ bằng script Python với Pillow**, để chạy lại và sửa từng pixel được. Ảnh do AI tạo chỉ dùng làm phác thảo: nó cho ra "pixel giả", mép nhoè và lệch lưới.
- Không vẽ bóng đổ dưới chân, game tự vẽ.
- Đặt tại `assets/pixel/incoming/`, thêm một dòng vào `assets/CREDITS.md`.
