// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Tính lần xảy ra kế tiếp của sự kiện (âm lịch / dương lịch) và số ngày còn lại.
// Dùng chung cho trình duyệt và GitHub Action nhắc lịch (scripts/send-reminders.mjs).
import {
  jdFromDate,
  jdToDate,
  solar2lunar,
  lunar2solar,
  lunarMonthLength,
  leapMonthOfYear,
  canChiYear,
} from "./amlich.js"

/**
 * Sự kiện:
 * {
 *   id, title, type: "gio"|"sinhnhat"|"cuoi"|"le"|"khac",
 *   calendar: "lunar"|"solar",
 *   day, month, year?,        // year: năm gốc (năm sinh / năm mất / năm cưới) hoặc năm diễn ra nếu repeat="once"
 *   leap?: boolean,           // chỉ với âm lịch: sự kiện rơi vào tháng nhuận
 *   repeat: "yearly"|"monthly"|"once",
 *   remind: number[],         // nhắc trước bao nhiêu ngày, vd [7, 3, 1, 0]
 *   note?,                    // ghi chú ngắn (hiện trong danh sách)
 *   detail?, location?, contact?,  // thông tin thêm (hiện khi "Xem chi tiết")
 *   photos?: [{ id, w, h, size, at, by }]  // ảnh mã hóa: data/families/<fid>/photos/<id>.enc.json
 * }
 */

export const EVENT_TYPES = {
  gio: { label: "Ngày giỗ", icon: "🕯️" },
  sinhnhat: { label: "Sinh nhật", icon: "🎂" },
  cuoi: { label: "Kỷ niệm cưới", icon: "💍" },
  le: { label: "Lễ / Tết", icon: "🏮" },
  khac: { label: "Sự kiện khác", icon: "📌" },
}

export const DEFAULT_REMIND = [7, 3, 1, 0]

/**
 * Lọc riêng từng người: mute = { events: [id…], types: [loại…] } của một thành viên (data.mute[username]).
 * Sự kiện bị lọc thì người đó không thấy trên lịch (trừ khi bật "hiện cả sự kiện đã ẩn") và không nhận nhắc.
 * Lễ Tết có sẵn có loại "le" (ẩn cả nhóm) hoặc id riêng.
 */
export function isMuted(ev, mute) {
  if (!mute || !ev) return false
  return !!(mute.events?.includes(ev.id) || mute.types?.includes(EVENT_TYPES[ev.type] ? ev.type : "khac"))
}

/** Sự kiện riêng: ev.only = tên đăng nhập người tạo → chỉ người đó thấy trên lịch và chỉ máy người đó được nhắc. */
export function hiddenFrom(ev, username) {
  return !!ev?.only && ev.only !== username
}

/** "Hôm nay" theo giờ Việt Nam (không phụ thuộc múi giờ máy chạy). */
export function todayVN(now = Date.now()) {
  const d = new Date(now + 7 * 3600 * 1000)
  return { day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() }
}

/** Ngày âm (d/m) trong năm âm y; ngày 30 ở tháng thiếu → lùi về 29; tháng nhuận không có → dùng tháng thường. */
function lunarInYear(day, month, year, leap) {
  let useLeap = !!leap && leapMonthOfYear(year) === month
  const len = lunarMonthLength(month, year, useLeap)
  if (!len) return null
  const d = Math.min(day, len)
  return lunar2solar(d, month, year, useLeap)
}

/**
 * Lần xảy ra kế tiếp (tính cả hôm nay) kể từ ngày `from` (dương lịch {day,month,year}).
 * @returns {{jd:number, solar:{day,month,year}, lunar:{day,month,year,leap}, daysLeft:number, nth:number|null} | null}
 */
