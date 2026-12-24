---
name: higgsfield-3d
description: Use when creating, replacing or checking 3D models (GLB) or concept art for SmartNodes, or when connecting Higgsfield through MCP or its CLI. Triggers - "tạo model 3D", "làm con rồng", GLB, `multi_image_to_3d`, "Higgsfield", credits, brief trong docs/briefs/3d.
---

# Tạo model 3D với Higgsfield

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
   node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 8000 --max-kb 1500 --max-size 0.8,1.2,0.8 --max-materials 2 --anims Idle,Walk,Celebrate,Blocked,Dance --on-floor
   ```
6. **Sửa phần chưa đạt.** Sai tâm, tỉ lệ, tên animation hoặc quá nhiều tam giác thì sửa trong Blender. Tạo lại bằng Higgsfield chỉ khi hình dáng sai.
7. **Ghi nguồn gốc.** Thêm một dòng vào `assets/CREDITS.md`: tên file, công cụ, prompt, ngày, điều khoản sử dụng.

## Bản quyền

Repo này công khai và dành cho trẻ em. Prompt chỉ mô tả hình dáng, màu và tính cách. Tên nhân vật, phim, trò chơi hay hoạ sĩ có thật không được đưa vào prompt.
