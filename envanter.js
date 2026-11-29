// ENVANTER: her evde bulunan hazır eşyalar, kuş bakışı basit çizgilerle.
// Eşya eklerken listeden seçilir, çizmeye gerek kalmaz.
// ad = varsayılan isim, wc/hc = gerçek boyut (santimetre; wc = plandaki genişlik, hc = yükseklik), sekil = kutu şekli,
// svg = 100x100 kutuya çizilmiş çizgiler (kutuya sığacak şekilde gerilir).
const ENVANTER = [
  { tur: "yatak", ad: "Yatak", wc: 160, hc: 200, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><rect x="10" y="9" width="36" height="22" rx="6"/><rect x="54" y="9" width="36" height="22" rx="6"/><line x1="4" y1="42" x2="96" y2="42"/>' },
  { tur: "koltuk", ad: "Koltuk", wc: 200, hc: 90, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="12"/><rect x="4" y="4" width="92" height="32" rx="10"/><line x1="18" y1="36" x2="18" y2="94"/><line x1="82" y1="36" x2="82" y2="94"/>' },
  { tur: "tekli-koltuk", ad: "Tekli koltuk", wc: 90, hc: 90, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="14"/><rect x="4" y="4" width="92" height="32" rx="10"/><line x1="20" y1="36" x2="20" y2="94"/><line x1="80" y1="36" x2="80" y2="94"/>' },
  { tur: "masa", ad: "Masa", wc: 120, hc: 80, sekil: "koseli",
    svg: '<rect x="5" y="5" width="90" height="90" rx="6"/><rect x="22" y="22" width="56" height="56" rx="4"/>' },
  { tur: "sandalye", ad: "Sandalye", wc: 45, hc: 45, sekil: "yuvarlak",
    svg: '<rect x="14" y="14" width="72" height="72" rx="14"/><line x1="14" y1="30" x2="86" y2="30"/>' },
  { tur: "calisma-masasi", ad: "Çalışma masası", wc: 120, hc: 60, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="34" y="16" width="32" height="34" rx="2"/><line x1="50" y1="50" x2="50" y2="62"/><rect x="38" y="66" width="24" height="16" rx="2"/>' },
  { tur: "dolap", ad: "Dolap", wc: 120, hc: 55, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><line x1="50" y1="4" x2="50" y2="96"/><circle cx="43" cy="50" r="3"/><circle cx="57" cy="50" r="3"/>' },
  { tur: "kutuphane", ad: "Kütüphane", wc: 120, hc: 35, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><line x1="22" y1="4" x2="22" y2="96"/><line x1="40" y1="4" x2="40" y2="96"/><line x1="58" y1="4" x2="58" y2="96"/><line x1="76" y1="4" x2="76" y2="96"/>' },
  { tur: "tv-unitesi", ad: "TV ünitesi", wc: 140, hc: 40, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="30" y="20" width="40" height="40" rx="2"/>' },
  { tur: "hali", ad: "Halı", wc: 200, hc: 140, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="14" y="14" width="72" height="72" rx="2"/><rect x="24" y="24" width="52" height="52" rx="2"/>' },
  { tur: "buzdolabi", ad: "Buzdolabı", wc: 65, hc: 65, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><line x1="4" y1="38" x2="96" y2="38"/><line x1="80" y1="12" x2="80" y2="30"/><line x1="80" y1="46" x2="80" y2="72"/>' },
  { tur: "ocak", ad: "Ocak", wc: 60, hc: 55, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="30" cy="30" r="14"/><circle cx="70" cy="30" r="14"/><circle cx="30" cy="70" r="14"/><circle cx="70" cy="70" r="14"/>' },
  { tur: "evye", ad: "Evye", wc: 100, hc: 50, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><rect x="14" y="16" width="72" height="68" rx="12"/><circle cx="50" cy="50" r="5"/>' },
  { tur: "camasir-makinesi", ad: "Çamaşır makinesi", wc: 60, hc: 60, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="50" cy="56" r="28"/><line x1="12" y1="16" x2="40" y2="16"/>' },
  { tur: "lavabo", ad: "Lavabo", wc: 60, hc: 45, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="10"/><ellipse cx="50" cy="58" rx="32" ry="28"/><circle cx="50" cy="18" r="5"/>' },
  { tur: "klozet", ad: "Klozet", wc: 40, hc: 70, sekil: "koseli",
    svg: '<rect x="20" y="4" width="60" height="28" rx="4"/><ellipse cx="50" cy="66" rx="30" ry="28"/><ellipse cx="50" cy="66" rx="18" ry="16"/>' },
  { tur: "dus", ad: "Duş", wc: 90, hc: 90, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><circle cx="50" cy="50" r="26"/><circle cx="50" cy="50" r="5"/>' },
  { tur: "kuvet", ad: "Küvet", wc: 170, hc: 70, sekil: "yuvarlak",
    svg: '<rect x="4" y="4" width="92" height="92" rx="16"/><rect x="12" y="14" width="76" height="72" rx="22"/><circle cx="82" cy="50" r="4"/>' },
  { tur: "bitki", ad: "Bitki", wc: 35, hc: 35, sekil: "oval",
    svg: '<circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="16"/><line x1="50" y1="8" x2="50" y2="34"/><line x1="50" y1="66" x2="50" y2="92"/><line x1="8" y1="50" x2="34" y2="50"/><line x1="66" y1="50" x2="92" y2="50"/>' },
  { tur: "cop-kovasi", ad: "Çöp kovası", wc: 30, hc: 30, sekil: "oval",
    svg: '<circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="28"/>' },
  { tur: "bebek-yatagi", ad: "Bebek yatağı", wc: 70, hc: 130, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="4"/><rect x="14" y="14" width="72" height="72" rx="3"/><rect x="28" y="18" width="44" height="14" rx="5"/>' },
  { tur: "sifonyer", ad: "Şifonyer", wc: 90, hc: 45, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="3"/><line x1="4" y1="36" x2="96" y2="36"/><line x1="4" y1="68" x2="96" y2="68"/>' },
  { tur: "komodin", ad: "Komodin", wc: 40, hc: 40, sekil: "koseli",
    svg: '<rect x="6" y="6" width="88" height="88" rx="5"/><rect x="20" y="20" width="60" height="60" rx="3"/><circle cx="50" cy="50" r="6"/>' },
  { tur: "tezgah", ad: "Tezgah", wc: 240, hc: 60, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="2"/><rect x="12" y="12" width="76" height="76" rx="2"/>' },
  { tur: "alaturka", ad: "Alaturka tuvalet", wc: 60, hc: 80, sekil: "koseli",
    svg: '<rect x="4" y="4" width="92" height="92" rx="6"/><rect x="22" y="12" width="20" height="26" rx="4"/><rect x="58" y="12" width="20" height="26" rx="4"/><ellipse cx="50" cy="66" rx="22" ry="22"/><ellipse cx="50" cy="66" rx="9" ry="9"/>' }
];

function envanterBul(tur) {
  return ENVANTER.find(x => x.tur === tur) || null;
}

// Hazır eşyanın plandaki boyutu (planın yüzdesi). en/boy = oda ölçüsü (metre).
// yan = true ise 90/270 derece döndürülmüş (eni ile boyu yer değiştirir).
function envanterBoyut(it, en, boy, yan) {
  const wc = yan ? it.hc : it.wc;
  const hc = yan ? it.wc : it.hc;
  return { w: Math.min(100, wc / en), h: Math.min(100, hc / boy) };
}

// Eşya kutusunun üstüne çizilen çizgiler (tür yoksa boş)
// don = döndürme açısı (0, 90, 180, 270)
function envanterSvg(tur, don) {
  const e = envanterBul(tur);
  if (!e) return "";
  const ic = don ? `<g transform="rotate(${don} 50 50)">${e.svg}</g>` : e.svg;
  return `<svg class="cizim" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ic}</svg>`;
}
