import type { CountryData } from '../types/game';
import { getDiplomaticRelation } from './mapModes';
import { isLandlockedCountry } from './worldCountryCatalog';

export type PowerPlantId =
  | 'power_gas'
  | 'power_coal'
  | 'power_hydro'
  | 'power_solar_wind'
  | 'power_nuclear';

export type ConsumerFactoryId = 'factory_food' | 'factory_textile' | 'factory_pharma';

export type ExtendedSupplyId =
  | 'electricity'
  | 'microchips'
  | 'precision_machinery'
  | 'medical_biotech'
  | 'food'
  | 'textiles'
  | 'medicine';

export type ExtendedSupplyCategory = 'power' | 'hightech' | 'basic_needs';

export const POWER_PLANT_ORDER: readonly PowerPlantId[] = [
  'power_gas',
  'power_coal',
  'power_hydro',
  'power_solar_wind',
  'power_nuclear',
];

export const CONSUMER_FACTORY_ORDER: readonly ConsumerFactoryId[] = [
  'factory_food',
  'factory_textile',
  'factory_pharma',
];

export const EXTENDED_SUPPLY_ORDER: readonly ExtendedSupplyId[] = [
  'electricity',
  'microchips',
  'precision_machinery',
  'medical_biotech',
  'food',
  'textiles',
  'medicine',
];

export const HIGHTECH_SUPPLY_IDS: readonly ExtendedSupplyId[] = [
  'microchips',
  'precision_machinery',
  'medical_biotech',
];

export const BASIC_NEED_SUPPLY_IDS: readonly ExtendedSupplyId[] = [
  'food',
  'textiles',
  'medicine',
];

export interface PowerPlantSpec {
  id: PowerPlantId;
  label: string;
  shortLabel: string;
  capacityMW: number;
  fuelResourceId?: 'natural_gas' | 'uranium';
  fuelUnitsPerDay: number;
  dailyUpkeepM: number;
  treasuryCost: number;
  concreteCost: number;
  steelCost: number;
  timberCost: number;
  buildDays: number;
  riverMountainOnly?: boolean;
  coastalOnly?: boolean;
  hint: string;
}

export const POWER_PLANT_SPECS: Record<PowerPlantId, PowerPlantSpec> = {
  power_gas: {
    id: 'power_gas',
    label: 'Doğalgaz Çevrim Santrali',
    shortLabel: 'Doğalgaz Sant.',
    capacityMW: 3200,
    fuelResourceId: 'natural_gas',
    fuelUnitsPerDay: 8,
    dailyUpkeepM: 1.4,
    treasuryCost: 125,
    concreteCost: 45,
    steelCost: 40,
    timberCost: 0,
    buildDays: 16,
    hint: '+3,2 GW elektrik · 8/g Doğalgaz tüketir',
  },
  power_coal: {
    id: 'power_coal',
    label: 'Termik Santral (Kömür/Linyit)',
    shortLabel: 'Termik Sant.',
    capacityMW: 2600,
    fuelUnitsPerDay: 5,
    dailyUpkeepM: 1.1,
    treasuryCost: 95,
    concreteCost: 40,
    steelCost: 35,
    timberCost: 0,
    buildDays: 15,
    hint: '+2,6 GW baz yük · yerli linyit/kömür yakıtlı',
  },
  power_hydro: {
    id: 'power_hydro',
    label: 'Hidroelektrik Baraj (HES)',
    shortLabel: 'HES Barajı',
    capacityMW: 2400,
    fuelUnitsPerDay: 0,
    dailyUpkeepM: 0.4,
    treasuryCost: 140,
    concreteCost: 75,
    steelCost: 35,
    timberCost: 10,
    buildDays: 20,
    riverMountainOnly: true,
    hint: '+2,4 GW temiz enerji · yalnızca nehir/dağlık havzalarda',
  },
  power_solar_wind: {
    id: 'power_solar_wind',
    label: 'Güneş & Rüzgâr Santrali (GES/RES)',
    shortLabel: 'GES / RES',
    capacityMW: 1800,
    fuelUnitsPerDay: 0,
    dailyUpkeepM: 0.3,
    treasuryCost: 100,
    concreteCost: 30,
    steelCost: 30,
    timberCost: 0,
    buildDays: 12,
    hint: '+1,8 GW sıfır yakıtlı · her ile hızla kurulabilir',
  },
  power_nuclear: {
    id: 'power_nuclear',
    label: 'Nükleer Güç Santrali (NGS)',
    shortLabel: 'Nükleer NGS',
    capacityMW: 5800,
    fuelResourceId: 'uranium',
    fuelUnitsPerDay: 6,
    dailyUpkeepM: 2.2,
    treasuryCost: 320,
    concreteCost: 110,
    steelCost: 95,
    timberCost: 0,
    buildDays: 32,
    coastalOnly: true,
    hint: '+5,8 GW devasa kapasite · kıyı illeri & 6/g Uranyum',
  },
};

