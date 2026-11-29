// SAHNE GÖRÜNÜMÜ: odayı Stardew tarzı 3/4 bakışla gösterir (arka duvar + zemin + eşyalar).
// Aynı oda verisini okur (konum, boyut, ölçü); düzenleme "Plan" ekranında yapılır.
// Çizimler: (1) sahne-atlas.png = "Pixel Lands Interiors" demosundan (trislin) kırpılmış parçalar (atıf: Görünüm bölümünde),
//           (2) mutfak/banyo gibi pakette olmayan eşyalar bu dosyada kodla çizilir.
// 1 piksel = 3,125 cm (16 piksel = 50 cm). Ölçek tarayıcıda yüzdelerle yapılır, kareler netliğini korur (pixelated).
const SAHNE_PX_CM = 3.125;
const SAHNE_CERCEVE = 8;    // dış duvar kalınlığı (piksel)
const SAHNE_DUVAR_H = 48;   // arka duvarın yüksekliği (3 kare)

// ---------- Atlas (demodan kırpılmış çizimler) ----------
const SAHNE_ATLAS = {
  "yatak": [0, 0, 46, 58], "yatak-tek": [47, 0, 30, 58],
  "koltuk": [78, 0, 46, 30], "koltuk-arka": [125, 0, 47, 25], "koltuk-yan-a": [173, 0, 23, 47], "koltuk-yan-b": [197, 0, 23, 47],
  "fotel-on": [221, 0, 28, 30], "fotel-sol": [0, 59, 23, 32], "fotel-sag": [24, 59, 23, 32], "fotel-arka": [48, 59, 27, 25],
  "sandalye-on": [76, 59, 16, 30], "sandalye-yan-a": [93, 59, 16, 31], "sandalye-yan-b": [110, 59, 16, 31], "sandalye-on2": [127, 59, 16, 31],
  "masa": [144, 59, 47, 38], "komodin": [192, 59, 16, 20], "komodin-duz": [209, 59, 15, 20], "tabure": [225, 59, 14, 16],
  "kutuphane": [0, 98, 32, 44], "hali-kirmizi": [33, 98, 46, 46], "hali-mavi": [80, 98, 32, 22],
  "bitki-uzun": [113, 98, 16, 31], "saksi-cicek": [130, 98, 10, 14], "bitki-kucuk": [141, 98, 11, 14],
  "pencere": [153, 98, 18, 18], "perde": [172, 98, 24, 25], "tablo1": [197, 98, 16, 14], "tablo2": [214, 98, 16, 13],
  "kitap-acik": [231, 98, 13, 9], "kitap-yigin": [0, 145, 11, 11],
  "duvar-mavi": [12, 145, 16, 48], "duvar-tas": [29, 145, 32, 48], "zemin-tahta": [62, 145, 16, 16], "zemin-gri": [79, 145, 16, 16]
};
let sahneAtlas = null;        // yüklenen resim
let sahneAtlasHazir = false;
(function () {
  const im = new Image();
  im.onload = () => { sahneAtlas = im; sahneAtlasHazir = true; if (typeof ciz === "function") ciz(); };
  im.onerror = () => { sahneAtlasHazir = false; };
  im.src = "sahne-atlas.png";
})();

const sahneParcaOnbellek = {};
// Atlastan bir parçayı ayrı tuval olarak al
function sahneParca(ad) {
  if (sahneParcaOnbellek[ad]) return sahneParcaOnbellek[ad];
  const [x, y, w, h] = SAHNE_ATLAS[ad];
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const k = c.getContext("2d");
  k.imageSmoothingEnabled = false;
  k.drawImage(sahneAtlas, x, y, w, h, 0, 0, w, h);
  return (sahneParcaOnbellek[ad] = c);
}

