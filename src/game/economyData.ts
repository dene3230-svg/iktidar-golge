import type { CountryData, StrategicResourceId } from '../types/game';
import { getDiplomaticRelation } from './mapModes';
import {
  CONSUMER_FACTORY_ORDER,
  CONSUMER_FACTORY_SPECS,
  isProvinceRiverMountain,
  POWER_PLANT_ORDER,
  POWER_PLANT_SPECS,
  TUR_COAL_HUB_KEYS,
  TUR_SOLAR_WIND_HUB_KEYS,
  type ConsumerFactoryId,
  type PowerPlantId,
} from './powerAndNeedsData';
import { isLandlockedCountry } from './worldCountryCatalog';

export type GeoResourceId = StrategicResourceId | 'uranium';

export type SupplyResourceId = GeoResourceId | 'natural_gas' | 'chrome';

export const SUPPLY_RESOURCE_ORDER: readonly SupplyResourceId[] = [
  'oil',
  'natural_gas',
  'steel',
  'uranium',
  'rare_earth',
  'chrome',
  'timber',
  'concrete',
];

export type FacilityBuildType = 'civilian' | 'military' | 'shipyard';

export type MapBuildToolId =
  | FacilityBuildType
  | SupplyResourceId
  | PowerPlantId
  | ConsumerFactoryId;

export type TaxPolicyId = 'low' | 'balanced' | 'high';

export type TaxSliderKey = 'income' | 'corporate' | 'vat' | 'tariffs' | 'wealth';

export interface TaxRates {
  income: number;
  corporate: number;
  vat: number;
  tariffs: number;
  wealth: number;
}

export const DEFAULT_TAX_RATES: TaxRates = {
  income: 22,
  corporate: 25,
  vat: 20,
  tariffs: 12,
  wealth: 8,
};

export const TAX_POLICY_PRESET_RATES: Record<TaxPolicyId, TaxRates> = {
  low: { income: 16, corporate: 15, vat: 15, tariffs: 8, wealth: 5 },
  balanced: { ...DEFAULT_TAX_RATES },
  high: { income: 31, corporate: 35, vat: 26, tariffs: 20, wealth: 16 },
};

export interface TaxSliderDef {
  key: TaxSliderKey;
  label: string;
  shortLabel: string;
  positiveEffect: string;
  negativeEffect: string;
  defaultRate: number;
  min: number;
  max: number;
}

export const TAX_SLIDER_DEFS: readonly TaxSliderDef[] = [
  {
    key: 'income',
    label: 'Gelir Vergisi (Kişisel Kazançlar)',
    shortLabel: 'Gelir Vergisi',
    positiveEffect: '+Günlük Hazine Geliri',
    negativeEffect: '-Halk Memnuniyeti & İstikrar',
    defaultRate: DEFAULT_TAX_RATES.income,
    min: 0,
    max: 50,
  },
  {
    key: 'corporate',
    label: 'Kurumlar Vergisi (Şirketler & Sanayi)',
    shortLabel: 'Kurumlar Vergisi',
    positiveEffect: '+Yüksek Kurumsal Gelir',
    negativeEffect: '-Sivil Fabrika İnşaat Hızı & Büyüme',
    defaultRate: DEFAULT_TAX_RATES.corporate,
    min: 0,
    max: 50,
  },
  {
    key: 'vat',
    label: 'KDV & ÖTV (Tüketim Vergileri)',
    shortLabel: 'KDV & ÖTV',
    positiveEffect: '+Anlık Nakit Akışı',
    negativeEffect: '+Enflasyon & -Refah/Nüfus Artışı',
    defaultRate: DEFAULT_TAX_RATES.vat,
    min: 0,
    max: 50,
  },
  {
    key: 'tariffs',
    label: 'Gümrük & İthalat Tarifeleri',
    shortLabel: 'Gümrük Tarifesi',
    positiveEffect: '+Yerli Üretim Koruması & Gümrük Geliri',
    negativeEffect: '-Dış Ticaret Hacmi & Partner İlişkisi',
    defaultRate: DEFAULT_TAX_RATES.tariffs,
    min: 0,
    max: 50,
  },
  {
    key: 'wealth',
    label: 'Lüks Tüketim & Servet Vergisi',
    shortLabel: 'Servet Vergisi',
    positiveEffect: '+Yüksek Gelirlilerden Ek Hazine',
    negativeEffect: '-Yatırım İştahı & İnşaat Hızı',
    defaultRate: DEFAULT_TAX_RATES.wealth,
    min: 0,
    max: 50,
  },
];

export interface TaxImpactPreview {
  netDailyTaxDelta: number;
  estimatedDailyTaxTotal: number;
  treasuryPctDelta: number;
  stabilityDelta: number;
  constructionSpeedPctDelta: number;
  inflationDelta: number;
  growthPctDelta: number;
  populationGrowthDelta: number;
  tradeRelationDelta: number;
  tariffImportCostPct: number;
}

export function clampTaxRates(rates: TaxRates): TaxRates {
  const clamp = (v: number) => Math.max(0, Math.min(50, Math.round(v)));
  return {
    income: clamp(rates.income),
    corporate: clamp(rates.corporate),
    vat: clamp(rates.vat),
    tariffs: clamp(rates.tariffs),
    wealth: clamp(rates.wealth),
  };
}

/**
 * Pure fiscal preview & live effect calculator for all 5 adjustable tax sliders.
 * Returns exact zero deltas at DEFAULT_TAX_RATES so Day-1 macro/HUD baselines remain unchanged.
 */
export function computeTaxImpact(rates: TaxRates, baseDailyFiscalRevenue = 28): TaxImpactPreview {
  const dInc = rates.income - DEFAULT_TAX_RATES.income;
  const dCorp = rates.corporate - DEFAULT_TAX_RATES.corporate;
  const dVat = rates.vat - DEFAULT_TAX_RATES.vat;
  const dTar = rates.tariffs - DEFAULT_TAX_RATES.tariffs;
  const dWlth = rates.wealth - DEFAULT_TAX_RATES.wealth;

  const treasuryPctDelta =
    Math.round((dInc * 0.9 + dCorp * 0.8 + dVat * 0.72 + dTar * 0.45 + dWlth * 0.35) * 10) / 10;

  const netDailyTaxDelta =
    Math.round(((baseDailyFiscalRevenue * treasuryPctDelta) / 100) * 10) / 10;

  const estimatedDailyTaxTotal =
    Math.round(Math.max(1, baseDailyFiscalRevenue + netDailyTaxDelta) * 10) / 10;

  const stabilityDelta = Math.round(-(dInc * 0.42 + dVat * 0.24 + dWlth * 0.1));
  const constructionSpeedPctDelta = Math.round(-(dCorp * 1.45 + dWlth * 0.55));
  const inflationDelta = Math.round((dVat * 0.28 + dTar * 0.14) * 10) / 10;
  const growthPctDelta = Math.round(-(dCorp * 0.08 + dWlth * 0.04 + dInc * 0.02) * 10) / 10;
  const populationGrowthDelta = Math.round(-(dVat * 0.03 + dInc * 0.02) * 100) / 100;
  const tradeRelationDelta = Math.round(-(dTar * 0.85));
  const tariffImportCostPct = Math.round(dTar * 0.9);

  const norm = (n: number) => (Object.is(n, -0) ? 0 : n);

  return {
    netDailyTaxDelta: norm(netDailyTaxDelta),
    estimatedDailyTaxTotal: norm(estimatedDailyTaxTotal),
    treasuryPctDelta: norm(treasuryPctDelta),
    stabilityDelta: norm(stabilityDelta),
    constructionSpeedPctDelta: norm(constructionSpeedPctDelta),
    inflationDelta: norm(inflationDelta),
    growthPctDelta: norm(growthPctDelta),
    populationGrowthDelta: norm(populationGrowthDelta),
    tradeRelationDelta: norm(tradeRelationDelta),
    tariffImportCostPct: norm(tariffImportCostPct),
  };
}

export interface TaxPolicyMeta {
  id: TaxPolicyId;
  label: string;
  treasuryPctDelta: number;
  stabilityDelta: number;
  growthPctDelta: number;
  inflationDelta: number;
  summary: string;
}

export const TAX_POLICIES: readonly TaxPolicyMeta[] = [
  {
    id: 'low',
    label: 'Yatırım Teşvikli (Düşük Vergi)',
    treasuryPctDelta: -12,
    stabilityDelta: 4,
    growthPctDelta: 0.9,
    inflationDelta: 1.2,
    summary: 'Özel sektör ve fabrika yatırımlarını hızlandırır, vergi gelirini azaltır.',
  },
  {
    id: 'balanced',
    label: 'Dengeli Mali Politika',
    treasuryPctDelta: 0,
    stabilityDelta: 0,
    growthPctDelta: 0,
    inflationDelta: 0,
    summary: 'Bütçe disiplini ile sürdürülebilir büyüme arasında denge kurar.',
  },
  {
    id: 'high',
    label: 'Sıkı Maliye (Yüksek Vergi)',
    treasuryPctDelta: 16,
    stabilityDelta: -6,
    growthPctDelta: -0.7,
    inflationDelta: -2.4,
    summary: 'Hazine gelirini ve rezervleri hızla güçlendirir; iç tüketimi ve istikrarı baskılar.',
  },
];

export interface CountryMacroBaseline {
  nominalGdpBillions: number; // e.g., 1520 = $1.52 Trilyon
  worldGdpRank: number;
  gdpPerCapitaUsd: number;
  growthRatePct: number;
  inflationPct: number;
  unemploymentPct: number;
  exportsBillions: number;
  importsBillions: number;
  currentAccountBillions: number;
  centralBankReservesBillions: number;
  publicDebtToGdpPct: number;
}

