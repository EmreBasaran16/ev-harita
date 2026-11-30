let veri = Veri.oku();
let acikOdaId = null;       // null = ev özeti ekranı
let seciliId = null;        // odada seçili eşya
let duzenle = false;        // "Yerleştir" modu
let panelDuzen = null;      // panelde açık form: {tur: "yeni" | "gorev" | "esyaAd", id}
let surukluyor = false;
let acikBolum = {};         // açık katlanır bölümler: {ev: true, oda: true, yeniOda: true, yeniEsya: true}
let acikGorevId = null;     // satırı açık (butonları görünen) görev
let acikIsId = null;        // satırı açık iş panosu işi
let acikAcikId = null;      // ayarları açık kapı/pencere
let odaListeModu = false;   // oda ekranında plan yerine görev listesi
// Ev ekranı görünümü: "oda" (oda kutuları) | "liste" (tüm görevler, acilden başlayarak). Bu telefonda hatırlanır.
// Piksel görünüm (eşya çizimleri + zemin dokusu). Varsayılan açık; bu telefonda hatırlanır.
let pikselMod = true;
try { if (localStorage.getItem("ev-harita-piksel") === "0") pikselMod = false; } catch (e) { /* kayıt yoksa açık */ }
// Oda ekranı: "Sahne" (3/4 bakış, duvarlı) ya da "Plan" (kuşbakışı, düzenleme). Piksel görünüm açıkken geçerli; bu telefonda hatırlanır.
// NOT: Sahne görünümü şimdilik RAFTA (dosyaları _rafta/sahne/ içinde, bkz. OKU-BENI.txt). sahne.js yüklenmediyse
// SAHNE_VAR false olur, düğme ve geçiş hiç çıkmaz; kod bozulmadan durur.
const SAHNE_VAR = typeof sahneCiz === "function";
let sahneModu = true;
try { if (localStorage.getItem("ev-harita-sahne") === "0") sahneModu = false; } catch (e) { /* kayıt yoksa sahne */ }
let evGorunum = "oda";
try { if (localStorage.getItem("ev-harita-gorunum") === "liste") evGorunum = "liste"; } catch (e) { /* kayıt yoksa oda görünümü */ }
let bekleyenUzak = null;    // eşten gelen ama o an ekrana uygulanamayan güncelleme

const VARSAYILAN_W = 28; // eşya kutusu genişliği (planın yüzdesi)
const VARSAYILAN_H = 16; // eşya kutusu yüksekliği (planın yüzdesi)
const ADIM_CM = 5;   // boyut düğmelerinin tek dokunuştaki değişimi (santimetre)
const MIN_CM = 20;   // eşyanın en küçük kenarı (santimetre)
const VARSAYILAN_OLCU = 4; // ölçüsü girilmemiş odanın varsayılan en/boy'u (metre)

// Odanın ölçüsü (metre). Girilmemişse 4 x 4 varsayılır (kare plan).
function odaOlcu(oda) {
  return { en: oda.en > 0 ? oda.en : VARSAYILAN_OLCU, boy: oda.boy > 0 ? oda.boy : VARSAYILAN_OLCU };
}

// Odanın ölçüsünü değiştir. Eşyalar gerçek boyutunu ve yerini korur.
// İlk kez ölçü giriliyorsa hazır eşyalar kataloğun gerçek boyutuna çekilir.
function olcuUygula(oda, yeniEn, yeniBoy) {
  const ilk = !(oda.en > 0 && oda.boy > 0);
  const eski = odaOlcu(oda);
  oda.esyalar.forEach(g => {
    if (typeof g.x !== "number" || typeof g.w !== "number") return;
    const it = envanterBul(g.tur);
    if (ilk) {
      if (!it) return; // özel eşyalar yüzde olarak kalır
      const cx = g.x + g.w / 2, cy = g.y + g.h / 2;
      const b = envanterBoyut(it, yeniEn, yeniBoy, (g.don || 0) % 180 === 90);
      g.w = b.w; g.h = b.h;
      g.x = sinirla(cx - g.w / 2, 0, 100 - g.w);
      g.y = sinirla(cy - g.h / 2, 0, 100 - g.h);
    } else {
      const ox = eski.en / yeniEn, oy = eski.boy / yeniBoy;
      g.x *= ox; g.w *= ox; g.y *= oy; g.h *= oy;
      g.w = Math.min(g.w, 100); g.h = Math.min(g.h, 100);
      g.x = sinirla(g.x, 0, 100 - g.w);
      g.y = sinirla(g.y, 0, 100 - g.h);
    }
  });
  oda.en = yeniEn;
  oda.boy = yeniBoy;
  // Kapı ve pencereler yeni duvar uzunluğuna sığsın
  (oda.acikliklar || []).forEach(a => acikSinirla(a, { en: yeniEn, boy: yeniBoy }));
}
const GORUNSUZ = "hsl(215, 12%, 48%)"; // görevi olmayan eşyanın rengi

const SEKILLER = [
  ["koseli", "▭ Köşeli"],
  ["yuvarlak", "▢ Yuvarlak köşe"],
  ["oval", "⬭ Oval"]
];

