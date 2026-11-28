// VERİ KATMANI: uygulamanın veriyi nereye kaydettiği sadece burada.
// Adım 4'te bulut senkronizasyonuna geçerken yalnızca bu dosyayı değiştireceğiz.

const ANAHTAR = "ev-harita-veri";
const GUN_MS = 24 * 60 * 60 * 1000;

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

const Veri = {
  oku() {
    const kayit = localStorage.getItem(ANAHTAR);
    if (!kayit) return ilkVeri();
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
    localStorage.setItem(ANAHTAR, JSON.stringify(veri));
  }
};
