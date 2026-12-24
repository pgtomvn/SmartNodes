# Brief 2: Bộ mê cung

Các mảnh ghép để dựng mọi màn chơi. Mỗi mảnh là một file riêng và ứng dụng đặt nó vào ô theo dữ liệu màn chơi.

## Vì sao cần làm

Tường hiện là các khối trong suốt độ mờ 18%, đích là một khối xoắn không gợi ý gì. Trên ảnh chụp Level 2, tường bị chồng lên nhau và không đọc được đường đi.

## Danh sách file

| File | Mô tả | Tối đa (rộng × cao × dài) | Tam giác |
|---|---|---|---|
| `floor.glb` | Ô sàn trạm vũ trụ, viền nhạt để đếm được từng ô | 1,0 × 0,1 × 1,0 | 200 |
| `wall.glb` | Tảng đá không gian, đục hoàn toàn, khác hẳn màu sàn | 0,95 × 0,7 × 0,95 | 600 |
| `start.glb` | Bệ xuất phát có mũi tên chỉ +Z | 0,9 × 0,15 × 0,9 | 400 |
| `beacon.glb` | Đích: ngôi sao phát sáng trên bệ thấp | 0,7 × 1,1 × 0,7 | 1.200 |
| `gem.glb` | Vật phẩm thưởng để nhặt | 0,4 × 0,5 × 0,4 | 300 |

- Tường thấp hơn rồng (cao 1,2 ô) để không che nhân vật khi camera nhìn chéo từ trên xuống.
- Tường và sàn phải phân biệt được khi chuyển ảnh sang đen trắng.
- `beacon.glb` có animation `Idle` lặp 2–4 giây. Ngôi sao xoay chậm.
- Cả bộ dùng chung bảng màu. Mỗi file tối đa 2 vật liệu và 300 KB.

## Prompt cho ảnh concept

```
Set of modular low-poly toy tiles for a children's space maze game: one square floor tile,
one chunky space rock block, one launch pad with an arrow, one glowing star on a low
pedestal, one small crystal; soft bevels, flat colors, deep indigo and teal with warm
yellow glow, isometric view, objects separated on plain white background, no text
```

## Kiểm tra

Chạy cho từng file với số đo trong bảng. Ví dụ:

```
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/beacon.glb --max-tris 1200 --max-kb 300 --max-size 0.7,1.1,0.7 --max-materials 2 --anims Idle --on-floor
```

## Tiêu chí nghiệm thu

- [ ] Cả năm file báo ĐẠT với số đo của mình.
- [ ] Xếp 5 × 5 ô sàn cạnh nhau không hở và không chồng.
- [ ] Trên ảnh chụp chéo từ trên xuống, chỉ ra được mọi ô trống, tường, điểm xuất phát và đích.
