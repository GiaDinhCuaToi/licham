// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Mỗi sáng (xem .github/workflows/send-reminders.yml): với từng gia đình, tính các sự kiện đến hạn
// nhắc hôm nay ("còn N ngày nữa") theo ÂM LỊCH VIỆT NAM (múi giờ +7) rồi gửi thông báo đẩy tới mọi
// thiết bị đã bật thông báo của gia đình đó.
//
// Log chỉ in số lượng — không in tên sự kiện / tên gia đình (log của repo công khai ai cũng xem được).
import { setup, listFamilyFiles, readJson, sendToDevices } from "./push-common.mjs"
import { allReminderEvents, dueReminders, nextOccurrence, DEFAULT_REMIND, todayVN, countdownText, titleWithNth, EVENT_TYPES, isMuted, userSettings, aheadKey, userSlots } from "./shared/events.js"
import { THU } from "./shared/amlich.js"

import { writeFile } from "node:fs/promises"

const { open } = await setup()
const today = todayVN()
const files = await listFamilyFiles()
let families = 0
let total = { sent: 0, gone: 0, failed: 0 }
// Sổ máy đã gỡ: { mãThiếtBị: "Y-M-D" lần cuối báo hết hạn } — trang Cài đặt đọc để đánh dấu (xem push-common deviceId).
const GONE = "data/server/push-gone.json"
const goneOld = await readJson(GONE, {})
const goneMap = { ...goneOld }

// Giờ gửi do chủ hộ chọn (settings.remindHour, mặc định 7). Workflow chạy MỖI GIỜ; gia đình nào đã tới giờ mà hôm nay
// chưa gửi thì gửi, rồi ghi vào sổ data/server/remind-sent.json { familyId: "Y-M-D" } (workflow commit lại).
// Lịch chạy của GitHub hay trễ → tới muộn vẫn gửi (không bỏ sót), đã gửi rồi thì thôi (không gửi trùng).
const LEDGER = "data/server/remind-sent.json"
const vnHour = (new Date().getUTCHours() + 7) % 24
const vnMin = vnHour * 60 + new Date().getUTCMinutes() // phút trong ngày theo giờ Việt Nam
const dayKey = `${today.year}-${today.month}-${today.day}`
const ledgerOld = await readJson(LEDGER, null)
const ledger = { ...(ledgerOld || {}) }
const customBases = new Set() // "fid|user" của những người đang chọn giờ riêng (dọn sổ)
let famNo = 0

// Chẩn đoán (chỉ in SỐ, không in tên — log công khai): sự kiện của gia đình rơi đúng hôm nay / ngày mai mà máy nào
// không được nhắc thì ghi lý do: không tích "Đúng ngày"/"1 ngày" trong Nhắc trước, người dùng máy đã ẩn, sự kiện riêng.
function diagnose(fam, no) {
  const devs = fam.devices || []
  for (const ev of fam.events || []) {
    const occ = nextOccurrence(ev, today)
    if (!occ || occ.daysLeft > 1) continue
    const remind = Array.isArray(ev.remind) ? ev.remind : DEFAULT_REMIND
    let muted = 0, priv = 0, ok = 0
    for (const d of devs) {
      if (isMuted(ev, fam.mute?.[d.username])) muted++
      else if (ev.only && ev.only !== d.username) priv++
      else ok++
    }
    const when = occ.daysLeft === 0 ? "hôm nay" : "ngày mai"
    const remindOk = remind.includes(occ.daysLeft)
    console.log(`Chẩn đoán nhà ${no}: 1 sự kiện ${when} — Nhắc trước có mục này: ${remindOk ? "có" : "KHÔNG"} (${remind.length ? remind.join(",") : "trống"}); máy: ${devs.length}, đã ẩn: ${muted}, riêng người khác: ${priv}, sẽ nhận: ${remindOk ? ok : 0}`)
  }
}