// ---------- Renk yardımcıları (duvar renklendirme) ----------
function rgbHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (mx === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, l];
}
function hslRgb(h, s, l) {
  const f = n => {
    const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))));
  };
  return [f(0), f(8), f(4)];
}
// Sadece mavi tonlu pikselleri (duvar şeritleri) hedef renge çevirir; kahverengi çerçeve aynı kalır
function sahneRenklendir(tuval, hue, satCarpan, isik) {
  const k = tuval.getContext("2d");
  const id = k.getImageData(0, 0, tuval.width, tuval.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const [h, s, l] = rgbHsl(d[i], d[i + 1], d[i + 2]);
    if (h >= 165 && h <= 235 && s > 0.2) {
      const [r, g, b] = hslRgb(hue, Math.min(1, s * satCarpan), Math.max(0.05, Math.min(0.95, l + isik)));
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
  }
  k.putImageData(id, 0, 0);
}

// ---------- Oda stili ----------
const SAHNE_DUVARLAR = {
  mavi: null,
  pembe: [338, 1.0, 0.14],
  yesil: [150, 0.9, -0.06],
  krem: [40, 0.55, 0.3],
  tas: "tas"
};
function sahneDuvarTuru(oda) {
  if (oda.duvar && SAHNE_DUVARLAR[oda.duvar] !== undefined) return oda.duvar;
  const ad = (oda.ad || "").toLowerCase();
  if (/balkon/.test(ad)) return "tas";
  if (/banyo|tuvalet|wc/.test(ad)) return "mavi";
  if (/mutfak/.test(ad)) return "krem";
  if (/iş odası|çalışma/.test(ad)) return "yesil";
  if (/salon/.test(ad)) return "yesil";
  return "pembe";
}
function sahneZeminTuru(oda) {
  const ad = (oda.ad || "").toLowerCase();
  const t = zeminTuru(oda); // piksel.js: parke | fayans | beton
  if (t === "fayans") return /mutfak/.test(ad) ? "dama" : "banyo";
  return t;
}

// ---------- Kodla çizilen mobilyalar (pakette olmayanlar) ----------
// yuk = yükseklik (cm). Çizici: ön yüz y = T..H arası, üst yüzey y = 0..T arası.
function sahneTezgahCiz({ R, P, KUTU, W, H, T }, ust) {
  KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
  R(1, 1, W - 2, Math.max(1, T - 1), ust);
  R(1, T, W - 2, 1, "#b9b2a2");
  const n = Math.max(1, Math.round((W - 2) / 10)), kw = Math.floor((W - 2) / n);
  for (let i = 0; i < n; i++) {
    const x = 1 + i * kw;
    R(x, T + 2, kw - 1, Math.max(1, H - T - 4), PAL.ahsapA);
    R(x, T + 2, kw - 1, 1, "#e0b377");
    P(x + kw - 4, T + 5, PAL.sari);
  }
}
const SAHNE_MOBILYA = {
  buzdolabi: { yuk: 180, ciz: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, "#e8edf0", PAL.kontur);
    R(1, 1, W - 2, 2, "#fbfdfd");
    const k = Math.round(H * 0.32);
    R(1, k, W - 2, 1, PAL.gri);
    R(W - 5, 4, 1, Math.max(3, k - 8), PAL.griK);
    R(W - 5, k + 4, 1, Math.max(6, Math.round(H * 0.25)), PAL.griK);
    R(1, H - 3, W - 2, 2, PAL.griA);
  } },
  tezgah: { yuk: 90, ciz: (c) => sahneTezgahCiz(c, "#d8d2c4") },
  evye: { yuk: 90, ciz: (c) => {
    sahneTezgahCiz(c, "#d8d2c4");
    const { R, W, T } = c;
    R(Math.floor(W / 2) - 6, 2, 12, Math.max(1, T - 3), PAL.su);
    R(Math.floor(W / 2) + 6, 1, 2, 2, PAL.griK);
  } },
  ocak: { yuk: 90, ciz: ({ R, P, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, PAL.griK, PAL.kontur);
    R(1, 1, W - 2, Math.max(1, T - 1), PAL.siyah);
    [0.27, 0.73].forEach(f => { R(Math.round(W * f) - 2, 1, 4, Math.max(1, T - 2), PAL.kirmiziK); });
    KUTU(3, T + 4, W - 6, Math.max(3, H - T - 8), PAL.siyah, PAL.gri);
    R(3, T + 2, W - 6, 1, PAL.griA);
    P(4, 1, PAL.griA);
  } },
  "camasir-makinesi": { yuk: 85, ciz: ({ R, D, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, "#e8edf0", PAL.kontur);
    R(1, 1, W - 2, Math.max(1, T - 1), PAL.griA);
    R(3, T + 1, 2, 1, PAL.mavi); R(6, T + 1, 2, 1, PAL.kirmizi);
    const r = Math.max(3, Math.floor(Math.min(W - 6, H - T - 4) / 2));
    D(W / 2, T + 3 + r, r, PAL.gri);
    D(W / 2, T + 3 + r, r - 1, PAL.su);
  } },
  lavabo: { yuk: 85, ciz: ({ R, P, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, Math.max(1, T - 1), PAL.beyaz);
    R(3, 2, Math.max(1, W - 6), Math.max(1, T - 3), PAL.su);
    R(Math.floor(W / 2), 1, 1, 1, PAL.griK);
    R(2, T + 2, Math.max(1, W - 4), Math.max(1, H - T - 4), PAL.ahsapA);
    P(Math.floor(W / 2), T + 5, PAL.sari);
  } },
  klozet: { yuk: 75, ciz: ({ R, E, KUTU, W, H }) => {
    const th = Math.max(6, Math.round(H * 0.45));
    KUTU(2, 0, W - 4, th, PAL.beyaz, PAL.gri);
    R(Math.floor(W / 2), 2, 1, 1, PAL.griK);
    E(0, th - 2, W, H - th + 2, PAL.gri);
    E(1, th - 1, W - 2, H - th, PAL.beyaz);
    R(3, th + 1, Math.max(1, W - 6), 1, PAL.griA);
  } },
  dus: { yuk: 200, ciz: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, "#cfe6f3", PAL.griK);
    R(2, 2, W - 4, H - 4, "#e3f1f8");
    R(Math.floor(W / 3), 1, 1, H - 3, PAL.griA);
    R(Math.floor(W / 2) - 2, 4, 5, 2, PAL.griA);
    R(Math.floor(W / 2), 6, 1, 4, PAL.gri);
    R(1, H - 3, W - 2, 2, PAL.griA);
  } },
  kuvet: { yuk: 55, ciz: ({ R, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, PAL.beyaz, PAL.gri);
    R(1, 1, W - 2, Math.max(1, T - 1), "#ffffff");
    R(3, 2, Math.max(1, W - 6), Math.max(1, T - 3), PAL.su);
    R(2, T + 2, Math.max(1, W - 4), 1, PAL.griA);
    R(W - 5, T + 3, 2, 2, PAL.griK);
  } },
  dolap: { yuk: 180, ciz: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(0, 0, W, 3, PAL.ahsapK);
    if (W >= 14) {
      const cx = Math.floor(W / 2);
      R(cx, 3, 1, H - 4, PAL.ahsapK);
      R(2, 5, cx - 3, Math.max(1, H - 9), PAL.ahsapA);
      R(cx + 2, 5, W - cx - 4, Math.max(1, H - 9), PAL.ahsapA);
      P(cx - 2, Math.floor(H / 2), PAL.sari); P(cx + 2, Math.floor(H / 2), PAL.sari);
    } else {
      R(2, 5, W - 4, Math.max(1, H - 9), PAL.ahsapA);
      P(W - 4, Math.floor(H / 2), PAL.sari);
    }
  } },
  "tv-unitesi": { yuk: 95, ciz: ({ R, KUTU, W, H }) => {
    const cab = Math.max(8, Math.round(H * 0.45));
    KUTU(0, H - cab, W, cab, PAL.ahsap, PAL.kontur);
    R(1, H - cab + 1, W - 2, 1, PAL.ahsapA);
    R(Math.floor(W / 2), H - cab + 3, 1, Math.max(1, cab - 5), PAL.ahsapK);
    const tw = Math.max(8, Math.round(W * 0.7)), tx = Math.floor((W - tw) / 2);
    KUTU(tx, 0, tw, Math.max(4, H - cab - 1), PAL.siyah, PAL.kontur);
    R(tx + 1, 1, tw - 2, Math.max(2, H - cab - 3), PAL.maviK);
    R(tx + 2, 2, 3, 1, PAL.maviA);
  } },
  "calisma-masasi": { yuk: 105, ciz: ({ R, KUTU, W, H }) => {
    const mon = Math.max(8, Math.round(H * 0.38));
    const cx = Math.floor(W / 2), mw = Math.max(8, Math.min(14, Math.floor(W / 3)));
    KUTU(cx - Math.floor(mw / 2), 0, mw, mon - 1, PAL.siyah, PAL.kontur);
    R(cx - Math.floor(mw / 2) + 1, 1, mw - 2, Math.max(1, mon - 4), PAL.maviA);
    R(cx - 1, mon - 1, 2, 2, PAL.griK);
    KUTU(0, mon + 1, W, 3, PAL.ahsapA, PAL.kontur);
    R(1, mon + 4, 2, H - mon - 4, PAL.ahsapK);
    R(W - 3, mon + 4, 2, H - mon - 4, PAL.ahsapK);
    R(cx - 3, mon, 7, 1, PAL.griA);
  } },
  sifonyer: { yuk: 90, ciz: ({ R, P, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, Math.max(1, T - 1), PAL.ahsapA);
    const h = H - T;
    for (let i = 1; i <= 2; i++) R(1, T + Math.round(h * i / 3), W - 2, 1, PAL.ahsapK);
    for (let i = 0; i < 3; i++) R(Math.floor(W / 2) - 1, T + Math.round(h * (i + 0.5) / 3), 3, 1, PAL.sari);
  } },
  "bebek-yatagi": { yuk: 90, ciz: ({ R, KUTU, W, H, T }) => {
    KUTU(0, 0, W, H, PAL.ahsapA, PAL.kontur);
    R(1, 1, W - 2, Math.max(1, T - 1), "#f6e8ee");
    R(2, 2, Math.max(1, W - 4), Math.max(1, Math.min(4, T - 2)), PAL.beyaz);
    for (let x = 3; x < W - 2; x += 3) R(x, T + 1, 1, Math.max(1, H - T - 3), PAL.ahsapK);
    R(1, T, W - 2, 1, PAL.ahsapK);
    R(1, H - 3, W - 2, 2, PAL.ahsapK);
  } },
  "cop-kovasi": { yuk: 40, ciz: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.gri, PAL.kontur);
    R(0, 0, W, 3, PAL.griA);
    R(Math.floor(W / 2) - 1, 1, 3, 1, PAL.griK);
  } },
  kutu: { yuk: 40, ciz: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsapA, PAL.kontur);
    R(1, 1, W - 2, 1, "#e0b377");
    const n = Math.max(1, Math.min(W, H) - 3);
    for (let i = 0; i < n; i++) {
      const x = 1 + Math.round(i * (W - 3) / Math.max(1, n - 1)), y = 1 + Math.round(i * (H - 3) / Math.max(1, n - 1));
      P(x, y, PAL.ahsapK); P(x, H - 1 - y, PAL.ahsapK);
    }
  } }
};

