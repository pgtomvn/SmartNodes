# SmartNodes: audit và kế hoạch nâng cấp

Audit ngày 24/12/2026, tại commit `a2c8e75`. Mục 1–4 mô tả ứng dụng **trước khi sửa**. Những gì đã làm nằm ngay dưới đây.

## 0. Quyết định và tiến độ

> Màn học, tính năng và giao diện hiện tại nằm ở [PLAN_V2.md](PLAN_V2.md). Chỗ nào hai file khác nhau thì theo PLAN_V2.

| Câu hỏi (mục 7) | Bạn đã chốt |
|---|---|
| Người dùng | Trẻ 7–10 tuổi, ở nhà và ở lớp |
| Mục đích | Dự án cá nhân, nên chưa thêm Vite, TypeScript hay CI |
| Ưu tiên | Code Blocks. Language đã gỡ khỏi trang chủ, file vẫn còn trong repo |
| Không có camera | Phải nối camera mới chơi được. Không có chế độ chơi bằng chuột |
| Nhạc | Tạm giữ, tính lại khi phát hành rộng |
| Speaking | Giữ. Việc báo cho phụ huynh rằng Chrome gửi giọng nói đi nhận dạng thì **chưa chốt** |
| Phong cách | Vẽ tay ấm áp, có chất vũ trụ. Chi tiết ở mục 5 |
| Con rồng | Thay model mới. Đã có bản dựng bằng code |
| Ngôn ngữ giao diện | Tiếng Việt và tiếng Anh, đổi bằng nút trên mọi màn hình |

**Đã xong:** lỗi 1, 2, 5, 7 ở mục 2.3; màn 1 có đích; luật chơi tách khỏi 3D; bộ giải kiểm tra mọi màn; giao diện, model và chuyển động mới; tự hạ chất lượng hình trên máy yếu.

**Chưa làm:** lỗi 3 và 4 (thuộc phần Speaking); Hand Landmarker; thử với bàn tay thật và trẻ em thật. Lỗi 6 không còn áp dụng vì camera là bắt buộc.

**Cách đọc nhãn.** `[verified]`: đọc thấy trong code hoặc đo được khi chạy. `[assumed]`: suy đoán, cần bạn xác nhận.

**Cách kiểm tra.** Chạy ứng dụng trên Chrome 1366×768 với MediaPipe thật và camera giả. Các thao tác tay được thử bằng dữ liệu bàn tay giả lập. Chưa thử với bàn tay thật, giọng nói thật hay trẻ em thật.

## 1. Tổng quan

SmartNodes là web học tập cho trẻ em, điều khiển bằng cử chỉ tay qua webcam. Trẻ chỉ tay để di chuyển con trỏ và chụm ngón để bấm. `[verified]`

| Mục | Hiện trạng |
|---|---|
| Công nghệ | HTML, CSS, JavaScript thuần. Three.js 0.160 và MediaPipe Hands tải từ CDN. Không có bước build. `[verified]` |
| Triển khai | Repo công khai, đang chạy trên GitHub Pages từ nhánh `main`. `[verified]` |
| Dữ liệu | Không có máy chủ. XP và tiến độ lưu trong `localStorage`. `[verified]` |
| Kiểm thử, CI, license | Không có. `[verified]` |
| Mức hoàn thiện | Bản mock, theo lời bạn. |

```
index.html ── main.js (707 dòng: 3D + camera + con trỏ, tự viết riêng)
     ├── language.html ── languageApp.js + langData.js
     └── code.html ────── blockSystem.js + codeScene.js + missions.js
                              └── cùng dùng spaceScene.js và handCursor.js
```

`main.js` viết lại gần như toàn bộ phần đã có trong `spaceScene.js` và `handCursor.js`. Vì vậy sửa lỗi nhận tay phải sửa hai nơi. `[verified]`

**Chạy thật:** ba trang mở được, MediaPipe khởi động, thẻ từ, bài nghe, truyện, XP và chuỗi ngày.
**Dở dang:** Level 1 không có đích, chỉ Level 2 thắng được, Level 3 không tồn tại.

## 2. Việc phải xử lý trước tiên

### 2.1 Nhạc có bản quyền đang phát công khai

