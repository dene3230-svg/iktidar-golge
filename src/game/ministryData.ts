import type { CountryData, StrategicResourceId } from '../types/game';
import { getMajorCountryMinistryInstitutions } from './countryDataGenerator';
import { getGovernanceProfile, type CabinetMinisterData, type MinisterEffect } from './governanceData';
import { PROJECT_PHOTOS, TUR_INSTITUTIONS } from './turkishProjectsCatalog';

export type MinistryKey =
  | 'defense'
  | 'treasury'
  | 'interior'
  | 'foreign'
  | 'industry'
  | 'energy'
  | 'transport'
  | 'environment'
  | 'agriculture'
  | 'justice'
  | 'health'
  | 'education'
  | 'culture'
  | 'family'
  | 'labor'
  | 'youth';

export type PolicyStanceKind = 'aggressive' | 'specialized' | 'balanced';

export type ProjectVisualTheme =
  | 'air'
  | 'missile'
  | 'armor'
  | 'finance'
  | 'security'
  | 'diplomacy'
  | 'tech'
  | 'space'
  | 'energy'
  | 'rail'
  | 'urban'
  | 'nature'
  | 'justice'
  | 'health'
  | 'education'
  | 'culture';

/** Quantitative modifiers applied live to EconomyStore & TopHUD */
export interface ModifierPayload {
  treasuryIncomePct?: number;
  dailyTreasuryDeltaFlat?: number;
  stabilityDelta?: number;
  dailyPoliticalPowerFlat?: number;
  dailyTechPct?: number;
  civilianSpeedPct?: number;
  militaryOutputPct?: number;
  manpowerPct?: number;
  resourcePct?: Partial<Record<StrategicResourceId, number>>;
  resourceFlat?: Partial<Record<StrategicResourceId, number>>;
}

export interface MinistryPolicyDef {
  id: string;
  name: string;
  stance: PolicyStanceKind;
  stanceLabel: string;
  description: string;
  ppCost: number;
  effects: MinisterEffect[];
  modifiers: ModifierPayload;
}

export interface ProjectDef {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  fallbackTheme: ProjectVisualTheme;
  ppCost: number;
  treasuryCost: number;
  durationDays: number;
  effects: MinisterEffect[];
  modifiers: ModifierPayload;
}

export interface InstitutionDef {
  id: string;
  name: string;
  shortName: string;
  role: string;
  projects: ProjectDef[];
}

export interface MinistryDefinition {
  key: MinistryKey;
  /** Matches CabinetMinisterData.id in GovernanceProfile for 1-to-1 Cabinet sync */
  ministerId: string;
  title: string;
  shortTitle: string;
  ministerName: string;
  portraitUrl?: string;
  wikiTitle?: string;
  accentColor: string;
  defaultPolicyId: string;
  policies: [MinistryPolicyDef, MinistryPolicyDef, MinistryPolicyDef];
  institutions: InstitutionDef[];
}

export const POLICY_COOLDOWN_DAYS = 30;

export const MINISTRY_ORDER: readonly MinistryKey[] = [
  'defense',
  'treasury',
  'interior',
  'foreign',
  'industry',
  'energy',
  'transport',
  'environment',
  'agriculture',
  'justice',
  'health',
  'education',
  'culture',
  'family',
  'labor',
  'youth',
];

/**
 * 3 Strategic Policy Stances for every ministry (60 - 95 PP cost, 30-day cooldown, +/- balance).
 */
const MINISTRY_POLICIES: Record<
  MinistryKey,
  { defaultId: string; policies: [MinistryPolicyDef, MinistryPolicyDef, MinistryPolicyDef] }
