import type { CabinetMinisterData } from './governanceData';
import type { MinistryKey } from './ministryData';

export type EmblemFallbackMotif =
  | 'crescent-star'
  | 'defense'
  | 'finance'
  | 'tech'
  | 'energy'
  | 'security'
  | 'diplomacy'
  | 'justice'
  | 'transport'
  | 'agriculture'
  | 'health'
  | 'education'
  | 'environment'
  | 'culture'
  | 'social'
  | 'state-seal';

export interface OfficialEmblemSpec {
  id: string;
  name: string;
  monogram: string;
  primaryColor: string;
  secondaryColor: string;
  /** Ordered verified Wikimedia Commons SVG/PNG thumbnail URLs */
  imageUrls: string[];
  fallbackMotif: EmblemFallbackMotif;
}

/**
 * Verified Wikimedia Commons official emblems for all 16 Republic of Türkiye Ministries.
 */
export const TUR_MINISTRY_EMBLEMS: Record<MinistryKey, OfficialEmblemSpec> = {
  defense: {
    id: 'emb_tur_defense',
    name: 'T.C. Millî Savunma Bakanlığı',
    monogram: 'MSB',
    primaryColor: '#B91C1C',
    secondaryColor: '#D97706',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/MSB-Logo.png/250px-MSB-Logo.png',
    ],
    fallbackMotif: 'defense',
  },
  treasury: {
    id: 'emb_tur_treasury',
    name: 'T.C. Hazine ve Maliye Bakanlığı',
    monogram: 'HMB',
    primaryColor: '#B91C1C',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/tr/5/5d/Hmb_logo.png',
      'https://upload.wikimedia.org/wikipedia/tr/thumb/5/5d/Hmb_logo.png/250px-Hmb_logo.png',
    ],
    fallbackMotif: 'finance',
  },
  interior: {
    id: 'emb_tur_interior',
    name: 'T.C. İçişleri Bakanlığı',
    monogram: 'İÇİŞ',
    primaryColor: '#0369A1',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/InteriorMinistryTR.png/250px-InteriorMinistryTR.png',
    ],
    fallbackMotif: 'security',
  },
  foreign: {
    id: 'emb_tur_foreign',
    name: 'T.C. Dışişleri Bakanlığı',
    monogram: 'DIŞİŞ',
    primaryColor: '#1E3A8A',
    secondaryColor: '#D97706',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Republic_of_T%C3%BCrkiye_Ministry_of_Foreign_Affairs_logo.svg/250px-Republic_of_T%C3%BCrkiye_Ministry_of_Foreign_Affairs_logo.svg.png',
    ],
    fallbackMotif: 'diplomacy',
  },
  industry: {
    id: 'emb_tur_industry',
    name: 'T.C. Sanayi ve Teknoloji Bakanlığı',
    monogram: 'STB',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Sanayi_ve_Teknoloji_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-Sanayi_ve_Teknoloji_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'tech',
  },
  energy: {
    id: 'emb_tur_energy',
    name: 'T.C. Enerji ve Tabii Kaynaklar Bakanlığı',
    monogram: 'ETKB',
    primaryColor: '#DC2626',
    secondaryColor: '#EA580C',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/tr/thumb/2/2d/Enerji_tabii_kaynaklar_bakanligi_logo.png/250px-Enerji_tabii_kaynaklar_bakanligi_logo.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/ETKB-Logo-EN.png/250px-ETKB-Logo-EN.png',
    ],
    fallbackMotif: 'energy',
  },
  transport: {
    id: 'emb_tur_transport',
    name: 'T.C. Ulaştırma ve Altyapı Bakanlığı',
    monogram: 'UAB',
    primaryColor: '#DC2626',
    secondaryColor: '#1D4ED8',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/TransportMinistryTR.png/250px-TransportMinistryTR.png',
    ],
    fallbackMotif: 'transport',
  },
  environment: {
    id: 'emb_tur_environment',
    name: 'T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı',
    monogram: 'ÇŞİDB',
    primaryColor: '#15803D',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/%C3%87evre%2C_%C5%9Eehircilik_ve_%C4%B0klim_De%C4%9Fi%C5%9Fikli%C4%9Fi_Bakanl%C4%B1%C4%9F%C4%B1_logo.png/250px-%C3%87evre%2C_%C5%9Eehircilik_ve_%C4%B0klim_De%C4%9Fi%C5%9Fikli%C4%9Fi_Bakanl%C4%B1%C4%9F%C4%B1_logo.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Logo_Of_%C3%87%C5%9EB.png/250px-Logo_Of_%C3%87%C5%9EB.png',
    ],
    fallbackMotif: 'environment',
  },
  agriculture: {
    id: 'emb_tur_agriculture',
    name: 'T.C. Tarım ve Orman Bakanlığı',
    monogram: 'TOB',
    primaryColor: '#15803D',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Tar%C4%B1m_ve_Orman_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-Tar%C4%B1m_ve_Orman_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'agriculture',
  },
  justice: {
    id: 'emb_tur_justice',
    name: 'T.C. Adalet Bakanlığı',
    monogram: 'ADLT',
    primaryColor: '#991B1B',
    secondaryColor: '#B45309',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Logo_of_Ministry_of_Justice_%28Turkey%29.svg/250px-Logo_of_Ministry_of_Justice_%28Turkey%29.svg.png',
    ],
    fallbackMotif: 'justice',
  },
  health: {
    id: 'emb_tur_health',
    name: 'T.C. Sağlık Bakanlığı',
    monogram: 'SB',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Logo_of_Ministry_of_Health_%28Turkey%29.png/250px-Logo_of_Ministry_of_Health_%28Turkey%29.png',
    ],
    fallbackMotif: 'health',
  },
  education: {
    id: 'emb_tur_education',
    name: 'T.C. Millî Eğitim Bakanlığı',
    monogram: 'MEB',
    primaryColor: '#DC2626',
    secondaryColor: '#1E3A8A',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Milli_E%C4%9Fitim_Bakanl%C4%B1%C4%9F%C4%B1_Logo.svg/250px-Milli_E%C4%9Fitim_Bakanl%C4%B1%C4%9F%C4%B1_Logo.svg.png',
    ],
    fallbackMotif: 'education',
  },
  culture: {
    id: 'emb_tur_culture',
    name: 'T.C. Kültür ve Turizm Bakanlığı',
    monogram: 'KTB',
    primaryColor: '#DC2626',
    secondaryColor: '#B45309',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/CultureMinistryTR.png/250px-CultureMinistryTR.png',
    ],
    fallbackMotif: 'culture',
  },
  family: {
    id: 'emb_tur_family',
    name: 'T.C. Aile ve Sosyal Hizmetler Bakanlığı',
    monogram: 'ASHB',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/T.C._Aile_ve_Sosyal_Hizmetler_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-T.C._Aile_ve_Sosyal_Hizmetler_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'social',
  },
  labor: {
    id: 'emb_tur_labor',
    name: 'T.C. Çalışma ve Sosyal Güvenlik Bakanlığı',
    monogram: 'ÇSGB',
    primaryColor: '#DC2626',
    secondaryColor: '#0369A1',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/T.C._%C3%87al%C4%B1%C5%9Fma_ve_Sosyal_G%C3%BCvenlik_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-T.C._%C3%87al%C4%B1%C5%9Fma_ve_Sosyal_G%C3%BCvenlik_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'social',
  },
  youth: {
    id: 'emb_tur_youth',
    name: 'T.C. Gençlik ve Spor Bakanlığı',
    monogram: 'GSB',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Gen%C3%A7lik_ve_Spor_Bakanl%C4%B1%C4%9F%C4%B1.svg/250px-Gen%C3%A7lik_ve_Spor_Bakanl%C4%B1%C4%9F%C4%B1.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Emblem_of_the_Presidency_of_Turkey.svg/250px-Emblem_of_the_Presidency_of_Turkey.svg.png',
    ],
    fallbackMotif: 'crescent-star',
  },
};

