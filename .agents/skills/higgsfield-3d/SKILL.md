---
name: higgsfield-3d
description: Use when creating, replacing or checking 3D models (GLB) or concept art for SmartNodes, or when connecting Higgsfield through MCP or its CLI. Triggers - "tạo model 3D", "làm con rồng", GLB, `multi_image_to_3d`, "Higgsfield", credits, brief trong docs/briefs/3d.
---

# Tạo model 3D cho SmartNodes

Có ba đường, chọn theo thứ tự này:

1. **Thêm vào `js/toyKit.js`.** Dựng bằng khối cơ bản, không cần file. Đủ cho hầu hết đồ vật. Rồng thì sửa `tools/art/models.py`.
2. **Codex với Blender**, theo brief. Dùng khi cần tạc kỹ hơn.
3. **Higgsfield.** Tuỳ chọn, tốn credit. Phần còn lại của skill nói về đường này.

Phong cách: đồ chơi nhựa bóng, mỗi vùng một màu phẳng. Bảng màu ở `docs/briefs/3d/README.md`.

Model phải có màu vẽ vào đỉnh (`COLOR_0`). Shader trong `js/vinyl.js` chưa đọc texture, nên model có texture cần nướng màu vào đỉnh trong Blender trước.

Mỗi model bắt đầu từ một brief trong `docs/briefs/3d/` và chỉ được nhận khi `check-glb.mjs` báo đạt.

## Kết nối

| Đường nối | Dùng cho | Cách nối |
|---|---|---|
| MCP `https://mcp.higgsfield.ai/mcp` | Ảnh concept, xem số credit | Đã khai báo trong repo; người dùng đăng nhập khi được hỏi |
| CLI `higgsfield` | Tạo GLB, gắn xương, báo giá | Người dùng chạy `npm install -g @higgsfield/cli`, rồi `higgsfield auth login` |

Tài liệu MCP của Higgsfield không nhắc tới 3D, còn CLI thì có. Vì vậy tạo GLB bằng CLI. Kiểm tra đăng nhập bằng `higgsfield account status`.

## Quy trình

1. **Đọc brief.** Lấy kích thước, animation và lệnh kiểm tra từ đó.
2. **Báo giá và chờ đồng ý.** Chạy `higgsfield generate cost <model> ...` cho từng bước. Gửi người dùng tổng credit và số lần tạo, rồi chờ họ trả lời. Mỗi lần tạo lại cũng tính là một lần mới.
3. **Ảnh concept.** Tạo ảnh trước, bên và sau của cùng một nhân vật: nền trắng, đứng thẳng, tay chân tách khỏi thân. Người dùng chọn ảnh trước khi sang bước 4.
4. **Tạo GLB.** Dùng 1–4 ảnh:
   ```
   higgsfield generate create multi_image_to_3d --image ./front.png --image ./side.png --image ./back.png --should_texture true --wait
   ```
   Cần animation: xem cờ bằng `higgsfield model get multi_image_to_3d`, chọn động tác bằng `higgsfield preset list animation-action --query walk`.
5. **Kiểm tra.** Lưu vào `assets/models/incoming/`, rồi chạy lệnh trong brief, ví dụ:
   ```
   node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 17000 --max-kb 1500 --max-size 1.2,1.4,1.2 --max-materials 1
   ```
6. **Sửa phần chưa đạt.** Sai tâm, tỉ lệ, tên animation hoặc quá nhiều tam giác thì sửa trong Blender. Tạo lại bằng Higgsfield chỉ khi hình dáng sai.
7. **Ghi nguồn gốc.** Thêm một dòng vào `assets/CREDITS.md`: tên file, công cụ, prompt, ngày, điều khoản sử dụng.

## Bản quyền

Repo này công khai và dành cho trẻ em. Prompt chỉ mô tả hình dáng, màu và tính cách. Tên nhân vật, phim, trò chơi hay hoạ sĩ có thật không được đưa vào prompt.
