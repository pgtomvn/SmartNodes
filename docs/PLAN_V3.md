# SmartNodes V3: kế hoạch

Ngày 24/12/2026. Tiếp nối [PLAN_V2.md](PLAN_V2.md). Chỗ nào hai file khác nhau thì theo file này.

## 1. Đã chốt

| Việc | Quyết định của bạn |
|---|---|
| Phong cách | Chỉ còn pixel 2.5D. Bản nhựa bóng 3D đã gỡ khỏi game ngày 25/12/2026, code cũ còn trong lịch sử git |
| Nền trời | Gradient, theo kiểu trang portfolio của bạn |
| Chuyển động | Mượt, có hiệu ứng sáng tạo |
| Nhận tay | Hai tay trước. Chưa làm nhận cơ thể |
| Phím tắt | Chỉ cho công cụ. Xếp khối vẫn phải bằng tay, camera vẫn bắt buộc |
| Học tập | Cốt truyện tuyến tính mở theo từng màn, đoán trước rồi chạy, sổ sticker |
| Nhạc | Tải bộ A và B để nghe thử rồi chọn |
| Hình | Giao subagent chuyên vẽ. Bỏ mèo bò sữa ở mọi nơi |

## 2. Nghiên cứu và số đo

Đo trên máy này (Intel UHD), khung hình 640x480 có một bàn tay, trong lúc máy còn chạy việc khác:

| Cách nhận tay | Một lần nhận | Trang vẽ một khung |
|---|---|---|
| Đang dùng: MediaPipe Hands, chung luồng với trang | 55 ms | **56 ms, khoảng 18 khung/giây** |
| Mới: Hand Landmarker trên GPU, luồng riêng | 44 ms | **7 ms, khoảng 144 khung/giây** |
| Mới, chạy bằng CPU | 194 ms | 7 ms |
| Thêm nhận cơ thể (Pose lite, GPU) | cộng 24 ms | 7 ms |

