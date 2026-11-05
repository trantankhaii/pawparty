# Chạy online với MongoDB Atlas

## Trạng thái
Đã có mã máy chủ và giao diện online. Chưa kết nối/test trực tiếp Atlas vì chưa có MONGODB_URI trong môi trường chạy. Kiểm thử hiện bao gồm luật, tương tác và lọc bài riêng; chưa chứng nhận chạy nhiều thiết bị hoặc giao dịch MongoDB thực tế.

## Khởi động
1. Cài Node.js 22 trở lên. Mở thư mục dự án này trong VS Code.
2. Sao chép `.env.example` thành `.env`. Điền chuỗi kết nối Atlas vào MONGODB_URI trong file đó, không gửi vào chat và không đưa lên Git.
3. Trong Atlas, cấp quyền readWrite cho database `pawparty` và cho phép IP máy chủ trong Network Access. Dùng cluster hỗ trợ transaction (Atlas replica set).
4. Terminal trong thư mục: `npm install`, sau đó `npm start`.
5. Mở `http://localhost:3000`, chọn **Chơi online**. Tạo tài khoản khách bằng tên hiển thị, rồi tạo phòng hoặc chơi nhanh.
6. Mở 4 trình duyệt/profile riêng (hoặc 4 thiết bị cùng Wi-Fi, vào địa chỉ IP LAN của máy chủ với cổng 3000). Nhập mã phòng và mật khẩu nếu có. Đủ 4 người sẽ tự chia bài.

Mỗi trình duyệt lưu token khách riêng. Một token chỉ có một phòng đang hoạt động. Xóa dữ liệu trình duyệt sẽ mất quyền truy cập tài khoản khách đó; chưa có khôi phục tài khoản/Facebook Login.

## Cơ chế online
- Máy chủ giữ bài đối thủ; client chỉ có bài mình và số lá của người khác.
- MongoDB transaction quản lý vào phòng, giữ tiền cược, hành động và trả thưởng. Xu gốc 10.000 nằm ở tài khoản máy chủ, tách biệt xu bot.
- Cược được giữ khi vào phòng; rời phòng chờ được hoàn lại. Người thắng nhận toàn bộ 4 phần cược. Tới trắng theo quy ước v5.
- Khi ván đang chạy, không rời bằng nút được. Mất kết nối vẫn giữ ghế; sau 35 giây tự bỏ lượt, hoặc đánh bộ hợp lệ nếu đang mở vòng. Về lại Chơi online và bấm Chơi nhanh/Tạo phòng để nối lại phòng đang có.
- Client cập nhật khoảng 1,2 giây/lần. Đây là polling HTTP, chưa phải WebSocket.
- Tên, mã phòng và mật khẩu có thể cấu hình. Mật khẩu phòng được scrypt trước khi lưu.
- Mỗi trò một lần/ván. Nhìn trộm chỉ trả bài cho người thực hiện; đổi một lá được chọn lấy một lá ngẫu nhiên của mục tiêu; giấu lá không được giấu lá cuối. Đổi/giấu cần đúng lượt. Tố cáo chỉ đánh dấu bắt đúng khi mục tiêu đã gian lận; phun nước/đấm là hiệu ứng, không phạt xu.

## Đưa lên Internet
Máy chủ này cần dịch vụ Node.js chạy liên tục và HTTPS để bảo vệ token; không mở cổng máy tính ra Internet để dùng production. `vercel.json` cũ chỉ dành cho bản static, không tự chạy server.cjs hay vòng xử lý timeout. Nếu dùng Vercel cho frontend, cần cấu hình thêm máy chủ API và proxy cùng origin. Chưa có deployment online được xác nhận.

Đây là bản thử với tài khoản khách. Chưa có xác minh danh tính, chống tạo nhiều tài khoản, khôi phục tài khoản hoặc kiểm thử tải. Không dùng xu như tiền thật.

## Kiểm thử
`npm test` chạy các bài kiểm tra độc lập MongoDB. Sau cấu hình Atlas, cần thử 4 thiết bị: tạo/vào phòng có mật khẩu, chia bài, đánh đồng thời, chọn cả 3 mục tiêu, nhìn trộm chỉ hiện ở người thực hiện, tải lại trình duyệt, timeout và nhận thưởng đúng một lần.

## Cập nhật triển khai Vercel
Đã thêm api/index.js và cấu hình build Vercel, xuất riêng 7 tài nguyên giao diện vào public/. Mã máy chủ không được xuất thành tài nguyên công khai.
Lượt quá hạn được xử lý khi người trong phòng gửi yêu cầu cập nhật; không còn phụ thuộc setInterval chạy liên tục. Nếu tất cả ngắt kết nối, ván chờ đến khi có người kết nối lại.
Chưa triển khai thành công: Vercel đang thiếu quyền truy cập team; Atlas báo tổ chức chưa bật AI client access. Chưa kiểm tra giao dịch MongoDB thực tế.