/** Additional Turkish Cabinet Members displayed in Devlet -> Kabine (VP & Trade) */
export const TUR_EXTRA_CABINET_EMBLEMS: Record<string, OfficialEmblemSpec> = {
  tur_vp: {
    id: 'emb_tur_vp',
    name: 'T.C. Cumhurbaşkanlığı',
    monogram: 'TCCB',
    primaryColor: '#B91C1C',
    secondaryColor: '#D97706',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Emblem_of_the_Presidency_of_Turkey.svg/250px-Emblem_of_the_Presidency_of_Turkey.svg.png',
    ],
    fallbackMotif: 'crescent-star',
  },
  tur_trade: {
    id: 'emb_tur_trade',
    name: 'T.C. Ticaret Bakanlığı',
    monogram: 'TİC',
    primaryColor: '#DC2626',
    secondaryColor: '#1E3A8A',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Ticaret_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-Ticaret_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'finance',
  },
};

const TUR_MINISTER_ID_TO_KEY: Record<string, MinistryKey> = {
  tur_defense: 'defense',
  tur_treasury: 'treasury',
  tur_interior: 'interior',
  tur_foreign: 'foreign',
  tur_industry: 'industry',
  tur_energy: 'energy',
  tur_transport: 'transport',
  tur_environment: 'environment',
  tur_agriculture: 'agriculture',
  tur_justice: 'justice',
  tur_health: 'health',
  tur_education: 'education',
  tur_culture: 'culture',
  tur_family: 'family',
  tur_labor: 'labor',
  tur_youth: 'youth',
};

