// Service worker: uygulama dosyalarını telefona kaydeder, internet yokken de açılır.
// Dosyaları güncellediğinde SURUM numarasını artır ki telefonlar yeni sürümü alsın.
const SURUM = "v5";
const DOSYALAR = [
  "./",
  "index.html",
  "style.css",
  "veri.js",
  "app.js",
  "manifest.json",
  "ikonlar/ikon-192.png",
  "ikonlar/ikon-512.png",
  "ikonlar/ikon-180.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
  );
  self.clients.claim();
});

// Önce internetten dene (hep güncel kalsın), olmazsa kayıtlı kopyayı göster.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Sadece kendi dosyalarımızı ve Firebase kütüphanesini ele al.
  // Firestore'un canlı bağlantısına (googleapis) karışma.
  const adres = new URL(e.request.url);
  if (adres.origin !== self.location.origin && adres.hostname !== "www.gstatic.com") return;
  e.respondWith(
    fetch(e.request)
      .then(yanit => {
        const kopya = yanit.clone();
        caches.open(SURUM).then(c => c.put(e.request, kopya));
        return yanit;
      })
      .catch(() => caches.match(e.request))
  );
});
