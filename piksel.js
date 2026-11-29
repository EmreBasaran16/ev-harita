// PİKSEL GÖRÜNÜM: eşyalar ve zeminler koddan üretilen küçük piksel çizimlerdir (internetten dosya indirilmez, lisans derdi yok).
// 1 piksel = PIKSEL_CM santimetre. Her eşya gerçek ölçüsüne göre çizilir, böylece yatak da, sandalye de düzgün durur.
// Kuş bakışı çizimler: üstten bakınca görünen yüzeyler. Renk akışı (yeşil→kırmızı) çizimin çerçevesi ve arka planıyla gösterilir.
const PIKSEL_CM = 5;

const PAL = {
  kontur: "#3b2a20",
  ahsapK: "#7a4a26", ahsap: "#a86f3a", ahsapA: "#cf9a5c",
  krem: "#efe6d2", beyaz: "#f6f3ea",
  gri: "#8d949c", griK: "#5b626b", griA: "#c9cfd6",
  mavi: "#4f7fc4", maviA: "#8fb7ea", maviK: "#2f4f86",
  kirmizi: "#c0453a", kirmiziK: "#8a2c26",
  yesil: "#4d9a52", yesilK: "#2f6b36", yesilA: "#8ccf74",
  sari: "#e8c34a", siyah: "#23262b", pembe: "#e79bb0", turuncu: "#d9822b", su: "#9fd4ee"
};

// Bir tuvale piksel çizen yardımcılar
function pikselTuval(W, H, cizici) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const R = (px, py, w, h, renk) => {
    w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    x.fillStyle = renk;
    x.fillRect(Math.round(px), Math.round(py), w, h);
  };
  const P = (px, py, renk) => R(px, py, 1, 1, renk);
  // Konturlu dikdörtgen
  const KUTU = (px, py, w, h, dolgu, kenar) => { R(px, py, w, h, kenar); R(px + 1, py + 1, w - 2, h - 2, dolgu); };
  // Kutunun içine sığan dolu elips
  const E = (px, py, w, h, renk) => {
    const rx = w / 2, ry = h / 2;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const dx = (xx + 0.5 - rx) / rx, dy = (yy + 0.5 - ry) / ry;
      if (dx * dx + dy * dy <= 1) P(px + xx, py + yy, renk);
    }
  };
  // Dolu daire (merkez cx,cy, yarıçap r)
  const D = (cx, cy, r, renk) => E(Math.round(cx - r), Math.round(cy - r), Math.round(r * 2), Math.round(r * 2), renk);
  cizici({ R, P, KUTU, E, D, W, H });
  return c;
}