export interface ConsumerFactorySpec {
  id: ConsumerFactoryId;
  producesId: 'food' | 'textiles' | 'medicine';
  label: string;
  shortLabel: string;
  dailyOutputUnits: number;
  powerDemandMW: number;
  treasuryCost: number;
  concreteCost: number;
  steelCost: number;
  timberCost: number;
  buildDays: number;
  hint: string;
}

export const CONSUMER_FACTORY_SPECS: Record<ConsumerFactoryId, ConsumerFactorySpec> = {
  factory_food: {
    id: 'factory_food',
    producesId: 'food',
    label: 'Et & Gıda İşleme Fabrikası',
    shortLabel: 'Et & Gıda Fab.',
    dailyOutputUnits: 24,
    powerDemandMW: 650,
    treasuryCost: 80,
    concreteCost: 35,
    steelCost: 20,
    timberCost: 15,
    buildDays: 14,
    hint: '+24/g Gıda üretimi · 650 MW elektrik tüketir',
  },
  factory_textile: {
    id: 'factory_textile',
    producesId: 'textiles',
    label: 'Tekstil & Konfeksiyon Fabrikası',
    shortLabel: 'Tekstil Fab.',
    dailyOutputUnits: 22,
    powerDemandMW: 600,
    treasuryCost: 75,
    concreteCost: 30,
    steelCost: 25,
    timberCost: 10,
    buildDays: 13,
    hint: '+22/g Kıyafet üretimi · 600 MW elektrik tüketir',
  },
  factory_pharma: {
    id: 'factory_pharma',
    producesId: 'medicine',
    label: 'İlaç & Kimya Fabrikası',
    shortLabel: 'İlaç Tesisi',
    dailyOutputUnits: 18,
    powerDemandMW: 750,
    treasuryCost: 115,
    concreteCost: 40,
    steelCost: 35,
    timberCost: 0,
    buildDays: 18,
    hint: '+18/g Temel İlaç üretimi · 750 MW elektrik tüketir',
  },
};

export interface ExtendedSupplyDef {
  id: ExtendedSupplyId;
  category: ExtendedSupplyCategory;
  name: string;
  shortName: string;
  unitLabel: string;
  importPricePerUnit: number;
  exportPricePerUnit: number;
  domesticBuildTool?: PowerPlantId | ConsumerFactoryId;
  domesticBuildLabel?: string;
  shortageSummary: string;
}