// Kullanıcının yazdığı metni güvenle ekrana basmak için
function guvenli(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Ondalıklı sayıyı Türkçe yaz (3.5 -> 3,5)
function sayiYaz(n) {
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---------- Görev hesapları (t = bir görev) ----------
// 0 = yeni yapıldı, 1 = süre doldu
function oran(t) {
  const gecen = (Date.now() - t.sonYapilan) / GUN_MS;
  return Math.min(Math.max(gecen / t.gun, 0), 1);
}

// Yeşilden (120) kırmızıya (0) akan renk
function renk(o) {
  return `hsl(${120 * (1 - o)}, 65%, 40%)`;
}

// Aynı renk, saydam (a = 0..1): piksel görünümde çizimin arkasındaki renk lekesi için
function renkA(o, a) {
  return `hsla(${120 * (1 - o)}, 65%, 40%, ${a})`;
}

function kalanYazi(t) {
  const kalan = t.gun - (Date.now() - t.sonYapilan) / GUN_MS;
  if (kalan <= 0) return `${Math.ceil(-kalan)} gün gecikti!`;
  return `${Math.ceil(kalan)} gün kaldı`;
}

// Bir eşyanın görevleri, en acilden başlayarak
function acilSirali(esya) {
  return [...esya.gorevler].sort((a, b) => oran(b) - oran(a));
}

// Süresi dolmuş (gecikmiş) görevi olan eşyanın üstünde tozlu/"bakımsız" görünüm: küçük toz bulutları
// Seviye: 0 yok (yeşil/sarı), 1 turuncuya yaklaşırken az, 2 turuncu-kırmızı arası orta, 3 kırmızı/gecikmiş çok
function tozSeviye(gorevler) {
  const en = Math.max(0, ...gorevler.map(oran));
  return en >= 0.95 ? 3 : en >= 0.8 ? 2 : en >= 0.6 ? 1 : 0;
}
// Efekt parçacıkları rastgele yerde ve rastgele zamanda başlar; her animasyon turu bitince (görünmezken) yeni rastgele yere taşınır
function rastgeleParca(sure) {
  const yer = () => `left:${(8 + Math.random() * 72).toFixed(0)}%;top:${(12 + Math.random() * 68).toFixed(0)}%`;
  const d = (sure * (0.8 + Math.random() * 0.5)).toFixed(1);
  return `<i style="${yer()};animation-duration:${d}s;animation-delay:-${(Math.random() * sure).toFixed(1)}s"></i>`;
}
document.addEventListener("animationiteration", e => {
  const t = e.target;
  if (t && t.matches && t.matches(".toz i, .parilti i")) {
    t.style.left = (8 + Math.random() * 72).toFixed(0) + "%";
    t.style.top = (12 + Math.random() * 68).toFixed(0) + "%";
  }
});
function tozHtml(seviye) {
  const n = seviye === 1 ? 2 : seviye === 2 ? 4 : 6; // yoğunluk: kirlendikçe aynı anda daha çok leke/tanecik
  return `<div class="toz toz-${seviye}" aria-hidden="true">${Array.from({ length: n }, () => rastgeleParca(5)).join("")}${seviye === 3 ? '<span class="sinek"></span>' : ""}</div>`;
}
// Yeni temizlenmiş eşya (en acil görevi bile %15'in altında): parıltı. Sonra nötr, sonra kirlenme.
function temizMi(gorevler) {
  return gorevler.length > 0 && Math.max(...gorevler.map(oran)) < 0.15;
}
function parildaHtml() {
  return `<div class="parilti" aria-hidden="true">${rastgeleParca(2.6) + rastgeleParca(2.6) + rastgeleParca(2.6)}</div>`;
}

// Renk listesinden küçük yuvarlak noktalar (sığmazsa alt satıra geçer)
function noktaHtml(renkler, ekSinif) {
  const parcalar = renkler.map(r => `<i style="background:${r}"></i>`).join("");
  return `<div class="noktalar ${ekSinif || ""}">${parcalar}</div>`;
}

// Eşyanın tek rengi: en acil görevinin rengi (görevi yoksa gri)
function esyaRenk(esya) {
  const en = acilSirali(esya)[0];
  return en ? renk(oran(en)) : GORUNSUZ;
}

function sinirla(n, alt, ust) {
  return Math.max(alt, Math.min(ust, n));
}

// Konum, boyut ve şekli olmayan eşyalara varsayılan değer ver
function konumGaranti(oda) {
  oda.esyalar.forEach((g, i) => {
    if (typeof g.x !== "number" || typeof g.y !== "number") {
      g.x = 4 + (i % 3) * 32;
      g.y = 4 + Math.floor(i / 3) * 20;
    }
    if (typeof g.w !== "number") g.w = VARSAYILAN_W;
    if (typeof g.h !== "number") g.h = VARSAYILAN_H;
    if (!g.sekil) g.sekil = "koseli";
  });
}

// Odada w x h boyutlu bir eşya için başka eşyalara değmeyen ilk boş yeri bul (sol üstten başlayıp tarar).
// Boş yer yoksa sol üste koyar (kullanıcı sürükler).
function bosYer(oda, w, h) {
  const kutular = oda.esyalar.filter(e => typeof e.x === "number" && typeof e.y === "number" && typeof e.w === "number" && typeof e.h === "number");
  for (let y = 2; y <= 100 - h; y += 2) {
    for (let x = 2; x <= 100 - w; x += 2) {
      const catisir = kutular.some(k => x < k.x + k.w + 1 && x + w + 1 > k.x && y < k.y + k.h + 1 && y + h + 1 > k.y);
      if (!catisir) return { x, y };
    }
  }
  return { x: 2, y: 2 };
}

// ---------- Geri al / ileri al ----------
// Her kayıttan önceki hâl saklanır (en fazla MAX_GERI adım). Sadece bu telefonda ve uygulama açıkken geçerli.
// Eşinden bir değişiklik gelirse geçmiş silinir: geri almak onun yaptığını da silmesin.
const MAX_GERI = 10;
let sonDurumJson = JSON.stringify(veri); // en son kaydedilen/yüklenen hâl
let geriYigin = [];
let ileriYigin = [];

function geriGecmisiSifirla() {
  geriYigin = [];
  ileriYigin = [];
  sonDurumJson = JSON.stringify(veri);
}

// Dışarıdan (eşten) gelen veriyi uygula ve geçmişi sıfırla
function veriyiDegistir(yeni) {
  veri = yeni;
  geriGecmisiSifirla();
}

// Geri al (yon = "geri") ya da ileri al (yon = "ileri")
function gecmiseGit(yon) {
  const kaynak = yon === "geri" ? geriYigin : ileriYigin;
  const hedefYigin = yon === "geri" ? ileriYigin : geriYigin;
  if (kaynak.length === 0) return;
  hedefYigin.push(JSON.stringify(veri));
  const hedef = kaynak.pop();
  veri = JSON.parse(hedef);
  sonDurumJson = hedef;
  bekleyenUzak = null;
  Veri.kaydet(veri);
  ciz();
  bildirimGoster(yon === "geri" ? "↶ Geri alındı" : "↷ İleri alındı");
}

function kaydetVeCiz() {
  bekleyenUzak = null;
  const yeni = JSON.stringify(veri);
  if (yeni !== sonDurumJson) {
    geriYigin.push(sonDurumJson);
    if (geriYigin.length > MAX_GERI) geriYigin.shift();
    ileriYigin = []; // yeni bir değişiklik yapınca ileri alınacak bir şey kalmaz
    sonDurumJson = yeni;
  }
  Veri.kaydet(veri);
  ciz();
}

function ciz() {
  // Geri alma bir odayı yok ettiyse (ör. yeni eklenen oda) ev ekranına dön
  if (acikOdaId !== null && !veri.odalar.some(o => o.id === acikOdaId)) acikOdaId = null;
  const ana = document.getElementById("ana");
  const kaydirma = window.scrollY; // yeniden çizince sayfa başa atlamasın
  ana.innerHTML = "";
  if (!Veri.ben()) { kimlikCiz(ana); return; }
  kimlikSeridi(ana);
  if (acikOdaId === null) ozetCiz(ana);
  else odaCiz(ana);
  window.scrollTo(0, kaydirma);
}

// Katlanır bölüm başlığı (klasör gibi): basınca açılır/kapanır. Açıksa true döner.
// sayi = sağda görünen görev sayısı (null = sayı yok, kesikli "ekle" düğmesi gibi görünür)
// renkStr = sayı rozetinin rengi (en acil görevin rengi)
function bolum(ana, anahtar, baslik, sayi, renkStr) {
  const acik = !!acikBolum[anahtar];
  const b = document.createElement("button");
  b.className = "bolum-btn" + (acik ? " acik" : "") + (sayi === null ? " ekle" : "");
  const rozet = sayi === null ? "" : `<span class="rozet" style="background:${sayi > 0 ? renkStr : "#999"}">${sayi}</span>`;
  b.innerHTML = `<span class="bolum-ad">${baslik}</span>${rozet}<span class="ok">${acik ? "▲" : "▼"}</span>`;
  b.onclick = () => { acikBolum[anahtar] = !acik; panelDuzen = null; ciz(); };
  ana.appendChild(b);
  return acik;
}

// Görev listesindeki en acil görevin rengi
function listeRenk(liste) {
  if (liste.length === 0) return GORUNSUZ;
  return renk(Math.max(...liste.map(oran)));
}

// ---------- Oyuncu kimliği ----------
function oyuncuAd(id) {
  const o = OYUNCULAR.find(x => x.id === id);
  return o ? o.ad : "";
}

// İlk açılışta: "Sen kimsin?"
function kimlikCiz(ana) {
  const kutu = document.createElement("div");
  kutu.className = "kimlik-sec";
  kutu.innerHTML = "<h2>Sen kimsin?</h2><p>Bu telefonu kimin kullandığını seç. Bunu sonradan değiştirebilirsin.</p>";
  OYUNCULAR.forEach(o => {
    const b = document.createElement("button");
    b.textContent = o.ad;
    b.onclick = () => { Veri.benSec(o.id); ciz(); };
    kutu.appendChild(b);
  });
  ana.appendChild(kutu);
}

// Üstte küçük şerit: "Merhaba, Emre · Değiştir"
function kimlikSeridi(ana) {
  const serit = document.createElement("div");
  serit.className = "kimlik";
  serit.innerHTML = `<span>Merhaba, <b>${guvenli(oyuncuAd(Veri.ben()))}</b></span>`;
  const degistir = document.createElement("button");
  degistir.textContent = "Değiştir";
  degistir.onclick = () => { Veri.benSil(); ciz(); };
  // Geri al / ileri al düğmeleri
  const gecmis = document.createElement("span");
  gecmis.className = "gecmis-dugme";
  [["geri", "↶", geriYigin, "Geri al"], ["ileri", "↷", ileriYigin, "İleri al"]].forEach(([yon, isaret, yigin, ad]) => {
    const b = document.createElement("button");
    b.textContent = isaret;
    b.title = yigin.length ? `${ad} (${yigin.length})` : ad;
    b.setAttribute("aria-label", b.title);
    b.disabled = yigin.length === 0;
    b.onclick = () => gecmiseGit(yon);
    gecmis.appendChild(b);
  });
  const sag = document.createElement("span");
  sag.className = "kimlik-sag";
  sag.appendChild(gecmis);
  sag.appendChild(degistir);
  serit.appendChild(sag);
  ana.appendChild(serit);
}

// ---------- Ev özeti ----------
function ozetCiz(ana) {
  puanKartiCiz(ana);

  // Görünüm seçici: oda kutuları ya da tüm görevlerin listesi
  const seg = document.createElement("div");
  seg.className = "gorunum-seg";
  [["oda", "🏠 Odalar"], ["liste", "📋 Görev listesi"]].forEach(([anahtar, yazi]) => {
    const b = document.createElement("button");
    b.className = evGorunum === anahtar ? "aktif" : "";
    b.textContent = yazi;
    b.onclick = () => {
      evGorunum = anahtar;
      try { localStorage.setItem("ev-harita-gorunum", anahtar); } catch (e) { /* kayıt başarısızsa sadece bu oturumda geçerli */ }
      ciz();
    };
    seg.appendChild(b);
  });
  ana.appendChild(seg);

  const izgara = document.createElement("div");
  izgara.className = "izgara";

  veri.odalar.forEach(oda => {
    const kutu = document.createElement("button");
    kutu.className = "oda-kutu";

    // Her görevli eşya için bir nokta (en acil görevinin rengi) + her oda geneli görev için bir nokta.
    // Acil olanlar başta, görevsiz eşyalar (gri) sonda.
    const girdiler = [];
    oda.esyalar.filter(e => e.gorevler.length > 0).forEach(e => {
      const t = acilSirali(e)[0];
      girdiler.push({ o: oran(t), renk: renk(oran(t)), yazi: `${e.esya} · ${t.ad}: ${kalanYazi(t)}` });
    });
    oda.genel.forEach(t => {
      girdiler.push({ o: oran(t), renk: renk(oran(t)), yazi: `${t.ad}: ${kalanYazi(t)}` });
    });
    girdiler.sort((a, b) => b.o - a.o);
    // Görevsiz eşyalar için nokta yok: sadece görevi olanlar (ve oda geneli görevler) gösterilir
    const noktalar = noktaHtml(girdiler.map(g => g.renk));

    let not;
    if (oda.esyalar.length === 0 && girdiler.length === 0) {
      not = "Eşya yok";
    } else if (girdiler.length === 0) {
      not = `${oda.esyalar.length} eşya, görev yok`;
    } else {
      not = guvenli(girdiler[0].yazi);
    }
    // Odada açık iş varsa köşede uyarı rozeti
    const acikIsSayi = acikIsler(oda.id).length;
    const uyari = acikIsSayi > 0 ? `<span class="is-uyari">⚠ ${acikIsSayi} iş</span>` : "";
    kutu.innerHTML = `<div class="oda-bas"><b>${guvenli(oda.ad)}</b>${uyari}</div>${noktalar}<small>${not}</small>`;
    kutu.onclick = () => { acikOdaId = oda.id; seciliId = null; panelDuzen = null; duzenle = false; ciz(); };
    izgara.appendChild(kutu);
  });
  if (evGorunum === "liste") {
    const kap = document.createElement("div");
    kap.className = "panel liste-panel";
    listeIcerigiCiz(kap, null, false);
    ana.appendChild(kap);
  } else {
    ana.appendChild(izgara);
  }

  // İş panosu: tek seferlik işler ve hatırlatmalar (ör. mutfak borusu akıtıyor)
  const acikTum = acikIsler(null);
  if (bolum(ana, "isPanosu", "İş panosu", acikTum.length, IS_RENGI)) {
    const isPanel = document.createElement("div");
    isPanel.className = "panel";
    isPanosuCiz(isPanel, null, "ev");
    ana.appendChild(isPanel);
  }

  // Tüm ev görevleri (hiçbir odaya ait değil: ör. süpür, evi sil)
  if (bolum(ana, "ev", "Evin geneline görev", veri.evGenel.length, listeRenk(veri.evGenel))) {
    const evPanel = document.createElement("div");
    evPanel.className = "panel";
    gorevListesi(evPanel, veri, "evGenel", "ev", "Henüz evin geneline görev yok (ör. Süpür, Evi sil).");
    ana.appendChild(evPanel);
  }

  istatistikCiz(ana);
  gecmisCiz(ana);

  if (bolum(ana, "yeniOda", "+ Yeni oda ekle", null)) {
    const form = document.createElement("form");
    form.className = "form";
    form.innerHTML = `<input id="odaAdInput" placeholder="Oda adı (ör. Çocuk odası)" required>
      <div class="olcu-sat">
        <label>En <input id="odaEnInput" type="number" min="0.5" max="30" step="0.1" inputmode="decimal" placeholder="m"></label>
        <span>×</span>
        <label>Boy <input id="odaBoyInput" type="number" min="0.5" max="30" step="0.1" inputmode="decimal" placeholder="m"></label>
        <span>(isteğe bağlı)</span>
      </div>
      <button type="submit">Oda ekle</button>`;
    form.onsubmit = e => {
      e.preventDefault();
      const yeniOda = { id: Date.now(), ad: document.getElementById("odaAdInput").value, esyalar: [], genel: [] };
      const en = Number(document.getElementById("odaEnInput").value);
      const boy = Number(document.getElementById("odaBoyInput").value);
      if (en >= 0.5 && boy >= 0.5) { yeniOda.en = en; yeniOda.boy = boy; }
      veri.odalar.push(yeniOda);
      acikBolum.yeniOda = false;
      kaydetVeCiz();
    };
    ana.appendChild(form);
  }

  gorunumAyariCiz(ana);
  yedekCiz(ana);
  paylasimCiz(ana);
}

// ---------- Eşle paylaşım ----------
const DURUM_YAZILARI = {
  yerel: "Sadece bu telefonda",
  bagli: "Bağlı ✓ eşinle eşitleniyor",
  cevrimdisi: "Çevrimdışı. İnternet gelince eşitlenecek",
  hata: "Kaydedilemedi. Firestore kurallarını kontrol et"
};

function durumGuncelle() {
  const el = document.getElementById("durumYazi");
  if (el) el.textContent = DURUM_YAZILARI[Veri.durumu()];
}

function kodGoster(kod) {
  return kod.match(/.{1,4}/g).join("-");
}

function paylasimCiz(ana) {
  // Katlanır: kapalıyken sadece küçük bir düğme
  if (!bolum(ana, "paylas", "Eşle paylaş", null)) return;
  const kutu = document.createElement("div");
  kutu.className = "paylasim";
  const hata = document.createElement("p");
  hata.className = "hata";

  const kod = Veri.evKodu();
  if (!kod) {
    kutu.innerHTML = `<h2>Eşle paylaş</h2>
      <p>Şu an veriler sadece bu telefonda. Eşinle ortak kullanmak için:</p>
      <p><b>1.</b> Bir telefonda "Ev kodu oluştur"a bas.<br>
         <b>2.</b> Çıkan kodu diğer telefonda aşağıdaki kutuya yaz.</p>`;
    const olustur = document.createElement("button");
    olustur.textContent = "Ev kodu oluştur";
    olustur.onclick = async () => {
      olustur.disabled = true;
      olustur.textContent = "Oluşturuluyor...";
      try {
        await Veri.olustur(veri);
        ciz();
      } catch (e) {
        hata.textContent = e.message || "Oluşturulamadı. İnternetini kontrol et.";
        olustur.disabled = false;
        olustur.textContent = "Ev kodu oluştur";
      }
    };
    kutu.appendChild(olustur);

    const f = document.createElement("form");
    f.innerHTML = `<input placeholder="Eşinin ev kodu" autocomplete="off" autocapitalize="off" required>
      <button type="submit">Bağlan</button>`;
    const btn = f.querySelector("button");
    f.onsubmit = async e => {
      e.preventDefault();
      if (!btn.dataset.emin) {
        btn.dataset.emin = "1";
        btn.textContent = "Bu telefondaki veriler silinecek, emin misin?";
        return;
      }
      btn.disabled = true;
      try {
        veriyiDegistir(await Veri.baglan(f.querySelector("input").value));
        acikOdaId = null;
        ciz();
      } catch (err) {
        hata.textContent = err.message || "Bağlanılamadı.";
        btn.disabled = false;
        delete btn.dataset.emin;
        btn.textContent = "Bağlan";
      }
    };
    kutu.appendChild(f);
  } else {
    kutu.innerHTML = `<h2>Eşle paylaş</h2>
      <p>Durum: <b id="durumYazi">${DURUM_YAZILARI[Veri.durumu()]}</b></p>
      <p>Ev kodun (sadece eşinle paylaş):</p>
      <p class="kod">${kodGoster(kod)}</p>`;
    const kopyala = document.createElement("button");
    kopyala.textContent = "Kodu kopyala";
    kopyala.onclick = async () => {
      try {
        await navigator.clipboard.writeText(kodGoster(kod));
        kopyala.textContent = "Kopyalandı ✓";
      } catch (e) {
        kopyala.textContent = "Kopyalanamadı, kodu elle yaz";
      }
    };
    const kes = document.createElement("button");
    kes.className = "sil-btn";
    kes.textContent = "Bağlantıyı kes";
    kes.onclick = () => {
      if (kes.dataset.emin) {
        Veri.kes();
        ciz();
      } else {
        kes.dataset.emin = "1";
        kes.textContent = "Emin misin? (veriler bu telefonda kalır)";
      }
    };
    kutu.appendChild(kopyala);
    kutu.appendChild(kes);
  }
  kutu.appendChild(hata);
  ana.appendChild(kutu);
}

// ---------- Görev listesi (acil olandan acil olmayana) ----------
// Kaynak: tekrar eden görevler (eşya, oda geneli, evin geneli). Tek seferlik işler iş panosunda kalır.

// Tüm görevler (odaId verilirse sadece o odanınkiler), en acilden başlayarak
function tumGorevler(odaId) {
  const liste = [];
  veri.odalar.filter(o => odaId === null || o.id === odaId).forEach(o => {
    o.esyalar.forEach(e => e.gorevler.forEach(t => liste.push({
      t, baglam: odaId === null ? `${o.ad} · ${e.esya}` : e.esya, puanBaglam: e.esya, odaId: o.id, esyaId: e.id
    })));
    o.genel.forEach(t => liste.push({
      t, baglam: odaId === null ? `${o.ad} · genel` : "Oda geneli", puanBaglam: o.ad, odaId: o.id, esyaId: null
    }));
  });
  if (odaId === null) veri.evGenel.forEach(t => liste.push({ t, baglam: "Evin geneli", puanBaglam: "Ev", odaId: null, esyaId: null }));
  return liste.sort((a, b) => oran(b.t) - oran(a.t));
}

// "Yaptım": puan ver (süre dolma oranına göre), sayacı sıfırla
function gorevYapildi(t, baglam) {
  const ef = eforBul(t.efor);
  puanVer(Veri.ben(), ef.puan, Math.max(PUAN_ALT_ORAN, oran(t)), `${baglam} · ${t.ad}`, t.id);
  t.sonYapilan = Date.now();
  t.sonYapan = Veri.ben();
  acikGorevId = null;
  kaydetVeCiz();
}

// Liste ekranının içeriği: önce tek seferlik açık işler (iş panosundan), sonra tekrar eden görevler (acilden başlayarak).
// odaId = null: tüm ev (evin geneli dahil), değilse sadece o oda. odaIcinde: oda ekranındaki liste mi
function listeIcerigiCiz(kap, odaId, odaIcinde) {
  const isler = acikIsler(odaId);
  const gorevler = tumGorevler(odaId);
  if (isler.length === 0 && gorevler.length === 0) {
    const p = document.createElement("p");
    p.textContent = odaId === null ? "Henüz görev ya da iş yok." : "Bu odada görev ya da iş yok.";
    kap.appendChild(p);
    return;
  }
  if (isler.length > 0) {
    if (gorevler.length > 0) kap.appendChild(listeBaslik(`Tek seferlik işler (${isler.length})`));
    isSatirlariCiz(kap, isler, odaIcinde);
  }
  if (gorevler.length > 0) {
    if (isler.length > 0) kap.appendChild(listeBaslik(`Tekrar eden görevler (${gorevler.length})`));
    gorevSatirListesiCiz(kap, gorevler, "", odaIcinde);
  }
}

function listeBaslik(yazi) {
  const h = document.createElement("p");
  h.className = "liste-baslik";
  h.textContent = yazi;
  return h;
}

// Bir tek seferlik işi bitir: puan ver, "biten işler"e taşı
function isYapildi(i) {
  puanVer(Veri.ben(), eforBul(i.efor).puan, 1, i.baslik, i.id);
  i.durum = "bitti";
  i.bitis = Date.now();
  i.bitiren = Veri.ben();
  acikIsId = null;
  kaydetVeCiz();
}

// Listede tek seferlik işler: beyaz kart, kişiye göre renkli sol çizgi (görevlerden ayırt edilsin)
function isSatirlariCiz(kap, isler, odaIcinde) {
  isler.forEach(i => {
    const acik = acikIsId === i.id;
    const odaAd = i.odaId != null ? odaAdiBul(i.odaId) : "";
    const satir = document.createElement("div");
    satir.className = "is-satir";
    satir.style.borderLeftColor = KIME_RENK[i.kime] || "#888";
    const ust = document.createElement("div");
    ust.className = "is-ust";
    ust.innerHTML = `<div class="sol"><b>${guvenli(i.baslik)}</b><small class="baglam">${guvenli(odaAd ? odaAd + " · iş" : "Tek seferlik iş")}</small></div>`
      + `<span class="is-kime" style="background:${KIME_RENK[i.kime] || "#888"}">${guvenli(kimeYazi(i.kime))}</span>`;
    ust.onclick = () => { acikIsId = acik ? null : i.id; ciz(); };
    satir.appendChild(ust);
    if (acik) {
      const detay = document.createElement("div");
      detay.className = "is-detay";
      detay.innerHTML = (i.not ? `<p>${guvenli(i.not)}</p>` : "")
        + `<small>Açan: ${guvenli(oyuncuAd(i.acan) || "?")} · ${tarihYazi(i.acilis)} · ${eforBul(i.efor).kisa} · ${eforBul(i.efor).puan} puan</small>`;
      satir.appendChild(detay);
      const yapildi = document.createElement("button");
      yapildi.textContent = "Yapıldı ✓";
      yapildi.onclick = () => isYapildi(i);
      satir.appendChild(yapildi);
      if (i.odaId != null && !odaIcinde) {
        const git = document.createElement("button");
        git.className = "gri";
        git.textContent = "Odaya git";
        git.onclick = () => {
          acikOdaId = i.odaId;
          seciliId = null;
          panelDuzen = null;
          duzenle = false;
          odaListeModu = false;
          acikIsId = null;
          ciz();
          window.scrollTo(0, 0);
        };
        satir.appendChild(git);
      }
    }
    kap.appendChild(satir);
  });
}

// Görev listesini çizer. odaIcinde = true: bir odanın listesi (plana dönüş düğmesi çıkar)
function gorevSatirListesiCiz(kap, liste, bosYazi, odaIcinde) {
  if (liste.length === 0) {
    const p = document.createElement("p");
    p.textContent = bosYazi;
    kap.appendChild(p);
    return;
  }
  liste.forEach(g => {
    const t = g.t;
    const acik = acikGorevId === t.id;
    const satir = document.createElement("div");
    satir.className = "gorev-satir";
    satir.style.background = renk(oran(t));
    const ust = document.createElement("div");
    ust.className = "gorev-ust";
    ust.innerHTML = `<div class="sol"><b>${guvenli(t.ad)}</b><small class="baglam">${guvenli(g.baglam)}</small></div><small>${kalanYazi(t)}</small>`;
    ust.onclick = () => { acikGorevId = acik ? null : t.id; ciz(); };
    satir.appendChild(ust);
    if (acik) {
      const ef = eforBul(t.efor);
      const yapan = t.sonYapan ? " · Son yapan: " + guvenli(oyuncuAd(t.sonYapan)) : "";
      const detay = document.createElement("small");
      detay.className = "detay";
      detay.innerHTML = `${t.gun} günde bir · ${ef.kisa} · ${ef.puan} puan${yapan}`;
      satir.appendChild(detay);
      const yaptim = document.createElement("button");
      yaptim.textContent = "Yaptım";
      yaptim.onclick = () => gorevYapildi(t, g.puanBaglam);
      satir.appendChild(yaptim);
      if (g.odaId != null && (!odaIcinde || g.esyaId)) {
        const git = document.createElement("button");
        git.className = "gri";
        git.textContent = odaIcinde ? "Planda göster" : "Odaya git";
        git.onclick = () => {
          acikOdaId = g.odaId;
          seciliId = g.esyaId;
          panelDuzen = null;
          duzenle = false;
          odaListeModu = false;
          acikGorevId = null;
          ciz();
          window.scrollTo(0, 0);
        };
        satir.appendChild(git);
      }
    }
    kap.appendChild(satir);
  });
}

// ---------- Kapı ve pencereler ----------
// oda.acikliklar[] = { id, tur: "kapi"|"pencere", duvar: "ust"|"alt"|"sol"|"sag", konum (cm, duvar boyunca ortası), genislik (cm) }
const DUVARLAR = [["ust", "Üst duvar"], ["alt", "Alt duvar"], ["sol", "Sol duvar"], ["sag", "Sağ duvar"]];
// Açıklık türleri. Yeni tür (ör. sürgülü kapı, balkon kapısı) eklemek için buraya bir satır eklemek yeter:
// ad, ikon, renk (planda duvar çizgisinin rengi), genislik (cm, varsayılan), duvar (eklenince başlangıç duvarı)
const ACIK_TURLERI = {
  kapi: { ad: "Kapı", ikon: "🚪", renk: "#b86b2b", genislik: 90, duvar: "alt" },
  pencere: { ad: "Pencere", ikon: "🪟", renk: "#6cc3ee", genislik: 120, duvar: "ust" }
};
function acikTuru(tur) { return ACIK_TURLERI[tur] || ACIK_TURLERI.kapi; }
const ACIK_ADIM = 10; // konum ve genişlik düğmelerinin adımı (cm)
const ACIK_MIN = 40;  // en az genişlik (cm)

function duvarUzunluk(a, olcu) {
  return ((a.duvar === "ust" || a.duvar === "alt") ? olcu.en : olcu.boy) * 100;
}

// Genişlik ve konumu duvarın içinde tut
function acikSinirla(a, olcu) {
  const uz = duvarUzunluk(a, olcu);
  a.genislik = sinirla(a.genislik, Math.min(ACIK_MIN, uz), uz);
  a.konum = sinirla(a.konum, a.genislik / 2, uz - a.genislik / 2);
}

// Kapı/pencereyi plana çizer: duvar boyunca renkli çizgi. Dokununca seçilir, sürükleyince taşınır
// (en yakın duvara yapışır, böylece başka duvara da geçirilebilir).
const ACIK_CIZGI = 7;    // çizginin kalınlığı (px)
const ACIK_TUTMA = 16;   // dokunma alanı (px)
const ACIK_TUTMA_SECILI = 28;

// Tutma alanının ve çizginin duvardaki yerini ayarlar (sürüklerken de bu çağrılır)
function acikKonumla(tut, a, olcu) {
  const gw = a.genislik / olcu.en;   // genişlik (planın yüzdesi, yatay)
  const gh = a.genislik / olcu.boy;  // genişlik (planın yüzdesi, dikey)
  const yatay = a.duvar === "ust" || a.duvar === "alt";
  const kenar = a.konum / (yatay ? olcu.en : olcu.boy) - (yatay ? gw : gh) / 2; // başlangıç (yüzde)
  const kalin = tut.classList.contains("secili") ? ACIK_TUTMA_SECILI : ACIK_TUTMA;
  const serit = tut.firstChild;
  ["left", "right", "top", "bottom", "width", "height"].forEach(k => { tut.style[k] = ""; serit.style[k] = ""; });
  if (yatay) {
    tut.style.left = kenar + "%"; tut.style.width = gw + "%"; tut.style.height = kalin + "px";
    tut.style[a.duvar === "ust" ? "top" : "bottom"] = "0";
    serit.style.left = "0"; serit.style.width = "100%"; serit.style.height = ACIK_CIZGI + "px";
    serit.style[a.duvar === "ust" ? "top" : "bottom"] = "0";
  } else {
    tut.style.top = kenar + "%"; tut.style.height = gh + "%"; tut.style.width = kalin + "px";
    tut.style[a.duvar === "sol" ? "left" : "right"] = "0";
    serit.style.top = "0"; serit.style.height = "100%"; serit.style.width = ACIK_CIZGI + "px";
    serit.style[a.duvar === "sol" ? "left" : "right"] = "0";
  }
}

function acikCiz(plan, a, olcu) {
  const tur = acikTuru(a.tur);
  const secili = acikAcikId === a.id;
  const tut = document.createElement("div");
  tut.className = "acik-tut" + (secili ? " secili" : "");
  tut.title = tur.ad;
  const serit = document.createElement("div");
  serit.className = "acik-serit";
  serit.style.background = tur.renk;
  tut.appendChild(serit);
  acikKonumla(tut, a, olcu);

  let basladi = null, tasindi = false;
  tut.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    tut.setPointerCapture(e.pointerId);
    basladi = { x: e.clientX, y: e.clientY };
    tasindi = false;
    surukluyor = true;
  };
  tut.onpointermove = e => {
    if (!basladi) return;
    if (!tasindi && Math.hypot(e.clientX - basladi.x, e.clientY - basladi.y) < 5) return; // küçük titreme sürükleme sayılmaz
    tasindi = true;
    // Parmağın plandaki yeri (cm): en yakın duvarı ve duvar boyunca konumu bul
    const r = plan.getBoundingClientRect();
    const px = (e.clientX - r.left - plan.clientLeft) / plan.clientWidth * olcu.en * 100;
    const py = (e.clientY - r.top - plan.clientTop) / plan.clientHeight * olcu.boy * 100;
    const mesafe = { sol: px, sag: olcu.en * 100 - px, ust: py, alt: olcu.boy * 100 - py };
    a.duvar = Object.keys(mesafe).reduce((en, k) => mesafe[k] < mesafe[en] ? k : en, "ust");
    a.konum = (a.duvar === "ust" || a.duvar === "alt") ? px : py;
    acikSinirla(a, olcu);
    tut.classList.add("secili");
    acikKonumla(tut, a, olcu);
  };
  tut.onpointerup = () => {
    if (!basladi) return;
    basladi = null;
    surukluyor = false;
    if (tasindi) {
      acikAcikId = a.id;
      acikBolum.acikliklar = true; // ayar satırı da açılsın
      kaydetVeCiz();
    } else {
      // Sadece dokunuldu: seç / seçimi kaldır, ayar satırını aç
      acikAcikId = secili ? null : a.id;
      if (acikAcikId) acikBolum.acikliklar = true;
      ciz();
    }
  };
  tut.onpointercancel = () => { basladi = null; surukluyor = false; };
  plan.appendChild(tut);
}

// Oda ekranındaki "Kapı ve pencereler" paneli
function acikPaneliCiz(kap, oda, olcu) {
  const liste = oda.acikliklar || [];
  if (liste.length === 0) {
    const p = document.createElement("p");
    p.textContent = "Kapı ya da pencere yok. Aşağıdan ekle, sonra plandaki çizgiyi sürükleyerek yerine koy.";
    kap.appendChild(p);
  } else {
    const ipucu = document.createElement("small");
    ipucu.textContent = "Plandaki çizgiye dokunup sürükleyerek taşıyabilirsin (başka duvara da geçer). Hassas ayar için − + düğmeleri.";
    kap.appendChild(ipucu);
  }
  liste.forEach(a => {
    const bilgi = acikTuru(a.tur);
    const duvarAd = (DUVARLAR.find(d => d[0] === a.duvar) || DUVARLAR[0])[1];
    const acik = acikAcikId === a.id;
    const satir = document.createElement("div");
    satir.className = "is-satir acik-satir";
    const ust = document.createElement("div");
    ust.className = "is-ust";
    ust.innerHTML = `<b>${bilgi.ikon} ${bilgi.ad}</b><small>${duvarAd} · ${Math.round(a.genislik)} cm</small>`;
    ust.onclick = () => { acikAcikId = acik ? null : a.id; ciz(); };
    satir.appendChild(ust);
    if (acik) {
      const yatay = a.duvar === "ust" || a.duvar === "alt";
      // Tür (kapı / pencere): yanlış eklendiyse silmeden değiştirilebilsin
      const turSec = document.createElement("select");
      turSec.className = "gorunum-sec";
      turSec.innerHTML = Object.keys(ACIK_TURLERI).map(k => `<option value="${k}">${ACIK_TURLERI[k].ad}</option>`).join("");
      turSec.value = a.tur;
      turSec.onchange = () => { a.tur = turSec.value; kaydetVeCiz(); };
      satir.appendChild(turSec);

      const duvarSec = document.createElement("select");
      duvarSec.className = "gorunum-sec";
      duvarSec.innerHTML = DUVARLAR.map(d => `<option value="${d[0]}">${d[1]}</option>`).join("");
      duvarSec.value = a.duvar;
      duvarSec.onchange = () => { a.duvar = duvarSec.value; acikSinirla(a, olcu); kaydetVeCiz(); };
      satir.appendChild(duvarSec);

      // Konum ve genişlik: − + düğmeleri
      const satirOlustur = (etiket, fark, alan) => {
        const sat = document.createElement("div");
        sat.className = "boyut-sat";
        const et = document.createElement("span");
        et.textContent = etiket;
        sat.appendChild(et);
        [["−", -ACIK_ADIM], ["+", ACIK_ADIM]].forEach(([isaret, f]) => {
          const b = document.createElement("button");
          b.className = "sekil-btn boyut-btn";
          b.textContent = isaret;
          b.onclick = () => { a[alan] += f; acikSinirla(a, olcu); kaydetVeCiz(); };
          sat.appendChild(b);
        });
        return sat;
      };
      const kutu = document.createElement("div");
      kutu.className = "boyut-kutu";
      kutu.appendChild(satirOlustur(`${yatay ? "Soldan" : "Üstten"} ${Math.round(a.konum)} cm`, ACIK_ADIM, "konum"));
      kutu.appendChild(satirOlustur(`Genişlik ${Math.round(a.genislik)} cm`, ACIK_ADIM, "genislik"));
      satir.appendChild(kutu);

      const sil = document.createElement("button");
      sil.className = "gri";
      sil.textContent = "Sil";
      sil.onclick = () => {
        if (sil.dataset.emin) {
          oda.acikliklar = oda.acikliklar.filter(x => x.id !== a.id);
          acikAcikId = null;
          kaydetVeCiz();
        } else {
          sil.dataset.emin = "1";
          sil.textContent = "Emin misin?";
        }
      };
      satir.appendChild(sil);
    }
    kap.appendChild(satir);
  });

  const ekleSatir = document.createElement("div");
  ekleSatir.className = "acik-ekle";
  Object.keys(ACIK_TURLERI).forEach(tur => {
    const v = ACIK_TURLERI[tur];
    const b = document.createElement("button");
    b.className = "ekle-btn";
    b.textContent = `+ ${v.ad} ekle`;
    b.onclick = () => {
      if (!Array.isArray(oda.acikliklar)) oda.acikliklar = [];
      const a = { id: yeniId(), tur, duvar: v.duvar, genislik: v.genislik, konum: 0 };
      a.konum = duvarUzunluk(a, olcu) / 2;
      acikSinirla(a, olcu);
      oda.acikliklar.push(a);
      acikAcikId = a.id;
      kaydetVeCiz();
    };
    ekleSatir.appendChild(b);
  });
  kap.appendChild(ekleSatir);
}

// ---------- Oda içi (plan ekranı) ----------
let odaAdDuzen = null; // adı şu an değiştirilen odanın id'si

function odaCiz(ana) {
  const oda = veri.odalar.find(o => o.id === acikOdaId);
  konumGaranti(oda);

  const ust = document.createElement("div");
  ust.className = "ust";
  const geri = document.createElement("button");
  geri.className = "geri";
  geri.textContent = "← Eve dön";
  geri.onclick = () => { acikOdaId = null; odaListeModu = false; odaAdDuzen = null; ciz(); };
  const mod = document.createElement("button");
  mod.className = "geri" + (duzenle ? " aktif" : "");
  mod.textContent = duzenle ? "✓ Bitti" : "✏️ Yerleştir";
  mod.onclick = () => { duzenle = !duzenle; panelDuzen = null; ciz(); };
  // Plan <-> görev listesi geçişi (liste: bu odadaki tüm görevler, acilden başlayarak)
  const listeBtn = document.createElement("button");
  listeBtn.className = "geri" + (odaListeModu ? " aktif" : "");
  listeBtn.textContent = odaListeModu ? "🗺 Plan" : "📋 Liste";
  listeBtn.onclick = () => { odaListeModu = !odaListeModu; duzenle = false; panelDuzen = null; ciz(); };
  // Sahne <-> Plan geçişi (sadece piksel görünümde)
  const sahneAcik = SAHNE_VAR && pikselMod && sahneModu && !duzenle && !odaListeModu;
  const sahneBtn = document.createElement("button");
  sahneBtn.className = "geri";
  sahneBtn.textContent = sahneModu ? "🗺 Plan" : "🎬 Sahne";
  sahneBtn.onclick = () => {
    sahneModu = !sahneModu;
    try { localStorage.setItem("ev-harita-sahne", sahneModu ? "1" : "0"); } catch (e) { /* sadece bu oturumda geçerli */ }
    ciz();
  };
  ust.appendChild(geri);
  ust.appendChild(listeBtn);
  if (SAHNE_VAR && pikselMod && !odaListeModu) ust.appendChild(sahneBtn);
  if (!odaListeModu) {
    // Sahnedeyken "Yerleştir": plana geçip düzenlemeyi aç
    mod.onclick = () => {
      if (SAHNE_VAR && pikselMod && sahneModu && !duzenle) { sahneModu = false; duzenle = true; } else { duzenle = !duzenle; }
      panelDuzen = null;
      ciz();
    };
    ust.appendChild(mod);
  }
  ana.appendChild(ust);

  // Oda adı: başlığa dokununca yerinde değiştirilir (ekranı kalabalıklaştıran ayrı düğme yok, yanında küçük ✏️ ipucu)
  if (odaAdDuzen === oda.id) {
    const f = document.createElement("form");
    f.className = "oda-ad-form";
    f.innerHTML = `<input name="ad" maxlength="40" required aria-label="Oda adı"><button type="submit" aria-label="Kaydet">✓</button><button type="button" class="vazgec" aria-label="Vazgeç">✕</button>`;
    f.elements.ad.value = oda.ad;
    f.onsubmit = ev => {
      ev.preventDefault();
      const yeni = f.elements.ad.value.trim();
      odaAdDuzen = null;
      if (yeni && yeni !== oda.ad) { oda.ad = yeni; kaydetVeCiz(); } else ciz();
    };
    f.querySelector(".vazgec").onclick = () => { odaAdDuzen = null; ciz(); };
    f.elements.ad.onkeydown = ev => { if (ev.key === "Escape") { odaAdDuzen = null; ciz(); } };
    ana.appendChild(f);
    setTimeout(() => { f.elements.ad.focus(); f.elements.ad.select(); }, 0);
  } else {
    const baslik = document.createElement("h2");
    baslik.className = "oda-baslik";
    baslik.innerHTML = `${guvenli(oda.ad)} <span class="duzenle-ipucu">✏️</span>`;
    baslik.setAttribute("role", "button");
    baslik.title = "Adı değiştirmek için dokun";
    baslik.onclick = () => { odaAdDuzen = oda.id; ciz(); };
    ana.appendChild(baslik);
  }

  // Liste görünümü: planın yerine bu odanın görevleri, en acilden başlayarak
  if (odaListeModu) {
    const listePanel = document.createElement("div");
    listePanel.className = "panel";
    listeIcerigiCiz(listePanel, oda.id, true);
    ana.appendChild(listePanel);
    return;
  }

  // Oda ölçüsü (metre): plan bu orana göre dikdörtgen çizilir
  const olcu = odaOlcu(oda);
  const olcusuz = !(oda.en > 0 && oda.boy > 0);
  const minW = MIN_CM / olcu.en;   // en küçük genişlik (planın yüzdesi)
  const minH = MIN_CM / olcu.boy;  // en küçük yükseklik (planın yüzdesi)
  const olcuYazi = olcusuz ? "Oda ölçüsünü gir" : `Oda ölçüsü: ${sayiYaz(olcu.en)} × ${sayiYaz(olcu.boy)} m`;
  if (bolum(ana, "olcu", olcuYazi, null)) {
    const f = document.createElement("form");
    f.className = "form olcu-form";
    f.innerHTML = `<small>Odanın gerçek ölçüsü (metre). Eşyalar gerçek boyutunda görünür.</small>
      <div class="olcu-sat">
        <label>En <input name="en" type="number" min="0.5" max="30" step="0.1" required inputmode="decimal"></label>
        <span>×</span>
        <label>Boy <input name="boy" type="number" min="0.5" max="30" step="0.1" required inputmode="decimal"></label>
        <span>m</span>
      </div>
      <button type="submit">Kaydet</button>`;
    f.elements.en.value = olcusuz ? "" : olcu.en;
    f.elements.boy.value = olcusuz ? "" : olcu.boy;
    f.onsubmit = ev => {
      ev.preventDefault();
      const en = Number(f.elements.en.value), boy = Number(f.elements.boy.value);
      if (!(en >= 0.5 && boy >= 0.5)) return;
      olcuUygula(oda, en, boy);
      acikBolum.olcu = false;
      kaydetVeCiz();
    };
    ana.appendChild(f);
  }

  // Plan alanı
  const plan = document.createElement("div");
  plan.className = "plan" + (duzenle ? " duzenleniyor" : "");
  plan.style.aspectRatio = `${olcu.en} / ${olcu.boy}`;
  if (pikselMod) {
    // Zemin dokusu: desenin 1 pikseli = 5 cm olacak şekilde ölçeklenir (genişliğin yüzdesi olarak)
    const zemin = zeminDesen(zeminTuru(oda));
    plan.classList.add("piksel-plan");
    plan.style.backgroundImage = `url(${zemin.url})`;
    plan.style.backgroundSize = `${zemin.t / (olcu.en * 100 / PIKSEL_CM) * 100}% auto`;
    plan.style.backgroundPosition = "0 0";
  }
  (oda.acikliklar || []).forEach(a => acikCiz(plan, a, olcu)); // kapı ve pencereler eşyaların altında
  oda.esyalar.forEach(g => {
    const sirali = acilSirali(g);
    const enAcil = sirali[0];
    const parca = document.createElement("div");
    parca.className = `parca sekil-${g.sekil}` + (g.id === seciliId ? " secili" : "");
    parca.style.left = g.x + "%";
    parca.style.top = g.y + "%";
    parca.style.width = g.w + "%";
    parca.style.height = g.h + "%";
    if (pikselMod) {
      // Piksel görünüm: sadece çizim (adı yazmaya gerek yok, ne olduğu belli) + sağ kenarda görev rengi noktaları.
      // Her görev için bir nokta (en acil üstte, en fazla 3); renk yeşilden kırmızıya akar.
      parca.classList.add("piksel");
      const noktalar = sirali.slice(0, 3).map(t => `<i style="background:${renk(oran(t))}"></i>`).join("");
      parca.innerHTML = `<img class="piksel-resim" alt="${guvenli(g.esya)}" src="${pikselSprite(g.tur, g.w * olcu.en, g.h * olcu.boy, g.don || 0)}">`
        + (noktalar ? `<div class="gorev-noktalar">${noktalar}</div>` : "")
        + (tozSeviye(sirali) ? tozHtml(tozSeviye(sirali)) : "")
        + (temizMi(sirali) ? parildaHtml() : "");
      if (tozSeviye(sirali)) parca.classList.add("tozlu", "tozlu-" + tozSeviye(sirali));
      if (temizMi(sirali)) parca.classList.add("temiz");
    } else {
      parca.style.background = enAcil ? renk(oran(enAcil)) : GORUNSUZ;
      parca.innerHTML = envanterSvg(g.tur, g.don) + `<b>${guvenli(g.esya)}</b><small>${enAcil ? kalanYazi(enAcil) : ""}</small>`
        + (sirali.length > 1 ? noktaHtml(sirali.map(t => renk(oran(t))), "mini") : "");
    }

    if (!duzenle) {
      parca.onclick = () => {
        seciliId = (seciliId === g.id) ? null : g.id;
        panelDuzen = null;
        ciz();
      };
    } else {
      // Sürükleyerek taşı
      parca.onpointerdown = e => {
        e.preventDefault();
        parca.setPointerCapture(e.pointerId);
        const r = plan.getBoundingClientRect();
        const bx = e.clientX, by = e.clientY, x0 = g.x, y0 = g.y;
        surukluyor = true;
        parca.classList.add("suruklenen");
        parca.onpointermove = ev => {
          g.x = sinirla(x0 + (ev.clientX - bx) / r.width * 100, 0, 100 - g.w);
          g.y = sinirla(y0 + (ev.clientY - by) / r.height * 100, 0, 100 - g.h);
          parca.style.left = g.x + "%";
          parca.style.top = g.y + "%";
        };
        parca.onpointerup = () => {
          surukluyor = false;
          parca.onpointermove = null;
          parca.onpointerup = null;
          seciliId = g.id;
          kaydetVeCiz();
        };
      };

      // Seçili eşyada köşe tutamacı: sürükleyerek boyutlandır
      if (g.id === seciliId) {
        const tutamac = document.createElement("div");
        tutamac.className = "tutamac";
        tutamac.onpointerdown = e => {
          e.preventDefault();
          e.stopPropagation();
          tutamac.setPointerCapture(e.pointerId);
          const r = plan.getBoundingClientRect();
          const bx = e.clientX, by = e.clientY, w0 = g.w, h0 = g.h;
          surukluyor = true;
          tutamac.onpointermove = ev => {
            g.w = sinirla(w0 + (ev.clientX - bx) / r.width * 100, minW, 100 - g.x);
            g.h = sinirla(h0 + (ev.clientY - by) / r.height * 100, minH, 100 - g.y);
            parca.style.width = g.w + "%";
            parca.style.height = g.h + "%";
          };
          tutamac.onpointerup = () => {
            surukluyor = false;
            tutamac.onpointermove = null;
            tutamac.onpointerup = null;
            kaydetVeCiz();
          };
        };
        parca.appendChild(tutamac);
      }
    }
    plan.appendChild(parca);
  });
  // Sahne görünümü açıksa plan yerine sahne gösterilir (atlas yüklenmediyse plana döner)
  ana.appendChild(sahneAcik ? (sahneCiz(oda, olcu) || plan) : plan);

  // Alt bilgi paneli
  const panel = document.createElement("div");
  panel.className = "panel";
  const secili = oda.esyalar.find(g => g.id === seciliId);

  if (oda.esyalar.length === 0) {
    panel.innerHTML = "<p>Bu odada henüz eşya yok. Aşağıdan ekle, sonra \"Yerleştir\" ile yerine koy.</p>";

  } else if (duzenle) {
    if (!secili) {
      panel.innerHTML = "<p>Eşyaları sürükleyip yerleştir. Bir eşyaya dokunursan şeklini ve boyutunu değiştirebilirsin.</p>";
    } else {
      panel.innerHTML = `<b>${guvenli(secili.esya)}</b>
        <small>Şekil seç. Boyutu aşağıdaki − + düğmeleriyle ya da kutunun sağ alt köşesindeki siyah noktayı sürükleyerek değiştir.</small>`;
      const sec = document.createElement("select");
      sec.className = "gorunum-sec";
      sec.innerHTML = `<option value="">Görünüm: düz kutu</option>` +
        ENVANTER.map(it => `<option value="${it.tur}">${it.ad}</option>`).join("");
      sec.value = secili.tur || "";
      sec.onchange = () => {
        const eski = envanterBul(secili.tur);
        const yeni = envanterBul(sec.value);
        if (yeni) {
          // Ad hâlâ eski türün hazır adıysa (kullanıcı özel bir ad vermediyse) adı da değiştir
          const hazirAd = eski ? secili.esya === eski.ad : ENVANTER.some(x => x.ad === secili.esya);
          if (hazirAd) secili.esya = yeni.ad;
          // Boyut ve şekil de yeni türe uysun (gerçek ölçüde; döndürülmüşse en-boy yer değiştirir)
          const b = envanterBoyut(yeni, olcu.en, olcu.boy, (secili.don || 0) % 180 === 90);
          secili.w = b.w;
          secili.h = b.h;
          secili.sekil = yeni.sekil;
          secili.x = sinirla(secili.x, 0, 100 - secili.w);
          secili.y = sinirla(secili.y, 0, 100 - secili.h);
        }
        secili.tur = sec.value || undefined;
        if (!sec.value) secili.don = undefined;
        kaydetVeCiz();
      };
      panel.appendChild(sec);
      if (secili.tur) {
        const don = document.createElement("button");
        don.className = "sekil-btn";
        don.textContent = "↻ Döndür";
        don.onclick = () => {
          // 90 derece döndür: çizim döner, kutunun gerçek eni ile boyu yer değiştirir (merkez sabit)
          const cx = secili.x + secili.w / 2, cy = secili.y + secili.h / 2;
          const enCm = secili.w * olcu.en, boyCm = secili.h * olcu.boy; // yüzde x metre = santimetre
          const w = Math.min(100, boyCm / olcu.en), h = Math.min(100, enCm / olcu.boy);
          secili.w = w;
          secili.h = h;
          secili.x = sinirla(cx - w / 2, 0, 100 - w);
          secili.y = sinirla(cy - h / 2, 0, 100 - h);
          secili.don = ((secili.don || 0) + 90) % 360;
          kaydetVeCiz();
        };
        panel.appendChild(don);
      }
      SEKILLER.forEach(([kod, ad]) => {
        const b = document.createElement("button");
        b.textContent = ad;
        b.className = "sekil-btn" + (secili.sekil === kod ? " aktif" : "");
        b.onclick = () => { secili.sekil = kod; kaydetVeCiz(); };
        panel.appendChild(b);
      });

      // Katman: üst üste binen eşyalarda hangisi üstte görünsün (listede sonra gelen üstte durur)
      const sira = document.createElement("div");
      sira.className = "boyut-kutu";
      const idx = oda.esyalar.indexOf(secili);
      [["⬆ Öne getir", idx === oda.esyalar.length - 1, "one"], ["⬇ Arkaya gönder", idx === 0, "arka"]].forEach(([yazi, pasif, yon]) => {
        const b = document.createElement("button");
        b.className = "sekil-btn";
        b.textContent = yazi;
        b.disabled = pasif;
        b.onclick = () => {
          oda.esyalar.splice(idx, 1);
          if (yon === "one") oda.esyalar.push(secili);
          else oda.esyalar.unshift(secili);
          kaydetVeCiz();
        };
        sira.appendChild(b);
      });
      panel.appendChild(sira);

      // Boyut düğmeleri: köşeden sürüklemek zor olduğunda (özellikle küçük eşyalarda) dokunarak ayarla
      const boyut = document.createElement("div");
      boyut.className = "boyut-kutu";
      [["Genişlik", "w", minW, olcu.en], ["Yükseklik", "h", minH, olcu.boy]].forEach(([ad, alan, min, metre]) => {
        const sat = document.createElement("div");
        sat.className = "boyut-sat";
        const ust = alan === "w" ? 100 - secili.x : 100 - secili.y;
        const adim = ADIM_CM / metre; // 5 cm, planın yüzdesi olarak
        [["−", -adim], ["+", adim]].forEach(([isaret, fark], i) => {
          const b = document.createElement("button");
          b.className = "sekil-btn boyut-btn";
          b.textContent = isaret;
          b.setAttribute("aria-label", `${ad} ${isaret === "+" ? "artır" : "azalt"}`);
          b.onclick = () => {
            secili[alan] = sinirla(secili[alan] + fark, min, ust);
            kaydetVeCiz();
          };
          if (i === 0) {
            const et = document.createElement("span");
            et.textContent = `${ad} ${Math.round(secili[alan] * metre)} cm`;
            sat.appendChild(et);
          }
          sat.appendChild(b);
        });
        boyut.appendChild(sat);
      });
      panel.appendChild(boyut);
    }

  } else if (!secili) {
    panel.innerHTML = "<p>Bir eşyaya dokun, görevleri burada görünsün.</p>";

  } else {
    esyaPaneliCiz(panel, oda, secili);
  }
  ana.appendChild(panel);

  // Kapı ve pencereler
  const acikSayi = (oda.acikliklar || []).length;
  if (bolum(ana, "acikliklar", "Kapı ve pencereler", acikSayi, "#6c8ebf")) {
    const acikPanel = document.createElement("div");
    acikPanel.className = "panel";
    acikPaneliCiz(acikPanel, oda, olcu);
    ana.appendChild(acikPanel);
  }

  // Oda geneli görevler (planda kutu yok: ör. ortalığın tozunu al)
  if (!duzenle) {
    if (bolum(ana, "oda", "Oda geneli görevler", oda.genel.length, listeRenk(oda.genel))) {
      const genelPanel = document.createElement("div");
      genelPanel.className = "panel";
      gorevListesi(genelPanel, oda, "genel", "oda", "Bu odanın geneline ait görev yok (ör. Ortalığın tozunu al).");
      ana.appendChild(genelPanel);
    }
  }

  // Bu odadaki tek seferlik işler (iş panosunun bu odaya ait kısmı)
  if (!duzenle) {
    if (bolum(ana, "odaIs", "Bu odadaki işler", acikIsler(oda.id).length, IS_RENGI)) {
      const isPanel = document.createElement("div");
      isPanel.className = "panel";
      isPanosuCiz(isPanel, oda.id, "oda");
      ana.appendChild(isPanel);
    }
  }

  // Yeni eşya formu (katlanır)
  if (bolum(ana, "yeniEsya", "+ Yeni eşya ekle", null)) {
    const form = document.createElement("form");
    form.className = "form";
    form.innerHTML = `<button type="button" class="bolum-btn ekle env-ac"><span class="bolum-ad">Hazır eşya seç (isteğe bağlı)</span><span class="ok">▼</span></button>
      <div class="envanter" hidden></div>
      <input id="adInput" placeholder="Eşya (ör. Kütüphane)" required>
      <input id="gorevInput" placeholder="İlk görev (boş bırakırsan sadece eşya olur)">
      <label><input id="gunInput" type="number" min="1" value="7"> günde bir (görev yazdıysan)</label>
      <label class="emek-etiket">İlk görevin emeği <select id="eforInput">${eforSecenekHtml()}</select></label>
      <button type="submit">Ekle</button>`;
    // Envanter: hazır eşya seçimi (tekrar basınca seçim kalkar)
    let seciliTur = null;
    let sonOnerilen = "";
    const envKap = form.querySelector(".envanter");
    const adKutu = form.querySelector("#adInput");
    const acBtn = form.querySelector(".env-ac");
    // Başlık düğmesi: basınca liste açılır/kapanır, seçim varsa adı görünür
    const acBaslikGuncelle = () => {
      const it = envanterBul(seciliTur);
      acBtn.innerHTML = `<span class="bolum-ad">${it ? "Hazır eşya: " + it.ad : "Hazır eşya seç (isteğe bağlı)"}</span><span class="ok">${envKap.hidden ? "▼" : "▲"}</span>`;
    };
    acBtn.onclick = () => { envKap.hidden = !envKap.hidden; acBaslikGuncelle(); };
    ENVANTER.forEach(it => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "env-btn";
      b.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${it.svg}</svg><span>${it.ad}</span>`;
      b.onclick = () => {
        const kaldir = seciliTur === it.tur;
        envKap.querySelectorAll(".env-btn").forEach(x => x.classList.remove("aktif"));
        // Ad boşsa ya da önceki önerilen addaysa yenisini yaz; kullanıcının yazdığına dokunma
        if (adKutu.value === "" || adKutu.value === sonOnerilen) adKutu.value = kaldir ? "" : it.ad;
        sonOnerilen = kaldir ? "" : it.ad;
        seciliTur = kaldir ? null : it.tur;
        if (!kaldir) b.classList.add("aktif");
        envKap.hidden = true; // seçince liste kapanır
        acBaslikGuncelle();
      };
      envKap.appendChild(b);
    });

    form.onsubmit = e => {
      e.preventDefault();
      const gorevAd = document.getElementById("gorevInput").value.trim();
      const gun = Number(document.getElementById("gunInput").value);
      if (gorevAd && !(gun > 0)) {
        const gunKutu = document.getElementById("gunInput");
        gunKutu.setCustomValidity("Görev için gün sayısı gir");
        gunKutu.reportValidity();
        gunKutu.oninput = () => gunKutu.setCustomValidity("");
        return;
      }
      const yeni = {
        id: yeniId(),
        esya: document.getElementById("adInput").value,
        gorevler: gorevAd ? [{ id: yeniId(), ad: gorevAd, gun, efor: document.getElementById("eforInput").value, sonYapilan: Date.now() }] : []
      };
      const it = envanterBul(seciliTur);
      if (it) {
        // Hazır eşya: türünü, boyutunu ve şeklini ayarla, boş bir köşeye koy
        yeni.tur = it.tur;
        const b = envanterBoyut(it, olcu.en, olcu.boy, false);
        yeni.w = b.w;
        yeni.h = b.h;
        yeni.sekil = it.sekil;
        const yer = bosYer(oda, b.w, b.h);
        yeni.x = yer.x;
        yeni.y = yer.y;
      }
      // Halı zemindedir: listenin başına konur ki diğer eşyaların altında kalsın (ekranda sonra gelen üstte durur)
      if (yeni.tur === "hali") oda.esyalar.unshift(yeni);
      else oda.esyalar.push(yeni);
      seciliId = yeni.id;
      panelDuzen = null;
      acikBolum.yeniEsya = false;
      kaydetVeCiz();
    };
    ana.appendChild(form);
  }
}

// Seçili eşyanın paneli: görev listesi + düzenleme
function esyaPaneliCiz(panel, oda, e) {
  // Eşya adını değiştirme formu
  if (panelDuzen && panelDuzen.tur === "esyaAd") {
    const f = document.createElement("form");
    f.className = "duzen-form";
    f.innerHTML = `<input name="ad" required placeholder="Eşya adı">
      <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
    f.elements.ad.value = e.esya;
    f.onsubmit = ev => {
      ev.preventDefault();
      e.esya = f.elements.ad.value.trim() || e.esya;
      panelDuzen = null;
      kaydetVeCiz();
    };
    f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
    panel.appendChild(f);
    return;
  }

  // Başlık satırı
  const baslik = document.createElement("div");
  baslik.className = "panel-baslik";
  baslik.innerHTML = `<b>${guvenli(e.esya)}</b>`;
  const adDegistir = document.createElement("button");
  adDegistir.className = "hafif";
  adDegistir.textContent = "Adı değiştir";
  adDegistir.onclick = () => { panelDuzen = { tur: "esyaAd" }; ciz(); };
  const esyaSil = document.createElement("button");
  esyaSil.className = "hafif";
  esyaSil.textContent = "Eşyayı sil";
  esyaSil.onclick = () => {
    if (esyaSil.dataset.emin) {
      oda.esyalar = oda.esyalar.filter(x => x.id !== e.id);
      seciliId = null;
      panelDuzen = null;
      kaydetVeCiz();
    } else {
      esyaSil.dataset.emin = "1";
      esyaSil.textContent = "Görevleriyle silinsin mi?";
    }
  };
  baslik.appendChild(adDegistir);
  baslik.appendChild(esyaSil);
  panel.appendChild(baslik);

  gorevListesi(panel, e, "gorevler", "esya", "Bu eşyanın görevi yok.");
}

// Bir görev listesini çizer: satırlar (Yaptım/Düzenle/Sil) + "Görev ekle".
// sahip[alan] = görev dizisi. yer = "esya" | "oda" | "ev" (aynı ekranda birden çok liste olabilir)
function gorevListesi(kap, sahip, alan, yer, bosYazi) {
  const yeniAcik = panelDuzen && panelDuzen.tur === "yeni" && panelDuzen.yer === yer;
  const sirali = [...sahip[alan]].sort((a, b) => oran(b) - oran(a));
  if (sirali.length === 0 && !yeniAcik) {
    const p = document.createElement("p");
    p.textContent = bosYazi;
    kap.appendChild(p);
  }
  sirali.forEach(t => {
    if (panelDuzen && panelDuzen.tur === "gorev" && panelDuzen.id === t.id) {
      kap.appendChild(gorevFormu(sahip, alan, t, yer));
      return;
    }
    // Kompakt satır: ad + kalan süre. Dokununca detay ve butonlar açılır.
    const acik = acikGorevId === t.id;
    const satir = document.createElement("div");
    satir.className = "gorev-satir";
    satir.style.background = renk(oran(t));
    const ust = document.createElement("div");
    ust.className = "gorev-ust";
    ust.innerHTML = `<b>${guvenli(t.ad)}</b><small>${kalanYazi(t)}</small>`;
    ust.onclick = () => { acikGorevId = acik ? null : t.id; ciz(); };
    satir.appendChild(ust);
    if (!acik) { kap.appendChild(satir); return; }

    const yapan = t.sonYapan ? " · Son yapan: " + guvenli(oyuncuAd(t.sonYapan)) : "";
    const detay = document.createElement("small");
    detay.className = "detay";
    const ef = eforBul(t.efor);
    detay.innerHTML = `${t.gun} günde bir · ${ef.kisa} · ${ef.puan} puan${yapan}`;
    satir.appendChild(detay);

    const yaptim = document.createElement("button");
    yaptim.textContent = "Yaptım";
    yaptim.onclick = () => {
      const baglam = yer === "esya" ? sahip.esya : yer === "oda" ? sahip.ad : "Ev";
      gorevYapildi(t, baglam); // puan (süre dolma oranına göre) + sayaç sıfırlama
    };
    const duzenleBtn = document.createElement("button");
    duzenleBtn.className = "gri";
    duzenleBtn.textContent = "Düzenle";
    duzenleBtn.onclick = () => { panelDuzen = { tur: "gorev", id: t.id }; ciz(); };
    const sil = document.createElement("button");
    sil.className = "gri";
    sil.textContent = "Sil";
    sil.onclick = () => {
      if (sil.dataset.emin) {
        sahip[alan] = sahip[alan].filter(x => x.id !== t.id);
        kaydetVeCiz();
      } else {
        sil.dataset.emin = "1";
        sil.textContent = "Emin misin?";
      }
    };
    satir.appendChild(yaptim);
    satir.appendChild(duzenleBtn);
    satir.appendChild(sil);
    kap.appendChild(satir);
  });

  if (yeniAcik) {
    kap.appendChild(gorevFormu(sahip, alan, null, yer));
  } else {
    const ekle = document.createElement("button");
    ekle.className = "ekle-btn";
    ekle.textContent = "+ Görev ekle";
    ekle.onclick = () => { panelDuzen = { tur: "yeni", yer }; ciz(); };
    kap.appendChild(ekle);
  }
}

// Görev ekleme / düzenleme formu (t = null ise yeni görev)
function gorevFormu(sahip, alan, t, yer) {
  const f = document.createElement("form");
  f.className = "duzen-form";
  f.innerHTML = `<input name="ad" required placeholder="Görev (ör. Tozunu al)">
    <label><input name="gun" type="number" min="1" required> günde bir</label>
    <label class="emek-etiket">Emek <select name="efor">${eforSecenekHtml()}</select></label>
    <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
  f.elements.ad.value = t ? t.ad : "";
  f.elements.gun.value = t ? t.gun : 7;
  f.elements.efor.value = eforBul(t && t.efor).id;
  f.onsubmit = ev => {
    ev.preventDefault();
    const ad = f.elements.ad.value.trim();
    const gun = Number(f.elements.gun.value);
    const efor = f.elements.efor.value;
    if (!ad || !(gun > 0)) return;
    if (t) {
      t.ad = ad;
      t.gun = gun; // sayaç sıfırlanmaz, son yapılan tarih korunur
      t.efor = efor;
    } else {
      sahip[alan].push({ id: yeniId(), ad, gun, efor, sonYapilan: Date.now() });
    }
    panelDuzen = null;
    acikGorevId = null;
    kaydetVeCiz();
  };
  f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
  return f;
}

// ---------- Puan ve ortak ev seviyesi ----------
// Puanın ölçütü emek/zaman: görevin "emek" seviyesi (çok kısa ~5 dk ... uzun 1 saat+).
// Seviye ortaktır (iki kişinin puanı toplanır); haftalık pay sadece bilgi içindir.
const EFORLAR = [
  { id: "cok-kisa", ad: "Çok kısa (~5 dk) · 1 puan", kisa: "Çok kısa", puan: 1 },
  { id: "kisa", ad: "Kısa (~15 dk) · 3 puan", kisa: "Kısa", puan: 3 },
  { id: "orta", ad: "Orta (~30 dk) · 6 puan", kisa: "Orta", puan: 6 },
  { id: "uzun", ad: "Uzun (1 saat ve üstü) · 12 puan", kisa: "Uzun", puan: 12 }
];
const PUAN_ALT_ORAN = 0.2;  // süre dolmadan yapılırsa en az bu oranda puan (art arda basarak puan toplanmasın)
const SEVIYE_ILK = 50;      // 1. seviyeden 2.'ye gereken puan
const SEVIYE_ARTIS = 25;    // her seviyede gereken puan bu kadar artar
const MAX_KAYIT = 500;     // puan günlüğünde tutulan son kayıt sayısı (eskiler toplama eklenir)
const SEVIYE_ADLARI = ["Dağınık Ev", "Toparlanan Ev", "Derli Toplu Ev", "Pırıl Pırıl Ev", "Ev Ustası", "Temizlik Efsanesi"];

function eforBul(id) {
  return EFORLAR.find(e => e.id === id) || EFORLAR[1]; // emek yazılmamışsa "Kısa"
}

function eforSecenekHtml() {
  return EFORLAR.map(e => `<option value="${e.id}">${e.ad}</option>`).join("");
}

function puanDeposu() {
  if (!veri.puan || !Array.isArray(veri.puan.kayitlar)) veri.puan = { arsiv: 0, kayitlar: [] };
  return veri.puan;
}

function toplamPuan() {
  const d = puanDeposu();
  return (d.arsiv || 0) + d.kayitlar.reduce((s, k) => s + k.p, 0);
}

// Toplam puandan seviye, bir sonraki seviyeye ilerleme ve gereken puan
function seviyeBilgi(toplam) {
  let seviye = 1, kalan = toplam, gerek = SEVIYE_ILK;
  while (kalan >= gerek) {
    kalan -= gerek;
    seviye++;
    gerek = SEVIYE_ILK + SEVIYE_ARTIS * (seviye - 1);
  }
  return { seviye, ilerleme: kalan, gerek, ad: SEVIYE_ADLARI[Math.min(seviye - 1, SEVIYE_ADLARI.length - 1)] };
}

// ---------- Oyunlaştırma: seri, haftalık ortak hedef, rozetler ----------
// Hepsi puan günlüğünden HESAPLANIR (ek veri tutulmaz). Tek kayıtlı ayar: veri.ayar = { hedef, odul } (haftalık hedef puanı + ödül yazısı).
const HEDEF_VARSAYILAN = 40; // haftalık ortak hedef (puan); ev ekranındaki kartta değiştirilebilir

function ayarlar() {
  if (!veri.ayar || typeof veri.ayar !== "object") veri.ayar = {};
  return veri.ayar;
}

function haftalikHedef() {
  const h = Number(ayarlar().hedef);
  return h > 0 ? h : HEDEF_VARSAYILAN;
}

function buHaftaPuani() {
  const bas = haftaBasiMs(0);
  return puanDeposu().kayitlar.filter(k => k.ts >= bas).reduce((s, k) => s + k.p, 0);
}

// Art arda gün serisi: bugün (ya da bugün henüz yoksa dünden geriye) her gün en az bir kayıt
function seriBilgi() {
  const gunler = new Set(puanDeposu().kayitlar.map(k => gunAnahtar(k.ts)));
  const gunAnah = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return gunAnahtar(d.getTime()); };
  const bugunVar = gunler.has(gunAnah(0));
  let n = bugunVar ? 0 : 1, seri = 0;
  while (gunler.has(gunAnah(n))) { seri++; n++; }
  let en = 0, cur = 0, onceki = null;
  [...gunler].sort().forEach(a => {
    const [y, m, g] = a.split("-").map(Number);
    const t = new Date(y, m - 1, g, 12).getTime();
    cur = (onceki !== null && Math.round((t - onceki) / GUN_MS) === 1) ? cur + 1 : 1;
    onceki = t;
    en = Math.max(en, cur);
  });
  return { seri, en: Math.max(en, seri), bugunVar };
}

// Rozetler: [simge, ad, ipucu, kazanıldı mı]
function rozetler() {
  const toplam = toplamPuan();
  const { en } = seriBilgi();
  const bas = haftaBasiMs(0);
  const buHafta = puanDeposu().kayitlar.filter(k => k.ts >= bas && !k.elle);
  const ikiKisi = OYUNCULAR.length > 1 && OYUNCULAR.every(o => buHafta.some(k => k.kim === o.id));
  return [
    ["🌱", "İlk adım", "İlk puanı kazan", toplam > 0],
    ["🧹", "Isınma", "50 puana ulaş", toplam >= 50],
    ["🏅", "Çalışkan", "250 puana ulaş", toplam >= 250],
    ["👑", "Ev efsanesi", "1000 puana ulaş", toplam >= 1000],
    ["🔥", "3 gün seri", "3 gün üst üste iş yap", en >= 3],
    ["⚡", "Haftalık seri", "7 gün üst üste iş yap", en >= 7],
    ["🌟", "İki hafta seri", "14 gün üst üste iş yap", en >= 14],
    ["🏆", "Ay boyu", "30 gün üst üste iş yap", en >= 30],
    ["🤝", "Takım", "Bu hafta ikiniz de iş yapın", ikiKisi],
    ["🎯", "Hedef", "Bu haftanın hedefini tamamla", buHaftaPuani() >= haftalikHedef()],
    ["⭐", "Seviye 5", "Seviye 5'e ulaş", seviyeBilgi(toplam).seviye >= 5]
  ];
}

// Puan ekle. baz = emek puanı, faktor = 0..1 (süre dolma oranı). Ekrana kısa bir bildirim çıkar.
function puanVer(kim, baz, faktor, ad, ref) {
  const d = puanDeposu();
  const once = seviyeBilgi(toplamPuan()).seviye;
  const haftaOnce = buHaftaPuani();
  const p = Math.max(1, Math.round(baz * faktor));
  d.kayitlar.push({ id: yeniId(), kim, p, ts: Date.now(), ad, ref });
  while (d.kayitlar.length > MAX_KAYIT) d.arsiv = (d.arsiv || 0) + d.kayitlar.shift().p;
  const sonra = seviyeBilgi(toplamPuan());
  const hedef = haftalikHedef();
  const hedefTamam = haftaOnce < hedef && haftaOnce + p >= hedef;
  const odul = String(ayarlar().odul || "").trim();
  const parcalar = [];
  if (sonra.seviye > once) parcalar.push(`🎉 Seviye atladınız! Seviye ${sonra.seviye}: ${sonra.ad}`);
  if (hedefTamam) parcalar.push(`🎯 Haftalık hedef tamam!${odul ? " Ödül: " + odul : ""}`);
  if (parcalar.length) bildirimGoster(parcalar.join(" "), `+${p} puan`);
  else bildirimGoster(`+${p} puan`);
}

// Bir işin puanını geri al (iş "geri açılınca")
function puanGeriAl(ref) {
  const d = puanDeposu();
  for (let i = d.kayitlar.length - 1; i >= 0; i--) {
    if (d.kayitlar[i].ref === ref) { d.kayitlar.splice(i, 1); return; }
  }
}

// Ekranın altında 3 saniyelik küçük bildirim
function bildirimGoster(yazi, alt) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = alt ? `${yazi} (${alt})` : yazi;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// Ev ekranının üstündeki ortak seviye kartı. Dokununca haftalık pay ve son yapılanlar açılır.
function puanKartiCiz(ana) {
  const toplam = toplamPuan();
  const b = seviyeBilgi(toplam);
  const seri = seriBilgi();
  const acik = !!acikBolum.puan;
  const kart = document.createElement("div");
  kart.className = "puan-kart";
  kart.setAttribute("role", "button");
  // Kompakt tek satır: ⭐ Sv 3 [ilerleme çubuğu] 12/100. Ayrıntı dokununca açılır.
  kart.innerHTML = `<div class="puan-ust"><b>⭐ Sv ${b.seviye}</b>
    <div class="ilerleme"><i style="width:${Math.round(b.ilerleme / b.gerek * 100)}%"></i></div>
    <small>${b.ilerleme}/${b.gerek}</small>${seri.seri > 0 ? `<span class="seri-rozet" title="Art arda ${seri.seri} gün">🔥 ${seri.seri}</span>` : ""}</div>`;
  kart.onclick = () => { acikBolum.puan = !acik; panelDuzen = null; ciz(); };

  if (acik) {
    // Bu haftanın payı (pazartesiden itibaren)
    const d = new Date();
    const haftaBasi = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
    const hafta = {};
    OYUNCULAR.forEach(o => { hafta[o.id] = 0; });
    puanDeposu().kayitlar.filter(k => k.ts >= haftaBasi && k.kim in hafta).forEach(k => { hafta[k.kim] += k.p; });
    const haftaToplam = OYUNCULAR.reduce((s, o) => s + hafta[o.id], 0);

    const detay = document.createElement("div");
    detay.className = "puan-detay";
    let html = `<p><b>${guvenli(b.ad)}</b> · Seviye ${b.seviye}</p>
      <p>Toplam <b>${toplam}</b> puan · bir sonraki seviyeye <b>${b.gerek - b.ilerleme}</b> puan kaldı</p><p class="alt-baslik">Bu hafta</p>`;
    if (haftaToplam === 0) {
      html += `<p class="sade">Bu hafta henüz puan yok.</p>`;
    } else {
      html += `<div class="pay-cubuk">${OYUNCULAR.map(o => `<span style="width:${hafta[o.id] / haftaToplam * 100}%;background:${KIME_RENK[o.id]}"></span>`).join("")}</div>
        <p class="pay-yazi">${OYUNCULAR.map(o => `<span style="color:${KIME_RENK[o.id]}">${guvenli(o.ad)}: ${hafta[o.id]} puan (%${Math.round(hafta[o.id] / haftaToplam * 100)})</span>`).join(" · ")}</p>`;
    }
    // Haftalık ortak hedef
    const hedef = haftalikHedef(), buHafta = buHaftaPuani();
    const odul = String(ayarlar().odul || "").trim();
    html += `<p class="alt-baslik">Haftalık hedef</p>
      <div class="ilerleme hedef-cubuk"><i style="width:${Math.min(100, Math.round(buHafta / hedef * 100))}%"></i></div>
      <p><b>${buHafta}</b> / ${hedef} puan${buHafta >= hedef ? " · 🎯 tamam!" : ""}</p>
      ${odul ? `<p class="sade">🎁 Ödül: ${guvenli(odul)}</p>` : `<p class="sade">Hedefi tutturunca ne yapacağınızı yazın (ör. dışarıda yemek).</p>`}
      <p class="sade">🔥 Seri: <b>${seri.seri}</b> gün${seri.bugunVar ? "" : " (bugün bir iş yapınca devam eder)"} · en uzun: ${seri.en} gün</p>`;
    detay.innerHTML = html;
    // Hedef ve ödülü düzenleme (kart tıklaması detayı kapatmasın diye tıklamalar kartta durdurulur)
    const duzenForm = document.createElement("div");
    if (panelDuzen && panelDuzen.tur === "hedef") {
      const f = document.createElement("form");
      f.className = "duzen-form";
      f.innerHTML = `<label class="emek-etiket">Haftalık hedef (puan)<input name="hedef" type="number" min="5" max="500" required></label>
        <label class="emek-etiket">Ödül (isteğe bağlı)<input name="odul" maxlength="60" placeholder="ör. Dışarıda yemek"></label>
        <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
      f.elements.hedef.value = hedef;
      f.elements.odul.value = odul;
      f.onsubmit = ev => {
        ev.preventDefault();
        const h = Math.round(Number(f.elements.hedef.value));
        if (!(h >= 5)) return;
        ayarlar().hedef = Math.min(h, 500);
        ayarlar().odul = f.elements.odul.value.trim();
        panelDuzen = null;
        kaydetVeCiz();
      };
      f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
      duzenForm.appendChild(f);
    } else {
      const btn = document.createElement("button");
      btn.className = "hafif";
      btn.type = "button";
      btn.textContent = "✏️ Hedefi / ödülü değiştir";
      btn.onclick = () => { panelDuzen = { tur: "hedef" }; ciz(); };
      duzenForm.appendChild(btn);
    }
    detay.appendChild(duzenForm);
    // Rozetler
    const roz = rozetler();
    const rozetKap = document.createElement("div");
    rozetKap.innerHTML = `<p class="alt-baslik">Rozetler (${roz.filter(r => r[3]).length}/${roz.length})</p>
      <div class="rozetler">${roz.map(r => `<span class="rozet-kutu${r[3] ? " kazanildi" : ""}" title="${guvenli(r[2])}"><em>${r[3] ? r[0] : "🔒"}</em><small>${guvenli(r[1])}</small>${r[3] ? "" : `<small class="ipucu">${guvenli(r[2])}</small>`}</span>`).join("")}</div>
      <p class="sade">Ne zaman ne yapıldığı aşağıdaki "Geçmiş" bölümünde.</p>`;
    detay.appendChild(rozetKap);
    detay.onclick = e => e.stopPropagation();
    kart.appendChild(detay);
  }
  ana.appendChild(kart);
}

