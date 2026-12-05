// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Âm lịch Việt Nam — thuật toán thiên văn của Hồ Ngọc Đức (https://www.informatik.uni-leipzig.de/~duc/amlich/)
// tính theo MÚI GIỜ +7 (giờ Hà Nội).
//
// VÌ SAO KHÔNG DÙNG BẢNG ÂM LỊCH TRUNG QUỐC: lịch Trung Quốc tính theo múi giờ +8 (Bắc Kinh). Điểm
// Sóc (trăng mới) hay Trung khí rơi sát nửa đêm thì ở +7 và +8 khác ngày → mùng 1, tháng nhuận, thậm
// chí cả ngày Tết có thể lệch nhau (vd Tết Ất Sửu 1985: Việt Nam 21/1/1985, Trung Quốc 20/2/1985;
// Tết Đinh Hợi 2007: Việt Nam 17/2, Trung Quốc 18/2). Các thư viện "lunar"/"chinese calendar" phổ biến
// đều theo +8 nên hay cho kết quả sai ở Việt Nam. Ở đây mọi phép tính dùng TZ = 7.
//
// File này dùng chung cho trình duyệt và GitHub Action gửi thông báo (Node 20+) — chỉ dùng JS thuần.

export const TZ = 7
const PI = Math.PI
const INT = Math.floor

/** Số ngày Julius của ngày dương lịch dd/mm/yyyy. */
export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12)
  const y = yy + 4800 - a
  const m = mm + 12 * a - 3
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083
  return jd
}

/** Ngày dương lịch [dd, mm, yyyy] của số ngày Julius. */
export function jdToDate(jd) {
  let b, c
  if (jd > 2299160) {
    const a = jd + 32044
    b = INT((4 * a + 3) / 146097)
    c = a - INT((b * 146097) / 4)
  } else {
    b = 0
    c = jd + 32082
  }
  const d = INT((4 * c + 3) / 1461)
  const e = c - INT((1461 * d) / 4)
  const m = INT((5 * e + 2) / 153)
  const day = e - INT((153 * m + 2) / 5) + 1
  const month = m + 3 - 12 * INT(m / 10)
  const year = b * 100 + d - 4800 + INT(m / 10)
  return [day, month, year]
}

/** Thời điểm Sóc thứ k tính từ 1/1/1900 (ngày Julius, có phần lẻ, giờ UT). */
function newMoon(k) {
  const T = k / 1236.85
  const T2 = T * T
  const T3 = T2 * T
  const dr = PI / 180
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M)
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr)
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr)
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr))
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M))
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr))
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M))
  let deltat
  if (T < -11) deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
  else deltat = -0.000278 + 0.000265 * T + 0.000262 * T2
  return Jd1 + C1 - deltat
}

/** Kinh độ mặt trời (radian, 0..2π) tại thời điểm jdn (ngày Julius, giờ UT). */
function sunLongitude(jdn) {
  const T = (jdn - 2451545.0) / 36525
  const T2 = T * T
  const dr = PI / 180
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M)
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M)
  let L = (L0 + DL) * dr
  L = L - PI * 2 * INT(L / (PI * 2))
  return L
}

/** Cung hoàng đạo (0..11, mỗi cung 30°) của mặt trời lúc 0h ngày dayNumber theo giờ địa phương. */
function getSunLongitudeSector(dayNumber, tz = TZ) {
  return INT((sunLongitude(dayNumber - 0.5 - tz / 24) / PI) * 6)
}

/** Ngày Julius (nguyên, giờ địa phương) chứa điểm Sóc thứ k. */
function getNewMoonDay(k, tz = TZ) {
  return INT(newMoon(k) + 0.5 + tz / 24)
}

/** Ngày bắt đầu tháng 11 âm lịch (tháng chứa Đông chí) của năm yy. */
function getLunarMonth11(yy, tz = TZ) {
  const off = jdFromDate(31, 12, yy) - 2415021
  const k = INT(off / 29.530588853)
  let nm = getNewMoonDay(k, tz)
  if (getSunLongitudeSector(nm, tz) >= 9) nm = getNewMoonDay(k - 1, tz)
  return nm
}

