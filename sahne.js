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
// KUTU MODELİ: her eşya bir kutudur. Üst yüzey (derinlik, T px) üstte, ön/yan yüz (yükseklik, F px) altta durur.
// Sprite yüksekliği = ek + T + F. "ek" = üst yüzeyin üstüne taşan parça (monitör, TV, musluk...).
// yon: "on" (ayrıntılı ön yüz) | "arka" (sade arka panel) | "yan" (sade yan panel).
const SAHNE_BOYA = {
  ahsap: { ust: "#cf9a5c", ustA: "#e0b377", on: "#a86f3a", onK: "#7a4a26", onA: "#c98f4f" },
  beyaz: { ust: "#fbfdfd", ustA: "#ffffff", on: "#e8edf0", onK: "#c3cad1", onA: "#ffffff" },
  tezgah: { ust: "#d8d2c4", ustA: "#ece8dc", on: "#a86f3a", onK: "#7a4a26", onA: "#c98f4f" },
  koyu: { ust: "#2c2f35", ustA: "#4a4e57", on: "#5b626b", onK: "#3a3f46", onA: "#8d949c" },
  cam: { ust: "#e3f1f8", ustA: "#ffffff", on: "#cfe6f3", onK: "#9fc3d8", onA: "#f3fafd", kontur: "#5b626b" },
  gri: { ust: "#c9cfd6", ustA: "#e6eaee", on: "#8d949c", onK: "#5b626b", onA: "#b3bac1" },
  kirmizi: { ust: "#e8b3ad", ustA: "#f4d4d0", on: "#c0453a", onK: "#8a2c26", onA: "#d9665c" }
};

// Ortak gövde: dış çizgi, üst yüzey + arka kenar ışığı, ön yüz, sol kenar ışığı, sağ ve alt gölge
function sahneKutu3d(c, b) {
  const { R, W, T, F, ek } = c;
  const y0 = ek, H = T + F;
  R(0, y0, W, H, b.kontur || PAL.kontur);
  R(1, y0 + 1, W - 2, Math.max(1, T - 1), b.ust);
  R(1, y0 + 1, W - 2, 1, b.ustA);
  R(1, y0 + T, W - 2, Math.max(1, F - 1), b.on);
  R(1, y0 + T, W - 2, 1, b.onK);
  if (F > 3) {
    R(1, y0 + T + 1, 1, F - 2, b.onA);
    R(W - 2, y0 + T + 1, 1, F - 2, b.onK);
    R(1, y0 + H - 2, W - 2, 1, b.onK);
  }
}

// Sade yan/arka panel: iç çerçeve çizgisi
function sahneSadePanel(c, b) {
  const { R, W, T, F, ek } = c;
  if (W < 8 || F < 9) return;
  const y = ek + T + 3, h = F - 6;
  R(3, y, W - 6, 1, b.onK); R(3, y + h - 1, W - 6, 1, b.onK);
  R(3, y, 1, h, b.onK); R(W - 4, y, 1, h, b.onK);
}

