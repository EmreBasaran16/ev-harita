// ENVANTER: her evde bulunan hazır eşyalar, kuş bakışı basit çizgilerle.
// Eşya eklerken listeden seçilir, çizmeye gerek kalmaz.
// ad = varsayılan isim, w/h = plandaki varsayılan boyut (yüzde), sekil = kutu şekli,
// svg = 100x100 kutuya çizilmiş çizgiler (kutuya sığacak şekilde gerilir).
const ENVANTER = [
  { tur: "yatak", ad: "Yatak", w: 30, h: 36, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><rect x="10" y="9" width="36" height="22" rx="6"/><rect x="54" y="9" width="36" height="22" rx="6"/><line x1="4" y1="42" x2="96" y2="42"/>' },
  { tur: "koltuk", ad: "Koltuk", w: 36, h: 16, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="12"/><rect x="4" y="4" width="92" height="32" rx="10"/><line x1="18" y1="36" x2="18" y2="94"/><line x1="82" y1="36" x2="82" y2="94"/>' },
  { tur: "tekli-koltuk", ad: "Tekli koltuk", w: 16, h: 16, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="14"/><rect x="4" y="4" width="92" height="32" rx="10"/><line x1="20" y1="36" x2="20" y2="94"/><line x1="80" y1="36" x2="80" y2="94"/>' },
  { tur: "masa", ad: "Masa", w: 26, h: 20, sekil: "koseli",
    svg: '<rect x="5" y="5" width="90" height="90" rx="6"/><rect x="22" y="22" width="56" height="56" rx="4"/>' },
  { tur: "sandalye", ad: "Sandalye", w: 10, h: 10, sekil: "yuvarlak",
    svg: '<rect x="14" y="14" width="72" height="72" rx="14"/><line x1="14" y1="30" x2="86" y2="30"/>' },
  { tur: "calisma-masasi", ad: "Çalışma masası", w: 28, h: 16, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="34" y="16" width="32" height="34" rx="2"/><line x1="50" y1="50" x2="50" y2="62"/><rect x="38" y="66" width="24" height="16" rx="2"/>' },
  { tur: "dolap", ad: "Dolap", w: 30, h: 14, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><line x1="50" y1="4" x2="50" y2="96"/><circle cx="43" cy="50" r="3"/><circle cx="57" cy="50" r="3"/>' },
  { tur: "kutuphane", ad: "Kütüphane", w: 30, h: 10, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><line x1="22" y1="4" x2="22" y2="96"/><line x1="40" y1="4" x2="40" y2="96"/><line x1="58" y1="4" x2="58" y2="96"/><line x1="76" y1="4" x2="76" y2="96"/>' },
  { tur: "tv-unitesi", ad: "TV ünitesi", w: 34, h: 10, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="30" y="20" width="40" height="40" rx="2"/>' },
  { tur: "hali", ad: "Halı", w: 40, h: 28, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="14" y="14" width="72" height="72" rx="2"/><rect x="24" y="24" width="52" height="52" rx="2"/>' },
  { tur: "buzdolabi", ad: "Buzdolabı", w: 14, h: 14, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><line x1="4" y1="38" x2="96" y2="38"/><line x1="80" y1="12" x2="80" y2="30"/><line x1="80" y1="46" x2="80" y2="72"/>' },
  { tur: "ocak", ad: "Ocak", w: 16, h: 14, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="30" cy="30" r="14"/><circle cx="70" cy="30" r="14"/><circle cx="30" cy="70" r="14"/><circle cx="70" cy="70" r="14"/>' },
  { tur: "evye", ad: "Evye", w: 26, h: 12, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="14" y="16" width="72" height="68" rx="12"/><circle cx="50" cy="50" r="5"/>' },
  { tur: "camasir-makinesi", ad: "Çamaşır makinesi", w: 14, h: 14, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="50" cy="56" r="28"/><line x1="12" y1="16" x2="40" y2="16"/>' },
  { tur: "lavabo", ad: "Lavabo", w: 16, h: 12, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="10"/><ellipse cx="50" cy="58" rx="32" ry="28"/><circle cx="50" cy="18" r="5"/>' },
  { tur: "klozet", ad: "Klozet", w: 10, h: 18, sekil: "koseli",
    svg: '<rect x="20" y="4" width="60" height="28" rx="4"/><ellipse cx="50" cy="66" rx="30" ry="28"/><ellipse cx="50" cy="66" rx="18" ry="16"/>' },
  { tur: "dus", ad: "Duş", w: 18, h: 18, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="5"/>' },
  { tur: "kuvet", ad: "Küvet", w: 34, h: 14, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="16"/><rect x="12" y="14" width="76" height="72" rx="22"/><circle cx="82" cy="50" r="4"/>' },
  { tur: "bitki", ad: "Bitki", w: 9, h: 9, sekil: "oval",
    svg: '<circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="16"/><line x1="50" y1="8" x2="50" y2="34"/><line x1="50" y1="66" x2="50" y2="92"/><line x1="8" y1="50" x2="34" y2="50"/><line x1="66" y1="50" x2="92" y2="50"/>' },
  { tur: "cop-kovasi", ad: "Çöp kovası", w: 8, h: 8, sekil: "oval",
    svg: '<circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="28"/>' }
];

function envanterBul(tur) {
  return ENVANTER.find(x => x.tur === tur) || null;
}

// Eşya kutusunun üstüne çizilen çizgiler (tür yoksa boş)
// don = döndürme açısı (0, 90, 180, 270)
function envanterSvg(tur, don) {
  const e = envanterBul(tur);
  if (!e) return "";
  const ic = don ? `<g transform="rotate(${don} 50 50)">${e.svg}</g>` : e.svg;
  return `<svg class="cizim" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ic}</svg>`;
}