/** Vị trí tháng nhuận (tính từ sau tháng 11) trong năm âm có 13 tháng: tháng đầu tiên không chứa Trung khí. */
function getLeapMonthOffset(a11, tz = TZ) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5)
  let last
  let i = 1
  let arc = getSunLongitudeSector(getNewMoonDay(k + i, tz), tz)
  do {
    last = arc
    i++
    arc = getSunLongitudeSector(getNewMoonDay(k + i, tz), tz)
  } while (arc !== last && i < 14)
  return i - 1
}

/**
 * Dương lịch → Âm lịch.
 * @returns {{day:number, month:number, year:number, leap:boolean, jd:number}}
 */
export function solar2lunar(dd, mm, yy, tz = TZ) {
  const dayNumber = jdFromDate(dd, mm, yy)
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853)
  let monthStart = getNewMoonDay(k + 1, tz)
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz)
  // Bản gốc dừng ở đây nên có vài ngày ra "mùng 0" (vd 7/5/2054, 9/4/2062) khi ước lượng k lệch 1.
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k - 1, tz)
  let a11 = getLunarMonth11(yy, tz)
  let b11 = a11
  let lunarYear
  if (a11 >= monthStart) {
    lunarYear = yy
    a11 = getLunarMonth11(yy - 1, tz)
  } else {
    lunarYear = yy + 1
    b11 = getLunarMonth11(yy + 1, tz)
  }
  const lunarDay = dayNumber - monthStart + 1
  const diff = INT((monthStart - a11) / 29)
  let lunarLeap = false
  let lunarMonth = diff + 11
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, tz)
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10
      if (diff === leapMonthDiff) lunarLeap = true
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber }
}

/**
 * Âm lịch → Dương lịch. Trả về null nếu ngày không tồn tại (vd tháng nhuận không có trong năm đó,
 * hoặc ngày 30 ở tháng thiếu).
 * @returns {{day:number, month:number, year:number, jd:number} | null}
 */
export function lunar2solar(lunarDay, lunarMonth, lunarYear, lunarLeap = false, tz = TZ) {
  let a11, b11
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, tz)
    b11 = getLunarMonth11(lunarYear, tz)
  } else {
    a11 = getLunarMonth11(lunarYear, tz)
    b11 = getLunarMonth11(lunarYear + 1, tz)
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853)
  let off = lunarMonth - 11
  if (off < 0) off += 12
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, tz)
    const leapMonth = ((leapOff + 9) % 12) + 1
    if (lunarLeap && lunarMonth !== leapMonth) return null
    if (lunarLeap || off >= leapOff) off += 1
  } else if (lunarLeap) {
    return null
  }
  const monthStart = getNewMoonDay(k + off, tz)
  const jd = monthStart + lunarDay - 1
  // Kiểm tra ngày có thật sự thuộc tháng này không (ngày 30 của tháng thiếu sẽ rơi sang tháng sau).
  if (lunarDay < 1 || lunarDay > 30) return null
  if (lunarDay === 30 && getNewMoonDay(k + off + 1, tz) <= jd) return null
  const [d, m, y] = jdToDate(jd)
  return { day: d, month: m, year: y, jd }
}

/** Số ngày của tháng âm (29 hoặc 30). Trả về 0 nếu tháng không tồn tại. */
export function lunarMonthLength(lunarMonth, lunarYear, leap = false) {
  const first = lunar2solar(1, lunarMonth, lunarYear, leap)
  if (!first) return 0
  return lunar2solar(30, lunarMonth, lunarYear, leap) ? 30 : 29
}

/** Tháng nhuận nằm giữa tháng 11 năm (yy-1) và tháng 11 năm yy (số tháng 1..12), 0 nếu không có. */
function leapInSpan(yy, tz = TZ) {
  const a11 = getLunarMonth11(yy - 1, tz)
  const b11 = getLunarMonth11(yy, tz)
  if (b11 - a11 <= 365) return 0
  return ((getLeapMonthOffset(a11, tz) + 9) % 12) + 1
}

