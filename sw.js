// Service Worker — เป้าหมาย: ข้อมูลสดเสมอ + เปิดได้แม้ไม่มีเน็ต
const CACHE = "binance-th-tracker-v2";
const SHELL = ["./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

// หน้าเว็บ + ข้อมูล: เอาจากเครือข่ายก่อนเสมอ (ได้ของใหม่ทันที) ถ้าออฟไลน์ค่อยใช้แคช
function networkFirst(req) {
  return fetch(req).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    return r;
  }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html")));
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const isPage = e.request.mode === "navigate" || url.pathname.endsWith("index.html");
  const isData = url.pathname.endsWith("crypto_data.json");
  if (isPage || isData || url.hostname.includes("binance.th")) {
    e.respondWith(networkFirst(e.request));
    return;
  }
  // ไอคอน/ฟอนต์: แคชก่อน (เร็ว) แล้วอัปเดตเบื้องหลัง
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