/**
 * Verified Wikimedia Commons official logos for all Turkish Strategic Institutions & Companies.
 */
export const TUR_INSTITUTION_EMBLEMS: Record<string, OfficialEmblemSpec> = {
  // 1. Millî Savunma
  inst_aselsan: {
    id: 'emb_aselsan',
    name: 'ASELSAN',
    monogram: 'ASELSAN',
    primaryColor: '#004B87',
    secondaryColor: '#0EA5E9',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/ASELSAN_logo.svg/250px-ASELSAN_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  inst_tusas: {
    id: 'emb_tusas',
    name: 'TUSAŞ (TAI)',
    monogram: 'TUSAŞ',
    primaryColor: '#003A70',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Turkish_Aerospace_Industries_logo.svg/250px-Turkish_Aerospace_Industries_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  inst_roketsan: {
    id: 'emb_roketsan',
    name: 'ROKETSAN',
    monogram: 'ROKETSAN',
    primaryColor: '#15803D',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Roketsan_logo.svg/250px-Roketsan_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  inst_havelsan_stm: {
    id: 'emb_havelsan_stm',
    name: 'HAVELSAN & STM',
    monogram: 'HAVELSAN',
    primaryColor: '#005596',
    secondaryColor: '#0EA5E9',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Havelsan_logo.svg/250px-Havelsan_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  inst_bmc_baykar_mke: {
    id: 'emb_bmc_baykar_mke',
    name: 'BMC, BAYKAR & MKE',
    monogram: 'BAYKAR',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/BaykarLogo.png/250px-BaykarLogo.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Makine_ve_Kimya_End%C3%BCstrisi_Kurumu_logo.svg/250px-Makine_ve_Kimya_End%C3%BCstrisi_Kurumu_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  inst_mke: {
    id: 'emb_mke',
    name: 'Makine ve Kimya Endüstrisi (MKE)',
    monogram: 'MKE',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Makine_ve_Kimya_End%C3%BCstrisi_Kurumu_logo.svg/250px-Makine_ve_Kimya_End%C3%BCstrisi_Kurumu_logo.svg.png',
    ],
    fallbackMotif: 'defense',
  },
  // 2. Hazine ve Maliye
  inst_tcmb: {
    id: 'emb_tcmb',
    name: 'TCMB (Merkez Bankası)',
    monogram: 'TCMB',
    primaryColor: '#0F172A',
    secondaryColor: '#D97706',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/TCMB_logo.svg/250px-TCMB_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/The_CBRT_Logo.svg/250px-The_CBRT_Logo.svg.png',
    ],
    fallbackMotif: 'finance',
  },
  inst_gib: {
    id: 'emb_gib',
    name: 'Gelir İdaresi Başkanlığı (GİB)',
    monogram: 'GİB',
    primaryColor: '#B91C1C',
    secondaryColor: '#1E3A8A',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Gelir_%C4%B0daresi_Ba%C5%9Fkanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-Gelir_%C4%B0daresi_Ba%C5%9Fkanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'finance',
  },
  // 3. İçişleri
  inst_egm: {
    id: 'emb_egm',
    name: 'Emniyet Genel Müdürlüğü (EGM)',
    monogram: 'EGM',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Logo_of_General_Directorate_of_Security_%28Turkey%29.svg/250px-Logo_of_General_Directorate_of_Security_%28Turkey%29.svg.png',
    ],
    fallbackMotif: 'security',
  },
  inst_jandarma: {
    id: 'emb_jandarma',
    name: 'Jandarma Genel Komutanlığı',
    monogram: 'JGK',
    primaryColor: '#1E3A8A',
    secondaryColor: '#B91C1C',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Otoyol_Jandarmas%C4%B1_Logo.png/250px-Otoyol_Jandarmas%C4%B1_Logo.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Jandarma_Genel_Komutan%C4%B1_Forsu.jpg/250px-Jandarma_Genel_Komutan%C4%B1_Forsu.jpg',
    ],
    fallbackMotif: 'security',
  },
  inst_afad: {
    id: 'emb_afad',
    name: 'AFAD',
    monogram: 'AFAD',
    primaryColor: '#1D4ED8',
    secondaryColor: '#EA580C',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/AFAD_logo.svg/250px-AFAD_logo.svg.png',
    ],
    fallbackMotif: 'security',
  },
  // 4. Dışişleri
  inst_tika: {
    id: 'emb_tika',
    name: 'TİKA',
    monogram: 'TİKA',
    primaryColor: '#0284C7',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Tika_logo.svg/250px-Tika_logo.svg.png',
    ],
    fallbackMotif: 'diplomacy',
  },
  inst_ytb: {
    id: 'emb_ytb',
    name: 'YTB & Diplomasi Akademisi',
    monogram: 'YTB',
    primaryColor: '#0369A1',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Yurtd%C4%B1%C5%9F%C4%B1_T%C3%BCrkler_ve_Akraba_Topluluklar_Ba%C5%9Fkanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-Yurtd%C4%B1%C5%9F%C4%B1_T%C3%BCrkler_ve_Akraba_Topluluklar_Ba%C5%9Fkanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'diplomacy',
  },
  // 5. Sanayi ve Teknoloji
  inst_tubitak_tua: {
    id: 'emb_tubitak_tua',
    name: 'TÜBİTAK, TUA & Teknoparklar',
    monogram: 'TÜBİTAK',
    primaryColor: '#DC2626',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/T%C3%9CB%C4%B0TAK_logo.svg/250px-T%C3%9CB%C4%B0TAK_logo.svg.png',
    ],
    fallbackMotif: 'tech',
  },
  inst_kosgeb: {
    id: 'emb_kosgeb',
    name: 'KOSGEB & Millî Teknoloji Hamlesi',
    monogram: 'KOSGEB',
    primaryColor: '#005696',
    secondaryColor: '#F59E0B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/KOSGEB_logo.svg/250px-KOSGEB_logo.svg.png',
    ],
    fallbackMotif: 'tech',
  },
  inst_tubitak: {
    id: 'emb_tubitak',
    name: 'TÜBİTAK',
    monogram: 'TÜBİTAK',
    primaryColor: '#DC2626',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/T%C3%9CB%C4%B0TAK_logo.svg/250px-T%C3%9CB%C4%B0TAK_logo.svg.png',
    ],
    fallbackMotif: 'tech',
  },
  inst_tua: {
    id: 'emb_tua',
    name: 'Türkiye Uzay Ajansı (TUA)',
    monogram: 'TUA',
    primaryColor: '#0F172A',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Logo_of_Turkish_Space_Agency_%28Turkish%29.svg/250px-Logo_of_Turkish_Space_Agency_%28Turkish%29.svg.png',
    ],
    fallbackMotif: 'tech',
  },
  // 6. Enerji ve Tabii Kaynaklar
  inst_tpao_etimaden: {
    id: 'emb_tpao_etimaden',
    name: 'TPAO, ETİ MADEN & EÜAŞ',
    monogram: 'TPAO',
    primaryColor: '#DC2626',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/T%C3%BCrkiye_Petrolleri_logo.svg/250px-T%C3%BCrkiye_Petrolleri_logo.svg.png',
    ],
    fallbackMotif: 'energy',
  },
  inst_tpao: {
    id: 'emb_tpao',
    name: 'Türkiye Petrolleri (TPAO)',
    monogram: 'TPAO',
    primaryColor: '#DC2626',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/T%C3%BCrkiye_Petrolleri_logo.svg/250px-T%C3%BCrkiye_Petrolleri_logo.svg.png',
    ],
    fallbackMotif: 'energy',
  },
  inst_botas_tenmak: {
    id: 'emb_botas_tenmak',
    name: 'BOTAŞ & TENMAK',
    monogram: 'TENMAK',
    primaryColor: '#0284C7',
    secondaryColor: '#EA580C',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/TENMAK_logo.svg/250px-TENMAK_logo.svg.png',
    ],
    fallbackMotif: 'energy',
  },
  // 7. Ulaştırma ve Altyapı
  inst_tcdd_kgm_dhmi: {
    id: 'emb_tcdd_kgm_dhmi',
    name: 'TCDD, KGM & DHMİ',
    monogram: 'UAB',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/TransportMinistryTR.png/250px-TransportMinistryTR.png',
    ],
    fallbackMotif: 'transport',
  },
  inst_tcdd: {
    id: 'emb_tcdd',
    name: 'TCDD',
    monogram: 'TCDD',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/TransportMinistryTR.png/250px-TransportMinistryTR.png',
    ],
    fallbackMotif: 'transport',
  },
  inst_kgm: {
    id: 'emb_kgm',
    name: 'Karayolları Genel Müdürlüğü (KGM)',
    monogram: 'KGM',
    primaryColor: '#EA580C',
    secondaryColor: '#1E293B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/KGM_logo.svg/250px-KGM_logo.svg.png',
    ],
    fallbackMotif: 'transport',
  },
  // 8. Çevre, Şehircilik ve İklim Değişikliği
  inst_toki: {
    id: 'emb_toki',
    name: 'TOKİ (Toplu Konut İdaresi)',
    monogram: 'TOKİ',
    primaryColor: '#15803D',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/%C3%87evre%2C_%C5%9Eehircilik_ve_%C4%B0klim_De%C4%9Fi%C5%9Fikli%C4%9Fi_Bakanl%C4%B1%C4%9F%C4%B1_logo.png/250px-%C3%87evre%2C_%C5%9Eehircilik_ve_%C4%B0klim_De%C4%9Fi%C5%9Fikli%C4%9Fi_Bakanl%C4%B1%C4%9F%C4%B1_logo.png',
    ],
    fallbackMotif: 'environment',
  },
  // 9. Tarım ve Orman
  inst_ogm: {
    id: 'emb_ogm',
    name: 'Orman Genel Müdürlüğü (OGM)',
    monogram: 'OGM',
    primaryColor: '#15803D',
    secondaryColor: '#166534',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/tr/thumb/d/d4/Orman_Genel_M%C3%BCd%C3%BCrl%C3%BC%C4%9F%C3%BC_logo.png/250px-Orman_Genel_M%C3%BCd%C3%BCrl%C3%BC%C4%9F%C3%BC_logo.png',
    ],
    fallbackMotif: 'agriculture',
  },
  inst_tmo_dsi: {
    id: 'emb_tmo_dsi',
    name: 'TMO & DSİ',
    monogram: 'TMO',
    primaryColor: '#B45309',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/TMO_logo.svg/250px-TMO_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Logo_-_T%C3%BCrkisches_Amt_f%C3%BCr_Wasserwirtschaft.svg/250px-Logo_-_T%C3%BCrkisches_Amt_f%C3%BCr_Wasserwirtschaft.svg.png',
    ],
    fallbackMotif: 'agriculture',
  },
  // 10. Adalet
  inst_uyap: {
    id: 'emb_uyap',
    name: 'UYAP & Adalet Akademisi',
    monogram: 'UYAP',
    primaryColor: '#991B1B',
    secondaryColor: '#B45309',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Logo_of_Ministry_of_Justice_%28Turkey%29.svg/250px-Logo_of_Ministry_of_Justice_%28Turkey%29.svg.png',
    ],
    fallbackMotif: 'justice',
  },
  // 11. Sağlık
  inst_tuseb: {
    id: 'emb_tuseb',
    name: 'TÜSEB & Şehir Hastaneleri',
    monogram: 'TÜSEB',
    primaryColor: '#0284C7',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Logo_of_Ministry_of_Health_%28Turkey%29.png/250px-Logo_of_Ministry_of_Health_%28Turkey%29.png',
    ],
    fallbackMotif: 'health',
  },
  // 12. Millî Eğitim
  inst_meb: {
    id: 'emb_meb',
    name: 'MEB Mesleki ve Dijital Eğitim',
    monogram: 'MEB',
    primaryColor: '#DC2626',
    secondaryColor: '#1E3A8A',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Milli_E%C4%9Fitim_Bakanl%C4%B1%C4%9F%C4%B1_Logo.svg/250px-Milli_E%C4%9Fitim_Bakanl%C4%B1%C4%9F%C4%B1_Logo.svg.png',
    ],
    fallbackMotif: 'education',
  },
  // 13. Kültür ve Turizm
  inst_tga: {
    id: 'emb_tga',
    name: 'TGA (Türkiye Turizm Tanıtım Ajansı)',
    monogram: 'TGA',
    primaryColor: '#B45309',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/CultureMinistryTR.png/250px-CultureMinistryTR.png',
    ],
    fallbackMotif: 'culture',
  },
  // 14. Aile ve Sosyal Hizmetler
  inst_aile_fonu: {
    id: 'emb_aile_fonu',
    name: 'Aile ve Gençlik Fonu',
    monogram: 'AGF',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/T.C._Aile_ve_Sosyal_Hizmetler_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg/250px-T.C._Aile_ve_Sosyal_Hizmetler_Bakanl%C4%B1%C4%9F%C4%B1_logo.svg.png',
    ],
    fallbackMotif: 'social',
  },
  // 15. Çalışma ve Sosyal Güvenlik
  inst_iskur_sgk: {
    id: 'emb_iskur_sgk',
    name: 'İŞKUR & SGK',
    monogram: 'İŞKUR',
    primaryColor: '#0369A1',
    secondaryColor: '#DC2626',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/T%C3%BCrkiye_%C4%B0%C5%9F_Kurumu_logo.svg/250px-T%C3%BCrkiye_%C4%B0%C5%9F_Kurumu_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/T.C._Sosyal_G%C3%BCvenlik_Kurumu_logo.svg/250px-T.C._Sosyal_G%C3%BCvenlik_Kurumu_logo.svg.png',
    ],
    fallbackMotif: 'social',
  },
  // 16. Gençlik ve Spor
  inst_teknofest: {
    id: 'emb_teknofest',
    name: 'TEKNOFEST & Gençlik Merkezleri',
    monogram: 'GSB',
    primaryColor: '#DC2626',
    secondaryColor: '#0284C7',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Gen%C3%A7lik_ve_Spor_Bakanl%C4%B1%C4%9F%C4%B1.svg/250px-Gen%C3%A7lik_ve_Spor_Bakanl%C4%B1%C4%9F%C4%B1.svg.png',
    ],
    fallbackMotif: 'crescent-star',
  },
};

