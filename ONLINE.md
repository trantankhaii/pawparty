# Paw Party v9 — Neon Animal Bar & Thần Bài

## Trạng thái
- Chế độ bot: chơi Tiến lên, sử dụng nút **Thần Bài**, không còn hệ **Tương tác** cũ.
- Chế độ online: phòng **Thần Bài** (đã trang bị kỹ năng) hoặc **Tiến lên chuẩn** (không kỹ năng).
- Đồ họa: nhân vật thú 3D có tay, chân và ghế; 20 bộ trang phục dựng bằng hình học Three.js.
- Cửa hàng online: 6 Thần Bài hạng D–S, 20 skin, nâng từ 1 lên 5 ô trang bị bằng xu; mua hàng xử lý trong MongoDB transaction.
- Thần Bài **Đỗ Thánh** trao đổi lá đích đang ở tay đối thủ thay vì sinh ra lá mới, luôn bảo toàn 52 lá.
- Trong AUTH_MODE=guest, tài khoản khách lưu trong sessionStorage. Production hiện yêu cầu Facebook; hai tab cùng cookie là cùng tài khoản, không phải hai người chơi độc lập.

## Yêu cầu
Node.js từ 22 trở lên; MongoDB Atlas hỗ trợ transaction (replica set); biến `MONGODB_URI` trong Vercel.

```sh
npm install
npm test
npm run vercel-build
```

Chạy local bằng `npm start` sau khi tạo tệp `.env` chứa `MONGODB_URI`; không commit mật khẩu.

## Production và Preview
- **Production:** database `pawparty`; biến `MONGODB_URI` áp dụng Production.
- **Preview v9:** phải tự tạo tài khoản Atlas có quyền **readWrite** trên một database riêng (ví dụ `pawparty_v9_preview`), sau đó cấu hình `MONGODB_URI` và `MONGODB_DB_NAME=pawparty_v9_preview` cho environment Preview, giới hạn nhánh `feature/pawparty-v9`.
- **Không** sao chép URI Production sang Preview để tránh phát sinh tài khoản hoặc giao dịch thử nghiệm vào dữ liệu thật.
- `GET /api/health` trả 200 chỉ khi MongoDB kết nối được. Vercel báo deployment READY không đảm bảo API hoạt động.
- Nếu Vercel báo `api-deployments-free-per-day` (HTTP 402), GitHub merge không đồng nghĩa website chính được cập nhật ngay; kiểm tra URL production và logs sau khi quota được giải quyết.

## API chính
`GET /api/rooms`, `GET /api/room-info`, `POST /api/register`, `GET /api/me`, `POST /api/create`, `POST /api/join`, `POST /api/quick`, `GET /api/room`, `POST /api/play`, `POST /api/leave`.

### Hệ Thần Bài & Shop
- `GET /api/shop`, `GET /api/inventory`
- `POST /api/shop/buy`
- `POST /api/inventory/equip-skill`
- `POST /api/inventory/equip-skin`
- `POST /api/inventory/unlock-slot`
- `POST /api/skills/use`

API `/api/interact` **đã bị loại bỏ**.

## An toàn dữ liệu và gameplay
- Giá vật phẩm lấy từ server, không lấy từ body của client.
- Sử dụng `idempotencyKey` khi mua vật phẩm, tránh trừ tiền hai lần khi retry.
- Kỹ năng phải được sở hữu, trang bị và còn lượt; server kiểm tra trước khi đổi bài.
- `privateResult` từ kỹ năng Nhìn trộm chỉ gửi đến người kích hoạt.
- Khi người chơi thứ tư vào phòng, server chụp bộ kỹ năng và trang phục dùng trong ván.
- Không thay đổi trang bị giữa trận.

## Kiểm thử
GitHub Actions chạy Node.js 22 và 24:
`server-test.cjs`, `online-test.cjs`, `ui-test.cjs`, `room-list-test.cjs`, `skills-test.cjs`, `shop-test.cjs`, `server-integration-test.cjs`.

Bài `server-integration-test.cjs` chạy **MongoDB giả lập trong bộ nhớ**, không kiểm chứng được mật khẩu mạng Atlas và không thay thế kiểm thử bốn thiết bị thật.

