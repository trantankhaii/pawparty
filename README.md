# Paw Party v5

Mở index.html bằng Chrome/Edge hoặc mở bản một file PawParty-v5.html. Cảnh 3D cần Internet và WebGL. Đây là bản local chơi với 3 bot, chưa có Facebook Login hoặc multiplayer.

## Tiến lên miền Nam — quy ước bàn
- Bộ hợp lệ: lẻ, đôi, sám cô, sảnh từ 3 lá (không chứa 2), tứ quý, 3/4 đôi thông.
- Bộ cùng loại phải cùng số lá; so lá lớn nhất, chất bích < chuồn < rô < cơ.
- Mỗi ván người có 3 bích mở bằng bộ chứa 3 bích. Bỏ lượt thì bỏ cả vòng; vòng mới khi lượt quay về người đánh cuối.
- Ba đôi thông chặt một heo. Tứ quý chặt một/đôi heo hoặc ba đôi thông. Bốn đôi thông chặt một/đôi heo, tứ quý, ba đôi thông; được chặt ngoài lượt kể cả đã bỏ vòng. Bộ cùng loại lớn hơn chặt bộ nhỏ hơn.
- Tới trắng: tứ quý heo, sảnh rồng 13 hạng, sáu đôi, năm đôi thông. Nếu nhiều người tới trắng, ưu tiên thứ tự ghế từ người dùng. Chưa áp dụng các biến thể tới trắng khác.
- Hết bài đầu tiên kết thúc ván: thắng +3 lần cược, thua −1 lần. Không tính phạt thối, cóng hoặc chặt riêng. Đây là lựa chọn tính điểm của bàn, không phải mọi biến thể Tiến lên.
- Tương tác nghịch chỉ diễn hoạt, không đổi/giấu/tiết lộ bài thật ở chế độ luật chuẩn.

## Điều khiển
Chạm từng lá để chọn nhiều lá, chạm lại để bỏ chọn. Nút Gợi ý chọn một bộ hợp lệ. Nút Bỏ chọn xóa lựa chọn. Khi có bốn đôi thông chặt hợp lệ, chọn đủ tám lá rồi nhấn Đánh bộ đã chọn ngay cả ngoài lượt.

## Mobile và tay 3D
Dải bài cuộn ngang trên điện thoại; hỗ trợ CSS màn hình dọc/ngang, safe area và chiều cao động. Hai tay thu vào mép quạt bài, ngón cong và ngón cái đặt phía trước. Quạt bài co theo tỷ lệ màn hình và lá được chọn nâng lên.

## Kiểm chứng
Kiểm thử tự động tổ hợp, sảnh sai, chặt, tới trắng, nhiều lá, bỏ vòng và 30 ván tự động đã qua. Cú pháp JavaScript đã qua. Chưa xác nhận trực quan trên thiết bị/trình duyệt thật. Xu localStorage chỉ là điểm thử nghiệm.

## v6 — tương tác và online
Tương tác đã có chọn mục tiêu và tác dụng thật. Đã thêm server.cjs dùng MongoDB, giao diện online và server-test.cjs. Xem ONLINE.md để cấu hình Atlas. Các ghi chú v5 về tương tác chỉ diễn hoạt không còn áp dụng. Chưa test kết nối MongoDB thực tế hoặc chơi nhiều thiết bị; chưa deploy online.

