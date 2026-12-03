// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Báo cho quản trị viên ngay khi có yêu cầu đăng ký / quên mật khẩu / đổi mã mới (Issue mới có tiêu
// đề bắt đầu bằng [LICHAM]). Nội dung yêu cầu đã niêm phong cho admin nên ở đây chỉ báo chung chung.
// Yêu cầu tham gia / quên mật khẩu của một gia đình đã có (có "fh" = băm mã gia đình) → báo thêm cho chủ hộ nhà đó.
import { setup, readJson, sendToDevices, listFamilyFiles } from "./push-common.mjs"

const { open } = await setup()
const title = process.env.ISSUE_TITLE || ""
const isMsg = /tin nhắn/i.test(title)
const kind = /đăng ký/i.test(title) ? "đăng ký tài khoản" : /mật khẩu/i.test(title) ? "đặt lại mật khẩu" : /mã/i.test(title) ? "đổi mã truy cập" : "hỗ trợ"

let fh = null
try { fh = JSON.parse((process.env.ISSUE_BODY || "").match(/```json\s*([\s\S]*?)```/)[1]).fh || null } catch {}
if (fh) {
  for (const f of await listFamilyFiles()) {
    let fam
    try { fam = await open(await readJson(f)) } catch { continue }
    if (fam.codeHash !== fh) continue
    const owners = new Set(fam.owners || [])
    const r = await sendToDevices((fam.devices || []).filter((d) => owners.has(d.username)), {
      title: /mật khẩu/i.test(title) ? "🔑 Người nhà xin đặt lại mật khẩu" : "🙋 Có người xin tham gia gia đình",
      body: `🏠 ${fam.name} — mở mục 👪 Gia đình để duyệt.`,
      icon: "notify/nhac.png",
      tag: `owner-request-${fam.familyId}`,
      hash: `#/gia-dinh?fam=${fam.familyId}`,
    })
    console.log(`Đã báo chủ hộ: ${r.sent} thiết bị (${r.gone} hết hạn, ${r.failed} lỗi).`)
  }
}

const box = await readJson("data/server/admin.enc.json")
if (!box) {
  console.log("Quản trị viên chưa bật thông báo.")
  process.exit(0)
}
const admin = await open(box)
const r = await sendToDevices(admin.devices, {
  title: isMsg ? "✉️ Có tin nhắn mới gửi quản trị viên" : "📝 Có yêu cầu mới chờ duyệt",
  body: isMsg ? "Có người nhắn tin cho bạn — mở trang Quản trị → Yêu cầu để đọc." : `Có yêu cầu ${kind} mới — mở trang Quản trị để xem.`,
  icon: isMsg ? "notify/thongbao.png" : "notify/nhac.png",
  tag: "admin-request",
  hash: "#/quan-tri",
})
console.log(`Đã báo quản trị viên: ${r.sent} thiết bị (${r.gone} hết hạn, ${r.failed} lỗi).`)
