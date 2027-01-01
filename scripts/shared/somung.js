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

/**
 * Hiểu một câu đọc to (nhận giọng) để ghi sổ: "cô Hùng mừng 200 nghìn", "bác Tư phúng 1 triệu rưỡi",
 * "mừng cưới chú Nam hai trăm nghìn", "nhà mình mừng tân gia anh Bình 500k".
 * Trả về { who, amount, kind, dir } — phần nào không nghe ra thì null.
 */
const NUMW = { "không": 0, "một": 1, "mốt": 1, "hai": 2, "ba": 3, "bốn": 4, "tư": 4, "năm": 5, "lăm": 5, "nhăm": 5, "sáu": 6, "bảy": 7, "bẩy": 7, "tám": 8, "chín": 9 }
// từ xưng hô: chữ số đứng ngay sau ("chú Tư", "ông Ba") là tên người
const TITLES = new Set(["ông", "bà", "bác", "chú", "cô", "o", "dì", "cậu", "mợ", "thím", "anh", "chị", "em", "con", "cháu", "út"])
const UNIT1K = new Set(["k", "nghìn", "ngàn", "nghin", "ngan", "ng"]), UNIT1M = new Set(["triệu", "tr", "trieu", "củ", "m"])
const FILLER = new Set(["thì", "à", "ừ", "ờ", "dạ", "vâng", "ừm", "này", "mừng", "phúng", "viếng", "cho", "được", "gửi", "đi", "tiền", "đồng", "đ", "vnđ", "là", "với", "thì", "ạ", "nhé", "và", "ghi", "sổ"])
const KIND_WORDS = [
  [/đám cưới|cưới|hỏi vợ|lấy vợ|lấy chồng/, "cuoi"], [/đám hiếu|đám ma|ma chay|tang|phúng|viếng/, "hieu"], [/tân gia|nhà mới|lên nhà/, "tangia"],
  [/mừng thọ|thượng thọ|\bthọ\b/, "tho"], [/đầy tháng|thôi nôi|đầy năm/, "daythang"], [/thăm ốm|ốm|nằm viện|bệnh viện/, "om"],
]
export function parseSpoken(text) {
  const orig = String(text || "").normalize("NFC").replace(/[!?;:"“”]/g, " ")
  const raw = orig.toLowerCase()
  let kind = null
  for (const [re, k] of KIND_WORDS) if (re.test(raw)) { kind = k; break }
  let dir = null
  if (/(người ta|họ) mừng nhà mình|mừng nhà mình|phúng nhà mình|cho nhà mình|nhà mình nhận/.test(raw)) dir = "nhan"
  else if (/nhà mình (đi )?(mừng|phúng|viếng)|mình đi (mừng|phúng)|đi mừng|đi phúng/.test(raw)) dir = "di"
  // tách "200k" → "200 k", "1tr5" → "1 tr 5"
  const split = (x) => x.replace(/(\d)(\p{L})/gu, "$1 $2").replace(/(\p{L})(\d)/gu, "$1 $2").replace(/,(?!\d)/g, " ").split(/\s+/).filter(Boolean)
  const toks = split(raw), toksO = split(orig) // cùng cách tách → cùng vị trí; toksO giữ chữ hoa của tên
  const isNum = (w) => /^\d+([.,]\d+)*$/.test(w)
  const isPart = (w, i) => isNum(w) || UNIT1K.has(w) || UNIT1M.has(w) || ["trăm", "mươi", "mười", "linh", "lẻ", "rưỡi", "rưởi", "đồng", "đ"].includes(w) ||
    // chữ số đứng ngay trước một chữ số khác ("Bảy hai trăm") là tên người, không phải tiền
    (w in NUMW && !(toks[i + 1] in NUMW) && !TITLES.has(toks[i - 1]) && (w !== "năm" || [toks[i - 1], toks[i + 1]].some((x) => x && (isNum(x) || x in NUMW || ["trăm", "mươi", "mười", "nghìn", "ngàn", "triệu", "k", "rưỡi"].includes(x)))))
  // các đoạn liền nhau toàn chữ/số chỉ tiền → tính giá trị; lấy đoạn cuối có giá trị
  const runs = []
  for (let i = 0; i < toks.length; i++) {
    if (!isPart(toks[i], i) || ["đồng", "đ", "linh", "lẻ", "rưỡi", "rưởi"].includes(toks[i])) continue
    let j = i
    while (j + 1 < toks.length && isPart(toks[j + 1], j + 1)) j++
    const v = evalMoney(toks.slice(i, j + 1))
    if (v) runs.push({ i, j, v })
    i = j
  }
  const run = runs.filter((r) => r.v >= 1000).pop() || null
  const amount = run ? run.v : null
  // tên: phần trước số tiền (không có thì phần sau), bỏ chữ đệm và chữ chỉ việc
  const clean = (a, b) => {
    // đánh dấu các chữ cần bỏ (chữ đệm, chữ chỉ việc, "nhà mình"…) trên bản chữ thường, giữ chữ hoa ở bản gốc
    const low = toks.slice(a, b), keep = low.map(() => true)
    const joined = low.join(" ")
    const drop = (re) => { for (const m of joined.matchAll(new RegExp(re.source, "g"))) { let pos = 0; low.forEach((w, k) => { const st = pos; pos += w.length + 1; if (st >= m.index && st < m.index + m[0].length) keep[k] = false }) } }
    for (const [re] of KIND_WORDS) drop(re)
    drop(/\b(người ta|họ|nhà mình)\b/)
    const w = toksO.slice(a, b).filter((x, k) => keep[k] && !FILLER.has(low[k]) && low[k] !== "mình" && !/^[.,]+$/.test(x))
    return w.join(" ").replace(/^[,.\s]+|[,.\s]+$/g, "")
  }
  // phần trước tiền; nếu có "mừng/phúng/viếng" mà bên trái chỉ là "nhà mình…" (mình là người mừng) → tên ở bên phải động từ
  const end = run ? run.i : toks.length
  let who = ""
  const vi = toks.slice(0, end).findIndex((w) => ["mừng", "phúng", "viếng"].includes(w))
  if (vi >= 0) {
    const left = toks.slice(0, vi).join(" ")
    const weGive = /\b(nhà mình|mình|nhà tôi|tôi|con|cháu|em)\b/.test(left) && !/\b(người ta|họ)\b/.test(left)
    const L = clean(0, vi), R = clean(vi + 1, end)
    who = weGive && R ? R : L && !weGive ? L : R || L
    // thứ tự chữ: "Bác Ba mừng …" = người ta mừng mình; "Mừng bác Ba …" / "nhà mình mừng bác Ba …" = mình mừng người
    if (!dir) dir = weGive && R ? "di" : L && !weGive ? "nhan" : R ? "di" : null
  } else who = clean(0, end)
  if (!who && run) who = clean(run.j + 1, toks.length)
  // bỏ đại từ người nói còn sót ở đầu ("con", "cháu" đứng trước tên người khác)
  who = who.replace(/^(con|cháu|em|tôi)\s+(?=(nhà|bác|chú|cô|o|dì|cậu|mợ|thím|anh|chị|ông|bà|em)(\s|$))/i, "")
  who = who ? who.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : null
  if (who && /^(Nhà|Bác|Chú|Cô|O|Dì|Cậu|Mợ|Thím|Anh|Chị|Ông|Bà|Em)(?=\s|$)/.test(who)) {
    // giữ chữ thường cho từ xưng hô ở giữa: "Nhà Bác Hùng" → "Nhà bác Hùng"
    who = who.replace(/(?<=\S )(Bác|Chú|Cô|O|Dì|Cậu|Mợ|Thím|Anh|Chị|Ông|Bà|Em)(?= )/g, (m) => m.toLowerCase())
  }
  return { who, amount, kind, dir }
}
function evalMoney(ws) {
  let total = 0, seg = 0, pend = 0, scale = 0, lastTram = false, any = false
  for (const w of ws) {
    if (/^\d+([.,]\d+)*$/.test(w)) {
      const n = /^\d{1,3}([.,]\d{3})+$/.test(w) ? +w.replace(/[.,]/g, "") : parseFloat(w.replace(",", "."))
      seg += pend; pend = n; any = true; lastTram = false
    } else if (w in NUMW) { if (pend >= 10) { seg += pend; pend = 0 } pend = pend * 0 + NUMW[w]; any = true; lastTram = false }
    else if (w === "mười") { seg += 10 + pend * 0; pend = 0; any = true }
    else if (w === "mươi") { seg += (pend || 1) * 10; pend = 0 }
    else if (w === "trăm") { seg += (pend || 1) * 100; pend = 0; lastTram = true }
    else if (UNIT1K.has(w)) { total += (seg + pend || 1) * 1e3; seg = pend = 0; scale = 1e3; lastTram = false }
    else if (UNIT1M.has(w)) { total += (seg + pend || 1) * 1e6; seg = pend = 0; scale = 1e6; lastTram = false }
    else if (w === "rưỡi" || w === "rưởi") { if (lastTram) seg += 50; else if (scale) total += scale / 2 }
  }
  if (!any) return 0
  const rest = seg + pend
  if (rest) {
    if (scale === 1e6) total += rest < 10 ? rest * 1e5 : rest < 100 ? rest * 1e4 : rest * 1e3
    else if (scale === 1e3) total += rest
    else total = rest > 0 && rest < 10000 ? rest * 1000 : rest
  }
  return Math.round(total)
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
