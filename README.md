# Đảo Từ Vựng · X-gaming

[Tải bản chơi ngoại tuyến](https://github.com/www-donghanhcungban-org/X-gaming/raw/refs/heads/main/Dao-Tu-Vung.html) rồi mở tệp HTML trong trình duyệt. Nếu trình duyệt hiển thị mã, dùng Ctrl+S để lưu tệp với đuôi .html. Trong bản mã nguồn có thể mở index.html trực tiếp.

## Đảo Mầm Xanh

Chạm một vật trên bản đồ để nhân vật đi tới và tương tác. Có thể dùng phím mũi tên để đi và E để tương tác với vật gần nhất. Dấu chấm than chỉ nhiệm vụ gợi ý. Không có giới hạn thời gian.

1. Hái trái cây, tìm bạn thú và chạm khi bạn ấy chạy qua. Có thể dừng chuyển động để dễ bắt. Bạn thú được thả về rừng.
2. Chọn luống đất để gieo hạt, múc nước ở suối, quay lại tưới và thu hoạch.
3. Câu cá, đợi phao báo rồi kéo cần. Cho chó hoặc mèo ăn rồi ghé lại vuốt ve.
4. Tìm quà, hoàn tất 9 nhiệm vụ rồi về nhà mở quà để sang ngày mới. Ngày trong game do bé tự chuyển. Mỗi ngày đổi một số cây, thú và vật phẩm.

Sổ tay ghi lại 26 mục khám phá từ chương trình DHCB, có nghĩa tiếng Việt, câu mẫu song ngữ và âm thanh tiếng Anh. Bật hoặc tắt tự đọc trong sổ tay. Nút nghe lại hoạt động độc lập với nút hiệu ứng âm thanh. Giọng đọc tổng hợp CMU US SLT tạo qua FFmpeg Flite, có sẵn trong sounds.js. Chạy python voices.py để tạo lại với FFmpeg hỗ trợ Flite. Các nhiệm vụ, từ đã gặp và lựa chọn âm thanh lưu trên thiết bị. Không đồng bộ giữa các trình duyệt.

Chọn **Thử thách** để vào phần ôn từ. **Về đảo** quay về trang trại. Chuyến thử thách chưa hoàn thành sẽ bắt đầu lại khi mở lại.

## Thử thách

Thiết kế cho trẻ mới học tiếng Anh, khoảng 6–10 tuổi. Mỗi chuyến có 5 lượt. Bé chọn bắt thú, hái rau quả hoặc khám phá thiên nhiên. Mỗi vùng có một cách chơi riêng.

- Rừng xanh — Ghi nhớ hình bên kính lúp rồi tìm bạn thú giống hình đang núp trong ba bụi cây.
- Vườn nắng — Chạm vào làn có rau quả đang rơi hoặc dùng phím trái và phải để di chuyển giỏ. Nếu hụt, mục tiêu sẽ xuất hiện lại. Khi bật giảm chuyển động, chạm đúng làn có mục tiêu đứng yên.
- Đồi trăng — Tìm và chạm lần lượt ①, ②, ③ để mở ba ngôi sao. Nhấn nhầm không làm mất ngôi sao đã thắp sáng.

Bắt được mục tiêu sẽ mở câu hỏi có 3 lựa chọn. Các lượt chẵn dùng câu điền khuyết nếu từ phù hợp với câu mẫu. Chọn bằng chuột, cảm ứng hoặc phím 1–3. Nếu nhầm, bé được gợi ý và thử lại mà không bị trừ sao. Nhấn Enter để tiếp tục sau khi trả lời đúng. Mỗi lượt hoàn thành tặng một sao. Mở sổ tay để xem lại các mục đã sưu tầm trong bộ 56 mục. Cuối chuyến chọn **Cùng ôn lại** để luyện những từ đã cần gợi ý.

Mục **Chọn bài cùng bố mẹ** mở 88 chủ đề luyện dịch hai chiều, bao gồm các chủ đề nâng cao dành cho người lớn lựa chọn. Đây là cách sắp xếp giao diện, không có khóa phụ huynh. Nút nghe từ và câu hiện khi trình duyệt có giọng Anh ngữ cục bộ. Kỷ lục từng chế độ và sổ tay chỉ lưu trong localStorage nếu trình duyệt cho phép. Không cần tài khoản, không gửi dữ liệu người chơi.

## Thiết kế học tập

Người chơi tự chọn mục tiêu, trả lời rồi mới xem cặp câu song ngữ. Vòng ôn yêu cầu trả lời lại từ đã sai. Cơ sở tham khảo về luyện truy hồi từ vựng là [Karpicke và Roediger, Science, 2008](https://pubmed.ncbi.nlm.nih.gov/18276894/). Hiệu quả riêng của trò chơi chưa được đo trên học viên.

## Nguồn và kiểm thử

1.498 mục ở phần FOUNDATION_BASE thủ công trong [curriculum.ts](https://github.com/www-donghanhcungban-org/dhcb/blob/main/apps/dhcb/src/data/curriculum.ts), blob d6f6d3ccec958f10444dcce0d407ba52b7f52a90. Xem DHCB-LICENSE.txt. Bỏ phần bảng chữ cái và các bộ CEFR sinh tự động. Đây là bản trích tĩnh.

- Chạy `python sync.py ../dhcb/apps/dhcb/src/data/curriculum.ts` để cập nhật words.js. Khi thứ tự từ thay đổi, đối chiếu lại biểu tượng trong game.js.
- Chạy `node check.cjs` để mô phỏng các chuyến đi, ôn tập và kiểm tra cả hai chiều.
- Với Python Playwright đã cài Chromium, chạy `python test.py` để kiểm tra trình duyệt.
- Chạy `python bundle.py` để tạo lại bản HTML độc lập sau khi sửa mã hoặc dữ liệu.

## Chơi trực tuyến

[Chơi Đảo Từ Vựng trên GitHub Pages](https://www-donghanhcungban-org.github.io/X-gaming/)

Ghé Rừng xanh, Vườn nắng và Đồi trăng trong cùng chuyến để nhận huy hiệu cầu vồng. Sau mỗi chuyến trọn vẹn, bé mở thêm một bạn đồng hành cho tới khi đủ sáu bạn. Bật loa nếu muốn nghe hiệu ứng khi bắt đồ vật và nhận sao.

Dấu ↻ đánh dấu từ cần ôn. Từ cần gợi ý được ưu tiên ở lần chọn phù hợp tiếp theo. Sau khi tự trả lời đúng, từ đó được xếp lịch ôn sau 1, 3 rồi 7 ngày. Sau lần ôn đúng tiếp theo, từ rời danh sách. Từ vẫn có thể xuất hiện ngẫu nhiên. Lịch này là lựa chọn thiết kế, chưa đo hiệu quả trên người chơi. Tham khảo [nghiên cứu về học từ giãn cách ở trẻ](https://pubmed.ncbi.nlm.nih.gov/34753014/). Bộ nhớ trình duyệt lưu từ cần ôn, số chuyến đã hoàn thành và tùy chọn âm thanh.
