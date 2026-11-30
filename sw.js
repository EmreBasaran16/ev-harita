// Service worker: uygulama dosyalarını telefona kaydeder, internet yokken de açılır.
// Dosyaları güncellediğinde SURUM numarasını artır ki telefonlar yeni sürümü alsın.
const SURUM = "v40";
const DOSYALAR = [
  "./",
  "index.html",
  "style.css",
  "veri.js",
  "app.js",
  "envanter.js",
  "piksel.js",
  "sahne.js",
  "sahne-atlas.png",
  "manifest.json",
  "ikonlar/ikon-192.png",
  "ikonlar/ikon-512.png",
  "ikonlar/ikon-180.png"
];

self.addEventListener("install", e => {
  // cache: "reload" = tarayÄ±cÄ±nÄ±n 10 dakikalÄ±k Ã¶nbelleÄŸini atla, her dosyayÄ± sunucudan taze al
  e.waitUntil(
    caches.open(SURUM).then(c =>
      Promise.all(DOSYALAR.map(d => c.add(new Request(d, { cache: "reload" }))))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
  );
  self.clients.claim();
});

// Ã–nce internetten dene (hep gÃ¼ncel kalsÄ±n), olmazsa kayÄ±tlÄ± kopyayÄ± gÃ¶ster.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Sadece kendi dosyalarÄ±mÄ±zÄ± ve Firebase kÃ¼tÃ¼phanesini ele al.
  // Firestore'un canlÄ± baÄŸlantÄ±sÄ±na (googleapis) karÄ±ÅŸma.
  const adres = new URL(e.request.url);
  if (adres.origin !== self.location.origin && adres.hostname !== "www.gstatic.com") return;
  // no-cache = her seferinde sunucuya "deÄŸiÅŸti mi?" diye sor (deÄŸiÅŸmediyse hÄ±zlÄ±ca aynÄ±sÄ± gelir)
  const taze = adres.origin === self.location.origin ? new Request(e.request, { cache: "no-cache" }) : e.request;
  e.respondWith(
    fetch(taze)
      .then(yanit => {
        const kopya = yanit.clone();
        caches.open(SURUM).then(c => c.put(e.request, kopya));
        return yanit;
      })
      .catch(() => caches.match(e.request))
  );
});

