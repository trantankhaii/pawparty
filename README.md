# Paw Party — stabilization 0.9.5

Game Tiến lên miền Nam với bàn 3D, bot phía server, phòng online, 6 kỹ năng, shop và 20 trang phục. HTML/CSS/JavaScript, Three.js, Node và MongoDB; triển khai qua GitHub → Vercel.

Đợt này dựa trên GitHub main 42ab435. Xem docs/PROJECT_AUDIT.md, GAME_DESIGN_DOCUMENT.md, DEVELOPMENT_ROADMAP.md, QA_REPORT.md và CHANGELOG.md.

## Chạy và kiểm thử
Node 22 hoặc 24. Cài thư viện với npm install. Sao chép .env.example thành .env, cấu hình database kiểm thử riêng rồi npm start. Không đưa secrets lên Git. Chế độ Facebook cần các biến trong FACEBOOK_SETUP.md.

- npm test: 12 bộ kiểm thử đơn vị/hợp đồng; MongoDB và Meta là mock.
- npm run check: kiểm tra cú pháp JavaScript; không phải typecheck TypeScript.
- npm run test:simulation: 10.000 ván seeded có kiểm tra bất biến.
- npm run vercel-build: cú pháp → test → mô phỏng → xuất 24 tài nguyên công khai.

Chưa có luyện tập offline: bot cũng dùng API, tài khoản và xu server. Tiến lên cần 4 ghế; ván đầu mở bằng 3♠, chơi lại người thắng mở. Ruleset pawparty-legacy-v1 chưa tính thối/cóng. Không đổi xu ra tiền.

## Trạng thái phát hành
Production có kết nối MongoDB và chế độ Facebook theo kiểm tra chỉ đọc ngày 2026-11-12. MongoDB cục bộ đã vượt kiểm thử giao dịch đồng thời và ván đầy đủ trong CI. Facebook OAuth thật, giao dịch Atlas khi lỗi mạng và 4 thiết bị cùng phòng vẫn chưa được xác minh. Nhánh stabilization chưa chứng nhận production; không merge trước khi đạt điều kiện trong docs/QA_TEST_PLAN.md.

docs/MODE_PROPOSALS.md và SKILL_PROPOSALS.md chỉ là thiết kế, chưa phải tính năng dùng được.

## CI với MongoDB thật
GitHub Actions chạy trên Node.js 22/24, tự tạo một MongoDB 7 replica set cục bộ và thực hiện real-mongo-test.cjs. Kiểm thử bao gồm tranh ghế thứ tư, đánh trùng lượt, ván 4 người hoàn chỉnh, lấy lại phòng qua API, tái đấu và giao dịch xu đồng thời. Bản thử nghiệm vẫn chưa thay thế việc chơi bằng bốn trình duyệt thật với Facebook Login.

## Khôi phục phòng sau tải lại trang
Khi đang ở một phòng Tiến Lên, người chơi có thể tải lại trang; client thử lấy phòng đang hoạt động từ phiên đăng nhập hiện có để trở lại bàn. Liên kết mời trùng phòng hiện tại cũng được khôi phục; liên kết tới phòng khác và các chế độ bàn phụ giữ luồng riêng. Đã vượt kiểm thử Chromium với bốn phiên trình duyệt và MongoDB cục bộ, gồm một giao diện mobile giả lập; chưa xác nhận Facebook OAuth thật hoặc điện thoại vật lý.

## Kiểm thử trình duyệt
GitHub Actions run 43154856215 đã chạy thành công Playwright Chromium: bốn phiên độc lập, tạo/vào phòng online, đánh bài, đồng bộ trạng thái và reload phòng trên desktop cùng mobile emulation. Bài này cô lập phần dựng cảnh 3D để đo riêng luồng UI/multiplayer. Trước khi phát hành vẫn cần kiểm thử WebGL trên điện thoại thật, Meta Login với tài khoản thật và Atlas staging khi mất kết nối.


## Kết quả mới: ván online và mất mạng
GitHub Actions [run 43173836888](https://github.com/trantankhaii/pawparty/actions/runs/43173836888) đã kiểm thử bốn người chơi Chromium đánh hết ván bằng nút giao diện, xác định thắng, cộng/trừ xu và đồng ý tái đấu. [Run 43174471761](https://github.com/trantankhaii/pawparty/actions/runs/43174471761) tiếp tục xác minh mất mạng tạm thời ở một client trong khi người khác đánh tiếp, khôi phục đúng trạng thái và hoàn thành ván. Node 22/24, 13 bộ test, 10.000 ván giả lập và MongoDB 7 cục bộ đều đạt. Test trình duyệt cô lập bộ dựng cảnh GPU; chưa phải kiểm thử WebGL trên điện thoại thật, Facebook OAuth thật hoặc Atlas failover. PR #8 vẫn là Draft; production chưa thay đổi.


## Server khởi động lại giữa ván
[CI 43175356003](https://github.com/trantankhaii/pawparty/actions/runs/43175356003) đã xác minh bốn phiên Chromium giữ đúng trạng thái và bài riêng sau khi tắt/mở lại tiến trình Node của game với MongoDB cục bộ. Người chơi tiếp tục đánh trọn ván, trả thưởng và tái đấu. Đây chưa phải kiểm thử lỗi máy chủ Vercel theo vùng hoặc failover MongoDB Atlas thật.
