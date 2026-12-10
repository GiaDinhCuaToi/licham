// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Service worker: nhận thông báo đẩy (Web Push) và mở trang khi bấm vào thông báo.
// Nội dung thông báo được mã hóa đầu-cuối theo chuẩn Web Push — dịch vụ đẩy của Google/Apple/Mozilla
// chỉ chuyển tiếp, không đọc được.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()))

// Mở trang (điều hướng): luôn lấy bản mới từ mạng; mất mạng thì dùng bản giao diện đã lưu trên máy (để xem lịch
// khi mất mạng — dữ liệu gia đình đã mã hóa do trang tự lưu, xem store.js readCachedJson). Chưa từng lưu thì hiện
// trang báo nhẹ nhàng. (Chrome trên Android cũng cần service worker có xử lý tải trang thì mới cho hiện nút "Cài ứng dụng".)
// File trong assets/ có mã băm trong tên (không bao giờ đổi nội dung) → lấy từ bộ nhớ trước; file khác lấy mạng trước.
const APP = "licham-app-v1"
const SHELL = new URL("./", self.registration.scope).href
const OFFLINE = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lịch Âm — mất mạng</title><body style="font-family:system-ui,sans-serif;background:#faf6ef;color:#3b2a20;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
<div><div style="font-size:48px">📶</div><h2>Chưa có kết nối mạng</h2><p>Máy này chưa lưu sẵn lịch để xem khi mất mạng.<br>Đăng nhập một lần khi có mạng, lần sau mất mạng vẫn xem được.</p>
<button onclick="location.reload()" style="font-size:16px;padding:10px 22px;border:0;border-radius:12px;background:#b3261e;color:#fff">Thử lại</button></div></body></html>`

// Chỉ lưu khi trang đã báo "máy này đã đăng nhập" (cờ do store.js setOfflineAllowed đặt; đăng xuất hết thì xoá cờ
// và cả bộ nhớ) — người lạ có link mở trang thì máy họ không giữ lại gì.
async function offlineAllowed() {
  try { return !!(await (await caches.open("licham-flags")).match("./__offline-ok")) } catch { return false }
}

/** Lưu giao diện mới + các file assets nó dùng; xoá file assets cũ không còn dùng. */
async function saveShell(res) {
  const c = await caches.open(APP)
  const html = await res.clone().text()
  await c.put(SHELL, res)
  const want = new Set([...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map((m) => new URL(m[1], SHELL).href))
  for (const u of want) if (!(await c.match(u))) { try { const r = await fetch(u); if (r.ok) await c.put(u, r) } catch {} }
  for (const k of await c.keys()) if (k.url.includes("/assets/") && !want.has(k.url) && (await c.keys()).length > 40) await c.delete(k)
}

self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET") return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (req.mode === "navigate") {
    // Có bản lưu thì chỉ chờ mạng 4 giây (4G có sóng mà không có mạng hay treo rất lâu → màn hình trống),
    // quá thì mở bản lưu; bản mới vẫn tải tiếp ở nền để lần sau dùng.
    event.respondWith((async () => {
      const net = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); event.waitUntil(offlineAllowed().then((ok) => ok && saveShell(copy)).catch(() => {})) }
        return res
      })
      const hit = await caches.match(SHELL)
      const fallback = () => hit || new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })
      if (!hit) return net.catch(fallback)
      event.waitUntil(net.catch(() => {}))
      return Promise.race([net.catch(fallback), new Promise((r) => setTimeout(() => r(hit), 4000))])
    })())
    return
  }
  if (url.pathname.includes("/assets/")) {
    event.respondWith((async () => {
      const c = await caches.open(APP)
      const hit = await c.match(req)
      if (hit) return hit
      const res = await fetch(req)
      if (res.ok) { const copy = res.clone(); event.waitUntil(offlineAllowed().then((ok) => ok && c.put(req, copy)).catch(() => {})) }
      return res
    })())
    return
  }
  // biểu tượng, manifest, ảnh thông báo…: mạng trước, mất mạng thì bản đã lưu
  if (/\.(png|svg|webmanifest|ico)$/.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req)
        if (res.ok) { const copy = res.clone(); event.waitUntil(offlineAllowed().then(async (ok) => ok && (await caches.open(APP)).put(req, copy)).catch(() => {})) }
        return res
      } catch {
        return (await caches.match(req, { ignoreSearch: true })) || Response.error()
      }
    })())
  }
})

self.addEventListener("push", (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : "" }
  }
  const title = data.title || "Lịch Âm Dương Gia Đình"
  event.waitUntil(
    pruneOld().then(() => self.registration.showNotification(title, {
      body: data.body || "Có thông báo mới — mở trang để xem.",
      // Ảnh biểu tượng theo loại sự kiện (notify/gio.png, sinhnhat.png…); chỉ nhận ảnh trong thư mục notify/ của trang.
      icon: /^notify\/[a-z]+\.png$/.test(data.icon || "") ? data.icon : "icon-192.png",
      badge: "icon-192.png",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      // âm thanh / rung theo lựa chọn riêng của tài khoản (Cài đặt → Âm thanh khi có thông báo); iPhone theo cài đặt máy
      silent: !!data.silent,
      ...(data.silent ? {} : { vibrate: [200, 100, 200, 100, 300] }),
      // giữ lại nội dung để bấm vào thông báo thì trang hiện đầy đủ (điện thoại thường cắt bớt chữ)
      data: { hash: data.hash || "#/", title, body: data.body || "", ev: Array.isArray(data.ev) ? data.ev.slice(0, 10) : [], at: Date.now() },
    })).then(syncBadge)
  )
})

// Tự dọn thông báo cũ còn nằm trên thanh thông báo (để lâu không bấm, không vuốt bỏ):
//  • lời nhắc ngày (tag "remind-…"): quá 20 giờ thì tự gỡ — hôm sau đã có lời nhắc mới, cái cũ chỉ làm rối;
//  • thông báo khác (tin nhắn cả nhà…): quá 7 ngày thì gỡ.
// Chạy khi có thông báo mới và mỗi lần mở / quay lại trang. Thông báo hiện từ trước bản này (chưa ghi giờ) thì xét
// theo ngày ghi trong tag: không phải hôm nay / hôm qua là gỡ.
const H20 = 20 * 3600000, D7 = 7 * 86400000
function vnDayKey(offsetDays = 0) {
  const t = new Date(Date.now() + 7 * 3600000 - offsetDays * 86400000)
  return `${t.getUTCFullYear()}${t.getUTCMonth() + 1}${t.getUTCDate()}`
}
async function pruneOld() {
  try {
    const now = Date.now()
    const recent = [vnDayKey(0), vnDayKey(1)]
    for (const n of await self.registration.getNotifications()) {
      const at = n.data?.at || n.timestamp || 0
      const remind = /^remind-/.test(n.tag || "")
      const old = (at && now - at > (remind ? H20 : D7)) || (remind && !n.data?.at && !recent.some((k) => n.tag.endsWith("-" + k)))
      if (old) n.close()
    }
  } catch {}
}
self.addEventListener("message", (event) => {
  if (event.data?.type === "pruneNotes") event.waitUntil(pruneOld().then(syncBadge))
})

// Số trên biểu tượng app = số thông báo CHƯA XEM (còn nằm trên thanh thông báo). Bấm xem / vuốt bỏ → số giảm.
// iPhone (đã cài ra màn hình chính, iOS 16.4+) và máy tính (Chrome/Edge đã cài) dùng Badging API;
// Android tự hiện chấm/số trên biểu tượng theo thông báo đang có (tùy máy), không cần gọi gì.
// CHỈ gọi khi trang đã được cài như app (trang báo qua tin nhắn, ghi nhớ trong Cache Storage): gọi trên trang chưa cài
// làm Chromium bị sập tab.
const FLAG = new Request("./__badge-ok")
async function badgeAllowed() {
  try { return !!(await (await caches.open("licham-flags")).match(FLAG)) } catch { return false }
}
async function syncBadge() {
  try {
    if (!self.navigator.setAppBadge || !(await badgeAllowed())) return
    const n = (await self.registration.getNotifications()).length
    if (n) await self.navigator.setAppBadge?.(n)
    else await self.navigator.clearAppBadge?.()
  } catch {}
}
self.addEventListener("notificationclose", (event) => event.waitUntil(syncBadge()))
// Vừa đăng nhập xong: lưu luôn giao diện (trang đang mở được tải trước khi có cờ nên chưa được lưu).
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cacheShell") return
  event.waitUntil((async () => {
    if (!(await offlineAllowed()) || (await caches.match(SHELL))) return
    try { const res = await fetch(SHELL, { cache: "no-store" }); if (res.ok) await saveShell(res) } catch {}
  })())
})
self.addEventListener("message", (event) => {
  if (event.data?.type !== "syncBadge") return
  event.waitUntil((async () => {
    try {
      const c = await caches.open("licham-flags")
      if (event.data.installed) await c.put(FLAG, new Response("1"))
    } catch {}
    await syncBadge()
  })())
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const d = event.notification.data || {}
  let hash = d.hash || "#/"
  // tb = nội dung thông báo → trang mở hộp "Thông báo" hiện đầy đủ, kèm nút xem chi tiết sự kiện
  const tb = encodeURIComponent(JSON.stringify({ t: d.title || event.notification.title || "", b: (d.body || event.notification.body || "").slice(0, 1500), e: d.ev || [] }))
  hash += (hash.includes("?") ? "&" : "?") + "tb=" + tb
  const url = new URL(self.registration.scope)
  url.hash = hash
  event.waitUntil(
    (async () => {
      await syncBadge()
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const c of all) {
        if (c.url.startsWith(self.registration.scope)) {
          await c.focus()
          c.postMessage({ type: "navigate", hash })
          return
        }
      }
      await self.clients.openWindow(url.href)
    })()
  )
})