// Atlas çizimi seçimi: tür + dönüş + ad -> atlas parça adı (yoksa null = kodla çizilir)
function sahneAtlasAdi(g) {
  const don = (g.don || 0) % 360;
  const ad = (g.esya || "").toLowerCase();
  switch (g.tur) {
    case "yatak": return "yatak";
    case "koltuk": return don === 180 ? "koltuk-arka" : don === 90 ? "koltuk-yan-b" : don === 270 ? "koltuk-yan-a" : "koltuk";
    case "tekli-koltuk": return don === 180 ? "fotel-arka" : don === 90 ? "fotel-sag" : don === 270 ? "fotel-sol" : "fotel-on";
    case "masa": return "masa";
    case "sandalye": return don === 90 ? "sandalye-yan-b" : don === 270 ? "sandalye-yan-a" : "sandalye-on";
    case "kutuphane": return "kutuphane";
    case "komodin": return "komodin";
    case "bitki": return /çiçek|cicek/.test(ad) ? "saksi-cicek" : "bitki-uzun";
    default: return null;
  }
}

// Kodla çizilen bir mobilya için sprite (tuval) üretir
const sahneMobilyaOnbellek = {};
function sahneMobilyaSprite(tur, wPx, dPx) {
  const m = SAHNE_MOBILYA[tur] || SAHNE_MOBILYA.kutu;
  const hPx = Math.max(6, Math.round(m.yuk / SAHNE_PX_CM));
  const uzun = m.yuk >= 120;
  const T = Math.max(2, uzun ? Math.min(3, dPx) : Math.min(dPx, 70)); // üst yüzey (derinlik) yüksekliği
  const W = Math.max(5, wPx), H = hPx + T;
  const anahtar = `${tur}|${W}|${H}|${T}`;
  if (sahneMobilyaOnbellek[anahtar]) return sahneMobilyaOnbellek[anahtar];
  return (sahneMobilyaOnbellek[anahtar] = pikselTuval(W, H, c => m.ciz({ ...c, T })));
}

