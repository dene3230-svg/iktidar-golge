import type { CountryData, StrategicResourceId } from '../types/game';
import { getGovernanceProfile, type CabinetMinisterData, type MinisterEffect } from './governanceData';

export type MinistryKey =
  | 'defense'
  | 'interior'
  | 'foreign'
  | 'treasury'
  | 'industry'
  | 'energy'
  | 'justice'
  | 'transport'
  | 'agriculture'
  | 'health'
  | 'education';

export type PolicyStanceKind = 'aggressive' | 'specialized' | 'balanced';

/** Quantitative modifiers applied live to EconomyStore & HUD */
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

export interface InstitutionDef {
  id: string;
  name: string;
  shortName: string;
  role: string;
  /** Per-level bonus label template (scales from level 1 -> 5) */
  perLevelPositiveLabel: (level: number) => string;
  /** Ongoing daily upkeep label per level above 1 */
  perLevelCostLabel: (level: number) => string;
  /** Incremental modifiers granted per level above 1 (i.e. level - 1 times this) */
  perLevelModifiers: ModifierPayload;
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

/** Strict escalating costs from Level 1->2, 2->3, 3->4, 4->5 */
export interface InstitutionUpgradeTier {
  fromLevel: number;
  toLevel: number;
  ppCost: number;
  treasuryCost: number;
  durationDays: number;
}

export const POLICY_COOLDOWN_DAYS = 30;
export const MAX_INSTITUTION_LEVEL = 5;

export const INSTITUTION_UPGRADE_TIERS: readonly InstitutionUpgradeTier[] = [
  { fromLevel: 1, toLevel: 2, ppCost: 50, treasuryCost: 60, durationDays: 20 },
  { fromLevel: 2, toLevel: 3, ppCost: 95, treasuryCost: 120, durationDays: 30 },
  { fromLevel: 3, toLevel: 4, ppCost: 160, treasuryCost: 220, durationDays: 45 },
  { fromLevel: 4, toLevel: 5, ppCost: 250, treasuryCost: 360, durationDays: 60 },
];

export function getUpgradeTierForLevel(currentLevel: number): InstitutionUpgradeTier | null {
  if (currentLevel >= MAX_INSTITUTION_LEVEL) return null;
  return INSTITUTION_UPGRADE_TIERS.find((t) => t.fromLevel === currentLevel) ?? null;
}

/** Helper to format decimal numbers cleanly in Turkish locale */
function trDec(val: number): string {
  return val.toFixed(1).replace('.', ',');
}

/** Shared strategic policy templates for all 11 core ministries */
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
        ppCost: 85,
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
          { label: '+8% Savunma', kind: 'positive' },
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
        ppCost: 45,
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
        ppCost: 75,
        effects: [
          { label: '+14% Bütçe Geliri', kind: 'positive' },
          { label: '+10% Enflasyon Kontrolü', kind: 'positive' },
          { label: '-6% İstikrar', kind: 'negative' },
          { label: '-4% Sivil Fabrika Hızı', kind: 'negative' },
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
          { label: '+12% Sivil Fabrika Hızı', kind: 'positive' },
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
        ppCost: 40,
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
        ppCost: 70,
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
        ppCost: 65,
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
        description:
          'Şehir ve kırsal kolluk dengesini koruyarak istikrarlı iç düzen sağlar.',
        ppCost: 40,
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
        ppCost: 80,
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
        ppCost: 70,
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
        ppCost: 45,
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
        ppCost: 90,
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
        ppCost: 75,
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
        ppCost: 45,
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
        ppCost: 85,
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
        ppCost: 75,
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
        ppCost: 45,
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
        ppCost: 70,
        effects: [
          { label: '+0,7/g Politik Puan', kind: 'positive' },
          { label: '+8% İnşaat & Proje Hızı', kind: 'positive' },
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
        ppCost: 80,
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
        ppCost: 40,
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
        ppCost: 80,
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
        ppCost: 70,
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
        ppCost: 40,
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
        ppCost: 65,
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
        ppCost: 65,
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
        description:
          'Sürdürülebilir sulama ve ormancılıkla temel arz güvenliğini korur.',
        ppCost: 40,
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
        ppCost: 70,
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
        ppCost: 75,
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
        ppCost: 40,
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
        ppCost: 85,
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
        ppCost: 65,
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
        ppCost: 40,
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
};

/** Helper for defining an institution cleanly */
function makeInst(
  id: string,
  name: string,
  shortName: string,
  role: string,
  positiveTemplate: (bonusVal: number) => string,
  baseStep: number,
  upkeepPerStep: number,
  perLevelModifiers: ModifierPayload
): InstitutionDef {
  return {
    id,
    name,
    shortName,
    role,
    perLevelPositiveLabel: (level: number) => {
      const total = Math.round(level * baseStep * 10) / 10;
      return positiveTemplate(total);
    },
    perLevelCostLabel: (level: number) => {
      const upkeep = Math.max(0, level - 1) * upkeepPerStep;
      return upkeep > 0 ? `-${trDec(upkeep)}M/g İşletme` : 'Temel Kadro';
    },
    perLevelModifiers: {
      ...perLevelModifiers,
      dailyTreasuryDeltaFlat: (perLevelModifiers.dailyTreasuryDeltaFlat ?? 0) - upkeepPerStep,
    },
  };
}

/** Authentic Turkish State Institutions for all 11 Ministries */
const TUR_INSTITUTIONS: Record<MinistryKey, InstitutionDef[]> = {
  defense: [
    makeInst(
      'inst_aselsan',
      'ASELSAN',
      'ASELSAN',
      'Elektronik Harp, Radar & Savunma Teknolojisi',
      (v) => `+${v}% Teknoloji & E-Harp`,
      5,
      0.5,
      { dailyTechPct: 6, militaryOutputPct: 3 }
    ),
    makeInst(
      'inst_tusas',
      'TUSAŞ (TAI)',
      'TUSAŞ',
      'Hava Kuvvetleri, KAAN & SİHA Üretim Gücü',
      (v) => `+${v}% Hava & SİHA Gücü`,
      5,
      0.6,
      { militaryOutputPct: 6, dailyTechPct: 3 }
    ),
    makeInst(
      'inst_roketsan',
      'ROKETSAN',
      'ROKETSAN',
      'Stratejik Füze, Roket & Topçu Sistemleri',
      (v) => `+${v}% Füze & Topçu Gücü`,
      5,
      0.5,
      { militaryOutputPct: 6 }
    ),
    makeInst(
      'inst_mke',
      'Makine ve Kimya Endüstrisi (MKE)',
      'MKE',
      'Mühimmat, Ağır Silah & İkmal Kapasitesi',
      (v) => `+${v}% Mühimmat & İkmal`,
      4,
      0.4,
      { militaryOutputPct: 5, resourcePct: { steel: 3 } }
    ),
  ],
  industry: [
    makeInst(
      'inst_tubitak',
      'TÜBİTAK',
      'TÜBİTAK',
      'Ulusal Bilimsel Araştırma ve Ar-Ge Hızı',
      (v) => `+${v}% Araştırma Hızı`,
      6,
      0.4,
      { dailyTechPct: 7 }
    ),
    makeInst(
      'inst_kosgeb',
      'KOSGEB',
      'KOSGEB',
      'KOBİ Destekleri & Sivil Sanayi Verimliliği',
      (v) => `+${v}% Sivil Sanayi Hızı`,
      4,
      0.3,
      { civilianSpeedPct: 5, treasuryIncomePct: 2 }
    ),
    makeInst(
      'inst_tua',
      'Türkiye Uzay Ajansı (TUA)',
      'TUA',
      'Uydu Sistemleri & İleri Teknoloji Prestiji',
      (v) => `+${v}% Uzay & Teknoloji`,
      4,
      0.5,
      { dailyTechPct: 5, dailyPoliticalPowerFlat: 0.15 }
    ),
  ],
  energy: [
    makeInst(
      'inst_tpao',
      'Türkiye Petrolleri (TPAO)',
      'TPAO',
      'Gabar & Karadeniz Günlük Petrol/Gaz Üretimi',
      (v) => `+${v}% Petrol Üretimi`,
      7,
      0.5,
      { resourcePct: { oil: 8 } }
    ),
    makeInst(
      'inst_botas',
      'BOTAŞ',
      'BOTAŞ',
      'Enerji Boru Hatları, Lojistik & Transit Geliri',
      (v) => `+${v}% Enerji Geliri`,
      3,
      0.3,
      { treasuryIncomePct: 4, resourcePct: { oil: 3 } }
    ),
    makeInst(
      'inst_tenmak',
      'TENMAK',
      'TENMAK',
      'Bor, Nükleer Ar-Ge & Nadir Element İşleme',
      (v) => `+${v}% Bor & Nadir Element`,
      7,
      0.4,
      { resourcePct: { rare_earth: 8 }, dailyTechPct: 3 }
    ),
  ],
  interior: [
    makeInst(
      'inst_egm',
      'Emniyet Genel Müdürlüğü (EGM)',
      'EGM',
      'Büyükşehir Asayişi & Şehir İçi İstikrar',
      (v) => `+${v}% Şehir İçi İstikrar`,
      2,
      0.4,
      { stabilityDelta: 2 }
    ),
    makeInst(
      'inst_jandarma',
      'Jandarma Genel Komutanlığı',
      'Jandarma',
      'Kırsal Güvenlik & Sınır İç Emniyeti',
      (v) => `+${v}% Kırsal Güvenlik`,
      2,
      0.4,
      { stabilityDelta: 2, militaryOutputPct: 2 }
    ),
    makeInst(
      'inst_afad',
      'AFAD',
      'AFAD',
      'Kriz Yönetimi, Sivil Savunma & Afet Dayanıklılığı',
      (v) => `+${v}% Kriz Dayanıklılığı`,
      2,
      0.3,
      { stabilityDelta: 2, civilianSpeedPct: 2 }
    ),
  ],
  foreign: [
    makeInst(
      'inst_tika',
      'TİKA',
      'TİKA',
      'Yumuşak Güç, Kalkınma Diplomasisi & İlişki Artışı',
      (v) => `+${v}% Yumuşak Güç`,
      4,
      0.4,
      { dailyPoliticalPowerFlat: 0.2, treasuryIncomePct: 1.5 }
    ),
    makeInst(
      'inst_ytb',
      'YTB & Diplomasi Akademisi',
      'YTB & Akademi',
      'Diaspora Ağı & Günlük Politik Puan Üretimi',
      (v) => `+${trDec(v * 0.15)}/g Politik Puan`,
      2,
      0.3,
      { dailyPoliticalPowerFlat: 0.3 }
    ),
  ],
  treasury: [
    makeInst(
      'inst_tcmb',
      'TCMB (Merkez Bankası)',
      'TCMB',
      'Para Politikası, Rezerv & Finansal İstikrar',
      (v) => `+${v}% Finansal İstikrar`,
      3,
      0.2,
      { stabilityDelta: 2, treasuryIncomePct: 3 }
    ),
    makeInst(
      'inst_gib',
      'Gelir İdaresi Başkanlığı',
      'GİB',
      'Dijital Denetim & Vergi Toplama Verimliliği',
      (v) => `+${v}% Vergi Geliri`,
      4,
      0.2,
      { treasuryIncomePct: 5 }
    ),
  ],
  agriculture: [
    makeInst(
      'inst_ogm',
      'Orman Genel Müdürlüğü (OGM)',
      'OGM',
      'Orman Koruma & Günlük Kereste Üretimi',
      (v) => `+${v}% Kereste Üretimi`,
      7,
      0.3,
      { resourcePct: { timber: 9 } }
    ),
    makeInst(
      'inst_tmo',
      'Toprak Mahsulleri Ofisi (TMO)',
      'TMO',
      'Stratejik Gıda Stokları & Nüfus Refahı',
      (v) => `+${v}% Gıda & Refah`,
      3,
      0.3,
      { stabilityDelta: 2, manpowerPct: 3 }
    ),
  ],
  transport: [
    makeInst(
      'inst_kgm',
      'Karayolları Genel Müdürlüğü',
      'KGM',
      'Otoyol Ağı, Beton & Altyapı İnşa Hızı',
      (v) => `+${v}% Beton & Altyapı`,
      6,
      0.4,
      { resourcePct: { concrete: 8 }, civilianSpeedPct: 4 }
    ),
    makeInst(
      'inst_tcdd',
      'TCDD & Liman İşletmeleri',
      'TCDD & Liman',
      'Demiryolu İkmali, Tersane & Lojistik Kapasitesi',
      (v) => `+${v}% Lojistik & Çelik`,
      5,
      0.4,
      { resourcePct: { steel: 5 }, civilianSpeedPct: 3, militaryOutputPct: 3 }
    ),
  ],
  justice: [
    makeInst(
      'inst_uyap',
      'Adli Bilişim & UYAP Merkezi',
      'UYAP',
      'Dijital Yargı Altyapısı & Bürokrasi Hızı',
      (v) => `+${v}% Bürokrasi & PP`,
      3,
      0.2,
      { dailyPoliticalPowerFlat: 0.2, civilianSpeedPct: 2 }
    ),
    makeInst(
      'inst_cte',
      'Kamu Düzeni & Denetim Kurumu',
      'Denetim Kur.',
      'Yolsuzlukla Mücadele & Kurumsal İstikrar',
      (v) => `+${v}% Kamu Düzeni`,
      2,
      0.3,
      { stabilityDelta: 2, treasuryIncomePct: 1.5 }
    ),
  ],
  health: [
    makeInst(
      'inst_tuseb',
      'TÜSEB (Sağlık Enstitüleri)',
      'TÜSEB',
      'Yerli Aşı, Biyoteknoloji & Tıbbi Ar-Ge',
      (v) => `+${v}% Biyo-Teknoloji`,
      4,
      0.4,
      { dailyTechPct: 5 }
    ),
    makeInst(
      'inst_khgm',
      'Kamu Hastaneleri Gn. Md.',
      'Kamu Hast.',
      'Şehir Hastaneleri & İnsan Gücü Sağlığı',
      (v) => `+${v}% İnsan Gücü`,
      4,
      0.4,
      { manpowerPct: 4, stabilityDelta: 1 }
    ),
  ],
  education: [
    makeInst(
      'inst_yok',
      'YÖK & Millî Eğitim Akademisi',
      'YÖK & Akademi',
      'Üniversite Araştırma Gücü & Teknoloji Puanı',
      (v) => `+${v}% Araştırma Puanı`,
      5,
      0.3,
      { dailyTechPct: 6 }
    ),
    makeInst(
      'inst_megm',
      'Mesleki Eğitim Gn. Md.',
      'Mesleki Eğt.',
      'Nitelikli Sanayi Teknisyeni & Üretim Verimi',
      (v) => `+${v}% Sanayi İşgücü`,
      4,
      0.3,
      { civilianSpeedPct: 4, militaryOutputPct: 2 }
    ),
  ],
};

/** Equivalent national institutions for major foreign powers */
const FOREIGN_INSTITUTION_OVERRIDES: Record<string, Partial<Record<MinistryKey, Array<{ name: string; shortName: string; role: string }>>>> = {
  USA: {
    defense: [
      { name: 'DARPA', shortName: 'DARPA', role: 'İleri Savunma Ar-Ge & Elektronik Harp' },
      { name: 'Lockheed & Hava Sistemleri', shortName: 'Hava Sist.', role: '5. Nesil Hava & İHA Üstünlüğü' },
      { name: 'Raytheon Füze Sistemleri', shortName: 'Füze Sist.', role: 'Uzun Menzilli Füze & Hava Savunma' },
      { name: 'Pentagon Lojistik Ajansı (DLA)', shortName: 'DLA', role: 'Küresel Mühimmat & İkmal Kapasitesi' },
    ],
    treasury: [
      { name: 'Federal Reserve (FED)', shortName: 'FED', role: 'Küresel Dolar Politikası & Finansal İstikrar' },
      { name: 'Internal Revenue Service (IRS)', shortName: 'IRS', role: 'Federal Vergi Tahsilat Verimliliği' },
    ],
    industry: [
      { name: 'NSF (Ulusal Bilim Vakfı)', shortName: 'NSF', role: 'Bilimsel Araştırma & Yapay Zeka Hızı' },
      { name: 'SBA (Küçük İşletmeler İdaresi)', shortName: 'SBA', role: 'Sivil Sanayi & Girişim Verimliliği' },
      { name: 'NASA', shortName: 'NASA', role: 'Uzay Programı & İleri Teknoloji Prestiji' },
    ],
    energy: [
      { name: 'ABD Enerji İdaresi (EIA)', shortName: 'EIA', role: 'Kaya Petrolü & Günlük Enerji Üretimi' },
      { name: 'Stratejik Petrol Rezervi (SPR)', shortName: 'SPR', role: 'Enerji Lojistiği & İhracat Geliri' },
      { name: 'Ulusal Laboratuvarlar (DOE)', shortName: 'DOE Labs', role: 'Nükleer & Nadir Element İşleme' },
    ],
    interior: [
      { name: 'FBI (Federal Soruşturma)', shortName: 'FBI', role: 'Federal İç Güvenlik & İstikrar' },
      { name: 'Ulusal Muhafızlar & Sınır Devriyesi', shortName: 'CBP', role: 'Eyalet & Sınır Güvenliği' },
      { name: 'FEMA', shortName: 'FEMA', role: 'Federal Kriz & Afet Dayanıklılığı' },
    ],
    foreign: [
      { name: 'ABD Diplomasi & Kalkınma Ağı', shortName: 'US Dip.', role: 'Küresel Yumuşak Güç & İttifak Yönetimi' },
      { name: 'Foreign Service Institute (FSI)', shortName: 'FSI', role: 'Günlük Politik Puan & Diplomat Yetiştirme' },
    ],
  },
  DEU: {
    defense: [
      { name: 'Hensoldt Savunma Elektroniği', shortName: 'Hensoldt', role: 'Radar & Elektronik Harp Teknolojisi' },
      { name: 'Airbus Defence Almanya', shortName: 'Airbus Def.', role: 'Hava & İHA Modernizasyonu' },
      { name: 'Rheinmetall Topçu & Mühimmat', shortName: 'Rheinmetall', role: 'Zırhlı, Topçu & Mühimmat Kapasitesi' },
    ],
    treasury: [
      { name: 'Deutsche Bundesbank', shortName: 'Bundesbank', role: 'Avro Bölgesi Finansal İstikrarı' },
      { name: 'Bundeszentralamt für Steuern', shortName: 'BZSt', role: 'Federal Vergi Toplama Verimliliği' },
    ],
    industry: [
      { name: 'Fraunhofer-Gesellschaft', shortName: 'Fraunhofer', role: 'Uygulamalı Endüstriyel Ar-Ge Hızı' },
      { name: 'KfW Sanayi Kalkınma Bankası', shortName: 'KfW', role: 'Mittelstand & Sivil Sanayi Verimliliği' },
      { name: 'DLR (Alman Uzay Merkezi)', shortName: 'DLR', role: 'Havacılık & Uzay Teknolojisi' },
    ],
    interior: [
      { name: 'Bundeskriminalamt (BKA)', shortName: 'BKA', role: 'Federal İç Güvenlik & İstikrar' },
      { name: 'Bundespolizei', shortName: 'BPol', role: 'Sınır & Ulaşım Güvenliği' },
      { name: 'THW (Teknik Yardım Kurumu)', shortName: 'THW', role: 'Afet & Sivil Savunma Dayanıklılığı' },
    ],
    transport: [
      { name: 'Autobahn GmbH', shortName: 'Autobahn', role: 'Otoyol Ağı & Altyapı Hızı' },
      { name: 'Deutsche Bahn & Hamburg Limanı', shortName: 'DB & Liman', role: 'Demiryolu & Deniz Lojistik Kapasitesi' },
    ],
  },
  RUS: {
    defense: [
      { name: 'KRET Elektronik Harp', shortName: 'KRET', role: 'Elektronik Harp & Radar Sistemleri' },
      { name: 'UAC (Birleşik Uçak Kurumu)', shortName: 'UAC', role: 'Hava Kuvvetleri & İHA Üretimi' },
      { name: 'Almaz-Antey', shortName: 'Almaz', role: 'Hava Savunma & Füze Sistemleri' },
      { name: 'Rostec Savunma Sanayii', shortName: 'Rostec', role: 'Mühimmat & Ağır İkmal Kapasitesi' },
    ],
    energy: [
      { name: 'Rosneft', shortName: 'Rosneft', role: 'Günlük Petrol Üretimi' },
      { name: 'Gazprom', shortName: 'Gazprom', role: 'Enerji Boru Hatları & İhracat Geliri' },
      { name: 'Rosatom', shortName: 'Rosatom', role: 'Nükleer Enerji & Nadir Element İşleme' },
    ],
    industry: [
      { name: 'Rusya Bilimler Akademisi', shortName: 'RAS', role: 'Bilimsel Araştırma Hızı' },
      { name: 'Roscosmos', shortName: 'Roscosmos', role: 'Uzay & Uydu Teknolojisi' },
    ],
    treasury: [
      { name: 'Rusya Merkez Bankası (CBR)', shortName: 'CBR', role: 'Ruble & Finansal İstikrar' },
      { name: 'Federal Vergi Servisi (FNS)', shortName: 'FNS', role: 'Vergi Toplama Verimliliği' },
    ],
  },
  CHN: {
    defense: [
      { name: 'CETC Savunma Elektroniği', shortName: 'CETC', role: 'Elektronik Harp & Siber Radar' },
      { name: 'AVIC Havacılık', shortName: 'AVIC', role: 'Hava Kuvvetleri & SİHA Üretimi' },
      { name: 'CASIC Füze Sistemleri', shortName: 'CASIC', role: 'Füze & Stratejik Topçu Gücü' },
      { name: 'NORINCO', shortName: 'NORINCO', role: 'Kara Araçları & Mühimmat İkmali' },
    ],
    industry: [
      { name: 'Çin Bilimler Akademisi (CAS)', shortName: 'CAS', role: 'İleri Bilim & Yarı İletken Ar-Ge' },
      { name: 'CNSA (Çin Ulusal Uzay İdaresi)', shortName: 'CNSA', role: 'Uzay İstasyonu & İleri Teknoloji' },
    ],
    energy: [
      { name: 'CNPC / PetroChina', shortName: 'CNPC', role: 'Günlük Petrol & Gaz Üretimi' },
      { name: 'China Rare Earth Group', shortName: 'CREG', role: 'Nadir Toprak Element İşleme' },
    ],
    treasury: [
      { name: 'Çin Halk Bankası (PBOC)', shortName: 'PBOC', role: 'Finansal İstikrar & Rezerv Yönetimi' },
      { name: 'Devlet Vergi İdaresi (STA)', shortName: 'STA', role: 'Vergi Toplama Verimliliği' },
    ],
  },
  FRA: {
    defense: [
      { name: 'Thales Savunma', shortName: 'Thales', role: 'Elektronik Harp & Radar' },
      { name: 'Dassault Aviation', shortName: 'Dassault', role: 'Hava & İHA Gücü' },
      { name: 'MBDA & Nexter', shortName: 'MBDA', role: 'Füze & Topçu Sistemleri' },
    ],
    treasury: [
      { name: 'Banque de France', shortName: 'BdF', role: 'Finansal İstikrar' },
      { name: 'DGFiP', shortName: 'DGFiP', role: 'Vergi Toplama Verimliliği' },
    ],
    industry: [
      { name: 'CNRS', shortName: 'CNRS', role: 'Ulusal Araştırma Hızı' },
      { name: 'CNES (Fransa Uzay Ajansı)', shortName: 'CNES', role: 'Uzay & Uydu Teknolojisi' },
    ],
    energy: [
      { name: 'TotalEnergies', shortName: 'Total', role: 'Petrol & Enerji Arzı' },
      { name: 'EDF Nükleer Şebeke', shortName: 'EDF', role: 'Enerji Lojistiği & Geliri' },
    ],
  },
  GBR: {
    defense: [
      { name: 'BAE Systems', shortName: 'BAE', role: 'Savunma Elektroniği & Donanma' },
      { name: 'Rolls-Royce Defence', shortName: 'RR Def.', role: 'Hava & Tahrik Sistemleri' },
      { name: 'DSTL Savunma Lab.', shortName: 'DSTL', role: 'Mühimmat & İleri Harp Teknolojisi' },
    ],
    treasury: [
      { name: 'Bank of England', shortName: 'BoE', role: 'Sterlin & Finansal İstikrar' },
      { name: 'HMRC', shortName: 'HMRC', role: 'Vergi Toplama Verimliliği' },
    ],
    industry: [
      { name: 'UKRI (Birleşik Krallık Ar-Ge)', shortName: 'UKRI', role: 'Bilimsel Araştırma Hızı' },
      { name: 'UK Space Agency', shortName: 'UKSA', role: 'Uydu & Uzay Teknolojisi' },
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
  justice: {
    title: 'Adalet Bakanlığı',
    shortTitle: 'Adalet',
    accentColor: '#94A3B8',
    turMinisterId: 'tur_justice',
    fallbackCategory: 'justice',
  },
  transport: {
    title: 'Ulaştırma ve Altyapı Bakanlığı',
    shortTitle: 'Ulaştırma & Altyapı',
    accentColor: '#60A5FA',
    turMinisterId: 'tur_transport',
    fallbackCategory: 'industry',
  },
  agriculture: {
    title: 'Tarım ve Orman Bakanlığı',
    shortTitle: 'Tarım & Orman',
    accentColor: '#4ADE80',
    turMinisterId: 'tur_agriculture',
    fallbackCategory: 'social',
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
};

export const MINISTRY_ORDER: readonly MinistryKey[] = [
  'defense',
  'treasury',
  'interior',
  'foreign',
  'industry',
  'energy',
  'justice',
  'transport',
  'agriculture',
  'health',
  'education',
];

function buildInstitutionsForCountry(country: CountryData, key: MinistryKey): InstitutionDef[] {
  const baseList = TUR_INSTITUTIONS[key];
  if (country.id === 'TUR') {
    return baseList;
  }

  const overrides = FOREIGN_INSTITUTION_OVERRIDES[country.id]?.[key];
  if (overrides && overrides.length > 0) {
    return overrides.map((ov, idx) => {
      const template = baseList[idx % baseList.length];
      return {
        ...template,
        id: `${country.id.toLowerCase()}_${key}_inst_${idx}`,
        name: ov.name,
        shortName: ov.shortName,
        role: ov.role,
      };
    });
  }

  // Dynamic localized national equivalent for any other world country
  const genericNames: Record<MinistryKey, Array<{ name: string; shortName: string }>> = {
    defense: [
      { name: `${country.name} Savunma Elektroniği Kurumu`, shortName: 'Savunma E-Harp' },
      { name: `${country.name} Havacılık ve İHA Sanayii`, shortName: 'Hava Sanayii' },
      { name: `${country.name} Füze ve Mühimmat İdaresi`, shortName: 'Mühimmat İd.' },
    ],
    treasury: [
      { name: `${country.name} Merkez Bankası`, shortName: 'Merkez Bankası' },
      { name: `${country.name} Ulusal Gelir İdaresi`, shortName: 'Gelir İdaresi' },
    ],
    industry: [
      { name: `${country.name} Ulusal Bilim Enstitüsü`, shortName: 'Bilim Enst.' },
      { name: `${country.name} Sanayi Kalkınma Ajansı`, shortName: 'Sanayi Ajansı' },
      { name: `${country.name} Ulusal Uzay Kurumu`, shortName: 'Uzay Kurumu' },
    ],
    energy: [
      { name: `${country.name} Ulusal Petrol Kurumu`, shortName: 'Ulusal Petrol' },
      { name: `${country.name} Enerji İletim Ağı`, shortName: 'Enerji İletim' },
      { name: `${country.name} Maden & Nadir Element Kurumu`, shortName: 'Maden Kurumu' },
    ],
    interior: [
      { name: `${country.name} Ulusal Polis Teşkilatı`, shortName: 'Ulusal Polis' },
      { name: `${country.name} Sınır & Kırsal Muhafaza`, shortName: 'Sınır Muhafaza' },
      { name: `${country.name} Ulusal Afet Ajansı`, shortName: 'Afet Ajansı' },
    ],
    foreign: [
      { name: `${country.name} Uluslararası İşbirliği Ajansı`, shortName: 'İşbirliği Aj.' },
      { name: `${country.name} Diplomasi Akademisi`, shortName: 'Dip. Akademi' },
    ],
    agriculture: [
      { name: `${country.name} Ormancılık İdaresi`, shortName: 'Orman İdaresi' },
      { name: `${country.name} Ulusal Tahıl & Gıda Kurumu`, shortName: 'Gıda Kurumu' },
    ],
    transport: [
      { name: `${country.name} Karayolları İdaresi`, shortName: 'Karayolları' },
      { name: `${country.name} Devlet Demiryolları & Limanlar`, shortName: 'Demiryolları' },
    ],
    justice: [
      { name: `${country.name} Ulusal Adli Bilişim Merkezi`, shortName: 'Adli Bilişim' },
      { name: `${country.name} Kamu Denetim Kurulu`, shortName: 'Denetim Kur.' },
    ],
    health: [
      { name: `${country.name} Biyoteknoloji Enstitüsü`, shortName: 'Biyoteknoloji' },
      { name: `${country.name} Kamu Hastaneleri Kurumu`, shortName: 'Kamu Hast.' },
    ],
    education: [
      { name: `${country.name} Yükseköğretim & Bilim Kurulu`, shortName: 'Bilim Kurulu' },
      { name: `${country.name} Teknik Eğitim İdaresi`, shortName: 'Teknik Eğt.' },
    ],
  };

  const localized = genericNames[key];
  return localized.map((loc, idx) => {
    const template = baseList[idx % baseList.length];
    return {
      ...template,
      id: `${country.id.toLowerCase()}_${key}_inst_${idx}`,
      name: loc.name,
      shortName: loc.shortName,
    };
  });
}

function findMatchingCabinetMinister(
  country: CountryData,
  cabinet: CabinetMinisterData[],
  key: MinistryKey
): CabinetMinisterData | null {
  const meta = MINISTRY_META[key];
  if (country.id === 'TUR') {
    return cabinet.find((m) => m.id === meta.turMinisterId) ?? null;
  }

  // Match by specific keywords first, then category fallback
  const keywordMap: Record<MinistryKey, string[]> = {
    defense: ['savunma', 'silahlı kuvvet', 'defense'],
    treasury: ['hazine', 'maliye', 'ekonomi', 'chancellor'],
    interior: ['içişleri', 'iç güvenlik'],
    foreign: ['dışişleri'],
    industry: ['sanayi', 'ticaret', 'ekonomi'],
    energy: ['enerji'],
    justice: ['adalet'],
    transport: ['ulaştırma'],
    agriculture: ['tarım'],
    health: ['sağlık'],
    education: ['eğitim'],
  };

  const kws = keywordMap[key];
  for (const kw of kws) {
    const hit = cabinet.find((m) => m.ministry.toLowerCase().includes(kw));
    if (hit) return hit;
  }

  return cabinet.find((m) => m.category === meta.fallbackCategory) ?? null;
}

/**
 * Returns the complete list of 11 strategic ministries with policies and institutions
 * tailored dynamically to the active country (with exact 2026 Turkey ministers & agencies).
 */
export function getCountryMinistries(country: CountryData): MinistryDefinition[] {
  const profile = getGovernanceProfile(country);
  const usedMinisterIds = new Set<string>();

  return MINISTRY_ORDER.map((key) => {
    const meta = MINISTRY_META[key];
    const matched = findMatchingCabinetMinister(country, profile.cabinet, key);
    const ministerId =
      matched && !usedMinisterIds.has(matched.id)
        ? matched.id
        : `${country.id.toLowerCase()}_min_${key}`;
    usedMinisterIds.add(ministerId);

    const policyBundle = MINISTRY_POLICIES[key];
    const ministerName =
      matched && (country.id === 'TUR' || matched.id === ministerId)
        ? matched.name
        : `${country.name} ${meta.shortTitle} Bakanı`;

    return {
      key,
      ministerId,
      title: meta.title,
      shortTitle: meta.shortTitle,
      ministerName,
      portraitUrl: matched?.portraitUrl,
      wikiTitle: matched?.id === ministerId ? matched.wikiTitle : undefined,
      accentColor: meta.accentColor,
      defaultPolicyId: policyBundle.defaultId,
      policies: policyBundle.policies,
      institutions: buildInstitutionsForCountry(country, key),
    };
  });
}