// Eşya türüne göre çizim fonksiyonları. W, H = piksel cinsinden genişlik/yükseklik (dönmemiş hâl)
const PIKSEL_CIZIMLER = {
  yatak: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 2, PAL.ahsapK);
    R(2, 3, W - 4, H - 5, PAL.krem);
    const yw = Math.max(3, Math.floor((W - 7) / 2)), yh = Math.max(3, Math.min(6, Math.floor(H / 4)));
    KUTU(2, 3, yw, yh, PAL.beyaz, PAL.griA);
    KUTU(W - 2 - yw, 3, yw, yh, PAL.beyaz, PAL.griA);
    const by = 3 + Math.floor(H * 0.38);
    R(2, by, W - 4, H - by - 2, PAL.mavi);
    R(2, by, W - 4, 1, PAL.maviA);
    R(2, H - 3, W - 4, 1, PAL.maviK);
  },
  koltuk: (o) => pikselKoltuk(o, PAL.mavi, PAL.maviK, PAL.maviA),
  "tekli-koltuk": (o) => pikselKoltuk(o, PAL.yesil, PAL.yesilK, PAL.yesilA),
  masa: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    R(1, 1, 1, H - 2, PAL.ahsapA);
    R(1, H - 2, W - 2, 1, PAL.ahsapK);
    R(W - 2, 1, 1, H - 2, PAL.ahsapK);
    for (let y = 4; y < H - 3; y += 3) R(3, y, W - 6, 1, PAL.ahsapK);
  },
  sandalye: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsapA, PAL.kontur);
    R(1, 1, W - 2, 2, PAL.ahsapK);
    R(1, 3, W - 2, H - 4, PAL.krem);
  },
  "calisma-masasi": ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    const cx = Math.floor(W / 2), mw = Math.max(5, Math.min(9, Math.floor(W / 3)));
    KUTU(cx - Math.floor(mw / 2), 2, mw, Math.min(4, H - 6), PAL.siyah, PAL.kontur);
    R(cx - Math.floor(mw / 2) + 1, 3, mw - 2, Math.min(2, H - 8), PAL.maviA);
    R(cx - 3, Math.min(8, H - 4), 7, 2, PAL.griA);
    P(cx + 5, Math.min(8, H - 4), PAL.beyaz);
  },
  dolap: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    const cx = Math.floor(W / 2);
    R(cx, 1, 1, H - 2, PAL.ahsapK);
    P(cx - 2, Math.floor(H / 2), PAL.sari);
    P(cx + 2, Math.floor(H / 2), PAL.sari);
  },
  kutuphane: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsapK, PAL.kontur);
    const kitap = [PAL.kirmizi, PAL.mavi, PAL.yesil, PAL.sari, PAL.turuncu, PAL.pembe];
    const bolme = Math.max(4, Math.round(W / 5));
    let n = 0;
    for (let x = 1; x < W - 1; x += bolme) {
      const gw = Math.min(bolme - 1, W - 2 - x);
      for (let k = 0; k < gw; k++) R(x + k, 1, 1, H - 2, kitap[(n + k) % kitap.length]);
      R(x + gw, 1, 1, H - 2, PAL.ahsapK);
      n += 2;
    }
  },
  "tv-unitesi": ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    const tw = Math.max(5, Math.round(W * 0.5)), tx = Math.floor((W - tw) / 2);
    KUTU(tx, 2, tw, Math.max(3, H - 4), PAL.siyah, PAL.kontur);
    R(tx + 1, 3, Math.max(1, tw - 2), Math.max(1, H - 6), PAL.maviK);
  },
  hali: ({ R, P, W, H }) => {
    R(0, 0, W, H, PAL.kirmiziK);
    R(1, 1, W - 2, H - 2, PAL.krem);
    R(2, 2, W - 4, H - 4, PAL.kirmizi);
    R(3, 3, W - 6, H - 6, PAL.kirmiziK);
    R(4, 4, W - 8, H - 8, PAL.kirmizi);
    // ortada baklava desenli
    const cx = Math.floor(W / 2), cy = Math.floor(H / 2), r = Math.min(4, Math.floor((Math.min(W, H) - 8) / 2));
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
      const d = Math.abs(xx) + Math.abs(yy);
      if (d <= r) P(cx + xx, cy + yy, d % 2 === 0 ? PAL.krem : PAL.sari);
    }
  },
  buzdolabi: ({ R, KUTU, W, H }) => {
    KUTU(0, 0, W, H, "#e6ebee", PAL.kontur);
    R(1, 1, W - 2, 1, PAL.beyaz);
    const cizgi = Math.max(3, Math.round(H * 0.36));
    R(1, cizgi, W - 2, 1, PAL.gri);
    R(W - 4, 2, 1, Math.max(1, cizgi - 3), PAL.griK);
    R(W - 4, cizgi + 2, 1, Math.max(1, Math.round(H * 0.3)), PAL.griK);
  },
  ocak: ({ R, D, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.griK, PAL.kontur);
    const r = Math.max(2, Math.min(3, Math.floor(Math.min(W, H) / 5)));
    [[0.27, 0.27], [0.73, 0.27], [0.27, 0.6], [0.73, 0.6]].forEach(([fx, fy]) => {
      D(W * fx, H * fy, r, PAL.siyah);
      D(W * fx, H * fy, r - 1, PAL.kirmiziK);
    });
    R(2, H - 3, Math.max(1, W - 4), 1, PAL.gri);
  },
  evye: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.griA, PAL.kontur);
    const bw = Math.max(4, Math.round(W * 0.55));
    KUTU(2, 2, bw, H - 4, PAL.su, PAL.gri);
    P(2 + Math.floor(bw / 2), Math.floor(H / 2), PAL.gri);
    R(2 + bw + 2, Math.floor(H / 2) - 1, Math.max(1, W - bw - 7), 2, PAL.griK);
  },
  "camasir-makinesi": ({ R, D, KUTU, W, H }) => {
    KUTU(0, 0, W, H, "#e6ebee", PAL.kontur);
    R(1, 1, W - 2, 2, PAL.griA);
    R(2, 1, 1, 1, PAL.mavi);
    R(4, 1, 1, 1, PAL.kirmizi);
    const r = Math.max(2, Math.floor(Math.min(W, H) / 3));
    D(W / 2, H / 2 + 1, r, PAL.gri);
    D(W / 2, H / 2 + 1, r - 1, PAL.su);
  },
  lavabo: ({ R, E, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.beyaz, PAL.gri);
    E(2, 3, Math.max(2, W - 4), Math.max(2, H - 5), PAL.griA);
    E(3, 4, Math.max(1, W - 6), Math.max(1, H - 7), PAL.su);
    R(Math.floor(W / 2) - 1, 1, 2, 2, PAL.griK);
  },
  klozet: ({ R, E, KUTU, W, H }) => {
    const ty = Math.max(3, Math.round(H * 0.28));
    KUTU(1, 0, W - 2, ty, PAL.beyaz, PAL.gri);
    R(Math.floor(W / 2), 1, 1, 1, PAL.griK);
    E(0, ty - 1, W, H - ty + 1, PAL.gri);
    E(1, ty, W - 2, H - ty - 1, PAL.beyaz);
    E(3, ty + 2, Math.max(1, W - 6), Math.max(1, H - ty - 5), PAL.su);
  },
  dus: ({ R, D, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.maviA, PAL.gri);
    for (let x = 4; x < W - 1; x += 4) R(x, 1, 1, H - 2, "#7fa9d6");
    for (let y = 4; y < H - 1; y += 4) R(1, y, W - 2, 1, "#7fa9d6");
    D(W / 2, H / 2, 1.5, PAL.gri);
    R(1, 1, 3, 3, PAL.griA);
  },
  kuvet: ({ R, E, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.beyaz, PAL.gri);
    E(2, 2, Math.max(2, W - 4), Math.max(2, H - 4), PAL.gri);
    E(3, 3, Math.max(1, W - 6), Math.max(1, H - 6), PAL.su);
    R(W - 4, Math.floor(H / 2) - 1, 2, 2, PAL.griK);
  },
  bitki: ({ D, W, H }) => {
    const r = Math.max(2, Math.min(W, H) / 2);
    D(W / 2, H / 2, r, PAL.yesilK);
    D(W / 2, H / 2, r - 1, PAL.yesil);
    D(W / 2 - 0.5, H / 2 - 0.5, Math.max(1, r - 3), PAL.yesilA);
    D(W / 2, H / 2, 1, PAL.ahsap);
  },
  "cop-kovasi": ({ D, W, H }) => {
    const r = Math.max(2, Math.min(W, H) / 2);
    D(W / 2, H / 2, r, PAL.griK);
    D(W / 2, H / 2, r - 1, PAL.gri);
    D(W / 2 - 0.5, H / 2 - 0.5, Math.max(1, r - 2), PAL.griA);
  },
  "bebek-yatagi": ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsapA, PAL.kontur);
    R(2, 2, W - 4, H - 4, PAL.beyaz);
    KUTU(Math.floor(W / 2) - 2, 2, 5, 3, PAL.krem, PAL.griA);
    R(2, Math.floor(H * 0.4), W - 4, H - Math.floor(H * 0.4) - 2, PAL.pembe);
    for (let y = 2; y < H - 2; y += 2) { P(1, y, PAL.ahsapK); P(W - 2, y, PAL.ahsapK); }
  },
  sifonyer: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    const uz = H >= W;
    for (let i = 1; i <= 2; i++) {
      if (uz) R(1, Math.round(H * i / 3), W - 2, 1, PAL.ahsapK);
      else R(Math.round(W * i / 3), 1, 1, H - 2, PAL.ahsapK);
    }
    for (let i = 0; i < 3; i++) {
      if (uz) P(Math.floor(W / 2), Math.round(H * (i + 0.5) / 3), PAL.sari);
      else P(Math.round(W * (i + 0.5) / 3), Math.floor(H / 2), PAL.sari);
    }
  },
  komodin: ({ R, D, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsap, PAL.kontur);
    R(1, 1, W - 2, 1, PAL.ahsapA);
    D(W / 2, H / 2, Math.max(1.5, Math.min(W, H) / 4), PAL.sari);
    D(W / 2, H / 2, Math.max(1, Math.min(W, H) / 7), PAL.beyaz);
  },
  tezgah: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, "#d8d2c4", PAL.kontur);
    R(1, 1, W - 2, 1, "#ece8dc");
    R(1, 1, 1, H - 2, "#ece8dc");
    R(1, H - 2, W - 2, 1, "#b9b2a2");
    R(W - 2, 1, 1, H - 2, "#b9b2a2");
    for (let i = 0; i < Math.floor(W * H / 14); i++) P(2 + ((i * 7) % Math.max(1, W - 4)), 2 + ((i * 11) % Math.max(1, H - 4)), "#c5bfb0");
  },
  alaturka: ({ R, E, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.beyaz, PAL.gri);
    const ayw = Math.max(2, Math.round(W * 0.22)), ayh = Math.max(3, Math.round(H * 0.28));
    R(Math.round(W * 0.2), 2, ayw, ayh, PAL.griA);
    R(Math.round(W * 0.58), 2, ayw, ayh, PAL.griA);
    E(Math.round(W * 0.2), Math.round(H * 0.45), Math.round(W * 0.6), Math.round(H * 0.47), PAL.gri);
    E(Math.round(W * 0.2) + 1, Math.round(H * 0.45) + 1, Math.max(1, Math.round(W * 0.6) - 2), Math.max(1, Math.round(H * 0.47) - 2), PAL.griK);
  },
  // Özel eşyalar ve bilinmeyen türler: tahta sandık
  kutu: ({ R, P, KUTU, W, H }) => {
    KUTU(0, 0, W, H, PAL.ahsapA, PAL.kontur);
    R(1, 1, W - 2, 1, "#e0b377");
    const n = Math.max(1, Math.min(W, H) - 3);
    for (let i = 0; i < n; i++) {
      const x = 1 + Math.round(i * (W - 3) / Math.max(1, n - 1));
      const y = 1 + Math.round(i * (H - 3) / Math.max(1, n - 1));
      P(x, y, PAL.ahsapK);
      P(x, H - 1 - y, PAL.ahsapK);
    }
  }
};