// ---------- Zemin ve duvar çizimi ----------
function sahneZeminCiz(k, x0, y0, w, h, tur) {
  if (tur === "dama" || tur === "banyo") {
    const a = tur === "dama" ? "#2b2b30" : "#cfe3ee", b = tur === "dama" ? "#ecebe6" : "#e6f1f6", kb = 8;
    for (let yy = 0; yy < h; yy += kb) for (let xx = 0; xx < w; xx += kb) {
      k.fillStyle = ((xx / kb + yy / kb) % 2 === 0) ? a : b;
      k.fillRect(x0 + xx, y0 + yy, Math.min(kb, w - xx), Math.min(kb, h - yy));
      if (tur === "banyo") { k.fillStyle = "#a9c4d4"; k.fillRect(x0 + xx, y0 + yy, Math.min(kb, w - xx), 1); k.fillRect(x0 + xx, y0 + yy, 1, Math.min(kb, h - yy)); }
    }
    return;
  }
  const parca = sahneParca(tur === "beton" ? "zemin-gri" : "zemin-tahta");
  for (let yy = 0; yy < h; yy += 16) for (let xx = 0; xx < w; xx += 16) {
    k.drawImage(parca, 0, 0, Math.min(16, w - xx), Math.min(16, h - yy), x0 + xx, y0 + yy, Math.min(16, w - xx), Math.min(16, h - yy));
  }
}