for (const file of files) {
  let fam
  try {
    fam = await open(await readJson(file))
  } catch {
    console.log(`::warning::Không mở được ${file} (khóa SERVER_PRIVATE_KEY không khớp?)`)
    continue
  }
  const fid = fam.familyId || file
  // Giờ gửi (xem remindSlots / userSlots): 2 giờ — sự kiện đúng hôm nay và nhắc trước "còn N ngày"; cùng 1 giờ thì gửi
  // chung. Mỗi tài khoản tự chọn giờ (mute[username].time, sổ riêng "fid|user"); chưa chọn = mặc định 6:45 / 19:45.
  // decide(base) ghi sổ 1 lần cho mỗi "base" và trả về: false = chưa tới giờ / đã gửi; "all" | "today" | "ahead".
  const decided = new Map()
  const decide = (sl) => {
    if (decided.has(sl.base)) return decided.get(sl.base)
    const kA = sl.base
    const kB = aheadKey(sl.base)
    let r = false
    if (!sl.split) {
      if (vnMin >= sl.today && ledger[kA] !== dayKey) { ledger[kA] = dayKey; ledger[kB] = dayKey; r = "all" }
    } else {
      const doA = vnMin >= sl.today && ledger[kA] !== dayKey
      const doB = vnMin >= sl.ahead && ledger[kB] !== dayKey
      if (doA) ledger[kA] = dayKey
      if (doB) ledger[kB] = dayKey
      r = doA && doB ? "all" : doA ? "today" : doB ? "ahead" : false
    }
    decided.set(sl.base, r)
    return r
  }
  for (const [u, m] of Object.entries(fam.mute || {})) if (m?.time) customBases.add(`${fid}|${u}`)
  decide(userSlots(fid, null, "")) // giờ mặc định: luôn ghi sổ (trang dựa vào đó để biết đã gửi chưa)
  famNo++
  diagnose(fam, famNo)
  if (!fam.devices?.length) continue
  const pick = (list, which) => (which === "today" ? list.filter((x) => x.occ.daysLeft === 0) : which === "ahead" ? list.filter((x) => x.occ.daysLeft > 0) : list)
  // Lọc riêng từng người (fam.mute[username]): máy của ai chỉ nhận nhắc sự kiện người đó còn theo dõi, và lễ Tết /
  // mùng 1 – Rằm theo lựa chọn riêng của người đó (chưa chọn riêng = theo cài đặt chung của gia đình).
  const dueBy = new Map()
  const dueFor = (mute) => {
    const st = userSettings(fam.settings || {}, mute)
    const k = ["remindHolidays", "remindSolarHolidays", "remindMung1Ram"].map((x) => String(st[x])).join()
    if (!dueBy.has(k)) dueBy.set(k, dueReminders(allReminderEvents(fam.events || [], st), today))
    return dueBy.get(k)
  }
  const groups = new Map()
  for (const d of fam.devices) {
    const mute = fam.mute?.[d.username]
    const which = decide(userSlots(fid, mute, d.username))
    if (!which) continue
    // sự kiện riêng (ev.only) chỉ gửi tới máy của chính người tạo
    const due = pick(dueFor(mute), which).filter((x) => !isMuted(x.ev, mute) && (!x.ev.only || x.ev.only === d.username))
    if (!due.length) continue
    const k = due.map((x) => x.ev.id).join("|")
    if (!groups.has(k)) groups.set(k, { due, devices: [] })
    groups.get(k).devices.push(d)
  }
  if (groups.size) families++
  for (const { due, devices } of groups.values()) {
    const r = await sendToDevices(devices, buildPayload(fam, due), { mute: fam.mute })
    total.sent += r.sent
    total.gone += r.gone
    total.failed += r.failed
    for (const id of r.goneIds) goneMap[id] = dayKey
    for (const id of r.okIds) delete goneMap[id]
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
  // id các sự kiện (lễ có sẵn bỏ qua) → bấm thông báo, trang hiện nội dung kèm nút mở chi tiết từng sự kiện
  payload.ev = due.map((x) => x.ev.id).filter((id) => !/^(b|s)-/.test(id)).slice(0, 10)
  return payload
}

// bỏ dòng của gia đình đã xóa
const alive = new Set()
for (const f of files) { try { alive.add((await open(await readJson(f))).familyId || f) } catch {} }
for (const k of Object.keys(ledger)) {
  const base = k.replace(/#truoc$/, "")
  if (!alive.has(base.split("|")[0]) || (base.includes("|") && !customBases.has(base))) delete ledger[k]
}
if (JSON.stringify(ledger) !== JSON.stringify(ledgerOld || {})) await writeFile(LEDGER, JSON.stringify(ledger, null, 1) + "\n")

// giữ 120 ngày (máy đã được gỡ khỏi danh sách thì sau đó tự rơi khỏi sổ)
const cutoff = Date.UTC(today.year, today.month - 1, today.day) - 120 * 86400000
for (const [k, v] of Object.entries(goneMap)) { const [y, m, d] = String(v).split("-").map(Number); if (!(Date.UTC(y, m - 1, d) >= cutoff)) delete goneMap[k] }
if (JSON.stringify(goneMap) !== JSON.stringify(goneOld || {})) await writeFile(GONE, JSON.stringify(goneMap, null, 1) + "\n")

console.log(`Ngày ${today.day}/${today.month}/${today.year} ${vnHour}h: ${files.length} gia đình, ${families} gia đình có nhắc. Đã gửi ${total.sent} thông báo (${total.gone} thiết bị hết hạn, ${total.failed} lỗi).`)