/** National state coat-of-arms / seals for foreign countries */
const FOREIGN_STATE_SEALS: Record<string, { url: string; primary: string; secondary: string; mono: string }> = {
  USA: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Great_Seal_of_the_United_States_%28obverse%29.svg/250px-Great_Seal_of_the_United_States_%28obverse%29.svg.png',
    primary: '#1E3A8A',
    secondary: '#B91C1C',
    mono: 'USA',
  },
  DEU: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Coat_of_arms_of_Germany.svg/250px-Coat_of_arms_of_Germany.svg.png',
    primary: '#1E293B',
    secondary: '#D97706',
    mono: 'DEU',
  },
  GBR: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Coat_of_arms_of_the_United_Kingdom_%282022%2C_variant_2%29.svg/250px-Coat_of_arms_of_the_United_Kingdom_%282022%2C_variant_2%29.svg.png',
    primary: '#1E3A8A',
    secondary: '#DC2626',
    mono: 'GBR',
  },
  FRA: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Armoiries_r%C3%A9publique_fran%C3%A7aise.svg/250px-Armoiries_r%C3%A9publique_fran%C3%A7aise.svg.png',
    primary: '#1D4ED8',
    secondary: '#DC2626',
    mono: 'FRA',
  },
  CHN: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/National_Emblem_of_the_People%27s_Republic_of_China_%282%29.svg/250px-National_Emblem_of_the_People%27s_Republic_of_China_%282%29.svg.png',
    primary: '#DC2626',
    secondary: '#EAB308',
    mono: 'CHN',
  },
  RUS: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Roscosmos_logo_ru.svg/250px-Roscosmos_logo_ru.svg.png',
    primary: '#1E3A8A',
    secondary: '#DC2626',
    mono: 'RUS',
  },
};

