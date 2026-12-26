# Chính sách riêng tư và an toàn: tài liệu nội bộ

Trang người chơi thấy nằm ở `policy.html` và bảng hiện lần đầu. Chữ ở `js/policyText.js`. Tài liệu này dành cho người vận hành.

## 1. Điều đã hứa và chỗ kiểm chứng

| Điều hứa | Kiểm chứng ở đâu |
|---|---|
| Chưa đồng ý thì camera chưa bật, bộ nhận tay chưa tải | `js/cameraGate.js`, `js/main.js`; test `tests/e2e/policy.test.js` |
| Không ghi hình, không lưu, không gửi hình | `js/handCursor.js` đưa khung hình sang `js/handWorker.js`, xử lý xong thì `image.close()`. Không có `MediaRecorder` hay lệnh tải lên nào |
| Micro không bật | `getUserMedia({ audio: false })` |
| Không cookie, tiến trình chỉ ở trình duyệt | Chỉ dùng `localStorage` và `sessionStorage`, khoá bắt đầu bằng `smartnodes_` |
| Google nhận số liệu kỹ thuật | Đọc mã MediaPipe Tasks 1.5.0: gửi tới `odml.pa.googleapis.com/v1/log`, 60 giây một lần. Có hệ điều hành, phiên bản, loại tác vụ, số khung hình, độ trễ, thời gian chạy |

Đổi phiên bản MediaPipe, thêm thư viện hay thêm dịch vụ thì phải kiểm lại bảng này, sửa chữ và tăng `VERSION`.

## 2. Căn cứ pháp lý đã tra (26/12/2026)

Mình không phải luật sư. Phần này để người rành luật xem nhanh hơn.

- **Luật Trẻ em 2016.** Trẻ em là người dưới 16 tuổi ([Điều 1](https://hethongphapluat.com/law-no-102-2016-qh13-dated-april-05th-2016-children/dieu-1)). Điều 21 bảo vệ đời sống riêng tư. Điều 54 giao trách nhiệm cho bên cung cấp dịch vụ trên mạng.
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.** Cùng có hiệu lực từ 01/01/2026, [thay Nghị định 13/2023](https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/nghi-dinh-so-356-2025-nd-cp-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-bao-ve-du-lieu-ca-nhan). Đừng dẫn Nghị định 13 nữa.
- **Trẻ từ 7 tuổi.** Luật 2025 đòi cả trẻ và người đại diện đồng ý khi [công bố, tiết lộ chuyện riêng tư của trẻ](https://lsvn.vn/cong-bo-du-lieu-ca-nhan-cua-tre-tu-07-tuoi-phai-duoc-nguoi-dai-dien-dong-y-a167752.html), không phải cho mọi việc xử lý dữ liệu.
- **COPPA (Mỹ).** Địa chỉ IP là một dạng [thông tin cá nhân](https://www.law.cornell.edu/cfr/text/16/312.2), và chủ trang dành cho trẻ [chịu trách nhiệm cả phần thư viện bên thứ ba thu thập](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions). Bản sửa đổi có hạn tuân thủ [22/04/2026](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule).
- **GDPR (châu Âu).** [Điều 8](https://gdpr-info.eu/art-8-gdpr/): dưới 16 tuổi cần cha mẹ đồng ý, mỗi nước có thể hạ tới 13. [Điều 12](https://gdpr-info.eu/art-12-gdpr/): viết sao cho trẻ hiểu được.
- **MediaPipe.** Google giao cho người làm ứng dụng việc [xin đồng ý về số liệu](https://developers.google.com/edge/mediapipe/legal/tos). Không có nút tắt chính thức.

**Chưa kiểm được ở văn bản gốc:** toàn văn Nghị định 356, hạn báo sự cố 72 giờ ở Điều 23 của Luật 2025, và việc xử lý hình chỉ trên máy có bị tính là xử lý dữ liệu cá nhân không.

## 3. Trước khi đưa lên mạng

- [ ] Điền `CONTACT` trong `js/policyText.js`: người vận hành, email. Ba mẹ phải có chỗ để hỏi và báo sự cố.
- [ ] Nhờ người rành luật xem lại, nhất là hồ sơ đánh giá tác động (Điều 21 Luật 2025) và cách xác nhận người đồng ý là ba mẹ. Ô tick hiện nay không kiểm chứng được điều đó.
- [ ] Chọn nơi đặt trang, xem nơi đó giữ nhật ký truy cập gì và bao lâu, rồi ghi thêm vào chính sách.
- [ ] Nếu muốn bớt bên thứ ba: tự đặt phông chữ và tệp của bộ nhận tay trên cùng máy chủ với trò chơi. Phần gửi số liệu vẫn còn.
- [x] Trang Language cũ, chưa qua bước đồng ý: đã gỡ ngày 26/12/2026.
- [ ] itch.io: [điều khoản](https://itch.io/docs/legal/terms) chỉ cho người trên 13 tuổi dùng, và [trang của họ](https://itch.io/docs/legal/privacy-policy) có cookie và Google Analytics. Trang game ở đó phải nói với người lớn. Gửi cho trẻ thì dùng địa chỉ GitHub Pages hoặc tên miền riêng.
- [ ] Trường học dùng thì xin ý kiến phụ huynh trước.

## 4. Khi có sự cố

| Mức | Ví dụ | Làm trong |
|---|---|---|
| Khẩn | Trẻ đang gặp nguy hiểm, có dấu hiệu bị xâm hại | Ngay lập tức |
| Cao | Trò chơi gửi hoặc lưu hình trái với chính sách; trang bị chèn nội dung lạ | Trong ngày |
| Thường | Nội dung gây khó hiểu, lỗi hiển thị, câu hỏi về riêng tư | 3 ngày làm việc |

1. **Nhận tin.** Ghi thời điểm, ai báo, chuyện gì. Không hỏi thêm thông tin riêng của trẻ nếu không cần.
2. **Mức Khẩn:** gọi 111 (Tổng đài điện thoại quốc gia bảo vệ trẻ em), hoặc 113 khi nguy hiểm ngay trước mắt. Không tự điều tra, không hỏi dồn trẻ.
3. **Mức Cao:** gỡ trang xuống hoặc quay về bản trước. Giữ lại nhật ký và bản mã lúc xảy ra.
4. **Tìm nguyên nhân**, sửa, thêm bài test để không lặp lại.
5. **Báo người bị ảnh hưởng**, và cơ quan chuyên trách về dữ liệu cá nhân khi luật yêu cầu. Hỏi người rành luật về thời hạn ngay trong ngày đầu.
6. **Ghi lại** bài học, sửa chính sách nếu cần và tăng `VERSION`.