export interface IndustrialProvinceDef {
  id: string;
  name: string;
  regionLabel: string;
  coastal: boolean;
  maxSlots: number;
}

export interface GeoResourceEndowment {
  id: GeoResourceId;
  name: string;
  shortName: string;
  unit: string;
  available: boolean;
  richnessTier: 'none' | 'limited' | 'strong' | 'abundant';
  regionNote: string;
  facilityName: string;
  facilityOutputPerLevel: number;
  facilityCostTreasury: number;
  facilityCostConcrete: number;
  facilityCostSteel: number;
  facilityBuildDays: number;
  facilityBonusNote: string;
  /** World market price per unit ($M/day per 1 unit/day traded) */
  exportPricePerUnit: number;
  importPricePerUnit: number;
  /** Daily domestic demand multiplier */
  baseDomesticDemand: number;
}

export interface TradePartnerDef {
  countryId: string;
  isoNumeric: string;
  iso2: string;
  name: string;
  exports: SupplyResourceId[];
  priceMultiplier: number;
}

export interface FacilityCostSpec {
  type: FacilityBuildType;
  label: string;
  treasuryCost: number;
  concreteCost: number;
  steelCost: number;
  timberCost: number;
  buildDays: number;
  coastalOnly: boolean;
  effectsSummary: string;
}

export const INDUSTRIAL_BUILD_SPECS: Record<FacilityBuildType, FacilityCostSpec> = {
  civilian: {
    type: 'civilian',
    label: 'Sivil Fabrika',
    treasuryCost: 80,
    concreteCost: 60,
    steelCost: 45,
    timberCost: 35,
    buildDays: 18,
    coastalOnly: false,
    effectsSummary: '+3,5% İnşaat Hızı · +$18 Mr GSYİH · +Hammadde İşleme & Vergi Geliri',
  },
  military: {
    type: 'military',
    label: 'Askeri Fabrika',
    treasuryCost: 95,
    concreteCost: 50,
    steelCost: 75,
    timberCost: 20,
    buildDays: 20,
    coastalOnly: false,
    effectsSummary: '+14/g Silah/SİHA/Mühimmat · Tüketim: -3/g Petrol, -4/g Çelik',
  },
  shipyard: {
    type: 'shipyard',
    label: 'Tersane (Kıyı)',
    treasuryCost: 110,
    concreteCost: 65,
    steelCost: 80,
    timberCost: 30,
    buildDays: 22,
    coastalOnly: true,
    effectsSummary: '+Donanma & Denizaltı Kapasitesi · +$1,4M/g Deniz Ticareti · +$6 Mr İhracat',
  },
};

export const MAX_CONCURRENT_CONSTRUCTIONS = 5;
export const MAX_RESOURCE_FACILITY_LEVEL = 5;

/** Realistic 2026 Macroeconomic Baselines for Major World Economies */
const COUNTRY_MACRO_2026: Record<string, CountryMacroBaseline> = {
  TUR: {
    nominalGdpBillions: 1520,
    worldGdpRank: 17,
    gdpPerCapitaUsd: 17650,
    growthRatePct: 3.4,
    inflationPct: 21.5,
    unemploymentPct: 8.6,
    exportsBillions: 278,
    importsBillions: 342,
    currentAccountBillions: -24,
    centralBankReservesBillions: 168,
    publicDebtToGdpPct: 29.5,
  },
  USA: {
    nominalGdpBillions: 30450,
    worldGdpRank: 1,
    gdpPerCapitaUsd: 89200,
    growthRatePct: 2.3,
    inflationPct: 2.6,
    unemploymentPct: 4.1,
    exportsBillions: 3180,
    importsBillions: 3960,
    currentAccountBillions: -780,
    centralBankReservesBillions: 245,
    publicDebtToGdpPct: 123.8,
  },
  CHN: {
    nominalGdpBillions: 19680,
    worldGdpRank: 2,
    gdpPerCapitaUsd: 13960,
    growthRatePct: 4.5,
    inflationPct: 1.1,
    unemploymentPct: 5.1,
    exportsBillions: 3620,
    importsBillions: 2680,
    currentAccountBillions: 410,
    centralBankReservesBillions: 3290,
    publicDebtToGdpPct: 88.4,
  },
  DEU: {
    nominalGdpBillions: 4820,
    worldGdpRank: 3,
    gdpPerCapitaUsd: 57100,
    growthRatePct: 1.1,
    inflationPct: 2.2,
    unemploymentPct: 5.9,
    exportsBillions: 1740,
    importsBillions: 1490,
    currentAccountBillions: 245,
    centralBankReservesBillions: 340,
    publicDebtToGdpPct: 63.2,
  },
  JPN: {
    nominalGdpBillions: 4380,
    worldGdpRank: 4,
    gdpPerCapitaUsd: 35400,
    growthRatePct: 1.0,
    inflationPct: 2.1,
    unemploymentPct: 2.5,
    exportsBillions: 745,
    importsBillions: 760,
    currentAccountBillions: 148,
    centralBankReservesBillions: 1255,
    publicDebtToGdpPct: 249.0,
  },
  IND: {
    nominalGdpBillions: 4290,
    worldGdpRank: 5,
    gdpPerCapitaUsd: 2980,
    growthRatePct: 6.5,
    inflationPct: 4.7,
    unemploymentPct: 7.4,
    exportsBillions: 795,
    importsBillions: 865,
    currentAccountBillions: -42,
    centralBankReservesBillions: 685,
    publicDebtToGdpPct: 81.2,
  },
  GBR: {
    nominalGdpBillions: 3690,
    worldGdpRank: 6,
    gdpPerCapitaUsd: 53800,
    growthRatePct: 1.5,
    inflationPct: 2.5,
    unemploymentPct: 4.4,
    exportsBillions: 1090,
    importsBillions: 1185,
    currentAccountBillions: -98,
    centralBankReservesBillions: 188,
    publicDebtToGdpPct: 101.5,
  },
  FRA: {
    nominalGdpBillions: 3260,
    worldGdpRank: 7,
    gdpPerCapitaUsd: 47800,
    growthRatePct: 1.3,
    inflationPct: 2.0,
    unemploymentPct: 7.3,
    exportsBillions: 1040,
    importsBillions: 1110,
    currentAccountBillions: -28,
    centralBankReservesBillions: 256,
    publicDebtToGdpPct: 113.4,
  },
  ITA: {
    nominalGdpBillions: 2460,
    worldGdpRank: 8,
    gdpPerCapitaUsd: 41800,
    growthRatePct: 0.9,
    inflationPct: 1.9,
    unemploymentPct: 6.7,
    exportsBillions: 685,
    importsBillions: 642,
    currentAccountBillions: 34,
    centralBankReservesBillions: 262,
    publicDebtToGdpPct: 138.2,
  },
  BRA: {
    nominalGdpBillions: 2380,
    worldGdpRank: 9,
    gdpPerCapitaUsd: 11200,
    growthRatePct: 2.2,
    inflationPct: 4.3,
    unemploymentPct: 6.8,
    exportsBillions: 358,
    importsBillions: 282,
    currentAccountBillions: -36,
    centralBankReservesBillions: 358,
    publicDebtToGdpPct: 78.4,
  },
  CAN: {
    nominalGdpBillions: 2340,
    worldGdpRank: 10,
    gdpPerCapitaUsd: 56400,
    growthRatePct: 1.9,
    inflationPct: 2.2,
    unemploymentPct: 6.2,
    exportsBillions: 590,
    importsBillions: 582,
    currentAccountBillions: -14,
    centralBankReservesBillions: 122,
    publicDebtToGdpPct: 106.4,
  },
  RUS: {
    nominalGdpBillions: 2290,
    worldGdpRank: 11,
    gdpPerCapitaUsd: 15900,
    growthRatePct: 1.8,
    inflationPct: 7.9,
    unemploymentPct: 2.9,
    exportsBillions: 448,
    importsBillions: 315,
    currentAccountBillions: 62,
    centralBankReservesBillions: 615,
    publicDebtToGdpPct: 21.4,
  },
  AUS: {
    nominalGdpBillions: 1860,
    worldGdpRank: 13,
    gdpPerCapitaUsd: 68100,
    growthRatePct: 2.1,
    inflationPct: 2.8,
    unemploymentPct: 4.2,
    exportsBillions: 412,
    importsBillions: 352,
    currentAccountBillions: 18,
    centralBankReservesBillions: 64,
    publicDebtToGdpPct: 49.6,
  },
  SAU: {
    nominalGdpBillions: 1185,
    worldGdpRank: 19,
    gdpPerCapitaUsd: 33400,
    growthRatePct: 3.8,
    inflationPct: 2.1,
    unemploymentPct: 4.8,
    exportsBillions: 338,
    importsBillions: 245,
    currentAccountBillions: 28,
    centralBankReservesBillions: 448,
    publicDebtToGdpPct: 29.8,
  },
  IRN: {
    nominalGdpBillions: 465,
    worldGdpRank: 35,
    gdpPerCapitaUsd: 5210,
    growthRatePct: 2.8,
    inflationPct: 32.4,
    unemploymentPct: 9.2,
    exportsBillions: 108,
    importsBillions: 94,
    currentAccountBillions: 11,
    centralBankReservesBillions: 34,
    publicDebtToGdpPct: 34.5,
  },
  EGY: {
    nominalGdpBillions: 410,
    worldGdpRank: 39,
    gdpPerCapitaUsd: 3680,
    growthRatePct: 4.1,
    inflationPct: 18.2,
    unemploymentPct: 7.1,
    exportsBillions: 56,
    importsBillions: 88,
    currentAccountBillions: -14,
    centralBankReservesBillions: 48,
    publicDebtToGdpPct: 89.0,
  },
  KAZ: {
    nominalGdpBillions: 305,
    worldGdpRank: 46,
    gdpPerCapitaUsd: 15100,
    growthRatePct: 4.6,
    inflationPct: 7.4,
    unemploymentPct: 4.7,
    exportsBillions: 84,
    importsBillions: 62,
    currentAccountBillions: 4,
    centralBankReservesBillions: 104,
    publicDebtToGdpPct: 24.2,
  },
  GRC: {
    nominalGdpBillions: 268,
    worldGdpRank: 51,
    gdpPerCapitaUsd: 25900,
    growthRatePct: 2.2,
    inflationPct: 2.4,
    unemploymentPct: 9.6,
    exportsBillions: 108,
    importsBillions: 118,
    currentAccountBillions: -12,
    centralBankReservesBillions: 15,
    publicDebtToGdpPct: 148.5,
  },
  UKR: {
    nominalGdpBillions: 198,
    worldGdpRank: 57,
    gdpPerCapitaUsd: 5520,
    growthRatePct: 3.1,
    inflationPct: 8.6,
    unemploymentPct: 14.2,
    exportsBillions: 52,
    importsBillions: 84,
    currentAccountBillions: -19,
    centralBankReservesBillions: 42,
    publicDebtToGdpPct: 92.4,
  },
  AZE: {
    nominalGdpBillions: 82,
    worldGdpRank: 76,
    gdpPerCapitaUsd: 8040,
    growthRatePct: 3.2,
    inflationPct: 4.2,
    unemploymentPct: 5.4,
    exportsBillions: 36,
    importsBillions: 19,
    currentAccountBillions: 8,
    centralBankReservesBillions: 71,
    publicDebtToGdpPct: 21.0,
  },
  ESP: {
    nominalGdpBillions: 1790,
    worldGdpRank: 15,
    gdpPerCapitaUsd: 36680,
    growthRatePct: 2.5,
    inflationPct: 2.3,
    unemploymentPct: 10.6,
    exportsBillions: 448,
    importsBillions: 465,
    currentAccountBillions: 42,
    centralBankReservesBillions: 108,
    publicDebtToGdpPct: 103.5,
  },
  KOR: {
    nominalGdpBillions: 1910,
    worldGdpRank: 13,
    gdpPerCapitaUsd: 36950,
    growthRatePct: 2.2,
    inflationPct: 2.1,
    unemploymentPct: 2.9,
    exportsBillions: 685,
    importsBillions: 632,
    currentAccountBillions: 78,
    centralBankReservesBillions: 416,
    publicDebtToGdpPct: 52.8,
  },
  POL: {
    nominalGdpBillions: 915,
    worldGdpRank: 21,
    gdpPerCapitaUsd: 25000,
    growthRatePct: 3.4,
    inflationPct: 3.8,
    unemploymentPct: 3.1,
    exportsBillions: 392,
    importsBillions: 386,
    currentAccountBillions: 14,
    centralBankReservesBillions: 215,
    publicDebtToGdpPct: 54.6,
  },
  ISR: {
    nominalGdpBillions: 550,
    worldGdpRank: 28,
    gdpPerCapitaUsd: 55550,
    growthRatePct: 3.0,
    inflationPct: 2.9,
    unemploymentPct: 3.4,
    exportsBillions: 168,
    importsBillions: 142,
    currentAccountBillions: 22,
    centralBankReservesBillions: 214,
    publicDebtToGdpPct: 66.2,
  },
  PAK: {
    nominalGdpBillions: 395,
    worldGdpRank: 41,
    gdpPerCapitaUsd: 1612,
    growthRatePct: 3.3,
    inflationPct: 11.4,
    unemploymentPct: 6.2,
    exportsBillions: 38,
    importsBillions: 62,
    currentAccountBillions: -4,
    centralBankReservesBillions: 18,
    publicDebtToGdpPct: 71.5,
  },
  TWN: {
    nominalGdpBillions: 815,
    worldGdpRank: 22,
    gdpPerCapitaUsd: 34830,
    growthRatePct: 3.4,
    inflationPct: 1.9,
    unemploymentPct: 3.3,
    exportsBillions: 478,
    importsBillions: 382,
    currentAccountBillions: 104,
    centralBankReservesBillions: 578,
    publicDebtToGdpPct: 27.4,
  },
  CHE: {
    nominalGdpBillions: 945,
    worldGdpRank: 20,
    gdpPerCapitaUsd: 105000,
    growthRatePct: 1.7,
    inflationPct: 1.1,
    unemploymentPct: 2.4,
    exportsBillions: 438,
    importsBillions: 356,
    currentAccountBillions: 76,
    centralBankReservesBillions: 912,
    publicDebtToGdpPct: 37.8,
  },
  HUN: {
    nominalGdpBillions: 235,
    worldGdpRank: 54,
    gdpPerCapitaUsd: 24480,
    growthRatePct: 2.8,
    inflationPct: 4.1,
    unemploymentPct: 4.3,
    exportsBillions: 164,
    importsBillions: 158,
    currentAccountBillions: 5,
    centralBankReservesBillions: 48,
    publicDebtToGdpPct: 73.2,
  },
  ETH: {
    nominalGdpBillions: 165,
    worldGdpRank: 61,
    gdpPerCapitaUsd: 1270,
    growthRatePct: 6.2,
    inflationPct: 16.5,
    unemploymentPct: 7.8,
    exportsBillions: 11,
    importsBillions: 22,
    currentAccountBillions: -6,
    centralBankReservesBillions: 6,
    publicDebtToGdpPct: 38.4,
  },
  AFG: {
    nominalGdpBillions: 17,
    worldGdpRank: 128,
    gdpPerCapitaUsd: 392,
    growthRatePct: 2.4,
    inflationPct: 6.8,
    unemploymentPct: 14.5,
    exportsBillions: 2,
    importsBillions: 7,
    currentAccountBillions: -3,
    centralBankReservesBillions: 3,
    publicDebtToGdpPct: 12.5,
  },
};

