// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Service worker: nhận thông báo đẩy (Web Push) và mở trang khi bấm vào thông báo.
// Nội dung thông báo được mã hóa đầu-cuối theo chuẩn Web Push — dịch vụ đẩy của Google/Apple/Mozilla
// chỉ chuyển tiếp, không đọc được.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()))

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
      data: { hash: data.hash || "#/" },
    })
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const hash = event.notification.data?.hash || "#/"
  const url = new URL(self.registration.scope)
  url.hash = hash
  event.waitUntil(
    (async () => {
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