Thẻ ID3 của ba file trong `assets/audio/` ghi: *C418 - Mice on Venus*, *Haggstrom* và *Sweden*, đều thuộc *Minecraft Volume Alpha*. Trang GitHub Pages đang phục vụ các file này. `[verified]`

Tôi không thấy giấy phép nào trong repo, nên coi như chưa được phép dùng. `[assumed]` Xoá file ở commit mới là đủ để trang ngừng phát, nhưng file vẫn nằm trong lịch sử Git. Muốn xoá hẳn thì phải viết lại lịch sử và force push, nên cần bạn quyết định.

### 2.2 Giọng nói của trẻ rời khỏi máy

README viết "no audio required" và nhấn mạnh xử lý tại chỗ. Tuy nhiên bài Speaking dùng `SpeechRecognition`. Trên Chrome, API này mặc định [gửi âm thanh tới máy chủ để nhận dạng](https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API). Trang không báo cho phụ huynh. `[verified]`

Hình từ webcam thì không bị gửi đi: code không có lệnh nào tải hình lên. `[verified]`

### 2.3 Bảy lỗi làm hỏng trải nghiệm chính

| # | Lỗi | Bằng chứng | Vị trí |
|---|---|---|---|
| 1 | Lệnh đã xoá vẫn chạy | Kéo khối vào thùng rác, ô trống nhưng EXECUTE vẫn chạy lệnh đó. Chuyển ô cũng nhân đôi lệnh. | `js/blockSystem.js:203` |
| 2 | Rồng trôi khỏi mê cung | Game báo thắng khi rồng cách đích 105 đơn vị, tức 7 ô. Cả nhóm model tự xoay còn mê cung đứng yên. | `js/spaceScene.js:331` |
| 3 | Bấm STOP không được chấm điểm | Màn hình ghi "Nhấn STOP để chấm điểm", nhưng STOP huỷ kết quả. | `js/languageApp.js:706` |
| 4 | Đọc đúng vẫn bị trừ điểm | "I'm ready to start" đọc đúng được 60%. 4 trên 12 câu bị ảnh hưởng do khác kiểu dấu nháy. Đảo lộn thứ tự từ lại được 100%. | `js/languageApp.js:11` |
| 5 | Từ chối camera thì Code Blocks trống trơn | Không có khối, ô lệnh hay thông báo nào. | `code.html:162` |
| 6 | Không dùng được chuột hay cảm ứng | Kéo bằng chuột không có tác dụng trong Code Blocks. | `js/blockSystem.js:156` |
| 7 | Hứa Level 3 nhưng quay về Level 1 | "Unlocking LEVEL 3" mở lại Mission 1, vốn không có đích. | `code.html:148` |

Lỗi 4 giả định bộ nhận dạng trả về dấu nháy thẳng (`I'm`) như thường thấy. `[assumed]`

## 3. Audit từng tính năng

| Tính năng | Trạng thái | Điểm mạnh | Rủi ro chính | Quyết định |
|---|---|---|---|---|
| Trang chủ | Partial | Hiệu ứng ấn tượng, chuyển cảnh mượt | Báo "NO HAND" khi camera còn chưa bật. Từ chối camera thì hiện hộp thoại tiếng Anh. | Làm lại giao diện, dùng chung lõi |
| Nhận tay | Fragile | Có làm mượt và vùng chết | Ngưỡng cố định, không theo cỡ tay: tay mở nhưng ở xa bị coi là nắm tay. Có khai báo chống rung khi chụm nhưng không dùng. Mất tay lúc đang chụm thì trạng thái bị kẹt. | Refactor |
| Kéo thả khối | Broken | Ý tưởng tốt, thao tác rõ | Lỗi 1 và 6 | Refactor |
| Level và luật chơi | Broken | Level 2 giải được bằng 9 lệnh | Lỗi 2 và 7. Lời giải không cần SCAN, IF hay REPEAT, nên màn chơi không dạy điều nó muốn dạy. `REP3` chạy lại 3 lệnh trước chứ không lặp 3 lần. Rồng đi ra ngoài lưới được. | Viết lại |
| Từ vựng | Partial | 80 từ, có phiên âm và ví dụ | "AGAIN" không cho gặp lại từ sớm hơn. Có từ như "deadline", "priority" chưa hợp trẻ nhỏ. | Giữ, thêm ôn lặp |
| Nghe | Fragile | Luồng rõ ràng | 11 trên 12 câu có đáp án A. Câu 10 và 11 có lựa chọn đồng âm (two/to/too, weak/week) nên không thể phân biệt bằng tai. | Sửa nội dung, trộn đáp án |
| Nói | Broken | Có phương án khi trình duyệt không hỗ trợ | Lỗi 3 và 4, cùng mục 2.2 | Tạm ẩn đến khi có đồng ý của phụ huynh |
| Truyện | Partial | 3 truyện, 31 cảnh, không có nhánh hỏng | Dùng tên "Pandora" và bối cảnh giống phim Avatar. Không tự đọc khi trẻ chỉ dùng tay. | Giữ, đổi bối cảnh |
| XP, chuỗi ngày | Fragile | Có động lực quay lại | Bấm qua lại hai cảnh truyện 101 lần thì lên từ level 1 đến level 5. | Refactor cách thưởng |
| Knowledge Dock | Partial | Nội dung ngắn gọn | Giọng tiếng Anh đọc cả phần tiếng Việt | Giữ, tách hai ngôn ngữ |
| Bảo mật | Partial | Nội dung hiện đều nằm trong repo nên chưa thấy lỗ hổng XSS | Script CDN không có mã kiểm tra toàn vẹn, trong khi trang có quyền dùng camera | Tự lưu thư viện |