/** Tháng nhuận của năm âm lịch (1..12), 0 nếu năm đó không có tháng nhuận. */
export function leapMonthOfYear(lunarYear, tz = TZ) {
  const a = leapInSpan(lunarYear, tz) // tháng 11, 12 của năm trước + tháng 1..10 năm nay
  if (a >= 1 && a <= 10) return a
  const b = leapInSpan(lunarYear + 1, tz) // tháng 11, 12 năm nay
  if (b === 11 || b === 12) return b
  return 0
}

// ===================== Can Chi, Tiết khí, Giờ hoàng đạo =====================

export const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"]
export const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"]
export const CON_GIAP = ["Chuột", "Trâu", "Hổ", "Mèo", "Rồng", "Rắn", "Ngựa", "Dê", "Khỉ", "Gà", "Chó", "Lợn"]
export const THU = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"]
export const TEN_THANG_AM = ["Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười một", "Chạp"]
export const TIET_KHI = [
  "Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng",
  "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ",
  "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết",
  "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập",
]

export function canChiYear(lunarYear) {
  return `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`
}
export function canChiMonth(lunarMonth, lunarYear) {
  return `${CAN[(lunarYear * 12 + lunarMonth + 3) % 10]} ${CHI[(lunarMonth + 1) % 12]}`
}
export function canChiDay(jd) {
  return `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`
}
/** Can của giờ Tý đầu ngày + Chi giờ hiện tại. */
export function canChiHourStart(jd) {
  return `${CAN[((jd - 1) * 2) % 10]} ${CHI[0]}`
}

/** Tiết khí đang hiệu lực trong ngày (tính theo 24 khoảng 15° kinh độ mặt trời). */
export function solarTermIndex(jd, tz = TZ) {
  return INT((sunLongitude(jd + 1 - 0.5 - tz / 24) / PI) * 12)
}
export function solarTerm(jd) {
  return TIET_KHI[solarTermIndex(jd)]
}
/** true nếu ngày jd là ngày BẮT ĐẦU một tiết khí mới. */
export function isSolarTermStart(jd) {
  return solarTermIndex(jd) !== solarTermIndex(jd - 1)
}

const GIO_HD = ["110100101100", "001101001011", "110011010010", "101100110100", "001011001101", "010010110011"]
/** Danh sách giờ hoàng đạo trong ngày: [{chi:"Tý", range:"23-1"}...]. */
export function gioHoangDao(jd) {
  const chiOfDay = (jd + 1) % 12
  const pattern = GIO_HD[chiOfDay % 6]
  const out = []
  for (let i = 0; i < 12; i++) {
    if (pattern.charAt(i) === "1") {
      out.push({ chi: CHI[i], range: `${(i * 2 + 23) % 24}h-${(i * 2 + 1) % 24}h` })
    }
  }
  return out
}

/** 12 vị thần trực giờ, theo thứ tự; true = hoàng đạo (giờ tốt), false = hắc đạo. */
export const THAN_GIO = [
  ["Thanh Long", true], ["Minh Đường", true], ["Thiên Hình", false], ["Chu Tước", false],
  ["Kim Quỹ", true], ["Bảo Quang", true], ["Bạch Hổ", false], ["Ngọc Đường", true],
  ["Thiên Lao", false], ["Nguyên Vũ", false], ["Tư Mệnh", true], ["Câu Trận", false],
]

/**
 * Cả 12 giờ (canh) của ngày jd: giờ Tý (23h hôm trước – 1h), Sửu (1–3h)… Hợi (21–23h).
 * Thần trực giờ: Thanh Long khởi ở giờ Thân (ngày Tý/Ngọ), Tuất (Sửu/Mùi), Tý (Dần/Thân),
 * Dần (Mão/Dậu), Thìn (Thìn/Tuất), Ngọ (Tỵ/Hợi) rồi đi thuận — cho đúng 6 giờ hoàng đạo như bảng GIO_HD.
 */