export const EXTENDED_SUPPLY_DEFS: Record<ExtendedSupplyId, ExtendedSupplyDef> = {
  electricity: {
    id: 'electricity',
    category: 'power',
    name: 'Ulusal Elektrik Şebekesi',
    shortName: 'Elektrik',
    unitLabel: 'GW',
    importPricePerUnit: 2.2, // per 1.0 GW cross-border import
    exportPricePerUnit: 1.4,
    domesticBuildTool: 'power_gas',
    domesticBuildLabel: 'Santral Kur',
    shortageSummary: 'Elektrik Kesintisi (Blackout): Fabrika hızı -%20/-%60, İstikrar erimesi & Ar-Ge düşüşü',
  },
  microchips: {
    id: 'microchips',
    category: 'hightech',
    name: 'İleri Yarı İletkenler & Mikroçipler',
    shortName: 'Mikroçip',
    unitLabel: 'birim',
    importPricePerUnit: 0.72,
    exportPricePerUnit: 0.65,
    shortageSummary: 'Savunma (KAAN/SİHA/Radar) & ileri fabrikalar darboğaza girer (-%25 üretim, -%20 Ar-Ge)',
  },
  precision_machinery: {
    id: 'precision_machinery',
    category: 'hightech',
    name: 'Hassas Sanayi Makineleri & CNC',
    shortName: 'Hassas CNC',
    unitLabel: 'birim',
    importPricePerUnit: 0.58,
    exportPricePerUnit: 0.5,
    shortageSummary: 'Yeni fabrika inşaat hızı -%40 yavaşlar, ağır sanayi modernizasyonu aksar',
  },
  medical_biotech: {
    id: 'medical_biotech',
    category: 'hightech',
    name: 'İleri Tıbbi Cihazlar & Biyoteknoloji',
    shortName: 'Biyoteknoloji',
    unitLabel: 'birim',
    importPricePerUnit: 0.54,
    exportPricePerUnit: 0.46,
    shortageSummary: 'Sağlık kalitesi ve nüfus artış hızı düşer, hastanelerde cihaz krizi oluşur',
  },
  food: {
    id: 'food',
    category: 'basic_needs',
    name: 'Gıda & Tarım Ürünleri (Yiyecek)',
    shortName: 'Gıda',
    unitLabel: 'ton',
    importPricePerUnit: 0.24,
    exportPricePerUnit: 0.2,
    domesticBuildTool: 'factory_food',
    domesticBuildLabel: 'Gıda Tesisi Kur',
    shortageSummary: 'Enflasyon fırlar, nüfus artışı eksiye düşer, günde -%0.5 İstikrar ve iktidar oyu erir',
  },
  textiles: {
    id: 'textiles',
    category: 'basic_needs',
    name: 'Tekstil & Giyim (Kıyafet)',
    shortName: 'Kıyafet',
    unitLabel: 'balya',
    importPricePerUnit: 0.2,
    exportPricePerUnit: 0.18,
    domesticBuildTool: 'factory_textile',
    domesticBuildLabel: 'Tekstil Fab. Kur',
    shortageSummary: 'Halk memnuniyeti ve işçi verimliliği düşer, grev ve sokak eylemleri tetiklenir',
  },
  medicine: {
    id: 'medicine',
    category: 'basic_needs',
    name: 'Temel İlaç & Kimya Ürünleri',
    shortName: 'Temel İlaç',
    unitLabel: 'kutu',
    importPricePerUnit: 0.34,
    exportPricePerUnit: 0.28,
    domesticBuildTool: 'factory_pharma',
    domesticBuildLabel: 'İlaç Tesisi Kur',
    shortageSummary: 'İlaç kıtlığı işçi verimliliğini düşürür, sağlık protestoları ve istikrar kaybı başlar',
  },
};

/**
 * River / mountainous Turkish provinces eligible for Hydroelectric Dams (HES).
 */
export const TUR_RIVER_MOUNTAIN_PROVINCE_KEYS = new Set<string>([
  'elazig',
  'sanliurfa',
  'diyarbakir',
  'artvin',
  'erzurum',
  'adana',
  'kahramanmaras',
  'trabzon',
  'rize',
  'samsun',
  'malatya',
  'tunceli',
  'bingol',
  'kars',
  'van',
  'isparta',
  'antalya',
  'sivas',
  'kastamonu',
  'bolu',
  'ordu',
  'giresun',
  'mardin',
  'batman',
  'hakkarı',
  'hakkari',
  'sirnak',
  'bitlis',
  'gumushane',
  'bayburt',
  'erzincan',
  'amasya',
  'tokat',
  'sinop',
  'karabuk',
  'bartin',
  'zonguldak',
  'duzce',
  'sakarya',
  'mugla',
  'mersin',
  'icel',
  'osmaniye',
  'adiyaman',
]);

export const TUR_SOLAR_WIND_HUB_KEYS = new Set<string>([
  'konya',
  'izmir',
  'canakkale',
  'balikesir',
  'aydin',
  'antalya',
  'sanliurfa',
  'karaman',
  'nigde',
  'manisa',
  'hatay',
  'mersin',
  'icel',
  'kayseri',
  'van',
]);

export const TUR_COAL_HUB_KEYS = new Set<string>([
  'zonguldak',
  'manisa',
  'mugla',
  'kutahya',
  'kahramanmaras',
  'canakkale',
  'sivas',
  'ankara',
  'adana',
  'bursa',
  'tekirdag',
  'sirnak',
]);

