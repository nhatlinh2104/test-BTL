# TinHocPortal Full-Stack (Đăng ký, Đăng nhập & Lưu Login Logs trên Server)

## Chạy cục bộ
```bash
npm install
npm start
# Mở http://localhost:3000
```

## Tài khoản mẫu
- Admin: `admin@tinhocportal.edu.vn` / `Admin@123`
- Giảng viên: `teacher@tinhocportal.edu.vn` / `Teacher@123`

## Lưu ý triển khai thật cho mọi người
- Đặt biến môi trường `SESSION_SECRET` mạnh khi deploy (Render, Railway, VPS...).
- Dữ liệu hiện lưu ở `data/store.json` (phù hợp demo/BTL); nếu nhiều người dùng đồng thời trên production nên chuyển sang PostgreSQL/SQLite.
