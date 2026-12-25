# Khai báo sử dụng AI

Báo cáo này ghi lại các hỗ trợ AI trong các lượt rà soát hiện tại. Nhóm cần bổ sung mọi công cụ AI khác đã dùng và xác nhận nội dung đúng thực tế trước khi nộp.

## Công cụ và mục đích

- Công cụ: OpenAI Codex.
- Mục đích: đối chiếu tệp dự án với đề BTL-20; bổ sung dữ liệu mẫu; rà soát đường đăng nhập quản trị; sửa trang đăng nhập, luồng quên mật khẩu, mật khẩu cấp tài khoản và README; tạo checklist minh chứng.
- Prompt chính do người dùng cung cấp: “check xem web tao vừa gửi đầy đủ các yêu cầu bài tập giao chưa”, “thiếu chỗ nào làm cho tao luôn”, và “sửa trong tệp này ... quyền truy cập quản trị sao ai cũng vào được làm sao sửa”.
- Phần AI hỗ trợ: phân tích yêu cầu, nháp câu hỏi quiz/giải thích, thêm mục phần mềm, sửa giao diện/logic đăng nhập demo và soạn tài liệu.
- Nhóm cần tự kiểm chứng: nội dung kiến thức, giao diện trên trình duyệt và thiết bị khác, luồng đăng nhập/đăng xuất, responsive, accessibility, Git/PR, thiết kế, board và video OBS.
- AI/API trong sản phẩm: không thêm dịch vụ AI thật; sản phẩm vẫn dùng mock/local data.

## Kiểm chứng

Đã kiểm tra cấu trúc JSON và số bản ghi cho các thực thể cốt lõi, rà soát mã guard theo vai trò và các nút/chuỗi hướng dẫn đăng nhập demo. Chưa chạy toàn bộ luồng giao diện. Kiểm soát quyền hiện là mô phỏng frontend, không thay thế backend xác thực.

## Bổ sung của nhóm

Mỗi thành viên điền thêm công cụ, prompt, phần AI sinh, phần tự sửa, cách kiểm chứng và điều đã học. Xóa hoặc sửa mọi nội dung không đúng với thực tế của nhóm.
