// js/policyText.js
// Chữ của trang chính sách: bản cho trẻ, bản chi tiết cho ba mẹ và thầy cô, quy tắc chơi an toàn. Chỉ có chữ, không có mã.
// Sửa nội dung thì tăng VERSION, trò chơi sẽ hỏi đồng ý lại. Mỗi điều viết ở đây phải đúng với mã; ghi chú đối chiếu ở docs/CHINH_SACH_VA_AN_TOAN.md.
const say = (vi, en) => ({ vi, en });

export const VERSION = "3";
export const CONTACT = ""; // email hoặc trang liên hệ của người vận hành. Điền vào đây trước khi đưa trò chơi lên mạng.
export const UPDATED = say("Cập nhật ngày 26/12/2026", "Updated 26 December 2026");

/* ---------- cho bé ---------- */
export const PROMISES = [
  ["lock", say("Không ghi lại thông tin của bạn", "We keep no information about you"), say("Không hỏi tên, không cần tài khoản.", "No name, no account.")],
  ["camera", say("Camera chỉ để thấy tay bạn", "The camera only looks for your hands"), say("Hình không bị ghi, cũng không bị lưu lại.", "Nothing is recorded or saved.")],
  ["star", say("Sao và sticker ở lại máy này", "Stars and stickers stay here"), say("Để lần sau bạn chơi tiếp.", "So you can carry on next time.")],
];
export const GOOGLE_NOTE = say("Phần nhận ra bàn tay là MediaPipe của Google, chạy ngay trên máy này. Google nhận vài con số kỹ thuật, như máy chạy nhanh hay chậm. Hình của bạn thì không gửi đi.", "The part that spots your hands is Google's MediaPipe, and it runs on this computer. Google gets a few technical numbers, such as how fast it runs. Your pictures are not sent.");

/* ---------- chơi an toàn ---------- */
export const SAFETY = [
  ["eye", say("Có người lớn ở gần", "Keep a grown-up near"), say("Nhờ ba mẹ hoặc thầy cô ngồi gần khi bật camera.", "Ask a parent or teacher to stay close when the camera is on.")],
  ["hand", say("Chừa chỗ để vung tay", "Make room to move"), say("Nhìn quanh xem có đụng trúng ai hay vật gì không.", "Look around so you don't bump into anyone or anything.")],
  ["turtle", say("Nghỉ một chút", "Take a break"), say("Xong một hành tinh thì đứng dậy, nhìn ra xa.", "After each planet, stand up and look far away.")],
  ["lock", say("Giữ kín chuyện riêng", "Keep private things private"), say("Đừng cho người lạ trên mạng biết tên, trường hay địa chỉ.", "Never tell strangers online your name, school or address.")],
  ["paw", say("Chơi chung thì nhường nhau", "Share and take turns"), say("Mỗi bạn một màn. Bạn làm chưa được thì mình cổ vũ.", "One level each. Cheer when a friend gets stuck.")],
  ["bang", say("Thấy lạ thì dừng lại", "Stop if something feels wrong"), say("Gọi người lớn ngay. Cần giúp đỡ, hãy gọi 111.", "Call a grown-up right away. In Vietnam, call 111 for help.")],
];

