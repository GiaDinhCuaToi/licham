// Bản quyền © 2026 Lê Đình Quý. Mọi quyền được bảo lưu.
// TRẠCH NHẬT — xem ngày tốt xấu theo các phép thông dụng của lịch vạn niên Việt Nam:
//   • Can Chi + Ngũ hành nạp âm của ngày; so với tuổi (năm sinh): lục xung, tương hình, tương hại, lục hợp, tam hợp,
//     nạp âm sinh / khắc.
//   • Thần trực ngày (hoàng đạo / hắc đạo) + 12 Trực — xem amlich.js (ngayHoangDao), tháng tính theo TIẾT KHÍ.
//   • Nhị thập bát tú: sao theo (chi ngày, thứ trong tuần) — chu kỳ 28 ngày, sao Giác luôn rơi vào thứ Năm
//     (đối chiếu bảng XIU của thư viện lunar-javascript, giấy phép MIT).
//   • Một số thần sát CHÍNH có quy tắc rõ ràng (không phải toàn bộ Ngọc Hạp Thông Thư): Thiên Đức, Nguyệt Đức (+ Hợp),
//     Sinh Khí, Thiên Hỷ, Dịch Mã; Thụ Tử, Nguyệt Phá (trực Phá).
//   • Ngày kỵ dân gian: Tam Nương, Nguyệt Kỵ, Dương Công Kỵ Nhật, Tứ Ly, Tứ Tuyệt.
// Chỉ để tham khảo — mỗi thầy / mỗi sách có thể khác ở chi tiết.
import * as A from "./amlich.js"

const { CAN, CHI, CON_GIAP } = A

// ---------- Ngũ hành nạp âm (60 hoa giáp, mỗi cặp 2 năm/ngày chung một nạp âm) ----------
export const NAP_AM = [
  ["Hải Trung Kim", "Kim"], ["Lô Trung Hỏa", "Hỏa"], ["Đại Lâm Mộc", "Mộc"], ["Lộ Bàng Thổ", "Thổ"], ["Kiếm Phong Kim", "Kim"],
  ["Sơn Đầu Hỏa", "Hỏa"], ["Giản Hạ Thủy", "Thủy"], ["Thành Đầu Thổ", "Thổ"], ["Bạch Lạp Kim", "Kim"], ["Dương Liễu Mộc", "Mộc"],
  ["Tuyền Trung Thủy", "Thủy"], ["Ốc Thượng Thổ", "Thổ"], ["Tích Lịch Hỏa", "Hỏa"], ["Tùng Bách Mộc", "Mộc"], ["Trường Lưu Thủy", "Thủy"],
  ["Sa Trung Kim", "Kim"], ["Sơn Hạ Hỏa", "Hỏa"], ["Bình Địa Mộc", "Mộc"], ["Bích Thượng Thổ", "Thổ"], ["Kim Bạch Kim", "Kim"],
  ["Phú Đăng Hỏa", "Hỏa"], ["Thiên Hà Thủy", "Thủy"], ["Đại Trạch Thổ", "Thổ"], ["Thoa Xuyến Kim", "Kim"], ["Tang Đố Mộc", "Mộc"],
  ["Đại Khê Thủy", "Thủy"], ["Sa Trung Thổ", "Thổ"], ["Thiên Thượng Hỏa", "Hỏa"], ["Thạch Lựu Mộc", "Mộc"], ["Đại Hải Thủy", "Thủy"],
]
/** Vị trí trong 60 hoa giáp (0 = Giáp Tý). */
export const giapTyDay = (jd) => (jd + 49) % 60
export const giapTyYear = (y) => (((y - 4) % 60) + 60) % 60
export const napAm = (idx60) => NAP_AM[Math.floor(idx60 / 2)]
export const canChiOf60 = (i) => `${CAN[i % 10]} ${CHI[i % 12]}`

