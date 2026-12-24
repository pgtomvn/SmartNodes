# Brief 1: Rồng con

Nhân vật chính. Trẻ xếp khối lệnh để điều khiển nó đi trong mê cung, nên nó phải cho thấy ngay đang quay mặt về đâu và vừa làm gì.

## Hiện trạng

`assets/models/dragon.glb` do `tools/art/models.py` dựng: 16.600 tam giác, 366 KB, màu vẽ vào đỉnh. Chuyển động viết bằng code trong `js/toyDragon.js`, dựa vào tên từng bộ phận. Bản mới phải đẹp hơn bản này thì mới thay.

## Hình dáng

- Rồng con hai chân, đầu to bằng khoảng 40% chiều cao, thân tròn, đuôi ngắn, cánh nhỏ.
- **Nhìn từ trên xuống phải biết đâu là phía trước:** mũi nhô về trước, hai sừng ngả về sau, đuôi chỉ ra sau.
- Mắt to, đọc được cảm xúc khi thu nhỏ.
- Tay, chân, cánh và đuôi tách khỏi thân để gắn xương được.

## Số đo

| Mục | Giới hạn |
|---|---|
| Rộng × cao × dài | 1,2 × 1,4 × 1,2 ô, tính cả cánh và đuôi. Bàn chân ở Y = 0, giữa hai chân ở X = Z = 0 |
| Tam giác | 17.000 |
| Dung lượng | 1.500 KB |
| Vật liệu | 1 |

## Animation

Game đang tự diễn hoạt từ các bộ phận riêng, nên **cách giao dễ ghép nhất là các phần rời** như mô tả dưới bảng. Bảng này là phần mở rộng nếu gắn xương.

Tất cả diễn ra tại chỗ. Ứng dụng tự di chuyển và xoay nhân vật.

| Tên | Dài | Lặp | Diễn tả |
|---|---|---|---|
| `Idle` | 2–4 giây | Có | Thở, chớp mắt, vẫy đuôi |
| `Walk` | 0,5–0,8 giây | Có | Bước lon ton |
| `Blocked` | 0,5–0,8 giây | Không | Đụng tường, giật lùi, lắc đầu |
| `Celebrate` | 1,5–2,5 giây | Không | Nhảy lên, xoè cánh |
| `Dance` | 2–4 giây | Có | Nhún và xoay một vòng |

Giao các phần rời tên `Body`, `Head`, `ArmL`, `ArmR`, `LegL`, `LegR`, `WingL`, `WingR`, `Tail`, tâm xoay đặt tại khớp. `L` là phía +X. Đầu, tay, cánh và đuôi là con của `Body`. Mắt do game tự gắn vào `Head`, nên chừa hốc mắt giống bản hiện tại.

## Prompt cho ảnh concept

```
Full-body character concept of an original friendly baby dragon toy, chibi proportions,
big round head, short snout pointing forward, two small horns swept back, tiny wings,
short thick tail, coral orange body with warm yellow belly, large expressive eyes,
low-poly toy look with soft bevels, flat colors, standing straight, arms and legs apart
from the body, plain white background, even studio light, no text, no props
```

Tạo ba góc: `front view`, `side view`, `back view`. Giữ nguyên phần mô tả và dùng ảnh trước đã chọn làm ảnh tham chiếu cho hai góc còn lại.

## Kiểm tra

```
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 17000 --max-kb 1500 --max-size 1.2,1.4,1.2 --max-materials 1
```

## Tiêu chí nghiệm thu

- [ ] Lệnh trên báo ĐẠT ở mọi dòng. Nếu gắn xương thì thêm `--anims Idle,Walk,Blocked,Celebrate,Dance`.
- [ ] Chép đè `assets/models/dragon.glb` rồi `npm run test:e2e` vẫn đạt.
- [ ] Nhìn từ trên xuống ở góc 45°, người chưa thấy model chỉ đúng hướng mặt của nó.
- [ ] `Idle`, `Walk` và `Dance` lặp mà không giật.
- [ ] Không phần nào xuyên qua thân trong cả năm animation.