// ---------- Haftalık özet ve istatistik ----------
// Kaynak: puan günlüğü (geçmişle aynı; elle kayıtlar iş sayısına girer, puan vermez) + görevlerin anlık durumu.
// Hafta pazartesi başlar. istHafta: 0 = bu hafta, 1 = geçen hafta ...
let istHafta = 0;

function haftaBasiMs(kaydir) {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) - 7 * kaydir).getTime();
}

function haftaOzeti(kaydir) {
  const bas = haftaBasiMs(kaydir);
  const son = new Date(bas); son.setDate(son.getDate() + 7); // yaz saati kaymasına karşı takvimle ekle
  const bitis = son.getTime();
  const kayit = puanDeposu().kayitlar.filter(k => k.ts >= bas && k.ts < bitis);
  const gunler = [0, 0, 0, 0, 0, 0, 0];
  kayit.forEach(k => { gunler[Math.min(6, Math.floor((k.ts - bas) / GUN_MS))]++; });
  const kisi = {};
  OYUNCULAR.forEach(o => { kisi[o.id] = { is: 0, puan: 0 }; });
  kayit.forEach(k => { if (kisi[k.kim]) { kisi[k.kim].is++; kisi[k.kim].puan += k.p; } });
  const adlar = {};
  kayit.forEach(k => { adlar[k.ad] = (adlar[k.ad] || 0) + 1; });
  const enCok = Object.entries(adlar).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return { bas, bitis, is: kayit.length, puan: kayit.reduce((s, k) => s + k.p, 0), gunler, kisi, enCok };
}

