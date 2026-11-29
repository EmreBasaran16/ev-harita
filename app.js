let veri = Veri.oku();
let acikOdaId = null;       // null = ev özeti ekranı
let seciliId = null;        // odada seçili eşya
let duzenle = false;        // "Yerleştir" modu
let duzenleGorevId = null;  // görev bilgisi düzenlenen eşya
let surukluyor = false;
let bekleyenUzak = null;    // eşten gelen ama o an ekrana uygulanamayan güncelleme

const VARSAYILAN_W = 28; // eşya kutusu genişliği (planın yüzdesi)
const VARSAYILAN_H = 16; // eşya kutusu yüksekliği (planın yüzdesi)
const MIN_W = 10;
const MIN_H = 8;

const SEKILLER = [
  ["koseli", "▭ Köşeli"],
  ["yuvarlak", "▢ Yuvarlak köşe"],
  ["oval", "⬭ Oval"]
];

// Kullanıcının yazdığı metni güvenle ekrana basmak için
function guvenli(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Eşyanın görevi var mı? (görev adı ve gün sayısı varsa)
function gorevVar(g) {
  return Boolean(g.gorev) && g.gun > 0;
}

// Görevsiz eşyalar nötr gri, görevliler yeşil→kırmızı
function gRenk(g) {
  return gorevVar(g) ? renk(oranHesapla(g)) : "hsl(215, 12%, 48%)";
}

// 0 = yeni yapıldı, 1 = süre doldu
function oranHesapla(g) {
  if (!gorevVar(g)) return 0;
  const gecen = (Date.now() - g.sonYapilan) / GUN_MS;
  return Math.min(gecen / g.gun, 1);
}

// Yeşilden (120) kırmızıya (0) akan renk
function renk(oran) {
  return `hsl(${120 * (1 - oran)}, 65%, 40%)`;
}

function kalanYazi(g) {
  if (!gorevVar(g)) return "";
  const kalan = g.gun - (Date.now() - g.sonYapilan) / GUN_MS;
  if (kalan <= 0) return `${Math.ceil(-kalan)} gün gecikti!`;
  return `${Math.ceil(kalan)} gün kaldı`;
}

function sinirla(n, alt, ust) {
  return Math.max(alt, Math.min(ust, n));
}

// Konum, boyut ve şekli olmayan eşyalara varsayılan değer ver
function konumGaranti(oda) {
  oda.gorevler.forEach((g, i) => {
    if (typeof g.x !== "number" || typeof g.y !== "number") {
      g.x = 4 + (i % 3) * 32;
      g.y = 4 + Math.floor(i / 3) * 20;
    }
    if (typeof g.w !== "number") g.w = VARSAYILAN_W;
    if (typeof g.h !== "number") g.h = VARSAYILAN_H;
    if (!g.sekil) g.sekil = "koseli";
  });
}

function kaydetVeCiz() {
  bekleyenUzak = null;
  Veri.kaydet(veri);
  ciz();
}

function ciz() {
  const ana = document.getElementById("ana");
  ana.innerHTML = "";
  if (!Veri.ben()) { kimlikCiz(ana); return; }
  kimlikSeridi(ana);
  if (acikOdaId === null) ozetCiz(ana);
  else odaCiz(ana);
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
    // En acilden en rahata doğru sıralı; her görev için ayrı bir renk şeridi çizilir
    const gorevliler = oda.gorevler.filter(gorevVar).sort((a, b) => oranHesapla(b) - oranHesapla(a));
    if (gorevliler.length === 0) {
      const not = oda.gorevler.length ? `${oda.gorevler.length} eşya, görev yok` : "Eşya yok";
      kutu.innerHTML = `<b>${guvenli(oda.ad)}</b><div class="seritler bos"><i></i></div><small>${not}</small>`;
    } else {
      const enAcil = gorevliler[0];
      const seritler = gorevliler.map(g => `<i style="background:${renk(oranHesapla(g))}"></i>`).join("");
      kutu.innerHTML = `<b>${guvenli(oda.ad)}</b><div class="seritler">${seritler}</div><small>${guvenli(enAcil.esya)}: ${kalanYazi(enAcil)}</small>`;
    }
    kutu.onclick = () => { acikOdaId = oda.id; seciliId = null; duzenleGorevId = null; duzenle = false; ciz(); };
    izgara.appendChild(kutu);
  });
  ana.appendChild(izgara);

  const form = document.createElement("form");
  form.className = "form";
  form.innerHTML = `<h2>Yeni oda ekle</h2>
    <input id="odaAdInput" placeholder="Oda adı (ör. Çocuk odası)" required>
    <button type="submit">Oda ekle</button>`;
  form.onsubmit = e => {
    e.preventDefault();
    veri.odalar.push({ id: Date.now(), ad: document.getElementById("odaAdInput").value, gorevler: [] });
    kaydetVeCiz();
  };
  ana.appendChild(form);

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
  mod.onclick = () => { duzenle = !duzenle; duzenleGorevId = null; ciz(); };
  ust.appendChild(geri);
  ust.appendChild(mod);
  ana.appendChild(ust);

  const baslik = document.createElement("h2");
  baslik.textContent = oda.ad;
  ana.appendChild(baslik);

  // Plan alanı
  const plan = document.createElement("div");
  plan.className = "plan" + (duzenle ? " duzenleniyor" : "");
  oda.gorevler.forEach(g => {
    const parca = document.createElement("div");
    parca.className = `parca sekil-${g.sekil}` + (g.id === seciliId ? " secili" : "");
    parca.style.left = g.x + "%";
    parca.style.top = g.y + "%";
    parca.style.width = g.w + "%";
    parca.style.height = g.h + "%";
    parca.style.background = gRenk(g);
    parca.innerHTML = `<b>${guvenli(g.esya)}</b><small>${kalanYazi(g)}</small>`;

    if (!duzenle) {
      parca.onclick = () => {
        seciliId = (seciliId === g.id) ? null : g.id;
        duzenleGorevId = null;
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
            g.w = sinirla(w0 + (ev.clientX - bx) / r.width * 100, MIN_W, 100 - g.x);
            g.h = sinirla(h0 + (ev.clientY - by) / r.height * 100, MIN_H, 100 - g.y);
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
  const secili = oda.gorevler.find(g => g.id === seciliId);

  if (oda.gorevler.length === 0) {
    panel.innerHTML = "<p>Bu odada henüz eşya yok. Aşağıdan ekle, sonra \"Yerleştir\" ile yerine koy.</p>";

  } else if (duzenle) {
    if (!secili) {
      panel.innerHTML = "<p>Eşyaları sürükleyip yerleştir. Bir eşyaya dokunursan şeklini ve boyutunu değiştirebilirsin.</p>";
    } else {
      panel.innerHTML = `<b>${guvenli(secili.esya)}</b>
        <small>Şekil seç. Boyutu değiştirmek için kutunun sağ alt köşesindeki siyah noktayı sürükle.</small>`;
      SEKILLER.forEach(([kod, ad]) => {
        const b = document.createElement("button");
        b.textContent = ad;
        b.className = "sekil-btn" + (secili.sekil === kod ? " aktif" : "");
        b.onclick = () => { secili.sekil = kod; kaydetVeCiz(); };
        panel.appendChild(b);
      });
    }

  } else if (!secili) {
    panel.innerHTML = "<p>Bir eşyaya dokun, görevi burada görünsün.</p>";

  } else if (duzenleGorevId === secili.id) {
    // Görev bilgisini düzenleme formu
    panel.classList.add("renkli");
    panel.style.background = gRenk(secili);
    const f = document.createElement("form");
    f.className = "duzen-form";
    f.innerHTML = `<input name="esya" required placeholder="Eşya">
      <input name="gorev" placeholder="Görev (boş bırakırsan görevsiz eşya olur)">
      <label><input name="gun" type="number" min="1"> günde bir</label>
      <div><button type="submit">Kaydet</button> <button type="button" class="sil" id="vazgec">Vazgeç</button></div>`;
    f.elements.esya.value = secili.esya;
    f.elements.gorev.value = secili.gorev || "";
    f.elements.gun.value = secili.gun || 7;
    f.elements.gun.oninput = () => f.elements.gun.setCustomValidity("");
    f.onsubmit = e => {
      e.preventDefault();
      const gorev = f.elements.gorev.value.trim();
      const gun = Number(f.elements.gun.value);
      if (gorev && !(gun > 0)) {
        f.elements.gun.setCustomValidity("Görev için gün sayısı gir");
        f.elements.gun.reportValidity();
        return;
      }
      const oncedenVardi = gorevVar(secili);
      secili.esya = f.elements.esya.value;
      secili.gorev = gorev;
      secili.gun = gorev ? gun : null;
      // Görev yeni eklendiyse sayaç şimdiden başlasın
      if (gorev && !oncedenVardi) secili.sonYapilan = Date.now();
      duzenleGorevId = null;
      kaydetVeCiz();
    };
    f.querySelector("#vazgec").onclick = () => { duzenleGorevId = null; ciz(); };
    panel.appendChild(f);

  } else {
    panel.style.background = gRenk(secili);
    panel.classList.add("renkli");
    panel.innerHTML = gorevVar(secili)
      ? `<b>${guvenli(secili.esya)}</b><small>${guvenli(secili.gorev)} · ${secili.gun} günde bir · ${kalanYazi(secili)}${secili.sonYapan ? " · Son yapan: " + guvenli(oyuncuAd(secili.sonYapan)) : ""}</small>`
      : `<b>${guvenli(secili.esya)}</b><small>Bu eşyanın görevi yok.</small>`;

    const yaptim = document.createElement("button");
    yaptim.textContent = "Yaptım";
    yaptim.onclick = () => {
      secili.sonYapilan = Date.now();
      secili.sonYapan = Veri.ben();
      kaydetVeCiz();
    };

    const duzenleBtn = document.createElement("button");
    duzenleBtn.textContent = gorevVar(secili) ? "Düzenle" : "Görev ekle / düzenle";
    duzenleBtn.className = "sil";
    duzenleBtn.onclick = () => { duzenleGorevId = secili.id; ciz(); };

    const sil = document.createElement("button");
    sil.textContent = "Sil";
    sil.className = "sil";
    sil.onclick = () => {
      if (sil.dataset.emin) {
        oda.gorevler = oda.gorevler.filter(x => x.id !== secili.id);
        seciliId = null;
        kaydetVeCiz();
      } else {
        sil.dataset.emin = "1";
        sil.textContent = "Emin misin?";
      }
    };

    if (gorevVar(secili)) panel.appendChild(yaptim);
    panel.appendChild(duzenleBtn);
    panel.appendChild(sil);
  }
  ana.appendChild(panel);

  // Yeni görev formu
  const form = document.createElement("form");
  form.className = "form";
  form.innerHTML = `<h2>Yeni eşya / görev ekle</h2>
    <input id="adInput" placeholder="Eşya (ör. Klozet)" required>
    <input id="gorevInput" placeholder="Görev (boş bırakırsan sadece eşya olur)">
    <label><input id="gunInput" type="number" min="1" value="7"> günde bir (görev yazdıysan)</label>
    <button type="submit">Ekle</button>`;
  form.onsubmit = e => {
    e.preventDefault();
    const gorev = document.getElementById("gorevInput").value.trim();
    const gun = Number(document.getElementById("gunInput").value);
    if (gorev && !(gun > 0)) {
      const gunKutu = document.getElementById("gunInput");
      gunKutu.setCustomValidity("Görev için gün sayısı gir");
      gunKutu.reportValidity();
      gunKutu.oninput = () => gunKutu.setCustomValidity("");
      return;
    }
    const yeni = {
      id: Date.now(),
      esya: document.getElementById("adInput").value,
      gorev: gorev,
      gun: gorev ? gun : null,
      sonYapilan: Date.now()
    };
    oda.gorevler.push(yeni);
    seciliId = yeni.id;
    kaydetVeCiz();
  };
  ana.appendChild(form);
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
