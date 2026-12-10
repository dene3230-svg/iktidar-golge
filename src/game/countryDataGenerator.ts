import type { CountryData } from '../types/game';
import type {
  CabinetMinisterData,
  GovernanceProfile,
  MinisterEffect,
  PartyRole,
  PoliticalPartyData,
} from './governanceData';
import type { IdeologyBlocDef, IdeologyBlocId, PartyLogoId } from './ideologyData';
import type {
  ConstitutionalArticleDef,
  CountryLegalCatalog,
  LawDef,
} from './lawData';
import type {
  InstitutionDef,
  MinistryKey,
  ProjectDef,
  ProjectVisualTheme,
} from './ministryData';
import { PROJECT_PHOTOS } from './turkishProjectsCatalog';
import { getCompactCountryMetaByIso3 } from './worldCountryCatalog';

export type LegislativeMode =
  | 'presidential'
  | 'federal_congress'
  | 'parliamentary'
  | 'constitutional_monarchy'
  | 'monarchy_decree'
  | 'single_party'
  | 'islamic_republic'
  | 'confederation';

interface CompactParty {
  id: string;
  name: string;
  shortName: string;
  color: string;
  seats: number;
  leader: string;
  role: PartyRole;
  roleLabel: string;
}

interface CompactCorpProject {
  name: string;
  desc: string;
  photo: string;
  theme: ProjectVisualTheme;
  pp: number;
  cost: number;
  days: number;
  effects: MinisterEffect[];
  modifiers: ProjectDef['modifiers'];
}

interface CompactCorp {
  id: string;
  ministry: MinistryKey;
  name: string;
  shortName: string;
  role: string;
  projects: CompactCorpProject[];
}

export interface MajorCountryDeepProfile {
  officialName: string;
  legislativeMode: LegislativeMode;
  parliamentName: string;
  parliamentShort: string;
  totalSeats: number;
  constitutionTitle: string;
  constitutionSubtitle: string;
  electoralSystem: string;
  parties: CompactParty[];
  /** Named real/authentic 2026 ministers mapped by key */
  ministers: Partial<Record<MinistryKey, string>>;
  /** 5 ideology bloc overrides (matching the 5 IdeologyBlocId slots) */
  ideologyNames: Record<IdeologyBlocId, { partyName: string; shortName: string; leader: string; color: string; ideology: string }>;
  /** Real national defense/tech/energy corporations & photo projects */
  corporations: CompactCorp[];
}

const P = {
  akkuyuNuclear: PROJECT_PHOTOS.akkuyu,
  altayTank: PROJECT_PHOTOS.altayTank,
  boronMine: PROJECT_PHOTOS.botasRare,
  hisarMissile: PROJECT_PHOTOS.siper,
  kaaanJet: PROJECT_PHOTOS.kaan,
  karapinarSolar: PROJECT_PHOTOS.tokiGreen,
  marmarayRail: PROJECT_PHOTOS.tcddYht,
  milgemShip: PROJECT_PHOTOS.milgemIstif,
  sakaryaGas: PROJECT_PHOTOS.tpaoSakarya,
  spaceRocket: PROJECT_PHOTOS.tuaMoon,
  techChip: PROJECT_PHOTOS.tubitakChip,
  tusebVaccine: PROJECT_PHOTOS.tusebVaccine,
} as const;

/** Helper to keep major country project definitions concise and strictly typed */
function mkProj(
  name: string,
  desc: string,
  photo: string,
  theme: ProjectVisualTheme,
  pp: number,
  cost: number,
  days: number,
  effects: MinisterEffect[],
  modifiers: ProjectDef['modifiers']
): CompactCorpProject {
  return { name, desc, photo, theme, pp, cost, days, effects, modifiers };
}