> = {
  defense: {
    defaultId: 'def_border',
    policies: [
      {
        id: 'def_mobilization',
        name: 'Tam Seferberlik & Caydırıcılık',
        stance: 'aggressive',
        stanceLabel: 'Saldırgan / Hızlı',
        description:
          'Zorunlu kaynak yönlendirmesi ve aktif yedek kuvvet çağrısıyla orduyu azami hazırlığa çıkarır.',
        ppCost: 90,
        effects: [
          { label: '+15% Ordu Gücü', kind: 'positive' },
          { label: '+12% İnsan Gücü', kind: 'positive' },
          { label: '-10% Sivil Üretim', kind: 'negative' },
          { label: '-5% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          militaryOutputPct: 15,
          manpowerPct: 12,
          civilianSpeedPct: -10,
          stabilityDelta: -5,
        },
      },
      {
        id: 'def_tech_army',
        name: 'Profesyonel & Teknolojik Ordu',
        stance: 'specialized',
        stanceLabel: 'Teknoloji / Doktrin',
        description:
          'SİHA, ağ merkezli harp ve modern zırhlı doktrine odaklanarak yüksek bütçe karşılığında ateş gücünü artırır.',
        ppCost: 85,
        effects: [
          { label: '+12% SİHA/Tank Etkinliği', kind: 'positive' },
          { label: '+8% Teknoloji Hızı', kind: 'positive' },
          { label: '-12% Günlük Hazine Gideri', kind: 'negative' },
        ],
        modifiers: {
          militaryOutputPct: 12,
          dailyTechPct: 8,
          treasuryIncomePct: -12,
        },
      },
      {
        id: 'def_border',
        name: 'Sınır Güvenliği Odağı',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Sınır tahkimatı ve mevcut birliklerin disiplinli idamesiyle dengeli savunma duruşu sağlar.',
        ppCost: 60,
        effects: [
          { label: '+10% Sınır Tahkimatı', kind: 'positive' },
          { label: '+3% İstikrar', kind: 'positive' },
          { label: '-1,5M/g Bütçe Gideri', kind: 'negative' },
        ],
        modifiers: {
          militaryOutputPct: 5,
          stabilityDelta: 3,
          dailyTreasuryDeltaFlat: -1.5,
        },
      },
    ],
  },
  treasury: {
    defaultId: 'tr_balanced',
    policies: [
      {
        id: 'tr_austerity',
        name: 'Sıkı Maliye & Kemer Sıkma',
        stance: 'specialized',
        stanceLabel: 'Tasarruf / Disiplin',
        description:
          'Kamu harcamalarını kısar, vergi tahsilatını sıkılaştırır ve hazine rezervlerini hızla büyütür.',
        ppCost: 80,
        effects: [
          { label: '+14% Bütçe Geliri', kind: 'positive' },
          { label: '+10% Enflasyon Kontrolü', kind: 'positive' },
          { label: '-6% İstikrar', kind: 'negative' },
          { label: '-4% Fabrika Hızı', kind: 'negative' },
        ],
        modifiers: {
          treasuryIncomePct: 14,
          stabilityDelta: -6,
          civilianSpeedPct: -4,
        },
      },
      {
        id: 'tr_growth',
        name: 'Büyüme & Yatırım Teşviki',
        stance: 'aggressive',
        stanceLabel: 'Hızlı Kalkınma',
        description:
          'Genişleyici kredi ve sanayi sübvansiyonlarıyla sivil fabrika ve üretim kapasitesini hızlandırır.',
        ppCost: 75,
        effects: [
          { label: '+12% Fabrika Hızı', kind: 'positive' },
          { label: '+8% Sanayi Üretimi', kind: 'positive' },
          { label: '-8% Hazine Dengesi', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 12,
          resourcePct: { steel: 8, concrete: 8 },
          treasuryIncomePct: -8,
        },
      },
      {
        id: 'tr_balanced',
        name: 'Dengeli Piyasa Gözetimi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Öngörülebilir vergi rejimi ve kontrollü kamu yatırımıyla finansal istikrarı korur.',
        ppCost: 60,
        effects: [
          { label: '+4% Bütçe Geliri', kind: 'positive' },
          { label: '+2% İstikrar', kind: 'positive' },
          { label: '-1% Halk Memnuniyeti', kind: 'negative' },
        ],
        modifiers: {
          treasuryIncomePct: 4,
          stabilityDelta: 2,
        },
      },
    ],
  },
  interior: {
    defaultId: 'int_balanced',
    policies: [
      {
        id: 'int_iron_fist',
        name: 'Sıkı Asayiş & Sıfır Tolerans',
        stance: 'aggressive',
        stanceLabel: 'Sert Güvenlik',
        description:
          'Kolluk yetkilerini genişleterek iç güvenliği ve istikrarı hızla yükseltir; politik puan üretimini baskılar.',
        ppCost: 75,
        effects: [
          { label: '+11% İç İstikrar', kind: 'positive' },
          { label: '+10% Kamu Düzeni', kind: 'positive' },
          { label: '-0,4/g Politik Puan', kind: 'negative' },
          { label: '-2,2M/g Güvenlik Gideri', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 11,
          dailyPoliticalPowerFlat: -0.4,
          dailyTreasuryDeltaFlat: -2.2,
        },
      },
      {
        id: 'int_local_autonomy',
        name: 'Yerel İdare & Sivil Güvenlik',
        stance: 'specialized',
        stanceLabel: 'Katılımcı Yönetim',
        description:
          'Valilik ve yerel yönetimler arası dijital eşgüdümle bürokrasi maliyetini azaltır ve politik sermaye üretir.',
        ppCost: 70,
        effects: [
          { label: '+0,5/g Politik Puan', kind: 'positive' },
          { label: '+5% Sivil Verimlilik', kind: 'positive' },
          { label: '-3% İç Güvenlik', kind: 'negative' },
        ],
        modifiers: {
          dailyPoliticalPowerFlat: 0.5,
          civilianSpeedPct: 5,
          stabilityDelta: -3,
        },
      },
      {
        id: 'int_balanced',
        name: 'Dengeli Kamu Güvenliği',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Şehir ve kırsal kolluk dengesini koruyarak istikrarlı iç düzen sağlar.',
        ppCost: 60,
        effects: [
          { label: '+4% İç Güvenlik & İstikrar', kind: 'positive' },
          { label: '-0,9M/g Asayiş Gideri', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 4,
          dailyTreasuryDeltaFlat: -0.9,
        },
      },
    ],
  },
  foreign: {
    defaultId: 'for_balanced',
    policies: [
      {
        id: 'for_assertive',
        name: 'Proaktif Bölgesel Nüfuz',
        stance: 'aggressive',
        stanceLabel: 'İddialı Diplomasi',
        description:
          'Saha diplomasisi ve stratejik hamlelerle günlük politik puanı ciddi biçimde yükseltir; bütçeye ek yük getirir.',
        ppCost: 85,
        effects: [
          { label: '+0,9/g Politik Puan', kind: 'positive' },
          { label: '+12% Diplomasi & İstihbarat', kind: 'positive' },
          { label: '-3,0M/g Dış Operasyon', kind: 'negative' },
          { label: '-3% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          dailyPoliticalPowerFlat: 0.9,
          dailyTreasuryDeltaFlat: -3.0,
          stabilityDelta: -3,
        },
      },
      {
        id: 'for_trade_corridor',
        name: 'Ticaret & Yatırım Diplomasisi',
        stance: 'specialized',
        stanceLabel: 'Ekonomik Odak',
        description:
          'Dış temsilcilikleri ihracat ve doğrudan yabancı yatırım kanallarına yönlendirir.',
        ppCost: 75,
        effects: [
          { label: '+9% Dış Ticaret Geliri', kind: 'positive' },
          { label: '+0,3/g Politik Puan', kind: 'positive' },
          { label: '-4% Askeri Caydırıcılık', kind: 'negative' },
        ],
        modifiers: {
          treasuryIncomePct: 9,
          dailyPoliticalPowerFlat: 0.3,
          militaryOutputPct: -4,
        },
      },
      {
        id: 'for_balanced',
        name: 'Çok Boyutlu Denge Diplomasisi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Müttefiklik ve bölgesel arabuluculuk arasında dengeli diplomatik hat izler.',
        ppCost: 60,
        effects: [
          { label: '+0,4/g Politik Puan', kind: 'positive' },
          { label: '-0,8M/g Dış Operasyon', kind: 'negative' },
        ],
        modifiers: {
          dailyPoliticalPowerFlat: 0.4,
          dailyTreasuryDeltaFlat: -0.8,
        },
      },
    ],
  },
  industry: {
    defaultId: 'ind_balanced',
    policies: [
      {
        id: 'ind_national_tech',
        name: 'Millî Teknoloji & Ar-Ge Atılımı',
        stance: 'aggressive',
        stanceLabel: 'Yüksek Teknoloji',
        description:
          'Teknokent, yarı iletken ve savunma Ar-Ge fonlarını agresif biçimde büyüterek teknoloji üretimini sıçratır.',
        ppCost: 95,
        effects: [
          { label: '+24% Araştırma Hızı', kind: 'positive' },
          { label: '+10% Savunma Sanayii', kind: 'positive' },
          { label: '-9% Hazine Dengesi', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 24,
          militaryOutputPct: 10,
          treasuryIncomePct: -9,
        },
      },
      {
        id: 'ind_heavy_osb',
        name: 'Ağır Sanayi & OSB Seferberliği',
        stance: 'specialized',
        stanceLabel: 'Üretim Hacmi',
        description:
          'Demir-çelik ve organize sanayi bölgelerine öncelik vererek inşaat ve fabrika çıktısını artırır.',
        ppCost: 80,
        effects: [
          { label: '+14% Demir-Çelik Üretimi', kind: 'positive' },
          { label: '+10% Fabrika Hızı', kind: 'positive' },
          { label: '-4% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { steel: 14 },
          civilianSpeedPct: 10,
          stabilityDelta: -4,
        },
      },
      {
        id: 'ind_balanced',
        name: 'Planlı Sanayi Dönüşümü',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'KOBİ desteği ve dengeli Ar-Ge teşvikleriyle sürdürülebilir sanayi büyümesi sağlar.',
        ppCost: 60,
        effects: [
          { label: '+8% Ar-Ge & Sanayi', kind: 'positive' },
          { label: '-1,1M/g Teknoloji Fonu', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 8,
          civilianSpeedPct: 3,
          dailyTreasuryDeltaFlat: -1.1,
        },
      },
    ],
  },
  energy: {
    defaultId: 'en_balanced',
    policies: [
      {
        id: 'en_max_extraction',
        name: 'Tam Kapasite Sondaj & Maden',
        stance: 'aggressive',
        stanceLabel: 'Agresif Çıkarım',
        description:
          'Petrol, doğal gaz ve nadir element sahalarında kesintisiz sondajla hammadde üretimini zirveye taşır.',
        ppCost: 90,
        effects: [
          { label: '+22% Petrol Üretimi', kind: 'positive' },
          { label: '+18% Bor & Nadir Element', kind: 'positive' },
          { label: '-5% İstikrar', kind: 'negative' },
          { label: '-2,4M/g Sondaj Maliyeti', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { oil: 22, rare_earth: 18 },
          stabilityDelta: -5,
          dailyTreasuryDeltaFlat: -2.4,
        },
      },
      {
        id: 'en_green_grid',
        name: 'Nükleer & Yenilenebilir Şebeke',
        stance: 'specialized',
        stanceLabel: 'Enerji Güvenliği',
        description:
          'Uzun vadeli enerji bağımsızlığı ve düşük maliyetli sanayi elektriği için şebekeyi modernize eder.',
        ppCost: 80,
        effects: [
          { label: '+10% Teknoloji Hızı', kind: 'positive' },
          { label: '+6% Bütçe Geliri', kind: 'positive' },
          { label: '-6% Sivil İnşaat Hızı', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 10,
          treasuryIncomePct: 6,
          civilianSpeedPct: -6,
        },
      },
      {
        id: 'en_balanced',
        name: 'Dengeli Enerji Arzı',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Yerli sahalar ve boru hattı gelirleriyle istikrarlı enerji dengesini korur.',
        ppCost: 60,
        effects: [
          { label: '+8% Petrol & Enerji', kind: 'positive' },
          { label: '-1,2M/g Altyapı Maliyeti', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { oil: 8, rare_earth: 6 },
          dailyTreasuryDeltaFlat: -1.2,
        },
      },
    ],
  },
  transport: {
    defaultId: 'trp_balanced',
    policies: [
      {
        id: 'trp_mega_corridor',
        name: 'Mega Koridor & Lojistik Hamlesi',
        stance: 'aggressive',
        stanceLabel: 'Büyük Altyapı',
        description:
          'Hızlı tren, otoyol ve liman projeleriyle beton üretimini ve inşaat hızını ciddi ölçüde büyütür.',
        ppCost: 85,
        effects: [
          { label: '+16% Beton & Altyapı', kind: 'positive' },
          { label: '+12% Fabrika İnşa Hızı', kind: 'positive' },
          { label: '-3,2M/g Altyapı Gideri', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { concrete: 16 },
          civilianSpeedPct: 12,
          dailyTreasuryDeltaFlat: -3.2,
        },
      },
      {
        id: 'trp_military_logistics',
        name: 'Stratejik İkmal & Liman Ağı',
        stance: 'specialized',
        stanceLabel: 'Savunma Lojistiği',
        description:
          'Demiryolu ve liman kapasitesini askeri sevkiyat ve ağır sanayi ikmaline göre optimize eder.',
        ppCost: 75,
        effects: [
          { label: '+10% Askeri Üretim & İkmal', kind: 'positive' },
          { label: '+8% Demir-Çelik Taşıma', kind: 'positive' },
          { label: '-5% Bütçe Geliri', kind: 'negative' },
        ],
        modifiers: {
          militaryOutputPct: 10,
          resourcePct: { steel: 8 },
          treasuryIncomePct: -5,
        },
      },
      {
        id: 'trp_balanced',
        name: 'Dengeli Ulaşım Bakımı',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Mevcut karayolu, demiryolu ve liman ağının verimli bakım ve işletmesini sürdürür.',
        ppCost: 60,
        effects: [
          { label: '+6% Lojistik & Beton', kind: 'positive' },
          { label: '-1,1M/g Ulaşım Yatırımı', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { concrete: 6 },
          civilianSpeedPct: 3,
          dailyTreasuryDeltaFlat: -1.1,
        },
      },
    ],
  },
  environment: {
    defaultId: 'env_balanced',
    policies: [
      {
        id: 'env_urban_surge',
        name: 'Hızlı Kentsel Dönüşüm Seferberliği',
        stance: 'aggressive',
        stanceLabel: 'Deprem & Konut',
        description:
          'Riskli yapı stokunu hızla yenileyerek halk güvenliğini ve inşaat sektörünü canlandırır; bütçeye ek yük getirir.',
        ppCost: 85,
        effects: [
          { label: '+10% İstikrar & Güvenlik', kind: 'positive' },
          { label: '+12% İnşaat Hızı', kind: 'positive' },
          { label: '-3,4M/g Dönüşüm Bütçesi', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 10,
          civilianSpeedPct: 12,
          dailyTreasuryDeltaFlat: -3.4,
        },
      },
      {
        id: 'env_green_deal',
        name: 'Yeşil Mutabakat & Karbon Vergisi',
        stance: 'specialized',
        stanceLabel: 'İklim & Teknoloji',
        description:
          'Sanayi tesislerinde sıfır atık ve yeşil enerji standartlarını zorunlu kılarak Ar-Ge ve ihracat uyumunu yükseltir.',
        ppCost: 75,
        effects: [
          { label: '+10% Teknoloji Hızı', kind: 'positive' },
          { label: '+5% İhracat Geliri', kind: 'positive' },
          { label: '-7% Ağır Sanayi Hızı', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 10,
          treasuryIncomePct: 5,
          civilianSpeedPct: -7,
        },
      },
      {
        id: 'env_balanced',
        name: 'Planlı Şehircilik & Çevre Dengesi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Kentsel yenileme ile çevre standartları arasında sürdürülebilir denge kurar.',
        ppCost: 60,
        effects: [
          { label: '+5% Altyapı & İstikrar', kind: 'positive' },
          { label: '-1,0M/g Dönüşüm Bütçesi', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 5,
          stabilityDelta: 2,
          dailyTreasuryDeltaFlat: -1.0,
        },
      },
    ],
  },
  agriculture: {
    defaultId: 'agr_balanced',
    policies: [
      {
        id: 'agr_export_timber',
        name: 'Yoğun Ormancılık & İhracat Tarımı',
        stance: 'aggressive',
        stanceLabel: 'Üretim & İhracat',
        description:
          'Kereste ve ticari tarım üretimini maksimize ederek kaynak ve bütçe girdisini artırır.',
        ppCost: 70,
        effects: [
          { label: '+22% Kereste Üretimi', kind: 'positive' },
          { label: '+6% İhracat Geliri', kind: 'positive' },
          { label: '-4% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { timber: 22 },
          treasuryIncomePct: 6,
          stabilityDelta: -4,
        },
      },
      {
        id: 'agr_food_security',
        name: 'Stratejik Gıda Stok & Sübvansiyon',
        stance: 'specialized',
        stanceLabel: 'Toplumsal Refah',
        description:
          'Çiftçi destekleri ve uygun fiyatlı gıda arzıyla halk desteğini ve istikrarı yükseltir.',
        ppCost: 70,
        effects: [
          { label: '+7% İstikrar', kind: 'positive' },
          { label: '+6% İnsan Gücü Refahı', kind: 'positive' },
          { label: '-2,5M/g Tarım Desteği', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 7,
          manpowerPct: 6,
          dailyTreasuryDeltaFlat: -2.5,
        },
      },
      {
        id: 'agr_balanced',
        name: 'Planlı Tarım & Orman Dengesi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Sürdürülebilir sulama ve ormancılıkla temel arz güvenliğini korur.',
        ppCost: 60,
        effects: [
          { label: '+8% Kereste & Gıda', kind: 'positive' },
          { label: '-0,7M/g Tarım Desteği', kind: 'negative' },
        ],
        modifiers: {
          resourcePct: { timber: 8 },
          stabilityDelta: 1,
          dailyTreasuryDeltaFlat: -0.7,
        },
      },
    ],
  },
  justice: {
    defaultId: 'jus_balanced',
    policies: [
      {
        id: 'jus_decree',
        name: 'Hızlandırılmış İdari Yetki',
        stance: 'aggressive',
        stanceLabel: 'Hızlı Karar',
        description:
          'Bürokratik onay süreçlerini hızlandırır ve politik puan akışını güçlendirir; hukuki güveni zorlar.',
        ppCost: 75,
        effects: [
          { label: '+0,7/g Politik Puan', kind: 'positive' },
          { label: '+8% Proje & İnşaat Hızı', kind: 'positive' },
          { label: '-5% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          dailyPoliticalPowerFlat: 0.7,
          civilianSpeedPct: 8,
          stabilityDelta: -5,
        },
      },
      {
        id: 'jus_rule_of_law',
        name: 'Kurumsal Hukuk & Yatırım Güvencesi',
        stance: 'specialized',
        stanceLabel: 'Kurumsal Güvence',
        description:
          'Sözleşme güvenliği ve şeffaf yargı reformuyla sermaye girişini ve toplumsal güveni büyütür.',
        ppCost: 85,
        effects: [
          { label: '+7% İstikrar', kind: 'positive' },
          { label: '+6% Bütçe Geliri', kind: 'positive' },
          { label: '-0,3/g Politik Puan', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 7,
          treasuryIncomePct: 6,
          dailyPoliticalPowerFlat: -0.3,
        },
      },
      {
        id: 'jus_balanced',
        name: 'Standart Yargı & Kamu Düzeni',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Mevcut yargı teşkilatı ve denetim mekanizmalarıyla düzenli kamu işleyişini sürdürür.',
        ppCost: 60,
        effects: [
          { label: '+3% Hukuk & İstikrar', kind: 'positive' },
          { label: '-0,6M/g Adliye Gideri', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 3,
          dailyTreasuryDeltaFlat: -0.6,
        },
      },
    ],
  },
  health: {
    defaultId: 'hlth_balanced',
    policies: [
      {
        id: 'hlth_universal',
        name: 'Kapsamlı Halk Sağlığı Seferberliği',
        stance: 'aggressive',
        stanceLabel: 'Tam Kapsam',
        description:
          'Ücretsiz erişim ve yaygın şehir hastaneleriyle nüfus sağlığını ve istikrarı güçlendirir.',
        ppCost: 75,
        effects: [
          { label: '+10% İnsan Gücü', kind: 'positive' },
          { label: '+6% İstikrar', kind: 'positive' },
          { label: '-3,0M/g Sağlık Harcaması', kind: 'negative' },
        ],
        modifiers: {
          manpowerPct: 10,
          stabilityDelta: 6,
          dailyTreasuryDeltaFlat: -3.0,
        },
      },
      {
        id: 'hlth_biotech',
        name: 'Yerli İlaç & Biyoteknoloji Odağı',
        stance: 'specialized',
        stanceLabel: 'Bilim & Tasarruf',
        description:
          'Biyoteknoloji ve yerli tıbbi cihaz yatırımıyla teknoloji puanını artırıp dışa bağımlılığı kısar.',
        ppCost: 80,
        effects: [
          { label: '+12% Araştırma Hızı', kind: 'positive' },
          { label: '+4% Bütçe Tasarrufu', kind: 'positive' },
          { label: '-3% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 12,
          treasuryIncomePct: 4,
          stabilityDelta: -3,
        },
      },
      {
        id: 'hlth_balanced',
        name: 'Koruyucu Hekimlik Dengesi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Birinci basamak sağlık ağı ve hastane kapasitesini dengeli bütçeyle işletir.',
        ppCost: 60,
        effects: [
          { label: '+4% İnsan Gücü Sağlığı', kind: 'positive' },
          { label: '-1,2M/g Sağlık Harcaması', kind: 'negative' },
        ],
        modifiers: {
          manpowerPct: 4,
          stabilityDelta: 1,
          dailyTreasuryDeltaFlat: -1.2,
        },
      },
    ],
  },
  education: {
    defaultId: 'edu_balanced',
    policies: [
      {
        id: 'edu_stem',
        name: 'İleri Bilim & Teknoloji Müfredatı',
        stance: 'aggressive',
        stanceLabel: 'Bilim Atılımı',
        description:
          'Mühendislik, yapay zeka ve üniversite araştırma bütçelerini büyüterek teknoloji üretimini sıçratır.',
        ppCost: 90,
        effects: [
          { label: '+20% Teknoloji Hızı', kind: 'positive' },
          { label: '+0,3/g Politik Puan', kind: 'positive' },
          { label: '-2,8M/g Eğitim Bütçesi', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 20,
          dailyPoliticalPowerFlat: 0.3,
          dailyTreasuryDeltaFlat: -2.8,
        },
      },
      {
        id: 'edu_vocational',
        name: 'Mesleki & Teknik Sanayi Eğitimi',
        stance: 'specialized',
        stanceLabel: 'İşgücü Odağı',
        description:
          'Organize sanayi kolejleriyle sivil ve askeri fabrikalara nitelikli teknisyen kazandırır.',
        ppCost: 70,
        effects: [
          { label: '+10% Sivil Fabrika Hızı', kind: 'positive' },
          { label: '+6% Askeri Üretim', kind: 'positive' },
          { label: '-6% Araştırma Hızı', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 10,
          militaryOutputPct: 6,
          dailyTechPct: -6,
        },
      },
      {
        id: 'edu_balanced',
        name: 'Ulusal Maarif & Dengeli Eğitim',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description:
          'Temel eğitim kalitesi ve mesleki yönlendirmeyi sürdürülebilir bütçeyle dengeler.',
        ppCost: 60,
        effects: [
          { label: '+6% Araştırma Puanı', kind: 'positive' },
          { label: '-1,0M/g Eğitim Bütçesi', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 6,
          dailyTreasuryDeltaFlat: -1.0,
        },
      },
    ],
  },
  culture: {
    defaultId: 'cul_balanced',
    policies: [
      {
        id: 'cul_global_tourism',
        name: 'Küresel Turizm & Marka Seferberliği',
        stance: 'aggressive',
        stanceLabel: 'Döviz & Prestij',
        description:
          'Uluslararası tanıtım ve mega kültür festivalleriyle döviz girişini hızla büyütür; tanıtım harcamalarını yükseltir.',
        ppCost: 70,
        effects: [
          { label: '+10% Turizm & Hazine Geliri', kind: 'positive' },
          { label: '+0,4/g Politik Puan', kind: 'positive' },
          { label: '-2,0M/g Tanıtım Gideri', kind: 'negative' },
        ],
        modifiers: {
          treasuryIncomePct: 10,
          dailyPoliticalPowerFlat: 0.4,
          dailyTreasuryDeltaFlat: -2.0,
        },
      },
      {
        id: 'cul_heritage',
        name: 'Tarihî Miras & Kültürel Diplomasi',
        stance: 'specialized',
        stanceLabel: 'Yumuşak Güç',
        description:
          'Arkeolojik kazı ve restorasyon projeleriyle ulusal kimliği ve yumuşak güç prestijini güçlendirir.',
        ppCost: 65,
        effects: [
          { label: '+5% İstikrar', kind: 'positive' },
          { label: '+0,5/g Politik Puan', kind: 'positive' },
          { label: '-3% Sanayi Odağı', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 5,
          dailyPoliticalPowerFlat: 0.5,
          civilianSpeedPct: -3,
        },
      },
      {
        id: 'cul_balanced',
        name: 'Dengeli Kültür & Turizm Politikası',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Mevcut turizm koridorları ve kültürel miras yönetimini istikrarlı biçimde sürdürür.',
        ppCost: 60,
        effects: [
          { label: '+5% Turizm & Prestij', kind: 'positive' },
          { label: '-0,5M/g Tanıtım Gideri', kind: 'negative' },
        ],
        modifiers: {
          treasuryIncomePct: 4,
          dailyTreasuryDeltaFlat: -0.5,
        },
      },
    ],
  },
  family: {
    defaultId: 'fam_balanced',
    policies: [
      {
        id: 'fam_demography',
        name: 'Güçlü Aile & Demografik Destek',
        stance: 'aggressive',
        stanceLabel: 'Nüfus & Refah',
        description:
          'Genç ailelere doğrudan kredi ve çocuk desteğiyle demografik dinamizmi ve toplumsal istikrarı yükseltir.',
        ppCost: 75,
        effects: [
          { label: '+12% İnsan Gücü Artışı', kind: 'positive' },
          { label: '+7% İstikrar', kind: 'positive' },
          { label: '-3,2M/g Sosyal Destek', kind: 'negative' },
        ],
        modifiers: {
          manpowerPct: 12,
          stabilityDelta: 7,
          dailyTreasuryDeltaFlat: -3.2,
        },
      },
      {
        id: 'fam_workforce',
        name: 'Kreş & İşgücü Katılım Programı',
        stance: 'specialized',
        stanceLabel: 'Üretken Refah',
        description:
          'Yaygın bakım desteğiyle işgücü katılımını ve sivil üretim verimliliğini artırır.',
        ppCost: 65,
        effects: [
          { label: '+8% Sivil Üretim Hızı', kind: 'positive' },
          { label: '+4% Bütçe Geliri', kind: 'positive' },
          { label: '-2% İstikrar Baskısı', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 8,
          treasuryIncomePct: 4,
          stabilityDelta: -2,
        },
      },
      {
        id: 'fam_balanced',
        name: 'Sosyal Koruma & Aile Dengesi',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Temel sosyal yardım ağını ve aile koruma programlarını dengeli bütçeyle yürütür.',
        ppCost: 60,
        effects: [
          { label: '+4% Toplumsal Refah', kind: 'positive' },
          { label: '-0,9M/g Sosyal Yardım', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 3,
          dailyTreasuryDeltaFlat: -0.9,
        },
      },
    ],
  },
  labor: {
    defaultId: 'lab_balanced',
    policies: [
      {
        id: 'lab_industrial_drive',
        name: 'Sanayi İstihdam & Vardiya Teşviki',
        stance: 'aggressive',
        stanceLabel: 'Maksimum Çıktı',
        description:
          'Stratejik fabrikalarda SGK prim teşvikiyle hem sivil hem savunma sanayii verimliliğini hızla büyütür.',
        ppCost: 75,
        effects: [
          { label: '+12% Fabrika Verimliliği', kind: 'positive' },
          { label: '+8% Askeri Üretim', kind: 'positive' },
          { label: '-4% İstikrar', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 12,
          militaryOutputPct: 8,
          stabilityDelta: -4,
        },
      },
      {
        id: 'lab_social_shield',
        name: 'Ücret Güvencesi & İşçi Hakları',
        stance: 'specialized',
        stanceLabel: 'Sosyal Barış',
        description:
          'Güçlü toplu sözleşme ve sosyal güvenlik kalkanıyla çalışma barışını ve istikrarı pekiştirir.',
        ppCost: 70,
        effects: [
          { label: '+8% İstikrar', kind: 'positive' },
          { label: '+0,3/g Politik Puan', kind: 'positive' },
          { label: '-6% Hazine Geliri', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 8,
          dailyPoliticalPowerFlat: 0.3,
          treasuryIncomePct: -6,
        },
      },
      {
        id: 'lab_balanced',
        name: 'Dengeli İşgücü Piyasası',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'İstihdam teşvikleri ile sosyal güvenlik dengesini öngörülebilir çizgide tutar.',
        ppCost: 60,
        effects: [
          { label: '+5% Üretim Verimliliği', kind: 'positive' },
          { label: '-0,8M/g SGK Desteği', kind: 'negative' },
        ],
        modifiers: {
          civilianSpeedPct: 5,
          dailyTreasuryDeltaFlat: -0.8,
        },
      },
    ],
  },
  youth: {
    defaultId: 'yth_balanced',
    policies: [
      {
        id: 'yth_tech_generation',
        name: 'Teknoloji Kuşağı & Girişim Seferberliği',
        stance: 'aggressive',
        stanceLabel: 'İnovasyon & Gençlik',
        description:
          'Genç mühendis takımlarına ve teknoloji atölyelerine agresif fon aktararak araştırma ve insan gücünü yükseltir.',
        ppCost: 75,
        effects: [
          { label: '+14% Teknoloji Hızı', kind: 'positive' },
          { label: '+10% İnsan Gücü Kazanımı', kind: 'positive' },
          { label: '-2,2M/g Gençlik Fonu', kind: 'negative' },
        ],
        modifiers: {
          dailyTechPct: 14,
          manpowerPct: 10,
          dailyTreasuryDeltaFlat: -2.2,
        },
      },
      {
        id: 'yth_sports_discipline',
        name: 'Ulusal Spor & Yurt Altyapısı',
        stance: 'specialized',
        stanceLabel: 'Toplumsal Dinamizm',
        description:
          'Olimpik tesisler ve gençlik merkezleriyle genç nüfus motivasyonunu ve toplumsal istikrarı güçlendirir.',
        ppCost: 65,
        effects: [
          { label: '+7% İstikrar', kind: 'positive' },
          { label: '+6% İnsan Gücü', kind: 'positive' },
          { label: '-4% Bütçe Dengesi', kind: 'negative' },
        ],
        modifiers: {
          stabilityDelta: 7,
          manpowerPct: 6,
          treasuryIncomePct: -4,
        },
      },
      {
        id: 'yth_balanced',
        name: 'Dengeli Gençlik & Spor Programı',
        stance: 'balanced',
        stanceLabel: 'Dengeli',
        description: 'Üniversite yurtları ve spor kulüplerine düzenli destekle dengeli gençlik politikası yürütür.',
        ppCost: 60,
        effects: [
          { label: '+5% İnsan Gücü & Moral', kind: 'positive' },
          { label: '-0,6M/g Gençlik Fonu', kind: 'negative' },
        ],
        modifiers: {
          manpowerPct: 5,
          dailyTreasuryDeltaFlat: -0.6,
        },
      },
    ],
  },
};

/** Authentic Foreign Power Strategic Institutions & Flagship Real-World Projects */
const FOREIGN_PROJECT_OVERRIDES: Record<string, Partial<Record<MinistryKey, InstitutionDef[]>>> = {
  USA: {
    defense: [
      {
        id: 'usa_darpa',
        name: 'DARPA',
        shortName: 'DARPA',
        role: 'İleri Savunma Ar-Ge, Hipersonik & Otonom Harp Sistemleri',
        projects: [
          {
            id: 'proj_usa_replicator',
            name: 'Replicator Otonom Sürü İHA & Siber Harp Ağı',
            description:
              'Binlerce yapay zekâ destekli hava ve deniz otonom aracını tek müşterek harp ağında birleştirir.',
            imageUrl: PROJECT_PHOTOS.muradAesa,
            fallbackTheme: 'tech',
            ppCost: 80,
            treasuryCost: 300,
            durationDays: 40,
            effects: [
              { label: '+16% Otonom Harp Gücü', kind: 'positive' },
              { label: '+8% Teknoloji Hızı', kind: 'positive' },
            ],
            modifiers: { militaryOutputPct: 16, dailyTechPct: 8 },
          },
        ],
      },
      {
        id: 'usa_lockheed',
        name: 'Lockheed Martin & Hava Sistemleri',
        shortName: 'Lockheed',
        role: '6. Nesil Hava Hakimiyeti & F-35 Blok-4 Üretimi',
        projects: [
          {
            id: 'proj_usa_ngad',
            name: 'F-35 Blok-4 & NGAD 6. Nesil Hava Hakimiyeti Programı',
            description:
              'Yeni nesil gizli savaş uçağı ve sadık kanat adamı insansız hava araçlarıyla küresel hava üstünlüğü sağlar.',
            imageUrl: PROJECT_PHOTOS.usaNgad,
            fallbackTheme: 'air',
            ppCost: 115,
            treasuryCost: 680,
            durationDays: 80,
            effects: [
              { label: '+22% Hava Üstünlüğü', kind: 'positive' },
              { label: '-3,0M/g Filo Bakımı', kind: 'negative' },
            ],
            modifiers: { militaryOutputPct: 22, dailyTreasuryDeltaFlat: -3.0 },
          },
        ],
      },
    ],
    treasury: [
      {
        id: 'usa_fed',
        name: 'Federal Reserve (FED)',
        shortName: 'FED',
        role: 'FedNow Anlık Ödeme Altyapısı & Dolar Rezerv Politikası',
        projects: [
          {
            id: 'proj_usa_fednow',
            name: 'FedNow Dijital Takas & Hazine Tahvili Modernizasyonu',
            description:
              'Federal bankacılık ödeme akışlarını anlık hale getirerek finansal istikrarı ve hazine verimliliğini güçlendirir.',
            imageUrl: PROJECT_PHOTOS.usaFed,
            fallbackTheme: 'finance',
            ppCost: 75,
            treasuryCost: 260,
            durationDays: 40,
            effects: [
              { label: '+14% Finans Verimliliği', kind: 'positive' },
              { label: '+5% İstikrar', kind: 'positive' },
            ],
            modifiers: { treasuryIncomePct: 14, stabilityDelta: 5 },
          },
        ],
      },
    ],
    industry: [
      {
        id: 'usa_nasa',
        name: 'NASA & CHIPS Bilim Kurulu',
        shortName: 'NASA',
        role: 'Artemis Ay Programı & Yerli Yarı İletken Üretimi',
        projects: [
          {
            id: 'proj_usa_artemis',
            name: 'Artemis Ay Üssü ve Derin Uzay Fırlatma Programı',
            description:
              'Ay yörüngesinde kalıcı Gateway istasyonu kurarak uzay teknolojisi ve küresel prestiji zirveye taşır.',
            imageUrl: PROJECT_PHOTOS.usaArtemis,
            fallbackTheme: 'space',
            ppCost: 90,
            treasuryCost: 420,
            durationDays: 55,
            effects: [
              { label: '+14% Teknoloji & Uzay', kind: 'positive' },
              { label: '+1,0/g Politik Puan', kind: 'positive' },
            ],
            modifiers: { dailyTechPct: 14, dailyPoliticalPowerFlat: 1.0 },
          },
          {
            id: 'proj_usa_chips',
            name: 'CHIPS Act İleri Düğüm Yarı İletken Fabrikaları',
            description:
              '2nm çip üretim tesisleriyle yapay zekâ donanım tedarik zincirini ülke içine taşır.',
            imageUrl: PROJECT_PHOTOS.usaChips,
            fallbackTheme: 'tech',
            ppCost: 75,
            treasuryCost: 340,
            durationDays: 45,
            effects: [{ label: '+16% Teknoloji Hızı', kind: 'positive' }],
            modifiers: { dailyTechPct: 16 },
          },
        ],
      },
    ],
    interior: [
      {
        id: 'usa_fbi',
        name: 'FBI & CISA Siber Güvenlik',
        shortName: 'FBI',
        role: 'Federal İç Güvenlik & Ulusal Siber Altyapı Savunması',
        projects: [
          {
            id: 'proj_usa_cisa',
            name: 'CISA Kritik Altyapı Siber Savunma Ağı',
            description:
              'Enerji, finans ve federal sistemleri yapay zekâ tabanlı siber kalkanla koruma altına alır.',
            imageUrl: PROJECT_PHOTOS.egmCyber,
            fallbackTheme: 'security',
            ppCost: 65,
            treasuryCost: 190,
            durationDays: 35,
            effects: [{ label: '+10% İç Güvenlik & İstikrar', kind: 'positive' }],
            modifiers: { stabilityDelta: 10 },
          },
        ],
      },
    ],
  },
  DEU: {
    defense: [
      {
        id: 'deu_rheinmetall',
        name: 'Rheinmetall & Hensoldt',
        shortName: 'Rheinmetall',
        role: 'Leopard 2A8 Zırhlı Üretimi & Avrupa Hava Savunma Kalkanı',
        projects: [
          {
            id: 'proj_deu_leopard',
            name: 'Leopard 2A8 & Sky Shield Hava Savunma Modernizasyonu',
            description:
              'Yeni nesil aktif koruma sistemli tanklar ve çok katmanlı Avrupa hava savunma bataryalarını devreye alır.',
            imageUrl: PROJECT_PHOTOS.deuLeopard,
            fallbackTheme: 'armor',
            ppCost: 85,
            treasuryCost: 360,
            durationDays: 45,
            effects: [{ label: '+18% Zırhlı & Hava Savunma', kind: 'positive' }],
            modifiers: { militaryOutputPct: 18 },
          },
        ],
      },
    ],
    treasury: [
      {
        id: 'deu_bundesbank',
        name: 'Deutsche Bundesbank',
        shortName: 'Bundesbank',
        role: 'Avro Finansal İstikrarı & Sanayi Yatırım Fonu',
        projects: [
          {
            id: 'proj_deu_fund',
            name: 'Sanayi Dönüşüm ve İhracat Kredi Garanti Fonu',
            description:
              'Alman sanayi devlerine düşük maliyetli sermaye sağlayarak bütçe ve üretim dengesini güçlendirir.',
            imageUrl: PROJECT_PHOTOS.tcmbGold,
            fallbackTheme: 'finance',
            ppCost: 70,
            treasuryCost: 240,
            durationDays: 40,
            effects: [{ label: '+14% Sanayi & Vergi Geliri', kind: 'positive' }],
            modifiers: { treasuryIncomePct: 14 },
          },
        ],
      },
    ],
    transport: [
      {
        id: 'deu_db',
        name: 'Deutsche Bahn (DB)',
        shortName: 'DB',
        role: 'ICE Hızlı Demiryolu & Avrupa Lojistik Omurgası',
        projects: [
          {
            id: 'proj_deu_ice',
            name: 'Deutschlandtakt ICE-4 Yüksek Hızlı Demiryolu Modernizasyonu',
            description:
              'Ana demiryolu koridorlarını dijital sinyalizasyonla yenileyerek sanayi lojistiğini hızlandırır.',
            imageUrl: PROJECT_PHOTOS.deuRail,
            fallbackTheme: 'rail',
            ppCost: 70,
            treasuryCost: 320,
            durationDays: 45,
            effects: [{ label: '+14% Ticaret & Lojistik', kind: 'positive' }],
            modifiers: { treasuryIncomePct: 10, civilianSpeedPct: 10 },
          },
        ],
      },
    ],
  },
  CHN: {
    defense: [
      {
        id: 'chn_avic',
        name: 'AVIC Havacılık',
        shortName: 'AVIC',
        role: '5. Nesil J-20 & İnsansız Hava Üstünlüğü Sistemleri',
        projects: [
          {
            id: 'proj_chn_j20',
            name: 'J-20A Yerli Motorlu Seri Üretim ve Sensör Füzyonu',
            description:
              'Uzun menzilli hayalet savaş uçağı üretimini tam yerli turbofan motorlarla ölçeklendirir.',
            imageUrl: PROJECT_PHOTOS.chnJ20,
            fallbackTheme: 'air',
            ppCost: 100,
            treasuryCost: 520,
            durationDays: 65,
            effects: [{ label: '+20% Hava Üstünlüğü', kind: 'positive' }],
            modifiers: { militaryOutputPct: 20, dailyTechPct: 6 },
          },
        ],
      },
    ],
    industry: [
      {
        id: 'chn_cnsa',
        name: 'CNSA (Çin Ulusal Uzay İdaresi)',
        shortName: 'CNSA',
        role: 'Tiangong Uzay İstasyonu & Ay Araştırma Programı',
        projects: [
          {
            id: 'proj_chn_space',
            name: 'Tiangong Yörünge İstasyonu Genişletme ve Ay Görevi',
            description:
              'Yörünge bilim modülleri ve ağır fırlatma roketleriyle ileri teknoloji liderliğini güçlendirir.',
            imageUrl: PROJECT_PHOTOS.chnSpace,
            fallbackTheme: 'space',
            ppCost: 85,
            treasuryCost: 360,
            durationDays: 50,
            effects: [{ label: '+16% Teknoloji & Prestij', kind: 'positive' }],
            modifiers: { dailyTechPct: 16, dailyPoliticalPowerFlat: 0.6 },
          },
        ],
      },
    ],
  },
  RUS: {
    defense: [
      {
        id: 'rus_uac',
        name: 'UAC & Almaz-Antey',
        shortName: 'UAC',
        role: 'Su-57 Savaş Uçağı & Uzun Menzilli Hava Savunma',
        projects: [
          {
            id: 'proj_rus_su57',
            name: 'Su-57 Seri Üretim ve S-500 Entegre Hava Savunma',
            description:
              '5. nesil hava üstünlüğü platformları ve yüksek irtifa füze savunma bataryalarını modernize eder.',
            imageUrl: PROJECT_PHOTOS.rusSu57,
            fallbackTheme: 'air',
            ppCost: 95,
            treasuryCost: 420,
            durationDays: 60,
            effects: [{ label: '+18% Hava & Füze Gücü', kind: 'positive' }],
            modifiers: { militaryOutputPct: 18 },
          },
        ],
      },
    ],
    energy: [
      {
        id: 'rus_gazprom',
        name: 'Gazprom & Rosatom',
        shortName: 'Gazprom',
        role: 'Arktik LNG Terminalleri & Enerji İhracat Koridorları',
        projects: [
          {
            id: 'proj_rus_lng',
            name: 'Arktik LNG & Sibirya Enerji İhracat Hattı Faz-2',
            description:
              'Kuzey deniz rotası ve Asya boru hatlarıyla günlük petrol/gaz üretimini ve enerji gelirini artırır.',
            imageUrl: PROJECT_PHOTOS.rusEnergy,
            fallbackTheme: 'energy',
            ppCost: 80,
            treasuryCost: 340,
            durationDays: 45,
            effects: [
              { label: '+35/gün Petrol & Gaz', kind: 'positive' },
              { label: '+$20M/gün Enerji Geliri', kind: 'positive' },
            ],
            modifiers: { resourceFlat: { oil: 35 }, dailyTreasuryDeltaFlat: 20 },
          },
        ],
      },
    ],
  },
  FRA: {
    defense: [
      {
        id: 'fra_dassault',
        name: 'Dassault Aviation & Thales',
        shortName: 'Dassault',
        role: 'Rafale F5 Modernizasyonu & Elektronik Harp',
        projects: [
          {
            id: 'proj_fra_rafale',
            name: 'Rafale F5 Standart Modernizasyonu ve FCAS Ar-Ge',
            description:
              'Gelişmiş AESA radar ve yeni nesil hava-hava füzeleriyle stratejik hava kuvveti kapasitesini yükseltir.',
            imageUrl: PROJECT_PHOTOS.fraRafale,
            fallbackTheme: 'air',
            ppCost: 85,
            treasuryCost: 340,
            durationDays: 50,
            effects: [{ label: '+18% Hava Üstünlüğü', kind: 'positive' }],
            modifiers: { militaryOutputPct: 18, dailyTechPct: 5 },
          },
        ],
      },
    ],
  },
  GBR: {
    defense: [
      {
        id: 'gbr_bae',
        name: 'BAE Systems & Kraliyet Donanması',
        shortName: 'BAE',
        role: 'GCAP Tempest Savaş Uçağı & Donanma Görev Grubu',
        projects: [
          {
            id: 'proj_gbr_navy',
            name: 'GCAP Tempest & Uçak Gemisi Görev Grubu Modernizasyonu',
            description:
              'Deniz havacılığı ve 6. nesil savaş uçağı programıyla okyanus ötesi güç projeksiyonunu artırır.',
            imageUrl: PROJECT_PHOTOS.gbrCarrier,
            fallbackTheme: 'air',
            ppCost: 90,
            treasuryCost: 390,
            durationDays: 55,
            effects: [{ label: '+18% Deniz & Hava Gücü', kind: 'positive' }],
            modifiers: { militaryOutputPct: 18, dailyTechPct: 6 },
          },
        ],
      },
    ],
  },
};

const MINISTRY_META: Record<
  MinistryKey,
  {
    title: string;
    shortTitle: string;
    accentColor: string;
    turMinisterId: string;
    fallbackCategory: CabinetMinisterData['category'];
  }
> = {
  defense: {
    title: 'Millî Savunma Bakanlığı',
    shortTitle: 'Millî Savunma',
    accentColor: '#F87171',
    turMinisterId: 'tur_defense',
    fallbackCategory: 'defense',
  },
  treasury: {
    title: 'Hazine ve Maliye Bakanlığı',
    shortTitle: 'Hazine & Maliye',
    accentColor: '#FBBF24',
    turMinisterId: 'tur_treasury',
    fallbackCategory: 'economy',
  },
  interior: {
    title: 'İçişleri Bakanlığı',
    shortTitle: 'İçişleri',
    accentColor: '#34D399',
    turMinisterId: 'tur_interior',
    fallbackCategory: 'interior',
  },
  foreign: {
    title: 'Dışişleri Bakanlığı',
    shortTitle: 'Dışişleri',
    accentColor: '#C084FC',
    turMinisterId: 'tur_foreign',
    fallbackCategory: 'foreign',
  },
  industry: {
    title: 'Sanayi ve Teknoloji Bakanlığı',
    shortTitle: 'Sanayi & Teknoloji',
    accentColor: '#22D3EE',
    turMinisterId: 'tur_industry',
    fallbackCategory: 'industry',
  },
  energy: {
    title: 'Enerji ve Tabii Kaynaklar Bakanlığı',
    shortTitle: 'Enerji & Kaynak',
    accentColor: '#FB923C',
    turMinisterId: 'tur_energy',
    fallbackCategory: 'industry',
  },
  transport: {
    title: 'Ulaştırma ve Altyapı Bakanlığı',
    shortTitle: 'Ulaştırma & Altyapı',
    accentColor: '#60A5FA',
    turMinisterId: 'tur_transport',
    fallbackCategory: 'industry',
  },
  environment: {
    title: 'Çevre, Şehircilik ve İklim Değişikliği Bakanlığı',
    shortTitle: 'Çevre & Şehircilik',
    accentColor: '#22C55E',
    turMinisterId: 'tur_environment',
    fallbackCategory: 'industry',
  },
  agriculture: {
    title: 'Tarım ve Orman Bakanlığı',
    shortTitle: 'Tarım & Orman',
    accentColor: '#4ADE80',
    turMinisterId: 'tur_agriculture',
    fallbackCategory: 'social',
  },
  justice: {
    title: 'Adalet Bakanlığı',
    shortTitle: 'Adalet',
    accentColor: '#94A3B8',
    turMinisterId: 'tur_justice',
    fallbackCategory: 'justice',
  },
  health: {
    title: 'Sağlık Bakanlığı',
    shortTitle: 'Sağlık',
    accentColor: '#F472B6',
    turMinisterId: 'tur_health',
    fallbackCategory: 'social',
  },
  education: {
    title: 'Millî Eğitim Bakanlığı',
    shortTitle: 'Millî Eğitim',
    accentColor: '#38BDF8',
    turMinisterId: 'tur_education',
    fallbackCategory: 'social',
  },
  culture: {
    title: 'Kültür ve Turizm Bakanlığı',
    shortTitle: 'Kültür & Turizm',
    accentColor: '#F59E0B',
    turMinisterId: 'tur_culture',
    fallbackCategory: 'social',
  },
  family: {
    title: 'Aile ve Sosyal Hizmetler Bakanlığı',
    shortTitle: 'Aile & Sosyal',
    accentColor: '#FB7185',
    turMinisterId: 'tur_family',
    fallbackCategory: 'social',
  },
  labor: {
    title: 'Çalışma ve Sosyal Güvenlik Bakanlığı',
    shortTitle: 'Çalışma & SGK',
    accentColor: '#818CF8',
    turMinisterId: 'tur_labor',
    fallbackCategory: 'social',
  },
  youth: {
    title: 'Gençlik ve Spor Bakanlığı',
    shortTitle: 'Gençlik & Spor',
    accentColor: '#2DD4BF',
    turMinisterId: 'tur_youth',
    fallbackCategory: 'social',
  },
};

function buildLocalizedProjectsForCountry(country: CountryData, key: MinistryKey): InstitutionDef[] {
  if (country.id === 'TUR') {
    return TUR_INSTITUTIONS[key];
  }

  const majorInst = getMajorCountryMinistryInstitutions(country, key);
  if (majorInst && majorInst.length > 0) {
    return majorInst;
  }

  const customOverride = FOREIGN_PROJECT_OVERRIDES[country.id]?.[key];
  if (customOverride && customOverride.length > 0) {
    return customOverride;
  }

  // Dynamic authentic national agency & strategic project cards for any other world country
  const cSlug = country.id.toLowerCase();
  const cName = country.name;

  const genericByMinistry: Record<MinistryKey, InstitutionDef[]> = {
    defense: [
      {
        id: `${cSlug}_def_agency`,
        name: `${cName} Savunma Sanayii ve Havacılık Kurumu`,
        shortName: 'Savunma Kur.',
        role: 'Hava Savunma, İHA Sistemleri & Müşterek Ordu Modernizasyonu',
        projects: [
          {
            id: `${cSlug}_proj_air_shield`,
            name: `${cName} Çok Katmanlı Hava Savunma Ağı`,
            description: `Radar ve karadan havaya füze bataryalarını ulusal komuta merkezinde birleştirerek hava sahası güvenliğini artırır.`,
            imageUrl: PROJECT_PHOTOS.celikKubbe,
            fallbackTheme: 'missile',
            ppCost: 75,
            treasuryCost: 240,
            durationDays: 40,
            effects: [{ label: '+15% Hava Savunma', kind: 'positive' }],
            modifiers: { militaryOutputPct: 15, stabilityDelta: 2 },
          },
          {
            id: `${cSlug}_proj_uav_fleet`,
            name: `${cName} Taktik İHA ve Zırhlı Modernizasyon Programı`,
            description: `Keşif-taarruz insansız hava araçları ve modern topçu ateş kontrol sistemlerini envantere alır.`,
            imageUrl: PROJECT_PHOTOS.jandarmaUav,
            fallbackTheme: 'air',
            ppCost: 65,
            treasuryCost: 190,
            durationDays: 35,
            effects: [{ label: '+12% Ordu Gücü', kind: 'positive' }],
            modifiers: { militaryOutputPct: 12 },
          },
        ],
      },
    ],
    treasury: [
      {
        id: `${cSlug}_central_bank`,
        name: `${cName} Merkez Bankası`,
        shortName: 'Merkez Bankası',
        role: 'Dijital Ödeme Altyapısı & Ulusal Rezerv Yönetimi',
        projects: [
          {
            id: `${cSlug}_proj_cbdc`,
            name: `${cName} Dijital Ödeme Ağı ve Rezerv Güçlendirme`,
            description: `Anlık dijital ödeme altyapısı ve altın/döviz rezerv disipliniyle bütçe gelirlerini kalıcı olarak büyütür.`,
            imageUrl: PROJECT_PHOTOS.tcmbGold,
            fallbackTheme: 'finance',
            ppCost: 70,
            treasuryCost: 220,
            durationDays: 40,
            effects: [
              { label: '+12% Finans Verimliliği', kind: 'positive' },
              { label: '+4% İstikrar', kind: 'positive' },
            ],
            modifiers: { treasuryIncomePct: 12, stabilityDelta: 4 },
          },
        ],
      },
    ],
    interior: [
      {
        id: `${cSlug}_interior_sec`,
        name: `${cName} Ulusal Güvenlik ve Siber Koruma İdaresi`,
        shortName: 'Ulusal Güvenlik',
        role: 'Kent Güvenlik Ağı & Kritik Altyapı Siber Savunması',
        projects: [
          {
            id: `${cSlug}_proj_smart_sec`,
            name: `${cName} Akıllı Kent Güvenliği ve Siber Kalkan`,
            description: `Büyükşehir güvenlik merkezleri ve 7/24 ulusal siber savunma ağıyla kamu düzenini pekiştirir.`,
            imageUrl: PROJECT_PHOTOS.egmCyber,
            fallbackTheme: 'security',
            ppCost: 60,
            treasuryCost: 160,
            durationDays: 30,
            effects: [{ label: '+10% İç Güvenlik & İstikrar', kind: 'positive' }],
            modifiers: { stabilityDelta: 10 },
          },
        ],
      },
    ],
    foreign: [
      {
        id: `${cSlug}_foreign_aid`,
        name: `${cName} Uluslararası Kalkınma ve Diplomasi Ajansı`,
        shortName: 'Diplomasi Aj.',
        role: 'Bölgesel Ticaret Koridorları & Kamu Diplomasisi',
        projects: [
          {
            id: `${cSlug}_proj_diplomacy`,
            name: `${cName} Bölgesel Stratejik Ortaklık ve Ticaret Ağı`,
            description: `Komşu pazarlarla gümrük ve yatırım anlaşmaları kurarak diplomatik nüfuzu ve politik puanı artırır.`,
            imageUrl: PROJECT_PHOTOS.ytbDiplomacy,
            fallbackTheme: 'diplomacy',
            ppCost: 60,
            treasuryCost: 170,
            durationDays: 35,
            effects: [
              { label: '+1,5/g Politik Puan', kind: 'positive' },
              { label: '+5% İhracat Geliri', kind: 'positive' },
            ],
            modifiers: { dailyPoliticalPowerFlat: 1.5, treasuryIncomePct: 5 },
          },
        ],
      },
    ],
    industry: [
      {
        id: `${cSlug}_science_inst`,
        name: `${cName} Ulusal Bilim ve Teknoloji Enstitüsü`,
        shortName: 'Bilim Enst.',
        role: 'Yarı İletkenler, Yapay Zekâ & Uzay Araştırmaları',
        projects: [
          {
            id: `${cSlug}_proj_semicon`,
            name: `${cName} Yarı İletken ve Yapay Zekâ Araştırma Merkezi`,
            description: `Ulusal çip tasarım ve süper bilgisayar altyapısıyla teknolojik dönüşümü hızlandırır.`,
            imageUrl: PROJECT_PHOTOS.tubitakChip,
            fallbackTheme: 'tech',
            ppCost: 75,
            treasuryCost: 250,
            durationDays: 45,
            effects: [{ label: '+15% Teknoloji Hızı', kind: 'positive' }],
            modifiers: { dailyTechPct: 15 },
          },
        ],
      },
    ],
    energy: [
      {
        id: `${cSlug}_energy_corp`,
        name: `${cName} Ulusal Enerji ve Maden Kurumu`,
        shortName: 'Ulusal Enerji',
        role: 'Yerli Enerji Sahaları & Kritik Mineral İşleme',
        projects: [
          {
            id: `${cSlug}_proj_energy_grid`,
            name: `${cName} Stratejik Enerji Sahaları ve İletim Hattı`,
            description: `Yeni üretim sahaları ve enerji depolama altyapısıyla yerli petrol ve nadir element çıktısını büyütür.`,
            imageUrl: PROJECT_PHOTOS.tpaoGabar,
            fallbackTheme: 'energy',
            ppCost: 70,
            treasuryCost: 260,
            durationDays: 40,
            effects: [
              { label: '+25/gün Petrol Üretimi', kind: 'positive' },
              { label: '+$12M/gün Enerji Tasarrufu', kind: 'positive' },
            ],
            modifiers: { resourceFlat: { oil: 25 }, dailyTreasuryDeltaFlat: 12 },
          },
        ],
      },
    ],
    transport: [
      {
        id: `${cSlug}_rail_corp`,
        name: `${cName} Ulusal Demiryolları ve Limanlar İdaresi`,
        shortName: 'Demiryolları',
        role: 'Hızlı Tren Koridorları & Otoyol Lojistiği',
        projects: [
          {
            id: `${cSlug}_proj_rail_corridor`,
            name: `${cName} Yüksek Hızlı Demiryolu ve Liman Bağlantısı`,
            description: `Başlıca sanayi bölgelerini limanlara hızlı demiryoluyla bağlayarak ticaret ve inşaat hızını artırır.`,
            imageUrl: PROJECT_PHOTOS.tcddYht,
            fallbackTheme: 'rail',
            ppCost: 70,
            treasuryCost: 290,
            durationDays: 45,
            effects: [
              { label: '+12% Ticaret & Lojistik', kind: 'positive' },
              { label: '+12/gün Beton Hızı', kind: 'positive' },
            ],
            modifiers: { treasuryIncomePct: 12, resourceFlat: { concrete: 12 } },
          },
        ],
      },
    ],
    environment: [
      {
        id: `${cSlug}_urban_dev`,
        name: `${cName} Kentsel Dönüşüm ve Yeşil Şehir Ajansı`,
        shortName: 'Şehircilik',
        role: 'Modern Konut & Yenilenebilir Sanayi Dönüşümü',
        projects: [
          {
            id: `${cSlug}_proj_green_cities`,
            name: `${cName} Modern Konut ve Yeşil Enerji Şehirleri`,
            description: `Dayanıklı konut alanları ve temiz enerji yatırımlarıyla toplumsal refahı ve istikrarı yükseltir.`,
            imageUrl: PROJECT_PHOTOS.tokiGreen,
            fallbackTheme: 'nature',
            ppCost: 55,
            treasuryCost: 200,
            durationDays: 35,
            effects: [{ label: '+10% İstikrar & Halk Refahı', kind: 'positive' }],
            modifiers: { stabilityDelta: 10 },
          },
        ],
      },
    ],
    agriculture: [
      {
        id: `${cSlug}_agri_board`,
        name: `${cName} Tarım, Sulama ve Ormancılık İdaresi`,
        shortName: 'Tarım & Orman',
        role: 'Modern Sulama & Sürdürülebilir Ormancılık',
        projects: [
          {
            id: `${cSlug}_proj_agri_irrig`,
            name: `${cName} Kapalı Sulama ve Kereste Üretim Programı`,
            description: `Modern tarımsal sulama ve endüstriyel ormancılıkla gıda güvencesi ve kereste arzını büyütür.`,
            imageUrl: PROJECT_PHOTOS.tmoGap,
            fallbackTheme: 'nature',
            ppCost: 60,
            treasuryCost: 210,
            durationDays: 40,
            effects: [
              { label: '+25/gün Kereste Üretimi', kind: 'positive' },
              { label: '+10% Gıda Güvencesi', kind: 'positive' },
            ],
            modifiers: { resourceFlat: { timber: 25 }, manpowerPct: 10 },
          },
        ],
      },
    ],
    justice: [
      {
        id: `${cSlug}_justice_net`,
        name: `${cName} Dijital Yargı ve Hukuk Enstitüsü`,
        shortName: 'Dijital Yargı',
        role: 'e-Adalet & Bürokrasi Hızlandırma',
        projects: [
          {
            id: `${cSlug}_proj_ejustice`,
            name: `${cName} Yapay Zekâ Destekli e-Yargı Altyapısı`,
            description: `Dijital dava takibi ve şeffaf denetim sistemiyle kamu verimliliğini ve hukuki istikrarı güçlendirir.`,
            imageUrl: PROJECT_PHOTOS.uyapJustice,
            fallbackTheme: 'justice',
            ppCost: 55,
            treasuryCost: 130,
            durationDays: 30,
            effects: [
              { label: '+10% Bürokrasi Verimliliği', kind: 'positive' },
              { label: '+5% İstikrar', kind: 'positive' },
            ],
            modifiers: { dailyPoliticalPowerFlat: 0.5, stabilityDelta: 5 },
          },
        ],
      },
    ],
    health: [
      {
        id: `${cSlug}_health_inst`,
        name: `${cName} Ulusal Sağlık ve Biyoteknoloji Enstitüsü`,
        shortName: 'Sağlık Enst.',
        role: 'Biyoteknoloji, Aşı & Modern Hastane Ağı',
        projects: [
          {
            id: `${cSlug}_proj_biomed`,
            name: `${cName} Ulusal Biyoteknoloji ve Dijital Hastane Ağı`,
            description: `Yerli ilaç üretimi ve modern sağlık kampüsleriyle nüfus sağlığını ve araştırma gücünü büyütür.`,
            imageUrl: PROJECT_PHOTOS.tusebVaccine,
            fallbackTheme: 'health',
            ppCost: 65,
            treasuryCost: 220,
            durationDays: 40,
            effects: [
              { label: '+12% Nüfus Büyüme Hızı', kind: 'positive' },
              { label: '+5% Teknoloji', kind: 'positive' },
            ],
            modifiers: { manpowerPct: 12, dailyTechPct: 5 },
          },
        ],
      },
    ],
    education: [
      {
        id: `${cSlug}_edu_board`,
        name: `${cName} Mesleki ve Dijital Eğitim Kurumu`,
        shortName: 'Eğitim Kur.',
        role: 'STEM Müfredatı & Sanayi Meslek Okulları',
        projects: [
          {
            id: `${cSlug}_proj_stem_schools`,
            name: `${cName} Teknik Liseler ve Yapay Zekâ Sınıfları`,
            description: `Genç kuşaklara kodlama, robotik ve mühendislik eğitimi vererek üretim ve araştırma hızını yükseltir.`,
            imageUrl: PROJECT_PHOTOS.mebFatih,
            fallbackTheme: 'education',
            ppCost: 55,
            treasuryCost: 160,
            durationDays: 35,
            effects: [
              { label: '+12% Araştırma Hızı', kind: 'positive' },
              { label: '+8% Fabrika Verimliliği', kind: 'positive' },
            ],
            modifiers: { dailyTechPct: 12, civilianSpeedPct: 8 },
          },
        ],
      },
    ],
    culture: [
      {
        id: `${cSlug}_tourism_board`,
        name: `${cName} Ulusal Turizm ve Kültür Ajansı`,
        shortName: 'Turizm Aj.',
        role: 'Küresel Kültür Rotaları & Turizm Geliri',
        projects: [
          {
            id: `${cSlug}_proj_culture_fest`,
            name: `${cName} Ulusal Miras ve Küresel Turizm Kampanyası`,
            description: `Tarihî miras alanlarını uluslararası turizme açarak günlük döviz geliri ve yumuşak güç prestiji üretir.`,
            imageUrl: PROJECT_PHOTOS.tgaGobeklitepe,
            fallbackTheme: 'culture',
            ppCost: 50,
            treasuryCost: 150,
            durationDays: 30,
            effects: [
              { label: '+$16M/gün Turizm Geliri', kind: 'positive' },
              { label: '+5 Prestij', kind: 'positive' },
            ],
            modifiers: { dailyTreasuryDeltaFlat: 16, dailyPoliticalPowerFlat: 0.3 },
          },
        ],
      },
    ],
    family: [
      {
        id: `${cSlug}_family_fund`,
        name: `${cName} Aile ve Demografi Fonu`,
        shortName: 'Aile Fonu',
        role: 'Genç Aile Teşvikleri & Sosyal Koruma',
        projects: [
          {
            id: `${cSlug}_proj_family_pkg`,
            name: `${cName} Genç Aile ve Nüfus Destek Programı`,
            description: `Doğrudan aile kredisi ve sosyal destekle demografik büyümeyi ve insan gücü havuzunu güçlendirir.`,
            imageUrl: PROJECT_PHOTOS.familySupport,
            fallbackTheme: 'urban',
            ppCost: 55,
            treasuryCost: 190,
            durationDays: 30,
            effects: [
              { label: '+14% Nüfus Artış Hızı', kind: 'positive' },
              { label: '-$9M/gün Hazine Gideri', kind: 'negative' },
            ],
            modifiers: { manpowerPct: 14, stabilityDelta: 3, dailyTreasuryDeltaFlat: -9 },
          },
        ],
      },
    ],
    labor: [
      {
        id: `${cSlug}_labor_agency`,
        name: `${cName} İstihdam ve Sosyal Güvenlik Kurumu`,
        shortName: 'İstihdam Kur.',
        role: 'Nitelikli İş Gücü & Sanayi Verimliliği',
        projects: [
          {
            id: `${cSlug}_proj_workforce`,
            name: `${cName} Nitelikli İş Gücü ve Sanayi İstihdam Paketi`,
            description: `İleri imalat sektörlerinde iş gücü eğitimi ve prim desteğiyle fabrika verimliliğini artırır.`,
            imageUrl: PROJECT_PHOTOS.laborIndustry,
            fallbackTheme: 'tech',
            ppCost: 55,
            treasuryCost: 140,
            durationDays: 30,
            effects: [{ label: '+12% Fabrika Verimliliği', kind: 'positive' }],
            modifiers: { civilianSpeedPct: 12 },
          },
        ],
      },
    ],
    youth: [
      {
        id: `${cSlug}_youth_tech`,
        name: `${cName} Gençlik Teknoloji ve Spor Akademisi`,
        shortName: 'Gençlik Akd.',
        role: 'Genç Mühendis Takımları & Ulusal Teknoloji Yarışmaları',
        projects: [
          {
            id: `${cSlug}_proj_youth_fest`,
            name: `${cName} Ulusal Gençlik Teknoloji Festivali ve Kampları`,
            description: `Genç inovasyon takımlarını destekleyerek insan gücü kazanımını ve teknoloji hızını büyütür.`,
            imageUrl: PROJECT_PHOTOS.youthTeknofest,
            fallbackTheme: 'air',
            ppCost: 50,
            treasuryCost: 130,
            durationDays: 30,
            effects: [
              { label: '+12% İnsan Gücü Kazanımı', kind: 'positive' },
              { label: '+6% Teknoloji', kind: 'positive' },
            ],
            modifiers: { manpowerPct: 12, dailyTechPct: 6 },
          },
        ],
      },
    ],
  };

  return genericByMinistry[key];
}

/**
 * Builds the full 16-Ministry definition catalog dynamically for any selected country,
 * syncing minister names & portraits 1-to-1 with GovernanceProfile (2026 Turkey & global cabinets).
 */
export function getCountryMinistries(country: CountryData): MinistryDefinition[] {
  const gov = getGovernanceProfile(country);
  const cabinet = gov.cabinet;

  return MINISTRY_ORDER.map((key) => {
    const meta = MINISTRY_META[key];
    const policyBundle = MINISTRY_POLICIES[key];

    let matchedMinister: CabinetMinisterData | undefined;
    if (country.id === 'TUR') {
      matchedMinister = cabinet.find((m) => m.id === meta.turMinisterId);
    } else {
      matchedMinister =
        cabinet.find((m) => m.id.endsWith(`_${key}`)) ??
        cabinet.find((m) => m.category === meta.fallbackCategory);
    }

    const ministerId =
      country.id === 'TUR'
        ? meta.turMinisterId
        : matchedMinister?.id ?? `${country.id.toLowerCase()}_${key}`;

    return {
      key,
      ministerId,
      title: meta.title,
      shortTitle: meta.shortTitle,
      ministerName: matchedMinister?.name ?? `${country.name} ${meta.shortTitle} Bakanı`,
      portraitUrl: matchedMinister?.portraitUrl,
      accentColor: meta.accentColor,
      defaultPolicyId: policyBundle.defaultId,
      policies: policyBundle.policies,
      institutions: buildLocalizedProjectsForCountry(country, key),
    };
  });
}
