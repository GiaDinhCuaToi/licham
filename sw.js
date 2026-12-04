// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Service worker: nhận thông báo đẩy (Web Push) và mở trang khi bấm vào thông báo.
// Nội dung thông báo được mã hóa đầu-cuối theo chuẩn Web Push — dịch vụ đẩy của Google/Apple/Mozilla
// chỉ chuyển tiếp, không đọc được.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()))

// Mở trang (điều hướng): luôn lấy bản mới từ mạng; mất mạng thì hiện trang báo nhẹ nhàng thay vì lỗi trình duyệt.
// (Chrome trên Android cũng cần service worker có xử lý tải trang thì mới cho hiện nút "Cài ứng dụng".)
// Không lưu đệm gì — dữ liệu gia đình và bản dựng luôn là bản mới nhất.
const OFFLINE = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lịch Âm — mất mạng</title><body style="font-family:system-ui,sans-serif;background:#faf6ef;color:#3b2a20;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
<div><div style="font-size:48px">📶</div><h2>Chưa có kết nối mạng</h2><p>Lịch cần mạng để tải dữ liệu gia đình (đã mã hóa).<br>Kiểm tra Wi-Fi / 4G rồi thử lại.</p>
<button onclick="location.reload()" style="font-size:16px;padding:10px 22px;border:0;border-radius:12px;background:#b3261e;color:#fff">Thử lại</button></div></body></html>`
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return
  event.respondWith(fetch(event.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })))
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
    self.registration.showNotification(title, {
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
      data: { hash: data.hash || "#/", title, body: data.body || "", ev: Array.isArray(data.ev) ? data.ev.slice(0, 10) : [] },
    }).then(syncBadge)
  )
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
