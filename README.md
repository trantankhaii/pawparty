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
Production có kết nối MongoDB và cấu hình Facebook theo smoke test chỉ đọc ngày 2026-11-11. Đây không phải xác nhận đăng nhập Meta thật, giao dịch đồng thời hay trận nhiều thiết bị. Nhánh stabilization chưa chứng nhận production; không merge trước khi đạt điều kiện trong docs/QA_TEST_PLAN.md.

docs/MODE_PROPOSALS.md và SKILL_PROPOSALS.md chỉ là thiết kế, chưa phải tính năng dùng được.
