# Brief 3: Hai cổng trang chủ

Trang chủ hiện có hai nút phẳng và con rồng đứng giữa. Bản mới cho trẻ chọn nơi muốn đến bằng cách chỉ tay vào một vật thể lớn.

## Danh sách file

| File | Mô tả | Tối đa (rộng × cao × dài) | Tam giác |
|---|---|---|---|
| `portal-language.glb` | Hành tinh nhỏ có bong bóng thoại và vài ngôi nhà tí hon | 2,5 × 2,5 × 2,5 | 5.000 |
| `portal-code.glb` | Trạm vũ trụ ghép từ các khối lệnh nhiều màu | 2,5 × 2,5 × 2,5 | 5.000 |

- Hai vật khác nhau rõ về hình dáng và màu: hành tinh tròn tông xanh ngọc, trạm vuông vức tông tím.
- Không có chữ trên model. Ứng dụng đặt nhãn riêng để đổi được ngôn ngữ.
- Mỗi file có animation `Idle` lặp 4–8 giây, chuyển động nhẹ.
- Mỗi file tối đa 2 vật liệu và 1.000 KB.

## Prompt cho ảnh concept

```
Two original low-poly toy icons for a children's learning game, side by side on plain white
background: (1) a small round teal planet with tiny houses and floating blank speech bubbles,
(2) a chunky purple space station built from colorful interlocking blocks; soft bevels,
flat colors, warm light, no text, no logos
```

## Kiểm tra

```
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/portal-code.glb --max-tris 5000 --max-kb 1000 --max-size 2.5,2.5,2.5 --max-materials 2 --anims Idle --on-floor
```

## Tiêu chí nghiệm thu

- [ ] Cả hai file báo ĐẠT.
- [ ] Thu nhỏ còn 150 px vẫn phân biệt được hai vật mà không cần đọc nhãn.
- [ ] Animation lặp mà không giật.