function pikselKoltuk({ R, KUTU, W, H }, ana, koyu, acik) {
  KUTU(0, 0, W, H, ana, PAL.kontur);
  const sirt = Math.max(3, Math.round(H * 0.32));
  R(1, 1, W - 2, sirt, koyu);
  R(1, sirt + 1, 3, H - sirt - 2, koyu);
  R(W - 4, sirt + 1, 3, H - sirt - 2, koyu);
  const n = W >= 32 ? 3 : (W >= 22 ? 2 : 1);
  const iw = Math.floor((W - 8) / n);
  for (let i = 0; i < n; i++) {
    const mx = 4 + i * iw;
    R(mx, sirt + 1, Math.max(1, iw - 1), Math.max(1, H - sirt - 2), acik);
    R(mx, sirt + 1, Math.max(1, iw - 1), 1, "#dcebfa");
  }
}

const pikselOnbellek = {};

// Bir eşyanın piksel resmi (data URL). wcm/hcm = gerçek boyut (cm, dönmüş hâliyle), don = 0/90/180/270
function pikselSprite(tur, wcm, hcm, don) {
  don = don || 0;
  const W = Math.max(3, Math.round(wcm / PIKSEL_CM));
  const H = Math.max(3, Math.round(hcm / PIKSEL_CM));
  const anahtar = `${tur || "kutu"}|${W}x${H}|${don}`;
  if (pikselOnbellek[anahtar]) return pikselOnbellek[anahtar];
  const yan = don % 180 === 90;
  const bW = yan ? H : W, bH = yan ? W : H; // dönmeden önceki ölçüler
  const cizici = PIKSEL_CIZIMLER[tur] || PIKSEL_CIZIMLER.kutu;
  const taban = pikselTuval(bW, bH, cizici);
  let sonuc = taban;
  if (don) {
    sonuc = document.createElement("canvas");
    sonuc.width = W;
    sonuc.height = H;
    const x = sonuc.getContext("2d");
    x.imageSmoothingEnabled = false;
    if (don === 90) { x.translate(W, 0); x.rotate(Math.PI / 2); }
    else if (don === 180) { x.translate(W, H); x.rotate(Math.PI); }
    else { x.translate(0, H); x.rotate(-Math.PI / 2); }
    x.drawImage(taban, 0, 0);
  }
  return (pikselOnbellek[anahtar] = sonuc.toDataURL());
}

