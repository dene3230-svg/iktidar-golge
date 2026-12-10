import type { CountryData } from '../types/game';
import { generateUniversalIdeologyBlocs } from './countryDataGenerator';
import type { MinisterEffect } from './governanceData';
import type { ModifierPayload } from './ministryData';

export type IdeologyBlocId = 'akp' | 'chp' | 'nationalist' | 'left' | 'liberal';

export type PartyLogoId = 'akp' | 'chp' | 'mhp' | 'iyi' | 'dem' | 'yeniyol' | 'yeni' | 'other';

export interface PartyLogoSpec {
  id: PartyLogoId;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  imageUrls: string[];
  wikiTitle?: string;
}

export const PARTY_LOGO_SPECS: Record<PartyLogoId, PartyLogoSpec> = {
  akp: {
    id: 'akp',
    name: 'AK Parti',
    shortName: 'AKP',
    primaryColor: '#F59E0B',
    secondaryColor: '#D97706',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Ak_Parti_Logo.svg/240px-Ak_Parti_Logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/d/da/Ak_Parti_Logo.svg',
    ],
    wikiTitle: 'Justice and Development Party (Turkey)',
  },
  chp: {
    id: 'chp',
    name: 'Cumhuriyet Halk Partisi',
    shortName: 'CHP',
    primaryColor: '#E11D48',
    secondaryColor: '#BE123C',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Republican_People%27s_Party_%28Turkey%29_logo.svg/240px-Republican_People%27s_Party_%28Turkey%29_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/2/20/Republican_People%27s_Party_%28Turkey%29_logo.svg',
    ],
    wikiTitle: "Republican People's Party",
  },
  mhp: {
    id: 'mhp',
    name: 'Milliyetçi Hareket Partisi',
    shortName: 'MHP',
    primaryColor: '#DC2626',
    secondaryColor: '#991B1B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/MHP_logo_Turkey.svg/240px-MHP_logo_Turkey.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/b/bd/MHP_logo_Turkey.svg',
    ],
    wikiTitle: 'Nationalist Movement Party',
  },
  iyi: {
    id: 'iyi',
    name: 'İYİ Parti',
    shortName: 'İYİ',
    primaryColor: '#0EA5E9',
    secondaryColor: '#F59E0B',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/%C4%B0Y%C4%B0_Parti_logo.svg/240px-%C4%B0Y%C4%B0_Parti_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/%C4%B0Y%C4%B0_Parti_logo.svg',
    ],
    wikiTitle: 'Good Party',
  },
  dem: {
    id: 'dem',
    name: 'DEM Parti',
    shortName: 'DEM',
    primaryColor: '#8B5CF6',
    secondaryColor: '#10B981',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/DEM_Parti_logo.svg/240px-DEM_Parti_logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/3/34/DEM_Parti_logo.svg',
    ],
    wikiTitle: "Peoples' Equality and Democracy Party",
  },
  yeniyol: {
    id: 'yeniyol',
    name: 'Yeni Yol / Liberal Blok',
    shortName: 'YYP',
    primaryColor: '#0284C7',
    secondaryColor: '#14B8A6',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/DEVA_Partisi_logosu.svg/240px-DEVA_Partisi_logosu.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Saadet_Partisi_logosu.svg/240px-Saadet_Partisi_logosu.svg.png',
    ],
    wikiTitle: 'Democracy and Progress Party',
  },
  yeni: {
    id: 'yeni',
    name: 'YENİ Parti',
    shortName: 'YENİ',
    primaryColor: '#EF4444',
    secondaryColor: '#F97316',
    imageUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Yeniden_Refah_Partisi_logo.svg/240px-Yeniden_Refah_Partisi_logo.svg.png',
    ],
    wikiTitle: 'New Welfare Party',
  },
  other: {
    id: 'other',
    name: 'Diğer Partiler & Bağımsızlar',
    shortName: 'DİĞER',
    primaryColor: '#64748B',
    secondaryColor: '#94A3B8',
    imageUrls: [],
  },
};