const SINH = { Mộc: "Hỏa", Hỏa: "Thổ", Thổ: "Kim", Kim: "Thủy", Thủy: "Mộc" }
const KHAC = { Mộc: "Thổ", Thổ: "Thủy", Thủy: "Hỏa", Hỏa: "Kim", Kim: "Mộc" }
/** Quan hệ ngũ hành a → b: "sinh" (a sinh b), "được sinh", "khắc" (a khắc b), "bị khắc", "hòa". */
export function nguHanh(a, b) {
  if (a === b) return "hòa"
  if (SINH[a] === b) return "sinh"
  if (SINH[b] === a) return "được sinh"
  if (KHAC[a] === b) return "khắc"
  return "bị khắc"
}

// ---------- Nhị thập bát tú ----------
// [tên, tốt?]  thứ tự vòng 28 sao: Giác, Cang, Đê, Phòng, …
export const TU = [
  ["Giác Mộc Giao", 1], ["Cang Kim Long", 0], ["Đê Thổ Lạc", 0], ["Phòng Nhật Thố", 1], ["Tâm Nguyệt Hồ", 0], ["Vĩ Hỏa Hổ", 1], ["Cơ Thủy Báo", 1],
  ["Đẩu Mộc Giải", 1], ["Ngưu Kim Ngưu", 0], ["Nữ Thổ Bức", 0], ["Hư Nhật Thử", 0], ["Nguy Nguyệt Yến", 0], ["Thất Hỏa Trư", 1], ["Bích Thủy Du", 1],
  ["Khuê Mộc Lang", 0], ["Lâu Kim Cẩu", 1], ["Vị Thổ Trĩ", 1], ["Mão Nhật Kê", 0], ["Tất Nguyệt Ô", 1], ["Chủy Hỏa Hầu", 0], ["Sâm Thủy Viên", 1],
  ["Tỉnh Mộc Hãn", 1], ["Quỷ Kim Dương", 0], ["Liễu Thổ Chương", 0], ["Tinh Nhật Mã", 0], ["Trương Nguyệt Lộc", 1], ["Dực Hỏa Xà", 0], ["Chẩn Thủy Dẫn", 1],
]
// Ngày Dần/Ngọ/Tuất + thứ Năm = sao Giác (bảng XIU): từ đó mỗi ngày tiến một sao.
const TU_ANCHOR = (() => {
  // tìm một jd là thứ Năm và chi ngày thuộc nhóm Dần-Ngọ-Tuất (chi % 4 === 2)
  for (let jd = 2451545; ; jd++) if ((jd + 1) % 7 === 4 && ((jd + 1) % 12) % 4 === 2) return jd
})()
export function nhiThapBatTu(jd) {
  const [ten, tot] = TU[(((jd - TU_ANCHOR) % 28) + 28) % 28]
  return { ten, tot: !!tot }
}

// ---------- quan hệ địa chi ----------
const LUC_HOP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]]
const TAM_HOP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]]
const HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]]
const HINH = [[0, 3], [2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7]]
const TU_HINH = [4, 6, 9, 11]
const pairIn = (list, a, b) => list.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
/** Quan hệ giữa chi ngày và chi tuổi. */
export function chiQuanHe(dayChi, tuoiChi) {
  if ((dayChi + 6) % 12 === tuoiChi) return { k: "xung", label: "Lục xung", tot: -2 }
  if (pairIn(LUC_HOP, dayChi, tuoiChi)) return { k: "luchop", label: "Lục hợp", tot: 1 }
  if (dayChi !== tuoiChi && TAM_HOP.some((g) => g.includes(dayChi) && g.includes(tuoiChi))) return { k: "tamhop", label: "Tam hợp", tot: 1 }
  if (pairIn(HINH, dayChi, tuoiChi) || (dayChi === tuoiChi && TU_HINH.includes(dayChi))) return { k: "hinh", label: "Tương hình", tot: -1 }
  if (pairIn(HAI, dayChi, tuoiChi)) return { k: "hai", label: "Tương hại", tot: -1 }
  return null
}

