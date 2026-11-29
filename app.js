let veri = Veri.oku();
let acikOdaId = null;       // null = ev özeti ekranı
let seciliId = null;        // odada seçili eşya
let duzenle = false;        // "Yerleştir" modu
let panelDuzen = null;      // panelde açık form: {tur: "yeni" | "gorev" | "esyaAd", id}
let surukluyor = false;
let acikBolum = {};         // açık katlanır bölümler: {ev: true, oda: true, yeniOda: true, yeniEsya: true}
let acikGorevId = null;     // satırı açık (butonları görünen) görev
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

function kalanYazi(t) {
  const kalan = t.gun - (Date.now() - t.sonYapilan) / GUN_MS;
  if (kalan <= 0) return `${Math.ceil(-kalan)} gün gecikti!`;
  return `${Math.ceil(kalan)} gün kaldı`;
}

// Bir eşyanın görevleri, en acilden başlayarak
function acilSirali(esya) {
  return [...esya.gorevler].sort((a, b) => oran(b) - oran(a));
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

function kaydetVeCiz() {
  bekleyenUzak = null;
  Veri.kaydet(veri);
  ciz();
}

function ciz() {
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
  serit.appendChild(degistir);
  ana.appendChild(serit);
}

// ---------- Ev özeti ----------
function ozetCiz(ana) {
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
    kutu.innerHTML = `<b>${guvenli(oda.ad)}</b>${noktalar}<small>${not}</small>`;
    kutu.onclick = () => { acikOdaId = oda.id; seciliId = null; panelDuzen = null; duzenle = false; ciz(); };
    izgara.appendChild(kutu);
  });
  ana.appendChild(izgara);

  // Tüm ev görevleri (hiçbir odaya ait değil: ör. süpür, evi sil)
  if (bolum(ana, "ev", "Evin geneline görev", veri.evGenel.length, listeRenk(veri.evGenel))) {
    const evPanel = document.createElement("div");
    evPanel.className = "panel";
    gorevListesi(evPanel, veri, "evGenel", "ev", "Henüz evin geneline görev yok (ör. Süpür, Evi sil).");
    ana.appendChild(evPanel);
  }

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
        veri = await Veri.baglan(f.querySelector("input").value);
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

// ---------- Oda içi (plan ekranı) ----------
function odaCiz(ana) {
  const oda = veri.odalar.find(o => o.id === acikOdaId);
  konumGaranti(oda);

  const ust = document.createElement("div");
  ust.className = "ust";
  const geri = document.createElement("button");
  geri.className = "geri";
  geri.textContent = "← Eve dön";
  geri.onclick = () => { acikOdaId = null; ciz(); };
  const mod = document.createElement("button");
  mod.className = "geri" + (duzenle ? " aktif" : "");
  mod.textContent = duzenle ? "✓ Bitti" : "✏️ Yerleştir";
  mod.onclick = () => { duzenle = !duzenle; panelDuzen = null; ciz(); };
  ust.appendChild(geri);
  ust.appendChild(mod);
  ana.appendChild(ust);

  const baslik = document.createElement("h2");
  baslik.textContent = oda.ad;
  ana.appendChild(baslik);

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
  oda.esyalar.forEach(g => {
    const sirali = acilSirali(g);
    const enAcil = sirali[0];
    const parca = document.createElement("div");
    parca.className = `parca sekil-${g.sekil}` + (g.id === seciliId ? " secili" : "");
    parca.style.left = g.x + "%";
    parca.style.top = g.y + "%";
    parca.style.width = g.w + "%";
    parca.style.height = g.h + "%";
    parca.style.background = enAcil ? renk(oran(enAcil)) : GORUNSUZ;
    parca.innerHTML = envanterSvg(g.tur, g.don) + `<b>${guvenli(g.esya)}</b><small>${enAcil ? kalanYazi(enAcil) : ""}</small>`
      + (sirali.length > 1 ? noktaHtml(sirali.map(t => renk(oran(t))), "mini") : "");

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
  ana.appendChild(plan);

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

  // Oda geneli görevler (planda kutu yok: ör. ortalığın tozunu al)
  if (!duzenle) {
    if (bolum(ana, "oda", "Oda geneli görevler", oda.genel.length, listeRenk(oda.genel))) {
      const genelPanel = document.createElement("div");
      genelPanel.className = "panel";
      gorevListesi(genelPanel, oda, "genel", "oda", "Bu odanın geneline ait görev yok (ör. Ortalığın tozunu al).");
      ana.appendChild(genelPanel);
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
        gorevler: gorevAd ? [{ id: yeniId(), ad: gorevAd, gun, sonYapilan: Date.now() }] : []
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
    detay.innerHTML = `${t.gun} günde bir${yapan}`;
    satir.appendChild(detay);

    const yaptim = document.createElement("button");
    yaptim.textContent = "Yaptım";
    yaptim.onclick = () => {
      t.sonYapilan = Date.now();
      t.sonYapan = Veri.ben();
      acikGorevId = null;
      kaydetVeCiz();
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
    <div><button type="submit">Kaydet</button> <button type="button" class="vazgec">Vazgeç</button></div>`;
  f.elements.ad.value = t ? t.ad : "";
  f.elements.gun.value = t ? t.gun : 7;
  f.onsubmit = ev => {
    ev.preventDefault();
    const ad = f.elements.ad.value.trim();
    const gun = Number(f.elements.gun.value);
    if (!ad || !(gun > 0)) return;
    if (t) {
      t.ad = ad;
      t.gun = gun; // sayaç sıfırlanmaz, son yapılan tarih korunur
    } else {
      sahip[alan].push({ id: yeniId(), ad, gun, sonYapilan: Date.now() });
    }
    panelDuzen = null;
    acikGorevId = null;
    kaydetVeCiz();
  };
  f.querySelector(".vazgec").onclick = () => { panelDuzen = null; ciz(); };
  return f;
}

// Sürüklerken veya yazı yazarken ekranı bozma
function ekranMesgul() {
  return surukluyor || (document.activeElement && document.activeElement.tagName === "INPUT");
}

// Eşinden güncelleme geldi
function uzakGeldi(yeni) {
  if (ekranMesgul()) { bekleyenUzak = yeni; return; }
  veri = yeni;
  ciz();
}

Veri.baslat(uzakGeldi, durumGuncelle);
ciz();

setInterval(() => {
  if (ekranMesgul()) return;
  if (bekleyenUzak) { veri = bekleyenUzak; bekleyenUzak = null; }
  ciz();
}, 60 * 1000);

// Bekleyen güncelleme varsa meşguliyet bitince hemen uygula
setInterval(() => {
  if (bekleyenUzak && !ekranMesgul()) {
    veri = bekleyenUzak;
    bekleyenUzak = null;
    ciz();
  }
}, 3000);