const SAHNE_MOBILYA = {
  buzdolabi: { yuk: 180, ciz: (c) => {
    const b = SAHNE_BOYA.beyaz, { R, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    if (c.yon !== "on") return sahneSadePanel(c, b);
    const y = ek + T, k = Math.round(F * 0.32);
    R(1, y + k, W - 2, 1, b.onK);
    R(W - 5, y + 4, 1, Math.max(3, k - 7), PAL.griK);
    R(W - 5, y + k + 4, 1, Math.max(5, Math.round(F * 0.22)), PAL.griK);
    R(2, y + F - 4, W - 4, 1, b.onK);
  } },
  tezgah: { yuk: 90, ciz: (c) => sahneTezgahGovde(c) },
  evye: { yuk: 90, ek: 3, ciz: (c) => {
    sahneTezgahGovde(c);
    const { R, W, T, ek } = c;
    if (T >= 5) { R(Math.floor(W / 2) - 7, ek + 2, 14, Math.max(2, T - 3), "#8ecae6"); R(Math.floor(W / 2) - 7, ek + 2, 14, 1, "#c3e6f5"); }
    R(Math.floor(W / 2), 0, 1, 3, PAL.griK); R(Math.floor(W / 2) - 1, 0, 3, 1, PAL.griK);
  } },
  ocak: { yuk: 90, ciz: (c) => {
    const b = SAHNE_BOYA.koyu, { R, P, D, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    if (T >= 7) [0.27, 0.73].forEach(f => { D(Math.round(W * f), ek + Math.round(T / 2) + 1, 2, PAL.siyah); P(Math.round(W * f), ek + Math.round(T / 2) + 1, PAL.kirmiziK); });
    else [0.27, 0.73].forEach(f => R(Math.round(W * f) - 2, ek + 1, 4, 1, PAL.kirmiziK));
    if (c.yon !== "on") return sahneSadePanel(c, b);
    const y = ek + T;
    R(3, y + 3, W - 6, Math.max(2, F - 7), PAL.siyah);
    R(4, y + 4, W - 8, 1, "#3a3f46");
    R(3, y + 2, W - 6, 1, PAL.griA);
  } },
  "camasir-makinesi": { yuk: 85, ciz: (c) => {
    const b = SAHNE_BOYA.beyaz, { R, D, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    R(2, ek + 1, W - 4, 2, PAL.griA); R(3, ek + 1, 1, 1, PAL.mavi); R(5, ek + 1, 1, 1, PAL.kirmizi);
    if (c.yon !== "on") return sahneSadePanel(c, b);
    const r = Math.max(3, Math.floor(Math.min(W - 6, F - 5) / 2));
    D(W / 2, ek + T + 2 + r, r, PAL.gri);
    D(W / 2, ek + T + 2 + r, r - 1, "#8ecae6");
    D(W / 2 - 1, ek + T + 1 + r, Math.max(1, r - 3), "#c3e6f5");
  } },
  lavabo: { yuk: 85, ek: 3, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, E, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    R(2, ek + 1, Math.max(1, W - 4), Math.max(1, T - 1), PAL.beyaz);
    if (T >= 4) E(3, ek + 2, Math.max(2, W - 6), Math.max(2, T - 3), "#8ecae6");
    R(Math.floor(W / 2), 0, 1, 3, PAL.griK); R(Math.floor(W / 2) - 1, 0, 3, 1, PAL.griK);
    if (c.yon !== "on") return sahneSadePanel(c, b);
    R(3, ek + T + 3, Math.max(1, W - 6), Math.max(1, F - 7), b.onA);
    R(Math.floor(W / 2), ek + T + 5, 1, 2, PAL.sari);
  } },
  klozet: { yuk: 75, ozel: true, ciz: ({ R, E, KUTU, W, H }) => {
    const th = Math.max(6, Math.round(H * 0.45));
    KUTU(2, 0, W - 4, th, PAL.beyaz, PAL.gri);
    R(3, 1, W - 6, 1, "#ffffff"); R(Math.floor(W / 2), 2, 1, 1, PAL.griK);
    E(0, th - 2, W, H - th + 2, PAL.gri);
    E(1, th - 1, W - 2, H - th, PAL.beyaz);
    R(3, th + 1, Math.max(1, W - 6), 1, PAL.griA);
  } },
  dus: { yuk: 200, ciz: (c) => {
    const b = SAHNE_BOYA.cam, { R, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    const y = ek + T;
    R(Math.floor(W / 3), y + 1, 1, F - 3, PAL.griA);
    R(2, y + F - 4, W - 4, 2, PAL.griA);
    R(Math.floor(W / 2) - 2, y + 4, 5, 2, PAL.griA); R(Math.floor(W / 2), y + 6, 1, 4, PAL.gri);
    R(2, y + 2, 1, F - 6, "#ffffff");
  } },
  kuvet: { yuk: 55, ciz: (c) => {
    const b = SAHNE_BOYA.beyaz, { R, E, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    if (T >= 5) { E(3, ek + 2, Math.max(2, W - 6), Math.max(2, T - 3), "#8ecae6"); }
    R(2, ek + T + 2, Math.max(1, W - 4), 1, b.onK);
    if (c.yon === "on") R(W - 6, ek + T + 4, 2, 2, PAL.griK);
  } },
  dolap: { yuk: 180, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, P, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    R(1, ek + T, W - 2, 3, b.onK);
    if (c.yon !== "on") return sahneSadePanel(c, b);
    const y = ek + T, cx = Math.floor(W / 2);
    if (W >= 14) {
      R(cx, y + 3, 1, F - 4, b.onK);
      R(3, y + 5, cx - 4, Math.max(1, F - 10), b.onA); R(cx + 2, y + 5, W - cx - 5, Math.max(1, F - 10), b.onA);
      R(3, y + 5, cx - 4, 1, b.ustA); R(cx + 2, y + 5, W - cx - 5, 1, b.ustA);
      P(cx - 2, y + Math.floor(F / 2), PAL.sari); P(cx + 2, y + Math.floor(F / 2), PAL.sari);
    } else {
      R(3, y + 5, W - 6, Math.max(1, F - 10), b.onA);
      P(W - 4, y + Math.floor(F / 2), PAL.sari);
    }
  } },
  "tv-unitesi": { yuk: 45, ek: 15, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, KUTU, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    const tw = Math.max(7, Math.round(W * 0.66)), tx = Math.floor((W - tw) / 2), ty = Math.min(2, ek);
    if (c.yon === "yan") { R(Math.floor(W / 2) - 1, 0, 3, ek + 3, PAL.siyah); }
    else {
      KUTU(tx, ty, tw, ek + 3 - ty, PAL.siyah, PAL.kontur);
      if (c.yon === "on") { R(tx + 1, ty + 1, tw - 2, Math.max(1, ek - 2 - ty), "#2f4f86"); R(tx + 2, ty + 2, Math.min(4, tw - 4), 1, "#8fb7ea"); }
      R(Math.floor(W / 2) - 2, ek + 3, 5, 1, PAL.griK);
    }
    if (c.yon === "on" && F >= 6) { R(Math.floor(W / 2), ek + T + 2, 1, F - 4, b.onK); }
    else if (c.yon !== "on") sahneSadePanel(c, b);
  } },
  "calisma-masasi": { yuk: 75, ek: 12, ciz: ({ R, P, KUTU, W, T, F, ek, yon }) => {
    const b = SAHNE_BOYA.ahsap;
    // tabla: üst yüzey + ön kenar; sonra ince bacaklar (sadece F kadar uzun)
    R(0, ek, W, T + 3, PAL.kontur);
    R(1, ek + 1, W - 2, Math.max(1, T - 1), b.ust);
    R(1, ek + 1, W - 2, 1, b.ustA);
    R(1, ek + T, W - 2, 2, b.on);
    R(1, ek + T + 2, W - 2, 1, b.onK);
    R(1, ek + T + 3, 2, Math.max(1, F - 3), PAL.ahsapK);
    R(W - 3, ek + T + 3, 2, Math.max(1, F - 3), PAL.ahsapK);
    if (F > 8) R(3, ek + T + 3, Math.max(1, W - 6), 1, PAL.ahsapK);
    const cx = Math.floor(W / 2), mw = Math.max(7, Math.min(13, Math.floor(W * 0.5)));
    const taban = ek + Math.min(T - 1, Math.max(4, Math.round(T * 0.35)));
    if (yon === "yan") { R(cx - 1, taban - 11, 3, 11, PAL.siyah); }
    else {
      KUTU(cx - Math.floor(mw / 2), taban - 11, mw, 10, PAL.siyah, PAL.kontur);
      if (yon === "on") { R(cx - Math.floor(mw / 2) + 1, taban - 10, mw - 2, 7, "#8fb7ea"); R(cx - Math.floor(mw / 2) + 2, taban - 9, 3, 1, "#d6e8fa"); }
      R(cx - 1, taban - 1, 3, 1, PAL.griK);
    }
    if (yon === "on" && T >= 8) R(cx - 3, ek + T - 4, 7, 2, PAL.griA);
  } },
  sifonyer: { yuk: 90, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    if (c.yon !== "on") return sahneSadePanel(c, b);
    const y = ek + T;
    for (let i = 0; i < 3; i++) {
      const y1 = y + 2 + Math.round((F - 4) * i / 3), h = Math.round((F - 4) / 3) - 1;
      R(3, y1, W - 6, Math.max(1, h), b.onA); R(3, y1, W - 6, 1, b.ustA); R(3, y1 + Math.max(1, h) - 1, W - 6, 1, b.onK);
      R(Math.floor(W / 2) - 1, y1 + Math.floor(h / 2), 3, 1, PAL.sari);
    }
  } },
  "bebek-yatagi": { yuk: 90, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, W, T, F, ek } = c;
    sahneKutu3d(c, { ...b, ust: "#f6e8ee", ustA: "#ffffff" });
    if (T >= 5) { R(3, ek + 2, Math.max(1, W - 6), Math.max(1, Math.min(4, T - 3)), "#ffffff"); R(3, ek + 2 + Math.min(4, T - 3), Math.max(1, W - 6), Math.max(1, T - 3 - Math.min(4, T - 3)), PAL.pembe); }
    const y = ek + T;
    R(1, y, W - 2, F - 1, b.on);
    for (let x = 3; x < W - 3; x += 3) R(x, y + 2, 1, Math.max(1, F - 5), b.onK);
    R(1, y + 1, W - 2, 1, b.ustA);
    R(1, y + F - 3, W - 2, 2, b.onK);
  } },
  yatak: { yuk: 50, ek: 12, ciz: (c) => {
    // Yandan görünüm (yatak uzunlamasına): baş ucu solda (90) ya da sağda (270)
    const b = SAHNE_BOYA.ahsap, { R, W, T, F, ek, sag } = c;
    const y0 = ek;
    R(0, y0, W, T + F, PAL.kontur);
    R(1, y0 + 1, W - 2, Math.max(1, T - 1), "#efe6d2");
    R(1, y0 + T, W - 2, Math.max(1, F - 1), b.on);
    R(1, y0 + T, W - 2, 1, b.onK); R(1, y0 + T + 1, W - 2, 1, b.ustA); R(1, y0 + F + T - 3, W - 2, 2, b.onK);
    const bas = 5, hx = sag ? W - 1 - bas : 1;
    const pw = Math.min(11, Math.floor(W * 0.2)), px = sag ? W - 2 - pw - 3 : 4;
    if (T >= 6) {
      R(px, y0 + 3, pw, Math.max(2, T - 6), "#ffffff"); R(px, y0 + 3, pw, 1, "#dfe6ee");
      const bx = sag ? 2 : px + pw + 1, bw = W - pw - 8;
      R(bx, y0 + 2, Math.max(1, bw), Math.max(2, T - 4), PAL.maviK);
      R(bx, y0 + 2, Math.max(1, bw), 2, PAL.mavi);
      for (let x = bx + 3; x < bx + bw - 1; x += 6) R(x, y0 + 4, 1, Math.max(1, T - 8), PAL.mavi);
    }
    R(sag ? W - 1 - bas : 0, 0, bas, y0 + T + F, PAL.kontur); R(sag ? W - bas : 1, 1, bas - 2, y0 + T + F - 2, b.onK);
    R(sag ? W - bas + 1 : 2, 1, 1, y0 + T + F - 3, b.onA);
    R(sag ? 0 : W - 3, y0 - 2 > 0 ? y0 - 2 : 0, 3, y0 + T + F - Math.max(0, y0 - 2), PAL.kontur); R(sag ? 1 : W - 2, y0 - 1 > 0 ? y0 - 1 : 1, 1, y0 + T + F - Math.max(1, y0 - 1) - 1, b.onK);
  } },
  "cop-kovasi": { yuk: 40, ciz: (c) => {
    const b = SAHNE_BOYA.gri, { R, W, T, ek } = c;
    sahneKutu3d(c, b);
    R(Math.floor(W / 2) - 1, ek + 1, 3, 1, PAL.griK);
  } },
  kutu: { yuk: 40, ciz: (c) => {
    const b = SAHNE_BOYA.ahsap, { R, P, W, T, F, ek } = c;
    sahneKutu3d(c, b);
    const y = ek + T, n = Math.max(1, Math.min(W - 4, F - 4));
    for (let i = 0; i < n; i++) {
      const x = 2 + Math.round(i * (W - 5) / Math.max(1, n - 1)), yy = y + 2 + Math.round(i * (F - 5) / Math.max(1, n - 1));
      P(x, yy, b.onK); P(x, y + F - 3 - (yy - y - 2), b.onK);
    }
  } }
};