export interface IdeologyBlocDef {
  id: IdeologyBlocId;
  partyName: string;
  shortName: string;
  ideologyLabel: string;
  leaderName: string;
  leaderTitle: string;
  leaderImageUrl?: string;
  color: string;
  logoId: PartyLogoId;
  secondaryLogoId?: PartyLogoId;
  /** Initial public support % (scaled realistically to 2026 parliamentary balance) */
  initialSupportPct: number;
  /** Corresponding TBMM party IDs that align with this bloc when it governs */
  parliamentPartyIds: string[];
  description: string;
  /** Permanent ruling advantages (+) and heavy disadvantages (-) */
  effects: MinisterEffect[];
  /** Quantitative permanent modifiers applied to EconomyStore while this bloc governs */
  modifiers: ModifierPayload;
  publicSupportBonus?: number;
  bureaucracyDelta?: number;
}

export interface PropagandaOperationDef {
  id: string;
  name: string;
  description: string;
  supportGainPct: number;
  ppCost: number;
  treasuryCost: number;
  durationDays: number;
  sideEffectLabel: string;
  /** Temporary modifiers active for durationDays while campaign runs */
  tempModifiers: ModifierPayload;
  severeWarning?: boolean;
}

export const POWER_SHIFT_SUPPORT_THRESHOLD = 45;
export const POWER_SHIFT_PP_COST = 150;
export const TRANSITION_TURBULENCE_DAYS = 45;
export const TRANSITION_TURBULENCE_STABILITY_PENALTY = -18;

export const PROPAGANDA_OPERATIONS: readonly PropagandaOperationDef[] = [
  {
    id: 'prop_tv_press',
    name: 'Ulusal Televizyon & Ana Akım Basın Kampanyası',
    description:
      'Ulusal haber kanalları, prime-time tartışma programları ve basılı gazetelerde yoğun görünürlük sağlayarak hedef partinin tabanını genişletir.',
    supportGainPct: 3.5,
    ppCost: 40,
    treasuryCost: 120,
    durationDays: 15,
    sideEffectLabel: '-2% İstikrar (15 gün)',
    tempModifiers: { stabilityDelta: -2 },
  },
  {
    id: 'prop_social_media',
    name: 'Sosyal Medya Algoritma & Dijital Algı Operasyonu',
    description:
      'Kısa video ağları, dijital reklam hedefleme ve gündem yönetimiyle genç ve kararsız seçmen kitlesini hızla mobilize eder.',
    supportGainPct: 2.5,
    ppCost: 30,
    treasuryCost: 60,
    durationDays: 10,
    sideEffectLabel: '-1,5% İstikrar (10 gün)',
    tempModifiers: { stabilityDelta: -1.5 },
  },
  {
    id: 'prop_rallies',
    name: 'Büyük Meydan Mitingleri ve Saha Teşkilatlanması',
    description:
      '81 ilde eş zamanlı meydan mitingleri, kapı kapı saha çalışmaları ve teşkilat seferberliğiyle güçlü toplumsal dalga oluşturur.',
    supportGainPct: 5.0,
    ppCost: 65,
    treasuryCost: 180,
    durationDays: 20,
    sideEffectLabel: '-4% İstikrar (20 gün)',
    tempModifiers: { stabilityDelta: -4 },
  },
  {
    id: 'prop_civil_alliance',
    name: 'Sivil Toplum, Sendika ve İş Dünyası İttifakı',
    description:
      'Meslek odaları, konfederasyonlar ve sanayi temsilcileriyle ortak kalkınma deklarasyonu imzalayarak kurumsal destek toplar.',
    supportGainPct: 4.0,
    ppCost: 55,
    treasuryCost: 220,
    durationDays: 15,
    sideEffectLabel: '-$10M/gün geçici teşvik maliyeti (15 gün)',
    tempModifiers: { dailyTreasuryDeltaFlat: -10 },
  },
  {
    id: 'prop_opposition_files',
    name: 'Eski İktidar Karşıtı Dosyalar ve Muhalefet Baskısı',
    description:
      'Sert yolsuzluk/icraat dosyaları ve keskin siyasal kutuplaşma stratejisiyle hedef partiye hızlı oy kayışı sağlar ancak toplumsal gerilimi tırmandırır.',
    supportGainPct: 6.0,
    ppCost: 80,
    treasuryCost: 0,
    durationDays: 20,
    sideEffectLabel: '-9% Ağır İstikrar Kaybı (20 gün)',
    tempModifiers: { stabilityDelta: -9 },
    severeWarning: true,
  },
];

