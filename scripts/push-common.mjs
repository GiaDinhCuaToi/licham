// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Tiện ích dùng chung cho các script gửi thông báo (chạy trong GitHub Actions, Node 20+).
// Dữ liệu trong data/server/*.enc.json được NIÊM PHONG bằng khóa công khai của Action (xem
// src/shared/crypto.js: sealTo/openSealed) — chỉ mở được bằng secret SERVER_PRIVATE_KEY.
import webpush from "web-push"
import { readFile, readdir } from "node:fs/promises"
import { createHash } from "node:crypto"
import { openSealed } from "./shared/crypto.js"

export async function readJson(path, fallback = null) {
  try {
    return JSON.parse(await readFile(path, "utf-8"))
  } catch {
    return fallback
  }
}

export async function setup() {
  const config = await readJson("data/config.json")
  if (!config) {
    console.log("Trang chưa được cài đặt (chưa có data/config.json) — bỏ qua.")
    process.exit(0)
  }
  const serverKey = process.env.SERVER_PRIVATE_KEY
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY
  if (!serverKey || !vapidPrivate) {
    console.log("::warning::Chưa có secret SERVER_PRIVATE_KEY / VAPID_PRIVATE_KEY — vào trang Quản trị → Hệ thống → \"Xem 2 khóa\" rồi thêm vào Settings → Secrets and variables → Actions.")
    process.exit(0)
  }
  // VAPID "subject" bắt buộc là https: hoặc mailto: — dùng địa chỉ trang, nếu không phải https thì dùng địa chỉ repo.
  const subject = /^https:/.test(config.siteUrl || "") ? config.siteUrl : `https://github.com/${config.repo || ""}`
  webpush.setVapidDetails(subject, config.vapidPublicKey, vapidPrivate.trim())
  return { config, open: (box) => openSealed(serverKey.trim(), box) }
}

export async function listFamilyFiles() {
  try {
    return (await readdir("data/server")).filter((f) => /^family-.+\.enc\.json$/.test(f)).map((f) => `data/server/${f}`)
  } catch {
    return []
  }
}

/** Gửi 1 thông báo tới danh sách thiết bị; trả về số thành công / hết hạn. */
// mute: fam.mute của gia đình (nếu có) — người chọn "im lặng" (mute[username].sound === false) nhận thông báo không chuông / rung.
// Mã nhận diện thiết bị không lộ địa chỉ nhận thông báo: 16 ký tự đầu SHA-256 của endpoint (trang tính y hệt — store.js deviceId).
export const deviceId = (endpoint) => createHash("sha256").update(endpoint).digest("hex").slice(0, 16)

export async function sendToDevices(devices, payload, { exclude, mute } = {}) {
  const goneIds = []
  const okIds = []
  let sent = 0
  let gone = 0
  let failed = 0
  const loud = JSON.stringify(payload)
  const quiet = JSON.stringify({ ...payload, silent: true })
  for (const d of devices || []) {
    if (!d?.endpoint || d.endpoint === exclude) continue
    const body = mute?.[d.username]?.sound === false ? quiet : loud
    try {
      // urgency "high": điện thoại đang ngủ (sáng sớm, chế độ tiết kiệm pin / Doze của Android, iPhone khóa lâu) vẫn
      // nhận ngay. Mức "normal" bị Google / Apple cho phép hoãn tới khi máy được dùng lại — nhắc buổi sáng có thể bị trễ / mất.
      await webpush.sendNotification({ endpoint: d.endpoint, keys: d.keys }, body, { TTL: 60 * 60 * 20, urgency: "high" })
      sent++
      okIds.push(deviceId(d.endpoint))
    } catch (err) {
      // 404/410: thiết bị đã gỡ ứng dụng / trình duyệt / tắt thông báo — bình thường. Dữ liệu gia đình đã mã hóa nên
      // máy chủ không tự xóa được: ghi mã thiết bị vào data/server/push-gone.json để trang Cài đặt đánh dấu "đã gỡ".
      if (err.statusCode === 404 || err.statusCode === 410) {
        gone++
        goneIds.push(deviceId(d.endpoint))
      } else {
        failed++
        console.error(`Gửi lỗi: ${err.statusCode || ""} ${err.body || err.message}`)
      }
    }
  }
  return { sent, gone, failed, goneIds, okIds }
}