export function isProvinceRiverMountain(countryId: string, normKey: string): boolean {
  if (countryId === 'TUR') {
    return TUR_RIVER_MOUNTAIN_PROVINCE_KEYS.has(normKey);
  }
  let hash = 0;
  for (let i = 0; i < normKey.length; i++) {
    hash = (hash * 31 + normKey.charCodeAt(i)) >>> 0;
  }
  return hash % 3 !== 0;
}

export interface ExtendedTradePartnerDef {
  countryId: string;
  isoNumeric: string;
  iso2: string;
  name: string;
  exports: ExtendedSupplyId[];
}

export const EXTENDED_TRADE_SUPPLIERS: readonly ExtendedTradePartnerDef[] = [
  {
    countryId: 'TWN',
    isoNumeric: '158',
    iso2: 'tw',
    name: 'Tayvan',
    exports: ['microchips', 'precision_machinery'],
  },
  {
    countryId: 'KOR',
    isoNumeric: '410',
    iso2: 'kr',
    name: 'Güney Kore',
    exports: ['microchips', 'precision_machinery', 'medical_biotech'],
  },
  {
    countryId: 'JPN',
    isoNumeric: '392',
    iso2: 'jp',
    name: 'Japonya',
    exports: ['microchips', 'precision_machinery', 'medical_biotech', 'medicine'],
  },
  {
    countryId: 'DEU',
    isoNumeric: '276',
    iso2: 'de',
    name: 'Almanya',
    exports: ['precision_machinery', 'medical_biotech', 'medicine', 'textiles'],
  },
  {
    countryId: 'ITA',
    isoNumeric: '380',
    iso2: 'it',
    name: 'İtalya',
    exports: ['precision_machinery', 'medical_biotech', 'medicine', 'textiles'],
  },
  {
    countryId: 'USA',
    isoNumeric: '840',
    iso2: 'us',
    name: 'ABD',
    exports: ['microchips', 'medical_biotech', 'medicine', 'food'],
  },
  {
    countryId: 'CHN',
    isoNumeric: '156',
    iso2: 'cn',
    name: 'Çin',
    exports: ['microchips', 'precision_machinery', 'textiles', 'medicine'],
  },
  {
    countryId: 'BGR',
    isoNumeric: '100',
    iso2: 'bg',
    name: 'Bulgaristan',
    exports: ['electricity', 'food'],
  },
  {
    countryId: 'AZE',
    isoNumeric: '031',
    iso2: 'az',
    name: 'Azerbaycan',
    exports: ['electricity'],
  },
  {
    countryId: 'GRC',
    isoNumeric: '300',
    iso2: 'gr',
    name: 'Yunanistan',
    exports: ['electricity', 'food'],
  },
  {
    countryId: 'RUS',
    isoNumeric: '643',
    iso2: 'ru',
    name: 'Rusya',
    exports: ['electricity', 'food'],
  },
  {
    countryId: 'IRQ',
    isoNumeric: '368',
    iso2: 'iq',
    name: 'Irak',
    exports: ['electricity'],
  },
  {
    countryId: 'CAN',
    isoNumeric: '124',
    iso2: 'ca',
    name: 'Kanada',
    exports: ['food', 'medicine'],
  },
  {
    countryId: 'KAZ',
    isoNumeric: '398',
    iso2: 'kz',
    name: 'Kazakistan',
    exports: ['food'],
  },
];

export interface EvaluatedExtendedSupplier {
  partner: ExtendedTradePartnerDef;
  relationScore: number;
  statusLabel: string;
  blocked: boolean;
  disrupted: boolean;
  hasAgreement: boolean;
  blockReason?: string;
  effectiveUnitPriceMultiplier: number;
}

