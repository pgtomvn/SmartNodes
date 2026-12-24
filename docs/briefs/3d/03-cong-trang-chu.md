# Brief 3: Vật trang trí trang chủ

Trang chủ chỉ còn một nút vào Code Blocks, nên hai "cổng" Language và Code ở bản đầu không cần nữa. Brief này thay bằng một vật làm điểm nhấn cho khu rừng.

## File

| File | Mô tả | Tối đa (rộng × cao × dài) | Tam giác |
|---|---|---|---|
| `workshop.glb` | Căn nhà nhỏ hình tên lửa đồ chơi, có cửa gỗ tròn, cửa sổ, ống khói và mái phủ cỏ | 2,5 × 2,5 × 2,5 | 6.000 |

- Đặt sau lưng rồng, dưới gốc cây. Thu còn 150 px vẫn nhận ra là tên lửa kiêm ngôi nhà.
- Không có chữ trên model. Màu vẽ vào đỉnh, 1 vật liệu, tối đa 600 KB. Không cần animation.

## Prompt cho ảnh concept

```
Original cozy toy rocket ship turned into a tiny cottage, round wooden door, porthole window,
grass and leaves growing on the roof, small chimney, chunky rounded shapes, hand-painted
storybook game art, warm sunlight with soft teal shadows, cream, coral and sage green,
plain white background, no text, no logos
```

## Kiểm tra

```
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/workshop.glb --max-tris 6000 --max-kb 600 --max-size 2.5,2.5,2.5 --max-materials 1 --on-floor
```

## Tiêu chí nghiệm thu

- [ ] Lệnh trên báo ĐẠT.
- [ ] Đặt cạnh `Tree` và rồng trong trang chủ không lạc tông màu.