// ---------- thần sát (theo chi tháng tiết khí mc; ngày: can dg, chi dc) ----------
const THIEN_DUC = { 2: ["can", 3], 3: ["chi", 8], 4: ["can", 8], 5: ["can", 7], 6: ["chi", 11], 7: ["can", 0], 8: ["can", 9], 9: ["chi", 2], 10: ["can", 2], 11: ["can", 1], 0: ["chi", 5], 1: ["can", 6] }
const CAN_HOP = (c) => (c + 5) % 10 // Giáp–Kỷ, Ất–Canh, Bính–Tân, Đinh–Nhâm, Mậu–Quý
const CHI_HOP = (c) => LUC_HOP.find((p) => p.includes(c)).find((x) => x !== c)
const NGUYET_DUC = (mc) => [8, 0, 4].includes(mc) ? 8 : [2, 6, 10].includes(mc) ? 2 : [11, 3, 7].includes(mc) ? 0 : 6 // can: Nhâm, Bính, Giáp, Canh
const DICH_MA = (mc) => [2, 6, 10].includes(mc) ? 8 : [8, 0, 4].includes(mc) ? 2 : [5, 9, 1].includes(mc) ? 11 : 5
// tháng thứ n theo tiết (Dần = 1 … Sửu = 12)
const thangSo = (mc) => ((mc - 2 + 12) % 12) + 1
const THU_TU = [10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9] // chi ngày Thụ Tử của tháng 1..12

export function thanSat(jd) {
  const mc = A.chiThangXem(jd)
  const n = thangSo(mc)
  const dg = (jd + 9) % 10
  const dc = (jd + 1) % 12
  const tot = [], xau = []
  const [tk, tv] = THIEN_DUC[mc]
  if ((tk === "can" ? dg : dc) === tv) tot.push("Thiên Đức")
  if ((tk === "can" ? dg : dc) === (tk === "can" ? CAN_HOP(tv) : CHI_HOP(tv))) tot.push("Thiên Đức Hợp")
  const nd = NGUYET_DUC(mc)
  if (dg === nd) tot.push("Nguyệt Đức")
  if (dg === CAN_HOP(nd)) tot.push("Nguyệt Đức Hợp")
  if (dc === (n - 1) % 12) tot.push("Sinh Khí")
  if (dc === (n + 9) % 12) tot.push("Thiên Hỷ")
  if (dc === DICH_MA(mc)) tot.push("Dịch Mã")
  if (dc === THU_TU[n - 1]) xau.push("Thụ Tử")
  if ((mc + 6) % 12 === dc) xau.push("Nguyệt Phá")
  return { tot, xau }
}

// ---------- ngày kỵ dân gian (theo ngày âm lịch / tiết khí) ----------
const DUONG_CONG = { 1: [13], 2: [11], 3: [9], 4: [7], 5: [5], 6: [3], 7: [8, 29], 8: [27], 9: [25], 10: [23], 11: [21], 12: [19] }
export function ngayKy(jd) {
  const [d, m, y] = A.jdToDate(jd)
  const l = A.solar2lunar(d, m, y)
  const out = []
  if ([3, 7, 13, 18, 22, 27].includes(l.day)) out.push("Tam Nương")
  if ([5, 14, 23].includes(l.day)) out.push("Nguyệt Kỵ")
  if (!l.leap && DUONG_CONG[l.month]?.includes(l.day)) out.push("Dương Công Kỵ")
  // ngày ngay TRƯỚC Xuân phân(0), Hạ chí(6), Thu phân(12), Đông chí(18) = Tứ Ly; trước Lập xuân(21), Lập hạ(3), Lập thu(9), Lập đông(15) = Tứ Tuyệt
  const next = A.solarTermIndex(jd + 1)
  if (next !== A.solarTermIndex(jd)) {
    if ([0, 6, 12, 18].includes(next)) out.push("Tứ Ly")
    if ([21, 3, 9, 15].includes(next)) out.push("Tứ Tuyệt")
  }
  return out
}

