# Đưa SmartNodes lên itch.io

itch.io chỉ cho người từ 13 tuổi dùng ([điều khoản](https://itch.io/docs/legal/terms)), và trang của họ có cookie với Google Analytics. Vì vậy trang ở đó viết cho ba mẹ, thầy cô. Gửi thẳng cho trẻ thì dùng https://pgtomvn.github.io/SmartNodes/. Người đăng game phải trên 18 tuổi hoặc được ba mẹ đồng ý.

Trang: https://pgtomvn.itch.io/smartnodes (công khai từ 26/12/2026).

## Lần đầu

1. Chạy `npm run itch`. Có `dist/smartnodes-itch.zip` (khoảng 16 MB).
2. Đăng nhập itch.io, mở https://itch.io/game/new, điền theo bảng dưới.
3. Tải zip lên, tick **This file will be played in the browser**.
4. Chọn **Draft**, bấm **Save & view page**, chơi thử với camera thật. Ổn thì đổi sang **Public**.

| Ô | Điền |
|---|---|
| Title | SmartNodes |
| Project URL | `smartnodes` |
| Short description | Learn to code with your hands: guide a baby dragon using a webcam. |
| Classification | Games |
| Kind of project | **HTML** |
| Pricing | No payments |
| Embed options | **Click to launch in fullscreen** |
| Mobile friendly | Tick, Orientation chọn **Landscape** |
| Genre | Educational |
| Tags | programming, pixel-art, kids, webcam, hand-tracking, space |
| AI generation disclosure | Yes: Graphics, Text & Dialog, Code |
| Community | Disabled |
| Cover image | `docs/itch/cover.png` |
| Favicon (Metadata > Promo images) | `docs/itch/icon.png` |
| Screenshots | `1-map.png`, `2-planet.png`, `3-level.png`, `4-win.png` |

Bảng chính sách và truyện đều có tiếng Việt và tiếng Anh, đổi trong Cài đặt.

## Mô tả để dán

> **SmartNodes teaches children aged 7 to 10 to program, using their own hands.**
>
> Hold a hand up to the webcam, pinch a command block, and drop it on the rocket train. Press Run and a baby dragon follows your program to the star.
>
> - Eleven planets, each with one idea: order, loops, if, else, events, nested loops, functions, variables, waiting, teamwork, and a mystery planet
> - A story, stickers to collect, and easy, medium and hard puzzles that never run out
> - Vietnamese and English
>
> **For parents and teachers.** This page is meant for you: itch.io itself is for people aged 13 and over. Please open the game and read its privacy page together with your child.
>
> **What you need.** A computer, tablet or phone with a front camera, an up-to-date browser and an internet connection. Chrome or Edge on a computer works best. The camera is required. On touch screens you can also drag the blocks with a finger. The hand tracker can take up to half a minute to load the first time.
>
> **Privacy.** The game has no accounts and does not record information about players. Camera pictures are processed on your computer and are not saved or sent. Hand tracking is Google's MediaPipe, which sends Google technical numbers such as speed and version. itch.io has its own cookies and analytics, covered by its own privacy policy.

## Tự cập nhật từ GitHub

Sau khi trang đã có trên itch.io:

1. Tạo khoá ở https://itch.io/user/settings/api-keys. Đừng gửi khoá này cho ai.
2. Ở GitHub: **Settings > Secrets and variables > Actions**.
   - Thẻ **Secrets**: thêm `BUTLER_API_KEY`, dán khoá vào.
   - Thẻ **Variables**: thêm `ITCH_TARGET`, giá trị `pgtomvn/smartnodes`.
3. Vào **Actions > itch.io > Run workflow**.
4. Lần đẩy đầu tiên tạo một file mới tên `html5`. Mở **Edit game**, tick **This file will be played in the browser** cho file đó rồi xoá file zip tải tay.

Từ đó, mỗi lần gộp vào `main` thì itch.io tự có bản mới. Chưa thêm biến `ITCH_TARGET` thì phần này đứng yên, không báo lỗi.
