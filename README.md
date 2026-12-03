# Lịch Âm Dương Gia Đình

Trang web: **https://giadinhcuatoi.github.io/licham/**

Lịch âm dương chuẩn Việt Nam (thuật toán Hồ Ngọc Đức, múi giờ +7), tự nhắc ngày giỗ, sinh nhật, lễ Tết và gửi thông báo đẩy cho cả nhà. Cần đăng ký và được quản trị viên duyệt mới dùng được.

Repo này là bản **đã build** + dữ liệu. Mọi thứ trong `data/` đều đã **mã hóa** (AES-256-GCM / ECDH P-256) — không có tên, ngày giỗ hay mật khẩu nào ở dạng chữ thường.

- `data/` — do chính trang web ghi lúc chạy, **đừng sửa tay**.
- `.github/workflows/` + `scripts/` — gửi thông báo nhắc lịch mỗi sáng, báo admin khi có đăng ký mới. Cần 2 secret `SERVER_PRIVATE_KEY`, `VAPID_PRIVATE_KEY` (xem trang Quản trị → Hệ thống).
- Mã nguồn ở repo riêng `Sourcecode.licham.family` — sửa bên đó, lần deploy sau sẽ ghi đè các file ở đây (trừ `data/`).

---

Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