// ---------- tuổi người xem (lưu trên máy) ----------
const TUOI_KEY = "licham.namsinh"
export function namSinh() {
  try { const y = Number(localStorage.getItem(TUOI_KEY)); return y >= 1900 && y <= 2100 ? y : null } catch { return null }
}
export function setNamSinh(y) {
  try { y ? localStorage.setItem(TUOI_KEY, String(y)) : localStorage.removeItem(TUOI_KEY) } catch {}
}
export function tuoiInfo(y) {
  const i = giapTyYear(y)
  const [na, hanh] = napAm(i)
  return { y, canChi: canChiOf60(i), chi: i % 12, giap: CON_GIAP[i % 12], napAm: na, hanh }
}

/** Mọi thông tin xem ngày của jd (kèm so tuổi nếu có năm sinh). */
export function xemNgay(jd, nam = null) {
  const hd = A.ngayHoangDao(jd)
  const g = giapTyDay(jd)
  const [na, hanh] = napAm(g)
  const info = { jd, ...hd, canChi: canChiOf60(g), napAm: na, hanh, tu: nhiThapBatTu(jd), sat: thanSat(jd), ky: ngayKy(jd) }
  if (nam) {
    const t = tuoiInfo(nam)
    info.tuoi = { ...t, chiQH: chiQuanHe((jd + 1) % 12, t.chi), hanhQH: nguHanh(hanh, t.hanh) }
  }
  return info
}

// ---------- so hai cách tính tháng (tiết khí / tháng âm lịch) ----------
/**
 * Xem ngày theo CẢ HAI cách tính tháng. `khac` = danh sách chỗ khác nhau (rỗng = hai cách cho cùng kết quả).
 * `cur` = theo cách đang chọn, `other` = theo cách kia.
 */
export function soSanhCachTinh(jd, nam = null) {
  const om = A.otherMonthMode()
  const cur = xemNgay(jd, nam)
  const other = A.withMonthMode(om, () => xemNgay(jd, nam))
  const khac = []
  if (cur.good !== other.good) khac.push("hoàng đạo / hắc đạo")
  else if (cur.than !== other.than) khac.push("thần trực ngày")
  if (cur.truc !== other.truc) khac.push("trực")
  const key = (x) => [...x.sat.tot].sort().join() + "|" + [...x.sat.xau].sort().join()
  if (key(cur) !== key(other)) khac.push("sao tốt / xấu")
  return { cur, other, khac, curMode: A.monthMode(), otherMode: om }
}
/** Chấm điểm theo cách tính tháng còn lại (để báo "theo cách kia thì…"). */
export function chamDiemCachKia(jd, viec = "chung", nam = null) {
  return A.withMonthMode(A.otherMonthMode(), () => chamDiem(jd, viec, nam))
}

// ---------- chọn ngày theo việc ----------
export const VIEC = {
  chung: { label: "Việc chung", truc: ["Trừ", "Định", "Thành", "Khai", "Mãn"], sao: [] },
  cuoi: { label: "Cưới hỏi", truc: ["Thành", "Định", "Khai"], sao: ["Thiên Hỷ", "Thiên Đức", "Nguyệt Đức"] },
  khaitruong: { label: "Khai trương, ký kết", truc: ["Khai", "Mãn", "Thành", "Định"], sao: ["Thiên Đức", "Nguyệt Đức", "Sinh Khí"] },
  dongtho: { label: "Động thổ, làm nhà", truc: ["Thành", "Khai", "Định"], sao: ["Sinh Khí", "Thiên Đức", "Nguyệt Đức"] },
  xuathanh: { label: "Xuất hành, đi xa", truc: ["Kiến", "Khai", "Thành", "Định", "Trừ"], sao: ["Dịch Mã", "Thiên Đức"] },
  nhapTrach: { label: "Nhập trạch (về nhà mới)", truc: ["Thành", "Khai", "Định", "Mãn"], sao: ["Sinh Khí", "Thiên Đức", "Nguyệt Đức"] },
}
const KY_LOAI = ["Tam Nương", "Nguyệt Kỵ", "Dương Công Kỵ", "Tứ Ly", "Tứ Tuyệt"]

