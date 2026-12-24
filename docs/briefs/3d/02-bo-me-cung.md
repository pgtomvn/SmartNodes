# Brief 2: Bộ mê cung

Các mảnh ghép để dựng mọi màn chơi. Mỗi mảnh là một file riêng và ứng dụng đặt nó vào ô theo dữ liệu màn chơi.

## Hiện trạng

`assets/models/kit.glb` đã có đủ bộ này cùng cây, bụi, nấm, hoa và đèn lồng, mỗi vật là một node có tên. Brief này dành cho bản thay thế từng vật: giao file riêng, rồi ghép vào `kit.glb` với đúng tên node.

| File giao | Node trong `kit.glb` |
|---|---|
| `floor.glb` | `TileA`, `TileB` |
| `wall.glb` | `Rock1`, `Rock2`, `Rock3` |
| `start.glb` | `Pad` |
| `beacon.glb` | `Shrine` (bệ) và `Star` (ngôi sao) |
| `gem.glb` | `Gem` trong `world.glb`, tinh thể phải nhặt, tâm nằm giữa viên |
| `crystal-wall.glb` | `Wall` trong `world.glb`, cụm pha lê hồng chặn đường, phá được bằng Phép sao |

## Danh sách file

| File | Mô tả | Tối đa (rộng × cao × dài) | Tam giác |
|---|---|---|---|
| `floor.glb` | Phiến đá màu kem, mép vát, đếm được từng ô | 1,0 × 0,1 × 1,0 | 200 |
| `wall.glb` | Tảng đá không gian, đục hoàn toàn, khác hẳn màu sàn | 0,95 × 0,7 × 0,95 | 600 |
| `start.glb` | Bệ xuất phát có mũi tên chỉ +Z | 0,9 × 0,15 × 0,9 | 400 |
| `beacon.glb` | Đích: ngôi sao phát sáng trên bệ thấp | 0,7 × 1,1 × 0,7 | 1.200 |
| `gem.glb` | Tinh thể xanh ngọc phải nhặt, nhìn từ trên xuống khác hẳn ngôi sao | 0,6 × 0,6 × 0,6 | 700 |
| `crystal-wall.glb` | Cụm pha lê hồng, đầy cả ô để trẻ thấy là không đi qua được | 0,95 × 0,85 × 0,95 | 1.500 |

- Tường thấp hơn rồng (cao 1,2 ô) để không che nhân vật khi camera nhìn chéo từ trên xuống.
- Tường và sàn phải phân biệt được khi chuyển ảnh sang đen trắng.
- Không cần animation. Game tự cho ngôi sao lắc nhẹ.
- Cả bộ dùng chung bảng màu. Mỗi file 1 vật liệu, tối đa 300 KB.

## Prompt cho ảnh concept

```
Set of modular low-poly toy tiles for a children's space maze game: one square floor tile,
one chunky space rock block, one launch pad with an arrow, one glowing star on a low
pedestal, one small crystal; soft bevels, hand-painted daylight colors, cream stone, lavender rocks,
teal and coral accents, isometric view, objects separated on plain white background, no text
```

## Kiểm tra

Chạy cho từng file với số đo trong bảng. Ví dụ:

```
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/beacon.glb --max-tris 1200 --max-kb 300 --max-size 0.7,1.1,0.7 --max-materials 1 --on-floor
```

## Tiêu chí nghiệm thu

- [ ] Cả sáu file báo ĐẠT với số đo của mình.
- [ ] Xếp 5 × 5 ô sàn cạnh nhau không hở và không chồng.
- [ ] Trên ảnh chụp chéo từ trên xuống, chỉ ra được mọi ô trống, tường, điểm xuất phát và đích.
