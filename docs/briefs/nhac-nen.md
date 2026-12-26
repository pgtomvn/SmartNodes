# Brief: Nhạc nền gốc

Ba file nhạc cũ của C418 chưa có giấy phép nên đã bị xoá ngày 26/12/2026. Nhạc đang dùng là các bài CC0 ghi trong `assets/CREDITS.md`. Brief này giữ lại để tham khảo.

**Giao cho:** công cụ tạo nhạc hoặc người soạn nhạc. Trước khi dùng, đọc điều khoản của công cụ xem có cho phép phát hành công khai không, và lưu lại trang đó.

## Prompt, dùng cho từng bản

```
Bản 1, trang chủ và bản đồ (thay soundtrack.mp3):
Bright playful instrumental for a children's toy space adventure, small friendly planets and shooting stars, soft marimba and kalimba melody, light acoustic guitar, gentle glockenspiel sparkles, brushed percussion, 88 BPM, major key, curious and welcoming, no vocals, seamless loop, 90 seconds

Bản 2, màn chơi (thay soundtrack3.mp3):
Calm thinking music for a children's puzzle game, soft felt piano, warm pads, sparse kalimba, very light pulse, 72 BPM, major key with gentle suspended chords, unobtrusive, leaves room for sound effects, no vocals, no drums, seamless loop, 120 seconds
```

## Yêu cầu file

- MP3, 128–160 kbps, stereo, mỗi file tối đa 2,5 MB. Độ lớn khoảng −20 LUFS để không át tiếng động.
- Đầu và cuối nối liền, không có khoảng lặng.
- Đặt tại `assets/audio/incoming/`, kèm một dòng trong `assets/CREDITS.md`: công cụ, prompt, ngày, điều khoản sử dụng.

## Nghiệm thu

- [ ] Nghe lặp ba vòng mà không nhận ra chỗ nối.
- [ ] Vẫn nghe rõ tiếng nhặt tinh thể và tiếng thắng.
- [ ] Điều khoản cho phép dùng trong sản phẩm công khai.
