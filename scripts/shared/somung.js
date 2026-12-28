// Bản quyền © 2026 Lê Đình Quý. Mọi quyền được bảo lưu.
// Sổ tiền mừng / phúng viếng: ghi nhà mình mừng ai bao nhiêu và ai mừng nhà mình bao nhiêu, để đến lượt thì đáp lễ
// cho phải. Hàm thuần (không DOM) — dùng cho trang Sổ mừng và kiểm thử.
// Mỗi dòng (data.soMung[]): { id, date: "YYYY-MM-DD", kind, dir: "di" | "nhan", who, occasion, amount, gift, note, by, at }
//   dir "di"   = nhà mình mừng / phúng người ta
//   dir "nhan" = người ta mừng / phúng nhà mình

export const KINDS = {
  cuoi: { label: "Đám cưới", icon: "💒", di: "Mừng cưới", nhan: "Mừng cưới nhà mình" },
  hieu: { label: "Đám hiếu", icon: "🕯️", di: "Phúng viếng", nhan: "Phúng viếng nhà mình" },
  tangia: { label: "Tân gia", icon: "🏠", di: "Mừng tân gia", nhan: "Mừng tân gia nhà mình" },
  tho: { label: "Mừng thọ", icon: "🎂", di: "Mừng thọ", nhan: "Mừng thọ nhà mình" },
  daythang: { label: "Đầy tháng / thôi nôi", icon: "👶", di: "Mừng đầy tháng", nhan: "Mừng đầy tháng nhà mình" },
  om: { label: "Thăm ốm", icon: "🏥", di: "Thăm ốm", nhan: "Thăm ốm nhà mình" },
  khac: { label: "Việc khác", icon: "🎁", di: "Mừng", nhan: "Mừng nhà mình" },
}
export const kindOf = (k) => KINDS[k] || KINDS.khac

/** Bỏ dấu, chữ thường, gọn khoảng trắng — để tìm "chu hung" ra "Chú Hùng". */
export function norm(s) {
  return String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().replace(/\s+/g, " ").trim()
}

/**
 * Đọc số tiền người dùng gõ: "500k", "500 nghìn", "1tr", "1,5 triệu", "1tr2", "500.000", "2 triệu 300".
 * Trả về số đồng (làm tròn) hoặc null nếu không đọc được.
 */
export function parseAmount(input) {
  let s = norm(input).replace(/d$|dong$|vnd$/g, "").replace(/\s+/g, " ").trim()
  if (!s) return null
  // "1tr2" / "1 trieu 2" → 1.2 triệu; "2 trieu 300" → 2.300.000
  let m = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:tr|trieu|m)\s*(\d+)?\s*(?:k|nghin|ngan)?$/)
  if (m) {
    const main = parseFloat(m[1].replace(",", ".")) * 1e6
    if (!m[2]) return Math.round(main)
    const rest = m[2].length <= 1 ? +m[2] * 1e5 : m[2].length === 2 ? +m[2] * 1e4 : +m[2] * 1e3
    return Math.round(main + rest)
  }
  m = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan|ng)$/)
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")) * 1e3)
  // "500.000" / "1,000,000" / "500000"
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return +s.replace(/[.,]/g, "")
  if (/^\d+$/.test(s)) {
    const n = +s
    // gõ "500" hay "200" thường là nghìn đồng
    return n > 0 && n < 10000 ? n * 1000 : n
  }
  return null
}

/** 1500000 → "1.500.000 đ" */
export const fmtMoney = (n) => (n == null || !isFinite(n) ? "" : `${Math.round(n).toLocaleString("de-DE")} đ`)

/** 1500000 → "1 triệu 500 nghìn" (đọc cho dễ, tránh nhầm số 0). */
export function moneyWords(n) {
  n = Math.round(+n || 0)
  if (!n) return "0 đồng"
  const ty = Math.floor(n / 1e9), tr = Math.floor((n % 1e9) / 1e6), ng = Math.floor((n % 1e6) / 1e3), d = n % 1e3
  const out = []
  if (ty) out.push(`${ty} tỷ`)
  if (tr) out.push(`${tr} triệu`)
  if (ng) out.push(`${ng} nghìn`)
  if (d) out.push(`${d} đồng`)
  return out.join(" ")
}

