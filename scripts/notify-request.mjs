// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Báo cho quản trị viên ngay khi có yêu cầu đăng ký / quên mật khẩu / đổi mã mới (Issue mới có tiêu
// đề bắt đầu bằng [LICHAM]). Nội dung yêu cầu đã niêm phong cho admin nên ở đây chỉ báo chung chung.
import { setup, readJson, sendToDevices } from "./push-common.mjs"

const { open } = await setup()
const box = await readJson("data/server/admin.enc.json")
if (!box) {
  console.log("Quản trị viên chưa bật thông báo.")
  process.exit(0)
}
const admin = await open(box)
const title = process.env.ISSUE_TITLE || ""
const isMsg = /tin nhắn/i.test(title)
const kind = /đăng ký/i.test(title) ? "đăng ký tài khoản" : /mật khẩu/i.test(title) ? "đặt lại mật khẩu" : /mã/i.test(title) ? "đổi mã truy cập" : "hỗ trợ"
const r = await sendToDevices(admin.devices, {
  title: isMsg ? "✉️ Có tin nhắn mới gửi quản trị viên" : "📝 Có yêu cầu mới chờ duyệt",
  body: isMsg ? "Có người nhắn tin cho bạn — mở trang Quản trị → Yêu cầu để đọc." : `Có yêu cầu ${kind} mới — mở trang Quản trị để xem.`,
  icon: isMsg ? "notify/thongbao.png" : "notify/nhac.png",
  tag: "admin-request",
  hash: "#/quan-tri",
})
console.log(`Đã báo quản trị viên: ${r.sent} thiết bị (${r.gone} hết hạn, ${r.failed} lỗi).`)
