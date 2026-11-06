# Paw Party v8 — Neon Animal Bar

Game Tiến lên miền Nam 4 người, chế độ bot và phòng online (xu ảo không đổi tiền).

## Tính năng v8
- Sảnh game mới, quán bar thú hoạt hình, camera nhìn xuống bàn, tay bài 3D chạm chọn.
- Animation lá bài bay xuống bàn; sau lần đánh có bài thứ tư, các bộ cũ biến mất.
- Hiệu ứng riêng cho heo cơ, tứ quý, chặt heo/tứ quý, đôi thông, sảnh 7+ lá và chiến thắng.
- Nhạc nền vui nhộn tổng hợp trực tiếp bằng Web Audio; cài đặt âm lượng và chất lượng đồ họa.
- Danh sách phòng công khai, lọc cược/mật khẩu, ghép nhanh, tạo phòng công khai hoặc chỉ qua mã.
- Phòng cần 4 người để bắt đầu; token khách lưu riêng trong phiên trình duyệt.

## Vào phòng online
1. Mở website và bấm **Chơi online**.
2. Chọn phòng từ **Danh sách phòng**, **Chơi nhanh**, hoặc **Vào bằng mã**.
3. Muốn mở bàn mới, chọn **Tạo phòng**. Chọn công khai để xuất hiện trong danh sách.
4. Chỉ phòng đang chờ và có chỗ mới được liệt kê. Phòng chỉ qua mã vẫn có thể vào nếu biết mã.

## API
- `GET /api/health` — kiểm tra kết nối DB.
- `GET /api/rooms?page=1&limit=12&unlockedOnly=true` — danh sách phòng công khai đang chờ (không trả mật khẩu/bài riêng).
- `GET /api/room-info?id=<roomId>` — thông tin phòng cho liên kết mời.
- `POST /api/create`, `POST /api/join`, `POST /api/quick`, `POST /api/play`, `POST /api/interact` — các thao tác game.

## Cài đặt và kiểm thử
- Node.js >=22, MongoDB Atlas hỗ trợ transactions.
- Đặt `MONGODB_URI` trong file `.env` khi chạy local; không commit và không dán mật khẩu công khai.
- `npm install`, `npm test`, `npm start` để chạy local.
- `npm run vercel-build` chạy syntax + regression tests rồi đóng gói static.
- Vercel preview không có quyền truy cập DB production theo mặc định; các thao tác phòng cần `MONGODB_URI` đúng môi trường.
- Không tự động bật nhạc trước tương tác đầu tiên: trình duyệt mobile yêu cầu thao tác của người chơi.

## Các giới hạn cần kiểm thử trên thiết bị thật
- FPS và mức phù hợp của camera tại nhiều độ phân giải.
- Bốn thiết bị online, thao tác liên tục, ngắt kết nối và kết nối lại.
- WebGL/Three.js tải từ CDN; nếu không tải được thì tay bài HTML sẽ hiển thị làm phương án dự phòng.

Dữ liệu bài chưa đánh của người khác không bao giờ được đưa vào danh sách phòng hoặc sự kiện công khai.
