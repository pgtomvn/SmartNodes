# SmartNodes V2: kế hoạch

Ngày 24/12/2026. Giữ nguyên những gì bạn đã chốt: bắt buộc camera, tập trung lập trình, tiếng Việt và tiếng Anh, tranh vẽ tay thân thiện có chất vũ trụ, dự án cá nhân nên không thêm công cụ build.

## 1. Nghiên cứu nói gì

| Phát hiện | Nguồn | Quyết định |
|---|---|---|
| Trẻ lớp 5–6 hay lặp từng lệnh riêng lẻ thay vì lặp cả nhóm lệnh | [Nghiên cứu về vòng lặp](https://www.researchgate.net/publication/365652145_Understanding_loops_What_are_the_misconceptions_of_lower-secondary_pupils) | Vòng lặp phải **ôm** nhóm lệnh bên trong và đếm số vòng khi chạy. Bỏ khối "Lại 2 lệnh" |
| Trẻ đọc câu điều kiện như một chuỗi lệnh thường | [Phân loại lỗi hiểu về điều kiện và vòng lặp](https://arxiv.org/pdf/2605.26966) | Khối NẾU cũng ôm lệnh bên trong. Mỗi màn NẾU chạy trên **hai bản đồ khác nhau**, nên không thể đoán trước rồi xếp cứng |
| Gỡ lỗi cần kỹ năng tự nhìn lại, chỉ thẳng đáp án thì khó chuyển sang bài khác | [Gợi ý khi gỡ lỗi Scratch](https://arxiv.org/pdf/2108.07052) | Mỗi chương có một màn sửa chương trình sai. Gợi ý đi từ câu hỏi, tới đường đi, cuối cùng mới tới khối |
| Giữ chụm tay lâu gây mỏi | [Cử chỉ di chuyển vật](https://www.researchgate.net/publication/361884987_Midair_Gestural_Techniques_for_Translation_Tasks_in_Large-Display_Interaction) | Chụm nhanh vào khối là khối tự bay vào chương trình. Vẫn kéo được khi muốn chèn vào giữa |
| Mục tiêu nhỏ không hợp với trỏ tay trong không khí | [So sánh chạm và cử chỉ](https://link.springer.com/chapter/10.1007/978-3-319-22698-9_31) | Mọi mục tiêu từ 56 px |
| Giao diện là đồ vật trong thế giới game thì nhập vai hơn | [Diegesis and designing for immersion](https://www.gamedeveloper.com/design/diegesis-and-designing-for-immersion) | Bỏ khung. Chọn màn trên bản đồ đảo, chương trình là một chú sâu |

Tôi không tìm được nghiên cứu nào chốt thứ tự dạy tốt nhất hay cỡ mục tiêu riêng cho trẻ 7–10 tuổi. Thứ tự tuần tự → lặp → điều kiện → hàm lấy theo cách các ứng dụng phổ biến đang làm, nên cần thử với trẻ thật.

## 2. Màn học

Mỗi chương là một hòn đảo, 4 màn, màn cuối là màn sửa lỗi. Tổng cộng 16 màn cộng đảo bí ẩn.

| Chương | Khái niệm | Khối mới | Bối cảnh |
|---|---|---|---|
| 1. Đồng cỏ nắng | Thứ tự các lệnh | Tiến, Quay trái, Quay phải | Buổi sáng |
| 2. Đồi ốc sên | Vòng lặp | Ốc Lặp (2–5 lần) | Chiều vàng |
| 3. Rừng nấm | Điều kiện | Ốc Tìm Sao (lặp tới khi tới sao), Nấm Nếu, Phép sao | Chạng vạng, đèn lồng |
| 4. Đêm tinh thể | Hàm | Sách phép: đặt tên cho một nhóm lệnh rồi gọi lại | Đêm sao, tinh thể sáng |
| Đảo bí ẩn | Ôn tập | Tất cả khối cơ bản, có Đổi màu và Nhảy múa | Bản đồ ngẫu nhiên, luôn giải được |

Luật mới: **tinh thể** phải nhặt hết mới tính tới sao; **pha lê** chặn đường, dùng Phép sao để phá; sân có hình tự do thay vì luôn là hình vuông.

**Chương 1 không áp dụng điều thứ ba** vì chương này dạy đúng việc xếp lệnh thẳng hàng.

**Ba điều máy phải kiểm tra được cho mỗi màn:** lời giải mẫu thắng thật; số khối nằm trong giới hạn; và *không thể* thắng bằng cách chỉ xếp lệnh thẳng hàng trong giới hạn đó (chương 2, 3, 4).

## 3. Tính năng

| # | Tính năng | Chi tiết |
|---|---|---|
| F1 | Chương trình dạng cây | Lặp, Nếu và Sách phép chứa được khối khác. Có giới hạn bước để vòng lặp vô tận không treo trang |
| F2 | Chụm nhanh để thêm khối | Khối bay vào chỗ trống kế tiếp. Kéo thả để chèn, đổi chỗ, bỏ đi |
| F3 | Chạy từng bước | Mỗi lần bấm chạy đúng một bước, để tìm lỗi |
| F4 | Rồng nói chuyện | Rồng nêu nhiệm vụ, và nói rõ sai ở đâu: đụng đá, thiếu tinh thể, dừng sớm, đi lòng vòng |
| F5 | Gợi ý ba nấc | Câu hỏi gợi mở → hiện dấu chân đường đi → khối cần dùng sáng lên |
| F6 | Sao và tiến độ | 1 sao khi thắng, 3 sao khi dùng ít khối. Lưu trên máy. Màn đầu mỗi chương luôn mở, để không ai bị kẹt |
| F7 | Âm thanh | Tiếng nhặt, thả, nhảy, tinh thể, thắng; tạo bằng code nên không vướng bản quyền |
| F8 | Đảo bí ẩn | Bản đồ ngẫu nhiên, mỗi lần một khác |

## 4. Giao diện không khung

Nguyên tắc: **mỗi thứ là một đồ vật có hình riêng**, không phải một ô chữ nhật bo góc. Chữ đặt thẳng lên cảnh, có viền màu để đọc được.

| Thành phần | Trước | Sau |
|---|---|---|
| Chọn màn | Nút tròn 1, 2 | Bản đồ 3D: bốn hòn đảo bay, mỗi màn là một phiến đá, rồng đứng ở màn đang chơi |
| Khối lệnh | Ô bo góc có icon | Đồ vật có hình riêng: mũi tên, ốc sên, cây nấm, sách phép, đũa sao |
| Kho khối | Thẻ kem | Dây leo, các khối treo như quả |
| Chương trình | Hàng ô vuông | Chú sâu: đầu là chỗ bắt đầu, mỗi đốt mang một lệnh. Thân ốc kéo dài để cõng nhóm lệnh lặp |
| Nhiệm vụ và thông báo | Thẻ tiêu đề | Bong bóng lời nói hình đám mây của rồng |
| Camera | Khung vuông | Gương hình giọt nước |
| Nút | Viên thuốc | Nét cọ (nút chính), biển gỗ hình mũi tên (đi lại), đồ vật tự do (công cụ) |
| Thắng màn | Hộp thoại | Camera bay lại gần rồng, sao bay lên trời, chữ lớn đặt thẳng lên cảnh |
| Bật camera | Hộp thoại | Chữ và bàn tay lớn trên nền mờ |
| Ba bước hướng dẫn | Ba thẻ giống nhau | Ba miếng cắt khác nhau: đám mây, chiếc lá, viên sỏi |

Vẫn giữ: mục tiêu từ 56 px, chữ từ 16 px, thấy hết ở 1024, 1366 và 1920 px, tôn trọng cài đặt giảm chuyển động.

## 5. Các bước làm

**Trạng thái: cả 7 bước đã xong.** Còn thiếu một việc máy không làm thay được: thử với bàn tay thật và trẻ thật.

| Bước | Nội dung | Xong khi |
|---|---|---|
| 1 | `programEngine.js` mới, `missions.js` 16 màn, bộ sinh màn ngẫu nhiên | Unit test chứng minh ba điều ở mục 2 |
| 2 | Hình vẽ: khối, sâu, dây leo, mảnh cắt, nền chiều, nền chạng vạng, nền đêm | Script trong `tools/art` dựng lại được |
| 3 | `blockSystem.js` mới và giao diện màn chơi | Test trình duyệt: chụm nhanh, chèn, đưa vào ốc, bỏ đi, mất dấu tay |
| 4 | Cảnh màn chơi: bốn bối cảnh, tinh thể, pha lê, hai bản đồ, cảnh thắng | Mỗi chương thắng được bằng tay giả lập |
| 5 | Bản đồ đảo, trang chủ, màn bật camera | Đi hết luồng trang chủ → bản đồ → màn → màn kế |
| 6 | Âm thanh, gợi ý, chạy từng bước | Có test cho gợi ý và chạy từng bước. Âm thanh chưa có test, cần nghe thử |
| 7 | Brief 3D cho agent khác, tài liệu | Dán prompt là giao được |

## 5b. Đang chờ chọn: phong cách mới

Bạn thấy font và hình hiện tại chưa hiện đại. Bốn hướng để chọn, cùng một màn chơi: [bảng phong cách](bang-phong-cach.webp).

| # | Hướng | Game tham khảo | Font |
|---|---|---|---|
| 1 | Đồ chơi bóng mịn | Astro Bot | Lexend |
| 2 | Khối phẳng tối giản | Monument Valley, Alto's Odyssey | Quicksand |
| 3 | Đảo low-poly tươi | Alba, Animal Crossing | M PLUS Rounded 1c |
| 4 | Thiên hà phát sáng | Sky, Super Mario Galaxy | Nunito |

Đổi phong cách chỉ thay hình, màu, font và chất liệu. Luật chơi, màn học và thao tác tay giữ nguyên.

## 6. Để sau

- **Trẻ tự xây màn và gửi bạn bằng đường link.** Rất hợp lớp học, nhưng cần luồng thao tác riêng. Nên làm sau khi đã thử chương 1–2 với trẻ.
- Biến và bộ đếm (chương 5), hai người chơi, vẽ mũi tên trong không khí để thêm lệnh.
- Hand Landmarker trong Web Worker, và tự lưu thư viện để chạy khi mất mạng.

## 7. Khi thử với trẻ, nên quan sát

1. Trẻ có tự phát hiện chụm nhanh là thêm khối không, hay cứ kéo?
2. Ở màn 2-2, trẻ cho ốc cõng cả bốn lệnh hay chỉ một? Đây là lỗi hiểu hay gặp nhất về vòng lặp.
3. Ở màn 3-2, trẻ có đọc được "Nếu bị chặn" không, hay cần giải thích bằng lời?
4. Sau bao lâu thì mỏi tay?
5. Màn nào phải bấm Gợi ý tới nấc ba? Màn đó cần một màn đệm phía trước.