export function getExtendedSuppliersForItem(
  playerCountry: CountryData,
  itemId: ExtendedSupplyId,
  options?: {
    tariffRelationDelta?: number;
    tariffCostPct?: number;
    activeAgreements?: ReadonlySet<string>;
    disruptedPartners?: ReadonlySet<string>;
  }
): EvaluatedExtendedSupplier[] {
  const tariffRel = options?.tariffRelationDelta ?? 0;
  const tariffCost = options?.tariffCostPct ?? 0;
  const activeAgreements = options?.activeAgreements;
  const disruptedPartners = options?.disruptedPartners;

  return EXTENDED_TRADE_SUPPLIERS.filter(
    (s) => s.countryId !== playerCountry.id && s.exports.includes(itemId)
  )
    .map((partner) => {
      const rel = getDiplomaticRelation(playerCountry.isoNumeric, partner.isoNumeric);
      const disrupted = Boolean(disruptedPartners?.has(partner.countryId));
      const hasAgreement = Boolean(activeAgreements?.has(partner.countryId)) && !disrupted;
      const effectiveScore = Math.max(
        -100,
        Math.min(100, rel.score + tariffRel + (hasAgreement ? 12 : 0) + (disrupted ? -70 : 0))
      );
      const blocked = disrupted || rel.score <= -35;
      const blockReason = disrupted
        ? 'Savaş / Ambargo — Tedarik Kesildi'
        : blocked
          ? 'Yaptırım / Düşman — İthalat Yasak'
          : undefined;
      const baseMult =
        effectiveScore >= 50 ? 0.88 : effectiveScore >= 15 ? 0.96 : effectiveScore >= -10 ? 1.08 : 1.24;
      const agreementDiscount = hasAgreement ? 0.88 : 1.0;
      const tariffMult = Math.max(0.85, 1 + tariffCost / 100);

      return {
        partner,
        relationScore: effectiveScore,
        statusLabel: disrupted ? 'Savaş / Ambargo' : rel.statusLabel,
        blocked,
        disrupted,
        hasAgreement,
        blockReason,
        effectiveUnitPriceMultiplier: Math.round(baseMult * agreementDiscount * tariffMult * 100) / 100,
      };
    })
    .sort((a, b) => {
      if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
      if (a.hasAgreement !== b.hasAgreement) return a.hasAgreement ? -1 : 1;
      return b.relationScore - a.relationScore;
    });
}

export interface CountryPowerAndNeedsBaseline {
  basePowerCapacityMW: number;
  baseGasPlants: number;
  baseCoalPlants: number;
  baseHydroPlants: number;
  baseSolarWindPlants: number;
  baseNuclearPlants: number;
  domesticMicrochipsBase: number;
  domesticCncBase: number;
  domesticBiotechBase: number;
  domesticFoodBase: number;
  domesticTextilesBase: number;
  domesticMedicineBase: number;
}