function sahneDuvarCiz(k, x0, y0, w, tur) {
  const ad = tur === "tas" ? "duvar-tas" : "duvar-mavi";
  const kaynak = sahneParca(ad);
  const dilim = document.createElement("canvas");
  dilim.width = kaynak.width; dilim.height = kaynak.height;
  dilim.getContext("2d").drawImage(kaynak, 0, 0);
  const ayar = SAHNE_DUVARLAR[tur];
  if (Array.isArray(ayar)) sahneRenklendir(dilim, ayar[0], ayar[1], ayar[2]);
  for (let xx = 0; xx < w; xx += dilim.width) {
    k.drawImage(dilim, 0, 0, Math.min(dilim.width, w - xx), dilim.height, x0 + xx, y0, Math.min(dilim.width, w - xx), dilim.height);
  }
}

// Kapı ve pencereler: arka duvara (üst) gerçek çizim, diğer duvarlara çerçevede işaret
function sahneAciklikCiz(k, oda, olcu, o) {
  (oda.acikliklar || []).forEach(a => {
    const gw = Math.max(8, Math.round(a.genislik / SAHNE_PX_CM));
    const orta = Math.round(a.konum / SAHNE_PX_CM);
    const kapi = a.tur === "kapi";
    if (a.duvar === "ust") {
      const x = o.x0 + orta - Math.floor(gw / 2);
      const zeminY = o.yZemin;
      if (kapi) {
        const dh = Math.min(SAHNE_DUVAR_H - 5, 40);
        k.fillStyle = PAL.kontur; k.fillRect(x - 1, zeminY - dh - 1, gw + 2, dh + 1);
        k.fillStyle = PAL.ahsap; k.fillRect(x, zeminY - dh, gw, dh);
        k.fillStyle = PAL.ahsapA; k.fillRect(x + 2, zeminY - dh + 3, gw - 4, Math.floor(dh / 2) - 3);
        k.fillRect(x + 2, zeminY - Math.floor(dh / 2) + 1, gw - 4, Math.floor(dh / 2) - 4);
        k.fillStyle = PAL.sari; k.fillRect(x + gw - 5, zeminY - Math.floor(dh / 2), 2, 2);
      } else {
        const wh = 20, y = o.y0 + 10;
        k.fillStyle = PAL.kontur; k.fillRect(x - 1, y - 1, gw + 2, wh + 2);
        k.fillStyle = PAL.ahsap; k.fillRect(x, y, gw, wh);
        const camGenis = gw - 4, bol = Math.max(1, Math.floor(camGenis / 12));
        const pw = Math.floor((camGenis - (bol - 1) * 2) / bol);
        for (let i = 0; i < bol; i++) {
          const px = x + 2 + i * (pw + 2);
          k.fillStyle = "#7ec4ea"; k.fillRect(px, y + 2, pw, wh - 4);
          k.fillStyle = "#bfe6f7"; k.fillRect(px, y + 2, Math.max(1, pw - 2), 2);
        }
        k.fillStyle = PAL.ahsapK; k.fillRect(x - 2, y + wh, gw + 4, 2);
      }
    } else {
      // Yan ve alt duvarlar bu bakışta görünmez: çerçevede renkli işaret
      const renk = kapi ? PAL.ahsap : "#7ec4ea";
      k.fillStyle = renk;
      if (a.duvar === "alt") k.fillRect(o.x0 + orta - Math.floor(gw / 2), o.yZemin + o.hZemin, gw, SAHNE_CERCEVE);
      else if (a.duvar === "sol") k.fillRect(0, o.yZemin + orta - Math.floor(gw / 2), SAHNE_CERCEVE, gw);
      else k.fillRect(o.x0 + o.wZemin, o.yZemin + orta - Math.floor(gw / 2), SAHNE_CERCEVE, gw);
    }
  });
}

