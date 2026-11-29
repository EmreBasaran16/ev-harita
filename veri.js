// VERİ KATMANI: uygulamanın veriyi nereye kaydettiği sadece burada.
// Veri her zaman telefonda (localStorage) durur. "Ev kodu" ile bağlanılmışsa
// ayrıca Firebase Firestore ile eşinle canlı eşitlenir.

const ANAHTAR = "ev-harita-veri";
const KOD_ANAHTARI = "ev-harita-evkodu";
const GUN_MS = 24 * 60 * 60 * 1000;

// Bu bilgiler gizli şifre değil, web uygulamalarında herkese açık olması normal.
// Güvenliği Firestore kuralları ve tahmin edilemez ev kodu sağlar.
const FIREBASE_AYAR = {
  apiKey: "AIzaSyBeMZ0Kekm6vkVlbITGiYy9Fidlkw-bRes",
  authDomain: "ev-harita.firebaseapp.com",
  projectId: "ev-harita",
  storageBucket: "ev-harita.firebasestorage.app",
  messagingSenderId: "464174565841",
  appId: "1:464174565841:web:45d0cb36cb301893d2f8f0"
};

// Evdeki iki oyuncu. Hangi telefonda kim olduğu o telefonda saklanır (eşitlenmez).
const OYUNCULAR = [
  { id: "emre", ad: "Emre" },
  { id: "irem", ad: "İrem" }
];
const BEN_ANAHTARI = "ev-harita-ben";

const ILK_ODALAR = [
  "Yatak odası", "Küçük iş odası", "Mutfak", "Salon",
  "Banyo", "Tuvalet", "Yatak odası balkonu", "Mutfak balkonu"
];

function ilkVeri() {
  const simdi = Date.now();
  const odalar = ILK_ODALAR.map((ad, i) => ({ id: i + 1, ad, gorevler: [] }));
  const banyo = odalar.find(o => o.ad === "Banyo");
  banyo.gorevler = [
    { id: 1, esya: "Klozet", gorev: "Temizle", gun: 7, sonYapilan: simdi },
    { id: 2, esya: "Lavabo", gorev: "Temizle", gun: 3, sonYapilan: simdi - 2 * GUN_MS },
    { id: 3, esya: "Duş", gorev: "Fayans fırçala", gun: 14, sonYapilan: simdi - 13 * GUN_MS }
  ];
  return { odalar };
}

// Firebase'i başlat (yüklenemezse uygulama yine yerel çalışır)
let db = null;
try {
  if (typeof firebase !== "undefined") {
    firebase.initializeApp(FIREBASE_AYAR);
    db = firebase.firestore();
    db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  }
} catch (e) {
  db = null;
}

let sonJson = "";            // en son bildiğimiz veri (karşılaştırma için)
let iptalDinleme = null;     // canlı dinlemeyi durdurma fonksiyonu
let uzakGeldiFn = () => {};  // eşten güncelleme gelince çağrılır
let durumFn = () => {};      // bağlantı durumu değişince çağrılır
let durum = "yerel";         // yerel | bagli | cevrimdisi | hata

function durumDegisti(yeni) {
  durum = yeni;
  durumFn();
}

function kodNormal(k) {
  return String(k).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function kodUret() {
  const harfler = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, x => harfler[x % harfler.length]).join("");
}

function yerelYaz(json) {
  sonJson = json;
  localStorage.setItem(ANAHTAR, json);
}

function dinle(kod) {
  if (iptalDinleme) iptalDinleme();
  if (!db) { durumDegisti("cevrimdisi"); return; }
  iptalDinleme = db.collection("evler").doc(kod).onSnapshot(
    { includeMetadataChanges: true },
    snap => {
      durumDegisti(snap.metadata.fromCache ? "cevrimdisi" : "bagli");
      if (snap.metadata.hasPendingWrites) return; // kendi yazdığımız, tekrar işleme
      if (!snap.exists) return;
      const json = snap.data().json;
      if (json === sonJson) return; // değişen bir şey yok
      let yeni;
      try { yeni = JSON.parse(json); } catch (e) { return; }
      yerelYaz(json);
      uzakGeldiFn(yeni);
    },
    () => durumDegisti("cevrimdisi")
  );
}

const Veri = {
  oku() {
    const kayit = localStorage.getItem(ANAHTAR);
    if (!kayit) {
      const v = ilkVeri();
      sonJson = JSON.stringify(v);
      return v;
    }
    sonJson = kayit;
    const v = JSON.parse(kayit);
    // Eski sürümden (tek oda) yeni sürüme geçiş
    if (!v.odalar) {
      const yeni = ilkVeri();
      const banyo = yeni.odalar.find(o => o.ad === "Banyo");
      banyo.gorevler = v.gorevler || [];
      return yeni;
    }
    return v;
  },

  kaydet(veri) {
    yerelYaz(JSON.stringify(veri));
    const kod = Veri.evKodu();
    if (kod && db) {
      db.collection("evler").doc(kod).set({ json: sonJson }).catch(() => durumDegisti("hata"));
    }
  },

  evKodu() {
    return localStorage.getItem(KOD_ANAHTARI);
  },

  // Bu telefonu kim kullanıyor? (null = henüz seçilmedi)
  ben() {
    const id = localStorage.getItem(BEN_ANAHTARI);
    return OYUNCULAR.some(o => o.id === id) ? id : null;
  },
  benSec(id) {
    localStorage.setItem(BEN_ANAHTARI, id);
  },
  benSil() {
    localStorage.removeItem(BEN_ANAHTARI);
  },

  durumu() {
    return durum;
  },

  // Uygulama açılırken: eşten gelen güncelleme ve durum değişikliği için dinleyiciler
  baslat(uzakGeldi, durumDegistiFn) {
    uzakGeldiFn = uzakGeldi;
    durumFn = durumDegistiFn;
    const kod = Veri.evKodu();
    if (kod) dinle(kod);
  },

  // Bu telefondaki veriyle yeni bir ev oluştur, kodunu döndür
  async olustur(veri) {
    if (!db) throw new Error("İnternet yok ya da Firebase yüklenemedi.");
    const kod = kodUret();
    await db.collection("evler").doc(kod).set({ json: JSON.stringify(veri) });
    localStorage.setItem(KOD_ANAHTARI, kod);
    yerelYaz(JSON.stringify(veri));
    dinle(kod);
    return kod;
  },

  // Eşin kodunu gir: onun verisini bu telefona al ve canlı bağlan
  async baglan(kodHam) {
    if (!db) throw new Error("İnternet yok ya da Firebase yüklenemedi.");
    const kod = kodNormal(kodHam);
    if (kod.length < 16) throw new Error("Kod çok kısa görünüyor, tekrar kontrol et.");
    const snap = await db.collection("evler").doc(kod).get({ source: "server" });
    if (!snap.exists) throw new Error("Bu kodla bir ev bulunamadı.");
    const json = snap.data().json;
    const veri = JSON.parse(json);
    localStorage.setItem(KOD_ANAHTARI, kod);
    yerelYaz(json);
    dinle(kod);
    return veri;
  },

  // Paylaşımı kapat (veri bu telefonda kalır)
  kes() {
    if (iptalDinleme) iptalDinleme();
    iptalDinleme = null;
    localStorage.removeItem(KOD_ANAHTARI);
    durumDegisti("yerel");
  }
};