function sahneTezgahGovde(c) {
  const b = SAHNE_BOYA.tezgah, { R, P, W, T, F, ek } = c;
  sahneKutu3d(c, b);
  if (c.yon !== "on") return sahneSadePanel(c, b);
  const y = ek + T, n = Math.max(1, Math.round((W - 2) / 10)), kw = Math.floor((W - 2) / n);
  for (let i = 0; i < n; i++) {
    const x = 1 + i * kw;
    R(x + 1, y + 3, kw - 2, Math.max(1, F - 6), b.onA);
    R(x + 1, y + 3, kw - 2, 1, "#e0b377");
    P(x + kw - 4, y + 6, PAL.sari);
  }
}

// Atlas çizimi seçimi: tür + dönüş + ad -> atlas parça adı (yoksa null = kodla çizilir)
function sahneAtlasAdi(g) {
  const don = (g.don || 0) % 360;
  const ad = (g.esya || "").toLowerCase();
  switch (g.tur) {
    case "yatak": return (don === 90 || don === 270) ? null : "yatak"; // yan görünüm kodla çizilir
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

// Kodla çizilen bir mobilya için sprite (tuval) üretir. fw/fd = ayak izi eni/derinliği (piksel). Yön eşya dönüşünden gelir.
const sahneMobilyaOnbellek = {};
function sahneMobilyaSprite(g, fw, fd) {
  const tur = g.tur;
  const m = SAHNE_MOBILYA[tur] || SAHNE_MOBILYA.kutu;
  const don = (((g.don || 0) % 360) + 360) % 360;
  const yon = don === 180 ? "arka" : (don === 90 || don === 270) ? "yan" : "on";
  // Yatak yan dururken baş ucu, eşyaya YAKIN olan yan duvara dönük olsun (baş ucu duvara yakın olur)
  const sag = (tur === "yatak" && yon === "yan") ? (g.x + g.w / 2) > 50 : don === 270;
  const F = Math.max(6, Math.round(m.yuk / SAHNE_PX_CM));
  const uzun = m.yuk >= 120;
  const T = Math.max(2, uzun ? Math.min(fd, 8) : Math.min(fd, 70)); // üst yüzey (derinlik) yüksekliği
  const ek = m.ek || 0;
  const W = Math.max(5, fw);
  const H = m.ozel ? F + 6 : ek + T + F;
  const anahtar = `${tur}|${W}|${H}|${T}|${yon}|${sag ? 1 : 0}`;
  if (sahneMobilyaOnbellek[anahtar]) return sahneMobilyaOnbellek[anahtar];
  return (sahneMobilyaOnbellek[anahtar] = pikselTuval(W, H, c => m.ciz({ ...c, T, F, ek, yon, sag })));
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
  // Temas gölgeleri: eşyaların tabanında yumuşak koyu leke (derinlik hissi)
  oda.esyalar.forEach(g => {
    if (g.tur === "hali" || g.tur === "alaturka") return;
    const sx = o.x0 + Math.round(g.x * wZemin / 100), sy = o.yZemin + Math.round((g.y + g.h) * hZemin / 100);
    const sw = Math.max(3, Math.round(g.w * wZemin / 100));
    k.fillStyle = "rgba(30,15,0,.16)"; k.fillRect(sx - 1, sy - 2, sw + 3, 5);
    k.fillStyle = "rgba(30,15,0,.14)"; k.fillRect(sx + 1, sy, sw + 2, 4);
  });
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
    tuval = atlasAdi ? sahneParca(atlasAdi) : sahneMobilyaSprite(g, fw, fh);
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
    const tozSv = typeof tozSeviye === "function" ? tozSeviye(sirali) : 0;
    if (tozSv) {
      kutu.classList.add("tozlu", "tozlu-" + tozSv);
      kutu.insertAdjacentHTML("beforeend", tozHtml(tozSv));
    } else if (typeof temizMi === "function" && temizMi(sirali)) {
      kutu.classList.add("temiz");
      kutu.insertAdjacentHTML("beforeend", parildaHtml());
    }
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
