# SmartNodes V4: kế hoạch

Bắt đầu 26/12/2026, nhánh `feat/toy-space-ui`. Giữ nguyên mọi điều đã chốt ở [PLAN_V3.md](PLAN_V3.md).

## 1. Yêu cầu

1. Màn có thao tác mới thì có tay ảo chỉ cách làm, có nút bỏ qua.
2. Hành tinh Bí Ẩn nhiều loại màn hơn: dễ, vừa, khó, và bộ khối đổi theo từng màn.
3. Thêm cốt truyện hoặc sang phần mới; thêm khối mới, tham khảo Scratch (ví dụ khối Chờ).
4. Tính năng sáng tạo khác: mô tả để người dùng duyệt, chưa làm.
5. Sao chổi bay ngang trời: sáng tạo và mượt hơn.

## 2. Nghiên cứu

- **Còn thiếu khái niệm nào.** Khung của Brennan và Resnick cho Scratch có bảy khái niệm: tuần tự, vòng lặp, song song, sự kiện, điều kiện, phép toán, dữ liệu ([bài gốc](https://scratched.gse.harvard.edu/ct/defining.html)). Tám hành tinh đã có năm. Chưa có thời điểm và **song song**.
- **Khối trong Scratch và ScratchJr.** Chờ, chờ tới khi, gửi tin và khi nhận tin là các khối điều khiển cơ bản ([các khối ScratchJr](https://www.scratchjr.org/pdfs/block-descriptions.pdf)).
- **Song song có khó không.** Nghiên cứu MultiLogo của Resnick thấy trẻ hay lỗi ở chỗ đồng bộ hai chương trình ([MultiLogo](https://web.media.mit.edu/~mres/papers/MultiLogo/MultiLogo.html)). Vì vậy dạy Chờ trước, rồi mới tới hai nhân vật, và chỉ có hai nhân vật.
- **Tay ảo.** Hướng dẫn thiết kế cho điều khiển bằng tay của Meta khuyên dùng bàn tay hoạt hình lặp lại để trẻ bắt chước, không chỉ dùng chữ ([Meta](https://developers.meta.com/horizon/design/hands-onboarding-best-practices/)). Nên cho bỏ qua, và chỉ dạy đúng lúc cần.
- **Màn ngẫu nhiên.** Sinh theo cách dựng dần từ lời giải thì chắc chắn giải được ([bài báo](https://par.nsf.gov//servlets/purl/10300343)).

## 3. Tay ảo hướng dẫn (`js/coach.js`)

- Bàn tay pixel diễn đúng thao tác trên giao diện thật: chụm, kéo, thả, hai tay kéo giãn. Quanh chỗ cần bấm có vòng sáng, phần còn lại tối nhẹ. Trẻ làm đúng thì sang bước sau; tay ảo không làm hộ.
- Không bao giờ nói ra lời giải. Chỉ dạy cách dùng, ví dụ "chụm vào vỏ ốc để đổi số", không nói số mấy.
- Có khối mới thì chỉ bảng giới thiệu tự mở. Bấm **Chỉ mình cách làm** trong bảng thì tay ảo mới ra, đóng bảng là chơi luôn (người dùng chốt ngày 26/12).
- Có nút **Bỏ qua** và phím Esc. Xem lại bằng nút chấm than của màn.
- Riêng bản đồ: lần đầu tới thì tay ảo tự chỉ cách vào hành tinh, một lần trên mỗi máy (`smartnodes_coach`).

## 4. Khối mới

| Khối | Giống Scratch | Ở đâu |
|---|---|---|
| Chờ (1 đến 5 nhịp) | wait | Hành tinh Mây Trôi |
| Chờ thông đường | wait until | Hành tinh Mây Trôi |
| Nhắn Bíp, và hàng "Khi Bíp nhận tin" | broadcast, when I receive | Hành tinh Hải Đăng |
| Nhảy xa, Đi lùi | hop, move back | Hành tinh Bí Ẩn |

**Nhịp.** Mỗi việc rồng làm (bước, quay, đọc phép, chờ, nhắn tin) tốn một nhịp. Câu hỏi thì không. Mây có số là còn mấy nhịp nữa mây tới. Mây qua lại thì cứ ba nhịp ghé một lần. Bíp chạy cùng lúc với rồng, mỗi nhịp một việc. Cửa chỉ mở khi có bạn đứng trên nút.

## 5. Phần 2: "Ngọn đèn cuối trời"

Tám ngôi sao cuối đã về trời thì có lá thư trong chai của Bíp, bạn rô-bốt gác hải đăng bị tắt đèn. Hành tinh Mây Trôi (Chờ đợi) rồi Hành tinh Hải Đăng (Phối hợp), 8 màn, 24 bài, 9 trang truyện, 8 sticker. Cuốn truyện chia hai phần, sang Phần 2 có thẻ tên phần do Tí Tách kéo ngang trời.

## 6. Hành tinh Bí Ẩn (`js/mystery.js`)

- Ba trạm: Dễ, Vừa, Khó. Mỗi lần vào là một kiểu màn khác lần trước, trời và đảo cũng đổi màu.
- Dựng từ lời giải: chọn chương trình trước, cho chạy trên khoảng trống để "đục" ra con đường, rồi kiểm lại bằng luật thật.
- Mở sau khi xong Phần 1 như trước. Kiểu màn dùng khối của Phần 2 chỉ xuất hiện khi đã học khối đó.

## 7. Sao chổi (`js/pixel/comet.js`)

Tí Tách có mặt, có đuôi lụa nhiều dải uốn theo đường bay, rắc bụi sao, và sao trên trời loé lên khi bay ngang qua. Mỗi lần một kiểu bay. Bay ở bản đồ và trong màn chơi; màn hình chờ thì không có, theo ý người dùng.

Sticker chưa có thì chỉ hiện bóng đen với dấu hỏi, cũng theo ý người dùng.

## 8. Xong khi

- Test đơn vị và test trình duyệt đạt. Màn nào cũng có lời giải mẫu thắng, và không thể thắng nếu bỏ khái niệm của màn.
- Đã xem bằng mắt từng màn hình mới.

## 9. Nút bí mật (`js/secret.js`)

Cho người làm game thử nhanh: xong một màn, một hành tinh, hoặc nhảy tới bất kỳ đâu, và trả lại được tiến độ thật. Mở, giấu bằng Ctrl + Alt + V. Không phải khoá bảo mật, vì mã nguồn công khai.

## 10. Đề xuất chờ duyệt, chưa làm

| Tính năng | Bé làm gì | Học được gì | Công sức |
|---|---|---|---|
| Hai bé một máy | Mỗi bé một tay: một bé xếp cho Rồng Con, một bé xếp cho Bíp, rồi cùng bấm Chạy | Chia việc, nói với nhau để khớp nhịp | Vừa. Bộ nhận tay đã thấy được hai tay |
| Màn của hôm nay | Mỗi ngày một màn bí ẩn giống nhau trên mọi máy, giải xong được đóng dấu lên tờ lịch | Ôn lại đều đặn | Nhỏ. Màn đã sinh được theo số |
| Đọc truyện thành tiếng | Chụm vào cái loa, câu đang đọc sáng lên | Bé đọc chậm vẫn theo được truyện | Nhỏ. Máy không có giọng Việt thì ẩn nút |
| Chương trình thành bài nhạc | Mỗi khối một nốt, ốc lặp thành điệp khúc, thắng rồi nghe lại bài của mình | Nghe ra vòng lặp | Vừa |
| Góc trời của mình | Kéo sticker lên tranh trời đêm, phóng to thu nhỏ bằng hai tay | Tập kéo thả, có chỗ khoe sticker | Vừa |
| Xưởng làm màn | Tự đặt ô, mây, cửa rồi gửi đường dẫn đố bạn | Nghĩ như người ra đề | Lớn. Phải kiểm màn giải được |
| Nhảy cùng Rồng Con | Giơ tay là Tiến, nghiêng người là Quay | Hiểu thứ tự lệnh bằng cả người | Lớn. Thêm mẫu nhận dáng người 5,8 MB |

Nên làm trước: hai bé một máy và màn của hôm nay.

## 11. Nhạc hai hành tinh mới (đã làm ngày 27/12)

Mây Trôi: [Napping on a Cloud](https://opengameart.org/content/napping-on-a-cloud) của congusbongus, vòng lặp 136 giây. Hải Đăng: [Seaside Village](https://opengameart.org/content/seaside-village) của KarateStudios, vòng lặp 72 giây. Cả hai là CC0, độ to chỉnh bằng các bài cũ.

## 12. Điện thoại và máy tính bảng (27/12/2026)

- Máy cảm ứng mở trang nào thì `js/fit.js` cũng đưa vào `stage.html`. Trang này giữ game trong một khung, dựng ở cỡ rộng hơn rồi thu nhỏ cho vừa màn hình (`js/stageSize.js`). Nhờ vậy chỉ cần một bộ bố cục, và quyền camera, âm thanh, toàn màn hình không mất khi đổi trang.
- Điện thoại nằm ngang: trang ít nhất 1040 x 520. Phần `@media (max-height: 600px)` trong `css/pixel.css` làm gọn các bảng.
- Máy tính bảng nằm ngang: ít nhất 1024 x 650.
- Cả hai loại máy đều phải xoay ngang mới chơi được. Dựng đứng thì chỉ hiện lời nhắc xoay.
- Camera vẫn bắt buộc. Trên màn hình cảm ứng, ngón tay cũng chạm, kéo khối và kéo giãn vỏ ốc được (`js/fingers.js`). Chuột thì vẫn không kéo được khối.
- Màn dạy khối mới: bảng giới thiệu luôn tự mở ở bước đầu, kể cả khi máy đã từng thấy khối đó. Nút "Chỉ mình cách làm" chỉ có ở khối mà màn ấy dạy, khối cũ thì không.
- Bảng tự mở thì đóng bằng nút nào ("Mình hiểu rồi" hay "Chỉ mình cách làm") tay ảo cũng ra hướng dẫn. Bước sau có mẹo riêng (1-1, 1-2, 2-1, 10-1) thì tay ảo tự ra ở bước ấy. Mở lại bảng bằng nút chấm than thì chỉ ra khi bấm "Chỉ mình cách làm".
- Bài hướng dẫn nào cũng phải có việc để chỉ ngay, kể cả khi đường ray trống hay khối mới đã ở trên tàu.