### Giao diện và đồ hoạ

- Camera đặt ngang mặt sàn nên không đọc được mê cung. Rồng cao khoảng 2,3 ô che đường đi, còn đích nằm khuất sau panel phải. `[verified]`
- Ở 1366×768, ô lệnh 9 nằm dưới thùng rác và ô 10 bị cắt. Ở 1024×768, chỉ thấy trọn 5 trên 10 ô. `[verified]`
- Font Rajdhani không có bộ chữ tiếng Việt, nên chữ có dấu bị ghép từ hai font. `[verified]`
- Nhiều chữ chỉ 11–14 px. Nút EXECUTE cao 40 px, nhỏ so với độ rung khi chỉ tay. `[verified]`
- Panel OBJECTIVE luôn hiện một câu chung. Hướng dẫn riêng của Level 2 có trong dữ liệu nhưng không bao giờ được hiển thị. `[verified]`
- Tên gọi lẫn lộn: "Drone Command", "Control the Dragon", tiếng Anh xen tiếng Việt. `[verified]`

### Hiệu năng

| Đo được | Kết quả |
|---|---|
| Khung hình trang chủ trước khi MediaPipe chạy | khoảng 135–145 fps |
| Sau khi MediaPipe chạy | khoảng 50 fps |
| Tính 7.500 hạt mỗi khung | 0,24 ms |
| Nhạc nền mỗi trang | 8–11 MB |

Đo một lần trên Intel UHD, Chrome không cửa sổ, chưa có tay trong khung hình. Nút thắt là nhận diện tay chạy cùng luồng với giao diện, không phải hiệu ứng hạt.

