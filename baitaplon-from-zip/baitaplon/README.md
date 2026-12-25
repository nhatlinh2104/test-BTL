# TinHocPortal — Hệ thống hỗ trợ giảng dạy và học tập Tin học đại cương

Đồ án CSE122, dạng frontend nguyên mẫu nhiều vai trò. Dữ liệu dùng mock API trong trình duyệt (LocalStorage), khởi tạo từ `db.json`/`js/seed.js`.

## Tài khoản demo

- Sinh viên và giảng viên có nút đăng nhập demo nhanh trên trang đăng nhập; mật khẩu demo của hai vai trò này là `123456`.
- Quản trị viên không còn nút đăng nhập một chạm. Dùng biểu mẫu đăng nhập với tài khoản quản trị được cấp riêng.
- Các trang quản trị kiểm tra phiên đăng nhập và vai trò trước khi hiển thị.

**Giới hạn bảo mật:** đây là nguyên mẫu frontend. Tài khoản và kiểm tra quyền nằm trong JavaScript/LocalStorage nên người có mã nguồn hoặc DevTools vẫn có thể xem/sửa dữ liệu. Không đưa bản này lên Internet với dữ liệu thật. Muốn bảo vệ thật, cần xác thực và phân quyền ở backend, lưu mật khẩu dạng hash, và kiểm tra quyền ở từng API.

## Chạy dự án

Mở `index.html` trực tiếp hoặc chạy máy chủ tĩnh:

```bash
python -m http.server 8080
```

Sau đó mở `http://localhost:8080`. Dữ liệu demo được lưu ở LocalStorage. Có thể dùng JSON Server cho báo cáo, nhưng giao diện hiện tại dùng lớp mock API tại `js/api.js`.

## Màn hình và chức năng

- Khách: tổng quan khóa học, thực hành mẫu, góp ý chủ đề.
- Sinh viên: dashboard, bài giảng, thực hành phần mềm mô phỏng, trắc nghiệm có giải thích, kết quả nộp bài.
- Giảng viên: dashboard, quản lý thực hành, soạn bài giảng, chấm bài, phân tích năng lực.
- Quản trị: dashboard, quản lý người dùng, cấu hình khóa học.
- Chung: trang chủ, đăng nhập, đăng ký, quên mật khẩu, hồ sơ, cài đặt, thông báo, 403, 404.

Có bốn cách truyền đạt trực quan: mô phỏng thao tác phần mềm, hướng dẫn menu/phím tắt, trắc nghiệm có giải thích và sơ đồ tiến độ chương.

## Dữ liệu

Tám thực thể cốt lõi gồm `users`, `chapters`, `lessons`, `practices`, `submissions`, `quizzes`, `softwaretitles`, `quizAttempts`. Dữ liệu mẫu được đồng bộ giữa `db.json` và `js/seed.js` để chạy offline.

## Tài liệu dự án

- `docs/screen-list.md`: bảng kiểm kê màn hình.
- `docs/ai-usage-report.md`: khai báo hỗ trợ AI trong các lượt rà soát hiện tại; nhóm cần bổ sung các lần dùng khác.
- `docs/submission-evidence-checklist.md`: checklist để điền liên kết Figma/Canva, Trello/Git/PR và video OBS thật.

Video OBS, liên kết thiết kế, board và PR phải do nhóm tạo và điền bằng minh chứng thật; chưa được tạo thay trong gói này.