export function getCountryMacroBaseline(country: CountryData): CountryMacroBaseline {
  if (COUNTRY_MACRO_2026[country.id]) {
    return COUNTRY_MACRO_2026[country.id];
  }

  const gdp = Math.max(1, Math.round(country.gdp));
  const pop = Math.max(0.05, country.population);
  const perCapita = Math.max(350, Math.round((gdp * 1000) / pop));
  const exportsBillions = Math.max(1, Math.round(gdp * 0.28));
  const importsBillions = Math.max(1, Math.round(gdp * 0.30));
  const rank =
    gdp > 1000 ? 22 : gdp > 500 ? 34 : gdp > 200 ? 54 : gdp > 80 ? 78 : gdp > 20 ? 112 : 148;

  return {
    nominalGdpBillions: gdp,
    worldGdpRank: rank,
    gdpPerCapitaUsd: perCapita,
    growthRatePct: 2.8,
    inflationPct: 4.9,
    unemploymentPct: 6.5,
    exportsBillions,
    importsBillions,
    currentAccountBillions: exportsBillions - importsBillions,
    centralBankReservesBillions: Math.max(1, Math.round(gdp * 0.16)),
    publicDebtToGdpPct: 52.0,
  };
}

const COUNTRY_PROVINCES: Record<string, IndustrialProvinceDef[]> = {
  TUR: [
    { id: 'tr_ist', name: 'İstanbul', regionLabel: 'Marmara · Kıyı', coastal: true, maxSlots: 12 },
    { id: 'tr_koc', name: 'Kocaeli / Gebze', regionLabel: 'Marmara · Sanayi & Kıyı', coastal: true, maxSlots: 10 },
    { id: 'tr_ank', name: 'Ankara', regionLabel: 'İç Anadolu · Savunma & Başkent', coastal: false, maxSlots: 10 },
    { id: 'tr_izm', name: 'İzmir / Aliağa', regionLabel: 'Ege · Liman & Kıyı', coastal: true, maxSlots: 9 },
    { id: 'tr_bur', name: 'Bursa / Gemlik', regionLabel: 'Marmara · Otomotiv & Kıyı', coastal: true, maxSlots: 8 },
    { id: 'tr_mer', name: 'Mersin / Adana', regionLabel: 'Akdeniz · Liman & Kıyı', coastal: true, maxSlots: 8 },
    { id: 'tr_kon', name: 'Konya', regionLabel: 'İç Anadolu · İç Bölge', coastal: false, maxSlots: 7 },
    { id: 'tr_gaz', name: 'Gaziantep', regionLabel: 'Güneydoğu · İç Sanayi', coastal: false, maxSlots: 7 },
    { id: 'tr_sam', name: 'Samsun', regionLabel: 'Karadeniz · Liman & Kıyı', coastal: true, maxSlots: 6 },
    { id: 'tr_esk', name: 'Eskişehir', regionLabel: 'İç Anadolu · Havacılık & Bor', coastal: false, maxSlots: 6 },
  ],
  USA: [
    { id: 'us_tx', name: 'Houston / Teksas', regionLabel: 'Körfez · Kıyı & Enerji', coastal: true, maxSlots: 14 },
    { id: 'us_ca', name: 'Los Angeles / Kaliforniya', regionLabel: 'Pasifik · Kıyı & Teknoloji', coastal: true, maxSlots: 14 },
    { id: 'us_va', name: 'Norfolk / Virginia', regionLabel: 'Atlantik · Tersane & Kıyı', coastal: true, maxSlots: 12 },
    { id: 'us_mi', name: 'Detroit / Michigan', regionLabel: 'Orta Batı · İç Sanayi', coastal: false, maxSlots: 11 },
    { id: 'us_oh', name: 'Columbus / Ohio', regionLabel: 'Orta Batı · İç Bölge', coastal: false, maxSlots: 10 },
  ],
  DEU: [
    { id: 'de_hh', name: 'Hamburg', regionLabel: 'Kuzey Denizi · Kıyı & Liman', coastal: true, maxSlots: 10 },
    { id: 'de_nrw', name: 'Ruhr / Kuzey Ren', regionLabel: 'Batı · İç Ağır Sanayi', coastal: false, maxSlots: 12 },
    { id: 'de_by', name: 'Münih / Bavyera', regionLabel: 'Güney · İç Teknoloji', coastal: false, maxSlots: 10 },
    { id: 'de_sh', name: 'Kiel', regionLabel: 'Baltık · Kıyı & Tersane', coastal: true, maxSlots: 8 },
  ],
  IRN: [
    { id: 'ir_teh', name: 'Tahran', regionLabel: 'Merkez · İç Sanayi', coastal: false, maxSlots: 10 },
    { id: 'ir_ban', name: 'Bender Abbas', regionLabel: 'Basra Körfezi · Kıyı', coastal: true, maxSlots: 9 },
    { id: 'ir_isf', name: 'İsfahan', regionLabel: 'Merkez · İç Savunma', coastal: false, maxSlots: 8 },
    { id: 'ir_khu', name: 'Huzistan / Abadan', regionLabel: 'Körfez · Kıyı & Petrol', coastal: true, maxSlots: 9 },
  ],
  SAU: [
    { id: 'sa_riy', name: 'Riyad', regionLabel: 'Necid · İç Başkent', coastal: false, maxSlots: 10 },
    { id: 'sa_jed', name: 'Cidde', regionLabel: 'Kızıldeniz · Kıyı & Liman', coastal: true, maxSlots: 9 },
    { id: 'sa_dam', name: 'Dammam / Cubeyl', regionLabel: 'Basra Körfezi · Kıyı & Enerji', coastal: true, maxSlots: 10 },
  ],
  RUS: [
    { id: 'ru_msk', name: 'Moskova', regionLabel: 'Merkez · İç Bölge', coastal: false, maxSlots: 12 },
    { id: 'ru_spb', name: 'St. Petersburg', regionLabel: 'Baltık · Kıyı & Tersane', coastal: true, maxSlots: 10 },
    { id: 'ru_ekb', name: 'Yekaterinburg / Ural', regionLabel: 'Ural · İç Ağır Sanayi', coastal: false, maxSlots: 10 },
    { id: 'ru_vvo', name: 'Vladivostok', regionLabel: 'Pasifik · Kıyı', coastal: true, maxSlots: 8 },
  ],
  KAZ: [
    { id: 'kz_ast', name: 'Astana', regionLabel: 'Kuzey · İç Başkent', coastal: false, maxSlots: 8 },
    { id: 'kz_alm', name: 'Almatı', regionLabel: 'Güneydoğu · İç Sanayi', coastal: false, maxSlots: 8 },
    { id: 'kz_akt', name: 'Aktau / Mangıstav', regionLabel: 'İç Havza · Enerji (Denize Kıyısız)', coastal: false, maxSlots: 7 },
  ],
};

