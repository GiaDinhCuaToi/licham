// Bản quyền © 2026 Lê Đình Quý. Mọi quyền được bảo lưu.
// Lấy mục "Tin cảnh báo thiên tai" trên cổng Cục Khí tượng Thủy văn (kttv.gov.vn, dự phòng thoitietvietnam.gov.vn)
// rồi ghi data/kttv-alerts.json (thông tin CÔNG KHAI, không mã hóa) để TV / trang đọc.
// nchmf.gov.vn chặn máy ở nước ngoài (máy GitHub ở Mỹ) nên dùng cổng của Cục.
// Cổng không có API: đọc từ HTML. Trang đổi giao diện → không đọc được tin nào → GIỮ file cũ, báo cảnh báo trong log.
// Chạy thử không cần mạng: KTTV_HTML=trang.html node scripts/kttv-alerts.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises"

const OUT = "data/kttv-alerts.json"
const PAGES = ["https://kttv.gov.vn/kttv/", "https://www.thoitietvietnam.gov.vn/kttv/"]
const UA = "licham-family-calendar/1.0 (+https://github.com/GiaDinhCuaToi/licham)"

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim()

/** HTML trang chủ → [{title, url, at}] của khối "Tin cảnh báo thiên tai". */
export function parseAlerts(html) {
  html = html.normalize("NFC") // trang dùng dấu tổ hợp (a + ̉) lẫn dựng sẵn
  const i = html.search(/<h4>\s*Tin cảnh báo thiên tai\s*<\/h4>/i)
  if (i < 0) return []
  let block = html.slice(i, i + 60000)
  const end = block.search(/<script|<h[1-4]>(?!\s*Tin cảnh báo thiên tai)/i)
  if (end > 0) block = block.slice(0, end)
  const out = []
  const re = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<label>\s*\((\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::\d{2})?\)\s*<\/label>/gi
  let m
  while ((m = re.exec(block))) {
    const [, url, title, d, mo, y, h, mi] = m
    const t = decode(title.replace(/<[^>]+>/g, " "))
    if (!t || !/^https?:\/\//.test(url)) continue
    const at = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${mi}:00+07:00`
    if (!out.some((x) => x.url === url)) out.push({ title: t, url, at })
  }
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20)
}

/** HTML trang một tin → { text, pdf }: lời tin (rút gọn) và link bản tin PDF.
 *  Điện thoại mở trang tin của kttv.gov.vn bị chuyển sang trang chủ di động (nchmf.gov.vn, hay trắng trang)
 *  nên app hiện lời tin ngay trong app, kèm link PDF (file, không bị chuyển hướng). */
export function parseArticle(html) {
  html = html.normalize("NFC")
  const i = html.indexOf('class="text-content-news"')
  if (i < 0) return {}
  let b = html.slice(i, i + 40000)
  const pdf = (b.match(/href="(https?:\/\/[^"]+\.pdf)"/i) || [])[1]
  const end = b.search(/<!-+\s*POP UP|Chi tiết tin|<iframe/i)
  if (end > 0) b = b.slice(0, end)
  const text = b.replace(/^[^>]*>/, "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/p>|<\/li>|<\/div>/gi, "\n").replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, "")
    .split("\n").map((l) => decode(l)).filter((l) => l && l !== "•").join("\n")
  return { text: text.length > 1500 ? text.slice(0, 1500).replace(/\s+\S*$/, "") + " …" : text, pdf: pdf ? pdf.replace(/([^:])\/\/+/g, "$1/") : undefined }
}

async function fetchPage(url) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 45000)
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "vi" }, signal: ctl.signal, redirect: "follow" })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.text()
  } finally { clearTimeout(timer) }
}

async function main() {
  let items = [], page = ""
  if (process.env.KTTV_HTML) { items = parseAlerts(await readFile(process.env.KTTV_HTML, "utf8")); page = PAGES[0] }
  else {
    for (const u of PAGES) {
      try {
        items = parseAlerts(await fetchPage(u))
        page = u
        if (items.length) break
        console.log(`::warning::${u}: không đọc được tin cảnh báo nào (trang đổi giao diện?)`)
      } catch (e) { console.log(`::warning::${u}: ${e.message}`) }
    }
  }
  if (!items.length) { console.log("Không lấy được tin — giữ nguyên file cũ."); return }
  let old = null
  try { old = JSON.parse(await readFile(OUT, "utf8")) } catch {}
  // Lời tin: dùng lại bản đã lấy; tin mới thì tải trang tin (tối đa 8 tin mỗi lần, lỗi thì bỏ qua — app vẫn còn link)
  let fetched = 0
  for (const it of items) {
    const o = old?.items?.find((x) => x.url === it.url)
    if (o?.text) { it.text = o.text; if (o.pdf) it.pdf = o.pdf; continue }
    if (process.env.KTTV_HTML || fetched >= 8) continue
    fetched++
    try { Object.assign(it, JSON.parse(JSON.stringify(parseArticle(await fetchPage(it.url))))) }
    catch (e) { console.log(`::warning::${it.url}: ${e.message}`) }
  }
  if (old && JSON.stringify(old.items) === JSON.stringify(items)) { console.log(`Không có tin mới (${items.length} tin).`); return }
  await mkdir("data", { recursive: true })
  await writeFile(OUT, JSON.stringify({ source: "Cục Khí tượng Thủy văn (kttv.gov.vn)", page, updated: new Date().toISOString(), items }, null, 1) + "\n")
  console.log(`Đã ghi ${items.length} tin, mới nhất: ${items[0].at} ${items[0].title}`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