/** Specific department seals for foreign powers */
const FOREIGN_MINISTRY_SEALS: Record<string, Partial<Record<MinistryKey, string>>> = {
  USA: {
    defense:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Seal_of_the_United_States_Department_of_Defense.svg/250px-Seal_of_the_United_States_Department_of_Defense.svg.png',
    treasury:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Seal_of_the_United_States_Department_of_the_Treasury.svg/250px-Seal_of_the_United_States_Department_of_the_Treasury.svg.png',
    foreign:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Seal_of_the_United_States_Department_of_State.svg/250px-Seal_of_the_United_States_Department_of_State.svg.png',
    interior:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Seal_of_the_Federal_Bureau_of_Investigation.svg/250px-Seal_of_the_Federal_Bureau_of_Investigation.svg.png',
  },
};

const FOREIGN_INSTITUTION_URLS: Record<string, string> = {
  usa_darpa:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/DARPA_Logo_2010.png/250px-DARPA_Logo_2010.png',
  usa_lockheed:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Seal_of_the_United_States_Department_of_Defense.svg/250px-Seal_of_the_United_States_Department_of_Defense.svg.png',
  usa_fed:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Seal_of_the_United_States_Federal_Reserve_System.svg/250px-Seal_of_the_United_States_Federal_Reserve_System.svg.png',
  usa_nasa:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/NASA_logo.svg/250px-NASA_logo.svg.png',
  usa_fbi:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Seal_of_the_Federal_Bureau_of_Investigation.svg/250px-Seal_of_the_Federal_Bureau_of_Investigation.svg.png',
  deu_bundesbank:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Deutsche_Bundesbank_logo.svg/250px-Deutsche_Bundesbank_logo.svg.png',
  rus_gazprom:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Gazprom_logo.svg/250px-Gazprom_logo.svg.png',
  rus_roscosmos:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Roscosmos_logo_ru.svg/250px-Roscosmos_logo_ru.svg.png',
};

