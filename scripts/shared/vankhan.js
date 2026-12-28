// Bản quyền © 2026 Lê Đình Quý. Mọi quyền được bảo lưu.
// Văn khấn mẫu theo dịp + lịch "hôm nay cần bài nào" + đếm ngược Tết. Không phụ thuộc trình duyệt (chạy được trong test).
// Bài mẫu soạn theo các bản văn khấn cổ truyền phổ biến — mỗi nhà có thể sửa lại cho đúng lệ nhà mình
// (bài đã sửa lưu trong dữ liệu gia đình: data.vanKhan[id] = { text, by, at }; thông tin chung: data.vanKhanInfo).
import * as A from "./amlich.js"
import { nextOccurrence } from "./events.js"

const MO = "Nam mô A Di Đà Phật! (3 lần)"
const LAY = "Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương."
const TINCHU = "Tín chủ con là: {tinChu}\nNgụ tại: {diaChi}"
const GIATIEN = "Con kính lạy các cụ Tổ khảo, Tổ tỷ, nội ngoại tiên linh họ {hoGia}."

/** Các bài mẫu. text dùng chỗ trống {…} (xem FIELDS) — tự điền khi hiện. */
export const BAI = [
  {
    id: "ongtao", title: "Văn khấn cúng ông Công ông Táo",
    when: "Ngày 23 tháng Chạp (nên cúng trước 12 giờ trưa)",
    text: `${MO}
${LAY}
Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.
${TINCHU}
Hôm nay là ngày 23 tháng Chạp năm {nam}, tín chủ con thành tâm sửa biện hương hoa, phẩm vật, nghi lễ cung trần, dâng lên trước án, thắp nén tâm hương, kính cẩn thưa trình:
Ngài giữ việc bếp núc trong nhà, soi xét việc lành dữ của gia đình chúng con trong năm qua. Nay nhân ngày Ngài về chầu Thiên đình, chúng con thành tâm sắm lễ tiễn đưa. Cúi xin Ngài gia ân châm chước, tâu trình những điều tốt, bỏ qua những điều lỗi lầm, phù hộ cho toàn gia chúng con năm mới bình an, mạnh khỏe, mọi sự hanh thông.
Chúng con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    id: "tatnien", title: "Văn khấn Tất niên",
    when: "Chiều ngày cuối năm (29 hoặc 30 tháng Chạp)",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Đương niên Hành khiển, ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng chư vị Tôn thần.
${GIATIEN}
${TINCHU}
Hôm nay là ngày {ngay} tháng Chạp năm {nam}. Nhân tiết cuối năm, tín chủ con thành tâm sửa biện hương hoa, lễ vật, trà quả, dâng lên trước án.
Năm cũ sắp qua, năm mới sắp đến, gia đình chúng con làm lễ Tất niên, kính mời chư vị Tôn thần, các cụ Tổ tiên nội ngoại về thụ hưởng lễ vật, phù hộ độ trì cho toàn gia chúng con năm mới an khang thịnh vượng, già trẻ bình an, vạn sự tốt lành.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
  {
    id: "giaothua_ngoai", title: "Văn khấn Giao thừa ngoài trời",
    when: "Đêm Giao thừa, lễ bày ngoài sân / trước cửa",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Cựu niên Đương cai Hành khiển, ngài Hành binh chi thần, ngài Phán quan.
Con kính lạy ngài Tân niên Đương cai Thái tuế chí đức Tôn thần năm {namMoi}.
Con kính lạy các ngài Ngũ phương, Ngũ thổ, Long mạch, Táo quân cùng chư vị Tôn thần.
${TINCHU}
Phút Giao thừa đã tới, năm {nam} qua đi, năm {namMoi} đến, tam dương khai thái, vạn tượng canh tân. Chúng con thành tâm sắm sửa hương hoa, lễ vật, trà quả, đốt nén tâm hương dâng lên trước án.
Chúng con kính mời ngài Cựu niên Đương cai, ngài Tân niên Đương cai Thái tuế chí đức Tôn thần, ngài Bản cảnh Thành hoàng, ngài Thổ địa, Táo quân, Long mạch cùng các vị Thần linh cai quản trong xứ này giáng lâm trước án, thụ hưởng lễ vật.
Cúi xin phù hộ cho toàn gia chúng con năm mới an khang, mạnh khỏe, mọi sự tốt lành, vạn sự như ý.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
  {
    id: "giaothua_trong", title: "Văn khấn Giao thừa trong nhà",
    when: "Đêm Giao thừa, sau lễ ngoài trời — khấn ở bàn thờ gia tiên",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.
Con kính lạy các ngài Thần linh, Thổ địa cai quản trong xứ này.
${GIATIEN}
${TINCHU}
Phút Giao thừa đã tới, năm {nam} đã hết, năm {namMoi} đến. Chúng con thành tâm sắm sửa hương hoa, lễ vật dâng lên trước án, kính mời chư vị Tôn thần, các cụ Tổ tiên nội ngoại về thụ hưởng lễ vật, chứng giám lòng thành.
Cúi xin phù hộ độ trì cho toàn gia chúng con năm mới bình an, mạnh khỏe, làm ăn thuận lợi, gia đạo hưng long.
Chúng con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    id: "mungtet", title: "Văn khấn ngày Tết (gia tiên)",
    when: "Sáng mùng 1, mùng 2, mùng 3 Tết",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần, ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng chư vị Tôn thần.
${GIATIEN}
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng Giêng năm {nam}, nhân tiết Nguyên đán, tín chủ con thành tâm sắm sửa hương hoa, lễ vật, dâng lên trước án.
Chúng con kính mời các cụ Tổ tiên nội ngoại về ăn Tết cùng con cháu, thụ hưởng lễ vật. Cúi xin phù hộ độ trì cho con cháu năm mới mạnh khỏe, bình an, học hành tấn tới, làm ăn phát đạt, gia đình hòa thuận, vạn sự như ý.
Chúng con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    id: "ramthang", title: "Văn khấn ngày Rằm, mùng Một",
    when: "Ngày rằm (15) và mùng 1 âm lịch hàng tháng",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng các vị Thần linh cai quản trong xứ này.
${GIATIEN}
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}. Tín chủ con thành tâm sắm lễ, hương hoa, trà quả, thắp nén tâm hương dâng lên trước án.
Chúng con kính mời các vị Tôn thần, các cụ Tổ tiên nội ngoại về thụ hưởng lễ vật. Cúi xin phù hộ độ trì cho toàn gia chúng con bình an, mạnh khỏe, công việc hanh thông, mọi sự tốt lành.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
]
export const baiById = (id) => BAI.find((b) => b.id === id)

/**
 * Mẫu để BẮT ĐẦU một bài tự thêm (đi chùa, đi đền, ngày giỗ…). Không gắn dịp nào — nhà mình chép về rồi sửa.
 * Bài tự thêm lưu ở data.vanKhanCustom = [{ id, title, when, eventId, text, by, at }].
 */
export const MAU_THEM = [
  {
    key: "gio", title: "Văn khấn ngày giỗ", when: "Ngày giỗ (cúng chính kỵ)",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng các vị Thần linh cai quản trong xứ này.
${GIATIEN}
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, nhân ngày {suKien}.
Chúng con cùng toàn thể con cháu thành tâm sắm sửa hương hoa, lễ vật, mâm cỗ dâng lên trước án, kính mời hương linh ……………… về thụ hưởng lễ vật.
Cúi xin hương linh phù hộ độ trì cho con cháu được bình an, mạnh khỏe, gia đình hòa thuận, mọi sự tốt lành.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
  {
    key: "chua", title: "Văn khấn lễ Phật khi đi chùa", when: "Khi đi lễ chùa (khấn ở ban Tam Bảo)",
    text: `${MO}
Đệ tử con thành tâm kính lạy Mười phương Chư Phật, Chư vị Bồ Tát, Chư Hiền Thánh Tăng.
Con kính lạy Đức Bản sư Thích Ca Mâu Ni Phật, Đức A Di Đà Phật, Đức Quán Thế Âm Bồ Tát.
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, đệ tử con thành tâm đến chùa ………………, kính dâng hương hoa, lễ vật, thắp nén tâm hương trước Tam Bảo.
Cúi xin Chư Phật, Chư Bồ Tát từ bi gia hộ cho đệ tử con cùng gia đình thân tâm an lạc, phúc thọ khang ninh, mọi sự tốt lành, sở cầu như ý.
Đệ tử con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    key: "den", title: "Văn khấn khi đi đền, phủ", when: "Khi đi lễ đền, phủ",
    text: `${MO}
${LAY}
Con kính lạy Đức Thánh / Đức Mẫu đền ………………
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, tín chủ con thành tâm đến đền, kính dâng hương hoa, lễ vật, thắp nén tâm hương trước án.
Cúi xin Đức Thánh / Đức Mẫu thương xót, gia ân phù hộ cho gia đình chúng con được bình an, mạnh khỏe, làm ăn thuận lợi, mọi sự hanh thông.
Chúng con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    key: "thantai", title: "Văn khấn Thần Tài, Thổ Địa", when: "Mùng 10 hàng tháng, hoặc sáng mỗi ngày",
    text: `${MO}
${LAY}
Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.
Con kính lạy ngài Thần Tài, ngài Thổ Địa cùng các vị Thần linh cai quản trong xứ này.
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, tín chủ con thành tâm sắm sửa hương hoa, lễ vật, dâng lên trước án.
Cúi xin các ngài phù hộ cho gia đình chúng con buôn bán hanh thông, tài lộc dồi dào, gia đạo bình an.
Chúng con lễ bạc tâm thành, cúi xin chứng giám.
${MO}`,
  },
  {
    key: "tangia", title: "Văn khấn cúng nhập trạch (về nhà mới, tân gia)", when: "Ngày về nhà mới — chọn giờ tốt",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân, Ngũ phương, Long mạch, Tài thần cùng các vị Thần linh cai quản trong xứ này.
${GIATIEN}
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, gặp tiết lành, ngày tốt, gia đình chúng con dọn đến nhà mới tại: ………………
Chúng con thành tâm sắm sửa hương hoa, lễ vật, kính cẩn dâng lên trước án, kính mời các vị Thần linh, Thổ địa, Táo quân và chư vị Tôn thần giáng lâm chứng giám.
Cúi xin cho chúng con được nhập trạch, cư ngụ tại đây; xin phù hộ cho gia đình chúng con an cư lạc nghiệp, gia đạo hưng long, người người mạnh khỏe, mọi sự hanh thông.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
  {
    key: "khaitruong", title: "Văn khấn khai trương cửa hàng", when: "Ngày khai trương — chọn giờ hoàng đạo",
    text: `${MO}
${LAY}
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Thần Tài, ngài Ông Địa cùng các vị Thần linh cai quản trong xứ này.
${TINCHU}
Hôm nay là ngày {ngayGoi} tháng {thang} năm {nam}, ngày lành tháng tốt, tín chủ con khai trương cửa hàng / công ty ………………, tại: ………………
Tín chủ con thành tâm sắm sửa hương hoa, lễ vật, kính dâng trước án, kính mời các vị Tôn thần giáng lâm chứng giám.
Cúi xin các ngài phù hộ cho cửa hàng của chúng con khai trương hồng phát, buôn bán thuận lợi, khách hàng đông vui, tài lộc dồi dào, mọi việc hanh thông.
Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.
${MO}`,
  },
  { key: "trong", title: "", when: "", text: `${MO}\n\n${MO}` },
]
export const customList = (family) => (Array.isArray(family?.vanKhanCustom) ? family.vanKhanCustom : [])
export const customById = (family, id) => customList(family).find((c) => c.id === id)

/** Chỗ trống tự điền: [mã, giải thích]. tinChu / diaChi / hoGia do gia đình nhập; còn lại tự tính theo ngày cúng. */
export const FIELDS = [
  ["tinChu", "tên người khấn (tín chủ)"],
  ["diaChi", "địa chỉ nhà"],
  ["hoGia", "dòng họ (vd. Lê)"],
  ["ngay", "ngày âm (số)"],
  ["ngayGoi", "ngày âm đọc theo lệ: mùng 1, rằm…"],
  ["thang", "tên tháng âm: Giêng, Hai… Chạp"],
  ["nam", "năm âm lịch (can chi), vd. Bính Ngọ"],
  ["namMoi", "năm mới (can chi) — dùng cho Giao thừa"],
  ["suKien", "tên sự kiện gắn với bài (vd. Giỗ ông nội)"],
]
const BLANK = "………………"

/** Cách đọc ngày âm khi khấn: 1–10 = "mùng N", 15 = "rằm", còn lại = số. */
export function ngayGoi(d) {
  return d <= 10 ? `mùng ${d}` : d === 15 ? "rằm" : String(d)
}

/** Thông tin ngày cúng (jd) để điền vào bài. info = { tinChu, diaChi, hoGia } của gia đình. */
export function contextFor(jd, info = {}, extra = {}) {
  const [d, m, y] = A.jdToDate(jd)
  const L = A.solar2lunar(d, m, y)
  return {
    tinChu: info.tinChu, diaChi: info.diaChi, hoGia: info.hoGia,
    ngay: String(L.day), ngayGoi: ngayGoi(L.day), thang: A.TEN_THANG_AM[L.month - 1] + (L.leap ? " nhuận" : ""),
    nam: A.canChiYear(L.year), namMoi: A.canChiYear(L.year + 1), ...extra,
  }
}

/** Điền chỗ trống; chỗ chưa có thông tin → "………" để người khấn tự đọc. Mã lạ giữ nguyên. */
export function fill(text, ctx = {}) {
  return String(text || "").replace(/\{(\w+)\}/g, (all, k) => {
    if (!FIELDS.some(([f]) => f === k)) return all
    const v = ctx[k]
    return v != null && String(v).trim() ? String(v).trim() : BLANK
  })
}

/** Bài của gia đình (đã sửa) hoặc bài mẫu. */
export function textOf(id, family) {
  const c = customById(family, id)
  if (c) return c.text || ""
  const own = family?.vanKhan?.[id]?.text
  return own && own.trim() ? own : baiById(id)?.text || ""
}

const jdOfLunar = (d, m, y) => {
  const s = A.lunar2solar(d, m, y)
  return s ? A.jdFromDate(s.day, s.month, s.year) : null
}
const lunarOfJd = (jd) => { const [d, m, y] = A.jdToDate(jd); return A.solar2lunar(d, m, y) }

/**
 * Những bài cần dùng quanh ngày jd: [{ id, jd: ngày cúng }]. Hiện cả hôm trước (cúng rằm / mùng 1 nhiều nhà làm từ
 * chiều hôm trước; ông Táo nhiều nhà cúng từ 22 tháng Chạp).
 */
export function vanKhanOn(jd) {
  const L = lunarOfJd(jd), N = lunarOfJd(jd + 1)
  const out = []
  const lastOfYear = !N.leap && N.month === 1 && N.day === 1 // hôm nay là ngày cuối năm (29 hoặc 30 Chạp)
  if (!L.leap && L.month === 12 && (L.day === 22 || L.day === 23)) out.push({ id: "ongtao", jd: L.day === 23 ? jd : jd + 1 })
  if (lastOfYear) out.push({ id: "tatnien", jd }, { id: "giaothua_ngoai", jd }, { id: "giaothua_trong", jd })
  if (!L.leap && L.month === 1 && L.day <= 3) out.push({ id: "mungtet", jd })
  // rằm / mùng 1 hàng tháng (không trùng các bài Tết)
  const tetDays = !L.leap && L.month === 1 && L.day === 1
  if (L.day === 15) out.push({ id: "ramthang", jd })
  else if (L.day === 14) out.push({ id: "ramthang", jd: jd + 1 })
  else if (L.day === 1 && !tetDays) out.push({ id: "ramthang", jd })
  else if (N.day === 1 && !lastOfYear) out.push({ id: "ramthang", jd: jd + 1 })
  return out
}

/** Ngày cúng gần nhất (từ jd trở đi, tối đa ~400 ngày) của một bài — để hiện "dịp tới". */
export function nextDate(id, jd) {
  const L = lunarOfJd(jd)
  if (id === "ramthang") {
    for (let i = 0; i < 40; i++) { const x = lunarOfJd(jd + i); if (x.day === 1 || x.day === 15) return jd + i }
    return null
  }
  for (const y of [L.year - 1, L.year, L.year + 1]) {
    let c = null
    if (id === "ongtao") c = jdOfLunar(23, 12, y)
    else if (id === "mungtet") { const t = jdOfLunar(1, 1, y); if (t != null) c = jd >= t && jd <= t + 2 ? jd : t }
    else { const t = jdOfLunar(1, 1, y + 1); if (t != null) c = t - 1 } // tất niên / giao thừa: ngày cuối năm
    if (c != null && c >= jd) return c
  }
  return null
}

/**
 * Đếm ngược Tết theo giờ Việt Nam. Từ 23 tháng Chạp tới hết mùng 3 Tết; ngoài khoảng đó trả về null.
 * phase: "before" (còn ≥ 1 ngày) | "giaothua" (ngày cuối năm — đếm giờ tới 0 giờ) | "tet" (mùng 1–3).
 */
export function tetCountdown(ms = Date.now()) {
  const v = new Date(ms + 7 * 3600000)
  const d = v.getUTCDate(), m = v.getUTCMonth() + 1, y = v.getUTCFullYear()
  const jd = A.jdFromDate(d, m, y)
  const L = A.solar2lunar(d, m, y)
  const tetYear = !L.leap && L.month === 12 ? L.year + 1 : L.year
  const tetJd = jdOfLunar(1, 1, tetYear)
  const start = jdOfLunar(23, 12, tetYear - 1)
  if (tetJd == null || start == null || jd < start || jd > tetJd + 2) return null
  const canChi = A.canChiYear(tetYear)
  if (jd >= tetJd) return { phase: "tet", day: jd - tetJd + 1, canChi, tetJd }
  // 0 giờ ngày Tết (giờ VN) theo mốc thời gian thật
  const [td, tm, ty] = A.jdToDate(tetJd)
  const msLeft = Date.UTC(ty, tm - 1, td) - 7 * 3600000 - ms
  if (jd === tetJd - 1) return { phase: "giaothua", days: 0, msLeft, canChi, oldCanChi: A.canChiYear(tetYear - 1), tetJd }
  return { phase: "before", days: tetJd - jd, msLeft, canChi, tetJd }
}

/** Sự kiện mà bài tự thêm gắn vào (nếu còn). */
export const linkedEvent = (family, c) => (c?.eventId ? (family?.events || []).find((e) => e.id === c.eventId) || null : null)
/** Lần tới (tính cả hôm nay) của sự kiện gắn với bài tự thêm: { jd, daysLeft } hoặc null. */
export function customNext(family, c, jd) {
  const ev = linkedEvent(family, c)
  if (!ev) return null
  const [d, m, y] = A.jdToDate(jd)
  const o = nextOccurrence(ev, { day: d, month: m, year: y })
  return o ? { jd: o.jd, daysLeft: o.jd - jd } : null
}
/** Bài tự thêm cần hiện quanh ngày jd (hôm nay hoặc ngày mai là ngày của sự kiện gắn với bài). */
export function customOn(family, jd) {
  const out = []
  for (const c of customList(family)) {
    const n = customNext(family, c, jd)
    if (n && n.daysLeft <= 1) out.push({ id: c.id, jd: n.jd })
  }
  return out
}
/** Chỗ trống riêng của một bài (tên sự kiện gắn với bài tự thêm). */
export const extraFor = (family, id) => { const ev = linkedEvent(family, customById(family, id)); return ev ? { suKien: ev.title } : {} }
/** Tên bài (mẫu hoặc tự thêm). */
export const titleOf = (family, id) => customById(family, id)?.title || baiById(id)?.title || ""
