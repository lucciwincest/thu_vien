# Thư viện

Ứng dụng quản lý thư viện gồm frontend Vue 3 và API Express/MongoDB. Backend xử lý xác thực, phân quyền, điều kiện mượn, thời hạn giữ chỗ, mượn–trả và lịch sử vi phạm.

## Chạy backend

1. Tạo `backend/.env` từ [`backend/.env.example`](./backend/.env.example), sau đó đặt URI MongoDB và mật khẩu khởi tạo quản trị viên.
2. Tại thư mục `backend`, chạy `npm install` rồi `npm run dev` (hoặc `npm start`).

Backend tạo tài khoản quản trị viên khởi tạo nếu tài khoản đó chưa tồn tại. Mật khẩu mới được băm bằng scrypt; khi khởi động, backend chuyển trường `mat_khau` dạng cũ sang `password_hash` rồi xóa bản rõ khỏi tài khoản.

## Chạy frontend

Tại thư mục `frontend`, chạy `npm install` rồi `npm run dev`. Vite chuyển các yêu cầu `/library` sang `http://localhost:3000`.

## Vai trò

- Khách có thể tra cứu danh mục sách.
- Độc giả đăng ký/đăng nhập để yêu cầu mượn, hủy yêu cầu đang chờ, xem phiếu, vi phạm và cập nhật hồ sơ.
- Nhân viên xử lý phiếu, quản lý danh mục và vi phạm.
- Chỉ quản trị viên được tạo/quản lý tài khoản nhân viên.

Tất cả quyền đều được kiểm tra ở backend; giao diện chỉ điều hướng và không thay thế phân quyền API.
