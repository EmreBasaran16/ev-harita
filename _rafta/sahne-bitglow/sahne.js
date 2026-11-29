// SAHNE GÖRÜNÜMÜ: odayı Stardew tarzı 3/4 bakışla gösterir (arka duvar + zemin + eşyalar).
// Aynı oda verisini okur (konum, boyut, ölçü); düzenleme "Plan" ekranında yapılır.
// Çizimler: (1) sahne-atlas.png = "Pixel Interior" paketinden (bitglow; yazarın Emre Basaran'ın projesi için verdiği izinle) kırpılmış parçalar,
//           (2) mutfak/banyo gibi pakette olmayan eşyalar bu dosyada kodla çizilir.
// 1 piksel = 3,125 cm (16 piksel = 50 cm). Ölçek tarayıcıda yüzdelerle yapılır, kareler netliğini korur (pixelated).
const SAHNE_PX_CM = 3.125;
const SAHNE_CERCEVE = 8;    // dış duvar kalınlığı (piksel)
const SAHNE_DUVAR_H = 64;   // arka duvarın yüksekliği (4 kare: 32 renk + 32 lambri)

// ---------- Atlas (Pixel Interior paketinden kirpilmis cizimler) ----------
const SAHNE_ATLAS = {
  "yatak-cift-mavi": [0, 0, 48, 56],
  "yatak-tek-mavi": [49, 0, 32, 56],
  "yatak-cift-kirmizi": [82, 0, 48, 56],
  "yatak-tek-kirmizi": [131, 0, 32, 56],
  "dolap-kapali": [164, 0, 48, 64],
  "dolap-acik": [213, 0, 64, 64],
  "sifonyer": [278, 0, 48, 40],
  "komodin-a": [327, 0, 16, 20],
  "komodin-b": [344, 0, 14, 20],
  "koltuk-on": [359, 0, 48, 32],
  "koltuk-arka": [408, 0, 48, 32],
  "koltuk-yan-a": [457, 0, 31, 48],
  "koltuk-yan-b": [0, 65, 31, 48],
  "fotel-on": [32, 65, 32, 32],
  "fotel-arka": [65, 65, 32, 32],
  "fotel-yan-a": [98, 65, 31, 32],
  "fotel-yan-b": [130, 65, 31, 32],
  "masa-on": [162, 65, 48, 32],
  "masa-arka": [211, 65, 48, 32],
  "masa-yan-a": [260, 65, 28, 48],
  "masa-yan-b": [289, 65, 28, 48],
  "masa-yuvarlak": [318, 65, 32, 32],
  "sandalye-0": [351, 65, 16, 32],
  "sandalye-1": [368, 65, 16, 32],
  "sandalye-2": [385, 65, 16, 25],
  "sandalye-3": [402, 65, 16, 25],
  "sandalye-4": [419, 65, 16, 32],
  "sandalye-yan": [436, 65, 16, 32],
  "hali-krem-yatay": [0, 114, 64, 32],
  "hali-krem-dikey": [65, 114, 32, 64],
  "hali-desen-yatay": [98, 114, 64, 32],
  "hali-kirmizi-yatay": [163, 114, 64, 32],
  "hali-kirmizi-dikey": [228, 114, 32, 64],
  "hali-yuvarlak": [261, 114, 48, 32],
  "tv-kapali": [310, 114, 36, 20],
  "tv-acik": [347, 114, 36, 20],
  "kutuphane-on": [384, 114, 48, 48],
  "kutuphane-arka": [433, 114, 48, 48],
  "kutuphane-yan": [482, 114, 16, 48],
  "dolap2-on": [0, 179, 48, 45],
  "dolap2-yan": [49, 179, 16, 44],
  "dolap2-arka": [66, 179, 48, 45],
  "konsol-on": [115, 179, 48, 25],
  "konsol-cekmece": [164, 179, 48, 25],
  "konsol-yan": [213, 179, 16, 36],
  "konsol-arka": [230, 179, 48, 25],
  "buzdolabi-beyaz": [279, 179, 24, 56],
  "buzdolabi-celik": [304, 179, 32, 61],
  "ocak": [337, 179, 32, 42],
  "evye": [370, 179, 32, 16],
  "tezgah-alt-sira": [0, 241, 128, 23],
  "tezgah-ust-sira": [129, 241, 128, 23],
  "kuvet-bos": [258, 241, 65, 32],
  "kuvet-dolu": [324, 241, 65, 32],
  "lavabo": [390, 241, 32, 21],
  "klozet": [423, 241, 22, 44],
  "lamba-beyaz": [446, 241, 16, 47],
  "lamba-koyu": [463, 241, 16, 46],
  "bitki-yaprak": [480, 241, 15, 30],
  "bitki-sarkan": [0, 289, 16, 31],
  "bitki-yuvarlak": [17, 289, 16, 31],
  "tablo-1": [34, 289, 32, 16],
  "tablo-2": [67, 289, 32, 16],
  "ayna": [100, 289, 16, 46],
  "kapi-kapali": [117, 289, 30, 48],
  "kapi-acik": [148, 289, 30, 51],
  "pencere": [179, 289, 48, 30],
  "duvar-sari": [228, 289, 64, 32],
  "duvar-turkuaz": [293, 289, 64, 32],
  "duvar-beyaz": [358, 289, 64, 32],
  "lambri-gri": [423, 289, 64, 32],
  "lambri-turuncu": [0, 341, 64, 32],
  "lambri-kahve": [65, 341, 64, 32],
  "zemin-acik-ahsap": [130, 341, 64, 48],
  "zemin-beyaz-tas": [195, 341, 64, 48],
  "zemin-koyu-ahsap": [260, 341, 64, 48],
  "duvar-pembe": [325, 341, 64, 32],
  "duvar-yesil": [390, 341, 64, 32],
  "duvar-gri": [0, 390, 64, 32],
  "zemin-fayans-beyaz": [65, 390, 64, 48],
  "zemin-fayans-gri": [130, 390, 64, 48],
  "zemin-fayans-koyu": [195, 390, 64, 48],
  "zemin-dilim-acik-ahsap": [260, 390, 32, 16],
  "zemin-dilim-beyaz-tas": [293, 390, 32, 16],
  "zemin-dilim-koyu-ahsap": [326, 390, 32, 16],
  "zemin-dilim-fayans-beyaz": [359, 390, 16, 16],
  "zemin-dilim-fayans-gri": [376, 390, 16, 16],
  "zemin-dilim-fayans-koyu": [393, 390, 16, 16]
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

// ---------- Oda stili (paketin duvar ve zemin parçaları) ----------
// duvar = üst renk dilimi (64x32), lambri = alt dilim (64x32; banyoda "fayans" = fayans zeminin üst yarısı), zemin = 64x48 döşeme.
const SAHNE_STILLER = {
  yatak: { duvar: "duvar-pembe", lambri: "lambri-gri", zemin: "zemin-dilim-acik-ahsap" },
  salon: { duvar: "duvar-sari", lambri: "lambri-kahve", zemin: "zemin-dilim-koyu-ahsap" },
  is: { duvar: "duvar-yesil", lambri: "lambri-gri", zemin: "zemin-dilim-acik-ahsap" },
  mutfak: { duvar: "duvar-turkuaz", lambri: "lambri-gri", zemin: "zemin-dilim-beyaz-tas" },
  banyo: { duvar: "duvar-pembe", lambri: "fayans", zemin: "zemin-dilim-fayans-gri" },
  balkon: { duvar: "duvar-beyaz", lambri: "lambri-gri", zemin: "zemin-dilim-fayans-gri" }
};
function sahneOdaStili(oda) {
  if (oda.stil && SAHNE_STILLER[oda.stil]) return SAHNE_STILLER[oda.stil];
  const ad = (oda.ad || "").toLowerCase();
  if (/balkon/.test(ad)) return SAHNE_STILLER.balkon;
  if (/banyo|tuvalet|wc/.test(ad)) return SAHNE_STILLER.banyo;
  if (/mutfak/.test(ad)) return SAHNE_STILLER.mutfak;
  if (/iş odası|çalışma/.test(ad)) return SAHNE_STILLER.is;
  if (/salon/.test(ad)) return SAHNE_STILLER.salon;
  return SAHNE_STILLER.yatak;
}

// ---------- Kodla çizilen mobilyalar (pakette olmayanlar) ----------
// KUTU MODELİ: her eşya bir kutudur. Üst yüzey (derinlik, T px) üstte, ön/yan yüz (yükseklik, F px) altta durur.
// Sprite yüksekliği = ek + T + F. "ek" = üst yüzeyin üstüne taşan parça (monitör, TV, musluk...).
// yon: "on" (ayrıntılı ön yüz) | "arka" (sade arka panel) | "yan" (sade yan panel).
const SAHNE_BOYA = {
  ahsap: { ust: "#cf9a5c", ustA: "#e0b377", on: "#a86f3a", onK: "#7a4a26", onA: "#c98f4f" },
  beyaz: { ust: "#fbfdfd", ustA: "#ffffff", on: "#e8edf0", onK: "#c3cad1", onA: "#ffffff" },
  tezgah: { ust: "#7e5a3d", ustA: "#94694a", on: "#d6c4ae", onK: "#a8957e", onA: "#e8dccb" },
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

// ---------- Eşya çizimi seçimi (pakettten) ----------
// Tuval yardımcıları: döndür, birleştir
function sahneYeniTuval(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").imageSmoothingEnabled = false;
  return c;
}
function sahneDondur(src, aci) { // aci: 90 ya da 270
  const c = sahneYeniTuval(src.height, src.width), k = c.getContext("2d");
  k.imageSmoothingEnabled = false;
  if (aci === 90) { k.translate(c.width, 0); k.rotate(Math.PI / 2); } else { k.translate(0, c.height); k.rotate(-Math.PI / 2); }
  k.drawImage(src, 0, 0);
  return c;
}
// Alçak dolap + üstünde TV (TV ünitesi)
function sahneTvUnitesi(yon) {
  const alt = sahneParca(yon === "arka" ? "konsol-arka" : yon === "yan" ? "konsol-yan" : "konsol-cekmece");
  const tv = sahneParca("tv-kapali");
  const tw = yon === "yan" ? 5 : tv.width;
  const c = sahneYeniTuval(Math.max(alt.width, tw), alt.height + tv.height - 3), k = c.getContext("2d");
  k.imageSmoothingEnabled = false;
  k.drawImage(alt, Math.floor((c.width - alt.width) / 2), c.height - alt.height);
  if (yon === "yan") { k.fillStyle = "#23262b"; k.fillRect(Math.floor((c.width - tw) / 2), 0, tw, tv.height); }
  else k.drawImage(tv, Math.floor((c.width - tw) / 2), 0);
  return c;
}
// Mutfak tezgahı: alt dolap modülü (32 px) yan yana dizilir; evyeliyse üstüne evye
function sahneTezgah(fw, evye) {
  const sira = sahneParca("tezgah-alt-sira");
  const W = Math.max(16, fw), ust = evye ? 8 : 0;
  const c = sahneYeniTuval(W, sira.height + ust), k = c.getContext("2d");
  k.imageSmoothingEnabled = false;
  for (let x = 0; x < W; x += 32) k.drawImage(sira, 0, 0, Math.min(32, W - x), sira.height, x, ust, Math.min(32, W - x), sira.height);
  if (evye) { const e = sahneParca("evye"); k.drawImage(e, Math.floor((W - e.width) / 2), 1); }
  return c;
}

// Bir eşya için paket çizimi (tuval); yoksa null (kodla çizilen kullanılır). fw = ayak izi eni (piksel)
function sahneEsyaTuval(g, fw, fd) {
  const don = (((g.don || 0) % 360) + 360) % 360;
  const yon = don === 180 ? "arka" : (don === 90 || don === 270) ? "yan" : "on";
  const ad = (g.esya || "").toLowerCase();
  const P = sahneParca;
  switch (g.tur) {
    case "yatak": {
      // Paketin yatağı sadece önden var: yan duruyorsa (90/270) paketin yatağı yana çevrilir (baş ucu yana bakar).
      // Çift/tek seçimi yatağın GENİŞLİĞİne göre: ön/arka görünümde ayak izi eni, yan görünümde derinliği.
      const gen = yon === "yan" ? fd : fw;
      const spr = P(gen >= 38 ? "yatak-cift-mavi" : "yatak-tek-mavi");
      return yon === "yan" ? sahneDondur(spr, don) : spr;
    }
    case "koltuk": return P(don === 180 ? "koltuk-arka" : don === 90 ? "koltuk-yan-b" : don === 270 ? "koltuk-yan-a" : "koltuk-on");
    case "tekli-koltuk": return P(don === 180 ? "fotel-arka" : don === 90 ? "fotel-yan-b" : don === 270 ? "fotel-yan-a" : "fotel-on");
    case "masa": return P(yon === "arka" ? "masa-arka" : don === 90 ? "masa-yan-b" : don === 270 ? "masa-yan-a" : (fw <= 26 ? "masa-yuvarlak" : "masa-on"));
    case "sandalye": return P(don === 180 ? "sandalye-3" : don === 90 ? "sandalye-yan" : don === 270 ? "sandalye-yan" : "sandalye-1");
    case "kutuphane": return P(yon === "arka" ? "kutuphane-arka" : yon === "yan" ? "kutuphane-yan" : "kutuphane-on");
    case "dolap":
      if (fw >= 26) return yon === "on" ? P("dolap-kapali") : null;           // gardırop: sadece ön
      return P(yon === "arka" ? "dolap2-arka" : yon === "yan" ? "dolap2-yan" : "dolap2-on"); // küçük dolap
    case "sifonyer": return yon === "on" ? P("sifonyer") : null;
    case "komodin": return P("komodin-a");
    case "tv-unitesi": return sahneTvUnitesi(yon);
    case "calisma-masasi": return P(yon === "arka" ? "konsol-arka" : yon === "yan" ? "konsol-yan" : "konsol-cekmece");
    case "bitki": return P(/çiçek|cicek/.test(ad) ? "bitki-sarkan" : "bitki-yaprak");
    case "buzdolabi": return yon === "on" ? P("buzdolabi-beyaz") : null;
    case "ocak": return yon === "on" ? P("ocak") : null;
    case "evye": return yon === "on" ? sahneTezgah(fw, true) : null;
    case "tezgah": return yon === "on" ? sahneTezgah(fw, false) : null;
    case "kuvet": return yon === "yan" ? sahneDondur(P("kuvet-bos"), don) : P("kuvet-bos");
    case "lavabo": return P("lavabo");
    case "klozet": return P("klozet");
    default: return null;
  }
}

// Halı: ayak izine sığacak şekilde yatay ya da dikey; büyükse kırmızı, küçükse krem
function sahneHaliAdi(w, h) {
  const yatay = w >= h;
  if (w * h < 500) return "hali-yuvarlak";
  return yatay ? "hali-kirmizi-yatay" : "hali-kirmizi-dikey";
}

// Kodla çizilen bir mobilya için sprite (tuval) üretir. fw/fd = ayak izi eni/derinliği (piksel). Yön eşya dönüşünden gelir.
const sahneMobilyaOnbellek = {};
function sahneMobilyaSprite(g, fw, fd) {
  const tur = g.tur;
  const m = SAHNE_MOBILYA[tur] || SAHNE_MOBILYA.kutu;
  const don = (((g.don || 0) % 360) + 360) % 360;
  const yon = don === 180 ? "arka" : (don === 90 || don === 270) ? "yan" : "on";
  const sag = don === 270;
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

// ---------- Zemin ve duvar çizimi (paketin dilimleri yan yana döşenir) ----------
function sahneDosha(k, parca, x0, y0, w, h, kesH) {
  // parca tuvalini w x h alana döşer; kesH verilirse parçanın sadece üst kesH satırı kullanılır
  const pw = parca.width, ph = kesH || parca.height;
  for (let yy = 0; yy < h; yy += ph) for (let xx = 0; xx < w; xx += pw) {
    k.drawImage(parca, 0, 0, Math.min(pw, w - xx), Math.min(ph, h - yy), x0 + xx, y0 + yy, Math.min(pw, w - xx), Math.min(ph, h - yy));
  }
}
function sahneZeminCiz(k, x0, y0, w, h, stil) {
  sahneDosha(k, sahneParca(stil.zemin), x0, y0, w, h);
}
function sahneDuvarCiz(k, x0, y0, w, stil) {
  sahneDosha(k, sahneParca(stil.duvar), x0, y0, w, 32);
  if (stil.lambri === "fayans") sahneDosha(k, sahneParca("zemin-dilim-fayans-beyaz"), x0, y0 + 32, w, 32);
  else sahneDosha(k, sahneParca(stil.lambri), x0, y0 + 32, w, 32);
}

// Kapı ve pencereler: arka duvara (üst) paketin gerçek çizimleri, diğer duvarlara çerçevede işaret
function sahneAciklikCiz(k, oda, olcu, o) {
  (oda.acikliklar || []).forEach(a => {
    const gw = Math.max(8, Math.round(a.genislik / SAHNE_PX_CM));
    const orta = Math.round(a.konum / SAHNE_PX_CM);
    const kapi = a.tur === "kapi";
    if (a.duvar === "ust") {
      const cx = o.x0 + orta;
      if (kapi) {
        const d = sahneParca("kapi-kapali");
        k.drawImage(d, cx - Math.floor(d.width / 2), o.yZemin - d.height);
      } else {
        const p = sahneParca("pencere");
        k.drawImage(p, cx - Math.floor(p.width / 2), o.y0 + 14);
      }
    } else {
      // Yan ve alt duvarlar bu bakışta görünmez: çerçevede renkli işaret
      k.fillStyle = kapi ? "#8a5a35" : "#7ec4ea";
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
  const stil = sahneOdaStili(oda);
  sahneDuvarCiz(k, o.x0, o.y0, wZemin, stil);
  sahneZeminCiz(k, o.x0, o.yZemin, wZemin, hZemin, stil);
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
      k.drawImage(sahneParca(sahneHaliAdi(w, h)), x, y, w, h);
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
    const tuval = sahneEsyaTuval(g, fw, fh) || sahneMobilyaSprite(g, fw, fh);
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