export const TUR_IDEOLOGY_BLOCS: readonly IdeologyBlocDef[] = [
  {
    id: 'akp',
    partyName: 'AK Parti',
    shortName: 'AKP',
    ideologyLabel: 'Muhafazakar Demokrat / Ulusal Kalkınmacı',
    leaderName: 'Recep Tayyip Erdoğan',
    leaderTitle: 'Cumhurbaşkanı & AK Parti Genel Başkanı',
    leaderImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Recep_Tayyip_Erdo%C4%9Fan_in_Ukraine.jpg/220px-Recep_Tayyip_Erdo%C4%9Fan_in_Ukraine.jpg',
    color: '#F59E0B',
    logoId: 'akp',
    initialSupportPct: 38.0,
    parliamentPartyIds: ['akp', 'mhp'],
    description:
      'Mega altyapı projeleri, yerli savunma sanayii hamlesi ve güçlü merkezi yürütmeye dayanan muhafazakar kalkınmacı devlet çizgisi.',
    effects: [
      { label: '+12% Altyapı & İnşaat Hızı', kind: 'positive' },
      { label: '+10% Savunma Sanayii Desteği', kind: 'positive' },
      { label: '-8% Basın Özgürlüğü & Batı İlişkileri', kind: 'negative' },
    ],
    modifiers: {
      civilianSpeedPct: 12,
      militaryOutputPct: 10,
      dailyPoliticalPowerFlat: -0.2,
    },
    bureaucracyDelta: 3,
  },
  {
    id: 'chp',
    partyName: 'CHP',
    shortName: 'CHP',
    ideologyLabel: 'Sosyal Demokrat / Laik Reformist',
    leaderName: 'Özgür Özel',
    leaderTitle: 'CHP Genel Başkanı & İktidar Lideri',
    leaderImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/%C3%96zg%C3%BCr_%C3%96zel_2023_%28cropped%29.jpg/220px-%C3%96zg%C3%BCr_%C3%96zel_2023_%28cropped%29.jpg',
    color: '#E11D48',
    logoId: 'chp',
    initialSupportPct: 24.5,
    parliamentPartyIds: ['chp'],
    description:
      'Laik eğitim, özerk üniversite, Batı/AB ile kurumsal yakınlaşma ve kapsamlı sosyal devlet politikalarını önceleyen reformist yönelim.',
    effects: [
      { label: '+15% Araştırma & Eğitim Hızı', kind: 'positive' },
      { label: '+12% Batı/AB Diplomatik İlişkileri', kind: 'positive' },
      { label: '-10% Muhafazakar Taban İstikrarı', kind: 'negative' },
      { label: '-$15M/gün Sosyal Yardım Gideri', kind: 'negative' },
    ],
    modifiers: {
      dailyTechPct: 15,
      stabilityDelta: -10,
      dailyTreasuryDeltaFlat: -15,
      dailyPoliticalPowerFlat: 0.3,
    },
    publicSupportBonus: 3,
  },
  {
    id: 'nationalist',
    partyName: 'MHP / İYİ Parti',
    shortName: 'MHP · İYİ',
    ideologyLabel: 'Milliyetçi / Devletçi Şahin',
    leaderName: 'Devlet Bahçeli & Müsavat Dervişoğlu',
    leaderTitle: 'Milliyetçi Blok Eş Liderliği',
    leaderImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Devlet_Bah%C3%A7eli_2015_%28cropped%29.jpg/220px-Devlet_Bah%C3%A7eli_2015_%28cropped%29.jpg',
    color: '#DC2626',
    logoId: 'mhp',
    secondaryLogoId: 'iyi',
    initialSupportPct: 16.5,
    parliamentPartyIds: ['mhp', 'iyi'],
    description:
      'Sert sınır güvenliği, maksimum askeri caydırıcılık, Türk Devletleri Teşkilatı entegrasyonu ve devletçi stratejik sanayi doktrini.',
    effects: [
      { label: '+18% Ordu Saldırı & Savunma Gücü', kind: 'positive' },
      { label: '+20% İnsan Gücü Kazanımı', kind: 'positive' },
      { label: '-15% Yabancı Yatırım & Ticaret Geliri', kind: 'negative' },
      { label: '-8% Bölgesel İstikrar', kind: 'negative' },
    ],
    modifiers: {
      militaryOutputPct: 18,
      manpowerPct: 20,
      treasuryIncomePct: -15,
      stabilityDelta: -8,
    },
  },
  {
    id: 'left',
    partyName: 'DEM / TİP',
    shortName: 'DEM · TİP',
    ideologyLabel: 'Sol / Sosyalist Halkçı Ekonomi',
    leaderName: 'Tülay Hatimoğulları & Tuncer Bakırhan',
    leaderTitle: 'Halkçı Sol Blok Eş Başkanları',
    color: '#8B5CF6',
    logoId: 'dem',
    initialSupportPct: 11.0,
    parliamentPartyIds: ['dem'],
    description:
      'Emek odaklı kamu üretimi, sendikal güçlenme, yerel demokrasi ve servet vergisine dayanan sosyalist halkçı ekonomi programı.',
    effects: [
      { label: '+16% Sivil Fabrika Üretim Verimliliği', kind: 'positive' },
      { label: '+12% İşçi Refahı', kind: 'positive' },
      { label: '-18% Hazine Vergi Geliri (Sermaye Çıkışı)', kind: 'negative' },
      { label: '-12% NATO/Batı İlişkileri', kind: 'negative' },
    ],
    modifiers: {
      civilianSpeedPct: 16,
      stabilityDelta: 4,
      treasuryIncomePct: -18,
      dailyPoliticalPowerFlat: -0.1,
    },
    publicSupportBonus: 2,
  },
  {
    id: 'liberal',
    partyName: 'Yeni Yol / Liberal Blok',
    shortName: 'Yeni Yol',
    ideologyLabel: 'Serbest Piyasa Teknokrasisi',
    leaderName: 'Ali Babacan & Yeni Yol Konseyi',
    leaderTitle: 'Ekonomi & Reform İttifakı Lideri',
    leaderImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Ali_Babacan_2013.jpg/220px-Ali_Babacan_2013.jpg',
    color: '#0284C7',
    logoId: 'yeniyol',
    initialSupportPct: 10.0,
    parliamentPartyIds: ['yeniyol'],
    description:
      'Düşük kurumlar vergisi, yüksek uluslararası sermaye girişi, özelleştirme ve dijital/FinTech devlet modernizasyonu programı.',
    effects: [
      { label: '+22% Ticaret & Hazine Geliri', kind: 'positive' },
      { label: '+12% Teknoloji Hızı', kind: 'positive' },
      { label: '-14% Toplumsal İstikrar', kind: 'negative' },
      { label: '-10% Devletçi Sanayi Kontrolü', kind: 'negative' },
    ],
    modifiers: {
      treasuryIncomePct: 22,
      dailyTechPct: 12,
      stabilityDelta: -14,
      militaryOutputPct: -10,
    },
    bureaucracyDelta: 5,
  },
];

export function getIdeologyBlocById(
  blocs: readonly IdeologyBlocDef[],
  id: IdeologyBlocId
): IdeologyBlocDef {
  return blocs.find((b) => b.id === id) ?? blocs[0];
}

export function getPartyLogoSpec(partyId: string): PartyLogoSpec {
  if (partyId in PARTY_LOGO_SPECS) {
    return PARTY_LOGO_SPECS[partyId as PartyLogoId];
  }
  if (partyId === 'nationalist') return PARTY_LOGO_SPECS.mhp;
  if (partyId === 'left') return PARTY_LOGO_SPECS.dem;
  if (partyId === 'liberal') return PARTY_LOGO_SPECS.yeniyol;
  return PARTY_LOGO_SPECS.other;
}

/**
 * Returns the 5 ideological blocs for any selected country (exact 2026 Turkey parties for TUR,
 * localized equivalents for all other world nations).
 */
export function getCountryIdeologyBlocs(country: CountryData): IdeologyBlocDef[] {
  if (country.id === 'TUR') {
    return [...TUR_IDEOLOGY_BLOCS];
  }
  return generateUniversalIdeologyBlocs(country, TUR_IDEOLOGY_BLOCS);
}