// Zemin: küçük tekrar eden desenler (parke, fayans, beton)
const ZEMINLER = {
  parke: { t: 20, ciz: ({ R, P }) => {
    const tonlar = ["#c99a62", "#bf8f57", "#d3a56d"];
    for (let r = 0; r < 5; r++) {
      const y = r * 4, kayma = (r * 7) % 20;
      R(0, y, 20, 4, tonlar[(r * 2) % 3]);
      R(0, y, 20, 1, "#9c6e3f");              // tahta araları
      R(kayma, y, 1, 4, "#9c6e3f");           // tahta uçları
      P((kayma + 3) % 20, y + 2, tonlar[(r * 2 + 1) % 3]); // damar
      P((kayma + 11) % 20, y + 1, tonlar[(r * 2 + 2) % 3]);
    }
  } },
  fayans: { t: 6, ciz: ({ R, P }) => {
    R(0, 0, 6, 6, "#dfe7ea");
    R(0, 0, 6, 1, "#b7c4ca");
    R(0, 0, 1, 6, "#b7c4ca");
    P(1, 1, "#f4f8f9");
  } },
  beton: { t: 16, ciz: ({ R, P }) => {
    R(0, 0, 16, 16, "#b9b9b3");
    let s = 7;
    for (let i = 0; i < 40; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      P(s % 16, (s >> 8) % 16, i % 2 ? "#a8a8a2" : "#c8c8c2");
    }
  } }
};
const zeminOnbellek = {};

function zeminTuru(oda) {
  if (oda.zemin && ZEMINLER[oda.zemin]) return oda.zemin;
  const ad = (oda.ad || "").toLowerCase();
  if (/balkon/.test(ad)) return "beton";
  if (/banyo|tuvalet|wc|mutfak/.test(ad)) return "fayans";
  return "parke";
}

function zeminDesen(tur) {
  const z = ZEMINLER[tur] || ZEMINLER.parke;
  if (!zeminOnbellek[tur]) zeminOnbellek[tur] = pikselTuval(z.t, z.t, z.ciz).toDataURL();
  return { url: zeminOnbellek[tur], t: z.t };
}