/** Chấm điểm 1 ngày cho việc `viec`. Trả về { loai: [lý do bỏ], diem, tot: [lý do], xau: [lý do] }. */
export function chamDiem(jd, viec = "chung", nam = null) {
  const v = VIEC[viec] || VIEC.chung
  const x = xemNgay(jd, nam)
  const loai = [...x.ky.filter((k) => KY_LOAI.includes(k)), ...x.sat.xau.filter((s) => s === "Thụ Tử")]
  // Việc hệ trọng: ngày phải là hoàng đạo hoặc có trực hợp việc (không để nhiều sao nhỏ "gánh" một ngày hắc đạo, trực không hợp).
  if (viec !== "chung" && !x.good && !v.truc.includes(x.truc)) loai.push("Hắc đạo, trực không hợp việc")
  if (x.truc === "Phá") loai.push("Trực Phá")
  if (x.tuoi?.chiQH?.k === "xung") loai.push(`Xung tuổi ${x.tuoi.giap}`)
  // bang = từng dòng cộng/trừ điểm [điểm, tên, giải thích] → trang hiện "Tính thế nào?" để người dùng đối chiếu.
  const tot = [], xau = [], bang = []
  let diem = 0
  const add = (d, ten, why, list) => { diem += d; bang.push([d, ten, why]); list?.push(ten) }
  if (x.good) add(2, `Hoàng đạo (${x.than})`, `thần ${x.than} trực ngày là thần hoàng đạo`, tot)
  else add(-1, `Hắc đạo (${x.than})`, `thần ${x.than} trực ngày là thần hắc đạo`, xau)
  if (v.truc.includes(x.truc)) add(2, `Trực ${x.truc}`, `trực hợp việc ${v.label.toLowerCase()} (${v.truc.join(", ")})`, tot)
  else if (["Nguy", "Bế"].includes(x.truc)) add(-2, `Trực ${x.truc}`, "trực Nguy / Bế không nên làm việc lớn", xau)
  else add(0, `Trực ${x.truc}`, `không nằm trong các trực hợp việc (${v.truc.join(", ")})`)
  const tu = `Sao ${x.tu.ten.split(" ")[0]}`
  if (x.tu.tot) add(1, tu, `sao ${x.tu.ten} (Nhị thập bát tú) là sao tốt`, tot)
  else add(0, tu, `sao ${x.tu.ten} (Nhị thập bát tú) là sao xấu — ghi để biết, không trừ điểm`, xau)
  for (const s of x.sat.tot) {
    const hop = v.sao.includes(s)
    add(hop ? 2 : 1, s, hop ? `sao tốt, đặc biệt hợp việc ${v.label.toLowerCase()} (tính gấp đôi)` : "sao tốt", tot)
  }
  if (x.tuoi) {
    const q = x.tuoi.chiQH
    const g = `chi ngày ${x.canChi.split(" ")[1]} – tuổi ${x.tuoi.canChi}`
    if (q && q.tot > 0) add(1, `${q.label} với tuổi ${x.tuoi.giap}`, g, tot)
    if (q && q.tot === -1) add(-1, `${q.label} với tuổi ${x.tuoi.giap}`, g, xau)
    if (x.tuoi.hanhQH === "sinh") add(1, `Ngày ${x.hanh} sinh mệnh ${x.tuoi.hanh}`, `nạp âm ngày ${x.napAm} sinh mệnh ${x.tuoi.napAm}`, tot)
    if (x.tuoi.hanhQH === "khắc") add(-1, `Ngày ${x.hanh} khắc mệnh ${x.tuoi.hanh}`, `nạp âm ngày ${x.napAm} khắc mệnh ${x.tuoi.napAm}`, xau)
  }
  return { jd, x, loai, diem, tot, xau, bang }
}