function keyToMotif(key: MinistryKey): EmblemFallbackMotif {
  switch (key) {
    case 'defense':
      return 'defense';
    case 'treasury':
      return 'finance';
    case 'interior':
      return 'security';
    case 'foreign':
      return 'diplomacy';
    case 'industry':
      return 'tech';
    case 'energy':
      return 'energy';
    case 'justice':
      return 'justice';
    case 'transport':
      return 'transport';
    case 'agriculture':
      return 'agriculture';
    case 'health':
      return 'health';
    case 'education':
      return 'education';
    case 'environment':
      return 'environment';
    case 'culture':
      return 'culture';
    case 'family':
    case 'labor':
    case 'youth':
      return 'social';
  }
}

export function getMinistryEmblem(
  countryId: string,
  ministryKey: MinistryKey,
  shortTitle?: string
): OfficialEmblemSpec {
  if (countryId === 'TUR') {
    return TUR_MINISTRY_EMBLEMS[ministryKey];
  }

  const specificUrl = FOREIGN_MINISTRY_SEALS[countryId]?.[ministryKey];
  const stateSeal = FOREIGN_STATE_SEALS[countryId];
  const urls: string[] = [];
  if (specificUrl) urls.push(specificUrl);
  if (stateSeal?.url && countryId !== 'RUS') urls.push(stateSeal.url);

  const label = shortTitle ?? ministryKey.toUpperCase();
  return {
    id: `emb_${countryId.toLowerCase()}_${ministryKey}`,
    name: `${countryId} ${label}`,
    monogram: (stateSeal?.mono ?? countryId.slice(0, 3)).toUpperCase(),
    primaryColor: stateSeal?.primary ?? '#1E3A8A',
    secondaryColor: stateSeal?.secondary ?? '#0284C7',
    imageUrls: urls,
    fallbackMotif: keyToMotif(ministryKey),
  };
}