function istatistikCiz(ana) {
  const bu = haftaOzeti(0);
  if (!bolum(ana, "istatistik", "Haftalık özet ve istatistik", bu.is, "#7b4bd6")) return;

  const kap = document.createElement("div");
  kap.className = "panel istatistik";
  const o = haftaOzeti(istHafta);
  const onceki = haftaOzeti(istHafta + 1);
  const gunAd = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const bitisGun = new Date(o.bitis - GUN_MS);
  const aralik = `${tarihYazi(o.bas)} – ${tarihYazi(bitisGun.getTime())}`;
  const baslik = istHafta === 0 ? "Bu hafta" : istHafta === 1 ? "Geçen hafta" : `${istHafta} hafta önce`;
  const fark = (a, b, birim) => {
    const d = a - b;
    if (d === 0) return `önceki haftayla aynı`;
    return `önceki haftadan ${Math.abs(d)} ${birim} ${d > 0 ? "fazla ▲" : "az ▼"}`;
  };

  let html = `<div class="ist-nav"><button type="button" class="hafif" data-yon="1" aria-label="Önceki hafta">◀</button>
    <div><b>${baslik}</b><small> ${aralik}</small></div>
    <button type="button" class="hafif" data-yon="-1" aria-label="Sonraki hafta" ${istHafta === 0 ? "disabled" : ""}>▶</button></div>`;

  if (o.is === 0) {
    html += `<p class="sade">Bu haftada kayıt yok.</p>`;
  } else {
    html += `<p><b>${o.is}</b> iş · <b>${o.puan}</b> puan</p>
      <p class="sade">${fark(o.is, onceki.is, "iş")}</p>`;
    // Kişi payı (iş sayısına göre)
    html += `<div class="pay-cubuk">${OYUNCULAR.map(k => `<span style="width:${o.kisi[k.id].is / o.is * 100}%;background:${KIME_RENK[k.id]}"></span>`).join("")}</div>
      <p class="pay-yazi">${OYUNCULAR.map(k => `<span style="color:${KIME_RENK[k.id]}">${guvenli(k.ad)}: ${o.kisi[k.id].is} iş · ${o.kisi[k.id].puan} puan</span>`).join(" · ")}</p>`;
    // Günlere dağılım
    const en = Math.max(...o.gunler, 1);
    html += `<p class="alt-baslik">Hangi gün ne kadar</p><div class="ist-gunler">${o.gunler.map((n, i) =>
      `<div><span class="ist-cubuk" style="height:${Math.round(n / en * 48) + (n > 0 ? 4 : 0)}px"></span><small>${n || ""}</small><small>${gunAd[i]}</small></div>`).join("")}</div>`;
    if (o.enCok.length) {
      html += `<p class="alt-baslik">En çok yapılanlar</p>` + o.enCok.map(([ad, n]) => `<div class="gun-satir"><span class="gun-ad">${guvenli(ad)}</span><small>${n} kez</small></div>`).join("");
    }
  }

  // Son 6 haftanın gidişi (iş sayısı)
  const hafta6 = [5, 4, 3, 2, 1, 0].map(n => ({ n, ...haftaOzeti(n) }));
  const en6 = Math.max(...hafta6.map(h => h.is), 1);
  html += `<p class="alt-baslik">Son 6 hafta (iş sayısı)</p><div class="ist-gunler">${hafta6.map(h =>
    `<div><span class="ist-cubuk${h.n === istHafta ? " secili" : ""}" style="height:${Math.round(h.is / en6 * 48) + (h.is > 0 ? 4 : 0)}px"></span><small>${h.is || ""}</small><small>${tarihYazi(h.bas).replace(" ", " ")}</small></div>`).join("")}</div>`;

  // Şu anki durum: gecikenler ve en acil görevler
  const gorevler = tumGorevler(null);
  const gecikmis = gorevler.filter(g => oran(g.t) >= 1);
  html += `<p class="alt-baslik">Şu an</p><p>${gecikmis.length > 0 ? `<b>${gecikmis.length}</b> görev gecikmiş` : "Geciken görev yok 🎉"} · ${gorevler.length} tekrar eden görev</p>`;
  gorevler.slice(0, 3).filter(g => oran(g.t) > 0.5).forEach(g => {
    html += `<div class="gun-satir"><span class="nokta" style="background:${renk(oran(g.t))}"></span><span class="gun-ad">${guvenli(g.t.ad)} · ${guvenli(g.baglam)}</span><small>${kalanYazi(g.t)}</small></div>`;
  });
  html += `<p class="sade">Veriler puan günlüğünden gelir; günlük en fazla son ${MAX_KAYIT} kaydı tutar.</p>`;

  kap.innerHTML = html;
  kap.querySelectorAll("[data-yon]").forEach(b => {
    b.onclick = () => { istHafta = Math.max(0, istHafta + Number(b.dataset.yon)); ciz(); };
  });
  ana.appendChild(kap);
}

