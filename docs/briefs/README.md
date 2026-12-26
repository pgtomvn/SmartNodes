# Việc giao cho agent khác

**Game chỉ còn phong cách pixel.** Các brief nhựa bóng 3D giữ lại để tham khảo, không cần giao nữa. Model 3D mới chỉ hữu ích khi được chụp thành hình pixel, như rồng và sticker.

Mở agent (Codex, Antigravity, Claude Code) ngay trong thư mục SmartNodes, rồi dán nguyên khối prompt trong file tương ứng. Các việc độc lập, chạy song song được, trừ bản chạy thử: nó đã gồm rồng con 3D và một công trình.

| Việc | Cho phong cách | Cần |
|---|---|---|
| **[Chạy thử 3D: rồng và bốn món đồ chơi](3d/00-chay-thu.md)** | Nhựa bóng | Blender |
| [Rồng con pixel](pixel/01-rong-con.md) | Pixel | Python với Pillow |
| [Công trình và đồ trang trí pixel](pixel/02-cong-trinh-va-do-trang-tri.md) | Pixel | Python với Pillow |
| [Rồng con 3D](3d/01-rong-con.md) | Nhựa bóng | Blender |
| [Công trình bốn hành tinh 3D](3d/02-cong-trinh-hanh-tinh.md) | Nhựa bóng | Blender |
| Sticker 3D: [đợt một](3d/01-sticker.md), [đợt hai](3d/02-sticker-moi.md). Đã nhận đủ 32 món | Pixel | Blender |
| [Nhạc nền](nhac-nen.md) | Cả hai | Công cụ tạo nhạc |

File giao nằm ở `assets/models/incoming/` (3D) và `assets/pixel/incoming/` (pixel). Game chưa tự dùng các file này, cần thêm một bước ghép vào.