| Phát hiện | Nguồn | Áp dụng |
|---|---|---|
| Lệnh nhận tay chặn giao diện, nên chạy trong Web Worker | [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js) | `js/handWorker.js` |
| Bộ lọc 1 Euro: tay đứng yên thì lọc rung mạnh, tay đi nhanh thì bám sát. Chỉnh `mincutoff` trước, `beta` sau | [Casiez và cộng sự](https://cristal.univ-lille.fr/~casiez/1euro) | `js/pointer.js` |
| Trẻ mỏi tay khi điều khiển trong không khí | [Nghiên cứu trên 30 học sinh tiểu học](https://eudl.eu/pdf/10.1007/978-3-319-76111-4_13) | Tay chỉ cần đi trong vùng giữa khung hình là tới mọi góc màn hình |
| Đoán, chạy, rồi mới xem vì sao (PRIMM) | [Raspberry Pi Foundation](https://static.raspberrypi.org/files/curriculum/quickreads/11-Pedagogy_Summary_PRIMM_V4_2023.pdf) | Đoán ô rồng sẽ dừng. Bằng chứng chủ yếu từ học sinh cấp hai, nên cần thử với trẻ thật |

Tôi không tìm thấy nghiên cứu nào về cử chỉ **hai tay** cho trẻ em, nên mọi việc đều làm được bằng một tay. Hai tay chỉ là cách nhanh và vui hơn.

## 3. Nhận tay

| Phần | Cách làm |
|---|---|
| `js/handWorker.js` | Luồng riêng, chạy Hand Landmarker hai tay. Thử GPU trước, hỏng thì dùng CPU |
| `js/pointer.js` | Tính toán thuần, có unit test: vùng tay thoải mái, bộ lọc 1 Euro, đoán trước vài mili giây giữa hai lần nhận |
| `js/handCursor.js` | Camera, hai con trỏ, bấm, rê. Camera và bộ nhận tay mở song song để vào nhanh hơn |

- Con trỏ vẽ theo nhịp màn hình, không theo nhịp camera.
- **Bấm đúng chỗ đang chỉ.** Lúc chụm, đầu ngón trỏ luôn xê dịch, nên cú bấm lấy vị trí ngay trước khi chụm.
- Tay nào cũng dùng được, hợp cả trẻ thuận tay trái. Tay này đang kéo khối thì tay kia không giành.
- **Hai tay kéo giãn ốc:** một tay chụm vỏ ốc, tay kia chụm rồi kéo ra xa hay lại gần để đổi số lần lặp. Chụm vào số như cũ vẫn được.

## 4. Phím tắt

Chỉ hoạt động khi camera đang chạy. Bấm `?` để xem bảng phím.

| Phím | Việc | Phím | Việc |
|---|---|---|---|
| Cách | Chạy, dừng | H | Gợi ý |
| S hoặc → | Từng bước | T | Tốc độ |
| Z | Hoàn tác | M | Âm thanh |
| Y | Làm lại bước vừa hoàn tác | L | Đổi ngôn ngữ |
| R | Xếp lại từ đầu | B | Sổ truyện và sticker |
| Esc | Đóng bảng, hoặc về bản đồ | ? | Bảng phím |

Hoàn tác có cả nút để bấm bằng tay.

## 5. Học tập

**Cốt truyện "Đêm trời tắt sao".** Sao chổi Tí Tách ngủ gật, va vào bầu trời làm sao rơi xuống bốn hành tinh. Rồng Con đi nhặt sao, gặp Bé Cú, Bác Ốc Vàng, rồi chính Tí Tách. 17 trang: một trang mở đầu và một trang cho mỗi màn. Mỗi trang có tranh, tiếng Việt và tiếng Anh, và nhắc nhẹ tới khái niệm vừa học.

- Xong màn mới nào thì mở **trang kế tiếp**, nên dù chơi nhảy chương thì truyện vẫn đọc theo đúng thứ tự.
- Nội dung ở `js/story.js`. Đọc lại trong Sổ trên bản đồ.

**Đoán trước rồi chạy.** Lần chạy đầu của mỗi màn, rồng hỏi: "Mình sẽ dừng ở ô nào?". Trẻ chụm vào một ô để cắm cờ, rồi rồng chạy. Đoán đúng được huy hiệu Mắt Tinh. Bấm Chạy lần nữa để bỏ qua. Đoán sai không bị trừ gì.

**Sổ sticker.** Mỗi màn đạt 3 sao mở một sticker. Ô chưa có hiện bóng mờ, chụm vào thì sang đúng màn đó để thử lại.

## 6. Hình và chuyển động

- Trời: 26 nấc màu pha chấm 4x4 như trong portfolio. Bỏ kiểu chia dải.
- Hình trượt theo điểm ảnh thật của màn hình, không nhảy từng ô pixel to.
- Rồng có hoạt hình 8 khung cho mỗi động tác: thở, nhảy, đụng, ăn mừng, vẫy tay, niệm phép.
- Chuyển trang bằng vòng tròn khép lại rồi mở ra tại chỗ vừa bấm.
- Khối bay vào đoàn tàu kéo theo bụi sao, ô sân nhún khi rồng đáp, thắng màn thì sao bay lên trời.
- Mỗi hành tinh có công trình và đồ trang trí riêng, thay vì dùng chung cây và nấm.
- Máy bật "giảm chuyển động" thì tắt hết phần này.

**Giao subagent**, mỗi người một nhóm file riêng: (1) hoạt hình rồng; (2) công trình và đồ trang trí; (3) 17 tranh truyện và 16 sticker.

## 7. Nhạc

| Bộ | Trang chủ, bản đồ | Màn chơi | Giấy phép |
|---|---|---|---|
| A. [Chiptune Adventures](https://opengameart.org/content/4-chiptunes-adventure), Juhani Junkala | Stage Select | Stage 1, Stage 2 | CC0 |
| B. [Simple menu loop](https://opengameart.org/node/186484), polosik, và [Lonely Night](https://opengameart.org/node/162656), Centurion_of_war | Simple menu loop | Lonely Night | CC0 |

Nay chỉ còn hai bài sảnh chờ, xem mục 13. Ba bài Minecraft bị gỡ khỏi game.

## 8. Xong khi

1. Unit test và test trình duyệt đều đạt.
2. Test có hai bàn tay giả lập: tay trái chơi được, kéo giãn ốc, mất một tay không làm kẹt tay kia.
3. Con trỏ mới ít trễ hơn và ít rung hơn con trỏ cũ trên cùng một chuỗi chuyển động.
4. Trang vẽ mượt trong lúc nhận tay thật đang chạy, đo lại trên máy này.
5. Ở 1024, 1366 và 1920 px: không chữ nào bị cắt, không nút nào bị che, mục tiêu từ 56 px.

Máy không kiểm tra thay được: tay thật, trẻ thật, và nhạc có hay không.

## 9. Tám hành tinh

Thứ tự khái niệm:

| Hành tinh | Khái niệm | Khối mới |
|---|---|---|
| 1 Trạm Khởi Hành | Thứ tự | Tiến, Quay trái, Quay phải |
| 2 Ốc Sên | Vòng lặp | Ốc Lặp |
| 3 Nấm | Nếu… thì… | Ốc Tìm Sao, nấm "nếu bị chặn", Phép sao |
| 4 Hai Mùa | Nếu… không thì… | Nấm hai ngăn |
| 5 Chuông | Sự kiện | Hàng lời dặn cho chuông |
| 6 Vành Đai | Lặp trong lặp | Không có khối mới, chỉ có cách ghép mới |
| 7 Pha Lê | Hàm | Sách phép |
| 8 Vườn Sao | Biến | Thêm 1, Ốc Đếm Túi |
| 9 Bí Ẩn | Ôn tập, mỗi lần một bản đồ mới | |

**Dựa trên:** Code.org [khoá E](https://curriculum.code.org/csf-20/coursee.pdf) rồi [khoá F](https://curriculum.code.org/csf-19/coursef.pdf), [chuẩn CSTA](https://csteachers.org/wp-content/uploads/2025/03/2017-csta-k-12-standards-progression-chart.pdf), [tổng quan nghiên cứu của CSTA](https://csteachers.org/algorithms-and-programming-literature-review/), [chương trình KS2 của Raspberry Pi](https://www.raspberrypi.org/curriculum/key-stage-2).
CSTA xếp vòng lặp lồng nhau vào lứa 11 đến 14 tuổi, còn Code.org dạy từ lớp 4. Vì vậy nó đứng sau và sân chơi nhỏ.

**Cách học:** mỗi hành tinh 4 màn, mỗi màn 3 bước, từ dễ tới khó. Màn cuối là sửa chương trình sai. Xong hết hành tinh trước mới mở hành tinh sau.

**Luật thêm:** rồng đụng vật cản thì lượt chạy dừng ngay. Trước đó 10 bài thắng được mà không cần khái niệm mới, nhờ cho rồng đụng tường. Sau khi sửa luật và bớt một ô khối ở 8-2 và 8-3, dò lại không còn bài nào như vậy.

**Sao đã lưu:** Pha Lê từ số 4 chuyển thành số 7, sao cũ tự dời theo một lần (`moveOldStars` trong `js/progress.js`).

## 10. Bản đồ chia trang và cài đặt

- Chín hành tinh nằm trên hai trang trời: 1 đến 4, rồi 5 đến Bí Ẩn. Có hành tinh gần và to, có hành tinh xa và nhỏ. Mở bản đồ thì tới trang có hành tinh đang chơi.
- Sang trang bằng biển gỗ, phím mũi tên, hoặc chụm vào trời rồi kéo. Hành tinh gần trôi nhanh hơn hành tinh xa.
- Tên hành tinh ghi đầy đủ: "Hành tinh Ốc Sên", không rút thành "Ốc Sên".
- Toàn màn hình: tự vào ở lần bấm hoặc gõ phím thật đầu tiên, giữ nguyên khi đổi trang. Giữ Esc để thoát; đã thoát thì không kéo vào lại trong lần chơi đó. Phím F hoặc Cài đặt để bật, tắt.
- Nút Cài đặt có ở trang chủ, bản đồ và màn chơi: âm lượng nhạc, âm lượng tiếng động, ngôn ngữ, toàn màn hình, bảng phím tắt. Nút ngôn ngữ riêng đã bỏ khỏi các màn hình; chỉ bảng bật camera còn giữ, vì lúc đó chưa mở được Cài đặt. Mức 4 trên 5 là độ to gốc.

## 11. Truyện, chuyến bay và nhạc theo hành tinh

- **Truyện:** 33 trang viết lại theo giọng kể, có lời thoại, mỗi trang từ hai câu trở lên (180 đến 270 chữ cái). Màn hình rộng từ 1160 px thì sách mở đôi, tranh bên trái và chữ bên phải.
- **Chuyến bay:** xong màn cuối của một hành tinh thì về phong cảnh hành tinh đó. Tên lửa đáp xuống, Rồng Con nhảy lên, bay theo đường sao; hành tinh mới sáng dần rồi Rồng Con đáp xuống màn 1. Chừng 9 giây, chụm tay hoặc phím cách để tới luôn. Bật giảm chuyển động thì tới thẳng. Sau Vườn Sao là Hành tinh Bí Ẩn.
- **Nhạc:** trang chủ và bản đồ phát luân phiên hai bài (`LOBBY`), trong màn thì theo hành tinh (`PLANETS` trong `js/music.js`). Vì vậy hàng chọn bài nhạc trong Cài đặt đã bỏ.

## 12. Đề xuất, chưa làm

**Sticker.** Hiện sticker chỉ để sưu tầm: đủ 3 sao thì có, chụm vào thì lấp lánh. Nghiên cứu cho thấy phần thưởng biết trước dễ làm trẻ bớt thích chính việc đang làm, còn phần thưởng bất ngờ thì không ([tóm tắt nghiên cứu của Lepper](https://psychologytoday.com/blog/growing-friendships/201903/what-s-wrong-sticker-charts-and-reward-systems)). Vì vậy nên biến sticker thành đồ để sáng tạo, không thêm điểm hay bảng xếp hạng.

- *Góc trời của mình:* chụm sticker, kéo dán lên một tranh trời đêm, phóng to, thu nhỏ bằng hai tay. Tranh tự lưu. Khớp với truyện nhặt sao về trời và tập luôn thao tác kéo thả.
- *Đủ bốn sticker của một hành tinh* thì nhân vật ở đó xuất hiện trong tranh và cử động.

**Cử động cơ thể.** Một nghiên cứu nhỏ (10 học sinh lớp 1) thấy cử động khớp với khái niệm giúp các em hiểu lệnh và thứ tự lệnh hơn ([Kim và Kwon](https://par.nsf.gov/biblio/10581620)). Cỡ mẫu quá nhỏ để coi là chắc chắn.

- *Nhảy cùng Rồng Con:* đọc chương trình bằng cả người. Giơ hai tay là Tiến, nghiêng người là Quay, nhún là Phép sao. Đặt ở Hành tinh Bí Ẩn và làm giờ nghỉ giữa hai hành tinh, không bắt buộc.
- Mẫu nhận dáng người bản nhẹ nặng 5,8 MB. Phải đo tốc độ khi chạy cùng bộ nhận tay trước, và chỉ bật lúc nhảy.

**Khác.** Đọc truyện thành tiếng (trang truyện nay dài hơn, bé 7 tuổi đọc còn chậm). Xưởng làm màn: tự đặt ô, đặt sao rồi đố người khác giải.

## 13. Nhạc từng hành tinh và tiếng chuyến bay (đã làm)

Mỗi hành tinh một bài riêng, đều CC0, chọn theo nhạc cụ khác nhau. Mỗi bài được cắt đúng một vòng, phần ngân cuối bài gối lên đầu bài nên lặp không hụt nhịp. Ba bài cũ dùng chung đã gỡ. Nghe cả bộ ở `tools/nghe-nhac.html`.

| Hành tinh | Bài | Tác giả | Cỡ file gốc |
|---|---|---|---|
| Trạm Khởi Hành | [Gone Fishin'](https://opengameart.org/content/gone-fishin) | You're Perfect Studio | 3,5 MB |
| Ốc Sên | [Feel good island](https://opengameart.org/content/feel-good-island) | Brandon75689 | 1,6 MB |
| Nấm | [Town Theme RPG](https://opengameart.org/content/town-theme-rpg) | cynicmusic | 1,3 MB |
| Hai Mùa | [Snow Globe](https://opengameart.org/content/snow-globe) | Bobjt | 2,7 MB |
| Chuông | [Happy Lullaby](https://opengameart.org/content/happy-lullaby-song17) | cynicmusic | 0,4 MB |
| Vành Đai | [Clocktower](https://opengameart.org/content/clocktower-clockwise-clockwork-time-passing-loop) | KiluaBoy | 1,0 MB |
| Pha Lê | [Magic Space](https://opengameart.org/content/magic-space) | CodeManu | 2,2 MB |
| Vườn Sao | [Apple Cider](https://opengameart.org/content/apple-cider) | Zane Little Music | 3,2 MB |
| Bí Ẩn | [Krakatoa](https://opengameart.org/content/krakatoa) | Kistol | 1,1 MB |

Tiếng tên lửa ở trang chủ (`takeoff`) và tám tiếng của chuyến bay (`descend`, `touch`, `board`, `launch`, `cruise`, `reveal`, `tumble`, `land`) tạo bằng mã trong `js/sfx.js`, không dùng file.

## 14. Đoạn chúc mừng, vòng tròn chuyển trang và chính sách riêng tư (đã làm)

**Chúc mừng (`js/pixel/party.js`).** Bản cũ kéo giãn cả hòn đảo rồi đổi phắt sang đảo khác ở giây 1,07; Rồng Con có khung bị trống vì tấm hình cỡ lớn lúc ấy mới tải. Bản mới: rồng nhún, ôm ngôi sao nhảy lên và xoay một vòng, sân lặn xuống, bục trồi lên đón. Chạm bục thì thẻ khen bật ra và ba ngôi sao bay từ tay rồng sang thẻ. Hình được vẽ sẵn lúc máy rảnh. `tests/e2e/win.test.js` soi từng khung 1/60 giây.

**Trang chủ.** Bấm chơi thì Rồng Con bay lên lượn giữa trời, vòng tròn bám theo, dừng quanh rồng một nhịp rồi mới khép (`track` trong `js/iris.js`).

**Chính sách (`js/policy.js`, `policy.html`).** Lần đầu vào bất kỳ trang nào của trò chơi cũng phải tick đồng ý. Trước đó camera chưa bật và bộ nhận tay chưa tải. Đọc lại và ngừng đồng ý ở Cài đặt, mục Riêng tư. Sửa điều khoản thì tăng `VERSION` để hỏi lại.

- Ba thẻ: cho bé (ngắn), cho ba mẹ và thầy cô (10 mục, có mục lục), chơi an toàn (6 quy tắc). Ý chính: hệ thống không ghi lại thông tin của người chơi. Phần MediaPipe của Google nói rõ ở mục 3.
- Đối chiếu với mã, căn cứ luật, việc cần làm trước khi lên mạng và cách xử lý sự cố: [CHINH_SACH_VA_AN_TOAN.md](CHINH_SACH_VA_AN_TOAN.md).