// ---------- Geçmiş (hangi gün neler yapıldı) ----------
// Kaynak: puan günlüğü (her "Yaptım" / "Yapıldı"). Ayrıca geçmişe elle kayıt eklenebilir (puan vermez).
let gecmisGun = 7; // ekranda gösterilen gün sayısı ("Daha eski" ile artar)

// Yerel takvim günü anahtarı: 2026-11-29
function gunAnahtar(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function gunEtiket(anahtar) {
  const bugun = gunAnahtar(Date.now());
  const dun = gunAnahtar(Date.now() - GUN_MS);
  if (anahtar === bugun) return "Bugün";
  if (anahtar === dun) return "Dün";
  const [y, a, g] = anahtar.split("-").map(Number);
  return new Date(y, a - 1, g).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" });
}

function gecmisCiz(ana) {
  const kayitlar = [...puanDeposu().kayitlar].sort((a, b) => b.ts - a.ts);
  const bugunSayi = kayitlar.filter(k => gunAnahtar(k.ts) === gunAnahtar(Date.now())).length;
  if (!bolum(ana, "gecmis", "Geçmiş", bugunSayi, "#2e9e3e")) return;

  const kap = document.createElement("div");
  kap.className = "panel gecmis";

  // Günlere göre grupla (yeniden eskiye)
  const gunler = [];
  kayitlar.forEach(k => {
    const a = gunAnahtar(k.ts);
    let g = gunler.find(x => x.anahtar === a);
    if (!g) { g = { anahtar: a, liste: [] }; gunler.push(g); }
    g.liste.push(k);
  });

  if (gunler.length === 0) {
    const p = document.createElement("p");
    p.textContent = "Henüz kayıt yok. Bir görevde \"Yaptım\" deyince burada gün gün görünür.";
    kap.appendChild(p);
  }
  gunler.slice(0, gecmisGun).forEach(g => {
    const toplam = g.liste.reduce((s, k) => s + k.p, 0);
    const blok = document.createElement("div");
    blok.className = "gun-blok";
    blok.innerHTML = `<div class="gun-baslik"><b>${guvenli(gunEtiket(g.anahtar))}</b><small>${g.liste.length} iş${toplam > 0 ? " · " + toplam + " puan" : ""}</small></div>`
      + g.liste.map(k => {
        const saat = new Date(k.ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
        return `<div class="gun-satir"><span class="nokta" style="background:${KIME_RENK[k.kim] || "#888"}"></span>`
          + `<span class="gun-ad">${guvenli(k.ad)}</span>`
          + `<small>${guvenli(oyuncuAd(k.kim) || "?")} · ${k.elle ? "kayıt" : saat}${k.p > 0 ? " · +" + k.p : ""}</small></div>`;
      }).join("");
    kap.appendChild(blok);
  });
  if (gunler.length > gecmisGun) {
    const daha = document.createElement("button");
    daha.className = "hafif biten-btn";
    daha.textContent = "Daha eski günler";
    daha.onclick = () => { gecmisGun += 7; ciz(); };
    kap.appendChild(daha);
  }

  // Geçmişe elle kayıt: uygulamadan önce ya da basmayı unuttuğun işler. Puan vermez.
  if (panelDuzen && panelDuzen.tur === "gecmisEkle") {
    const f = document.createElement("form");
    f.className = "duzen-form";
    f.innerHTML = `<input name="ad" required placeholder="Ne yapıldı? (ör. Banyo temizliği)">
      <label class="emek-etiket">Tarih <input name="tarih" type="date" required></label>
      <label class="emek-etiket">Kim yaptı
        <select name="kim">${OYUNCULAR.map(o => `<option value="${o.id}">${guvenli(o.ad)}</option>`).join("")}</select>
      </label>
      <small>Geçmişe eklenen kayıt puan vermez, sadece listede görünür.</small>
      <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
    f.elements.tarih.value = gunAnahtar(Date.now() - GUN_MS);
    f.elements.tarih.max = gunAnahtar(Date.now());
    f.elements.kim.value = Veri.ben();
    f.onsubmit = ev => {
      ev.preventDefault();
      const ad = f.elements.ad.value.trim();
      const [y, a, g] = f.elements.tarih.value.split("-").map(Number);
      if (!ad || !y) return;
      puanDeposu().kayitlar.push({ id: yeniId(), kim: f.elements.kim.value, p: 0, ts: new Date(y, a - 1, g, 12, 0).getTime(), ad, elle: true });
      panelDuzen = null;
      kaydetVeCiz();
    };
    f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
    kap.appendChild(f);
  } else {
    const ekle = document.createElement("button");
    ekle.className = "ekle-btn";
    ekle.textContent = "+ Geçmişe iş ekle";
    ekle.onclick = () => { panelDuzen = { tur: "gecmisEkle" }; ciz(); };
    kap.appendChild(ekle);
  }
  ana.appendChild(kap);
}

// ---------- İş panosu (tek seferlik işler) ----------
const IS_RENGI = "#e08a1e"; // iş sayısı rozetinin rengi
const KIME_RENK = { emre: "#1a73e8", irem: "#d6336c", ikisi: "#7b4bd6" };

// Açık işler (odaId verilirse sadece o odanınkiler). Önce bana/ikimize ait olanlar, sonra eskiden yeniye.
function acikIsler(odaId) {
  const ben = Veri.ben();
  const benim = i => (i.kime === ben || i.kime === "ikisi") ? 0 : 1;
  return veri.isler
    .filter(i => i.durum === "acik" && (odaId === null || i.odaId === odaId))
    .sort((a, b) => benim(a) - benim(b) || a.acilis - b.acilis);
}

function kimeYazi(k) {
  return k === "ikisi" ? "İkimiz" : oyuncuAd(k);
}

function tarihYazi(ms) {
  return new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

function odaAdiBul(odaId) {
  const o = veri.odalar.find(x => x.id === odaId);
  return o ? o.ad : "";
}

// İş panosunu çizer. odaId = null: tüm işler (ev ekranı), değilse sadece o odanın işleri. yer = "ev" | "oda"
function isPanosuCiz(kap, odaId, yer) {
  const liste = acikIsler(odaId);
  const formAcik = panelDuzen && panelDuzen.tur === "is" && panelDuzen.yer === yer;

  if (liste.length === 0 && !formAcik) {
    const p = document.createElement("p");
    p.textContent = odaId === null
      ? "Açık iş yok. Tek seferlik bir iş ya da hatırlatma ekleyebilirsin (ör. Mutfak borusu akıtıyor)."
      : "Bu odada açık iş yok.";
    kap.appendChild(p);
  }

  liste.forEach(i => {
    if (formAcik && panelDuzen.id === i.id) { kap.appendChild(isFormu(i, odaId, yer)); return; }
    const acik = acikIsId === i.id;
    const satir = document.createElement("div");
    satir.className = "is-satir";
    satir.style.borderLeftColor = KIME_RENK[i.kime] || "#888";
    const ust = document.createElement("div");
    ust.className = "is-ust";
    ust.innerHTML = `<b>${guvenli(i.baslik)}</b><span class="is-kime" style="background:${KIME_RENK[i.kime] || "#888"}">${guvenli(kimeYazi(i.kime))}</span>`;
    ust.onclick = () => { acikIsId = acik ? null : i.id; ciz(); };
    satir.appendChild(ust);
    if (acik) {
      const oda = i.odaId != null ? odaAdiBul(i.odaId) : "";
      const detay = document.createElement("div");
      detay.className = "is-detay";
      detay.innerHTML = (i.not ? `<p>${guvenli(i.not)}</p>` : "")
        + `<small>Açan: ${guvenli(oyuncuAd(i.acan) || "?")} · ${tarihYazi(i.acilis)}${oda ? " · Oda: " + guvenli(oda) : ""}</small>`;
      satir.appendChild(detay);

      const yapildi = document.createElement("button");
      yapildi.textContent = "Yapıldı ✓";
      yapildi.onclick = () => isYapildi(i);
      const duzenleBtn = document.createElement("button");
      duzenleBtn.className = "gri";
      duzenleBtn.textContent = "Düzenle";
      duzenleBtn.onclick = () => { panelDuzen = { tur: "is", yer, id: i.id }; ciz(); };
      const sil = document.createElement("button");
      sil.className = "gri";
      sil.textContent = "Sil";
      sil.onclick = () => {
        if (sil.dataset.emin) {
          veri.isler = veri.isler.filter(x => x.id !== i.id);
          acikIsId = null;
          kaydetVeCiz();
        } else {
          sil.dataset.emin = "1";
          sil.textContent = "Emin misin?";
        }
      };
      satir.appendChild(yapildi);
      satir.appendChild(duzenleBtn);
      satir.appendChild(sil);
    }
    kap.appendChild(satir);
  });

  if (formAcik && panelDuzen.id == null) {
    kap.appendChild(isFormu(null, odaId, yer));
  } else if (!formAcik) {
    const ekle = document.createElement("button");
    ekle.className = "ekle-btn";
    ekle.textContent = "+ Yeni iş ekle";
    ekle.onclick = () => { panelDuzen = { tur: "is", yer, id: null }; ciz(); };
    kap.appendChild(ekle);
  }

  // Biten işler (sadece ev ekranında): katlanır, geri açılabilir
  if (odaId === null) {
    const biten = veri.isler.filter(i => i.durum === "bitti").sort((a, b) => b.bitis - a.bitis);
    if (biten.length > 0) {
      const ac = !!acikBolum.bitenIsler;
      const b = document.createElement("button");
      b.className = "hafif biten-btn";
      b.textContent = `Biten işler (${biten.length}) ${ac ? "▲" : "▼"}`;
      b.onclick = () => { acikBolum.bitenIsler = !ac; ciz(); };
      kap.appendChild(b);
      if (ac) {
        biten.forEach(i => {
          const satir = document.createElement("div");
          satir.className = "is-satir biten";
          satir.innerHTML = `<div class="is-ust"><b>✓ ${guvenli(i.baslik)}</b><small>${guvenli(oyuncuAd(i.bitiren) || "")} · ${tarihYazi(i.bitis)}</small></div>`;
          const geri = document.createElement("button");
          geri.className = "gri";
          geri.textContent = "Geri aç";
          geri.onclick = () => {
            puanGeriAl(i.id); // geri açılan işin puanı geri alınır (tekrar tekrar basarak puan toplanmasın)
            i.durum = "acik";
            kaydetVeCiz();
          };
          const sil = document.createElement("button");
          sil.className = "gri";
          sil.textContent = "Sil";
          sil.onclick = () => {
            if (sil.dataset.emin) { veri.isler = veri.isler.filter(x => x.id !== i.id); kaydetVeCiz(); }
            else { sil.dataset.emin = "1"; sil.textContent = "Emin misin?"; }
          };
          satir.appendChild(geri);
          satir.appendChild(sil);
          kap.appendChild(satir);
        });
      }
    }
  }
}

// Yeni iş / iş düzenleme formu (i = null ise yeni iş). odaVarsayilan: oda ekranındaysak o oda hazır seçili gelir.
function isFormu(i, odaVarsayilan, yer) {
  const f = document.createElement("form");
  f.className = "duzen-form is-form";
  const odaSecenek = veri.odalar.map(o => `<option value="${o.id}">${guvenli(o.ad)}</option>`).join("");
  f.innerHTML = `<input name="baslik" required placeholder="İş (ör. Mutfak borusu akıtıyor)">
    <textarea name="not" rows="2" placeholder="Not (isteğe bağlı)"></textarea>
    <label>Emek
      <select name="efor">${eforSecenekHtml()}</select>
    </label>
    <label>Kime
      <select name="kime">
        <option value="ikisi">İkimiz</option>
        ${OYUNCULAR.map(o => `<option value="${o.id}">${guvenli(o.ad)}</option>`).join("")}
      </select>
    </label>
    <label>Oda
      <select name="oda"><option value="">(oda yok)</option>${odaSecenek}</select>
    </label>
    <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
  f.elements.baslik.value = i ? i.baslik : "";
  f.elements.not.value = i ? (i.not || "") : "";
  f.elements.kime.value = i ? i.kime : "ikisi";
  f.elements.efor.value = eforBul(i && i.efor).id;
  const odaDeger = i ? i.odaId : odaVarsayilan;
  f.elements.oda.value = odaDeger != null ? String(odaDeger) : "";
  f.onsubmit = ev => {
    ev.preventDefault();
    const baslik = f.elements.baslik.value.trim();
    if (!baslik) return;
    const oda = veri.odalar.find(o => String(o.id) === f.elements.oda.value);
    const alanlar = { baslik, not: f.elements.not.value.trim(), kime: f.elements.kime.value, efor: f.elements.efor.value, odaId: oda ? oda.id : null };
    if (i) {
      Object.assign(i, alanlar);
    } else {
      veri.isler.push({ id: yeniId(), acan: Veri.ben(), durum: "acik", acilis: Date.now(), ...alanlar });
    }
    panelDuzen = null;
    acikIsId = null;
    kaydetVeCiz();
  };
  f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
  return f;
}

// Sürüklerken veya yazı yazarken ekranı bozma
function ekranMesgul() {
  const a = document.activeElement;
  return surukluyor || (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName));
}

// Eşinden güncelleme geldi
function uzakGeldi(yeni) {
  if (ekranMesgul()) { bekleyenUzak = yeni; return; }
  veriyiDegistir(yeni);
  ciz();
}

// ---------- Görünüm ayarı ----------
function gorunumAyariCiz(ana) {
  if (!bolum(ana, "gorunum", "Görünüm", null)) return;
  const kap = document.createElement("div");
  kap.className = "panel";
  const bilgi = document.createElement("small");
  bilgi.textContent = "Piksel görünümde eşyalar ve zemin küçük piksel çizimlerle gösterilir. Klasik görünümde düz renkli kutular vardır. Bu seçim sadece bu telefonda geçerlidir.";
  kap.appendChild(bilgi);
  const seg = document.createElement("div");
  seg.className = "gorunum-seg";
  [[true, "🎮 Piksel"], [false, "🖼 Klasik"]].forEach(([deger, yazi]) => {
    const b = document.createElement("button");
    b.className = pikselMod === deger ? "aktif" : "";
    b.textContent = yazi;
    b.onclick = () => {
      pikselMod = deger;
      try { localStorage.setItem("ev-harita-piksel", deger ? "1" : "0"); } catch (e) { /* sadece bu oturumda geçerli */ }
      ciz();
    };
    seg.appendChild(b);
  });
  kap.appendChild(seg);
  if (SAHNE_VAR) {
    const atif = document.createElement("small");
    atif.textContent = "Sahne görünümündeki çizimlerin çoğu Bitglow'un \"Pixel Interior\" paketindendir (yazarın izniyle kullanılmıştır); paketin içinde olmayan eşyalar bu uygulama için çizilmiştir.";
    kap.appendChild(atif);
  }
  ana.appendChild(kap);
}

// ---------- Yedek ----------
// Her gün ilk açılışta otomatik yedek (bu telefonda, son MAX_YEDEK adet). İstenirse elle yedek ve dosya olarak indirme/yükleme.
// Geri yükleme normal bir değişiklik gibi kaydedilir: ↶ ile geri alınabilir, eşin telefonuna da yansır.
const YEDEK_ANAHTAR = "ev-harita-yedekler";
const MAX_YEDEK = 10;
let yedekAdayi = null; // dosyadan seçilen ama henüz yüklenmemiş yedek: { ad, json }

function yedekleriOku() {
  try {
    const liste = JSON.parse(localStorage.getItem(YEDEK_ANAHTAR) || "[]");
    return Array.isArray(liste) ? liste : [];
  } catch (e) { return []; }
}

// Yer yetmezse en eski yedekleri atarak yazmaya çalışır
function yedekleriYaz(liste) {
  while (liste.length > 0) {
    try { localStorage.setItem(YEDEK_ANAHTAR, JSON.stringify(liste)); return true; }
    catch (e) { liste.shift(); }
  }
  return false;
}

function yedekAl(elle) {
  try {
    const liste = yedekleriOku();
    liste.push({ gun: gunAnahtar(Date.now()), ts: Date.now(), elle: !!elle, json: JSON.stringify(veri) });
    while (liste.length > MAX_YEDEK) liste.shift();
    return yedekleriYaz(liste);
  } catch (e) { return false; }
}

function bugunYedegi() {
  const gun = gunAnahtar(Date.now());
  if (yedekleriOku().some(y => y.gun === gun && !y.elle)) return;
  yedekAl(false);
}

function yedekOzet(json) {
  try {
    const v = JSON.parse(json);
    return `${v.odalar.length} oda · ${v.odalar.reduce((s, o) => s + o.esyalar.length, 0)} eşya`;
  } catch (e) { return "okunamadı"; }
}

function yedegiYukle(json) {
  let yeni;
  try { yeni = gocYap(JSON.parse(json)); } catch (e) { yeni = null; }
  if (!yeni || !Array.isArray(yeni.odalar)) { bildirimGoster("Yedek okunamadı"); return; }
  veri = yeni;
  acikOdaId = null; seciliId = null; panelDuzen = null; duzenle = false;
  yedekAdayi = null;
  kaydetVeCiz(); // normal değişiklik: ↶ ile geri alınabilir
  bildirimGoster("Yedek yüklendi");
}

function yedekCiz(ana) {
  if (!bolum(ana, "yedek", "Yedek", null)) return;
  const kap = document.createElement("div");
  kap.className = "panel yedek";
  const bilgi = document.createElement("small");
  bilgi.textContent = `Her gün ilk açılışta otomatik yedek alınır (son ${MAX_YEDEK} yedek, bu telefonda). Geri yüklersen eşinin telefonunda da o hâle döner; ↶ ile geri alabilirsin.`;
  kap.appendChild(bilgi);

  // İki dokunuşla onay: ilk dokunuşta soru, ikincide işlem
  const onayliBtn = (yazi, sor, islem, sinif) => {
    const b = document.createElement("button");
    b.className = sinif || "gri";
    b.textContent = yazi;
    b.onclick = () => {
      if (b.dataset.emin) { islem(); } else { b.dataset.emin = "1"; b.textContent = sor; }
    };
    return b;
  };

  const liste = yedekleriOku().sort((a, b) => b.ts - a.ts);
  if (liste.length === 0) {
    const p = document.createElement("p");
    p.textContent = "Henüz yedek yok.";
    kap.appendChild(p);
  }
  liste.forEach(y => {
    const saat = new Date(y.ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    const satir = document.createElement("div");
    satir.className = "is-satir";
    satir.innerHTML = `<div class="is-ust"><b>${guvenli(gunEtiket(y.gun))} ${saat}${y.elle ? " (elle)" : ""}</b><small>${yedekOzet(y.json)}</small></div>`;
    satir.appendChild(onayliBtn("Geri yükle", "Emin misin? Eşinin telefonunda da değişir", () => yedegiYukle(y.json)));
    kap.appendChild(satir);
  });

  const butonlar = document.createElement("div");
  butonlar.className = "yedek-butonlar";
  const simdi = document.createElement("button");
  simdi.textContent = "Şimdi yedek al";
  simdi.onclick = () => { bildirimGoster(yedekAl(true) ? "Yedek alındı" : "Yedek alınamadı"); ciz(); };
  const indir = document.createElement("button");
  indir.textContent = "Dosya olarak indir";
  indir.onclick = () => {
    const blob = new Blob([JSON.stringify(veri)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ev-yedek-${gunAnahtar(Date.now())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const dosya = document.createElement("input");
  dosya.type = "file";
  dosya.accept = ".json,application/json";
  dosya.hidden = true;
  dosya.onchange = () => {
    const f = dosya.files[0];
    if (!f) return;
    const okuyucu = new FileReader();
    okuyucu.onload = () => {
      try {
        const v = JSON.parse(okuyucu.result);
        if (!v || !Array.isArray(v.odalar)) throw new Error("ev yedeği değil");
        yedekAdayi = { ad: f.name, json: okuyucu.result };
      } catch (e) {
        yedekAdayi = null;
        bildirimGoster("Bu dosya bir ev yedeği gibi görünmüyor");
      }
      ciz();
    };
    okuyucu.readAsText(f);
  };
  const yukle = document.createElement("button");
  yukle.textContent = "Dosyadan yükle";
  yukle.onclick = () => dosya.click();
  butonlar.appendChild(simdi);
  butonlar.appendChild(indir);
  butonlar.appendChild(yukle);
  butonlar.appendChild(dosya);
  kap.appendChild(butonlar);

  if (yedekAdayi) {
    const kutu = document.createElement("div");
    kutu.className = "is-satir";
    kutu.innerHTML = `<div class="is-ust"><b>${guvenli(yedekAdayi.ad)}</b><small>${yedekOzet(yedekAdayi.json)}</small></div>`;
    kutu.appendChild(onayliBtn("Bu dosyayı yükle", "Emin misin? Mevcut veri değişir", () => yedegiYukle(yedekAdayi.json)));
    const vazgec = document.createElement("button");
    vazgec.className = "gri";
    vazgec.textContent = "Vazgeç";
    vazgec.onclick = () => { yedekAdayi = null; ciz(); };
    kutu.appendChild(vazgec);
    kap.appendChild(kutu);
  }
  ana.appendChild(kap);
}

Veri.baslat(uzakGeldi, durumGuncelle);
bugunYedegi();
ciz();

setInterval(() => {
  if (ekranMesgul()) return;
  if (bekleyenUzak) { veriyiDegistir(bekleyenUzak); bekleyenUzak = null; }
  ciz();
}, 60 * 1000);

// Bekleyen güncelleme varsa meşguliyet bitince hemen uygula
setInterval(() => {
  if (bekleyenUzak && !ekranMesgul()) {
    veriyiDegistir(bekleyenUzak);
    bekleyenUzak = null;
    ciz();
  }
}, 3000);