export function nextOccurrence(ev, from = todayVN()) {
  const fromJd = jdFromDate(from.day, from.month, from.year)
  let jd = null

  if (ev.calendar === "solar") {
    if (ev.repeat === "once") {
      if (!ev.year) return null
      jd = jdFromDate(ev.day, ev.month, ev.year)
    } else if (ev.repeat === "monthly") {
      for (let i = 0; i < 3 && jd === null; i++) {
        let m = from.month + i
        let y = from.year
        while (m > 12) { m -= 12; y++ }
        const dim = daysInSolarMonth(m, y)
        const cand = jdFromDate(Math.min(ev.day, dim), m, y)
        if (cand >= fromJd) jd = cand
      }
    } else {
      for (let y = from.year; y <= from.year + 8 && jd === null; y++) {
        let d = ev.day
        // 29/2 → năm không nhuận dùng 28/2
        if (ev.month === 2 && d === 29 && daysInSolarMonth(2, y) === 28) d = 28
        const cand = jdFromDate(d, ev.month, y)
        if (cand >= fromJd) jd = cand
      }
    }
  } else {
    const fromLunar = solar2lunar(from.day, from.month, from.year)
    if (ev.repeat === "once") {
      if (!ev.year) return null
      const s = lunar2solar(ev.day, ev.month, ev.year, !!ev.leap)
      jd = s ? s.jd : null
    } else if (ev.repeat === "monthly") {
      // Mỗi tháng âm (kể cả tháng nhuận): duyệt từ đầu tháng âm hiện tại.
      let startJd = fromJd - fromLunar.day + 1
      for (let i = 0; i < 4 && jd === null; i++) {
        const [d, m, y] = jdToDate(startJd)
        const l = solar2lunar(d, m, y)
        const len = lunarMonthLength(l.month, l.year, l.leap)
        const cand = startJd + Math.min(ev.day, len) - 1
        if (cand >= fromJd) jd = cand
        startJd += len
      }
    } else {
      for (let y = fromLunar.year - 1; y <= fromLunar.year + 3 && jd === null; y++) {
        const s = lunarInYear(ev.day, ev.month, y, ev.leap)
        if (s && s.jd >= fromJd) jd = s.jd
      }
    }
  }

  if (jd === null || jd < fromJd) return null
  const [d, m, y] = jdToDate(jd)
  const l = solar2lunar(d, m, y)
  let nth = null
  if (ev.year && ev.repeat === "yearly") {
    nth = (ev.calendar === "solar" ? y : l.year) - ev.year
    if (nth < 0) nth = null
  }
  return {
    jd,
    solar: { day: d, month: m, year: y },
    lunar: { day: l.day, month: l.month, year: l.year, leap: l.leap },
    daysLeft: jd - fromJd,
    nth,
  }
}

