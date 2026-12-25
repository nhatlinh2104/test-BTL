# Bảng kiểm kê màn hình — TinHocPortal (25 màn hình)

## Khách — 3 màn hình
| # | Tệp | Giao diện | CRUD | Chức năng chính | Trạng thái |
|---|-----|-----------|------|------------------|-----------|
| 1 | pages/visitor-course-overview.html | Tổng quan khóa học | R | Accordion 7 chương, tìm kiếm, lọc nhánh, số liệu | tải/rỗng |
| 2 | pages/visitor-practice-preview.html | Bài thực hành mẫu | R | Mô phỏng Word/Excel/PPT, chạy demo tự động, tự bấm khám phá | tải/rỗng |
| 3 | pages/visitor-topic-feedback.html | Góp ý chủ đề | C/R | Form validate, danh sách góp ý, lọc phần mềm, báo giảng viên | tải/rỗng/lỗi form |

## Sinh viên — 5 màn hình
| # | Tệp | Giao diện | CRUD | Chức năng chính | Trạng thái |
|---|-----|-----------|------|------------------|-----------|
| 4 | pages/student-dashboard.html | Bảng điều khiển | R | Cây chương trình (Cách 4), thống kê, cần làm tiếp, hoạt động | tải/rỗng |
| 5 | pages/student-lesson-view.html | Xem bài giảng | R (+U tiến độ) | Menu/phím tắt sống (Cách 2), bấm hotkey thật, đánh dấu hoàn thành | tải/rỗng |
| 6 | pages/student-practice-do.html | Thực hành phần mềm | C/R/U | Mô phỏng từng bước (Cách 1), đếm sai/gợi ý/thời gian, nộp bài | tải/rỗng/thành công/lỗi |
| 7 | pages/student-quiz.html | Trắc nghiệm | C/R | Từng câu, nộp bài, điểm + giải thích (Cách 3), lịch sử lượt làm | tải/rỗng/kết quả |
| 8 | pages/student-submission-result.html | Kết quả nộp bài | R | Lọc trạng thái, tìm, sắp xếp, drawer chi tiết + phản hồi | tải/rỗng/chờ chấm |

## Giảng viên — 5 màn hình
| # | Tệp | Giao diện | CRUD | Chức năng chính | Trạng thái |
|---|-----|-----------|------|------------------|-----------|
| 9 | pages/teacher-dashboard.html | Bảng điều khiển | R | Bài chờ chấm, hoạt động lớp, góp ý mới, thao tác nhanh | tải/rỗng |
| 10 | pages/teacher-practice-manage.html | Quản lý thực hành | C/R/U/D | Soạn chuỗi bước (đích bấm + hướng dẫn + gợi ý), lọc/tìm/sort/phân trang | tải/rỗng/xóa có ràng buộc |
| 11 | pages/teacher-lesson-manage.html | Soạn bài giảng | C/R/U/D | Mục nội dung, bảng hotkey, xuất bản/nháp | tải/rỗng/validate |
| 12 | pages/teacher-grading.html | Chấm bài | C/R/U | Tab trạng thái, đối chiếu bước, điểm gợi ý, duyệt/từ chối, báo sinh viên | tải/rỗng |
| 13 | pages/teacher-analysis.html | Phân tích năng lực | R | Biểu đồ cột quiz/thực hành theo chương, donut, xếp hạng, nhận định | tải/rỗng/thiếu dữ liệu |

## Quản trị viên — 3 màn hình
| # | Tệp | Giao diện | CRUD | Chức năng chính | Trạng thái |
|---|-----|-----------|------|------------------|-----------|
| 14 | pages/admin-dashboard.html | Bảng điều khiển | R | Thống kê thực thể, phân bố vai trò, xuất/khôi phục dữ liệu | tải |
| 15 | pages/admin-user-management.html | Quản lý người dùng | C/R/U/D | Phân quyền, khóa/mở, chặn tự xóa, validate trùng email | tải/rỗng/validate |
| 16 | pages/admin-curriculum-config.html | Cấu hình khóa học | C/R/U/D | 2 tab: chương học + danh mục phần mềm, cảnh báo ràng buộc | tải/rỗng/validate |

## Màn hình chung — 9
| Tệp | Chức năng |
|-----|-----------|
| index.html | Trang chủ: hero, bộ ba phần mềm, 7 chương, 4 cách trực quan, 4 vai trò |
| pages/login.html | Đăng nhập + 3 nút demo một chạm, ghi nhớ, next-redirect |
| pages/register.html | Đăng ký sinh viên, validate trùng email/khớp mật khẩu/điều khoản |
| pages/forgot-password.html | Quy trình đặt lại mật khẩu (mô phỏng hộp thư) |
| pages/profile.html | Sửa hồ sơ, màu avatar, đổi mật khẩu |
| pages/settings.html | Sáng/tối, mật độ bảng, giảm chuyển động, phần mềm mặc định, xuất/reset db |
| pages/notifications.html | Thông báo theo người dùng, chưa đọc/đã đọc, đánh dấu tất cả |
| pages/403.html | Sai vai trò (guard tự chuyển hướng) |
| pages/404.html | Không tìm thấy trang |