// ---------- Ana: sahneyi kur ----------
// Döner: DOM öğesi (arka plan resmi + eşya resimleri + görev noktaları). Atlas yüklenmediyse null.
function sahneCiz(oda, olcu) {
  if (!sahneAtlasHazir) return null;
  const wZemin = Math.round(olcu.en * 100 / SAHNE_PX_CM), hZemin = Math.round(olcu.boy * 100 / SAHNE_PX_CM);
  const FR = SAHNE_CERCEVE;
  const toplamW = wZemin + FR * 2, toplamH = FR + SAHNE_DUVAR_H + hZemin + FR;
  const o = { x0: FR, y0: FR, yZemin: FR + SAHNE_DUVAR_H, wZemin, hZemin };

  // Arka plan: çerçeve, duvar, zemin, halılar, kapı/pencere
  const bg = document.createElement("canvas");
  bg.width = toplamW; bg.height = toplamH;
  const k = bg.getContext("2d");
  k.imageSmoothingEnabled = false;
  k.fillStyle = "#4a2f1b"; k.fillRect(0, 0, toplamW, toplamH);
  k.fillStyle = "#6b4426"; k.fillRect(2, 2, toplamW - 4, toplamH - 4);
  sahneDuvarCiz(k, o.x0, o.y0, wZemin, sahneDuvarTuru(oda));
  sahneZeminCiz(k, o.x0, o.yZemin, wZemin, hZemin, sahneZeminTuru(oda));
  k.fillStyle = "rgba(0,0,0,.22)"; k.fillRect(o.x0, o.yZemin, wZemin, 3);        // duvar dibi gölgesi
  k.fillStyle = "rgba(0,0,0,.12)"; k.fillRect(o.x0, o.yZemin, 2, hZemin); k.fillRect(o.x0 + wZemin - 2, o.yZemin, 2, hZemin);
  // Düz zemin eşyaları (halı, alaturka)
  oda.esyalar.forEach(g => {
    if (g.tur !== "hali" && g.tur !== "alaturka") return;
    const x = o.x0 + Math.round(g.x * wZemin / 100), y = o.yZemin + Math.round(g.y * hZemin / 100);
    const w = Math.max(4, Math.round(g.w * wZemin / 100)), h = Math.max(4, Math.round(g.h * hZemin / 100));
    if (g.tur === "hali") {
      k.drawImage(sahneParca(w * h > 1400 ? "hali-kirmizi" : "hali-mavi"), x, y, w, h);
    } else {
      k.fillStyle = PAL.kontur; k.fillRect(x, y, w, h);
      k.fillStyle = PAL.beyaz; k.fillRect(x + 1, y + 1, w - 2, h - 2);
      k.fillStyle = PAL.griA; k.fillRect(x + Math.round(w * 0.2), y + 2, Math.max(2, Math.round(w * 0.22)), Math.max(3, Math.round(h * 0.26)));
      k.fillRect(x + Math.round(w * 0.58), y + 2, Math.max(2, Math.round(w * 0.22)), Math.max(3, Math.round(h * 0.26)));
      k.fillStyle = PAL.griK; k.fillRect(x + Math.round(w * 0.3), y + Math.round(h * 0.55), Math.max(2, Math.round(w * 0.4)), Math.max(2, Math.round(h * 0.28)));
    }
  });
  sahneAciklikCiz(k, oda, olcu, o);

  const kap = document.createElement("div");
  kap.className = "sahne";
  kap.style.aspectRatio = `${toplamW} / ${toplamH}`;
  const zemin = document.createElement("img");
  zemin.className = "sahne-zemin";
  zemin.alt = "";
  zemin.src = bg.toDataURL();
  kap.appendChild(zemin);

  // Eşyalar: ayak izi tabanına hizalı, alttan sıralı (arkadakiler önce çizilir)
  const liste = [];
  oda.esyalar.forEach(g => {
    if (g.tur === "hali" || g.tur === "alaturka") return;
    const fx = o.x0 + g.x * wZemin / 100, fy = o.yZemin + g.y * hZemin / 100;
    const fw = Math.max(3, Math.round(g.w * wZemin / 100)), fh = Math.max(3, Math.round(g.h * hZemin / 100));
    let tuval;
    const atlasAdi = sahneAtlasAdi(g);
    tuval = atlasAdi ? sahneParca(atlasAdi) : sahneMobilyaSprite(g.tur, fw, fh);
    const sx = fx + fw / 2 - tuval.width / 2;
    const sy = fy + fh - tuval.height;
    liste.push({ g, tuval, sx, sy, alt: fy + fh });
  });
  liste.sort((a, b) => a.alt - b.alt);
  liste.forEach(({ g, tuval, sx, sy }, i) => {
    const sirali = acilSirali(g);
    const kutu = document.createElement("div");
    kutu.className = "sahne-esya" + (g.id === seciliId ? " secili" : "");
    kutu.style.left = (sx / toplamW * 100) + "%";
    kutu.style.top = (sy / toplamH * 100) + "%";
    kutu.style.width = (tuval.width / toplamW * 100) + "%";
    kutu.style.zIndex = String(i + 1);
    const resim = document.createElement("img");
    resim.alt = g.esya;
    resim.src = tuval.toDataURL();
    kutu.appendChild(resim);
    if (sirali.length > 0) {
      const n = document.createElement("div");
      n.className = "gorev-noktalar";
      n.innerHTML = sirali.slice(0, 3).map(t => `<i style="background:${renk(oran(t))}"></i>`).join("");
      kutu.appendChild(n);
    }
    kutu.onclick = () => {
      seciliId = (seciliId === g.id) ? null : g.id;
      panelDuzen = null;
      ciz();
    };
    kap.appendChild(kutu);
  });
  return kap;
}
