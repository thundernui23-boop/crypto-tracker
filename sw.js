// Service Worker — ให้เปิดแอปได้เร็วและใช้ข้อมูลล่าสุดเสมอ
const CACHE = "binance-th-tracker-v1";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // ข้อมูลพอร์ต/ราคา: เอาจากเครือข่ายก่อนเสมอ (สดใหม่) แล้วค่อย fallback แคช
  if (url.pathname.endsWith("crypto_data.json") || url.hostname.includes("binance.th")) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // ไฟล์หน้าเว็บ: แคชก่อน แล้วค่อยอัปเดตเบื้องหลัง
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