export const MAJOR_DEEP_PROFILES: Record<string, MajorCountryDeepProfile> = {
  USA: {
    officialName: 'Amerika Birleşik Devletleri',
    legislativeMode: 'federal_congress',
    parliamentName: 'ABD Kongresi (Temsilciler Meclisi)',
    parliamentShort: 'Kongre',
    totalSeats: 435,
    constitutionTitle: 'ABD Federal Anayasası (1787 — 27 Ek Madde ile Yürürlükte)',
    constitutionSubtitle: 'Anayasa değişikliği için Kongre’nin iki kanadında 2/3 nitelikli çoğunluk ve eyalet onayı gerekir.',
    electoralSystem: 'Seçiciler Kurulu & İki Kanatlı Federal Kongre',
    parties: [
      { id: 'usa_gop', name: 'Cumhuriyetçi Parti (GOP)', shortName: 'GOP', color: '#DC2626', seats: 220, leader: 'Donald Trump / Mike Johnson', role: 'ruling', roleLabel: 'İktidar & Kongre Çoğunluğu' },
      { id: 'usa_dem', name: 'Demokrat Parti', shortName: 'DEM', color: '#2563EB', seats: 215, leader: 'Hakeem Jeffries', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
    ],
    ministers: {
      defense: 'Pete Hegseth (Savunma Bakanı)',
      foreign: 'Marco Rubio (Dışişleri Bakanı)',
      treasury: 'Scott Bessent (Hazine Bakanı)',
      interior: 'Kristi Noem (İç Güvenlik Bakanı)',
      justice: 'Pam Bondi (Adalet Bakanı)',
      industry: 'Howard Lutnick (Ticaret & Sanayi Bakanı)',
      energy: 'Chris Wright (Enerji Bakanı)',
      transport: 'Sean Duffy (Ulaştırma Bakanı)',
      health: 'Robert F. Kennedy Jr. (Sağlık Bakanı)',
      education: 'Linda McMahon (Eğitim Bakanı)',
      agriculture: 'Brooke Rollins (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Cumhuriyetçi Parti (GOP)', shortName: 'GOP', leader: 'Donald Trump', color: '#DC2626', ideology: 'Ulusal Muhafazakârlık' },
      chp: { partyName: 'Demokrat Parti', shortName: 'DEM', leader: 'Hakeem Jeffries', color: '#2563EB', ideology: 'Modern Sosyal Liberalizm' },
      nationalist: { partyName: 'America First Egemenlik Kanadı', shortName: 'MAGA', leader: 'JD Vance', color: '#B91C1C', ideology: 'Korumacı Ulusalcılık' },
      left: { partyName: 'İlerici Demokratik Emek Kanadı', shortName: 'PROG', leader: 'Bernie Sanders', color: '#7C3AED', ideology: 'Demokratik Sosyalizm' },
      liberal: { partyName: 'Özgürlükçü & Teknokrat İttifak', shortName: 'LIB', leader: 'Silikon Vadisi Konseyi', color: '#0EA5E9', ideology: 'Serbest Piyasa Teknokrasisi' },
    },
    corporations: [
      {
        id: 'usa_lockheed', ministry: 'defense', name: 'Lockheed Martin Aeronautics', shortName: 'Lockheed',
        role: '5. & 6. Nesil Savaş Uçakları, Hipersonik Sistemler',
        projects: [
          mkProj('F-35 Block 4 & NGAD 6. Nesil Savaş Uçağı', 'Hava üstünlüğü ve ağ merkezli hayalet savaş uçağı seri üretim hattını genişletir.', P.kaaanJet, 'air', 90, 480, 50, [{ label: '+22% Hava & Askeri Üretim', kind: 'positive' }, { label: '+10% Teknoloji', kind: 'positive' }], { militaryOutputPct: 22, dailyTechPct: 10 }),
          mkProj('THAAD & Aegis Balistik Füze Kalkanı', 'Küresel füze savunma ve erken ihbar radar ağını güçlendirir.', P.hisarMissile, 'missile', 80, 390, 45, [{ label: '+18% Savunma Kapasitesi', kind: 'positive' }], { militaryOutputPct: 18, stabilityDelta: 3 }),
        ],
      },
      {
        id: 'usa_rtx', ministry: 'defense', name: 'RTX / Raytheon & Northrop Grumman', shortName: 'Raytheon',
        role: 'Stratejik Bombardıman, Patriot & Hassas Mühimmat',
        projects: [
          mkProj('B-21 Raider Hayalet Stratejik Bombardıman Filosu', 'Uzun menzilli nükleer ve konvansiyonel caydırıcılık filosunu devreye alır.', P.kaaanJet, 'air', 95, 520, 55, [{ label: '+24% Askeri Caydırıcılık', kind: 'positive' }], { militaryOutputPct: 24 }),
        ],
      },
      {
        id: 'usa_darpa', ministry: 'defense', name: 'DARPA', shortName: 'DARPA',
        role: 'İleri Savunma Ar-Ge, Hipersonik Sistemler & Otonom Sürüler',
        projects: [
          mkProj('Hipersonik Seyir & Otonom Sürü İHA Programı', 'Yeni nesil askeri yapay zekâ ve hipersonik caydırıcılık teknolojilerini geliştirir.', P.hisarMissile, 'missile', 85, 360, 42, [{ label: '+16% Askeri & Ar-Ge Hızı', kind: 'positive' }], { militaryOutputPct: 16, dailyTechPct: 14 }),
          mkProj('Ağ Merkezli Kuantum Radar & Siber Kalkan', 'Erken ihbar ve elektronik harp üstünlüğünü küresel ölçeğe taşır.', P.techChip, 'tech', 80, 320, 38, [{ label: '+18% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 18 }),
        ],
      },
      {
        id: 'usa_spacex', ministry: 'industry', name: 'SpaceX & NASA Uzay Programı', shortName: 'SpaceX',
        role: 'Starship, Starlink Uydu Ağı & Artemis Ay Üssü',
        projects: [
          mkProj('Starship Yeniden Kullanılabilir Ağır Fırlatma & Starlink', 'Küresel uydu internet ve yörünge lojistiğiyle Ar-Ge ile geliri zirveye taşır.', P.spaceRocket, 'space', 85, 420, 45, [{ label: '+24% Teknoloji Hızı', kind: 'positive' }, { label: '+14% Gelir', kind: 'positive' }], { dailyTechPct: 24, treasuryIncomePct: 14 }),
          mkProj('CHIPS Act Yerli 2nm Yarı İletken Fabrikaları', 'Arizona ve Ohio’da ileri litografi çip tesislerini tam kapasiteye geçirir.', P.techChip, 'tech', 80, 380, 40, [{ label: '+18% Sanayi & Teknoloji', kind: 'positive' }], { dailyTechPct: 18, civilianSpeedPct: 14 }),
        ],
      },
      {
        id: 'usa_nasa_chips', ministry: 'industry', name: 'NASA & CHIPS Bilim Kurulu', shortName: 'NASA / CHIPS',
        role: 'Yarı İletken Ekosistemi, Artemis & Ulusal Bilim Vakfı',
        projects: [
          mkProj('Artemis Ay Üssü & Derin Uzay İletişim Ağı', 'Uzay mühendisliği ve ileri malzeme teknolojilerinde küresel liderliği pekiştirir.', P.spaceRocket, 'space', 85, 400, 45, [{ label: '+20% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 20 }),
          mkProj('Ulusal Kuantum Hesaplama & Yapay Zekâ Süper Kümeleri', 'Sivil ve savunma sanayiinin Ar-Ge verimliliğini katlar.', P.techChip, 'tech', 75, 340, 38, [{ label: '+16% Sanayi & Ar-Ge', kind: 'positive' }], { dailyTechPct: 16, civilianSpeedPct: 10 }),
        ],
      },
      {
        id: 'usa_energy', ministry: 'energy', name: 'ABD Enerji Bakanlığı & Westinghouse', shortName: 'Westinghouse',
        role: 'Permian LNG Terminalleri & Küçük Modüler Reaktörler',
        projects: [
          mkProj('AP1000 & SMR Nükleer Enerji Koridoru', 'Yapay zekâ veri merkezleri ve ağır sanayi için kesintisiz baz yük sağlar.', P.akkuyuNuclear, 'energy', 75, 340, 40, [{ label: '+20% Enerji & Petrol Geliri', kind: 'positive' }], { resourcePct: { oil: 20 }, civilianSpeedPct: 10 }),
        ],
      },
    ],
  },

  RUS: {
    officialName: 'Rusya Federasyonu',
    legislativeMode: 'presidential',
    parliamentName: 'Devlet Duması & Federasyon Konseyi',
    parliamentShort: 'Duma',
    totalSeats: 450,
    constitutionTitle: 'Rusya Federasyonu Anayasası (1993 — 2020 Değişiklikleri)',
    constitutionSubtitle: 'Anayasa değişikliği için Devlet Duması’nda 2/3 ve Federasyon Konseyi’nde 3/4 onay gerekir.',
    electoralSystem: 'Karma Seçim Sistemi & Güçlü Başkanlık',
    parties: [
      { id: 'rus_ur', name: 'Birleşik Rusya (Yedinaya Rossiya)', shortName: 'BR', color: '#1D4ED8', seats: 324, leader: 'Dmitri Medvedev', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'rus_kprf', name: 'Rusya Federasyonu Komünist Partisi', shortName: 'KPRF', color: '#DC2626', seats: 57, leader: 'Gennadi Züganov', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'rus_sr', name: 'Adil Rusya — Gerçek İçin', shortName: 'AR', color: '#F59E0B', seats: 28, leader: 'Sergey Mironov', role: 'alliance', roleLabel: 'Destekçi Blok' },
      { id: 'rus_ldpr', name: 'Liberal Demokrat Parti (LDPR)', shortName: 'LDPR', color: '#0284C7', seats: 21, leader: 'Leonid Slutski', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'rus_np', name: 'Yeni İnsanlar', shortName: 'Yİ', color: '#14B8A6', seats: 20, leader: 'Aleksey Neçayev', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Andrey Belousov (Savunma Bakanı)',
      foreign: 'Sergey Lavrov (Dışişleri Bakanı)',
      treasury: 'Anton Siluanov (Maliye Bakanı)',
      interior: 'Vladimir Kolokoltsev (İçişleri Bakanı)',
      justice: 'Konstantin Çuyçenko (Adalet Bakanı)',
      industry: 'Anton Alihanov (Sanayi ve Ticaret Bakanı)',
      energy: 'Sergey Tsivilyov (Enerji Bakanı)',
      transport: 'Roman Starovoyt (Ulaştırma Bakanı)',
      health: 'Mihail Muraşko (Sağlık Bakanı)',
      agriculture: 'Oksana Lut (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Birleşik Rusya', shortName: 'BR', leader: 'Vladimir Putin', color: '#1D4ED8', ideology: 'Devletçi Muhafazakârlık' },
      chp: { partyName: 'Yeni İnsanlar & Reformcular', shortName: 'Yİ', leader: 'Aleksey Neçayev', color: '#14B8A6', ideology: 'Modernist Merkez' },
      nationalist: { partyName: 'Avrasyacı Ulusal Egemenlik (LDPR)', shortName: 'LDPR', leader: 'Leonid Slutski', color: '#0284C7', ideology: 'Avrasyacı Milliyetçilik' },
      left: { partyName: 'Komünist Parti (KPRF)', shortName: 'KPRF', leader: 'Gennadi Züganov', color: '#DC2626', ideology: 'Devlet Sosyalizmi' },
      liberal: { partyName: 'Ekonomik Teknokrasi Kanadı', shortName: 'TEK', leader: 'Merkez Bankası Konseyi', color: '#0EA5E9', ideology: 'Piyasa Teknokrasisi' },
    },
    corporations: [
      {
        id: 'rus_rostec', ministry: 'defense', name: 'Rostec & Sukhoi / Uralvagonzavod', shortName: 'Rostec',
        role: 'Su-57 Savaş Uçakları, Zırhlı Araçlar & Topçu Sistemleri',
        projects: [
          mkProj('Su-57 Felon & S-70 Okhotnik Filosu', '5. nesil hava üstünlüğü ve ağır SİHA üretim bantlarını büyütür.', P.kaaanJet, 'air', 85, 360, 45, [{ label: '+20% Askeri Üretim', kind: 'positive' }, { label: '+8% Teknoloji', kind: 'positive' }], { militaryOutputPct: 20, dailyTechPct: 8 }),
          mkProj('Almaz-Antey S-500 Prometey Hava Savunma Ağı', 'Stratosferik füze ve uydu savunma kalkanını güçlendirir.', P.hisarMissile, 'missile', 80, 320, 42, [{ label: '+18% Savunma Gücü', kind: 'positive' }], { militaryOutputPct: 18, stabilityDelta: 4 }),
        ],
      },
      {
        id: 'rus_rosatom', ministry: 'energy', name: 'Rosatom & Gazprom', shortName: 'Rosatom',
        role: 'Nükleer Reaktör İhracatı, Arktik LNG & Boru Hatları',
        projects: [
          mkProj('Sibirya’nın Gücü-2 & Arktik LNG Terminalleri', 'Avrasya enerji ihracatını genişleterek yüksek döviz geliri üretir.', P.sakaryaGas, 'energy', 75, 310, 40, [{ label: '+22% Petrol/Gaz Üretimi', kind: 'positive' }, { label: '+12% Hazine', kind: 'positive' }], { resourcePct: { oil: 22 }, treasuryIncomePct: 12 }),
          mkProj('Rosatom Hızlı Nötron Reaktör & Nükleer Buzkıranlar', 'Kuzey Deniz Yolu ticaretini ve nükleer kapasiteyi büyütür.', P.akkuyuNuclear, 'energy', 80, 340, 45, [{ label: '+16% Sanayi & Ar-Ge', kind: 'positive' }], { civilianSpeedPct: 12, dailyTechPct: 12 }),
        ],
      },
      {
        id: 'rus_roscosmos', ministry: 'industry', name: 'Roscosmos Uzay Kurumu', shortName: 'Roscosmos',
        role: 'Angara-A5 Roketleri & GLONASS Uydu Takımı',
        projects: [
          mkProj('Angara-A5 & Yeni Nesil GLONASS Uydu Ağı', 'Askeri navigasyon ve uzay fırlatma bağımsızlığını pekiştirir.', P.spaceRocket, 'space', 75, 290, 40, [{ label: '+18% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 18 }),
        ],
      },
    ],
  },

  CHN: {
    officialName: 'Çin Halk Cumhuriyeti',
    legislativeMode: 'single_party',
    parliamentName: 'Ulusal Halk Kongresi (NPC)',
    parliamentShort: 'UHK',
    totalSeats: 2977,
    constitutionTitle: 'Çin Halk Cumhuriyeti Anayasası (1982 — 2018 Değişiklikleri)',
    constitutionSubtitle: 'Anayasa ve temel yasalar Ulusal Halk Kongresi Daimi Komitesi teklifi ve 2/3 oyla kabul edilir.',
    electoralSystem: 'Tek Parti Sosyalist Halk Kongresi Sistemi',
    parties: [
      { id: 'chn_ccp', name: 'Çin Komünist Partisi (ÇKP)', shortName: 'ÇKP', color: '#DC2626', seats: 2100, leader: 'Şi Cinping', role: 'ruling', roleLabel: 'Yönetici Parti' },
      { id: 'chn_uf', name: 'Birleşik Cephe Danışma Partileri', shortName: 'BCP', color: '#F59E0B', seats: 877, leader: 'Wang Huning', role: 'alliance', roleLabel: 'Danışma Bloğu' },
    ],
    ministers: {
      defense: 'Dong Jun (Ulusal Savunma Bakanı)',
      foreign: 'Wang Yi (Dışişleri Bakanı)',
      treasury: 'Lan Fo’an (Maliye Bakanı)',
      interior: 'Wang Xiaohong (Kamu Güvenliği Bakanı)',
      justice: 'He Rong (Adalet Bakanı)',
      industry: 'Jin Zhuanglong (Sanayi ve Bilgi Teknolojileri)',
      energy: 'Wang Hongzhi (Ulusal Enerji İdaresi)',
      transport: 'Liu Wei (Ulaştırma Bakanı)',
      health: 'Lei Haichao (Ulusal Sağlık Komisyonu)',
      agriculture: 'Han Jun (Tarım ve Kırsal İşler)',
    },
    ideologyNames: {
      akp: { partyName: 'ÇKP Merkez Komitesi', shortName: 'ÇKP', leader: 'Şi Cinping', color: '#DC2626', ideology: 'Çin Özellikli Sosyalizm' },
      chp: { partyName: 'Ekonomik Reform & Açılım Kanadı', shortName: 'REF', leader: 'Li Qiang', color: '#0EA5E9', ideology: 'Pragmatik Teknokrasi' },
      nationalist: { partyName: 'Ulusal Egemenlik & Savunma Kanadı', shortName: 'EGEM', leader: 'Merkezi Askeri Komisyon', color: '#B91C1C', ideology: 'Stratejik Ulusalcılık' },
      left: { partyName: 'Ortak Refah & Devlet Planlama', shortName: 'PLAN', leader: 'Halk Planlama Konseyi', color: '#991B1B', ideology: 'Merkezi Planlama' },
      liberal: { partyName: 'Kıyı Ticaret & İnovasyon Konseyi', shortName: 'İNOV', leader: 'Şanghay Ticaret Konseyi', color: '#2563EB', ideology: 'İhracatçı Piyasa' },
    },
    corporations: [
      {
        id: 'chn_avic', ministry: 'defense', name: 'AVIC & CASIC Savunma Grubu', shortName: 'AVIC',
        role: 'J-20 / J-35 Hayalet Uçaklar & Hipersonik Füzeler',
        projects: [
          mkProj('J-20B & J-35 Deniz Hayalet Savaş Uçağı Seri Üretimi', 'Pasifik hava üstünlüğü ve uçak gemisi filosu üretimini katlar.', P.kaaanJet, 'air', 90, 440, 48, [{ label: '+22% Askeri Üretim', kind: 'positive' }, { label: '+10% Teknoloji', kind: 'positive' }], { militaryOutputPct: 22, dailyTechPct: 10 }),
          mkProj('Type 004 Nükleer Uçak Gemisi & Donanma Programı', 'Mavi su donanması ve tersane kapasitesini zirveye taşır.', P.milgemShip, 'armor', 90, 460, 52, [{ label: '+20% Deniz & Askeri Güç', kind: 'positive' }], { militaryOutputPct: 20 }),
        ],
      },
      {
        id: 'chn_smic', ministry: 'industry', name: 'SMIC & Huawei HiSilicon', shortName: 'SMIC',
        role: 'Yerli EUV/DUV Litografi, 3nm Çip & Yapay Zekâ',
        projects: [
          mkProj('Tam Yerli Yarı İletken ve Yapay Zekâ Süper Kümesi', 'Dışa bağımlılığı sıfırlayarak mikroçip ve Ar-Ge hızını sıçratır.', P.techChip, 'tech', 85, 390, 42, [{ label: '+25% Teknoloji Hızı', kind: 'positive' }, { label: '+12% Fabrika Hızı', kind: 'positive' }], { dailyTechPct: 25, civilianSpeedPct: 12 }),
        ],
      },
      {
        id: 'chn_cnnc', ministry: 'energy', name: 'CNNC & State Grid Corporation', shortName: 'CNNC',
        role: 'Hualong One Reaktörleri & Gobi Dev GES/RES',
        projects: [
          mkProj('Hualong One Nükleer & Ultra Yüksek Gerilim Ağı', 'Sanayi bölgelerine dev temiz enerji aktararak üretimi büyütür.', P.akkuyuNuclear, 'energy', 75, 350, 40, [{ label: '+18% Sanayi Verimliliği', kind: 'positive' }], { civilianSpeedPct: 18 }),
        ],
      },
    ],
  },

  DEU: {
    officialName: 'Almanya Federal Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Alman Federal Meclisi (Bundestag)',
    parliamentShort: 'Bundestag',
    totalSeats: 630,
    constitutionTitle: 'Almanya Federal Anayasası (Grundgesetz — 1949/2026)',
    constitutionSubtitle: 'Anayasa değişikliği için Bundestag ve Bundesrat’ta 2/3 nitelikli çoğunluk gerekir.',
    electoralSystem: 'Karma Nispi Temsil & Federal Parlamenter Sistem',
    parties: [
      { id: 'deu_cdu', name: 'Hristiyan Demokrat Birliği (CDU/CSU)', shortName: 'CDU/CSU', color: '#334155', seats: 208, leader: 'Friedrich Merz', role: 'ruling', roleLabel: 'İktidar Ortağı' },
      { id: 'deu_spd', name: 'Almanya Sosyal Demokrat Partisi (SPD)', shortName: 'SPD', color: '#E11D48', seats: 120, leader: 'Lars Klingbeil', role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
      { id: 'deu_afd', name: 'Almanya İçin Alternatif (AfD)', shortName: 'AfD', color: '#0284C7', seats: 152, leader: 'Alice Weidel', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'deu_grn', name: 'Birlik 90 / Yeşiller', shortName: 'Yeşiller', color: '#16A34A', seats: 85, leader: 'Franziska Brantner', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'deu_lnk', name: 'Sol Parti (Die Linke)', shortName: 'Linke', color: '#9333EA', seats: 65, leader: 'Jan van Aken', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Boris Pistorius (Federal Savunma Bakanı)',
      foreign: 'Johann Wadephul (Federal Dışişleri Bakanı)',
      treasury: 'Lars Klingbeil (Federal Maliye Bakanı)',
      interior: 'Alexander Dobrindt (Federal İçişleri Bakanı)',
      justice: 'Stefanie Hubig (Federal Adalet Bakanı)',
      industry: 'Katherina Reiche (Ekonomi ve Enerji Bakanı)',
      energy: 'Katherina Reiche (Enerji Dönüşüm Ofisi)',
      transport: 'Patrick Schnieder (Ulaştırma ve Dijital Altyapı)',
      health: 'Nina Warken (Federal Sağlık Bakanı)',
      education: 'Dorothee Bär (Araştırma ve Teknoloji Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'CDU / CSU Merkez Sağ', shortName: 'CDU', leader: 'Friedrich Merz', color: '#334155', ideology: 'Hristiyan Demokrat Merkez' },
      chp: { partyName: 'SPD Sosyal Demokratlar', shortName: 'SPD', leader: 'Lars Klingbeil', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'AfD Ulusal Egemenlik', shortName: 'AfD', leader: 'Alice Weidel', color: '#0284C7', ideology: 'Sağ Popülist Egemenlik' },
      left: { partyName: 'Yeşiller & Sol İttifak', shortName: 'YEŞİL', leader: 'Jan van Aken', color: '#16A34A', ideology: 'Ekolojik Sosyalizm' },
      liberal: { partyName: 'FDP Serbest Demokratlar', shortName: 'FDP', leader: 'Christian Dürr', color: '#EAB308', ideology: 'Ekonomik Liberalizm' },
    },
    corporations: [
      {
        id: 'deu_rheinmetall', ministry: 'defense', name: 'Rheinmetall AG & KNDS Deutschland', shortName: 'Rheinmetall',
        role: 'Leopard 2A8, KF51 Panther, Mühimmat & Hava Savunma',
        projects: [
          mkProj('KF51 Panther & Leopard 2A8 Zırhlı Tugay Programı', 'Avrupa’nın en gelişmiş ana muharebe tankı ve topçu mühimmat hattını büyütür.', P.altayTank, 'armor', 80, 340, 42, [{ label: '+20% Askeri Fabrika Gücü', kind: 'positive' }], { militaryOutputPct: 20, resourcePct: { steel: 10 } }),
          mkProj('IRIS-T SLM & Skyranger Avrupa Hava Kalkanı', 'Çok katmanlı hava savunma üretimini ve ihracat gelirini artırır.', P.hisarMissile, 'missile', 75, 290, 38, [{ label: '+16% Savunma & İhracat', kind: 'positive' }], { militaryOutputPct: 16, treasuryIncomePct: 6 }),
        ],
      },
      {
        id: 'deu_siemens', ministry: 'industry', name: 'Siemens AG & Airbus Defence', shortName: 'Siemens',
        role: 'Endüstri 4.0 Otomasyon, Hassas Makine & Havacılık',
        projects: [
          mkProj('Endüstri 4.0 Otonom Fabrika & Hassas Robotik Ağı', 'Sivil fabrika verimliliğini ve yüksek teknolojili ihracatı rekor düzeye çıkarır.', P.techChip, 'tech', 75, 310, 38, [{ label: '+20% Sivil Sanayi & Ar-Ge', kind: 'positive' }], { civilianSpeedPct: 20, dailyTechPct: 16 }),
        ],
      },
      {
        id: 'deu_energy', ministry: 'energy', name: 'RWE & Siemens Energy', shortName: 'Siemens En.',
        role: 'Kuzey Denizi Açık Deniz Rüzgâr & Hidrojen Ağı',
        projects: [
          mkProj('Kuzey Denizi Offshore RES & Yeşil Hidrojen Omurgası', 'Sanayinin enerji maliyetini düşürerek elektrik arzını güvenceye alır.', P.karapinarSolar, 'energy', 70, 280, 36, [{ label: '+15% Sanayi & İstikrar', kind: 'positive' }], { civilianSpeedPct: 15, stabilityDelta: 3 }),
        ],
      },
    ],
  },

  FRA: {
    officialName: 'Fransa Cumhuriyeti',
    legislativeMode: 'presidential',
    parliamentName: 'Ulusal Meclis & Senato',
    parliamentShort: 'Ulusal Meclis',
    totalSeats: 577,
    constitutionTitle: 'Beşinci Cumhuriyet Anayasası (1958 — 2026)',
    constitutionSubtitle: 'Anayasa değişikliği için iki mecliste onay ve Kongre’de 3/5 çoğunluk veya referandum gerekir.',
    electoralSystem: 'İki Turlu Yarı Başkanlık Sistemi',
    parties: [
      { id: 'fra_ens', name: 'Ensemble (Rönesans Koalisyonu)', shortName: 'ENS', color: '#F59E0B', seats: 166, leader: 'Emmanuel Macron', role: 'ruling', roleLabel: 'Cumhurbaşkanlığı Bloğu' },
      { id: 'fra_lr', name: 'Cumhuriyetçiler (LR)', shortName: 'LR', color: '#2563EB', seats: 66, leader: 'Bruno Retailleau', role: 'alliance', roleLabel: 'Hükümet Ortağı' },
      { id: 'fra_nfp', name: 'Yeni Halk Cephesi (NFP)', shortName: 'NFP', color: '#E11D48', seats: 193, leader: 'Jean-Luc Mélenchon / Olivier Faure', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'fra_rn', name: 'Ulusal Birlik (RN)', shortName: 'RN', color: '#1E3A8A', seats: 142, leader: 'Marine Le Pen / Jordan Bardella', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'fra_oth', name: 'Bağımsızlar & Bölgesel Gruplar', shortName: 'DİĞ', color: '#64748B', seats: 10, leader: 'Karma Grup', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Sébastien Lecornu (Silahlı Kuvvetler Bakanı)',
      foreign: 'Jean-Noël Barrot (Avrupa ve Dışişleri Bakanı)',
      treasury: 'Éric Lombard (Ekonomi ve Maliye Bakanı)',
      interior: 'Bruno Retailleau (İçişleri Bakanı)',
      justice: 'Gérald Darmanin (Adalet Bakanı)',
      industry: 'Marc Ferracci (Sanayi ve Enerji Bakanı)',
      energy: 'Agnès Pannier-Runacher (Ekolojik Geçiş)',
      transport: 'Philippe Tabarot (Ulaştırma Bakanı)',
      health: 'Yannick Neuder (Sağlık Bakanı)',
      education: 'Élisabeth Borne (Millî Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Ensemble Merkez İttifakı', shortName: 'ENS', leader: 'Emmanuel Macron', color: '#F59E0B', ideology: 'Avrupacı Merkez Liberalizm' },
      chp: { partyName: 'Sosyalist Parti & Sosyal Demokratlar', shortName: 'PS', leader: 'Olivier Faure', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Ulusal Birlik (RN)', shortName: 'RN', leader: 'Marine Le Pen', color: '#1E3A8A', ideology: 'Ulusal Egemenlikçilik' },
      left: { partyName: 'Boyun Eğmeyen Fransa (LFI)', shortName: 'LFI', leader: 'Jean-Luc Mélenchon', color: '#DC2626', ideology: 'Sol Popülizm' },
      liberal: { partyName: 'Cumhuriyetçiler (LR)', shortName: 'LR', leader: 'Bruno Retailleau', color: '#2563EB', ideology: 'Gaullist Muhafazakârlık' },
    },
    corporations: [
      {
        id: 'fra_dassault', ministry: 'defense', name: 'Dassault Aviation & Thales Group', shortName: 'Dassault',
        role: 'Rafale F5, FCAS 6. Nesil Savaş Uçağı & Radar Sistemleri',
        projects: [
          mkProj('Rafale F5 & FCAS Avrupa Savaş Uçağı Programı', 'Hava kuvvetleri modernizasyonu ve yüksek ihracat geliri sağlar.', P.kaaanJet, 'air', 85, 360, 44, [{ label: '+20% Askeri Üretim', kind: 'positive' }, { label: '+10% İhracat Geliri', kind: 'positive' }], { militaryOutputPct: 20, treasuryIncomePct: 10 }),
        ],
      },
      {
        id: 'fra_edf', ministry: 'energy', name: 'EDF (Électricité de France)', shortName: 'EDF',
        role: 'EPR2 Nükleer Reaktör Filosu & Temiz Baz Yük',
        projects: [
          mkProj('6 Yeni EPR2 Nükleer Reaktör İnşaat Programı', 'Avrupa’nın en büyük nükleer elektrik ihracat kapasitesini büyütür.', P.akkuyuNuclear, 'energy', 80, 380, 46, [{ label: '+18% Sanayi & Enerji İhracatı', kind: 'positive' }], { civilianSpeedPct: 14, treasuryIncomePct: 10 }),
        ],
      },
      {
        id: 'fra_ariane', ministry: 'industry', name: 'ArianeGroup & CNES', shortName: 'ArianeGroup',
        role: 'Ariane 6 Fırlatıcıları & Avrupa Uydu Ekosistemi',
        projects: [
          mkProj('Ariane 6 & IRIS² Güvenli Uydu Takımyıldızı', 'Avrupa uzay erişimi ve Ar-Ge hızını güçlendirir.', P.spaceRocket, 'space', 75, 300, 40, [{ label: '+20% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 20 }),
        ],
      },
    ],
  },

  GBR: {
    officialName: 'Büyük Britanya ve Kuzey İrlanda Birleşik Krallığı',
    legislativeMode: 'constitutional_monarchy',
    parliamentName: 'Birleşik Krallık Parlamentosu (Avam Kamarası)',
    parliamentShort: 'Avam Kamarası',
    totalSeats: 650,
    constitutionTitle: 'Birleşik Krallık Yazılı Olmayan Anayasal Düzeni & Parlamento Yasaları',
    constitutionSubtitle: 'Anayasal reformlar Avam Kamarası’nda salt çoğunluk ve Kraliyet Onayı (Royal Assent) ile yürürlüğe girer.',
    electoralSystem: 'Dar Bölge Çoğunluk & Parlamenter Monarşi',
    parties: [
      { id: 'gbr_lab', name: 'İşçi Partisi (Labour)', shortName: 'LAB', color: '#E11D48', seats: 403, leader: 'Keir Starmer', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'gbr_con', name: 'Muhafazakâr Parti (Tories)', shortName: 'CON', color: '#2563EB', seats: 121, leader: 'Kemi Badenoch', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'gbr_ld', name: 'Liberal Demokratlar', shortName: 'LD', color: '#F59E0B', seats: 72, leader: 'Ed Davey', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'gbr_ref', name: 'Reform UK & Bölgesel Partiler', shortName: 'REF', color: '#0EA5E9', seats: 54, leader: 'Nigel Farage', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'John Healey (Savunma Bakanı)',
      foreign: 'David Lammy (Dışişleri Bakanı)',
      treasury: 'Rachel Reeves (Maliye Bakanı / Chancellor)',
      interior: 'Yvette Cooper (İçişleri Bakanı)',
      justice: 'Shabana Mahmood (Adalet Bakanı)',
      industry: 'Jonathan Reynolds (İş ve Ticaret Bakanı)',
      energy: 'Ed Miliband (Enerji Güvenliği ve Net Sıfır)',
      transport: 'Heidi Alexander (Ulaştırma Bakanı)',
      health: 'Wes Streeting (Sağlık Bakanı)',
      education: 'Bridget Phillipson (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'İşçi Partisi (Labour)', shortName: 'LAB', leader: 'Keir Starmer', color: '#E11D48', ideology: 'Merkez Sol Sosyal Demokrasi' },
      chp: { partyName: 'Muhafazakâr Parti', shortName: 'CON', leader: 'Kemi Badenoch', color: '#2563EB', ideology: 'İngiliz Muhafazakârlığı' },
      nationalist: { partyName: 'Reform UK', shortName: 'REF', leader: 'Nigel Farage', color: '#0EA5E9', ideology: 'Brexit Egemenlikçiliği' },
      left: { partyName: 'Yeşiller & İskoç Ulusal (SNP)', shortName: 'YEŞİL', leader: 'John Swinney', color: '#16A34A', ideology: 'İlerici Bölgeselcilik' },
      liberal: { partyName: 'Liberal Demokratlar', shortName: 'LD', leader: 'Ed Davey', color: '#F59E0B', ideology: 'Sosyal Liberalizm' },
    },
    corporations: [
      {
        id: 'gbr_bae', ministry: 'defense', name: 'BAE Systems & Rolls-Royce Defence', shortName: 'BAE Systems',
        role: 'GCAP Tempest 6. Nesil Savaş Uçağı & AUKUS Denizaltıları',
        projects: [
          mkProj('GCAP Tempest 6. Nesil Savaş Uçağı & AUKUS SSN', 'İleri jet motoru, nükleer denizaltı ve hava gücünü zirveye taşır.', P.kaaanJet, 'air', 85, 370, 45, [{ label: '+20% Askeri & Deniz Gücü', kind: 'positive' }, { label: '+12% Teknoloji', kind: 'positive' }], { militaryOutputPct: 20, dailyTechPct: 12 }),
        ],
      },
      {
        id: 'gbr_rr', ministry: 'energy', name: 'Rolls-Royce SMR & Great British Energy', shortName: 'RR SMR',
        role: 'Küçük Modüler Nükleer Reaktörler & Kuzey Denizi RES',
        projects: [
          mkProj('Rolls-Royce SMR Filosu & Dogger Bank Offshore RES', 'Temiz elektrik kapasitesini artırarak sanayi maliyetlerini düşürür.', P.akkuyuNuclear, 'energy', 75, 310, 40, [{ label: '+16% Sanayi Verimliliği', kind: 'positive' }], { civilianSpeedPct: 16 }),
        ],
      },
    ],
  },

  ITA: {
    officialName: 'İtalya Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'İtalya Parlamentosu (Temsilciler Meclisi)',
    parliamentShort: 'Parlamento',
    totalSeats: 400,
    constitutionTitle: 'İtalya Cumhuriyeti Anayasası (1948 — 2026)',
    constitutionSubtitle: 'Anayasa değişikliği için her iki mecliste çift okuma ve 2/3 çoğunluk veya referandum gerekir.',
    electoralSystem: 'Karma Parlamenter Sistem',
    parties: [
      { id: 'ita_fdi', name: 'İtalya’nın Kardeşleri (FdI)', shortName: 'FdI', color: '#1E3A8A', seats: 118, leader: 'Giorgia Meloni', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'ita_lega', name: 'Lega & Forza Italia', shortName: 'LEGA/FI', color: '#0284C7', seats: 112, leader: 'Matteo Salvini / Antonio Tajani', role: 'alliance', roleLabel: 'Merkez Sağ Koalisyon' },
      { id: 'ita_pd', name: 'Demokratik Parti (PD)', shortName: 'PD', color: '#E11D48', seats: 70, leader: 'Elly Schlein', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'ita_m5s', name: 'Beş Yıldız Hareketi (M5S)', shortName: 'M5S', color: '#F59E0B', seats: 51, leader: 'Giuseppe Conte', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'ita_oth', name: 'Merkez & Yeşil-Sol İttifak', shortName: 'DİĞ', color: '#16A34A', seats: 49, leader: 'Karma Gruplar', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Guido Crosetto (Savunma Bakanı)',
      foreign: 'Antonio Tajani (Dışişleri Bakanı)',
      treasury: 'Giancarlo Giorgetti (Ekonomi ve Maliye)',
      interior: 'Matteo Piantedosi (İçişleri Bakanı)',
      justice: 'Carlo Nordio (Adalet Bakanı)',
      industry: 'Adolfo Urso (İşletmeler ve Made in Italy)',
      energy: 'Gilberto Pichetto Fratin (Enerji Güvenliği)',
      transport: 'Matteo Salvini (Altyapı ve Ulaştırma)',
      health: 'Orazio Schillaci (Sağlık Bakanı)',
      agriculture: 'Francesco Lollobrigida (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'İtalya’nın Kardeşleri (FdI)', shortName: 'FdI', leader: 'Giorgia Meloni', color: '#1E3A8A', ideology: 'Ulusal Muhafazakârlık' },
      chp: { partyName: 'Demokratik Parti (PD)', shortName: 'PD', leader: 'Elly Schlein', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Lega Egemenlik Cephesi', shortName: 'LEGA', leader: 'Matteo Salvini', color: '#0284C7', ideology: 'Bölgesel Egemenlikçilik' },
      left: { partyName: 'Beş Yıldız & Sol İttifak', shortName: 'M5S', leader: 'Giuseppe Conte', color: '#F59E0B', ideology: 'Halkçı Reformculuk' },
      liberal: { partyName: 'Forza Italia & Azione', shortName: 'FI', leader: 'Antonio Tajani', color: '#38BDF8', ideology: 'Avrupacı Merkez Liberal' },
    },
    corporations: [
      {
        id: 'ita_leonardo', ministry: 'defense', name: 'Leonardo S.p.A. & Fincantieri', shortName: 'Leonardo',
        role: 'Savaş Helikopterleri, FREMM Fırkateynleri & Radar',
        projects: [
          mkProj('FREMM EVO Fırkateyn & AW249 Taarruz Helikopteri', 'Akdeniz deniz gücü ve savunma ihracatını büyütür.', P.milgemShip, 'armor', 75, 290, 40, [{ label: '+18% Savunma & Deniz Gücü', kind: 'positive' }], { militaryOutputPct: 18, treasuryIncomePct: 8 }),
        ],
      },
      {
        id: 'ita_eni', ministry: 'energy', name: 'Eni S.p.A. Enerji Grubu', shortName: 'Eni',
        role: 'Akdeniz Doğalgaz Koridoru & Mattei Enerji Planı',
        projects: [
          mkProj('Akdeniz Enerji Merkezi & Kuzey Afrika Gaz Hattı', 'İtalya’yı Avrupa’nın güney gaz dağıtım üssü haline getirir.', P.sakaryaGas, 'energy', 70, 260, 36, [{ label: '+18% Enerji & Ticaret Geliri', kind: 'positive' }], { resourcePct: { oil: 18 }, treasuryIncomePct: 10 }),
        ],
      },
    ],
  },

  ESP: {
    officialName: 'İspanya Krallığı',
    legislativeMode: 'constitutional_monarchy',
    parliamentName: 'Cortes Generales (Temsilciler Kongresi)',
    parliamentShort: 'Cortes',
    totalSeats: 350,
    constitutionTitle: 'İspanya Anayasası (1978 — Anayasal Monarşi)',
    constitutionSubtitle: 'Anayasa değişikliği için Temsilciler Kongresi ve Senato’da 3/5 (temel bölümlerde 2/3) çoğunluk gerekir.',
    electoralSystem: 'Nispi Temsil & Özerk Bölgeler Monarşisi',
    parties: [
      { id: 'esp_psoe', name: 'İspanya Sosyalist İşçi Partisi (PSOE)', shortName: 'PSOE', color: '#E11D48', seats: 121, leader: 'Pedro Sánchez', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'esp_sumar', name: 'Sumar & Bölgesel Destekçiler', shortName: 'SUMAR', color: '#EC4899', seats: 56, leader: 'Yolanda Díaz', role: 'alliance', roleLabel: 'Koalisyon Bloğu' },
      { id: 'esp_pp', name: 'Halk Partisi (PP)', shortName: 'PP', color: '#2563EB', seats: 137, leader: 'Alberto Núñez Feijóo', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'esp_vox', name: 'VOX', shortName: 'VOX', color: '#16A34A', seats: 33, leader: 'Santiago Abascal', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'esp_oth', name: 'Diğer Özerk Partiler', shortName: 'DİĞ', color: '#64748B', seats: 3, leader: 'Karma Grup', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Margarita Robles (Savunma Bakanı)',
      foreign: 'José Manuel Albares (Dışişleri Bakanı)',
      treasury: 'María Jesús Montero (Maliye Bakanı)',
      interior: 'Fernando Grande-Marlaska (İçişleri Bakanı)',
      justice: 'Félix Bolaños (Adalet Bakanı)',
      industry: 'Jordi Hereu (Sanayi ve Turizm Bakanı)',
      energy: 'Sara Aagesen (Ekolojik Dönüşüm & Enerji)',
      transport: 'Óscar Puente (Ulaştırma Bakanı)',
      health: 'Mónica García (Sağlık Bakanı)',
      education: 'Pilar Alegría (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'PSOE Sosyalist İşçi Partisi', shortName: 'PSOE', leader: 'Pedro Sánchez', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      chp: { partyName: 'Halk Partisi (PP)', shortName: 'PP', leader: 'Alberto Núñez Feijóo', color: '#2563EB', ideology: 'Merkez Sağ Muhafazakârlık' },
      nationalist: { partyName: 'VOX Ulusal Birlik', shortName: 'VOX', leader: 'Santiago Abascal', color: '#16A34A', ideology: 'Ulusal Muhafazakârlık' },
      left: { partyName: 'Sumar & İlerici Sol', shortName: 'SUMAR', leader: 'Yolanda Díaz', color: '#EC4899', ideology: 'Ekolojik Sol' },
      liberal: { partyName: 'İberya Liberal Reform Bloğu', shortName: 'LIB', leader: 'İspanya Ekonomi Konseyi', color: '#F59E0B', ideology: 'Serbest Piyasa' },
    },
    corporations: [
      {
        id: 'esp_navantia', ministry: 'defense', name: 'Navantia Tersaneleri & Indra Sistemas', shortName: 'Navantia',
        role: 'S-80 Plus Denizaltıları, F-110 Fırkateynleri & Radar',
        projects: [
          mkProj('S-80 Plus AIP Denizaltı & F-110 Akıllı Fırkateyn Filosu', 'Atlantik ve Akdeniz donanma caydırıcılığını ve tersane ihracatını büyütür.', P.milgemShip, 'armor', 75, 280, 40, [{ label: '+18% Deniz & Savunma Gücü', kind: 'positive' }], { militaryOutputPct: 18 }),
        ],
      },
      {
        id: 'esp_iberdrola', ministry: 'energy', name: 'Iberdrola Yenilenebilir Enerji', shortName: 'Iberdrola',
        role: 'İberya Güneş & Rüzgâr Şebekesi, Yeşil Hidrojen',
        projects: [
          mkProj('İberya Dev GES/RES & H2Med Hidrojen Koridoru', 'Avrupa’nın en ucuz yenilenebilir elektrik üretim üssünü kurar.', P.karapinarSolar, 'energy', 65, 230, 34, [{ label: '+16% Sanayi & Gelir', kind: 'positive' }], { civilianSpeedPct: 16, treasuryIncomePct: 6 }),
        ],
      },
    ],
  },

  IRN: {
    officialName: 'İran İslam Cumhuriyeti',
    legislativeMode: 'islamic_republic',
    parliamentName: 'İslami Şura Meclisi (Meclis)',
    parliamentShort: 'Şura Meclisi',
    totalSeats: 290,
    constitutionTitle: 'İran İslam Cumhuriyeti Anayasası (1979 — 1989 Değişiklikleri)',
    constitutionSubtitle: 'Anayasal düzenlemeler Anayasa Koruyucular Konseyi ve Yüksek Liderlik onayıyla yürürlüğe girer.',
    electoralSystem: 'İslami Cumhuriyet & Şura Meclisi Sistemi',
    parties: [
      { id: 'irn_prin', name: 'Usulcüler (Muhafazakâr İttifak)', shortName: 'USUL', color: '#15803D', seats: 185, leader: 'Muhammed Bakır Kalibaf', role: 'ruling', roleLabel: 'Meclis Çoğunluğu' },
      { id: 'irn_ref', name: 'Reformcu ve Ilımlı Cephe', shortName: 'REF', color: '#0EA5E9', seats: 68, leader: 'Mesud Pezeşkiyan', role: 'alliance', roleLabel: 'Yürütme Bloğu' },
      { id: 'irn_ind', name: 'Bağımsızlar & Bölgesel Milletvekilleri', shortName: 'BAĞ', color: '#64748B', seats: 37, leader: 'Bağımsız Grup', role: 'other', roleLabel: 'Bağımsızlar' },
    ],
    ministers: {
      defense: 'Aziz Nasirzade (Savunma ve Silahlı Kuvvetler)',
      foreign: 'Abbas Arakçi (Dışişleri Bakanı)',
      treasury: 'Ekonomi ve Maliye Bakanlığı',
      interior: 'İskender Mümini (İçişleri Bakanı)',
      justice: 'Emin Hüseyin Rahimi (Adalet Bakanı)',
      industry: 'Muhammed Atabek (Sanayi, Maden ve Ticaret)',
      energy: 'Muhsin Paknejad (Petrol ve Enerji Bakanı)',
      transport: 'Ferzane Sadık (Yol ve Şehircilik Bakanı)',
      health: 'Muhammed Rıza Zaferkandi (Sağlık Bakanı)',
      agriculture: 'Gulamrıza Nuri (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Ilımlı Yürütme & Reform Bloğu', shortName: 'ILIM', leader: 'Mesud Pezeşkiyan', color: '#0EA5E9', ideology: 'Pragmatik İslami Cumhuriyet' },
      chp: { partyName: 'Sivil Reformist Cephe', shortName: 'REF', leader: 'Reform Konseyi', color: '#2563EB', ideology: 'Anayasal Reformculuk' },
      nationalist: { partyName: 'Usulcü Devrimci Cephe', shortName: 'USUL', leader: 'Muhammed Bakır Kalibaf', color: '#15803D', ideology: 'Devrimci Egemenlik' },
      left: { partyName: 'Halkçı Adalet ve Emek Kanadı', shortName: 'ADAL', leader: 'Meclis Emek Grubu', color: '#DC2626', ideology: 'Devletçi Sosyal Adalet' },
      liberal: { partyName: 'Tahran Ticaret & Teknokrasi Grubu', shortName: 'TİC', leader: 'Ekonomi Teknokratları', color: '#F59E0B', ideology: 'Yaptırım Aşımı & Ticaret' },
    },
    corporations: [
      {
        id: 'irn_dio', ministry: 'defense', name: 'DIO & HESA Havacılık/Füze Sanayii', shortName: 'DIO / HESA',
        role: 'Balistik Füzeler, İHA/SİHA & Hava Savunma Sistemleri',
        projects: [
          mkProj('Fettah Hipersonik & Bavar-373 Hava Savunma Programı', 'Uzun menzilli füze caydırıcılığı ve yerel savunma sanayiini büyütür.', P.hisarMissile, 'missile', 80, 240, 40, [{ label: '+20% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 20 }),
        ],
      },
      {
        id: 'irn_aeoi', ministry: 'energy', name: 'AEOI & NIOC (İran Ulusal Petrol)', shortName: 'NIOC / AEOI',
        role: 'Güney Pars Doğalgaz Sahası & Nükleer Teknoloji',
        projects: [
          mkProj('Güney Pars Faz Genişletme & Buşehr Nükleer Ağı', 'Enerji ve petrol/gaz üretimini artırarak bütçeyi güçlendirir.', P.sakaryaGas, 'energy', 75, 250, 38, [{ label: '+24% Petrol/Gaz Üretimi', kind: 'positive' }], { resourcePct: { oil: 24 }, treasuryIncomePct: 10 }),
        ],
      },
    ],
  },

  ISR: {
    officialName: 'İsrail Devleti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Knesset (İsrail Parlamentosu)',
    parliamentShort: 'Knesset',
    totalSeats: 120,
    constitutionTitle: 'İsrail Temel Yasaları (Basic Laws — 2026)',
    constitutionSubtitle: 'Temel Yasalar Knesset’te nitelikli çoğunlukla (61–80 sandalye) değiştirilir.',
    electoralSystem: 'Ulusal Nispi Temsil & Parlamenter Cumhuriyet',
    parties: [
      { id: 'isr_lik', name: 'Likud', shortName: 'LIKUD', color: '#1D4ED8', seats: 32, leader: 'Binyamin Netanyahu', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'isr_coal', name: 'Ulusal Sağ & Dini Koalisyon', shortName: 'KOAL', color: '#0369A1', seats: 36, leader: 'Koalisyon Liderleri', role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
      { id: 'isr_ya', name: 'Yeş Atid & Ulusal Birlik', shortName: 'YA/UB', color: '#0EA5E9', seats: 36, leader: 'Yair Lapid / Benny Gantz', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'isr_oth', name: 'Demokratlar & Arap Listeleri', shortName: 'DİĞ', color: '#E11D48', seats: 16, leader: 'Yair Golan', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Israel Katz (Savunma Bakanı)',
      foreign: 'Gideon Sa’ar (Dışişleri Bakanı)',
      treasury: 'Bezalel Smotrich (Maliye Bakanı)',
      interior: 'Moshe Arbel (İçişleri Bakanı)',
      justice: 'Yariv Levin (Adalet Bakanı)',
      industry: 'Nir Barkat (Ekonomi ve Sanayi Bakanı)',
      energy: 'Eli Cohen (Enerji ve Altyapı Bakanı)',
      transport: 'Miri Regev (Ulaştırma Bakanı)',
      health: 'Uriel Buso (Sağlık Bakanı)',
      education: 'Yoav Kisch (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Likud Sağ İttifakı', shortName: 'LIKUD', leader: 'Binyamin Netanyahu', color: '#1D4ED8', ideology: 'Ulusal Güvenlik Sağ' },
      chp: { partyName: 'Yeş Atid Merkez Bloğu', shortName: 'YA', leader: 'Yair Lapid', color: '#0EA5E9', ideology: 'Laik Merkez Liberalizm' },
      nationalist: { partyName: 'Güvenlikçi Sağ Kanat', shortName: 'GÜV', leader: 'Sağ Koalisyon Konseyi', color: '#1E3A8A', ideology: 'Sert Güvenlik Doktrini' },
      left: { partyName: 'Demokratlar & İşçi İttifakı', shortName: 'DEM', leader: 'Yair Golan', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      liberal: { partyName: 'Tel Aviv Yüksek Teknoloji Konseyi', shortName: 'TECH', leader: 'İnovasyon Bloğu', color: '#14B8A6', ideology: 'Yüksek Teknoloji Piyasa' },
    },
    corporations: [
      {
        id: 'isr_rafael', ministry: 'defense', name: 'IAI, Rafael & Elbit Systems', shortName: 'Rafael / IAI',
        role: 'Arrow-3, Iron Beam Lazer Savunma & Siber İstihbarat',
        projects: [
          mkProj('Iron Beam Lazer Hava Savunma & Arrow-4 Programı', 'Çok katmanlı füze savunmasını ve ileri savunma ihracatını zirveye taşır.', P.hisarMissile, 'missile', 85, 310, 40, [{ label: '+22% Savunma & Teknoloji', kind: 'positive' }], { militaryOutputPct: 22, dailyTechPct: 14 }),
        ],
      },
      {
        id: 'isr_tech', ministry: 'industry', name: 'İsrail İnovasyon Otoritesi', shortName: 'Tech Auth',
        role: 'Siber Güvenlik, Yapay Zekâ & Çip Tasarımı',
        projects: [
          mkProj('Silicon Wadi Yapay Zekâ & Siber Güvenlik Süper Merkezi', 'Ar-Ge hızını ve teknoloji ihracat gelirini hızla artırır.', P.techChip, 'tech', 75, 260, 35, [{ label: '+24% Teknoloji Hızı', kind: 'positive' }, { label: '+12% Hazine', kind: 'positive' }], { dailyTechPct: 24, treasuryIncomePct: 12 }),
        ],
      },
    ],
  },

  SAU: {
    officialName: 'Suudi Arabistan Krallığı',
    legislativeMode: 'monarchy_decree',
    parliamentName: 'Şura Meclisi & Kraliyet Bakanlar Kurulu',
    parliamentShort: 'Şura Meclisi',
    totalSeats: 150,
    constitutionTitle: 'Suudi Arabistan Temel Yönetim Kanunu (1992 — Vizyon 2030)',
    constitutionSubtitle: 'Anayasal ve idari reformlar Kraliyet Kararnamesi ve Şura Meclisi istişaresi ile yürürlüğe girer.',
    electoralSystem: 'Kraliyet Kararnamesi & Şura İstişare Sistemi',
    parties: [
      { id: 'sau_royal', name: 'Kraliyet Yönetim Konseyi (Vizyon 2030)', shortName: 'KRALİYET', color: '#15803D', seats: 120, leader: 'Muhammed bin Selman', role: 'ruling', roleLabel: 'Kraliyet Yönetimi' },
      { id: 'sau_tech', name: 'Teknokrat & Ekonomik Danışma Üyeleri', shortName: 'ŞURA', color: '#059669', seats: 30, leader: 'Şura Başkanlığı', role: 'alliance', roleLabel: 'Danışma Kurulu' },
    ],
    ministers: {
      defense: 'Prens Halid bin Selman (Savunma Bakanı)',
      foreign: 'Prens Faysal bin Ferhan (Dışişleri Bakanı)',
      treasury: 'Muhammed el-Cedan (Maliye Bakanı)',
      interior: 'Prens Abdülaziz bin Suud (İçişleri Bakanı)',
      justice: 'Velid es-Samani (Adalet Bakanı)',
      industry: 'Bender el-Horayef (Sanayi ve Maden Kaynakları)',
      energy: 'Prens Abdülaziz bin Selman (Enerji Bakanı)',
      transport: 'Salih el-Casser (Ulaştırma ve Lojistik)',
      health: 'Fehd el-Celacel (Sağlık Bakanı)',
      education: 'Yusuf el-Bünyan (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Vizyon 2030 Kraliyet Konseyi', shortName: 'V2030', leader: 'Muhammed bin Selman', color: '#15803D', ideology: 'Modernist Kraliyet Reformu' },
      chp: { partyName: 'Teknokrat Kalkınma Komitesi', shortName: 'TEK', leader: 'PIF Ekonomi Konseyi', color: '#0EA5E9', ideology: 'Teknokratik Modernleşme' },
      nationalist: { partyName: 'Körfez Güvenlik & Egemenlik Bloğu', shortName: 'KÖRF', leader: 'Ulusal Güvenlik Konseyi', color: '#065F46', ideology: 'Bölgesel Liderlik' },
      left: { partyName: 'Sosyal Refah & İstihdam Komisyonu', shortName: 'REFAH', leader: 'Sosyal Konsey', color: '#10B981', ideology: 'Sosyal Refah Devleti' },
      liberal: { partyName: 'NEOM Küresel Yatırım Konseyi', shortName: 'NEOM', leader: 'Kamu Yatırım Fonu', color: '#F59E0B', ideology: 'Küresel Finans Merkezi' },
    },
    corporations: [
      {
        id: 'sau_aramco', ministry: 'energy', name: 'Saudi Aramco & ACWA Power', shortName: 'Aramco',
        role: 'Dünyanın En Büyük Petrol/Gaz Üreticisi & Yeşil Hidrojen',
        projects: [
          mkProj('Gavar Dijital Petrol Sahası & NEOM Yeşil Hidrojen Tesisi', 'Petrol gelirlerini zirveye taşır ve enerji çeşitliliği sağlar.', P.sakaryaGas, 'energy', 75, 360, 40, [{ label: '+25% Petrol & Hazine Geliri', kind: 'positive' }], { resourcePct: { oil: 25 }, treasuryIncomePct: 16 }),
        ],
      },
      {
        id: 'sau_sami', ministry: 'defense', name: 'SAMI (Suudi Askeri Sanayii)', shortName: 'SAMI',
        role: 'Yerli Savunma Sanayii %50 Yerelleştirme & Teknoloji Transferi',
        projects: [
          mkProj('Vizyon 2030 Yerli İHA, Zırhlı & Mühimmat Kompleksi', 'Yerli askeri üretim kapasitesini hızla büyütür.', P.altayTank, 'armor', 80, 340, 42, [{ label: '+20% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 20 }),
        ],
      },
    ],
  },

  KOR: {
    officialName: 'Kore Cumhuriyeti (Güney Kore)',
    legislativeMode: 'presidential',
    parliamentName: 'Kore Ulusal Meclisi (Gukhoe)',
    parliamentShort: 'Ulusal Meclis',
    totalSeats: 300,
    constitutionTitle: 'Kore Cumhuriyeti Anayasası (1987 — Altıncı Cumhuriyet)',
    constitutionSubtitle: 'Anayasa değişikliği için Ulusal Meclis’te 2/3 çoğunluk (200 sandalye) ve halkoylaması gerekir.',
    electoralSystem: 'Tek Turlu Başkanlık & Karma Meclis',
    parties: [
      { id: 'kor_dpk', name: 'Kore Demokratik Partisi (DPK)', shortName: 'DPK', color: '#2563EB', seats: 170, leader: 'Lee Jae-myung', role: 'ruling', roleLabel: 'Meclis Çoğunluğu' },
      { id: 'kor_ppp', name: 'Halkın Gücü Partisi (PPP)', shortName: 'PPP', color: '#DC2626', seats: 108, leader: 'Kwon Young-se', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'kor_rkp', name: 'Kore Yenilenme Partisi', shortName: 'KYP', color: '#0EA5E9', seats: 12, leader: 'Yenilenme Grubu', role: 'alliance', roleLabel: 'İttifak' },
      { id: 'kor_oth', name: 'Reform & İlerici Partiler', shortName: 'DİĞ', color: '#F59E0B', seats: 10, leader: 'Bağımsız Blok', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Seul Millî Savunma Bakanlığı',
      foreign: 'Cho Tae-yul (Dışişleri Bakanı)',
      treasury: 'Choi Sang-mok (Ekonomi ve Maliye Bakanı)',
      interior: 'İçişleri ve Güvenlik Bakanlığı',
      justice: 'Adalet Bakanlığı',
      industry: 'Ahn Duk-geun (Ticaret, Sanayi ve Enerji)',
      energy: 'KEPCO Enerji Planlama Konseyi',
      transport: 'Park Sang-woo (Arazi, Altyapı ve Ulaştırma)',
      health: 'Cho Kyoo-hong (Sağlık ve Refah Bakanı)',
      education: 'Lee Ju-ho (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Halkın Gücü Partisi (PPP)', shortName: 'PPP', leader: 'Kwon Young-se', color: '#DC2626', ideology: 'Piyasa Muhafazakârlığı' },
      chp: { partyName: 'Kore Demokratik Partisi (DPK)', shortName: 'DPK', leader: 'Lee Jae-myung', color: '#2563EB', ideology: 'Sosyal Liberalizm' },
      nationalist: { partyName: 'Ulusal Güvenlik & Savunma Bloğu', shortName: 'GÜV', leader: 'Savunma Konseyi', color: '#1E3A8A', ideology: 'Güvenlikçi Ulusalcılık' },
      left: { partyName: 'İlerici Emek ve Adalet Partisi', shortName: 'EMEK', leader: 'Emek İttifakı', color: '#EAB308', ideology: 'Sosyal Demokrat Emek' },
      liberal: { partyName: 'Seul Teknoloji & Reform Partisi', shortName: 'REF', leader: 'Lee Jun-seok', color: '#F97316', ideology: 'Teknokratik Liberalizm' },
    },
    corporations: [
      {
        id: 'kor_kai', ministry: 'defense', name: 'KAI & Hanwha Aerospace', shortName: 'KAI / Hanwha',
        role: 'KF-21 Boramae, K2 Black Panther & K9 Obüsleri',
        projects: [
          mkProj('KF-21 Boramae Block 2 & K2 Tank İhracat Hattı', 'Küresel savunma ihracatı ve 4.5/5. nesil hava gücünü büyütür.', P.kaaanJet, 'air', 80, 320, 40, [{ label: '+22% Askeri Üretim & İhracat', kind: 'positive' }], { militaryOutputPct: 22, treasuryIncomePct: 10 }),
        ],
      },
      {
        id: 'kor_samsung', ministry: 'industry', name: 'Samsung Foundry & SK Hynix', shortName: 'Samsung Chip',
        role: '2nm GAA Yarı İletken, HBM4 Yapay Zekâ Bellekleri',
        projects: [
          mkProj('Yongin Mega Yarı İletken & HBM4 Yapay Zekâ Kümesi', 'Dünya mikroçip pazarında liderliği ve Ar-Ge hızını zirveye taşır.', P.techChip, 'tech', 85, 360, 42, [{ label: '+26% Teknoloji & Sanayi Hızı', kind: 'positive' }], { dailyTechPct: 26, civilianSpeedPct: 16 }),
        ],
      },
      {
        id: 'kor_kepco', ministry: 'energy', name: 'KEPCO & Doosan Enerbility', shortName: 'KEPCO',
        role: 'APR1400 Nükleer Santralleri & Akıllı Şebeke',
        projects: [
          mkProj('APR1400 Yeni Nesil Nükleer Üniteler & SMR', 'Yarı iletken fabrikalarına kesintisiz yüksek güç sağlar.', P.akkuyuNuclear, 'energy', 75, 300, 38, [{ label: '+16% Sanayi Verimliliği', kind: 'positive' }], { civilianSpeedPct: 16 }),
        ],
      },
    ],
  },

  JPN: {
    officialName: 'Japonya Devleti',
    legislativeMode: 'constitutional_monarchy',
    parliamentName: 'Japonya Ulusal Diyeti (Temsilciler Meclisi)',
    parliamentShort: 'Diyet',
    totalSeats: 465,
    constitutionTitle: 'Japonya Anayasası (1947 — Parlamenter Anayasal Monarşi)',
    constitutionSubtitle: 'Anayasa değişikliği için her iki mecliste 2/3 nitelikli çoğunluk ve ulusal referandum gerekir.',
    electoralSystem: 'Karma Seçim & Anayasal Monarşi',
    parties: [
      { id: 'jpn_ldp', name: 'Liberal Demokrat Parti (LDP)', shortName: 'LDP', color: '#16A34A', seats: 191, leader: 'Şigeru İşiba', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'jpn_kom', name: 'Komeito', shortName: 'KOM', color: '#0EA5E9', seats: 24, leader: 'Tetsuo Saito', role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
      { id: 'jpn_cdp', name: 'Anayasal Demokratik Parti (CDP)', shortName: 'CDP', color: '#2563EB', seats: 148, leader: 'Yoshihiko Noda', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'jpn_ish', name: 'Nippon Ishin & DPP', shortName: 'ISHIN', color: '#F59E0B', seats: 66, leader: 'Yuichiro Tamaki', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'jpn_oth', name: 'Diğer Partiler', shortName: 'DİĞ', color: '#64748B', seats: 36, leader: 'Karma Gruplar', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Gen Nakatani (Savunma Bakanı)',
      foreign: 'Takeshi Iwaya (Dışişleri Bakanı)',
      treasury: 'Katsunobu Kato (Maliye Bakanı)',
      interior: 'Seiichiro Murakami (İçişleri ve İletişim)',
      justice: 'Keisuke Suzuki (Adalet Bakanı)',
      industry: 'Yoji Muto (Ekonomi, Ticaret ve Sanayi — METI)',
      energy: 'METI Enerji ve Nükleer Güvenlik',
      transport: 'Hiromasa Nakano (Altyapı ve Ulaştırma)',
      health: 'Takamaro Fukuoka (Sağlık ve Çalışma)',
      education: 'Toshiko Abe (Eğitim, Bilim ve Teknoloji)',
    },
    ideologyNames: {
      akp: { partyName: 'Liberal Demokrat Parti (LDP)', shortName: 'LDP', leader: 'Şigeru İşiba', color: '#16A34A', ideology: 'Kurumsal Muhafazakârlık' },
      chp: { partyName: 'Anayasal Demokratik Parti (CDP)', shortName: 'CDP', leader: 'Yoshihiko Noda', color: '#2563EB', ideology: 'Anayasal Sosyal Liberalizm' },
      nationalist: { partyName: 'Nippon Ishin Ulusal Yenilenme', shortName: 'ISHIN', leader: 'Hirofumi Yoshimura', color: '#F59E0B', ideology: 'Reformcu Milliyetçilik' },
      left: { partyName: 'Japonya Komünist & Emek Bloğu', shortName: 'JCP', leader: 'Tomoko Tamura', color: '#DC2626', ideology: 'Pasifist Sol' },
      liberal: { partyName: 'Halk için Demokratik Parti (DPP)', shortName: 'DPP', leader: 'Yuichiro Tamaki', color: '#0EA5E9', ideology: 'Ekonomik Teknokrasi' },
    },
    corporations: [
      {
        id: 'jpn_mhi', ministry: 'defense', name: 'Mitsubishi Heavy Industries (MHI)', shortName: 'MHI',
        role: 'GCAP Savaş Uçağı, Mogami Fırkateynleri & Roketler',
        projects: [
          mkProj('Mogami Sınıfı Hayalet Fırkateyn & GCAP Hava Programı', 'Pasifik deniz savunmasını ve yüksek teknoloji sanayiini büyütür.', P.milgemShip, 'armor', 80, 350, 44, [{ label: '+20% Askeri & Deniz Gücü', kind: 'positive' }], { militaryOutputPct: 20, dailyTechPct: 10 }),
        ],
      },
      {
        id: 'jpn_jaxa', ministry: 'industry', name: 'JAXA & Rapidus Yarı İletken', shortName: 'JAXA / Rapidus',
        role: 'H3 Roketleri, 2nm Hokkaido Çip & Robotik',
        projects: [
          mkProj('Rapidus 2nm Hokkaido Çip Tesisi & H3 Uzay Programı', 'Japon yarı iletken ve uzay teknolojisini küresel zirveye taşır.', P.techChip, 'tech', 85, 340, 42, [{ label: '+24% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 24, civilianSpeedPct: 12 }),
        ],
      },
    ],
  },

  IND: {
    officialName: 'Hindistan Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Hindistan Parlamentosu (Lok Sabha)',
    parliamentShort: 'Lok Sabha',
    totalSeats: 543,
    constitutionTitle: 'Hindistan Anayasası (1950 — Federal Parlamenter Cumhuriyet)',
    constitutionSubtitle: 'Anayasa değişikliği için Lok Sabha ve Rajya Sabha’da 2/3 nitelikli çoğunluk gerekir.',
    electoralSystem: 'Federal Dar Bölge Parlamenter Sistemi',
    parties: [
      { id: 'ind_bjp', name: 'Bharatiya Janata Partisi (BJP)', shortName: 'BJP', color: '#F97316', seats: 240, leader: 'Narendra Modi', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'ind_nda', name: 'NDA Koalisyon Ortakları', shortName: 'NDA', color: '#F59E0B', seats: 53, leader: 'NDA Konseyi', role: 'alliance', roleLabel: 'İttifak Ortağı' },
      { id: 'ind_inc', name: 'Hindistan Ulusal Kongresi (INC)', shortName: 'INC', color: '#0EA5E9', seats: 99, leader: 'Rahul Gandhi', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'ind_blk', name: 'INDIA Muhalefet Bloğu', shortName: 'INDIA', color: '#16A34A', seats: 135, leader: 'Mallikarjun Kharge', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'ind_oth', name: 'Bölgesel Partiler', shortName: 'DİĞ', color: '#64748B', seats: 16, leader: 'Eyalet Grupları', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Rajnath Singh (Savunma Bakanı)',
      foreign: 'S. Jaishankar (Dışişleri Bakanı)',
      treasury: 'Nirmala Sitharaman (Maliye Bakanı)',
      interior: 'Amit Shah (İçişleri Bakanı)',
      justice: 'Arjun Ram Meghwal (Hukuk ve Adalet)',
      industry: 'Piyush Goyal (Ticaret ve Sanayi Bakanı)',
      energy: 'Manohar Lal (Enerji ve Güç Bakanı)',
      transport: 'Nitin Gadkari (Karayolu ve Altyapı Bakanı)',
      health: 'J. P. Nadda (Sağlık Bakanı)',
      education: 'Dharmendra Pradhan (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Bharatiya Janata Partisi (BJP)', shortName: 'BJP', leader: 'Narendra Modi', color: '#F97316', ideology: 'Ulusal Kalkınmacılık' },
      chp: { partyName: 'Hindistan Ulusal Kongresi (INC)', shortName: 'INC', leader: 'Rahul Gandhi', color: '#0EA5E9', ideology: 'Laik Sosyal Demokrasi' },
      nationalist: { partyName: 'Bharatiya Egemenlik Kanadı', shortName: 'BHA', leader: 'Amit Shah', color: '#EA580C', ideology: 'Güçlü Merkeziyetçilik' },
      left: { partyName: 'Halkçı Sol & Eyalet Cephesi', shortName: 'SOL', leader: 'Eyalet İttifakı', color: '#DC2626', ideology: 'Sosyalist Federalizm' },
      liberal: { partyName: 'Bengaluru Teknoloji & Reform Grubu', shortName: 'TECH', leader: 'Dijital Hindistan Konseyi', color: '#14B8A6', ideology: 'Küresel Hizmet Teknokrasisi' },
    },
    corporations: [
      {
        id: 'ind_hal', ministry: 'defense', name: 'HAL & DRDO Savunma Kurumu', shortName: 'HAL / DRDO',
        role: 'Tejas Mk2, AMCA Hayalet Uçak & BrahMos Füzeleri',
        projects: [
          mkProj('Tejas Mk2 & AMCA 5. Nesil Savaş Uçağı Programı', 'Make in India savunma üretimini ve hava gücünü katlar.', P.kaaanJet, 'air', 80, 310, 42, [{ label: '+20% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 20, dailyTechPct: 10 }),
        ],
      },
      {
        id: 'ind_isro', ministry: 'industry', name: 'ISRO (Hindistan Uzay Araştırmaları)', shortName: 'ISRO',
        role: 'Gaganyaan İnsanlı Uzay Uçuşu & Uydu Fırlatıcıları',
        projects: [
          mkProj('Gaganyaan İnsanlı Uzay İstasyonu & Yarı İletken Misyonu', 'Bilim prestiji ve yüksek teknoloji üretimini hızla büyütür.', P.spaceRocket, 'space', 75, 270, 38, [{ label: '+22% Teknoloji Hızı', kind: 'positive' }], { dailyTechPct: 22 }),
        ],
      },
    ],
  },

  PAK: {
    officialName: 'Pakistan İslam Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Pakistan Ulusal Meclisi',
    parliamentShort: 'Ulusal Meclis',
    totalSeats: 336,
    constitutionTitle: 'Pakistan Anayasası (1973 — Federal Parlamenter Sistem)',
    constitutionSubtitle: 'Anayasa değişikliği için Ulusal Meclis ve Senato’da 2/3 çoğunluk gerekir.',
    electoralSystem: 'Federal Parlamenter Cumhuriyet',
    parties: [
      { id: 'pak_pmln', name: 'Pakistan Müslüman Birliği (PML-N)', shortName: 'PML-N', color: '#15803D', seats: 123, leader: 'Şahbaz Şerif', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'pak_ppp', name: 'Pakistan Halk Partisi (PPP)', shortName: 'PPP', color: '#1E293B', seats: 74, leader: 'Bilaval Butto Zerdari', role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
      { id: 'pak_pti', name: 'Pakistan Adalet Hareketi (PTI / Sünni İttifak)', shortName: 'PTI', color: '#DC2626', seats: 93, leader: 'Muhalefet Bloğu', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'pak_oth', name: 'MQM-P & Bölgesel Partiler', shortName: 'DİĞ', color: '#64748B', seats: 46, leader: 'Karma Gruplar', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Havaca Asıf (Savunma Bakanı)',
      foreign: 'İshak Dar (Dışişleri Bakanı)',
      treasury: 'Muhammed Aurangzeb (Maliye Bakanı)',
      interior: 'Muhsin Nakvi (İçişleri Bakanı)',
      justice: 'Azam Nazeer Tarar (Hukuk ve Adalet)',
      industry: 'Rana Tanveer (Sanayi ve Üretim)',
      energy: 'Awais Leghari (Enerji Bakanı)',
      transport: 'Abdül Alim Han (Ulaştırma ve Özelleştirme)',
      health: 'Sağlık Bakanlığı',
      education: 'Halid Makbul Sıddıki (Eğitim ve Bilim)',
    },
    ideologyNames: {
      akp: { partyName: 'PML-N Kalkınma İttifakı', shortName: 'PML-N', leader: 'Şahbaz Şerif', color: '#15803D', ideology: 'Merkez Sağ Kalkınmacılık' },
      chp: { partyName: 'Pakistan Halk Partisi (PPP)', shortName: 'PPP', leader: 'Bilaval Butto Zerdari', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Adalet ve Egemenlik Hareketi (PTI)', shortName: 'PTI', leader: 'PTI Liderliği', color: '#DC2626', ideology: 'Halkçı Reformculuk' },
      left: { partyName: 'Bölgesel Halk & Emek Partileri', shortName: 'EMEK', leader: 'Eyalet İttifakı', color: '#9333EA', ideology: 'Federal Sosyalizm' },
      liberal: { partyName: 'Karaçi Ticaret & İhracat Bloğu', shortName: 'TİC', leader: 'Ekonomi Konseyi', color: '#0EA5E9', ideology: 'Serbest Piyasa' },
    },
    corporations: [
      {
        id: 'pak_pac', ministry: 'defense', name: 'PAC Kamra & NESCOM', shortName: 'PAC Kamra',
        role: 'JF-17 Thunder Block III, Stratejik Füzeler & İHA',
        projects: [
          mkProj('JF-17 Block III & PFX Yeni Nesil Savaş Uçağı', 'Hava kuvvetleri yerli üretimini ve savunma ihracatını güçlendirir.', P.kaaanJet, 'air', 75, 220, 38, [{ label: '+18% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 18 }),
        ],
      },
      {
        id: 'pak_cpec', ministry: 'transport', name: 'Gwadar Limanı & CPEC Koridor İdaresi', shortName: 'CPEC',
        role: 'Gwadar Derin Su Limanı & Enerji-Demiryolu Hattı',
        projects: [
          mkProj('Gwadar Serbest Ticaret Limanı & ML-1 Demiryolu', 'Ticaret ve enerji lojistik gelirlerini büyütür.', P.marmarayRail, 'rail', 70, 210, 36, [{ label: '+16% Ticaret & İnşaat Hızı', kind: 'positive' }], { treasuryIncomePct: 12, civilianSpeedPct: 12 }),
        ],
      },
    ],
  },

  POL: {
    officialName: 'Polonya Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Sejm & Senato (Polonya Parlamentosu)',
    parliamentShort: 'Sejm',
    totalSeats: 460,
    constitutionTitle: 'Polonya Cumhuriyeti Anayasası (1997 — 2026)',
    constitutionSubtitle: 'Anayasa değişikliği için Sejm’de 2/3 ve Senato’da salt çoğunluk gerekir.',
    electoralSystem: 'Nispi Temsil & Parlamenter Cumhuriyet',
    parties: [
      { id: 'pol_ko', name: 'Sivil Koalisyon (KO)', shortName: 'KO', color: '#F97316', seats: 157, leader: 'Donald Tusk', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'pol_td', name: 'Üçüncü Yol & Yeni Sol', shortName: '3YOL', color: '#16A34A', seats: 91, leader: 'Szymon Hołownia', role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
      { id: 'pol_pis', name: 'Hukuk ve Adalet (PiS)', shortName: 'PiS', color: '#1D4ED8', seats: 190, leader: 'Jarosław Kaczyński', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'pol_konf', name: 'Konfederasyon', shortName: 'KONF', color: '#0F172A', seats: 22, leader: 'Sławomir Mentzen', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Władysław Kosiniak-Kamysz (Millî Savunma)',
      foreign: 'Radosław Sikorski (Dışişleri Bakanı)',
      treasury: 'Andrzej Domański (Maliye Bakanı)',
      interior: 'Tomasz Siemoniak (İçişleri Bakanı)',
      justice: 'Adam Bodnar (Adalet Bakanı)',
      industry: 'Marzena Czarnecka (Sanayi Bakanı)',
      energy: 'Paulina Hennig-Kloska (İklim ve Enerji)',
      transport: 'Dariusz Klimczak (Altyapı Bakanı)',
      health: 'Izabela Leszczyna (Sağlık Bakanı)',
      education: 'Barbara Nowacka (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Sivil Koalisyon (KO)', shortName: 'KO', leader: 'Donald Tusk', color: '#F97316', ideology: 'Avrupacı Merkez' },
      chp: { partyName: 'Yeni Sol (Lewica)', shortName: 'SOL', leader: 'Włodzimierz Czarzasty', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Hukuk ve Adalet (PiS)', shortName: 'PiS', leader: 'Jarosław Kaczyński', color: '#1D4ED8', ideology: 'Ulusal Muhafazakârlık' },
      left: { partyName: 'Üçüncü Yol & Kırsal Blok', shortName: '3YOL', leader: 'Szymon Hołownia', color: '#16A34A', ideology: 'Sosyal Merkez' },
      liberal: { partyName: 'Konfederasyon Serbest Piyasa', shortName: 'KONF', leader: 'Sławomir Mentzen', color: '#0EA5E9', ideology: 'Özgürlükçü Piyasa' },
    },
    corporations: [
      {
        id: 'pol_pgz', ministry: 'defense', name: 'PGZ (Polonya Silahlanma Grubu) & WB Group', shortName: 'PGZ',
        role: 'Borsuk ZMA, Krab Obüsü & K2PL Ortak Tank Üretimi',
        projects: [
          mkProj('K2PL Ana Muharebe Tankı & Borsuk Zırhlı Üretim Hattı', 'Doğu Avrupa’nın en güçlü kara ordusu ve savunma sanayiini kurar.', P.altayTank, 'armor', 75, 280, 38, [{ label: '+20% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 20 }),
        ],
      },
      {
        id: 'pol_orlen', ministry: 'energy', name: 'Orlen & Polskie Elektrownie Jądrowe', shortName: 'Orlen',
        role: 'Baltık LNG, Açık Deniz RES & İlk Nükleer Santral',
        projects: [
          mkProj('Pomeranya İlk Nükleer Santrali & Baltık RES Ağı', 'Kömürden temiz ve yüksek kapasiteli enerjiye geçişi hızlandırır.', P.akkuyuNuclear, 'energy', 70, 260, 38, [{ label: '+16% Sanayi Verimliliği', kind: 'positive' }], { civilianSpeedPct: 16 }),
        ],
      },
    ],
  },

  BRA: {
    officialName: 'Brezilya Federal Cumhuriyeti',
    legislativeMode: 'federal_congress',
    parliamentName: 'Brezilya Ulusal Kongresi (Temsilciler Meclisi)',
    parliamentShort: 'Kongre',
    totalSeats: 513,
    constitutionTitle: 'Brezilya Federal Anayasası (1988 — 2026)',
    constitutionSubtitle: 'Anayasa değişikliği için Temsilciler Meclisi ve Senato’da 3/5 nitelikli çoğunluk gerekir.',
    electoralSystem: 'Federal Başkanlık & Çok Partili Kongre',
    parties: [
      { id: 'bra_pt', name: 'İşçi Partisi (PT) & Sol Federasyon', shortName: 'PT', color: '#DC2626', seats: 126, leader: 'Luiz Inácio Lula da Silva', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'bra_cent', name: 'MDB / PSD / União Merkez Koalisyonu', shortName: 'MERK', color: '#16A34A', seats: 184, leader: 'Kongre Merkezi', role: 'alliance', roleLabel: 'Hükümet Koalisyonu' },
      { id: 'bra_pl', name: 'Liberal Parti (PL)', shortName: 'PL', color: '#1D4ED8', seats: 96, leader: 'Valdemar Costa Neto', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'bra_oth', name: 'Diğer Federal Partiler', shortName: 'DİĞ', color: '#64748B', seats: 107, leader: 'Karma Gruplar', role: 'opposition', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'José Múcio (Savunma Bakanı)',
      foreign: 'Mauro Vieira (Dışişleri Bakanı)',
      treasury: 'Fernando Haddad (Maliye Bakanı)',
      interior: 'Ricardo Lewandowski (Adalet ve Kamu Güvenliği)',
      justice: 'Jorge Messias (Başsavcılık & Hukuk)',
      industry: 'Geraldo Alckmin (Kalkınma, Sanayi ve Ticaret)',
      energy: 'Alexandre Silveira (Maden ve Enerji Bakanı)',
      transport: 'Renan Filho (Ulaştırma Bakanı)',
      health: 'Alexandre Padilha (Sağlık Bakanı)',
      agriculture: 'Carlos Fávaro (Tarım ve Hayvancılık)',
    },
    ideologyNames: {
      akp: { partyName: 'İşçi Partisi (PT)', shortName: 'PT', leader: 'Luiz Inácio Lula da Silva', color: '#DC2626', ideology: 'Sosyal Kalkınmacılık' },
      chp: { partyName: 'MDB / PSD Merkez Demokratlar', shortName: 'MDB', leader: 'Geraldo Alckmin', color: '#16A34A', ideology: 'Pragmatik Merkez' },
      nationalist: { partyName: 'Liberal Parti (PL) Sağ Blok', shortName: 'PL', leader: 'PL Liderliği', color: '#1D4ED8', ideology: 'Muhafazakâr Ulusalcılık' },
      left: { partyName: 'PSOL & Amazon Ekoloji Cephesi', shortName: 'PSOL', leader: 'Ekoloji Koalisyonu', color: '#9333EA', ideology: 'Eko-Sosyalizm' },
      liberal: { partyName: 'São Paulo Finans & Novo İttifakı', shortName: 'NOVO', leader: 'Ekonomi Konseyi', color: '#F97316', ideology: 'Serbest Piyasa' },
    },
    corporations: [
      {
        id: 'bra_embraer', ministry: 'defense', name: 'Embraer Defense & Security', shortName: 'Embraer',
        role: 'C-390 Millennium Nakliye, Super Tucano & Gripen E',
        projects: [
          mkProj('C-390 Millennium & Gripen E Ortak Havacılık Hattı', 'Latin Amerika havacılık ihracatını ve savunma gücünü büyütür.', P.kaaanJet, 'air', 75, 270, 38, [{ label: '+18% Savunma & İhracat', kind: 'positive' }], { militaryOutputPct: 18, treasuryIncomePct: 8 }),
        ],
      },
      {
        id: 'bra_petrobras', ministry: 'energy', name: 'Petrobras & Eletrobras', shortName: 'Petrobras',
        role: 'Pre-Salt Derin Deniz Petrolü & Hidroelektrik Şebekesi',
        projects: [
          mkProj('Pre-Salt Derin Deniz Petrol & Biyoenerji Genişletmesi', 'Enerji bağımsızlığı ve döviz gelirlerini hızla büyütür.', P.sakaryaGas, 'energy', 70, 260, 36, [{ label: '+22% Petrol & Gelir', kind: 'positive' }], { resourcePct: { oil: 22 }, treasuryIncomePct: 10 }),
        ],
      },
    ],
  },

  EGY: {
    officialName: 'Mısır Arap Cumhuriyeti',
    legislativeMode: 'presidential',
    parliamentName: 'Mısır Temsilciler Meclisi',
    parliamentShort: 'Meclis',
    totalSeats: 596,
    constitutionTitle: 'Mısır Anayasası (2014 — 2019 Değişiklikleri)',
    constitutionSubtitle: 'Anayasa değişikliği için Temsilciler Meclisi’nde 2/3 çoğunluk ve referandum gerekir.',
    electoralSystem: 'Başkanlık & Ulusal Liste Meclisi',
    parties: [
      { id: 'egy_nf', name: 'Ulusun Geleceği Partisi', shortName: 'UGP', color: '#1D4ED8', seats: 316, leader: 'Abdülfettah es-Sisi', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'egy_hom', name: 'Vatanın Koruyucuları & Cumhuriyetçi Halk', shortName: 'VK', color: '#059669', seats: 140, leader: 'İttifak Bloğu', role: 'alliance', roleLabel: 'Koalisyon' },
      { id: 'egy_wafd', name: 'Yeni Vefd & Bağımsız Muhalefet', shortName: 'VEFD', color: '#F59E0B', seats: 140, leader: 'Vefd Liderliği', role: 'main-opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Abdülmecid Sakr (Savunma Bakanı)',
      foreign: 'Bedr Abdülati (Dışişleri Bakanı)',
      treasury: 'Ahmed Küçük (Maliye Bakanı)',
      interior: 'Mahmud Tevfik (İçişleri Bakanı)',
      justice: 'Adnan Fencari (Adalet Bakanı)',
      industry: 'Kamil el-Vezir (Sanayi ve Ulaştırma)',
      energy: 'Mahmud İsmet (Elektrik ve Enerji)',
      transport: 'Kamil el-Vezir (Süveyş & Ulaştırma)',
      health: 'Halid Abdülgaffar (Sağlık Bakanı)',
      agriculture: 'Ala Faruk (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Ulusun Geleceği Partisi', shortName: 'UGP', leader: 'Abdülfettah es-Sisi', color: '#1D4ED8', ideology: 'Ulusal İstikrar & Kalkınma' },
      chp: { partyName: 'Yeni Vefd Liberal Merkezi', shortName: 'VEFD', leader: 'Vefd Konseyi', color: '#0EA5E9', ideology: 'Ulusal Liberalizm' },
      nationalist: { partyName: 'Vatanın Koruyucuları Bloğu', shortName: 'VK', leader: 'Güvenlik Konseyi', color: '#059669', ideology: 'Egemenlikçi Ulusalcılık' },
      left: { partyName: 'Mısır Sosyal Demokrat & Emek', shortName: 'MSD', leader: 'Sosyal Demokratlar', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      liberal: { partyName: 'Süveyş Serbest Ticaret Teknokratları', shortName: 'SÜV', leader: 'Ekonomi Konseyi', color: '#F59E0B', ideology: 'Yatırım & Lojistik' },
    },
    corporations: [
      {
        id: 'egy_suez', ministry: 'transport', name: 'Süveyş Kanal İdaresi & Yeni Başkent', shortName: 'Süveyş İd.',
        role: 'Süveyş Küresel Deniz Koridoru & Lojistik Üsleri',
        projects: [
          mkProj('Süveyş Kanalı İkinci Genişletme & SCZONE Sanayi Üssü', 'Küresel geçiş gelirlerini ve ihracat kapasitesini büyütür.', P.marmarayRail, 'rail', 70, 240, 36, [{ label: '+18% Hazine Geliri', kind: 'positive' }], { treasuryIncomePct: 18 }),
        ],
      },
      {
        id: 'egy_aoi', ministry: 'defense', name: 'AOI (Arap Sanayileşme Örgütü)', shortName: 'AOI',
        role: 'Zırhlı Araçlar, Radar & Yerli Savunma İmalatı',
        projects: [
          mkProj('El-Dabaa Nükleer & AOI Savunma Modernizasyon Hattı', 'Bölgesel savunma ve enerji kapasitesini yükseltir.', P.akkuyuNuclear, 'energy', 75, 250, 40, [{ label: '+16% Askeri & Sanayi Gücü', kind: 'positive' }], { militaryOutputPct: 16, civilianSpeedPct: 10 }),
        ],
      },
    ],
  },

  AZE: {
    officialName: 'Azerbaycan Cumhuriyeti',
    legislativeMode: 'presidential',
    parliamentName: 'Azerbaycan Millî Meclisi',
    parliamentShort: 'Millî Meclis',
    totalSeats: 125,
    constitutionTitle: 'Azerbaycan Cumhuriyeti Anayasası (1995 — 2016 Değişiklikleri)',
    constitutionSubtitle: 'Anayasa değişikliği Millî Meclis onayı ve halkoylaması (referandum) ile yürürlüğe girer.',
    electoralSystem: 'Güçlü Başkanlık & Tek Meclisli Sistem',
    parties: [
      { id: 'aze_yap', name: 'Yeni Azerbaycan Partisi (YAP)', shortName: 'YAP', color: '#0284C7', seats: 68, leader: 'İlham Aliyev', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'aze_ind', name: 'Bağımsız & Destekçi Milletvekilleri', shortName: 'BAĞ', color: '#10B981', seats: 44, leader: 'Bağımsız Grup', role: 'alliance', roleLabel: 'Destekçi Grup' },
      { id: 'aze_opp', name: 'Vatandaş Dayanışması & Muhalefet', shortName: 'MUH', color: '#F59E0B', seats: 13, leader: 'Meclis Muhalefeti', role: 'main-opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Zakir Hasanov (Savunma Bakanı)',
      foreign: 'Ceyhun Bayramov (Dışişleri Bakanı)',
      treasury: 'Sahil Babayev (Maliye Bakanı)',
      interior: 'Vilayet Eyvazov (İçişleri Bakanı)',
      justice: 'Ferid Ahmedov (Adalet Bakanı)',
      industry: 'Mikayıl Cabbarov (Ekonomi Bakanı)',
      energy: 'Perviz Şahbazov (Enerji Bakanı)',
      transport: 'Reşad Nebiyev (Dijital Kalkınma ve Ulaştırma)',
      health: 'Teymur Musayev (Sağlık Bakanı)',
      agriculture: 'Mecnun Memmedov (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Yeni Azerbaycan Partisi (YAP)', shortName: 'YAP', leader: 'İlham Aliyev', color: '#0284C7', ideology: 'Ulusal Kalkınma & Egemenlik' },
      chp: { partyName: 'Cumhuriyetçi Alternatif (REAL)', shortName: 'REAL', leader: 'Reform Konseyi', color: '#2563EB', ideology: 'Cumhuriyetçi Liberalizm' },
      nationalist: { partyName: 'Bütöv Azerbaycan & Türk Dünyası', shortName: 'BÜTÖV', leader: 'Milliyetçi Blok', color: '#DC2626', ideology: 'Türk Dünyası Birliği' },
      left: { partyName: 'Sosyal Refah & Emek Hareketi', shortName: 'EMEK', leader: 'Sosyal Konsey', color: '#16A34A', ideology: 'Sosyal Dayanışma' },
      liberal: { partyName: 'Bakü Enerji & Teknoloji Konseyi', shortName: 'BAKÜ', leader: 'Alat Ekonomi Konseyi', color: '#F59E0B', ideology: 'Ticaret & Lojistik Merkezi' },
    },
    corporations: [
      {
        id: 'aze_socar', ministry: 'energy', name: 'SOCAR (Azerbaycan Devlet Petrol Şirketi)', shortName: 'SOCAR',
        role: 'Şahdeniz Doğalgazı, TANAP & Hazar Enerji Koridoru',
        projects: [
          mkProj('Şahdeniz-3 & Hazar-Avrupa Yeşil Enerji Kablosu', 'Doğalgaz ve elektrik ihracatıyla Hazine gelirini katlar.', P.sakaryaGas, 'energy', 65, 190, 34, [{ label: '+26% Petrol/Gaz & Hazine', kind: 'positive' }], { resourcePct: { oil: 26 }, treasuryIncomePct: 16 }),
        ],
      },
      {
        id: 'aze_msn', ministry: 'defense', name: 'MSN Savunma Sanayii & Azercosmos', shortName: 'MSN / Space',
        role: 'Yerli Mühimmat, Türk-Azerbaycan Ortak SİHA & Uydu',
        projects: [
          mkProj('Ortak SİHA/Mühimmat Fabrikası & Azersky-2 Uydusu', 'Savunma sanayii bağımsızlığını ve keşif gücünü artırır.', P.spaceRocket, 'space', 70, 175, 35, [{ label: '+18% Askeri & Teknoloji', kind: 'positive' }], { militaryOutputPct: 18, dailyTechPct: 12 }),
        ],
      },
    ],
  },

  KAZ: {
    officialName: 'Kazakistan Cumhuriyeti',
    legislativeMode: 'presidential',
    parliamentName: 'Kazakistan Parlamentosu (Meclis & Senato)',
    parliamentShort: 'Meclis',
    totalSeats: 98,
    constitutionTitle: 'Kazakistan Anayasası (1995 — 2022 Adil Kazakistan Reformları)',
    constitutionSubtitle: 'Anayasa değişikliği Parlamento’nun 3/4 çoğunluğu veya ulusal referandum ile kabul edilir.',
    electoralSystem: 'Başkanlık & Karma Parlamento Sistemi',
    parties: [
      { id: 'kaz_am', name: 'Amanat Partisi', shortName: 'AMANAT', color: '#0EA5E9', seats: 62, leader: 'Yerlan Koşanov', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'kaz_auyl', name: 'Auyl & Respublica', shortName: 'AUYL', color: '#16A34A', seats: 14, leader: 'İttifak Grubu', role: 'alliance', roleLabel: 'Destekçi Blok' },
      { id: 'kaz_akz', name: 'Ak Jol Demokratik Partisi', shortName: 'AK JOL', color: '#F59E0B', seats: 12, leader: 'Azat Peruaşev', role: 'main-opposition', roleLabel: 'Muhalefet' },
      { id: 'kaz_oth', name: 'Halk Partisi & OSDP', shortName: 'DİĞ', color: '#E11D48', seats: 10, leader: 'Karma Grup', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Ruslan Jaksılıkov (Savunma Bakanı)',
      foreign: 'Murat Nurtleu (Dışişleri Bakanı)',
      treasury: 'Madi Takiyev (Maliye Bakanı)',
      interior: 'Yerjan Sadenov (İçişleri Bakanı)',
      justice: 'Yerlan Sarsembayev (Adalet Bakanı)',
      industry: 'Kanat Şarlapayev (Sanayi ve İnşaat)',
      energy: 'Almasadam Satkaliyev (Enerji Bakanı)',
      transport: 'Marat Karabayev (Ulaştırma Bakanı)',
      health: 'Akmaral Alnazarova (Sağlık Bakanı)',
      agriculture: 'Aydarbek Saparov (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Amanat İktidar Partisi', shortName: 'AMANAT', leader: 'Kasım Cömert Tokayev', color: '#0EA5E9', ideology: 'Adil Kazakistan Merkez' },
      chp: { partyName: 'Ak Jol İş ve Reform Partisi', shortName: 'AK JOL', leader: 'Azat Peruaşev', color: '#F59E0B', ideology: 'Ulusal Liberal Reform' },
      nationalist: { partyName: 'Avrasya Türk Birliği Kanadı', shortName: 'TURAN', leader: 'Bozkır Egemenlik Grubu', color: '#0284C7', ideology: 'Türk Dünyası Entegrasyonu' },
      left: { partyName: 'Kazakistan Halk Partisi', shortName: 'KHP', leader: 'Halk Partisi Grubu', color: '#DC2626', ideology: 'Sosyal Dayanışma' },
      liberal: { partyName: 'Astana Finans & Orta Koridor Konseyi', shortName: 'AIFC', leader: 'Respublica Bloğu', color: '#14B8A6', ideology: 'Küresel Transit Ekonomi' },
    },
    corporations: [
      {
        id: 'kaz_atom', ministry: 'energy', name: 'Kazatomprom & KazMunayGas', shortName: 'Kazatomprom',
        role: 'Dünya Uranyum Lideri (%43 Pay) & Orta Koridor Petrol/Gaz',
        projects: [
          mkProj('Kazatomprom Nükleer Yakıt Çevrimi & İlk NGS', 'Küresel uranyum ihracat gücünü ve elektrik üretimini zirveye taşır.', P.akkuyuNuclear, 'energy', 70, 220, 36, [{ label: '+24% Enerji & Hazine Geliri', kind: 'positive' }], { resourcePct: { oil: 18 }, treasuryIncomePct: 16 }),
        ],
      },
      {
        id: 'kaz_rail', ministry: 'transport', name: 'KTZ (Kazakistan Demiryolları)', shortName: 'KTZ',
        role: 'Trans-Hazar Orta Koridor Lojistik Ağı',
        projects: [
          mkProj('Orta Koridor Yüksek Kapasiteli Kargo Demiryolu', 'Çin-Avrupa kara ticaretini Kazakistan üzerinden katlar.', P.marmarayRail, 'rail', 65, 200, 34, [{ label: '+18% Ticaret & İnşaat Hızı', kind: 'positive' }], { treasuryIncomePct: 14, civilianSpeedPct: 12 }),
        ],
      },
    ],
  },

  UKR: {
    officialName: 'Ukrayna Cumhuriyeti',
    legislativeMode: 'presidential',
    parliamentName: 'Verhovna Rada (Ukrayna Parlamentosu)',
    parliamentShort: 'Rada',
    totalSeats: 450,
    constitutionTitle: 'Ukrayna Anayasası (1996 — 2026)',
    constitutionSubtitle: 'Anayasa değişikliği için Verhovna Rada’da 2/3 nitelikli çoğunluk (300 sandalye) gerekir.',
    electoralSystem: 'Yarı Başkanlık & Ulusal Parlamento',
    parties: [
      { id: 'ukr_sn', name: 'Halkın Hizmetkârı', shortName: 'HH', color: '#16A34A', seats: 235, leader: 'Volodimir Zelenski', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'ukr_es', name: 'Avrupa Dayanışması', shortName: 'AD', color: '#2563EB', seats: 27, leader: 'Petro Poroşenko', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'ukr_bat', name: 'Anavatan (Batkivşçına) & Holos', shortName: 'BAT', color: '#E11D48', seats: 44, leader: 'Yuliya Timoşenko', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'ukr_oth', name: 'Ulusal Savunma & Bağımsız Gruplar', shortName: 'DİĞ', color: '#F59E0B', seats: 144, leader: 'Parlamento Grupları', role: 'alliance', roleLabel: 'Savunma Dayanışması' },
    ],
    ministers: {
      defense: 'Rüstem Umerov (Savunma Bakanı)',
      foreign: 'Andriy Sıbiha (Dışişleri Bakanı)',
      treasury: 'Serhiy Marçenko (Maliye Bakanı)',
      interior: 'İhor Klımenko (İçişleri Bakanı)',
      justice: 'Olha Stefanişına (Adalet & AB Entegrasyonu)',
      industry: 'Herman Smetanin (Stratejik Sanayiler Bakanı)',
      energy: 'Herman Haluşçenko (Enerji Bakanı)',
      transport: 'Oleksiy Kuleba (Yeniden İnşa ve Altyapı)',
      health: 'Viktor Lyaşko (Sağlık Bakanı)',
      agriculture: 'Vitaliy Koval (Tarım Politikası Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Halkın Hizmetkârı', shortName: 'HH', leader: 'Volodimir Zelenski', color: '#16A34A', ideology: 'Ulusal Savunma & AB Yönelimi' },
      chp: { partyName: 'Avrupa Dayanışması', shortName: 'AD', leader: 'Petro Poroşenko', color: '#2563EB', ideology: 'Avrupa-Atlantik Merkezi' },
      nationalist: { partyName: 'Ukrayna Egemenlik Cephesi', shortName: 'EGEM', leader: 'Savunma Konseyi', color: '#EAB308', ideology: 'Toprak Bütünlüğü Ulusalcılığı' },
      left: { partyName: 'Anavatan Sosyal İttifakı', shortName: 'BAT', leader: 'Yuliya Timoşenko', color: '#E11D48', ideology: 'Sosyal Populizm' },
      liberal: { partyName: 'Holos Dijital Reform Bloğu', shortName: 'HOLOS', leader: 'Reform Konseyi', color: '#0EA5E9', ideology: 'Dijital Devlet & Yeniden İnşa' },
    },
    corporations: [
      {
        id: 'ukr_oboron', ministry: 'defense', name: 'Ukroboronprom & Brave1 Drone Kümelenmesi', shortName: 'Ukroboronprom',
        role: 'FPV/Uzun Menzilli SİHA, Neptün Füzesi & Deniz Dronları',
        projects: [
          mkProj('Brave1 Milyonluk Otonom Drone & Neptün Füze Hattı', 'Asimetrik savunma gücünü ve yerli askeri üretimi katlar.', P.hisarMissile, 'missile', 70, 190, 32, [{ label: '+24% Askeri Üretim', kind: 'positive' }], { militaryOutputPct: 24 }),
        ],
      },
      {
        id: 'ukr_energo', ministry: 'energy', name: 'Energoatom & Ukrenergo', shortName: 'Energoatom',
        role: 'Zırhlı Enerji Şebekesi & Nükleer Güç Santralleri',
        projects: [
          mkProj('Dağıtık Gaz Türbini & Hmelnytskyi Nükleer Yenileme', 'Elektrik şebekesi dayanıklılığını ve sanayi üretimini korur.', P.akkuyuNuclear, 'energy', 65, 180, 34, [{ label: '+16% İstikrar & Sanayi', kind: 'positive' }], { civilianSpeedPct: 14, stabilityDelta: 6 }),
        ],
      },
    ],
  },

  GRC: {
    officialName: 'Yunanistan Cumhuriyeti',
    legislativeMode: 'parliamentary',
    parliamentName: 'Yunan Parlamentosu (Vuli)',
    parliamentShort: 'Vuli',
    totalSeats: 300,
    constitutionTitle: 'Yunanistan Anayasası (1975 — 2019 Değişiklikleri)',
    constitutionSubtitle: 'Anayasa değişikliği için iki ardışık parlamentoda 3/5 çoğunluk (180 sandalye) gerekir.',
    electoralSystem: 'Güçlendirilmiş Nispi Temsil & Parlamenter Cumhuriyet',
    parties: [
      { id: 'grc_nd', name: 'Yeni Demokrasi (ND)', shortName: 'ND', color: '#2563EB', seats: 156, leader: 'Kiryakos Miçotakis', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'grc_pasok', name: 'PASOK — Değişim Hareketi', shortName: 'PASOK', color: '#16A34A', seats: 32, leader: 'Nikos Andrulakis', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'grc_syr', name: 'SYRIZA & Yeni Sol', shortName: 'SYRIZA', color: '#E11D48', seats: 37, leader: 'Sokratis Famellos', role: 'opposition', roleLabel: 'Muhalefet' },
      { id: 'grc_oth', name: 'KKE, Yunan Çözümü & Diğerleri', shortName: 'DİĞ', color: '#0EA5E9', seats: 75, leader: 'Parlamento Grupları', role: 'other', roleLabel: 'Diğer' },
    ],
    ministers: {
      defense: 'Nikos Dendias (Millî Savunma Bakanı)',
      foreign: 'Yorgos Yerapetritis (Dışişleri Bakanı)',
      treasury: 'Kostis Hacıdakis (Ekonomi ve Maliye)',
      interior: 'Teodoros Livanios (İçişleri Bakanı)',
      justice: 'Yorgos Floridis (Adalet Bakanı)',
      industry: 'Takis Teodorikakos (Kalkınma ve Sanayi)',
      energy: 'Teodoros Skilakakis (Çevre ve Enerji)',
      transport: 'Hristos Staykuras (Altyapı ve Ulaştırma)',
      health: 'Adonis Yeoryadis (Sağlık Bakanı)',
      education: 'Kiryakos Pierrakakis (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Yeni Demokrasi (ND)', shortName: 'ND', leader: 'Kiryakos Miçotakis', color: '#2563EB', ideology: 'Liberal Muhafazakârlık' },
      chp: { partyName: 'PASOK Sosyal Demokratlar', shortName: 'PASOK', leader: 'Nikos Andrulakis', color: '#16A34A', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Yunan Çözümü (Elliniki Lisi)', shortName: 'EL', leader: 'Kiryakos Velopulos', color: '#1E3A8A', ideology: 'Ulusal Muhafazakârlık' },
      left: { partyName: 'SYRIZA & KKE Sol Cephesi', shortName: 'SYRIZA', leader: 'Sokratis Famellos', color: '#E11D48', ideology: 'Radikal Sol' },
      liberal: { partyName: 'Atina Denizcilik & Teknokrasi', shortName: 'DENİZ', leader: 'Pire Ticaret Konseyi', color: '#0EA5E9', ideology: 'Denizcilik Liberalizmi' },
    },
    corporations: [
      {
        id: 'grc_hai', ministry: 'defense', name: 'HAI Havacılık & Skaramangas Tersaneleri', shortName: 'HAI / Tersane',
        role: 'F-16 Viper Modernizasyonu, FDI Fırkateyn & Denizcilik',
        projects: [
          mkProj('FDI Belharra Fırkateyn & Ege İHA Savunma Programı', 'Doğu Akdeniz deniz ve hava savunmasını güçlendirir.', P.milgemShip, 'armor', 70, 210, 36, [{ label: '+18% Deniz & Askeri Güç', kind: 'positive' }], { militaryOutputPct: 18 }),
        ],
      },
      {
        id: 'grc_ship', ministry: 'transport', name: 'Pire & Dedeağaç LNG Denizcilik Merkezi', shortName: 'Pire / LNG',
        role: 'Dünyanın En Büyük Ticaret Filosu & LNG Terminali',
        projects: [
          mkProj('Dedeağaç FSRU LNG & Güneydoğu Avrupa Enerji Köprüsü', 'Deniz ticareti ve enerji transit gelirlerini büyütür.', P.sakaryaGas, 'energy', 65, 185, 34, [{ label: '+16% Ticaret & Gelir', kind: 'positive' }], { treasuryIncomePct: 16 }),
        ],
      },
    ],
  },

  CAN: {
    officialName: 'Kanada Konfederasyonu',
    legislativeMode: 'constitutional_monarchy',
    parliamentName: 'Kanada Parlamentosu (Avam Kamarası)',
    parliamentShort: 'Avam Kamarası',
    totalSeats: 343,
    constitutionTitle: 'Kanada Anayasa Yasası (1867 & 1982 Haklar Bildirgesi)',
    constitutionSubtitle: 'Anayasa değişikliği için Federal Parlamento ve 7 eyalet meclisinin (nüfusun %50+) onayı gerekir.',
    electoralSystem: 'Federal Parlamenter Anayasal Monarşi',
    parties: [
      { id: 'can_lib', name: 'Kanada Liberal Partisi', shortName: 'LIB', color: '#DC2626', seats: 168, leader: 'Mark Carney', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'can_con', name: 'Kanada Muhafazakâr Partisi', shortName: 'CON', color: '#2563EB', seats: 144, leader: 'Pierre Poilievre', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'can_bq', name: 'Bloc Québécois & NDP', shortName: 'BQ/NDP', color: '#F97316', seats: 31, leader: 'Yves-François Blanchet', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Bill Blair (Millî Savunma Bakanı)',
      foreign: 'Mélanie Joly (Dışişleri Bakanı)',
      treasury: 'François-Philippe Champagne (Maliye)',
      interior: 'David McGuinty (Kamu Güvenliği Bakanı)',
      justice: 'Arif Virani (Adalet Bakanı)',
      industry: 'Anita Anand (İnovasyon, Bilim ve Sanayi)',
      energy: 'Jonathan Wilkinson (Enerji ve Doğal Kaynaklar)',
      transport: 'Chrystia Freeland (Ulaştırma ve İç Ticaret)',
      health: 'Kamal Khera (Sağlık Bakanı)',
      agriculture: 'Kody Blois (Tarım Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Kanada Liberal Partisi', shortName: 'LIB', leader: 'Mark Carney', color: '#DC2626', ideology: 'Merkez Liberalizm' },
      chp: { partyName: 'Yeni Demokrat Parti (NDP)', shortName: 'NDP', leader: 'NDP Liderliği', color: '#F97316', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'Kanada Muhafazakâr Partisi', shortName: 'CON', leader: 'Pierre Poilievre', color: '#2563EB', ideology: 'Mali Muhafazakârlık' },
      left: { partyName: 'Yeşiller & Quebec Sosyal Bloğu', shortName: 'BQ', leader: 'Yves-François Blanchet', color: '#0EA5E9', ideology: 'Ekolojik Federalizm' },
      liberal: { partyName: 'Toronto-Montreal Teknoloji Konseyi', shortName: 'TECH', leader: 'AI Araştırma Konseyi', color: '#14B8A6', ideology: 'Yapay Zekâ Ekonomisi' },
    },
    corporations: [
      {
        id: 'can_cameco', ministry: 'energy', name: 'Cameco Uranyum & Bruce Power', shortName: 'Cameco',
        role: 'Athabasca Yüksek Tenörlü Uranyum & CANDU Reaktörleri',
        projects: [
          mkProj('Athabasca Uranyum Rafinerisi & SMR Temiz Şebeke', 'Küresel nükleer yakıt ihracatını ve enerji gelirini büyütür.', P.akkuyuNuclear, 'energy', 75, 290, 38, [{ label: '+22% Enerji & Gelir', kind: 'positive' }], { treasuryIncomePct: 14, civilianSpeedPct: 12 }),
        ],
      },
      {
        id: 'can_mda', ministry: 'industry', name: 'MDA Space & Irving Shipbuilding', shortName: 'MDA Space',
        role: 'Canadarm3 Uzay Robotiği & River Sınıfı Muhripler',
        projects: [
          mkProj('Canadarm3 Ay İstasyonu & River Sınıfı Donanma', 'Uzay teknolojisi ve Arktik savunma kapasitesini büyütür.', P.spaceRocket, 'space', 75, 310, 42, [{ label: '+18% Teknoloji & Savunma', kind: 'positive' }], { dailyTechPct: 18, militaryOutputPct: 14 }),
        ],
      },
    ],
  },

  AUS: {
    officialName: 'Avustralya Topluluğu',
    legislativeMode: 'constitutional_monarchy',
    parliamentName: 'Avustralya Federal Parlamentosu',
    parliamentShort: 'Parlamento',
    totalSeats: 151,
    constitutionTitle: 'Avustralya Anayasası (1901 — Federal Anayasal Monarşi)',
    constitutionSubtitle: 'Anayasa değişikliği için Federal Parlamento onayı ve çifte çoğunluklu referandum gerekir.',
    electoralSystem: 'Tercihli Oylama & Federal Parlamenter Monarşi',
    parties: [
      { id: 'aus_alp', name: 'Avustralya İşçi Partisi (ALP)', shortName: 'ALP', color: '#DC2626', seats: 78, leader: 'Anthony Albanese', role: 'ruling', roleLabel: 'İktidar Partisi' },
      { id: 'aus_lnp', name: 'Liberal / Ulusal Koalisyon', shortName: 'LNP', color: '#2563EB', seats: 55, leader: 'Peter Dutton', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'aus_grn', name: 'Yeşiller & Teal Bağımsızlar', shortName: 'YEŞİL', color: '#16A34A', seats: 18, leader: 'Adam Bandt', role: 'opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Richard Marles (Savunma Bakanı)',
      foreign: 'Penny Wong (Dışişleri Bakanı)',
      treasury: 'Jim Chalmers (Hazine Bakanı)',
      interior: 'Tony Burke (İçişleri Bakanı)',
      justice: 'Mark Dreyfus (Başsavcı & Adalet)',
      industry: 'Ed Husic (Sanayi ve Bilim Bakanı)',
      energy: 'Chris Bowen (İklim Değişikliği ve Enerji)',
      transport: 'Catherine King (Altyapı ve Ulaştırma)',
      health: 'Mark Butler (Sağlık Bakanı)',
      education: 'Jason Clare (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Avustralya İşçi Partisi (ALP)', shortName: 'ALP', leader: 'Anthony Albanese', color: '#DC2626', ideology: 'Sosyal Demokrat Merkez' },
      chp: { partyName: 'Liberal / Ulusal Koalisyon', shortName: 'LNP', leader: 'Peter Dutton', color: '#2563EB', ideology: 'Serbest Piyasa Muhafazakâr' },
      nationalist: { partyName: 'Hint-Pasifik Güvenlik Kanadı', shortName: 'AUKUS', leader: 'Savunma Konseyi', color: '#1E3A8A', ideology: 'Stratejik Caydırıcılık' },
      left: { partyName: 'Avustralya Yeşilleri', shortName: 'YEŞİL', leader: 'Adam Bandt', color: '#16A34A', ideology: 'Ekolojik İlericilik' },
      liberal: { partyName: 'Teal Reform & Maden Teknokratları', shortName: 'TEAL', leader: 'Bağımsız Reformcular', color: '#0EA5E9', ideology: 'Yeşil Piyasa Liberalizmi' },
    },
    corporations: [
      {
        id: 'aus_asc', ministry: 'defense', name: 'ASC Tersaneleri & AUKUS Programı', shortName: 'ASC',
        role: 'SSN-AUKUS Nükleer Denizaltılar & Hayalet İHA',
        projects: [
          mkProj('Osborne SSN-AUKUS Denizaltı Tersanesi & Ghost Bat', 'Hint-Pasifik deniz caydırıcılığını ve yerli havacılığı büyütür.', P.milgemShip, 'armor', 80, 320, 44, [{ label: '+20% Deniz & Askeri Güç', kind: 'positive' }], { militaryOutputPct: 20, dailyTechPct: 10 }),
        ],
      },
      {
        id: 'aus_bhp', ministry: 'industry', name: 'BHP & Pilbara Kritik Mineraller', shortName: 'BHP',
        role: 'Demir Cevheri, Lityum, Uranyum & Nadir Toprak Elementleri',
        projects: [
          mkProj('Batı Avustralya Lityum & Nadir Toprak Rafinerisi', 'Kritik maden gelirini ve sanayi ihracatını rekor düzeye taşır.', P.boronMine, 'energy', 70, 260, 36, [{ label: '+24% Maden & Hazine Geliri', kind: 'positive' }], { resourcePct: { rare_earth: 24, steel: 18 }, treasuryIncomePct: 12 }),
        ],
      },
    ],
  },

  TWN: {
    officialName: 'Tayvan (Çin Cumhuriyeti)',
    legislativeMode: 'presidential',
    parliamentName: 'Yasama Yuanı (Legislative Yuan)',
    parliamentShort: 'Yasama Yuanı',
    totalSeats: 113,
    constitutionTitle: 'Tayvan Anayasası (1947 — Ek Demokratik Maddeler)',
    constitutionSubtitle: 'Anayasa değişikliği için Yasama Yuanı’nda 3/4 çoğunluk ve ulusal referandum gerekir.',
    electoralSystem: 'Yarı Başkanlık & Tek Meclis',
    parties: [
      { id: 'twn_dpp', name: 'Demokratik İlerici Parti (DPP)', shortName: 'DPP', color: '#16A34A', seats: 51, leader: 'Lai Ching-te', role: 'ruling', roleLabel: 'Yürütme Partisi' },
      { id: 'twn_kmt', name: 'Kuomintang (KMT)', shortName: 'KMT', color: '#2563EB', seats: 52, leader: 'Eric Chu', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
      { id: 'twn_tpp', name: 'Tayvan Halk Partisi (TPP)', shortName: 'TPP', color: '#0EA5E9', seats: 10, leader: 'TPP Liderliği', role: 'opposition', roleLabel: 'Denge Partisi' },
    ],
    ministers: {
      defense: 'Wellington Koo (Millî Savunma Bakanı)',
      foreign: 'Lin Chia-lung (Dışişleri Bakanı)',
      treasury: 'Chuang Tsui-yun (Maliye Bakanı)',
      interior: 'Liu Shyh-fang (İçişleri Bakanı)',
      justice: 'Cheng Ming-chien (Adalet Bakanı)',
      industry: 'J. W. Kuo (Ekonomi ve Yarı İletken Bakanı)',
      energy: 'Ekonomi Bakanlığı Enerji İdaresi',
      transport: 'Chen Shih-kai (Ulaştırma ve İletişim)',
      health: 'Chiu Tai-yuan (Sağlık Bakanı)',
      education: 'Cheng Ying-yao (Eğitim Bakanı)',
    },
    ideologyNames: {
      akp: { partyName: 'Demokratik İlerici Parti (DPP)', shortName: 'DPP', leader: 'Lai Ching-te', color: '#16A34A', ideology: 'Egemen Demokratik Merkez' },
      chp: { partyName: 'Kuomintang (KMT)', shortName: 'KMT', leader: 'Eric Chu', color: '#2563EB', ideology: 'Pragmatik Muhafazakârlık' },
      nationalist: { partyName: 'Silikon Kalkanı Savunma Bloğu', shortName: 'SİL', leader: 'Ulusal Güvenlik Konseyi', color: '#059669', ideology: 'Asimetrik Savunma' },
      left: { partyName: 'Yeni Güç & Sosyal Demokratlar', shortName: 'SOL', leader: 'İlerici Konsey', color: '#F59E0B', ideology: 'Sosyal İlericilik' },
      liberal: { partyName: 'Tayvan Halk Partisi (TPP)', shortName: 'TPP', leader: 'TPP Konseyi', color: '#0EA5E9', ideology: 'Teknokratik Merkez' },
    },
    corporations: [
      {
        id: 'twn_tsmc', ministry: 'industry', name: 'TSMC (Taiwan Semiconductor Manufacturing)', shortName: 'TSMC',
        role: 'Dünyanın %90 Gelişmiş 2nm / A16 Çip Üreticisi',
        projects: [
          mkProj('Hsinchu & Kaohsiung 2nm / A16 Mega Fab Genişlemesi', 'Küresel mikroçip tekelini ve teknoloji hızını zirveye taşır.', P.techChip, 'tech', 80, 340, 38, [{ label: '+30% Teknoloji & İhracat Geliri', kind: 'positive' }], { dailyTechPct: 30, treasuryIncomePct: 18 }),
        ],
      },
      {
        id: 'twn_ncsist', ministry: 'defense', name: 'NCSIST & AIDC Havacılık', shortName: 'NCSIST',
        role: 'Hai Kun Denizaltısı, Sky Bow Füzeleri & Asimetrik Savunma',
        projects: [
          mkProj('Hai Kun Yerli Denizaltı & Sky Bow IV Füze Kalkanı', 'Boğaz caydırıcılığını ve yerli savunma üretimini büyütür.', P.hisarMissile, 'missile', 75, 250, 36, [{ label: '+20% Savunma Gücü', kind: 'positive' }], { militaryOutputPct: 20 }),
        ],
      },
    ],
  },

  CHE: {
    officialName: 'İsviçre Konfederasyonu',
    legislativeMode: 'confederation',
    parliamentName: 'Federal Meclis (Ulusal Konsey)',
    parliamentShort: 'Federal Meclis',
    totalSeats: 200,
    constitutionTitle: 'İsviçre Federal Anayasası (1999 — Doğrudan Demokrasi)',
    constitutionSubtitle: 'Anayasa değişikliği için Federal Meclis ve zorunlu çifte çoğunluklu halkoylaması gerekir.',
    electoralSystem: 'Kanton Federalizmi & Doğrudan Demokrasi',
    parties: [
      { id: 'che_svp', name: 'İsviçre Halk Partisi (SVP/UDC)', shortName: 'SVP', color: '#16A34A', seats: 62, leader: 'Marcel Dettling', role: 'ruling', roleLabel: 'Büyük Koalisyon' },
      { id: 'che_sp', name: 'Sosyal Demokrat Parti (SP)', shortName: 'SP', color: '#E11D48', seats: 41, leader: 'Mattea Meyer', role: 'alliance', roleLabel: 'Federal Konsey' },
      { id: 'che_fdp', name: 'FDP Liberaller & Merkez', shortName: 'FDP/M', color: '#2563EB', seats: 57, leader: 'Karin Keller-Sutter', role: 'alliance', roleLabel: 'Federal Konsey' },
      { id: 'che_grn', name: 'Yeşiller & Yeşil Liberaller', shortName: 'YEŞİL', color: '#10B981', seats: 40, leader: 'Lisa Mazzone', role: 'main-opposition', roleLabel: 'Muhalefet' },
    ],
    ministers: {
      defense: 'Martin Pfister (Savunma ve Sivil Koruma)',
      foreign: 'Ignazio Cassis (Dışişleri Federal Konseyi)',
      treasury: 'Karin Keller-Sutter (Maliye Federal Konseyi)',
      interior: 'Elisabeth Baume-Schneider (İçişleri)',
      justice: 'Beat Jans (Adalet ve Polis)',
      industry: 'Guy Parmelin (Ekonomi, Eğitim ve Araştırma)',
      energy: 'Albert Rösti (Çevre, Ulaştırma ve Enerji)',
      transport: 'Albert Rösti (Alpler Demiryolu & Ulaştırma)',
      health: 'Federal Sağlık Ofisi',
      education: 'ETH Zürih & Bilim Konseyi',
    },
    ideologyNames: {
      akp: { partyName: 'FDP & Merkez Federal Koalisyon', shortName: 'FDP', leader: 'Karin Keller-Sutter', color: '#2563EB', ideology: 'Konfederal Liberalizm' },
      chp: { partyName: 'Sosyal Demokrat Parti (SP)', shortName: 'SP', leader: 'Mattea Meyer', color: '#E11D48', ideology: 'Sosyal Demokrasi' },
      nationalist: { partyName: 'İsviçre Halk Partisi (SVP)', shortName: 'SVP', leader: 'Marcel Dettling', color: '#16A34A', ideology: 'Tarafsız Egemenlikçilik' },
      left: { partyName: 'İsviçre Yeşilleri', shortName: 'YEŞİL', leader: 'Lisa Mazzone', color: '#10B981', ideology: 'Alpler Ekolojisi' },
      liberal: { partyName: 'Zürih Finans & Teknoloji Konseyi', shortName: 'FİN', leader: 'Merkez Bankası Konseyi', color: '#0EA5E9', ideology: 'Küresel Bankacılık' },
    },
    corporations: [
      {
        id: 'che_abb', ministry: 'industry', name: 'ABB, Novartis & Roche Biyoteknoloji', shortName: 'ABB / Roche',
        role: 'Endüstriyel Robotik, Hassas Makine & İleri İlaç',
        projects: [
          mkProj('Basel Biyoteknoloji & Zürih Hassas Robotik Vadisi', 'İleri ilaç, hassas makine ve teknoloji hızını zirveye taşır.', P.tusebVaccine, 'health', 75, 290, 36, [{ label: '+24% Teknoloji & İhracat Geliri', kind: 'positive' }], { dailyTechPct: 24, treasuryIncomePct: 16 }),
        ],
      },
      {
        id: 'che_ruag', ministry: 'defense', name: 'RUAG Savunma & Alp Sivil Koruma', shortName: 'RUAG',
        role: 'Tarafsız Alp Savunma Ağı & Hava Savunma Entegrasyonu',
        projects: [
          mkProj('Alp Kalesi Dijital Hava Savunma & Sivil Koruma Ağı', 'İstikrarı ve savunma hazırlığını en üst düzeye çıkarır.', P.hisarMissile, 'missile', 70, 230, 34, [{ label: '+16% Savunma & İstikrar', kind: 'positive' }], { militaryOutputPct: 16, stabilityDelta: 6 }),
        ],
      },
    ],
  },
};

function makeCabinetRow(
  id: string,
  ministry: string,
  shortMinistry: string,
  name: string,
  bonusText: string,
  category: CabinetMinisterData['category']
): CabinetMinisterData {
  const focusByCat: Record<CabinetMinisterData['category'], CabinetMinisterData['focusPolicies']> = {
    executive: [
      { id: 'coord', label: 'Stratejik Koordinasyon', effect: 'Bürokrasi & Ekonomi +%5' },
      { id: 'reform', label: 'İdari Reform Programı', effect: 'Politik Puan +%8' },
      { id: 'crisis', label: 'Kriz Yönetimi Masası', effect: 'İstikrar +%6' },
    ],
    foreign: [
      { id: 'multi', label: 'Çok Boyutlu Diplomasi', effect: 'Diplomasi & İstihbarat +%10' },
      { id: 'regional', label: 'Bölgesel Arabuluculuk', effect: 'İlişki Kazanımı +%12' },
      { id: 'trade_dip', label: 'Ekonomik Diplomasi', effect: 'Ticaret Anlaşmaları +%9' },
    ],
    economy: [
      { id: 'balance', label: 'Mali Disiplin & Denge', effect: 'Bütçe Dengesi +%8' },
      { id: 'growth', label: 'Üretim & Yatırım Teşviki', effect: 'Sanayi Geliri +%9' },
      { id: 'export', label: 'İhracat Odaklı Büyüme', effect: 'Döviz Rezervi +%10' },
    ],
    defense: [
      { id: 'org', label: 'Ordu Organizasyonu', effect: 'Ordu & Savunma +%10' },
      { id: 'domestic', label: 'Yerli Savunma Sanayii', effect: 'Askeri Üretim +%12' },
      { id: 'border', label: 'Sınır Hattı Tahkimatı', effect: 'Savunma Direnci +%11' },
    ],
    interior: [
      { id: 'security', label: 'İç Güvenlik & İstikrar', effect: 'İstikrar +%8' },
      { id: 'counter', label: 'Asayiş & Saha Denetimi', effect: 'İç Güvenlik +%10' },
      { id: 'disaster', label: 'Afet & Sivil Savunma', effect: 'Toplumsal Direnç +%7' },
    ],
    justice: [
      { id: 'order', label: 'Hukuk & Kamu Düzeni', effect: 'Hukuk & Düzen +%6' },
      { id: 'judiciary', label: 'Yargı Hızlandırma', effect: 'Bürokrasi +%7' },
      { id: 'compliance', label: 'Kurumsal Denetim', effect: 'Yolsuzlukla Mücadele +%8' },
    ],
    industry: [
      { id: 'rd', label: 'Ar-Ge & Teknoloji Hamlesi', effect: 'Ar-Ge Hızı +%10' },
      { id: 'energy', label: 'Enerji & Altyapı Atılımı', effect: 'Kaynak Üretimi +%11' },
      { id: 'logistics', label: 'Stratejik Lojistik Ağı', effect: 'İnşaat & İkmal +%9' },
    ],
    social: [
      { id: 'welfare', label: 'Toplumsal Refah Paketi', effect: 'Halk Desteği +%6' },
      { id: 'demo', label: 'Nüfus & Sağlık Yatırımı', effect: 'Nüfus Artışı +%6' },
      { id: 'education', label: 'Beşeri Sermaye & Eğitim', effect: 'Araştırma & Verimlilik +%6' },
    ],
  };

  return {
    id,
    ministry,
    shortMinistry,
    name,
    bonusText,
    effects: [
      { label: bonusText, kind: 'positive' },
      { label: '-0,6M/g Bakanlık Gideri', kind: 'negative' },
    ],
    summary: `${ministry} bünyesinde ulusal politika ve kurumsal operasyonları koordine eder.`,
    category,
    activeFocusId: focusByCat[category][0].id,
    focusPolicies: focusByCat[category],
    candidates: [
      { id: `${id}_c1`, name: `${shortMinistry} Teknokrat Adayı`, background: 'Kariyer Bürokratı', bonusText: `${shortMinistry} Verimlilik +9%` },
      { id: `${id}_c2`, name: `${shortMinistry} Reformist Adayı`, background: 'Akademi & Özel Sektör', bonusText: `${shortMinistry} İnovasyon +10%` },
    ],
  };
}

/**
 * Generates a full GovernanceProfile (Constitution overview, Parliament & 10-Minister Cabinet)
 * for any non-TUR country — rich hand-crafted 2026 data for the 26 other Major Powers,
 * and deterministic, realistic 10-minister governments for every other nation on Earth.
 */
export function generateUniversalGovernanceProfile(country: CountryData): GovernanceProfile {
  const deep = MAJOR_DEEP_PROFILES[country.id];
  const meta = getCompactCountryMetaByIso3(country.id);
  const cSlug = country.id.toLowerCase();
  const cName = country.name;
  const capitalName = meta?.[4] ?? (country.capitalId ? country.capitalId.split('_').slice(1).join(' ') || cName : cName);

  const bureaucracyEff = Math.max(46, Math.min(94, Math.round((country.bureaucracy ?? 168) / 2.55)));
  const supportPct = Number(Math.max(36, Math.min(82, country.publicSupport ?? 55)).toFixed(1));

  const cabinetSpecs: Array<[MinistryKey, string, string, string, CabinetMinisterData['category']]> = [
    ['defense', 'Savunma Bakanlığı', 'Savunma', 'Ordu & Savunma +10%', 'defense'],
    ['foreign', 'Dışişleri Bakanlığı', 'Dışişleri', 'Diplomasi & İlişkiler +9%', 'foreign'],
    ['treasury', 'Maliye ve Hazine Bakanlığı', 'Maliye', 'Bütçe & Vergi Dengesi +9%', 'economy'],
    ['interior', 'İçişleri Bakanlığı', 'İçişleri', 'İç Güvenlik & İstikrar +8%', 'interior'],
    ['justice', 'Adalet Bakanlığı', 'Adalet', 'Hukuk & Kamu Düzeni +7%', 'justice'],
    ['industry', 'Sanayi ve Teknoloji Bakanlığı', 'Sanayi', 'Fabrika & Ar-Ge Hızı +9%', 'industry'],
    ['energy', 'Enerji ve Tabii Kaynaklar Bakanlığı', 'Enerji', 'Enerji & Maden Üretimi +10%', 'industry'],
    ['transport', 'Ulaştırma ve Altyapı Bakanlığı', 'Ulaştırma', 'Lojistik & İnşaat Hızı +8%', 'industry'],
    ['health', 'Sağlık Bakanlığı', 'Sağlık', 'Nüfus & Halk Sağlığı +7%', 'social'],
    ['education', 'Millî Eğitim ve Bilim Bakanlığı', 'Eğitim', 'Araştırma & Verimlilik +8%', 'social'],
  ];

  const cabinet: CabinetMinisterData[] = cabinetSpecs.map(([key, title, shortTitle, bonus, cat]) => {
    const rawName = deep?.ministers[key] ?? `${cName} ${shortTitle} Bakanı`;
    const realName = rawName.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return makeCabinetRow(`${cSlug}_${key}`, title, shortTitle, realName, bonus, cat);
  });

  if (deep) {
    const totalSeats = deep.totalSeats;
    const simpleMajority = Math.floor(totalSeats / 2) + 1;
    const constitutionalMajority = Math.ceil((totalSeats * 3) / 5);
    return {
      countryId: country.id,
      constitutional: {
        officialName: deep.officialName,
        governmentType: country.regimeType || meta?.[8] || 'Cumhuriyet',
        rulingIdeology: country.ideology || 'Ulusal Strateji',
        capitalAndAdmin: `${capitalName} (${country.region})`,
        electoralSystem: deep.electoralSystem,
        nextElection: country.nextElectionDate || '2027 - 2029',
        publicSupportPct: supportPct,
        bureaucracyEfficiencyPct: bureaucracyEff,
      },
      parliament: {
        name: deep.parliamentName,
        shortName: deep.parliamentShort,
        totalSeats,
        simpleMajority,
        constitutionalMajority,
        vacantSeats: 0,
        parties: deep.parties.map((p) => ({ ...p })),
      },
      cabinet,
    };
  }

  // Dynamic Parliament & Regime adaptation for every other country on Earth (~165+ nations)
  const regime = country.regimeType || meta?.[8] || 'Cumhuriyet';
  const isMonarchyDecree = regime.includes('Mutlak Monarşi') || regime.includes('Emirliği');
  const isSingleParty = regime.includes('Tek Parti');
  const isConstMonarchy = regime.includes('Anayasal Monarşi');

  let hash = 0;
  for (let i = 0; i < country.id.length; i++) hash = (hash * 31 + country.id.charCodeAt(i)) >>> 0;
  const totalSeats = isMonarchyDecree ? 120 : 120 + (hash % 5) * 40;
  const simpleMajority = Math.floor(totalSeats / 2) + 1;
  const constitutionalMajority = isMonarchyDecree || isSingleParty ? simpleMajority : Math.ceil((totalSeats * 3) / 5);

  const parties: PoliticalPartyData[] = isMonarchyDecree
    ? [
        { id: `${cSlug}_royal`, name: `${cName} Kraliyet Yönetim Konseyi`, shortName: 'KONSEY', color: '#15803D', seats: Math.round(totalSeats * 0.78), leader: country.leaderName, role: 'ruling', roleLabel: 'Yönetim Konseyi' },
        { id: `${cSlug}_adv`, name: `${cName} İstişare ve Teknokrat Meclisi`, shortName: 'ŞURA', color: '#0EA5E9', seats: totalSeats - Math.round(totalSeats * 0.78), leader: 'Danışma Heyeti', role: 'alliance', roleLabel: 'İstişare Üyeleri' },
      ]
    : isSingleParty
      ? [
          { id: `${cSlug}_sp`, name: `${cName} Ulusal Halk Partisi`, shortName: country.code, color: '#DC2626', seats: Math.round(totalSeats * 0.82), leader: country.leaderName, role: 'ruling', roleLabel: 'Yönetici Parti' },
          { id: `${cSlug}_uf`, name: `${cName} Birleşik Cephe Temsilcileri`, shortName: 'CEPHE', color: '#F59E0B', seats: totalSeats - Math.round(totalSeats * 0.82), leader: 'Halk Konseyi', role: 'alliance', roleLabel: 'Destekçi Blok' },
        ]
      : [
          { id: `${cSlug}_rul`, name: `${cName} Ulusal Kalkınma Partisi`, shortName: country.code, color: '#2563EB', seats: Math.round(totalSeats * 0.42), leader: country.leaderName, role: 'ruling', roleLabel: 'İktidar Partisi' },
          { id: `${cSlug}_all`, name: `${cName} Merkez İttifakı`, shortName: 'MRK', color: '#0EA5E9', seats: Math.round(totalSeats * 0.14), leader: `${cName} Koalisyon Lideri`, role: 'alliance', roleLabel: 'Koalisyon Ortağı' },
          { id: `${cSlug}_opp`, name: `${cName} Sosyal Demokrat Partisi`, shortName: 'SDP', color: '#E11D48', seats: Math.round(totalSeats * 0.28), leader: `${cName} Ana Muhalefet Lideri`, role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
          { id: `${cSlug}_nat`, name: `${cName} Ulusal Egemenlik & Reform`, shortName: 'EGM', color: '#F59E0B', seats: totalSeats - Math.round(totalSeats * 0.42) - Math.round(totalSeats * 0.14) - Math.round(totalSeats * 0.28), leader: `${cName} Muhalefet Grubu`, role: 'opposition', roleLabel: 'Muhalefet' },
        ];

  const parliamentName = isMonarchyDecree
    ? `${cName} İstişare ve Devlet Konseyi`
    : isSingleParty
      ? `${cName} Ulusal Halk Kongresi`
      : isConstMonarchy
        ? `${cName} Kraliyet Parlamentosu`
        : `${cName} Ulusal Parlamentosu`;

  return {
    countryId: country.id,
    constitutional: {
      officialName: `${cName} ${regime.includes('Monarşi') ? 'Krallığı' : regime.includes('Emirliği') ? 'Emirliği' : 'Cumhuriyeti'}`,
      governmentType: regime,
      rulingIdeology: country.ideology || 'Ulusal Denge',
      capitalAndAdmin: `${capitalName} (${country.region})`,
      electoralSystem: isMonarchyDecree ? 'Kraliyet Kararnamesi & İstişare' : isSingleParty ? 'Tek Parti Halk Kongresi' : 'Genel Seçim & Ulusal Temsil',
      nextElection: country.nextElectionDate || (isMonarchyDecree ? 'Konsey Takvimi' : '2028'),
      publicSupportPct: supportPct,
      bureaucracyEfficiencyPct: bureaucracyEff,
    },
    parliament: {
      name: parliamentName,
      shortName: isMonarchyDecree ? 'Konsey' : isSingleParty ? 'Kongre' : 'Parlamento',
      totalSeats,
      simpleMajority,
      constitutionalMajority,
      vacantSeats: 0,
      parties,
    },
    cabinet,
  };
}

/**
 * Generates country-specific 5 Ideology Blocs using real 2026 parties for the 26 Major Powers
 * and clean localized ideological blocs for every other world nation.
 */
export function generateUniversalIdeologyBlocs(
  country: CountryData,
  baseBlocs: readonly IdeologyBlocDef[]
): IdeologyBlocDef[] {
  const deep = MAJOR_DEEP_PROFILES[country.id];
  const cName = country.name;

  return baseBlocs.map((bloc, idx) => {
    const logoFallback: PartyLogoId = 'other';
    if (deep) {
      const ov = deep.ideologyNames[bloc.id];
      return {
        ...bloc,
        partyName: ov.partyName,
        shortName: ov.shortName,
        ideologyLabel: ov.ideology,
        leaderName: ov.leader,
        leaderTitle: idx === 0 ? country.leaderTitle : `${ov.shortName} Liderliği`,
        leaderImageUrl: idx === 0 ? country.leaderImageUrl : undefined,
        color: ov.color,
        logoId: logoFallback,
        secondaryLogoId: undefined,
      };
    }

    if (idx === 0) {
      return {
        ...bloc,
        partyName: `${cName} İktidar Bloğu`,
        shortName: country.code,
        leaderName: country.leaderName,
        leaderTitle: country.leaderTitle,
        leaderImageUrl: country.leaderImageUrl,
        logoId: logoFallback,
        secondaryLogoId: undefined,
      };
    }

    const localized: Record<IdeologyBlocId, { name: string; short: string; leader: string; ideo: string }> = {
      akp: { name: `${cName} İktidar Koalisyonu`, short: country.code, leader: country.leaderName, ideo: 'Ulusal Kalkınmacılık' },
      chp: { name: `${cName} Sosyal Demokrat Partisi`, short: 'SDP', leader: `${cName} Sosyal Demokrat Lideri`, ideo: 'Sosyal Demokrasi' },
      nationalist: { name: `${cName} Ulusal Egemenlik Cephesi`, short: 'UEC', leader: `${cName} Milliyetçi Blok Lideri`, ideo: 'Ulusal Egemenlikçilik' },
      left: { name: `${cName} Halkçı Emek ve Ekoloji Bloğu`, short: 'EMEK', leader: `${cName} Sol Koalisyon Lideri`, ideo: 'Sosyalist Dayanışma' },
      liberal: { name: `${cName} Liberal Reform İttifakı`, short: 'LİB', leader: `${cName} Teknokrat Konseyi`, ideo: 'Serbest Piyasa Teknokrasisi' },
    };

    const spec = localized[bloc.id];
    return {
      ...bloc,
      partyName: spec.name,
      shortName: spec.short,
      ideologyLabel: spec.ideo,
      leaderName: spec.leader,
      leaderTitle: `${spec.short} Genel Başkanı`,
      leaderImageUrl: undefined,
      logoId: logoFallback,
      secondaryLogoId: undefined,
    };
  });
}

/**
 * Generates regime-adapted Constitution & Laws catalog for any non-TUR country.
 */
export function generateUniversalLegalCatalog(
  country: CountryData,
  baseArticles: readonly ConstitutionalArticleDef[],
  baseLaws: readonly LawDef[],
  baseExclusiveLaws: readonly LawDef[]
): CountryLegalCatalog {
  const deep = MAJOR_DEEP_PROFILES[country.id];
  const meta = getCompactCountryMetaByIso3(country.id);
  const cName = country.name;
  const cSlug = country.id.toLowerCase();
  const regime = country.regimeType || meta?.[8] || 'Cumhuriyet';

  const constitutionTitle =
    deep?.constitutionTitle ?? `${cName} Anayasası (2026 — ${regime})`;
  const constitutionSubtitle =
    deep?.constitutionSubtitle ??
    (regime.includes('Mutlak Monarşi') || regime.includes('Emirliği')
      ? 'Anayasal düzenlemeler Kraliyet/Devlet Kararnamesi ve Politik Puan ile yürürlüğe girer.'
      : regime.includes('Tek Parti')
        ? 'Anayasal reformlar Ulusal Halk Kongresi çoğunluğu ve Politik Puan ile onaylanır.'
        : `Anayasa değişikliği için ${cName} parlamentosunda nitelikli çoğunluk (3/5 veya 2/3) ve Politik Puan gerekir.`);

  const articles: ConstitutionalArticleDef[] = baseArticles.map((art, idx) => {
    if (idx === 0) {
      return {
        ...art,
        id: `${cSlug}_${art.id}`,
        options: [
          {
            ...art.options[0],
            id: `${cSlug}_opt_state_core`,
            name: `${deep?.officialName ?? cName} — Temel Anayasal Düzen (${regime})`,
            summary: `${cName} devletinin egemenliğini, toprak bütünlüğünü ve ${regime.toLocaleLowerCase('tr-TR')} yapısını güvenceye alan temel anayasal hükümler.`,
          },
        ],
      };
    }
    return { ...art, id: `${cSlug}_${art.id}` };
  });

  const blocNames = deep?.ideologyNames;
  const exclusiveLaws: LawDef[] = baseExclusiveLaws.map((law) => {
    const blocLabel = law.exclusiveBlocId && blocNames
      ? `${blocNames[law.exclusiveBlocId].shortName} Özel Yasa`
      : `${cName} İktidar Bloğu Özel Yasası`;
    return {
      ...law,
      id: `${cSlug}_${law.id}`,
      statuteCode: blocLabel,
      name: law.name
        .replace('Türkiye Yüzyılı ', `${cName} Stratejik `)
        .replace('Türk Devletleri Teşkilatı Ortak Savunma ve Turan', `${cName} Bölgesel Savunma ve Ortak`),
      description: law.description.replace('İstanbul Finans Merkezi’nde', `${cName} başkent finans merkezinde`),
    };
  });

  return {
    countryId: country.id,
    constitutionTitle,
    constitutionSubtitle,
    articles,
    laws: baseLaws.map((law) => ({
      ...law,
      id: `${cSlug}_${law.id}`,
      statuteCode: `${cName} Ulusal Mevzuatı`,
    })),
    exclusiveLaws,
  };
}

/**
 * Returns real strategic companies & photo-card projects for the 26 Major Powers
 * (augmenting/overriding the generic localized fallback in ministryData.ts).
 */
export function getMajorCountryMinistryInstitutions(
  country: CountryData,
  key: MinistryKey
): InstitutionDef[] | null {
  const deep = MAJOR_DEEP_PROFILES[country.id];
  if (!deep) return null;

  const matched = deep.corporations.filter((c) => c.ministry === key);
  if (matched.length === 0) return null;

  return matched.map((corp) => {
    const baseProjects = corp.projects.map((pr, idx) => ({
      id: `${corp.id}_proj_${idx + 1}`,
      name: pr.name,
      description: pr.desc,
      imageUrl: pr.photo,
      fallbackTheme: pr.theme,
      ppCost: pr.pp,
      treasuryCost: pr.cost,
      durationDays: pr.days,
      effects: pr.effects,
      modifiers: pr.modifiers,
    }));

    if (baseProjects.length < 2 && baseProjects[0]) {
      const p0 = baseProjects[0];
      baseProjects.push({
        id: `${corp.id}_proj_phase2`,
        name: `${corp.shortName} Seri Üretim & İhracat Faz-2`,
        description: `${country.name} sanayi ve savunma altyapısında ${corp.name} kapasitesini genişleterek ihracat ve verimliliği artırır.`,
        imageUrl: p0.imageUrl,
        fallbackTheme: p0.fallbackTheme,
        ppCost: Math.max(55, p0.ppCost - 10),
        treasuryCost: Math.max(180, Math.round(p0.treasuryCost * 0.85)),
        durationDays: Math.max(28, p0.durationDays - 6),
        effects: [
          { label: '+10% Sanayi & Üretim Verimi', kind: 'positive' },
          { label: '+6% İhracat & Bütçe Geliri', kind: 'positive' },
        ],
        modifiers: { civilianSpeedPct: 10, treasuryIncomePct: 6 },
      });
    }

    return {
      id: corp.id,
      name: corp.name,
      shortName: corp.shortName,
      role: corp.role,
      projects: baseProjects,
    };
  });
}