/** Các phép loại ngày (để trang giải thích "đã kiểm, không phạm"). */
export const LUAT_LOAI = [
  ["Tam Nương", "ngày âm 3, 7, 13, 18, 22, 27"],
  ["Nguyệt Kỵ", "ngày âm 5, 14, 23"],
  ["Dương Công Kỵ", "tháng 1: 13 · 2: 11 · 3: 9 · 4: 7 · 5: 5 · 6: 3 · 7: 8 và 29 · 8: 27 · 9: 25 · 10: 23 · 11: 21 · 12: 19 (âm lịch)"],
  ["Tứ Ly", "ngày ngay trước Xuân phân, Hạ chí, Thu phân, Đông chí"],
  ["Tứ Tuyệt", "ngày ngay trước Lập xuân, Lập hạ, Lập thu, Lập đông"],
  ["Thụ Tử", "theo chi ngày và chi tháng (tháng Dần: ngày Tuất, Mão: Thìn, Thìn: Hợi, Tỵ: Tỵ, Ngọ: Tý, Mùi: Ngọ, Thân: Sửu, Dậu: Mùi, Tuất: Dần, Hợi: Thân, Tý: Mão, Sửu: Dậu)"],
  ["Trực Phá", "ngày có chi xung với chi tháng (Nguyệt Phá)"],
  ["Xung tuổi", "chi ngày lục xung với chi năm sinh (khi có nhập năm sinh)"],
  ["Hắc đạo + trực không hợp", "với việc hệ trọng (không phải \"Việc chung\"): ngày phải là hoàng đạo hoặc có trực hợp việc"],
]

/** Các ngày tốt nhất trong [fromJd, fromJd + days) cho việc `viec`, đã loại ngày kỵ, sắp theo điểm. */
export function timNgayTot(fromJd, days = 60, viec = "chung", nam = null, limit = 10) {
  const out = []
  for (let jd = fromJd; jd < fromJd + days; jd++) {
    const r = chamDiem(jd, viec, nam)
    if (!r.loai.length && r.diem >= 4) out.push(r)
  }
  return out.sort((a, b) => b.diem - a.diem || a.jd - b.jd).slice(0, limit).sort((a, b) => a.jd - b.jd)
}

/** Ý nghĩa 12 trực (theo lệ thường). */
export const TRUC_Y = {
  Kiến: "khởi đầu, dựng lên — hợp xuất hành, nhậm chức; kiêng động thổ",
  Trừ: "trừ bỏ cái cũ — hợp dọn dẹp, chữa bệnh, cắt tóc",
  Mãn: "đầy đủ — hợp cầu tài, mở hàng, cúng lễ",
  Bình: "bằng phẳng — việc thường ngày, sửa sang",
  Định: "yên ổn, chắc chắn — hợp cưới hỏi, ký kết, nhập trạch",
  Chấp: "giữ lấy — hợp sửa nhà, trồng cây; ít hợp xuất hành",
  Phá: "phá vỡ — chỉ hợp phá dỡ; kiêng việc lớn (trang tự loại)",
  Nguy: "nguy hiểm — kiêng việc hệ trọng, đi xa, leo cao",
  Thành: "thành tựu — tốt cho hầu hết mọi việc",
  Thu: "thu về — hợp thu nợ, nhập kho; kiêng khai trương, an táng",
  Khai: "mở ra — hợp khai trương, nhập học, cưới hỏi, động thổ",
  Bế: "đóng lại — kiêng hầu hết việc; chỉ hợp lấp hố, đắp đê",
}
