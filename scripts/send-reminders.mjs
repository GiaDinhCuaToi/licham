// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Mỗi sáng (xem .github/workflows/send-reminders.yml): với từng gia đình, tính các sự kiện đến hạn
// nhắc hôm nay ("còn N ngày nữa") theo ÂM LỊCH VIỆT NAM (múi giờ +7) rồi gửi thông báo đẩy tới mọi
// thiết bị đã bật thông báo của gia đình đó.
//
// Log chỉ in số lượng — không in tên sự kiện / tên gia đình (log của repo công khai ai cũng xem được).
import { setup, listFamilyFiles, readJson, sendToDevices } from "./push-common.mjs"
import { allReminderEvents, dueReminders, todayVN, countdownText, titleWithNth, EVENT_TYPES, isMuted } from "./shared/events.js"
import { THU } from "./shared/amlich.js"

const { open } = await setup()
const today = todayVN()
const files = await listFamilyFiles()
let families = 0
let total = { sent: 0, gone: 0, failed: 0 }

for (const file of files) {
  let fam
  try {
    fam = await open(await readJson(file))
  } catch {
    console.log(`::warning::Không mở được ${file} (khóa SERVER_PRIVATE_KEY không khớp?)`)
    continue
  }
  if (!fam.devices?.length) continue
  const dueAll = dueReminders(allReminderEvents(fam.events || [], fam.settings || {}), today)
  if (!dueAll.length) continue
  families++
  // Lọc riêng từng người (fam.mute[username]): máy của ai chỉ nhận nhắc sự kiện người đó còn theo dõi.
  const groups = new Map()
  for (const d of fam.devices) {
    const due = dueAll.filter((x) => !isMuted(x.ev, fam.mute?.[d.username]))
    if (!due.length) continue
    const k = due.map((x) => x.ev.id).join("|")
    if (!groups.has(k)) groups.set(k, { due, devices: [] })
    groups.get(k).devices.push(d)
  }
  for (const { due, devices } of groups.values()) {
    const r = await sendToDevices(devices, buildPayload(fam, due))
    total.sent += r.sent
    total.gone += r.gone
    total.failed += r.failed
  }
}

function buildPayload(fam, due) {

  const line = ({ ev, occ }) => {
    const wd = THU[(occ.jd + 1) % 7]
    const lunar = `${occ.lunar.day}/${occ.lunar.month}${occ.lunar.leap ? " nhuận" : ""} âm lịch`
    return { head: `${countdownText(occ.daysLeft)}: ${titleWithNth(ev, occ)}`, when: `${wd}, ${occ.solar.day}/${occ.solar.month}/${occ.solar.year} (${lunar})` }
  }

  // Biểu tượng theo loại sự kiện: emoji ở đầu tiêu đề (mọi máy, kể cả iPhone) + ảnh icon (Android, máy tính).
  const kind = (ev) => (EVENT_TYPES[ev.type] ? ev.type : "khac")
  const emoji = (ev) => EVENT_TYPES[kind(ev)].icon
  // Một máy có thể thuộc nhiều gia đình: tag riêng từng gia đình (không đè nhau), ghi rõ tên gia đình,
  // bấm vào thông báo → mở đúng lịch gia đình đó (#/?fam=<id>).
  const tag = `remind-${fam.familyId || ""}-${today.year}${today.month}${today.day}`
  const hash = fam.familyId ? `#/?fam=${fam.familyId}` : "#/"
  const famLine = fam.name ? `🏠 ${fam.name}` : ""
  let payload
  if (due.length === 1) {
    const l = line(due[0])
    payload = { title: `${emoji(due[0].ev)} ${l.head}`, body: [famLine, l.when, due[0].ev.note || ""].filter(Boolean).join("\n"), icon: `notify/${kind(due[0].ev)}.png`, tag, hash }
  } else {
    const kinds = [...new Set(due.map((x) => kind(x.ev)))]
    payload = {
      title: `🔔 ${fam.name}: ${due.length} lời nhắc hôm nay`,
      body: due.map((x) => `${emoji(x.ev)} ${line(x).head}`).join("\n"),
      icon: kinds.length === 1 ? `notify/${kinds[0]}.png` : "notify/nhac.png",
      tag,
      hash,
    }
  }
  return payload
}

console.log(`Ngày ${today.day}/${today.month}/${today.year}: ${files.length} gia đình, ${families} gia đình có nhắc. Đã gửi ${total.sent} thông báo (${total.gone} thiết bị hết hạn, ${total.failed} lỗi).`)
