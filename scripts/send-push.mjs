// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Gửi thông báo NGAY khi trang ghi data/push-queue.json (xem .github/workflows/send-push.yml):
// "Gửi thông báo cho cả nhà" hoặc "Gửi thông báo thử" của quản trị viên.
// Yêu cầu phải kèm mã bí mật pushSecret của đúng gia đình đó (chỉ thành viên gia đình biết, nằm trong
// dữ liệu gia đình đã mã hóa) — người ngoài không thể gửi thông báo spam vào gia đình khác.
import { setup, readJson, sendToDevices, listFamilyFiles } from "./push-common.mjs"

const { open } = await setup()
const queue = await readJson("data/push-queue.json")
if (!queue?.box) {
  console.log("Không có yêu cầu gửi.")
  process.exit(0)
}
const req = await open(queue.box)
const age = Date.now() - Date.parse(queue.createdAt || 0)
if (!(age < 30 * 60 * 1000)) {
  console.log("Yêu cầu đã cũ (> 30 phút) — bỏ qua.")
  process.exit(0)
}

let target
if (req.target?.type === "all") {
  // Thông báo chung của quản trị viên (bảo trì, lời chúc…) → mọi thiết bị của mọi gia đình + máy quản trị.
  const admin = await open(await readJson("data/server/admin.enc.json"))
  if (!admin?.pushSecret || admin.pushSecret !== req.secret) {
    console.log("::warning::Thông báo chung không hợp lệ (sai mã bí mật quản trị) — bỏ qua.")
    process.exit(0)
  }
  const seen = new Set()
  const devices = []
  const add = (list) => { for (const d of list || []) if (d?.endpoint && !seen.has(d.endpoint)) { seen.add(d.endpoint); devices.push(d) } }
  add(admin.devices)
  for (const f of await listFamilyFiles()) {
    try { add((await open(await readJson(f)))?.devices) } catch { console.log(`::warning::Không mở được ${f}`) }
  }
  const ICON = { maintain: "🛠️", greet: "🎉", warn: "⚠️", info: "📢" }
  const kind = ICON[req.target.kind] ? req.target.kind : "info"
  const t = String(req.title || "Thông báo").slice(0, 110)
  const r = await sendToDevices(devices, { title: `${ICON[kind]} ${t}`, body: String(req.body || "").slice(0, 400), icon: "notify/thongbao.png", tag: `all-${queue.id}`, hash: "#/" })
  console.log(`Thông báo chung: đã gửi ${r.sent}/${devices.length} thiết bị (${r.gone} hết hạn, ${r.failed} lỗi).`)
  process.exit(0)
}
if (req.target?.type === "admin") target = await open(await readJson("data/server/admin.enc.json"))
else if ((req.target?.type === "family" || req.target?.type === "endpoint") && /^[0-9a-f-]{36}$/.test(req.target.familyId))
  target = await open(await readJson(`data/server/family-${req.target.familyId}.enc.json`))

if (!target || !target.pushSecret || target.pushSecret !== req.secret) {
  console.log("::warning::Yêu cầu không hợp lệ (sai mã bí mật hoặc không tìm thấy nơi nhận) — bỏ qua.")
  process.exit(0)
}

// "Gửi thử tới máy này": chỉ gửi đúng 1 thiết bị của gia đình đó.
const devices = req.target.type === "endpoint" ? (target.devices || []).filter((d) => d.endpoint === req.target.endpoint) : target.devices

const payload = {
  title: String(req.title || "Lịch Âm Dương Gia Đình").slice(0, 120),
  body: String(req.body || "").slice(0, 400),
  icon: "notify/thongbao.png",
  tag: `msg-${queue.id}`,
  // trang được mở khi bấm thông báo: chỉ nhận vài trang trong app (vd. bài văn khấn được gửi cho cả nhà)
  hash: (() => {
    const m = /^#\/(van-khan)(?:\?bai=([\w-]{1,40}))?$/.exec(String(req.hash || ""))
    const fam = target.familyId ? `fam=${target.familyId}` : ""
    if (m) return `#/${m[1]}?${[m[2] ? `bai=${m[2]}` : "", fam].filter(Boolean).join("&")}`
    return target.familyId ? `#/?${fam}` : "#/"
  })(),
}
const r = await sendToDevices(devices, payload, { exclude: req.excludeEndpoint, mute: target.mute })
console.log(`Đã gửi ${r.sent} thông báo (${r.gone} thiết bị hết hạn, ${r.failed} lỗi).`)