export function getCountryPowerAndNeedsBaseline(country: CountryData): CountryPowerAndNeedsBaseline {
  if (country.id === 'TUR') {
    return {
      // Operational net capacity tuned to 55.5 GW vs ~52.1 GW Day-1 demand (+3.4 GW margin; 2 military factories trigger blackout!)
      basePowerCapacityMW: 55500,
      baseGasPlants: 4,
      baseCoalPlants: 4,
      baseHydroPlants: 5,
      baseSolarWindPlants: 4,
      baseNuclearPlants: 0,
      domesticMicrochipsBase: 0, // Turkey must import microchips until high-tech domestic fab unlocked!
      domesticCncBase: 6, // Needs precision CNC imports as factories expand
      domesticBiotechBase: 4, // Needs advanced medical biotech imports
      domesticFoodBase: 104, // Strong agriculture (~90/g consumption -> +14/g surplus)
      domesticTextilesBase: 86, // Strong textile exporter (~62/g consumption -> +24/g surplus)
      domesticMedicineBase: 46, // Razor-thin basic pharma balance (~45/g consumption -> +1/g; population growth/shock tips to deficit)
    };
  }

  const pop = Math.max(0.5, country.population);
  const gdp = Math.max(5, country.gdp);
  const isChipGiant = new Set(['TWN', 'KOR', 'USA', 'JPN', 'CHN']).has(country.id);
  const isCncGiant = new Set(['DEU', 'JPN', 'ITA', 'KOR', 'USA', 'CHN', 'CHE', 'TWN']).has(country.id);
  const isBiotechGiant = new Set(['USA', 'DEU', 'JPN', 'GBR', 'FRA', 'KOR', 'ITA', 'CHE', 'ISR']).has(country.id);
  const isAridFoodImporter = new Set(['SAU', 'QAT', 'ARE', 'KWT', 'OMN', 'EGY', 'JPN', 'KOR', 'ISR', 'SGP']).has(country.id);
  const isTextileExporter = new Set(['CHN', 'IND', 'ITA', 'TUR', 'PAK', 'BGD', 'VNM']).has(country.id);

  // Target baseline grid capacity ~7% above Day-1 demand so players start healthy but feel factory growth pressure
  const gdpFactor = Math.max(0.4, Math.sqrt(Math.max(40, gdp) / 1000));
  const estCiv = Math.max(6, Math.min(48, Math.round(14 * gdpFactor)));
  const estMil = Math.max(3, Math.min(30, Math.round(7 * gdpFactor)));
  const estShip = isLandlockedCountry(country.id)
    ? 0
    : Math.max(1, Math.min(18, Math.round(4 * gdpFactor)));
  const estDemand =
    Math.round(pop * 110) + estCiv * 1400 + estMil * 1800 + estShip * 1100 + Math.round(country.techPoints * 25);

  return {
    basePowerCapacityMW: Math.max(4000, Math.round((estDemand * 1.07) / 100) * 100),
    baseGasPlants: Math.max(1, Math.round(gdpFactor * 3)),
    baseCoalPlants: Math.max(1, Math.round(gdpFactor * 2)),
    baseHydroPlants: Math.max(1, Math.round(gdpFactor * 2)),
    baseSolarWindPlants: Math.max(1, Math.round(gdpFactor * 2)),
    baseNuclearPlants: new Set(['USA', 'FRA', 'RUS', 'CHN', 'JPN', 'KOR', 'GBR', 'CAN', 'CHE', 'UKR', 'IND', 'PAK']).has(country.id)
      ? 2
      : 0,
    domesticMicrochipsBase: isChipGiant ? Math.round(35 + gdpFactor * 16) : 0,
    domesticCncBase: isCncGiant ? Math.round(32 + gdpFactor * 14) : Math.round(4 + gdpFactor * 3),
    domesticBiotechBase: isBiotechGiant ? Math.round(28 + gdpFactor * 12) : Math.round(3 + gdpFactor * 2),
    domesticFoodBase: Math.max(6, Math.round(pop * (isAridFoodImporter ? 0.72 : 1.18))),
    domesticTextilesBase: Math.max(5, Math.round(pop * (isTextileExporter ? 1.05 : 0.68))),
    domesticMedicineBase: Math.max(4, Math.round(pop * (isBiotechGiant ? 0.78 : 0.54))),
  };
}

export interface PowerGridSnapshot {
  totalCapacityMW: number;
  domesticCapacityMW: number;
  importedMW: number;
  exportedMW: number;
  totalDemandMW: number;
  netMW: number;
  loadPct: number;
  /** Breakdown of dynamic demand so players understand why power usage rose */
  demandBreakdown: {
    populationMW: number;
    industryMW: number;
    miningAndTechMW: number;
    consumerFactoriesMW: number;
  };
  plantCounts: Record<PowerPlantId, number>;
  blackoutActive: boolean;
  blackoutSeverityPct: number; // 0 when healthy; 20..60 when in blackout
  factorySpeedPenaltyPct: number; // 0 or -20..-60
  techSpeedPenaltyPct: number; // 0 or -18..-45
  dailyStabilityLoss: number; // 0 or -0.4..-1.2
}

export interface SupplyCrisisAlert {
  id: string;
  itemId: ExtendedSupplyId;
  severity: 'critical' | 'warning';
  title: string;
  description: string;
  effectsSummary: string;
}

export interface SupplyCrisisEffects {
  factorySpeedPenaltyPct: number; // From blackout (-20..-60), textiles (-15), medicine (-12)
  constructionSpeedPenaltyPct: number; // From CNC (-40) + blackout
  militaryOutputPenaltyPct: number; // From microchips (-25) + blackout
  techSpeedPenaltyPct: number; // From microchips (-20) + blackout (-18..-45)
  inflationSurgePct: number; // From food crisis (+14.5)
  populationGrowthPenaltyPct: number; // From food (-0.45) + biotech (-0.25)
  healthQualityPenaltyPct: number; // From biotech (-18) + medicine (-15)
  dailyStabilityDrain: number; // From blackout (-0.4..-1.2), food (-0.5), textiles (-0.25), medicine (-0.3)
  dailyRulingSupportDrain: number; // Political pressure on President's ruling party!
  defenseBottleneckActive: boolean;
  strikeRiskActive: boolean;
  crises: SupplyCrisisAlert[];
}

