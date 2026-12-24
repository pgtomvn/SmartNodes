# Việc giao cho agent khác

Mở agent (Codex, Antigravity, Claude Code) ngay trong thư mục SmartNodes, rồi dán nguyên khối prompt trong file tương ứng. Các việc độc lập, chạy song song được.

| Việc | Cho phong cách | Cần |
|---|---|---|
| [Rồng con pixel](pixel/01-rong-con.md) | Pixel | Python với Pillow |
| [Công trình và đồ trang trí pixel](pixel/02-cong-trinh-va-do-trang-tri.md) | Pixel | Python với Pillow |
| [Rồng con 3D](3d/01-rong-con.md) | Nhựa bóng | Blender |
| [Công trình bốn hành tinh 3D](3d/02-cong-trinh-hanh-tinh.md) | Nhựa bóng | Blender |
| [Nhạc nền](nhac-nen.md) | Cả hai | Công cụ tạo nhạc |

Chưa chọn phong cách thì giao **hai file rồng** trước: một bản pixel, một bản 3D, rồi so hai kết quả.

File giao nằm ở `assets/models/incoming/` (3D) và `assets/pixel/incoming/` (pixel). Game chưa tự dùng các file này, cần thêm một bước ghép vào.