export function gioTrongNgay(jd) {
  const c = (jd + 1) % 12
  const start = (8 + 2 * (c % 6)) % 12
  const canTy = ((jd - 1) * 2) % 10
  return CHI.map((chi, i) => {
    const [than, good] = THAN_GIO[(i - start + 12) % 12]
    return { i, chi, can: CAN[(canTy + i) % 10], from: (i * 2 + 23) % 24, to: (i * 2 + 1) % 24, than, good }
  })
}

/**
 * Đang ở giờ nào lúc `ms` (mặc định bây giờ), theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ của máy.
 * Từ 23h đã sang giờ Tý — tính là giờ đầu tiên của NGÀY HÔM SAU (theo lệ cổ truyền ngày mới bắt đầu từ giờ Tý).
 * Trả về {jd, gio (12 giờ của ngày đó), cur (giờ hiện tại), next (giờ kế), nextGood (giờ hoàng đạo kế tiếp),
 *         minutesLeft (phút còn lại của giờ hiện tại), minutesToNextGood}.
 */
// ===================== Ngày hoàng đạo / hắc đạo, 12 Trực =====================
// Theo phép trạch cát cổ (Hiệp Kỷ Biện Phương Thư, Ngọc Hạp Thông Thư): THÁNG tính theo TIẾT KHÍ chứ không
// theo số tháng âm lịch — tháng Dần bắt đầu từ ngày Lập xuân, tháng Mão từ Kinh trập, … tháng Sửu từ Tiểu hàn.
// Nhiều trang lịch phổ thông lấy luôn số tháng âm lịch, nên vài ngày ở đầu/cuối tháng có thể lệch với họ.

/** Chi của tháng tiết khí chứa ngày jd (2 = Dần … 1 = Sửu). */
export function chiThangTiet(jd, tz = TZ) {
  const t = solarTermIndex(jd, tz) // 0 = Xuân phân, 21 = Lập xuân
  return (Math.floor(((t - 21 + 24) % 24) / 2) + 2) % 12
}

// Cách lấy THÁNG khi xem ngày (mỗi máy tự chọn, mặc định tiết khí như sách cổ):
//   "tiet" = tháng tiết khí (tháng Dần từ Lập xuân…); "am" = số tháng âm lịch (tháng Giêng = Dần, tháng nhuận
//   tính như tháng chính) — giống nhiều trang lịch vạn niên phổ thông.
const MODE_KEY = "licham.thangxem"
let MONTH_MODE = "tiet"
try { if (typeof localStorage !== "undefined" && localStorage.getItem(MODE_KEY) === "am") MONTH_MODE = "am" } catch {}
export const monthMode = () => MONTH_MODE
export function setMonthMode(m) {
  MONTH_MODE = m === "am" ? "am" : "tiet"
  try { MONTH_MODE === "am" ? localStorage.setItem(MODE_KEY, "am") : localStorage.removeItem(MODE_KEY) } catch {}
}
/** Chạy fn với một cách tính tháng tạm thời (không lưu) — để so hai cách song song. */
export function withMonthMode(m, fn) {
  const old = MONTH_MODE
  MONTH_MODE = m === "am" ? "am" : "tiet"
  try { return fn() } finally { MONTH_MODE = old }
}
export const otherMonthMode = () => (MONTH_MODE === "am" ? "tiet" : "am")
export const monthModeLabel = (m) => (m === "am" ? "tháng âm lịch" : "tiết khí")
/** "tiết khí" / "âm lịch" — để ghi trong lời giải thích. */
export const monthModeName = () => (MONTH_MODE === "am" ? "tháng âm lịch" : "tiết khí")
/** Chi của tháng dùng để xem ngày (theo lựa chọn ở trên). */
export function chiThangXem(jd, tz = TZ) {
  if (MONTH_MODE !== "am") return chiThangTiet(jd, tz)
  const [d, m, y] = jdToDate(jd)
  return (solar2lunar(d, m, y, tz).month + 1) % 12
}