export function getCountryIndustrialProvinces(country: CountryData): IndustrialProvinceDef[] {
  const landlocked = isLandlockedCountry(country.id);
  if (COUNTRY_PROVINCES[country.id]) {
    return landlocked
      ? COUNTRY_PROVINCES[country.id].map((p) => ({ ...p, coastal: false }))
      : COUNTRY_PROVINCES[country.id];
  }
  const slug = country.id.toLowerCase();
  return [
    {
      id: `${slug}_cap`,
      name: `${country.name} Merkez Sanayi Bölgesi`,
      regionLabel: 'Başkent · İç Bölge',
      coastal: false,
      maxSlots: 9,
    },
    {
      id: `${slug}_port`,
      name: landlocked
        ? `${country.name} Lojistik & Demiryolu Havzası`
        : `${country.name} Ana Liman & Kıyı Havzası`,
      regionLabel: landlocked ? 'İç Lojistik · Denize Kıyısız' : 'Kıyı Şeridi · Deniz Ticareti',
      coastal: !landlocked,
      maxSlots: 8,
    },
    {
      id: `${slug}_north`,
      name: `${country.name} Ağır Sanayi Havzası`,
      regionLabel: 'İç Bölge · Üretim',
      coastal: false,
      maxSlots: 7,
    },
  ];
}

type CountryGeoRule = Record<
  GeoResourceId,
  {
    available: boolean;
    tier: 'none' | 'limited' | 'strong' | 'abundant';
    regionNote: string;
    facilityName?: string;
  }
>;

const BASE_GEO_META: Record<
  GeoResourceId,
  Omit<GeoResourceEndowment, 'available' | 'richnessTier' | 'regionNote'>
> = {
  rare_earth: {
    id: 'rare_earth',
    name: 'Bor & Nadir Toprak Elementleri',
    shortName: 'Bor / NTE',
    unit: 'birim',
    facilityName: 'Bor İşleme ve NTE Rafineri Tesisi',
    facilityOutputPerLevel: 22,
    facilityCostTreasury: 95,
    facilityCostConcrete: 55,
    facilityCostSteel: 60,
    facilityBuildDays: 18,
    facilityBonusNote: 'Yüksek ihracat geliri & +2% Teknoloji Hızı',
    exportPricePerUnit: 0.24,
    importPricePerUnit: 0.30,
    baseDomesticDemand: 14,
  },
  steel: {
    id: 'steel',
    name: 'Krom, Bakır & Demir Cevheri',
    shortName: 'Demir & Çelik',
    unit: 'ton',
    facilityName: 'Ağır Metal ve Çelik Döküm Tesisi',
    facilityOutputPerLevel: 26,
    facilityCostTreasury: 85,
    facilityCostConcrete: 50,
    facilityCostSteel: 45,
    facilityBuildDays: 16,
    facilityBonusNote: 'Sanayi & savunma üretimi için temel metal arzı',
    exportPricePerUnit: 0.14,
    importPricePerUnit: 0.18,
    baseDomesticDemand: 32,
  },
  timber: {
    id: 'timber',
    name: 'Kereste & Orman Ürünleri',
    shortName: 'Kereste',
    unit: 'm³',
    facilityName: 'Endüstriyel Kereste ve Kâğıt Fabrikası',
    facilityOutputPerLevel: 24,
    facilityCostTreasury: 65,
    facilityCostConcrete: 35,
    facilityCostSteel: 30,
    facilityBuildDays: 14,
    facilityBonusNote: 'İnşaat, kâğıt ve sivil mobilya sanayii hammaddesi',
    exportPricePerUnit: 0.09,
    importPricePerUnit: 0.12,
    baseDomesticDemand: 24,
  },
  concrete: {
    id: 'concrete',
    name: 'Beton, Çimento & Mermer',
    shortName: 'Beton / Çimento',
    unit: 'ton',
    facilityName: 'Çimento ve Yapı Malzemeleri Fabrikası',
    facilityOutputPerLevel: 30,
    facilityCostTreasury: 70,
    facilityCostConcrete: 30,
    facilityCostSteel: 40,
    facilityBuildDays: 14,
    facilityBonusNote: '+4% Ulusal İnşaat Hızı & yapı ihracatı',
    exportPricePerUnit: 0.10,
    importPricePerUnit: 0.14,
    baseDomesticDemand: 34,
  },
  oil: {
    id: 'oil',
    name: 'Petrol & Doğalgaz',
    shortName: 'Petrol / Gaz',
    unit: 'varil',
    facilityName: 'Petrol Kuyusu ve Doğalgaz Platformu',
    facilityOutputPerLevel: 18,
    facilityCostTreasury: 110,
    facilityCostConcrete: 60,
    facilityCostSteel: 70,
    facilityBuildDays: 20,
    facilityBonusNote: 'Enerji arz güvenliği ve yakıt bağımsızlığı',
    exportPricePerUnit: 0.22,
    importPricePerUnit: 0.27,
    baseDomesticDemand: 48,
  },
  uranium: {
    id: 'uranium',
    name: 'Uranyum & Nükleer Yakıt',
    shortName: 'Uranyum',
    unit: 'kg',
    facilityName: 'Uranyum Madeni ve Zenginleştirme Tesisi',
    facilityOutputPerLevel: 14,
    facilityCostTreasury: 135,
    facilityCostConcrete: 65,
    facilityCostSteel: 75,
    facilityBuildDays: 24,
    facilityBonusNote: 'Nükleer enerji yakıtı & yüksek stratejik ihracat',
    exportPricePerUnit: 0.34,
    importPricePerUnit: 0.42,
    baseDomesticDemand: 12,
  },
};