export function daysInSolarMonth(m, y) {
  return [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
}

/** Các sự kiện xảy ra đúng ngày jd (để vẽ lên lịch). */
export function occursOn(ev, jd) {
  const [d, m, y] = jdToDate(jd)
  const occ = nextOccurrence(ev, { day: d, month: m, year: y })
  return !!occ && occ.jd === jd
}

/** Câu mô tả cho thông báo / giao diện: "Hôm nay", "Ngày mai", "Còn 5 ngày". */
export function countdownText(daysLeft) {
  if (daysLeft === 0) return "Hôm nay"
  if (daysLeft === 1) return "Ngày mai"
  return `Còn ${daysLeft} ngày`
}

/** Tiêu đề hiển thị kèm số năm: "Giỗ ông nội (lần thứ 12)", "Sinh nhật Lan (30 tuổi)". */
export function titleWithNth(ev, occ) {
  if (!occ || occ.nth == null || occ.nth <= 0) return ev.title
  if (ev.type === "sinhnhat") return `${ev.title} (${occ.nth} tuổi)`
  if (ev.type === "gio") return `${ev.title} (giỗ lần thứ ${occ.nth})`
  if (ev.type === "cuoi") return `${ev.title} (${occ.nth} năm)`
  return ev.title
}

// ===================== Ngày lễ dựng sẵn =====================

export const SOLAR_HOLIDAYS = [
  [1, 1, "Tết Dương lịch"],
  [14, 2, "Lễ Tình nhân"],
  [27, 2, "Ngày Thầy thuốc Việt Nam"],
  [8, 3, "Quốc tế Phụ nữ"],
  [26, 3, "Thành lập Đoàn TNCS HCM"],
  [30, 4, "Giải phóng miền Nam"],
  [1, 5, "Quốc tế Lao động"],
  [19, 5, "Ngày sinh Chủ tịch Hồ Chí Minh"],
  [1, 6, "Quốc tế Thiếu nhi"],
  [28, 6, "Ngày Gia đình Việt Nam"],
  [27, 7, "Ngày Tổ quốc tri ân · Thương binh Liệt sĩ (nghỉ lễ)"],
  [19, 8, "Cách mạng Tháng Tám"],
  [2, 9, "Quốc khánh"],
  [20, 10, "Phụ nữ Việt Nam"],
  [20, 11, "Nhà giáo Việt Nam"],
  [24, 11, "Ngày Văn hóa Việt Nam (nghỉ lễ)"],
  [22, 12, "Thành lập QĐND Việt Nam"],
  [24, 12, "Đêm Giáng sinh"],
]

export const LUNAR_HOLIDAYS = [
  [1, 1, "Tết Nguyên Đán"],
  [2, 1, "Mùng 2 Tết"],
  [3, 1, "Mùng 3 Tết"],
  [15, 1, "Tết Nguyên Tiêu (Rằm tháng Giêng)"],
  [3, 3, "Tết Hàn thực"],
  [10, 3, "Giỗ Tổ Hùng Vương"],
  [15, 4, "Lễ Phật Đản"],
  [5, 5, "Tết Đoan Ngọ"],
  [15, 7, "Vu Lan (Rằm tháng Bảy)"],
  [15, 8, "Tết Trung Thu"],
  [9, 9, "Tết Trùng Cửu"],
  [10, 10, "Tết Thường Tân"],
  [15, 10, "Tết Hạ Nguyên"],
  [23, 12, "Ông Công Ông Táo"],
]

/** Ngày lễ của một ngày (mảng tên). Giao thừa = ngày cuối tháng Chạp. */
export function holidaysOn(d, m, y, lunar = solar2lunar(d, m, y)) {
  const out = []
  for (const [hd, hm, name] of SOLAR_HOLIDAYS) if (hd === d && hm === m) out.push(name)
  if (!lunar.leap) {
    for (const [hd, hm, name] of LUNAR_HOLIDAYS) if (hd === lunar.day && hm === lunar.month) out.push(name)
    if (lunar.month === 12 && lunar.day === lunarMonthLength(12, lunar.year, false)) out.push("Giao thừa")
  }
  return out
}

/** Ngày lễ quan trọng dùng để nhắc tự động (khi gia đình bật "Nhắc ngày lễ"). */
export const BUILTIN_REMINDERS = [
  { id: "b-tet", title: "Tết Nguyên Đán", type: "le", calendar: "lunar", day: 1, month: 1, repeat: "yearly", remind: [14, 7, 1, 0] },
  { id: "b-ram1", title: "Rằm tháng Giêng", type: "le", calendar: "lunar", day: 15, month: 1, repeat: "yearly", remind: [1, 0] },
  { id: "b-hungvuong", title: "Giỗ Tổ Hùng Vương", type: "le", calendar: "lunar", day: 10, month: 3, repeat: "yearly", remind: [1, 0] },
  { id: "b-doanngo", title: "Tết Đoan Ngọ", type: "le", calendar: "lunar", day: 5, month: 5, repeat: "yearly", remind: [1, 0] },
  { id: "b-vulan", title: "Rằm tháng Bảy (Vu Lan)", type: "le", calendar: "lunar", day: 15, month: 7, repeat: "yearly", remind: [3, 0] },
  { id: "b-trungthu", title: "Tết Trung Thu", type: "le", calendar: "lunar", day: 15, month: 8, repeat: "yearly", remind: [3, 0] },
  { id: "b-ongtao", title: "Ông Công Ông Táo", type: "le", calendar: "lunar", day: 23, month: 12, repeat: "yearly", remind: [3, 0] },
]

/** Ngày lễ dương lịch dựng sẵn để nhắc (khi bật "Nhắc ngày lễ dương lịch"). */
export const BUILTIN_SOLAR_REMINDERS = [
  { id: "s-tetduong", title: "Tết Dương lịch", type: "le", calendar: "solar", day: 1, month: 1, repeat: "yearly", remind: [1, 0] },
  { id: "s-phunu", title: "Quốc tế Phụ nữ 8/3", type: "le", calendar: "solar", day: 8, month: 3, repeat: "yearly", remind: [1, 0] },
  { id: "s-3004", title: "Giải phóng miền Nam 30/4", type: "le", calendar: "solar", day: 30, month: 4, repeat: "yearly", remind: [1, 0] },
  { id: "s-0105", title: "Quốc tế Lao động 1/5", type: "le", calendar: "solar", day: 1, month: 5, repeat: "yearly", remind: [0] },
  { id: "s-thieunhi", title: "Quốc tế Thiếu nhi 1/6", type: "le", calendar: "solar", day: 1, month: 6, repeat: "yearly", remind: [1, 0] },
  { id: "s-giadinh", title: "Ngày Gia đình Việt Nam 28/6", type: "le", calendar: "solar", day: 28, month: 6, repeat: "yearly", remind: [0] },
  { id: "s-2707", title: "Ngày Tổ quốc tri ân · Thương binh Liệt sĩ 27/7 (nghỉ lễ)", type: "le", calendar: "solar", day: 27, month: 7, repeat: "yearly", remind: [1, 0] },
  { id: "s-quockhanh", title: "Quốc khánh 2/9", type: "le", calendar: "solar", day: 2, month: 9, repeat: "yearly", remind: [1, 0] },
  { id: "s-2010", title: "Ngày Phụ nữ Việt Nam 20/10", type: "le", calendar: "solar", day: 20, month: 10, repeat: "yearly", remind: [1, 0] },
  { id: "s-2011", title: "Ngày Nhà giáo Việt Nam 20/11", type: "le", calendar: "solar", day: 20, month: 11, repeat: "yearly", remind: [1, 0] },
  { id: "s-2411", title: "Ngày Văn hóa Việt Nam 24/11 (nghỉ lễ)", type: "le", calendar: "solar", day: 24, month: 11, repeat: "yearly", remind: [1, 0] },
  { id: "s-noel", title: "Giáng sinh", type: "le", calendar: "solar", day: 24, month: 12, repeat: "yearly", remind: [1, 0] },
]

/** Sự kiện dựng sẵn (không sửa/xóa được). */
export const isBuiltin = (ev) => /^(b|s)-/.test(ev?.id || "")

export const MUNG1_RAM = [
  { id: "b-mung1", title: "Mùng 1 (âm lịch)", type: "le", calendar: "lunar", day: 1, month: 0, repeat: "monthly", remind: [1, 0] },
  { id: "b-ram", title: "Ngày Rằm (âm lịch)", type: "le", calendar: "lunar", day: 15, month: 0, repeat: "monthly", remind: [1, 0] },
]

/** Toàn bộ sự kiện cần xét nhắc của 1 gia đình (sự kiện riêng + dựng sẵn theo cài đặt). */
export function allReminderEvents(events = [], settings = {}) {
  const list = [...events]
  if (settings.remindHolidays !== false) list.push(...BUILTIN_REMINDERS)
  if (settings.remindSolarHolidays !== false) list.push(...BUILTIN_SOLAR_REMINDERS)
  if (settings.remindMung1Ram) list.push(...MUNG1_RAM)
  return list
}

/** 3 lựa chọn nhắc dựng sẵn — mỗi tài khoản tự chọn được (lưu ở mute[username].remind). */
export const REMIND_KEYS = ["remindHolidays", "remindSolarHolidays", "remindMung1Ram"]
/** Cài đặt nhắc của MỘT người: lựa chọn riêng đè lên mặc định của gia đình (chưa chọn riêng = theo gia đình). */
export function userSettings(settings = {}, mute) {
  const own = mute?.remind || {}
  const out = { ...settings }
  for (const k of REMIND_KEYS) if (typeof own[k] === "boolean") out[k] = own[k]
  return out
}

/** Sự kiện sắp tới trong `days` ngày, đã sắp xếp. */
export function upcoming(events, days = 60, from = todayVN()) {
  const out = []
  for (const ev of events) {
    const occ = nextOccurrence(ev, from)
    if (occ && occ.daysLeft <= days) out.push({ ev, occ })
  }
  out.sort((a, b) => a.occ.daysLeft - b.occ.daysLeft || a.ev.title.localeCompare(b.ev.title, "vi"))
  return out
}

/** Những nhắc nhở đến hạn hôm nay (daysLeft nằm trong ev.remind). */
export function dueReminders(events, from = todayVN()) {
  const out = []
  for (const ev of events) {
    const occ = nextOccurrence(ev, from)
    const remind = Array.isArray(ev.remind) ? ev.remind : DEFAULT_REMIND
    if (occ && remind.includes(occ.daysLeft)) out.push({ ev, occ })
  }
  out.sort((a, b) => a.occ.daysLeft - b.occ.daysLeft)
  return out
}

/**
 * 2 giờ gửi nhắc của gia đình (phút trong ngày, giờ Việt Nam):
 *  - today: báo sự kiện ĐÚNG NGÀY hôm nay (settings.remindHour/remindMinute — mặc định 6 giờ 45 sáng)
 *  - ahead: nhắc TRƯỚC "còn N ngày nữa" (settings.remindHour2/remindMinute2 — mặc định 19 giờ 45 tối)
 * split = 2 giờ khác nhau → gửi 2 lần riêng; sổ đã gửi dùng khóa familyId và aheadKey(familyId).
 */
export const DEFAULT_TODAY = 6 * 60 + 45
export const DEFAULT_AHEAD = 19 * 60 + 45
export function remindSlots(settings = {}) {
  const h = (v) => Math.min(22, Math.max(5, Number(v) || 7))
  const m = (v) => Math.min(55, Math.max(0, Number(v) || 0))
  const set = (v) => v != null && v !== ""
  // chưa ai chọn: sáng 6 giờ 45 (sự kiện hôm nay), tối 19 giờ 45 (nhắc trước)
  const today = set(settings.remindHour) ? h(settings.remindHour) * 60 + m(settings.remindMinute) : DEFAULT_TODAY
  const ahead = set(settings.remindHour2) ? h(settings.remindHour2) * 60 + m(settings.remindMinute2) : DEFAULT_AHEAD
  return { today, ahead, split: ahead !== today }
}
export const aheadKey = (familyId) => `${familyId}#truoc`
/**
 * Giờ nhắc của MỘT tài khoản (áp dụng cho mọi máy của người đó): mute[username].time = { remindHour, remindMinute,
 * remindHour2, remindMinute2 } nếu người đó tự chọn; chưa chọn = mặc định 6:45 / 19:45 (không còn giờ chung gia đình).
 * base = khóa trong sổ đã gửi: người tự chọn giờ dùng khóa riêng "fid|user", người theo mặc định dùng chung khóa "fid".
 */
export function userSlots(familyId, mute, username) {
  const own = mute?.time && typeof mute.time === "object"
  return { ...remindSlots(own ? mute.time : {}), custom: !!own, base: own ? `${familyId}|${username}` : familyId }
}
/** 450 → "7 giờ 30 phút" */
export const fmtMinutes = (t) => `${Math.floor(t / 60)} giờ${t % 60 ? ` ${String(t % 60).padStart(2, "0")} phút` : ""}`

export function describeDate(ev) {
  if (ev.calendar === "solar") {
    if (ev.repeat === "monthly") return `Ngày ${ev.day} hằng tháng (dương lịch)`
    return `${ev.day}/${ev.month}${ev.year && ev.repeat === "once" ? "/" + ev.year : ""} dương lịch`
  }
  if (ev.repeat === "monthly") return `Ngày ${ev.day} âm lịch hằng tháng`
  const base = `${ev.day}/${ev.month} âm lịch${ev.leap ? ` (tháng ${ev.month} thứ hai — tháng nhuận)` : ""}`
  return ev.repeat === "once" && ev.year ? `${base} năm ${canChiYear(ev.year)} (${ev.year})` : base
}