/* ---------- cho ba mẹ và thầy cô ---------- */
export const INTRO = say("SmartNodes là trò chơi học lập trình cho trẻ 7 đến 10 tuổi. Hệ thống không ghi lại thông tin của người chơi.", "SmartNodes is a coding game for children aged 7 to 10. The system does not record information about its players.");
// Mỗi mục: [tiêu đề, ...các khối]. Khối là đoạn chữ, { list: [...] }, { table: [[...], ...] } hoặc { links: [[chữ, địa chỉ]] }.
export const ADULTS = [
  [say("Thông tin không thu thập", "What we do not collect"),
    say("Trò chơi không yêu cầu và không nhận những thông tin sau:", "The game does not ask for or receive:"),
    { list: [
      say("Họ tên, tuổi, ngày sinh, trường lớp, địa chỉ, email, số điện thoại.", "Name, age, date of birth, school, address, email or phone number."),
      say("Ảnh, video, giọng nói, dữ liệu khuôn mặt.", "Photos, video, voice or face data."),
      say("Vị trí của máy, danh bạ, tệp trong máy.", "The computer's location, contacts or files."),
    ] },
    say("Trò chơi không có tài khoản và không có máy chủ lưu dữ liệu người chơi.", "There are no accounts, and no server that stores player data.")],
  [say("Camera", "The camera"),
    say("Trẻ điều khiển trò chơi bằng tay, nên camera là bắt buộc. Camera chỉ bật sau khi có người đồng ý ở trang này và cho phép trong trình duyệt.", "Children play with their hands, so the camera is required. It turns on only after someone agrees on this page and allows it in the browser."),
    { list: [
      say("Từng khung hình nằm trong bộ nhớ tạm của máy, xử lý xong thì bỏ đi. Không ghi hình, không lưu lại, không gửi đi.", "Each frame sits in the computer's temporary memory and is dropped once processed. It is not recorded, saved or sent."),
      say("Mỗi bàn tay được đổi thành 21 điểm để biết con trỏ ở đâu và ngón tay có chụm không. Các điểm này cũng không được lưu.", "Each hand becomes 21 points that show where the pointer is and whether the fingers pinch. These points are not saved either."),
      say("Không nhận diện khuôn mặt, không đoán danh tính, tuổi hay cảm xúc. Micro không bật.", "No face recognition, and no guessing of identity, age or mood. The microphone stays off."),
      say("Đóng trang là camera tắt.", "Closing the page turns the camera off."),
    ] }],
  [say("Bộ nhận tay của Google", "Google's hand tracker"),
    say("Trò chơi dùng MediaPipe, một thư viện của Google, để tìm bàn tay trong hình. Thư viện chạy ngay trên máy. Google cho biết hình đưa vào không được gửi về máy chủ của họ.", "The game uses MediaPipe, a library made by Google, to find hands in the picture. It runs on this computer. Google states that the pictures it processes are not sent to its servers."),
    say("Trong lúc trò chơi mở, thư viện tự gửi cho Google số liệu kỹ thuật, khoảng mỗi phút một lần:", "While the game is open, the library sends technical numbers to Google about once a minute:"),
    { list: [
      say("Loại hệ điều hành, ví dụ Windows, và phiên bản thư viện.", "The type of operating system, such as Windows, and the library version."),
      say("Tính năng đang dùng: nhận bàn tay, từ video.", "The feature in use: finding hands, from video."),
      say("Số khung hình đã xử lý hoặc bỏ qua, tốc độ xử lý và thời gian chạy.", "How many frames were processed or skipped, how fast, and for how long."),
    ] },
    say("Số liệu này không có hình ảnh, không có vị trí bàn tay và không có tên người chơi. Google dùng nó để đo hiệu năng, sửa lỗi và cải thiện thư viện. SmartNodes không nhận số liệu này.", "These numbers contain no pictures, no hand positions and no player names. Google uses them to measure performance, fix problems and improve the library. SmartNodes does not receive them."),
    say("Tệp của bộ nhận tay tải từ Google và jsDelivr, phông chữ tải từ Google. Như với mọi trang web, bên gửi tệp thấy địa chỉ IP và loại trình duyệt của máy.", "The tracker's files come from Google and jsDelivr, and the font comes from Google. As with any website, whoever sends the files can see the computer's IP address and browser type."),
    say("Thư viện chưa có nút tắt phần gửi số liệu. Nếu không muốn gửi, xin đừng đồng ý và đừng bật camera.", "The library has no switch to turn these numbers off. If you do not want them sent, please do not agree or turn on the camera."),
    { links: [[say("Thông báo riêng tư của MediaPipe", "MediaPipe privacy notice"), "https://developers.google.com/edge/mediapipe/solutions/privacy"], [say("Chính sách của Google", "Google privacy policy"), "https://policies.google.com/privacy"], [say("Chính sách của jsDelivr", "jsDelivr privacy policy"), "https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net"]] }],
  [say("Dữ liệu nằm trên máy này", "Data kept on this computer"),
    say("Trình duyệt giữ vài thứ để lần sau trẻ chơi tiếp. SmartNodes không nhận và không xem được chúng.", "The browser keeps a few things so the child can carry on later. SmartNodes does not receive them and cannot see them."),
    { table: [
      [say("Giữ gì", "What"), say("Để làm gì", "Why"), say("Bao lâu", "How long")],
      [say("Số sao, sticker, các màn đã đoán đúng", "Stars, stickers, levels guessed right"), say("Mở màn tiếp theo", "To open the next level"), say("Tới khi bạn xoá", "Until you erase it")],
      [say("Trang truyện đã đọc, khối đã học", "Story pages read, blocks learned"), say("Không giải thích lại từ đầu", "To avoid repeating explanations"), say("Tới khi bạn xoá", "Until you erase it")],
      [say("Âm lượng, ngôn ngữ, toàn màn hình", "Volume, language, full screen"), say("Nhớ cài đặt", "To remember settings"), say("Tới khi bạn xoá", "Until you erase it")],
      [say("Việc đã đồng ý với chính sách", "That you agreed to this policy"), say("Không hỏi lại mỗi lần", "To avoid asking every time"), say("Tới khi ngừng đồng ý", "Until you stop agreeing")],
      [say("Chỗ nhạc đang phát, việc đang chuyển trang", "Place in the music, page changes"), say("Nhạc và hình liền mạch", "To keep music and pictures smooth"), say("Tới khi đóng thẻ", "Until the tab closes")],
    ] },
    say("SmartNodes không đặt cookie.", "SmartNodes sets no cookies.")],
  [say("Quảng cáo và mua bán", "Ads and purchases"),
    say("Trò chơi không có quảng cáo, không bán món gì, không bán thông tin. Trò chơi không gắn công cụ quảng cáo hay theo dõi hành vi của trẻ. Phần duy nhất tự gửi số liệu ra ngoài là bộ nhận tay ở mục 3.", "The game has no ads, sells nothing and sells no information. It carries no advertising or behaviour-tracking tools. The only part that sends numbers out by itself is the hand tracker in section 3.")],
  [say("An toàn cho trẻ", "Safety for children"),
    { list: [
      say("Không trò chuyện, không kết bạn, không đăng bài. Người lạ không thể liên lạc với trẻ qua trò chơi.", "No chat, no friend list, no posting. Strangers cannot contact children through the game."),
      say("Truyện, hình và âm thanh đều có sẵn, không tạo bằng AI trong lúc chơi.", "Stories, pictures and sounds are ready-made. No AI creates content during play."),
      say("Không tính giờ, không giục trẻ chơi thêm, không có phần thưởng phải mua.", "No timers, no pressure to keep playing, no rewards to buy."),
      say("Màn chơi không có đường dẫn ra trang khác. Chỉ bản dành cho người lớn này có vài đường dẫn để tra cứu.", "The levels have no links to other sites. Only this page for adults has a few, for reference."),
    ] }],
  [say("Đồng ý và đổi ý", "Agreeing and changing your mind"),
    say("Trẻ chưa đủ tuổi để tự quyết định việc này. Người đồng ý nên là ba mẹ hoặc người giám hộ. Ở lớp học, thầy cô nên hỏi ý gia đình trước.", "Children are too young to decide this alone. The person who agrees should be a parent or guardian. In class, teachers should ask families first."),
    { list: [
      say("Ngừng đồng ý: mở Cài đặt, chọn Riêng tư, rồi bấm “Ngừng đồng ý và tắt camera”.", "To stop agreeing: open Settings, choose Privacy, then press “Stop agreeing and turn off the camera”."),
      say("Xoá sao và sticker: xoá dữ liệu của trang này trong phần cài đặt của trình duyệt.", "To erase stars and stickers: clear this site's data in the browser settings."),
      say("Tắt hẳn camera: bỏ quyền camera của trang này trong trình duyệt.", "To block the camera: remove this site's camera permission in the browser."),
    ] },
    say("SmartNodes không giữ thông tin nào của trẻ, nên không có hồ sơ để xem, sửa hay xoá ở phía SmartNodes. Với số liệu do Google nhận, xin xem chính sách của Google ở mục 3.", "SmartNodes keeps no information about the child, so there is no record on our side to view, correct or erase. For the numbers Google receives, please see Google's policy in section 3.")],
  [say("Ba mẹ và thầy cô có thể làm gì", "What parents and teachers can do"),
    { list: [
      say("Đọc bản “Cho bé” cùng trẻ trước khi đồng ý.", "Read the “For kids” page together before agreeing."),
      say("Ngồi gần trong những lần chơi đầu, và nhắc trẻ nghỉ mắt, nghỉ tay.", "Stay close for the first few games, and remind the child to rest eyes and arms."),
      say("Dùng máy chung thì nhớ rằng người chơi sau thấy được số sao của người trước.", "On a shared computer, the next player can see the stars of the one before."),
    ] },
    say("Khi lo trẻ bị xâm hại hoặc gặp nguy hiểm, hãy gọi 111, Tổng đài điện thoại quốc gia bảo vệ trẻ em. Gọi miễn phí.", "If you fear a child in Vietnam is being harmed or is in danger, call 111, the national child protection hotline. The call is free.")],
  [say("Khi chính sách thay đổi", "If this policy changes"),
    say("Ngày cập nhật được ghi ở cuối trang. Khi nội dung thay đổi, trò chơi hiện bản mới và hỏi đồng ý lại trước khi bật camera.", "The date of the last update is at the bottom. When the text changes, the game shows the new version and asks again before turning on the camera.")],
  [say("Căn cứ khi soạn", "What this policy is based on"),
    say("Chính sách này được soạn theo Luật Trẻ em 2016 (Điều 21 và 54), Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP của Việt Nam, có tham khảo quy tắc COPPA của Mỹ và Điều 8, Điều 12 GDPR của châu Âu. Đây là lời giải thích của SmartNodes, không phải chứng nhận của cơ quan nào.", "This policy was written with Vietnam's Law on Children 2016 (Articles 21 and 54), Personal Data Protection Law No. 91/2025/QH15 and Decree 356/2025/ND-CP in mind, and with reference to the US COPPA rule and Articles 8 and 12 of the EU's GDPR. It is SmartNodes' own explanation, not a certificate from any authority.")],
];