Google đã [ngừng hỗ trợ bản MediaPipe Hands cũ từ 01/03/2023](https://developers.google.com/edge/mediapipe/solutions/guide). Bản thay thế là [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js), và tài liệu khuyên chạy nó trong Web Worker để không chặn giao diện.

## 4. Đề xuất

Độ phức tạp: S là một thay đổi gọn, M là một module, L là nhiều module.

### Quick wins

| Đề xuất | Bài toán | Tác động | Cỡ | Rủi ro |
|---|---|---|---|---|
| Thay nhạc, thêm LICENSE và CREDITS | Rủi ro bản quyền | Công khai an toàn | S | Phải tìm nhạc thay thế |
| Sửa bảy lỗi ở mục 2.3 | Trẻ làm đúng mà máy báo sai | Chơi được trọn vẹn một vòng | M | Thấp |
| Trộn đáp án, bỏ câu đồng âm | Đoán A là đúng | Bài nghe có giá trị | S | Thấp |
| Đổi font có tiếng Việt, tăng cỡ chữ và nút | Khó đọc, khó bấm | Dễ dùng ngay | S | Phải chỉnh lại bố cục |

### Core upgrades

| Đề xuất | Bài toán | Tác động | Cỡ | Rủi ro |
|---|---|---|---|---|
| Một lớp điều khiển chung cho tay, chuột, cảm ứng | Không có camera là không chơi được | Dùng được trên mọi máy, kiểm thử tự động được | M | Phải thay cách kéo thả hiện tại |
| Hand Landmarker trong Web Worker, có bước căn chỉnh theo cỡ tay | Giật, nhận nhầm khi ngồi xa | Mượt và chính xác hơn | L | Trình duyệt cũ, cần phương án lùi |
| Tách bộ chạy chương trình khỏi phần 3D | Luật chơi và hình ảnh lệch nhau | Kiểm thử được từng lệnh | M | Thấp |
| Màn chơi là dữ liệu, có bộ giải tự động | Màn không thắng được hoặc không dạy đúng bài | Thêm màn nhanh và an toàn | M | Thấp |
| Bộ giao diện mới và model 3D mới | Khó đọc, chưa hợp trẻ em | Trông như sản phẩm thật | L | Phụ thuộc duyệt phong cách |

### Differentiators

| Đề xuất | Bài toán | Tác động | Cỡ | Rủi ro |
|---|---|---|---|---|
| Lập trình bằng cử chỉ: vẽ mũi tên trong không khí để thêm lệnh | Kéo thả bằng tay vẫn giống dùng chuột | Điểm khác biệt mà ứng dụng khối lệnh thường không có | L | Độ chính xác, cần thử với trẻ sớm |
| Học tiếng Anh trong mê cung: nghe "turn left" rồi xếp khối | Hai phần học đang tách rời | Một câu chuyện sản phẩm thống nhất | M | Cần nội dung theo độ tuổi |
| Hai người chơi, mỗi người một tay | Trẻ học một mình | Hợp lớp học và gia đình | M | Hai bàn tay che nhau |
| Trình tạo màn chơi cho giáo viên, chia sẻ bằng đường link | Nội dung ít | Giáo viên tự mở rộng, không cần máy chủ | M | Cần kiểm tra dữ liệu trong link |

**Chưa nên làm:** tài khoản, bảng xếp hạng, trợ lý AI trò chuyện với trẻ. Cả ba kéo theo máy chủ và nghĩa vụ bảo vệ dữ liệu trẻ em trong khi vòng chơi chính chưa vững.

## 5. Hướng giao diện

**Hand-painted ban ngày, thân thiện.** Rút ra từ các ảnh mẫu bạn gửi (Piece by Piece, The Epic Journey).

| Mục | Quy định |
|---|---|
| Ánh sáng | Nắng vàng, bóng râm ngả xanh, đốm nắng qua tán lá. Không dùng bóng đen |
| Vật thể | Khối to, bo tròn. Hốc tối và mép sáng vẽ sẵn vào màu đỉnh. Vệt cọ rất nhẹ |
| Chiều sâu | Vật ở xa ngả xanh ngọc và mờ dần. Nền là tranh gouache nhiều lớp |
| Vũ trụ | Hành tinh có vành, đảo bay, ngôi sao đích, tinh thể |
| Giao diện | Thẻ giấy màu kem khâu chỉ, ruy băng, khay hình ngọn đồi lượn sóng. Góc bo lệch nhau, thẻ hơi nghiêng. Không viền đen |
| Màu | Chữ `#1F5263`, kem `#FFF4DC`, xanh lá `#A9DCAE`, san hô `#F47F5F`, xanh trời `#5FA3EA`, vàng `#FFD166`, xanh thông `#2B7A78` |
| Chuyển động | Lò xo giảm chấn, không phụ thuộc tốc độ khung hình. Rồng nhún lấy đà, nhảy theo cung, lún khi chạm đất; đuôi và cánh trễ theo thân |
| Bố cục | Mọi ô lệnh luôn thấy hết từ 1024 px trở lên. Camera 3D nhìn chéo 52°, tự căn vừa sân |
| Mục tiêu bấm bằng tay | Nút từ 62 px, khối và ô lệnh từ 56 px |
| Chữ | Baloo 2 cho tiêu đề, Be Vietnam Pro cho nội dung, nhỏ nhất 16 px |
| Giảm chuyển động | Tôn trọng cài đặt của hệ điều hành |

Kỹ thuật tham khảo: [Illustrative Rendering in Team Fortress 2](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) về cách bẻ ánh sáng, [Spring-It-On](https://theorangeduck.com/page/spring-roll-call) về lò xo, và [hướng dẫn vẽ texture cho game](https://www.merustack.com/en/blog/hand-painted-texture) về sáng tối và nhiệt độ màu.

Mọi hình ảnh dựng lại được bằng các script trong `tools/art`. Cách chạy ở README.

## 6. Kế hoạch

Đây là kế hoạch ban đầu. Chỗ nào khác với bảng quyết định ở mục 0 thì theo mục 0.

**Cách làm đề xuất:** giữ Three.js và trang tĩnh, chuyển sang Vite và TypeScript, thay lõi từng phần.

- *Chỉ vá code hiện tại*: nhanh nhất, nhưng phần nhận tay vẫn nằm ở hai nơi và khó kiểm thử.
- *Làm lại bằng game engine*: đồ hoạ mạnh hơn, nhưng tải nặng, chữ tiếng Việt và phần học ngôn ngữ khó làm hơn.

### Phase 0: ổn định và chặn rủi ro

Mục tiêu: bản đang công khai an toàn và chơi được trọn một vòng.

1. Gỡ ba file nhạc, thêm `LICENSE` và `assets/CREDITS.md`.
2. Tạm ẩn Speaking. Sửa README phần micro.
3. Thêm Vite, Vitest, Playwright và GitHub Actions. Pages chỉ phát hành bản build đã qua kiểm thử.
4. Sửa bảy lỗi ở mục 2.3, mỗi lỗi có một bài test đỏ trước khi sửa.
5. Trộn đáp án bài nghe, bỏ câu đồng âm. Level 1 có đích. Sau màn cuối hiện màn tổng kết.

**Xong khi:** CI xanh trên `main`; bảy lỗi có test; Level 1 và 2 thắng được bằng tay giả lập và bằng chuột; trang không còn tải file nhạc cũ.

### Phase 1: lõi mới

Mục tiêu: điều khiển mượt, luật chơi đúng, giao diện mới cho Code Blocks.

1. `InputController`: tay, chuột, cảm ứng và bàn phím phát ra cùng một loại sự kiện.
2. Hand Landmarker trong Web Worker. Ngưỡng chụm tính theo cỡ bàn tay, có hai mức bật và tắt.
3. `ProgramEngine`: nhận chương trình và màn chơi, trả về danh sách bước. Không biết gì về 3D.
4. Màn chơi dạng JSON, bộ giải kiểm tra mọi màn trong CI.
5. Bộ giao diện mới, màn hướng dẫn và căn chỉnh tay.

**Xong khi:** `main.js` không còn bản sao phần 3D và nhận tay; giữ ít nhất 30 fps khi có tay trong khung hình trên máy Intel UHD; chơi hết Level 1 và 2 khi không có camera.

### Phase 2: mở rộng

Mục tiêu: đủ nội dung để trẻ muốn quay lại.

1. 12 màn: 4 màn tuần tự, 4 màn vòng lặp, 4 màn điều kiện. Bộ giải xác nhận mỗi màn cần đúng khái niệm nó dạy.
2. Đưa model 3D đã nghiệm thu vào game.
3. Language: từ vựng theo tuổi có hình, ôn lặp ngắt quãng, truyện trong thế giới riêng của rồng con.
4. Màn chơi kết hợp nghe tiếng Anh và xếp khối.
5. Âm thanh mới: nhạc nền và tiếng phản hồi có giấy phép rõ ràng.

**Xong khi:** 12 màn qua bộ giải; mọi file trong `assets/` có dòng trong CREDITS; mỗi trang tải dưới 5 MB, không tính model nhận tay.

### Phase 3: hoàn thiện và phát hành

1. Tự lưu Three.js, MediaPipe và font. Chạy được khi mất mạng sau lần tải đầu.
2. Trang quyền riêng tư bằng tiếng Việt, cổng phụ huynh trước khi bật micro.
3. Tự giảm hiệu ứng trên máy yếu.
4. Thử với 5–8 trẻ đúng độ tuổi, sửa ba vấn đề lớn nhất, rồi thử lại.
5. Làm thử lập trình bằng cử chỉ. Chỉ đưa vào sản phẩm nếu trẻ dùng được.

**Xong khi:** ít nhất 80% trẻ tự qua màn 1 mà không cần người lớn chỉ; không còn yêu cầu mạng tới bên thứ ba khi chưa được đồng ý.

### Phụ thuộc

```
Phase 0 ─► InputController ─► Hand Landmarker ──┐
        ├► ProgramEngine ──► màn chơi JSON ─────┼─► Phase 2 ─► Phase 3
        └► bộ giao diện ────────────────────────┘
Duyệt concept rồng ─► rồng, mê cung, cổng ──────────► ghép vào ở Phase 2
```

Làm song song được: ProgramEngine, bộ giao diện và model 3D. Hand Landmarker phải chờ InputController.

### Kiểm thử và phương án lùi

| Loại | Nội dung |
|---|---|
| Unit | ProgramEngine, bộ giải, chấm điểm nói, XP, ngưỡng cử chỉ |
| Integration | Dữ liệu bàn tay ghi sẵn đi qua InputController |
| E2E | Kéo, chuyển, xoá, chạy, thắng; từ chối camera; 1024, 1366 và 1920 px |
| Hình ảnh | So ảnh chụp từng màn hình chính |
| Thủ công | Tay thật ở 40, 70 và 100 cm, phòng sáng và tối |

Mỗi bản phát hành có tag. Có lỗi thì phát hành lại tag trước đó. Hand Landmarker có công tắc để quay về bản cũ trong suốt Phase 1.

## 7. Câu hỏi cần chốt

Bạn đã trả lời, xem mục 0. Bảng dưới giữ lại để tra cứu.

| # | Câu hỏi | Vì sao cần biết | Mặc định |
|---|---|---|---|
| 1 | Trẻ mấy tuổi, dùng ở nhà hay ở lớp? | README nói trẻ em, nhưng từ vựng là "deadline" và "priority". Quyết định chữ, độ khó và nội dung. | 7–10 tuổi, ở nhà, laptop có webcam |
| 2 | Mục đích là dự thi, dùng trong trường hay kinh doanh? | Quyết định giấy phép, quyền riêng tư và hạn chót. | Dự án giáo dục mở, phi thương mại |
| 3 | Code Blocks hay Language là sản phẩm chính? | Làm cả hai cùng lúc thì cả hai đều dở dang. | Code Blocks trước, Language chỉ sửa lỗi đến Phase 2 |
| 4 | Không có camera thì có được chơi không? | Ảnh hưởng toàn bộ lớp điều khiển. | Có. Tay là chính, chuột và cảm ứng luôn dùng được |
| 5 | Bạn có giấy phép ba bản nhạc không? Có xoá khỏi lịch sử Git không? | Xoá lịch sử cần force push, ảnh hưởng người đã clone. | Coi như không có. Gỡ khỏi bản mới, giữ lịch sử |
| 6 | Có chấp nhận gửi giọng nói của trẻ tới máy chủ nhận dạng không? | Mâu thuẫn với cam kết xử lý tại chỗ. | Không. Ẩn Speaking đến khi có đồng ý của phụ huynh |
| 7 | Chọn phong cách đồ chơi ấm áp hay giữ neon? | Chốt trước khi làm model 3D. | Đồ chơi ấm áp, giữ bối cảnh không gian |
| 8 | Con rồng hiện tại lấy từ đâu? | File không ghi nguồn, tên các phần giống model tải về. | Thay bằng rồng mới theo brief 1 |
| 9 | Ngân sách credit Higgsfield là bao nhiêu? | Mỗi lần tạo đều tốn credit. | Chỉ báo giá, chưa tạo gì đến khi có con số |

## 8. Skill đã dùng

Sáu skill bạn nêu không có trong môi trường này, nên tôi dùng loại tương đương:

| Bạn yêu cầu | Đã dùng |
|---|---|
| `deep-reader` | Đọc toàn bộ code, chạy thử theo `webapp-testing` |
| `critical-thinking` | `engineering:tech-debt`, kiểm chứng từng lỗi trên trình duyệt |
| `product-manager`, `project-manager` | `superpowers:writing-plans`, `engineering:testing-strategy` |
| `brainstorm-coach`, `flipped-interaction` | `superpowers:brainstorming` |