/** 12 Trực. Kiến = ngày có chi trùng chi tháng (tiết); ngày giao tiết lặp lại trực của hôm trước. */
export const TRUC = [
  ["Kiến", 0], ["Trừ", 1], ["Mãn", 1], ["Bình", 0], ["Định", 1], ["Chấp", 0],
  ["Phá", -1], ["Nguy", -1], ["Thành", 1], ["Thu", 0], ["Khai", 1], ["Bế", -1],
] // 1 = tốt, 0 = bình thường, -1 = xấu (theo lệ thường; mỗi trực còn tùy việc)

/**
 * Ngày jd là hoàng đạo hay hắc đạo, thần nào trực ngày, trực gì, xung tuổi nào.
 * Thanh Long trực ngày: tháng Dần/Thân → ngày Tý, Mão/Dậu → Dần, Thìn/Tuất → Thìn, Tỵ/Hợi → Ngọ,
 * Ngọ/Tý → Thân, Mùi/Sửu → Tuất; rồi đi thuận theo thứ tự 12 thần (giống giờ hoàng đạo).
 */
export function ngayHoangDao(jd, tz = TZ) {
  const mc = chiThangXem(jd, tz)
  const dc = (jd + 1) % 12
  const start = (2 * ((mc - 2 + 12) % 6)) % 12
  const [than, good] = THAN_GIO[(dc - start + 12) % 12]
  const [truc, trucTot] = TRUC[(dc - mc + 12) % 12]
  const xung = (dc + 6) % 12
  return { than, good, thangChi: CHI[mc], truc, trucTot, xungChi: CHI[xung], xungGiap: CON_GIAP[xung] }
}

export function gioHienTai(ms = Date.now(), tz = TZ) {
  const t = new Date(ms + tz * 3600000)
  const d = t.getUTCDate(), m = t.getUTCMonth() + 1, y = t.getUTCFullYear()
  const h = t.getUTCHours(), min = t.getUTCMinutes()
  let jd = jdFromDate(d, m, y)
  if (h >= 23) jd++
  const idx = Math.floor(((h + 1) % 24) / 2)
  const sinceStart = (((h + 1) % 24) % 2) * 60 + min // phút đã qua trong giờ hiện tại (mỗi giờ = 120 phút)
  const gio = gioTrongNgay(jd)
  const cur = gio[idx]
  const minutesLeft = 120 - sinceStart
  const at = (k) => (k < 12 ? gio[k] : gioTrongNgay(jd + 1)[k - 12])
  let k = idx + 1
  while (!at(k).good) k++
  return { jd, gio, cur, next: at(idx + 1), nextGood: at(k), minutesLeft, minutesToNextGood: minutesLeft + (k - idx - 1) * 120 }
}

/** Thông tin đầy đủ của một ngày dương lịch. */
export function dayInfo(dd, mm, yy) {
  const l = solar2lunar(dd, mm, yy)
  const jd = l.jd
  return {
    solar: { day: dd, month: mm, year: yy },
    lunar: { day: l.day, month: l.month, year: l.year, leap: l.leap },
    jd,
    weekday: (jd + 1) % 7,
    canChi: {
      day: canChiDay(jd),
      month: canChiMonth(l.month, l.year),
      year: canChiYear(l.year),
      hourStart: canChiHourStart(jd),
    },
    solarTerm: solarTerm(jd),
    solarTermStart: isSolarTermStart(jd),
    gioHoangDao: gioHoangDao(jd),
    ngay: ngayHoangDao(jd),
    monthLength: lunarMonthLength(l.month, l.year, l.leap),
  }
}

export function lunarMonthName(month, leap = false) {
  return `${leap ? "Nhuận " : ""}${TEN_THANG_AM[month - 1]}`
}

/** "Mùng 5", "Rằm", "Ngày 20" … */
export function lunarDayName(day) {
  if (day <= 10) return `Mùng ${day}`
  if (day === 15) return "Rằm"
  return `Ngày ${day}`
}