const COUNTRY_GEO_RULES: Record<string, CountryGeoRule> = {
  TUR: {
    rare_earth: {
      available: true,
      tier: 'abundant',
      regionNote: "Dünya Rezervinin %73'ü — Eskişehir / Balıkesir / Kütahya",
    },
    steel: {
      available: true,
      tier: 'strong',
      regionNote: 'Krom, Bakır & Demir — Elazığ, Artvin, Sivas / Divriği',
    },
    timber: {
      available: true,
      tier: 'strong',
      regionNote: 'Karadeniz & Toroslar Orman Havzaları',
    },
    concrete: {
      available: true,
      tier: 'abundant',
      regionNote: 'Tüm Anadolu — Çimento, Kireçtaşı & Mermer Havzaları',
    },
    oil: {
      available: true,
      tier: 'limited',
      regionNote: 'Sınırlı Rezerv — Gabar / Batman & Sakarya Gaz Sahası',
    },
    uranium: {
      available: false,
      tier: 'none',
      regionNote: 'Bu kaynak ülke topraklarında bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
  },
  IRN: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari Bor / NTE yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'strong', regionNote: 'Kerman & Yezd Demir-Bakır Kuşağı' },
    timber: { available: true, tier: 'limited', regionNote: 'Hazar Kıyısı Ormanları' },
    concrete: { available: true, tier: 'strong', regionNote: 'Zagros Çimento ve Taş Ocakları' },
    oil: { available: true, tier: 'abundant', regionNote: 'Huzistan & Güney Pars Dev Petrol/Gaz Sahaları' },
    uranium: { available: true, tier: 'strong', regionNote: 'Saghand & Gachin Uranyum Madenleri' },
  },
  KAZ: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari Bor yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'strong', regionNote: 'Karaganda & Kostanay Demir-Krom Havzası' },
    timber: { available: true, tier: 'limited', regionNote: 'Doğu Kazakistan Orman Kuşağı' },
    concrete: { available: true, tier: 'strong', regionNote: 'Orta Bozkır Yapı Malzemeleri' },
    oil: { available: true, tier: 'abundant', regionNote: 'Tengiz & Kaşagan Dev Petrol/Gaz Sahaları' },
    uranium: { available: true, tier: 'abundant', regionNote: "Dünya #1 Uranyum Üreticisi — Türkistan Havzası" },
  },
  RUS: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari Bor yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'abundant', regionNote: 'Kursk & Ural Dev Demir-Çelik Kuşağı' },
    timber: { available: true, tier: 'abundant', regionNote: 'Sibirya Tayga Ormanları' },
    concrete: { available: true, tier: 'strong', regionNote: 'Volga & Ural Çimento Tesisleri' },
    oil: { available: true, tier: 'abundant', regionNote: 'Batı Sibirya & Yamal Dev Petrol/Gaz Sahaları' },
    uranium: { available: true, tier: 'abundant', regionNote: 'Transbaykal & Sibirya Uranyum Zenginleştirme' },
  },
  CAN: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari Bor yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'strong', regionNote: 'Labrador & Ontario Demir-Nikel Kuşağı' },
    timber: { available: true, tier: 'abundant', regionNote: 'Britanya Kolumbiyası & Boreal Ormanları' },
    concrete: { available: true, tier: 'strong', regionNote: 'Quebec & Ontario Yapı Havzaları' },
    oil: { available: true, tier: 'abundant', regionNote: 'Alberta Petrol & Doğalgaz Havzaları' },
    uranium: { available: true, tier: 'abundant', regionNote: 'Athabasca Havzası Yüksek Tenörlü Uranyum' },
  },
  SAU: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari Bor yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'limited', regionNote: 'Kuzey Maden Kuşağı (Sınırlı)' },
    timber: {
      available: false,
      tier: 'none',
      regionNote: 'Çöl iklimi nedeniyle kereste kaynağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    concrete: { available: true, tier: 'strong', regionNote: 'Riyad & Hicaz Çimento Havzaları' },
    oil: { available: true, tier: 'abundant', regionNote: 'Gavar & Safaniye Dev Petrol/Gaz Sahaları' },
    uranium: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari zenginleştirme tesisi bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
  },
  USA: {
    rare_earth: { available: true, tier: 'strong', regionNote: 'Kaliforniya Bor & Mountain Pass NTE' },
    steel: { available: true, tier: 'strong', regionNote: 'Minnesota Mesabi Demir & Çelik Kuşağı' },
    timber: { available: true, tier: 'abundant', regionNote: 'Pasifik Kuzeybatı & Güneydoğu Ormanları' },
    concrete: { available: true, tier: 'strong', regionNote: 'Teksas & Midwest Çimento Havzaları' },
    oil: { available: true, tier: 'abundant', regionNote: 'Permian & Meksika Körfezi Dev Petrol/Gaz' },
    uranium: { available: true, tier: 'strong', regionNote: 'Wyoming & Teksas Uranyum Yatakları' },
  },
  CHN: {
    rare_earth: { available: true, tier: 'abundant', regionNote: 'İç Moğolistan Bayan Obo NTE Lideri' },
    steel: { available: true, tier: 'abundant', regionNote: 'Hebei & Liaoning Dev Demir-Çelik Havzası' },
    timber: { available: true, tier: 'strong', regionNote: 'Kuzeydoğu & Güney Orman Kuşağı' },
    concrete: { available: true, tier: 'abundant', regionNote: 'Yangtze Çimento Üretim Üssü' },
    oil: { available: true, tier: 'limited', regionNote: 'Daqing & Tarım Havzası (Yüksek İthalat İhtiyacı)' },
    uranium: { available: true, tier: 'strong', regionNote: 'Sincan & İç Moğolistan Uranyum Yatakları' },
  },
  DEU: {
    rare_earth: {
      available: false,
      tier: 'none',
      regionNote: 'Bor / NTE rezervi bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    steel: { available: true, tier: 'strong', regionNote: 'Ruhr & Saarland Çelik Sanayii' },
    timber: { available: true, tier: 'strong', regionNote: 'Kara Orman & Bavyera Ormancılığı' },
    concrete: { available: true, tier: 'strong', regionNote: 'Kuzey Ren & Bavyera Çimento' },
    oil: {
      available: false,
      tier: 'none',
      regionNote: 'Ticari ölçekli petrol/gaz sahası bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
    uranium: {
      available: false,
      tier: 'none',
      regionNote: 'Uranyum üretimi bulunmuyor — Küresel Pazardan İthal Edilebilir',
    },
  },
  AUS: {
    rare_earth: { available: true, tier: 'strong', regionNote: 'Batı Avustralya NTE & Lityum Kuşağı' },
    steel: { available: true, tier: 'abundant', regionNote: 'Pilbara Dev Demir Cevheri Havzası' },
    timber: { available: true, tier: 'strong', regionNote: 'Tazmanya & Doğu Ormanları' },
    concrete: { available: true, tier: 'strong', regionNote: 'Doğu Kıyısı Çimento Havzaları' },
    oil: { available: true, tier: 'strong', regionNote: 'Kuzeybatı Sahanlığı LNG & Petrol' },
    uranium: { available: true, tier: 'abundant', regionNote: 'Olympic Dam Dev Uranyum Rezervi' },
  },
};

export function getCountryGeoEndowments(country: CountryData): GeoResourceEndowment[] {
  const explicit = COUNTRY_GEO_RULES[country.id];
  const ids: GeoResourceId[] = ['rare_earth', 'steel', 'timber', 'concrete', 'oil', 'uranium'];

  let hash = 0;
  for (let i = 0; i < country.id.length; i++) {
    hash = (hash * 31 + country.id.charCodeAt(i)) >>> 0;
  }
  const isDesertArid =
    ['IRQ', 'ARE', 'KWT', 'QAT', 'OMN', 'JOR', 'YEM', 'BHR', 'LBY', 'EGY', 'DZA', 'MRT', 'NER', 'TCD', 'MLI', 'AFG'].includes(country.id);
  const isOilGasRegion =
    ['IRQ', 'ARE', 'KWT', 'QAT', 'OMN', 'AZE', 'TKM', 'UZB', 'NOR', 'GBR', 'BRA', 'MEX', 'VEN', 'NGA', 'DZA', 'LBY', 'AGO', 'IDN', 'MYS', 'EGY', 'GUY', 'ARG', 'COL'].includes(country.id);
  const isUraniumBelt =
    ['NAM', 'NER', 'UZB', 'ZAF', 'UKR', 'BRA', 'IND', 'PAK', 'MNG', 'TZA', 'MWI'].includes(country.id);
  const isRareEarthBelt =
    ['BRA', 'VNM', 'IND', 'ZAF', 'MYS', 'GRL', 'NOR', 'SWE', 'TZA', 'AFG', 'MMR'].includes(country.id);
  const isTimberRich =
    ['BRA', 'SWE', 'FIN', 'NOR', 'IDN', 'MYS', 'COD', 'COG', 'GAB', 'CMR', 'PER', 'COL', 'CHL', 'JPN', 'FRA', 'POL', 'AUT', 'ROU', 'UKR', 'BLR', 'NZL', 'PNG'].includes(country.id);

  return ids.map((id) => {
    const base = BASE_GEO_META[id];
    if (explicit) {
      const r = explicit[id];
      return {
        ...base,
        available: r.available,
        richnessTier: r.tier,
        regionNote: r.regionNote,
      };
    }

    if (id === 'concrete') {
      return {
        ...base,
        available: true,
        richnessTier: 'strong',
        regionNote: `${country.name} Yerel Çimento & Yapı Havzaları`,
      };
    }
    if (id === 'timber') {
      const avail = !isDesertArid;
      return {
        ...base,
        available: avail,
        richnessTier: isTimberRich ? 'abundant' : avail ? 'strong' : 'none',
        regionNote: avail
          ? `${country.name} Orman ve Kereste Havzası`
          : 'Kurak/çöl iklimi nedeniyle kereste kaynağı bulunmuyor — Küresel Pazardan İthal Edilebilir',
      };
    }
    if (id === 'oil') {
      const avail = isOilGasRegion || (!['CHE', 'JPN', 'KOR', 'TWN', 'SGP', 'ISL', 'LUX', 'BEL', 'PRT', 'SWE', 'FIN', 'GRC', 'HUN', 'AUT', 'CZE', 'SVK', 'ETH', 'MAR'].includes(country.id) && hash % 3 !== 0);
      return {
        ...base,
        available: avail,
        richnessTier: isOilGasRegion ? 'abundant' : avail ? 'limited' : 'none',
        regionNote: avail
          ? `${country.name} Petrol & Doğalgaz Havzası`
          : 'Ticari ölçekli petrol/gaz sahası bulunmuyor — Küresel Pazardan İthal Edilebilir',
      };
    }
    if (id === 'uranium') {
      const avail = isUraniumBelt;
      return {
        ...base,
        available: avail,
        richnessTier: avail ? 'strong' : 'none',
        regionNote: avail
          ? `${country.name} Uranyum Maden Havzası`
          : 'Bu kaynak ülke topraklarında bulunmuyor — Küresel Pazardan İthal Edilebilir',
      };
    }
    if (id === 'rare_earth') {
      const avail = isRareEarthBelt;
      return {
        ...base,
        available: avail,
        richnessTier: avail ? 'strong' : 'none',
        regionNote: avail
          ? `${country.name} Nadir Element & Kritik Mineral Havzası`
          : 'Bu kaynak ülke topraklarında bulunmuyor — Küresel Pazardan İthal Edilebilir',
      };
    }
    // steel
    const steelAvail = !['QAT', 'KWT', 'BHR', 'SGP', 'MLT', 'MDV'].includes(country.id) && hash % 5 !== 1;
    return {
      ...base,
      available: steelAvail,
      richnessTier: steelAvail ? 'strong' : 'none',
      regionNote: steelAvail
        ? `${country.name} Metal & Demir Cevheri Yatakları`
        : 'Ağır metal rezervi bulunmuyor — Küresel Pazardan İthal Edilebilir',
    };
  });
}

/** Major global suppliers available on the Global Resource Market */
export const GLOBAL_TRADE_SUPPLIERS: readonly TradePartnerDef[] = [
  {
    countryId: 'AZE',
    isoNumeric: '031',
    iso2: 'az',
    name: 'Azerbaycan',
    exports: ['oil', 'natural_gas', 'concrete'],
    priceMultiplier: 0.92,
  },
  {
    countryId: 'KAZ',
    isoNumeric: '398',
    iso2: 'kz',
    name: 'Kazakistan',
    exports: ['uranium', 'oil', 'natural_gas', 'chrome', 'steel'],
    priceMultiplier: 0.94,
  },
  {
    countryId: 'IRQ',
    isoNumeric: '368',
    iso2: 'iq',
    name: 'Irak',
    exports: ['oil', 'natural_gas'],
    priceMultiplier: 0.93,
  },
  {
    countryId: 'QAT',
    isoNumeric: '634',
    iso2: 'qa',
    name: 'Katar',
    exports: ['natural_gas', 'oil'],
    priceMultiplier: 0.95,
  },
  {
    countryId: 'RUS',
    isoNumeric: '643',
    iso2: 'ru',
    name: 'Rusya',
    exports: ['oil', 'natural_gas', 'uranium', 'timber', 'steel', 'chrome'],
    priceMultiplier: 0.96,
  },
  {
    countryId: 'SAU',
    isoNumeric: '682',
    iso2: 'sa',
    name: 'Suudi Arabistan',
    exports: ['oil', 'natural_gas', 'concrete'],
    priceMultiplier: 1.0,
  },
  {
    countryId: 'CAN',
    isoNumeric: '124',
    iso2: 'ca',
    name: 'Kanada',
    exports: ['uranium', 'timber', 'oil', 'natural_gas', 'steel'],
    priceMultiplier: 1.04,
  },
  {
    countryId: 'CHN',
    isoNumeric: '156',
    iso2: 'cn',
    name: 'Çin',
    exports: ['rare_earth', 'steel', 'chrome', 'concrete'],
    priceMultiplier: 0.95,
  },
  {
    countryId: 'TUR',
    isoNumeric: '792',
    iso2: 'tr',
    name: 'Türkiye',
    exports: ['rare_earth', 'chrome', 'concrete', 'steel', 'timber'],
    priceMultiplier: 0.95,
  },
  {
    countryId: 'DEU',
    isoNumeric: '276',
    iso2: 'de',
    name: 'Almanya',
    exports: ['steel', 'timber', 'concrete'],
    priceMultiplier: 1.06,
  },
  {
    countryId: 'USA',
    isoNumeric: '840',
    iso2: 'us',
    name: 'ABD',
    exports: ['oil', 'natural_gas', 'uranium', 'timber', 'rare_earth'],
    priceMultiplier: 1.05,
  },
  {
    countryId: 'ISR',
    isoNumeric: '376',
    iso2: 'il',
    name: 'İsrail',
    exports: ['oil', 'natural_gas', 'rare_earth'],
    priceMultiplier: 1.0,
  },
  {
    countryId: 'GRC',
    isoNumeric: '300',
    iso2: 'gr',
    name: 'Yunanistan',
    exports: ['concrete', 'steel'],
    priceMultiplier: 1.02,
  },
  {
    countryId: 'TWN',
    isoNumeric: '158',
    iso2: 'tw',
    name: 'Tayvan',
    exports: [],
    priceMultiplier: 0.96,
  },
  {
    countryId: 'KOR',
    isoNumeric: '410',
    iso2: 'kr',
    name: 'Güney Kore',
    exports: ['steel'],
    priceMultiplier: 0.97,
  },
  {
    countryId: 'JPN',
    isoNumeric: '392',
    iso2: 'jp',
    name: 'Japonya',
    exports: ['steel'],
    priceMultiplier: 1.02,
  },
  {
    countryId: 'ITA',
    isoNumeric: '380',
    iso2: 'it',
    name: 'İtalya',
    exports: ['concrete', 'steel'],
    priceMultiplier: 1.0,
  },
  {
    countryId: 'BGR',
    isoNumeric: '100',
    iso2: 'bg',
    name: 'Bulgaristan',
    exports: ['timber', 'concrete'],
    priceMultiplier: 0.95,
  },
];

export interface SupplyResourceEndowment {
  id: SupplyResourceId;
  name: string;
  shortName: string;
  unit: string;
  available: boolean;
  richnessTier: 'none' | 'limited' | 'strong' | 'abundant';
  regionNote: string;
  facilityName: string;
  facilityOutputPerLevel: number;
  facilityCostTreasury: number;
  facilityCostConcrete: number;
  facilityCostSteel: number;
  facilityBuildDays: number;
  facilityBonusNote: string;
  exportPricePerUnit: number;
  importPricePerUnit: number;
  baseDomesticDemand: number;
}

const EXTRA_SUPPLY_BASE: Record<
  'natural_gas' | 'chrome',
  Omit<SupplyResourceEndowment, 'available' | 'richnessTier' | 'regionNote'>
> = {
  natural_gas: {
    id: 'natural_gas',
    name: 'Doğalgaz & LNG',
    shortName: 'Doğalgaz',
    unit: 'Mm³',
    facilityName: 'Doğalgaz Çıkarma & LNG Terminali',
    facilityOutputPerLevel: 20,
    facilityCostTreasury: 105,
    facilityCostConcrete: 55,
    facilityCostSteel: 65,
    facilityBuildDays: 19,
    facilityBonusNote: 'Sanayi & elektrik santrali yakıt güvenliği',
    exportPricePerUnit: 0.21,
    importPricePerUnit: 0.26,
    baseDomesticDemand: 52,
  },
  chrome: {
    id: 'chrome',
    name: 'Krom Cevheri',
    shortName: 'Krom',
    unit: 'ton',
    facilityName: 'Krom Madeni ve Ferrokrom Tesisi',
    facilityOutputPerLevel: 24,
    facilityCostTreasury: 80,
    facilityCostConcrete: 45,
    facilityCostSteel: 40,
    facilityBuildDays: 16,
    facilityBonusNote: 'Paslanmaz çelik & zırh alaşımı ihracatı',
    exportPricePerUnit: 0.18,
    importPricePerUnit: 0.23,
    baseDomesticDemand: 18,
  },
};

export function getCountrySupplyEndowments(country: CountryData): SupplyResourceEndowment[] {
  const base6 = getCountryGeoEndowments(country);
  const byId = new Map<SupplyResourceId, SupplyResourceEndowment>();
  for (const item of base6) {
    byId.set(item.id, item);
  }

  // Country-specific Natural Gas & Chrome endowments
  let gasAvail = true;
  let gasTier: SupplyResourceEndowment['richnessTier'] = 'limited';
  let gasNote = `${country.name} Yerel Doğalgaz Havzası`;
  let chromeAvail = false;
  let chromeTier: SupplyResourceEndowment['richnessTier'] = 'none';
  let chromeNote = 'Ticari krom yatağı bulunmuyor — Küresel Pazardan İthal Edilebilir';

  if (country.id === 'TUR') {
    gasAvail = true;
    gasTier = 'limited';
    gasNote = 'Sakarya Gaz Sahası (Zonguldak) & Trakya — Kısmi Yerli Üretim';
    chromeAvail = true;
    chromeTier = 'abundant';
    chromeNote = 'Dünya İlk 4 — Elazığ (Guleman), Muğla, Bursa & Eskişehir';
  } else if (['RUS', 'IRN', 'QAT', 'USA', 'AZE', 'KAZ', 'SAU', 'CAN', 'AUS'].includes(country.id)) {
    gasAvail = true;
    gasTier = 'abundant';
    gasNote = `${country.name} Dev Doğalgaz & LNG Havzaları`;
    if (['KAZ', 'RUS', 'IND', 'CHN'].includes(country.id)) {
      chromeAvail = true;
      chromeTier = 'abundant';
      chromeNote = `${country.name} Yüksek Tenörlü Krom Kuşağı`;
    }
  } else if (['DEU', 'JPN', 'FRA', 'ITA', 'GRC'].includes(country.id)) {
    gasAvail = false;
    gasTier = 'none';
    gasNote = 'Doğalgaz rezervi bulunmuyor — Küresel Pazardan İthal Edilebilir';
  } else if (country.id === 'IND') {
    gasAvail = true;
    gasTier = 'limited';
    gasNote = 'Krishna-Godavari Havzası Doğalgaz';
    chromeAvail = true;
    chromeTier = 'strong';
    chromeNote = 'Odisha Kromit Maden Kuşağı';
  }

  byId.set('natural_gas', {
    ...EXTRA_SUPPLY_BASE.natural_gas,
    available: gasAvail,
    richnessTier: gasTier,
    regionNote: gasNote,
  });
  byId.set('chrome', {
    ...EXTRA_SUPPLY_BASE.chrome,
    available: chromeAvail,
    richnessTier: chromeTier,
    regionNote: chromeNote,
  });

  return SUPPLY_RESOURCE_ORDER.map((id) => byId.get(id)!);
}

export interface EvaluatedTradeSupplier {
  partner: TradePartnerDef;
  relationScore: number;
  statusLabel: string;
  blocked: boolean;
  blockReason?: string;
  hasAgreement: boolean;
  effectiveUnitPriceMultiplier: number;
}

export function getTradeSuppliersForResource(
  playerCountry: CountryData,
  resourceId: SupplyResourceId,
  options?: {
    tariffRelationDelta?: number;
    tariffCostPct?: number;
    activeAgreements?: Set<string>;
    disruptedPartners?: Set<string>;
  }
): EvaluatedTradeSupplier[] {
  const tariffRel = options?.tariffRelationDelta ?? 0;
  const tariffCostMult = 1 + (options?.tariffCostPct ?? 0) / 100;
  const agreements = options?.activeAgreements;
  const disrupted = options?.disruptedPartners;

  return GLOBAL_TRADE_SUPPLIERS.filter(
    (s) => s.countryId !== playerCountry.id && s.exports.includes(resourceId)
  )
    .map((partner) => {
      const rel = getDiplomaticRelation(playerCountry.isoNumeric, partner.isoNumeric);
      const hasAgreement = Boolean(agreements?.has(partner.countryId));
      const isDisrupted = Boolean(disrupted?.has(partner.countryId));
      const adjustedScore = Math.max(
        -100,
        Math.min(100, rel.score + tariffRel + (hasAgreement ? 12 : 0) + (isDisrupted ? -70 : 0))
      );
      const blocked = isDisrupted || rel.score <= -35;
      const agreementDiscount = hasAgreement ? 0.88 : 1.0;

      return {
        partner,
        relationScore: adjustedScore,
        statusLabel: isDisrupted
          ? 'Savaş / Ambargo'
          : hasAgreement && rel.score > -35
            ? `${rel.statusLabel} · Anlaşmalı`
            : rel.statusLabel,
        blocked,
        blockReason: isDisrupted
          ? 'Savaş / Anlaşma Feshi — Ticaret Durduruldu'
          : blocked
            ? 'Yaptırım / Düşman — İthalat Yasak'
            : undefined,
        hasAgreement: hasAgreement && !blocked,
        effectiveUnitPriceMultiplier:
          Math.round(partner.priceMultiplier * agreementDiscount * tariffCostMult * 100) / 100,
      };
    })
    .sort((a, b) => {
      if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
      if (a.hasAgreement !== b.hasAgreement) return a.hasAgreement ? -1 : 1;
      return b.relationScore - a.relationScore;
    });
}

// ============================================================================
// INTERACTIVE MAP PROVINCE CONSTRUCTION RULES (ALL 81 TR PROVINCES + GLOBAL)
// ============================================================================

export function normalizeProvinceLookupKey(name: string): string {
  return name
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

const TUR_COASTAL_PROVINCE_KEYS = new Set<string>([
  'istanbul',
  'izmir',
  'kocaeli',
  'mersin',
  'icel',
  'antalya',
  'samsun',
  'trabzon',
  'hatay',
  'mugla',
  'canakkale',
  'balikesir',
  'bursa',
  'tekirdag',
  'kirklareli',
  'sakarya',
  'duzce',
  'zonguldak',
  'bartin',
  'kastamonu',
  'sinop',
  'ordu',
  'giresun',
  'rize',
  'artvin',
  'aydin',
  'adana',
  'yalova',
  'edirne',
]);

const TUR_HUB_SPECS: Record<string, { maxSlots: number; baseUsed: number; speedBonusPct: number }> = {
  istanbul: { maxSlots: 12, baseUsed: 8, speedBonusPct: 24 },
  kocaeli: { maxSlots: 10, baseUsed: 6, speedBonusPct: 20 },
  ankara: { maxSlots: 10, baseUsed: 5, speedBonusPct: 18 },
  izmir: { maxSlots: 10, baseUsed: 6, speedBonusPct: 18 },
  bursa: { maxSlots: 9, baseUsed: 5, speedBonusPct: 16 },
  eskisehir: { maxSlots: 7, baseUsed: 3, speedBonusPct: 14 },
  adana: { maxSlots: 8, baseUsed: 4, speedBonusPct: 12 },
  mersin: { maxSlots: 8, baseUsed: 4, speedBonusPct: 12 },
  icel: { maxSlots: 8, baseUsed: 4, speedBonusPct: 12 },
  gaziantep: { maxSlots: 8, baseUsed: 4, speedBonusPct: 14 },
  konya: { maxSlots: 8, baseUsed: 3, speedBonusPct: 10 },
  kayseri: { maxSlots: 8, baseUsed: 4, speedBonusPct: 12 },
  antalya: { maxSlots: 8, baseUsed: 3, speedBonusPct: 10 },
  samsun: { maxSlots: 7, baseUsed: 3, speedBonusPct: 10 },
  hatay: { maxSlots: 8, baseUsed: 4, speedBonusPct: 12 },
  zonguldak: { maxSlots: 7, baseUsed: 4, speedBonusPct: 12 },
  sakarya: { maxSlots: 8, baseUsed: 4, speedBonusPct: 14 },
  tekirdag: { maxSlots: 8, baseUsed: 4, speedBonusPct: 14 },
  manisa: { maxSlots: 8, baseUsed: 4, speedBonusPct: 14 },
  balikesir: { maxSlots: 7, baseUsed: 3, speedBonusPct: 10 },
  denizli: { maxSlots: 7, baseUsed: 3, speedBonusPct: 12 },
  trabzon: { maxSlots: 7, baseUsed: 3, speedBonusPct: 10 },
  batman: { maxSlots: 6, baseUsed: 2, speedBonusPct: 8 },
  sirnak: { maxSlots: 6, baseUsed: 2, speedBonusPct: 6 },
  diyarbakir: { maxSlots: 7, baseUsed: 3, speedBonusPct: 8 },
  elazig: { maxSlots: 6, baseUsed: 2, speedBonusPct: 8 },
  sivas: { maxSlots: 7, baseUsed: 2, speedBonusPct: 8 },
  kastamonu: { maxSlots: 6, baseUsed: 2, speedBonusPct: 8 },
  artvin: { maxSlots: 6, baseUsed: 2, speedBonusPct: 8 },
  bolu: { maxSlots: 6, baseUsed: 2, speedBonusPct: 10 },
  mugla: { maxSlots: 7, baseUsed: 2, speedBonusPct: 8 },
  canakkale: { maxSlots: 7, baseUsed: 2, speedBonusPct: 10 },
};

const TUR_RESOURCE_DEPOSITS: Record<SupplyResourceId, Set<string>> = {
  rare_earth: new Set(['eskisehir', 'balikesir', 'kutahya', 'bursa']),
  oil: new Set(['batman', 'sirnak', 'diyarbakir', 'adiyaman', 'siirt']),
  natural_gas: new Set(['zonguldak', 'kirklareli', 'tekirdag', 'edirne', 'sakarya']),
  timber: new Set([
    'kastamonu',
    'artvin',
    'bolu',
    'rize',
    'bartin',
    'trabzon',
    'sinop',
    'karabuk',
    'antalya',
    'mugla',
    'ordu',
    'giresun',
  ]),
  steel: new Set([
    'zonguldak',
    'sivas',
    'hatay',
    'karabuk',
    'izmir',
    'kocaeli',
    'malatya',
    'kayseri',
    'elazig',
    'artvin',
  ]),
  chrome: new Set([
    'elazig',
    'mugla',
    'bursa',
    'eskisehir',
    'adana',
    'kayseri',
    'erzincan',
    'artvin',
    'mersin',
    'icel',
  ]),
  concrete: new Set([
    'istanbul',
    'ankara',
    'izmir',
    'kocaeli',
    'bursa',
    'konya',
    'adana',
    'mersin',
    'icel',
    'gaziantep',
    'kayseri',
    'denizli',
    'afyonkarahisar',
    'eskisehir',
    'samsun',
    'trabzon',
    'malatya',
    'erzurum',
    'antalya',
    'manisa',
    'sakarya',
    'balikesir',
    'tekirdag',
  ]),
  uranium: new Set(), // Locked in Turkey — no commercial deposits
};

export interface Admin1ConstructionProfile {
  normKey: string;
  coastal: boolean;
  maxSlots: number;
  baseUsedSlots: number;
  speedBonusPct: number;
  deposits: SupplyResourceId[];
}

export function getAdmin1ConstructionProfile(
  countryId: string,
  provinceName: string,
  countryEndowments?: SupplyResourceEndowment[]
): Admin1ConstructionProfile {
  const normKey = normalizeProvinceLookupKey(provinceName);

  if (countryId === 'TUR') {
    const hub = TUR_HUB_SPECS[normKey];
    let hash = 0;
    for (let i = 0; i < normKey.length; i++) {
      hash = (hash * 31 + normKey.charCodeAt(i)) >>> 0;
    }
    const coastal = TUR_COASTAL_PROVINCE_KEYS.has(normKey);
    const maxSlots = hub?.maxSlots ?? 5 + (hash % 3);
    const baseUsedSlots = hub?.baseUsed ?? 1 + (hash % 2);
    const speedBonusPct = hub?.speedBonusPct ?? (hash % 2 === 0 ? 6 : 0);
    const deposits: SupplyResourceId[] = [];
    for (const resId of SUPPLY_RESOURCE_ORDER) {
      if (TUR_RESOURCE_DEPOSITS[resId].has(normKey)) {
        deposits.push(resId);
      }
    }
    return { normKey, coastal, maxSlots, baseUsedSlots, speedBonusPct, deposits };
  }

  // Deterministic global profile for any other playable country's Admin-1 states/provinces
  let hash = 0;
  for (let i = 0; i < normKey.length; i++) {
    hash = (hash * 31 + normKey.charCodeAt(i)) >>> 0;
  }
  const coastal = isLandlockedCountry(countryId) ? false : hash % 2 === 0;
  const maxSlots = 6 + (hash % 5);
  const baseUsedSlots = 2 + (hash % 3);
  const speedBonusPct = 4 + (hash % 14);
  const deposits: SupplyResourceId[] = [];
  if (countryEndowments) {
    countryEndowments.forEach((e, idx) => {
      if (!e.available) return;
      if (e.id === 'concrete' || ((hash + idx * 7) % 3 === 0)) {
        deposits.push(e.id);
      }
    });
  } else {
    deposits.push('concrete', 'steel');
  }

  return { normKey, coastal, maxSlots, baseUsedSlots, speedBonusPct, deposits };
}

export interface MapBuildToolMeta {
  id: MapBuildToolId;
  kind: 'industrial' | 'power' | 'consumer' | 'resource';
  label: string;
  shortLabel: string;
  treasuryCost: number;
  concreteCost: number;
  steelCost: number;
  timberCost: number;
  baseBuildDays: number;
  hint: string;
}

export function getMapBuildTools(country: CountryData): MapBuildToolMeta[] {
  const endowments = getCountrySupplyEndowments(country);
  const industrialTools: MapBuildToolMeta[] = [
    {
      id: 'civilian',
      kind: 'industrial',
      label: 'Sivil Fabrika',
      shortLabel: 'Sivil Fab.',
      treasuryCost: INDUSTRIAL_BUILD_SPECS.civilian.treasuryCost,
      concreteCost: INDUSTRIAL_BUILD_SPECS.civilian.concreteCost,
      steelCost: INDUSTRIAL_BUILD_SPECS.civilian.steelCost,
      timberCost: INDUSTRIAL_BUILD_SPECS.civilian.timberCost,
      baseBuildDays: INDUSTRIAL_BUILD_SPECS.civilian.buildDays,
      hint: 'Boş slotu olan her ile kurulabilir (+1,4 GW elektrik tüketir)',
    },
    {
      id: 'military',
      kind: 'industrial',
      label: 'Askeri Fabrika',
      shortLabel: 'Askeri Fab.',
      treasuryCost: INDUSTRIAL_BUILD_SPECS.military.treasuryCost,
      concreteCost: INDUSTRIAL_BUILD_SPECS.military.concreteCost,
      steelCost: INDUSTRIAL_BUILD_SPECS.military.steelCost,
      timberCost: INDUSTRIAL_BUILD_SPECS.military.timberCost,
      baseBuildDays: INDUSTRIAL_BUILD_SPECS.military.buildDays,
      hint: 'Boş slotu olan her ile kurulabilir (+1,8 GW elektrik tüketir)',
    },
    {
      id: 'shipyard',
      kind: 'industrial',
      label: 'Tersane (Kıyı)',
      shortLabel: 'Tersane',
      treasuryCost: INDUSTRIAL_BUILD_SPECS.shipyard.treasuryCost,
      concreteCost: INDUSTRIAL_BUILD_SPECS.shipyard.concreteCost,
      steelCost: INDUSTRIAL_BUILD_SPECS.shipyard.steelCost,
      timberCost: INDUSTRIAL_BUILD_SPECS.shipyard.timberCost,
      baseBuildDays: INDUSTRIAL_BUILD_SPECS.shipyard.buildDays,
      hint: 'Yalnızca denize kıyısı olan iller (+1,1 GW elektrik tüketir)',
    },
  ];

  const powerTools: MapBuildToolMeta[] = POWER_PLANT_ORDER.map((pid) => {
    const spec = POWER_PLANT_SPECS[pid];
    return {
      id: pid,
      kind: 'power',
      label: spec.label,
      shortLabel: spec.shortLabel,
      treasuryCost: spec.treasuryCost,
      concreteCost: spec.concreteCost,
      steelCost: spec.steelCost,
      timberCost: spec.timberCost,
      baseBuildDays: spec.buildDays,
      hint: spec.hint,
    };
  });

  const consumerTools: MapBuildToolMeta[] = CONSUMER_FACTORY_ORDER.map((cid) => {
    const spec = CONSUMER_FACTORY_SPECS[cid];
    return {
      id: cid,
      kind: 'consumer',
      label: spec.label,
      shortLabel: spec.shortLabel,
      treasuryCost: spec.treasuryCost,
      concreteCost: spec.concreteCost,
      steelCost: spec.steelCost,
      timberCost: spec.timberCost,
      baseBuildDays: spec.buildDays,
      hint: spec.hint,
    };
  });

  const resourceTools: MapBuildToolMeta[] = endowments.map((e) => ({
    id: e.id,
    kind: 'resource',
    label: `${e.shortName} Tesisi`,
    shortLabel: e.shortName,
    treasuryCost: e.facilityCostTreasury,
    concreteCost: e.facilityCostConcrete,
    steelCost: e.facilityCostSteel,
    timberCost: 0,
    baseBuildDays: e.facilityBuildDays,
    hint: e.available ? e.regionNote : 'Ülke topraklarında rezerv yok',
  }));

  return [...industrialTools, ...powerTools, ...consumerTools, ...resourceTools];
}

export interface MapBuildEligibility {
  eligible: boolean;
  reason?: string;
  effectiveBuildDays: number;
  speedBonusPct: number;
}

export function evaluateMapBuildEligibility(
  country: CountryData,
  provinceName: string,
  toolId: MapBuildToolId,
  usedSlots: number,
  countryEndowments?: SupplyResourceEndowment[]
): MapBuildEligibility {
  const endowments = countryEndowments ?? getCountrySupplyEndowments(country);
  const profile = getAdmin1ConstructionProfile(country.id, provinceName, endowments);
  const tools = getMapBuildTools(country);
  const tool = tools.find((t) => t.id === toolId);
  const baseDays = tool?.baseBuildDays ?? 18;
  let bonusPct = profile.speedBonusPct;

  if (toolId === 'power_solar_wind' && country.id === 'TUR' && TUR_SOLAR_WIND_HUB_KEYS.has(profile.normKey)) {
    bonusPct += 18;
  } else if (toolId === 'power_coal' && country.id === 'TUR' && TUR_COAL_HUB_KEYS.has(profile.normKey)) {
    bonusPct += 16;
  } else if (
    toolId === 'factory_food' &&
    country.id === 'TUR' &&
    ['konya', 'balikesir', 'erzurum', 'afyonkarahisar', 'kars', 'adana', 'sanliurfa'].includes(
      profile.normKey
    )
  ) {
    bonusPct += 16;
  }

  const effectiveBuildDays = Math.max(8, Math.round(baseDays / (1 + bonusPct / 100)));

  if (usedSlots >= profile.maxSlots) {
    return {
      eligible: false,
      reason: `${provinceName} ilindeki tüm inşaat yuvaları dolu (${usedSlots}/${profile.maxSlots}).`,
      effectiveBuildDays,
      speedBonusPct: bonusPct,
    };
  }

  if (toolId === 'shipyard') {
    if (isLandlockedCountry(country.id)) {
      return {
        eligible: false,
        reason: 'Denize kıyısı olmayan ülkelerde tersane inşa edilemez',
        effectiveBuildDays,
        speedBonusPct: bonusPct,
      };
    }
    if (!profile.coastal) {
      return {
        eligible: false,
        reason: 'Tersane yalnızca kıyı şehirlerine inşa edilebilir',
        effectiveBuildDays,
        speedBonusPct: bonusPct,
      };
    }
    return { eligible: true, effectiveBuildDays, speedBonusPct: bonusPct };
  }

  if (toolId === 'power_hydro') {
    if (!isProvinceRiverMountain(country.id, profile.normKey)) {
      return {
        eligible: false,
        reason: 'HES yalnızca nehir ve dağlık havzalara kurulabilir',
        effectiveBuildDays,
        speedBonusPct: bonusPct,
      };
    }
    return { eligible: true, effectiveBuildDays, speedBonusPct: bonusPct };
  }

  if (toolId === 'power_nuclear') {
    if (!isLandlockedCountry(country.id) && !profile.coastal) {
      return {
        eligible: false,
        reason: 'Nükleer santral soğutma suyu için kıyı illerine kurulabilir',
        effectiveBuildDays,
        speedBonusPct: bonusPct,
      };
    }
    return { eligible: true, effectiveBuildDays, speedBonusPct: bonusPct };
  }

  if (
    toolId === 'civilian' ||
    toolId === 'military' ||
    toolId === 'power_gas' ||
    toolId === 'power_coal' ||
    toolId === 'power_solar_wind' ||
    toolId === 'factory_food' ||
    toolId === 'factory_textile' ||
    toolId === 'factory_pharma'
  ) {
    return { eligible: true, effectiveBuildDays, speedBonusPct: bonusPct };
  }

  // Resource extraction facility check
  const endowment = endowments.find((e) => e.id === toolId);
  if (!endowment || !endowment.available) {
    return {
      eligible: false,
      reason: `${endowment?.shortName ?? toolId} rezervi ülke topraklarında bulunmuyor — Küresel Pazardan ithal edilebilir.`,
      effectiveBuildDays,
      speedBonusPct: bonusPct,
    };
  }

  if (!profile.deposits.includes(toolId as SupplyResourceId)) {
    return {
      eligible: false,
      reason: `${provinceName} ilinde ${endowment.shortName} yatağı bulunmuyor (${endowment.regionNote}).`,
      effectiveBuildDays,
      speedBonusPct: bonusPct,
    };
  }

  return { eligible: true, effectiveBuildDays, speedBonusPct: bonusPct };
}


