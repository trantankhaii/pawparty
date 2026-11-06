# Paw Party v9.4 — Facebook Login bắt buộc

## Trạng thái an toàn

Bản v9.4 triển khai Facebook OAuth và tính năng bạn bè trên nhánh `feature/pawparty-v9-4-facebook-auth`. Không bật chế độ bắt buộc đăng nhập khi ứng dụng Meta chưa có App ID/App Secret hợp lệ, tránh khóa toàn bộ người chơi.

**Cấu hình bắt buộc trong Vercel → PawParty → Settings → Environment Variables (Production)**:

```env
AUTH_MODE=facebook
FB_APP_ID=<ID ứng dụng Facebook>
FB_APP_SECRET=<App Secret của ứng dụng Facebook>
PUBLIC_BASE_URL=https://pawparty.vercel.app
# Chỉ bật sau khi Meta xét duyệt quyền user_friends:
# FB_FRIENDS_APPROVED=true
```

Không gửi App Secret trong chat, commit GitHub, log CI hay URL website. Thêm và mã hóa bằng trang quản trị Vercel. `AUTH_MODE=guest` hoặc không đặt biến sẽ duy trì tương thích với hệ khách cũ, chỉ dùng cho giai đoạn chuyển tiếp.

## Thiết lập ứng dụng Facebook

1. Truy cập [Meta for Developers](https://developers.facebook.com/apps/), tạo ứng dụng loại phù hợp với Facebook Login cho website.
2. Khai báo App Domain: `pawparty.vercel.app`; Website URL: `https://pawparty.vercel.app/`.
3. Thêm **Valid OAuth Redirect URI** chính xác: `https://pawparty.vercel.app/api/auth/facebook/callback`.
4. Để đăng nhập cơ bản hoạt động ngay, hệ thống chỉ xin `public_profile`. Khi Meta chấp thuận `user_friends`, mới cấu hình `FB_FRIENDS_APPROVED=true` và triển khai lại để yêu cầu danh sách bạn cùng ứng dụng.
5. Khai báo chính sách riêng tư: `https://pawparty.vercel.app/privacy.html`. Bổ sung tên đơn vị vận hành và email hỗ trợ trước khi gửi Meta App Review.
5. Thiết lập cơ chế yêu cầu/xóa dữ liệu. Người chơi có thể xóa trong giao diện **Bạn bè → Quản lý dữ liệu tài khoản** sau khi rời phòng chơi.
6. Bật Facebook Login và chuyển ứng dụng sang Live khi Meta xét duyệt các quyền và cấu hình cần thiết. Ở Development mode, chỉ quản trị viên và người thử nghiệm được cấp quyền mới đăng nhập được.
7. Chỉ khi đăng nhập thử bằng tài khoản Meta thật, kiểm tra lưu vào MongoDB và OAuth callback đạt, mới đặt `AUTH_MODE=facebook` rồi triển khai lại Production.

## Giới hạn Facebook và Messenger

- Facebook Graph API `/me/friends` **không trả về toàn bộ danh sách bạn bè**: chỉ có người dùng cùng Paw Party, đủ điều kiện và chấp thuận `user_friends`.
- Dữ liệu online/offline dựa trên heartbeat mỗi 25 giây và hạn 90 giây; không đọc trạng thái online trong Facebook hoặc Messenger.
- Không có API web hợp lệ để liệt kê những bạn Facebook chưa dùng ứng dụng và tự động gửi tin nhắn đến họ.
- Nút mời dùng Web Share Sheet trên thiết bị hỗ trợ (người dùng tự chọn Messenger và người nhận); trên desktop sao chép lời mời rồi mở `facebook.com/messages` để tự dán/gửi.
- Liên kết dạng `https://pawparty.vercel.app/?room=<mã phòng>` sẽ mở game tới đúng phòng sau khi người nhận đăng nhập.

## Lưu trữ và bảo mật

- MongoDB `users`: `facebookId` app-scoped, tên, avatar, mã bạn bè cũng dùng app, `lastSeenAt`, xu, kho đồ.
- MongoDB `facebookSessions`: mã băm của cookie phiên, hạn 30 ngày; cookie `HttpOnly; Secure; SameSite=Lax`.
- Không thu thập mật khẩu Facebook; access token Facebook chỉ dùng tạm trong đăng nhập và không lưu vào database.
- Tài khoản khách v9.3 vẫn tồn tại trong database nhưng không được tự động hợp nhất với Facebook (không thể xác minh quyền sở hữu tài khoản khách cũ). Cần luồng liên kết tài khoản riêng nếu muốn chuyển xu/vật phẩm cũ.

## Kiểm thử

```sh
npm test
npm run vercel-build
```

Các bài kiểm thử OAuth là **mock**, không thay thế Facebook App Review hoặc kiểm thử thật với Meta. Sau khi cấu hình cần kiểm tra đăng nhập/đăng xuất, bảo vệ API, đồng bộ xu và trang phục, quyền danh sách bạn bè, trạng thái online/offline, mời qua Messenger trên iOS/Android/Desktop và chức năng xóa tài khoản.

### Lưu ý về chơi bot

Đăng nhập Facebook được kiểm tra trước cả khi chơi bot. Tuy nhiên xu bot hiện vẫn được tính trong trình duyệt theo cơ chế v9.3; chỉ xu giao dịch online là nguồn dữ liệu có thẩm quyền trong MongoDB. Không được chuyển xu bot vào tài khoản server mà không xây dựng xác minh ván chơi phía server để tránh gian lận.
