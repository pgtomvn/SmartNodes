# Brief 1: Rồng con

Nhân vật chính. Trẻ xếp khối lệnh để điều khiển nó đi trong mê cung, nên nó phải cho thấy ngay đang quay mặt về đâu và vừa làm gì.

## Vì sao cần làm lại

`assets/models/main.glb` hiện có 634 tam giác, 5 vật liệu, không có animation và không rõ nguồn gốc. Trong game nó cao khoảng 2,3 ô nên che gần hết mê cung.

## Hình dáng

- Rồng con hai chân, đầu to bằng khoảng 40% chiều cao, thân tròn, đuôi ngắn, cánh nhỏ.
- **Nhìn từ trên xuống phải biết đâu là phía trước:** mũi nhô về trước, hai sừng ngả về sau, đuôi chỉ ra sau.
- Mắt to, đọc được cảm xúc khi thu nhỏ.
- Tay, chân, cánh và đuôi tách khỏi thân để gắn xương được.

## Số đo

| Mục | Giới hạn |
|---|---|
| Rộng × cao × dài | 0,8 × 1,2 × 0,8 ô |
| Tam giác | 8.000 |
| Dung lượng | 1.500 KB |
| Vật liệu | 2 |

## Animation

Tất cả diễn ra tại chỗ. Ứng dụng tự di chuyển và xoay nhân vật.

| Tên | Dài | Lặp | Diễn tả |
|---|---|---|---|
| `Idle` | 2–4 giây | Có | Thở, chớp mắt, vẫy đuôi |
| `Walk` | 0,5–0,8 giây | Có | Bước lon ton |
| `Blocked` | 0,5–0,8 giây | Không | Đụng tường, giật lùi, lắc đầu |
| `Celebrate` | 1,5–2,5 giây | Không | Nhảy lên, xoè cánh |
| `Dance` | 2–4 giây | Có | Nhún và xoay một vòng |

Nếu công cụ không gắn được xương, hãy giao model gồm các phần riêng tên `Body`, `Head`, `ArmL`, `ArmR`, `LegL`, `LegR`, `WingL`, `WingR`, `Tail`, với tâm xoay đặt tại khớp. Khi đó ứng dụng sẽ tạo chuyển động bằng code. Ghi rõ điều này khi bàn giao.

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
node .agents/skills/higgsfield-3d/scripts/check-glb.mjs assets/models/incoming/dragon.glb --max-tris 8000 --max-kb 1500 --max-size 0.8,1.2,0.8 --max-materials 2 --anims Idle,Walk,Blocked,Celebrate,Dance --on-floor
```

## Tiêu chí nghiệm thu

- [ ] Lệnh trên báo ĐẠT ở mọi dòng. Nếu giao theo các phần riêng thì bỏ `--anims` khi chạy.
- [ ] Nhìn từ trên xuống ở góc 45°, người chưa thấy model chỉ đúng hướng mặt của nó.
- [ ] `Idle`, `Walk` và `Dance` lặp mà không giật.
- [ ] Không phần nào xuyên qua thân trong cả năm animation.