/** Một dòng đã làm sạch (trước khi lưu). Ném lỗi khi thiếu tên hoặc chưa có tiền / quà. */
export function cleanEntry(e) {
  const clip = (v, n) => String(v ?? "").trim().slice(0, n)
  const who = clip(e.who, 80)
  if (!who) throw new Error("Ghi tên người / nhà.")
  const amount = e.amount == null || e.amount === "" ? null : Math.round(+e.amount)
  if (amount != null && (!isFinite(amount) || amount < 0 || amount > 1e11)) throw new Error("Số tiền không hợp lệ.")
  const gift = clip(e.gift, 120)
  if (!amount && !gift) throw new Error("Ghi số tiền hoặc quà mừng.")
  const date = /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") ? e.date : new Date().toISOString().slice(0, 10)
  return {
    id: e.id || "",
    date,
    kind: KINDS[e.kind] ? e.kind : "khac",
    dir: e.dir === "nhan" ? "nhan" : "di",
    who,
    occasion: clip(e.occasion, 120),
    amount: amount || null,
    gift,
    note: clip(e.note, 300),
  }
}

/** Gom theo người / nhà (không phân biệt hoa thường, dấu). Mới nhất trước. */
export function byPerson(list) {
  const map = new Map()
  for (const e of list || []) {
    const k = norm(e.who)
    if (!k) continue
    if (!map.has(k)) map.set(k, { key: k, who: e.who, items: [], di: 0, nhan: 0, last: "" })
    const g = map.get(k)
    g.items.push(e)
    if (e.dir === "nhan") g.nhan += e.amount || 0
    else g.di += e.amount || 0
    if (e.date > g.last) { g.last = e.date; g.who = e.who } // tên viết gần nhất
  }
  for (const g of map.values()) g.items.sort((a, b) => b.date.localeCompare(a.date) || String(b.at || "").localeCompare(String(a.at || "")))
  return [...map.values()].sort((a, b) => b.last.localeCompare(a.last))
}

/** Tìm theo tên / dịp / ghi chú (bỏ dấu). */
export function search(list, q) {
  const t = norm(q)
  if (!t) return list || []
  return (list || []).filter((e) => norm(`${e.who} ${e.occasion} ${e.note} ${e.gift}`).includes(t))
}

/** Lịch sử với đúng một người (để gợi ý đáp lễ khi ghi dòng mới). */
export const historyWith = (list, who) => { const k = norm(who); return k ? (list || []).filter((e) => norm(e.who) === k).sort((a, b) => b.date.localeCompare(a.date)) : [] }

/**
 * Gợi ý đáp lễ: lần gần nhất NGƯỜI TA mừng nhà mình (dir "nhan") → nên mừng lại ít nhất bằng đó.
 * Trả về { amount, entry, repaid } (repaid = lần nhà mình đã đi lại sau đó, nếu có) hoặc null.
 */
export function suggestReturn(list, who) {
  const h = historyWith(list, who) // mới nhất trước
  const i = h.findIndex((e) => e.dir === "nhan" && e.amount)
  if (i < 0) return null
  // sau lần họ mừng, nhà mình đã đi lại chưa? (dòng "di" mới hơn)
  const repaid = h.slice(0, i).filter((e) => e.dir === "di").pop() || null
  return { amount: h[i].amount, entry: h[i], repaid }
}

/** Tổng theo năm: { di, nhan, n } */
export function totals(list, year) {
  const t = { di: 0, nhan: 0, n: 0 }
  for (const e of list || []) {
    if (year && !e.date.startsWith(String(year))) continue
    t.n++
    if (e.dir === "nhan") t.nhan += e.amount || 0
    else t.di += e.amount || 0
  }
  return t
}

/** "2025-03-12" → "12/3/2025" */
export const fmtDate = (d) => { const [y, m, dd] = String(d).split("-"); return y && m && dd ? `${+dd}/${+m}/${y}` : String(d || "") }