export function getCabinetMinisterEmblem(
  countryId: string,
  ministerId: string,
  category: CabinetMinisterData['category'],
  shortMinistry: string
): OfficialEmblemSpec {
  if (countryId === 'TUR') {
    const mappedKey = TUR_MINISTER_ID_TO_KEY[ministerId];
    if (mappedKey) return TUR_MINISTRY_EMBLEMS[mappedKey];
    if (TUR_EXTRA_CABINET_EMBLEMS[ministerId]) return TUR_EXTRA_CABINET_EMBLEMS[ministerId];
  }

  const categoryToKey: Record<CabinetMinisterData['category'], MinistryKey> = {
    executive: 'foreign',
    foreign: 'foreign',
    economy: 'treasury',
    defense: 'defense',
    interior: 'interior',
    justice: 'justice',
    industry: 'industry',
    social: 'health',
  };

  if (countryId !== 'TUR' && category === 'executive') {
    const seal = FOREIGN_STATE_SEALS[countryId];
    return {
      id: `emb_${countryId.toLowerCase()}_exec`,
      name: `${countryId} ${shortMinistry}`,
      monogram: (seal?.mono ?? countryId.slice(0, 3)).toUpperCase(),
      primaryColor: seal?.primary ?? '#1E3A8A',
      secondaryColor: seal?.secondary ?? '#D97706',
      imageUrls: seal?.url && countryId !== 'RUS' ? [seal.url] : [],
      fallbackMotif: 'state-seal',
    };
  }

  return getMinistryEmblem(countryId, categoryToKey[category], shortMinistry);
}

export function getInstitutionEmblem(
  countryId: string,
  institutionId: string,
  shortName: string,
  ministryKey: MinistryKey
): OfficialEmblemSpec {
  if (countryId === 'TUR' && TUR_INSTITUTION_EMBLEMS[institutionId]) {
    return TUR_INSTITUTION_EMBLEMS[institutionId];
  }

  const foreignUrl = FOREIGN_INSTITUTION_URLS[institutionId];
  const stateSeal = FOREIGN_STATE_SEALS[countryId];
  const urls: string[] = [];
  if (foreignUrl) urls.push(foreignUrl);
  else if (stateSeal?.url && countryId !== 'RUS') urls.push(stateSeal.url);

  const compactMono = shortName.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/g, '').slice(0, 6).toUpperCase() || 'KURUM';

  return {
    id: `emb_inst_${institutionId}`,
    name: shortName,
    monogram: compactMono,
    primaryColor: stateSeal?.primary ?? '#0F4C81',
    secondaryColor: stateSeal?.secondary ?? '#0EA5E9',
    imageUrls: urls,
    fallbackMotif: keyToMotif(ministryKey),
  };
}