export function computePowerGrid(params: {
  baseCapacityMW: number;
  addedPlants: Record<PowerPlantId, number>;
  basePlants: Record<PowerPlantId, number>;
  populationMillions: number;
  civilianFactories: number;
  militaryFactories: number;
  shipyards: number;
  totalResourceFacilities: number;
  totalConsumerFactories: number;
  techPoints: number;
  importedMW: number;
  exportedMW: number;
  naturalGasShortageRatio: number; // 0..1
  uraniumShortageRatio: number; // 0..1
}): PowerGridSnapshot {
  const populationMW = Math.round(params.populationMillions * 110);
  const industryMW =
    params.civilianFactories * 1400 +
    params.militaryFactories * 1800 +
    params.shipyards * 1100;
  const miningAndTechMW =
    params.totalResourceFacilities * 900 + Math.round(params.techPoints * 25);
  const consumerFactoriesMW = params.totalConsumerFactories * 680;
  const totalDemandMW = populationMW + industryMW + miningAndTechMW + consumerFactoriesMW;

  // Newly built plants add full MW; fuel shortages reduce gas/nuclear added output up to 35%
  const gasEfficiency = 1 - Math.min(0.35, params.naturalGasShortageRatio * 0.35);
  const nuclearEfficiency = 1 - Math.min(0.5, params.uraniumShortageRatio * 0.5);

  const addedMW =
    Math.round(params.addedPlants.power_gas * POWER_PLANT_SPECS.power_gas.capacityMW * gasEfficiency) +
    params.addedPlants.power_coal * POWER_PLANT_SPECS.power_coal.capacityMW +
    params.addedPlants.power_hydro * POWER_PLANT_SPECS.power_hydro.capacityMW +
    params.addedPlants.power_solar_wind * POWER_PLANT_SPECS.power_solar_wind.capacityMW +
    Math.round(
      params.addedPlants.power_nuclear * POWER_PLANT_SPECS.power_nuclear.capacityMW * nuclearEfficiency
    );

  const domesticCapacityMW = Math.max(1000, params.baseCapacityMW + addedMW);
  const totalCapacityMW = domesticCapacityMW + params.importedMW - params.exportedMW;
  const netMW = totalCapacityMW - totalDemandMW;
  const loadPct = Math.round((totalDemandMW / Math.max(1, totalCapacityMW)) * 100);

  const blackoutActive = netMW < 0;
  let blackoutSeverityPct = 0;
  let factorySpeedPenaltyPct = 0;
  let techSpeedPenaltyPct = 0;
  let dailyStabilityLoss = 0;

  if (blackoutActive) {
    const deficitRatio = Math.min(1, Math.abs(netMW) / Math.max(1000, totalDemandMW));
    blackoutSeverityPct = Math.min(60, Math.max(20, Math.round(20 + deficitRatio * 40)));
    factorySpeedPenaltyPct = -blackoutSeverityPct;
    techSpeedPenaltyPct = -Math.min(45, Math.round(18 + deficitRatio * 27));
    dailyStabilityLoss = -Math.round((0.4 + deficitRatio * 0.8) * 10) / 10;
  }

  return {
    totalCapacityMW,
    domesticCapacityMW,
    importedMW: params.importedMW,
    exportedMW: params.exportedMW,
    totalDemandMW,
    netMW,
    loadPct,
    demandBreakdown: {
      populationMW,
      industryMW,
      miningAndTechMW,
      consumerFactoriesMW,
    },
    plantCounts: {
      power_gas: params.basePlants.power_gas + params.addedPlants.power_gas,
      power_coal: params.basePlants.power_coal + params.addedPlants.power_coal,
      power_hydro: params.basePlants.power_hydro + params.addedPlants.power_hydro,
      power_solar_wind: params.basePlants.power_solar_wind + params.addedPlants.power_solar_wind,
      power_nuclear: params.basePlants.power_nuclear + params.addedPlants.power_nuclear,
    },
    blackoutActive,
    blackoutSeverityPct,
    factorySpeedPenaltyPct,
    techSpeedPenaltyPct,
    dailyStabilityLoss,
  };
}

export function formatPowerGW(mw: number): string {
  const gw = mw / 1000;
  return `${gw.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} GW`;
}
