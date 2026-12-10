import type {
  CountryData,
  EconomySnapshot,
  StrategicResourceId,
  StrategicResourceState,
} from '../types/game';
import {
  clampTaxRates,
  computeTaxImpact,
  DEFAULT_TAX_RATES,
  evaluateMapBuildEligibility,
  getAdmin1ConstructionProfile,
  getCountryIndustrialProvinces,
  getCountryMacroBaseline,
  getCountrySupplyEndowments,
  getMapBuildTools,
  getTradeSuppliersForResource,
  GLOBAL_TRADE_SUPPLIERS,
  INDUSTRIAL_BUILD_SPECS,
  MAX_CONCURRENT_CONSTRUCTIONS,
  MAX_RESOURCE_FACILITY_LEVEL,
  normalizeProvinceLookupKey,
  SUPPLY_RESOURCE_ORDER,
  TAX_POLICY_PRESET_RATES,
  type CountryMacroBaseline,
  type FacilityBuildType,
  type GeoResourceId,
  type IndustrialProvinceDef,
  type MapBuildToolId,
  type SupplyResourceEndowment,
  type SupplyResourceId,
  type TaxImpactPreview,
  type TaxPolicyId,
  type TaxRates,
} from './economyData';
import { getDiplomaticRelation } from './mapModes';
import { createZeroModifiers, type MinistryModifiers, type ResourceSpender } from './ministryStore';
import {
  computePowerGrid,
  CONSUMER_FACTORY_ORDER,
  CONSUMER_FACTORY_SPECS,
  EXTENDED_SUPPLY_DEFS,
  EXTENDED_SUPPLY_ORDER,
  getCountryPowerAndNeedsBaseline,
  getExtendedSuppliersForItem,
  POWER_PLANT_ORDER,
  POWER_PLANT_SPECS,
  type ConsumerFactoryId,
  type CountryPowerAndNeedsBaseline,
  type ExtendedSupplyDef,
  type ExtendedSupplyId,
  type PowerGridSnapshot,
  type PowerPlantId,
  type SupplyCrisisAlert,
  type SupplyCrisisEffects,
} from './powerAndNeedsData';
import { isLandlockedCountry } from './worldCountryCatalog';

interface ResourceDefinition {
  id: StrategicResourceId;
  name: string;
  category: string;
  unit: string;
  baseOutput: number;
  valuePerUnit: number;
}

export const RESOURCE_DEFINITIONS: ResourceDefinition[] = [
  {
    id: 'oil',
    name: 'Petrol',
    category: 'Enerji & Yakıt',
    unit: 'varil',
    baseOutput: 24,
    valuePerUnit: 0.085,
  },
  {
    id: 'concrete',
    name: 'Beton & Çimento',
    category: 'Altyapı & İnşaat',
    unit: 'ton',
    baseOutput: 38,
    valuePerUnit: 0.032,
  },
  {
    id: 'timber',
    name: 'Kereste & Orman Ürünleri',
    category: 'Orman & Yapı',
    unit: 'm³',
    baseOutput: 32,
    valuePerUnit: 0.028,
  },
  {
    id: 'steel',
    name: 'Demir & Çelik',
    category: 'Ağır Sanayi',
    unit: 'ton',
    baseOutput: 34,
    valuePerUnit: 0.055,
  },
  {
    id: 'rare_earth',
    name: 'Nadir Toprak / Bor',
    category: 'Yüksek Teknoloji',
    unit: 'birim',
    baseOutput: 18,
    valuePerUnit: 0.125,
  },
];

/** Realistic 2026 domestic resource endowment profiles (richness 15..100) */
const COUNTRY_RESOURCE_PROFILES: Record<string, Record<StrategicResourceId, number>> = {
  TUR: { oil: 32, concrete: 88, timber: 64, steel: 78, rare_earth: 96 },
  USA: { oil: 96, concrete: 85, timber: 90, steel: 82, rare_earth: 68 },
  RUS: { oil: 98, concrete: 74, timber: 95, steel: 88, rare_earth: 76 },
  CHN: { oil: 58, concrete: 98, timber: 72, steel: 98, rare_earth: 98 },
  DEU: { oil: 18, concrete: 80, timber: 70, steel: 84, rare_earth: 34 },
  FRA: { oil: 16, concrete: 76, timber: 74, steel: 72, rare_earth: 30 },
  GBR: { oil: 54, concrete: 70, timber: 46, steel: 62, rare_earth: 28 },
  IRN: { oil: 94, concrete: 72, timber: 34, steel: 68, rare_earth: 44 },
  SAU: { oil: 100, concrete: 76, timber: 14, steel: 54, rare_earth: 42 },
  EGY: { oil: 52, concrete: 78, timber: 18, steel: 58, rare_earth: 36 },
  GRC: { oil: 20, concrete: 66, timber: 44, steel: 46, rare_earth: 38 },
  UKR: { oil: 28, concrete: 68, timber: 62, steel: 84, rare_earth: 64 },
  ITA: { oil: 22, concrete: 78, timber: 54, steel: 70, rare_earth: 26 },
  KAZ: { oil: 86, concrete: 60, timber: 34, steel: 74, rare_earth: 82 },
  AZE: { oil: 88, concrete: 58, timber: 36, steel: 48, rare_earth: 32 },
  IND: { oil: 44, concrete: 92, timber: 70, steel: 90, rare_earth: 72 },
  JPN: { oil: 12, concrete: 82, timber: 68, steel: 86, rare_earth: 48 },
  BRA: { oil: 76, concrete: 78, timber: 96, steel: 84, rare_earth: 74 },
  CAN: { oil: 88, concrete: 70, timber: 96, steel: 74, rare_earth: 72 },
  AUS: { oil: 56, concrete: 68, timber: 66, steel: 92, rare_earth: 86 },
};

export const CIVILIAN_FACTORY_COST = 60;
export const MILITARY_FACTORY_COST = 75;
export const MAX_RESOURCE_PRIORITIES = 2;

export interface ConstructionJob {
  id: string;
  kind: 'industrial' | 'power' | 'consumer' | 'resource';
  buildType?: FacilityBuildType;
  powerPlantId?: PowerPlantId;
  consumerFactoryId?: ConsumerFactoryId;
  resourceId?: SupplyResourceId;
  provinceId?: string;
  provinceName?: string;
  admin1Key?: string;
  lon?: number;
  lat?: number;
  label: string;
  totalDays: number;
  progressDays: number;
  treasuryCost: number;
  concreteCost: number;
  steelCost: number;
  timberCost: number;
}

export interface TradeImportContract {
  id: string;
  resourceId: SupplyResourceId;
  partnerCountryId: string;
  partnerName: string;
  partnerIso2: string;
  unitsPerDay: number;
  dailyCost: number;
}

export interface AutoImportBinding {
  resourceId: SupplyResourceId;
  partnerCountryId: string;
  partnerName: string;
  partnerIso2: string;
  active: boolean;
  unitsPerDay: number;
  dailyCost: number;
}

export interface TradePartnerAgreementView {
  countryId: string;
  iso2: string;
  name: string;
  exports: SupplyResourceId[];
  relationScore: number;
  statusLabel: string;
  hasAgreement: boolean;
  disrupted: boolean;
  blocked: boolean;
  blockReason?: string;
}

export interface ExtendedAutoImportBinding {
  itemId: ExtendedSupplyId;
  partnerCountryId: string;
  partnerName: string;
  partnerIso2: string;
  active: boolean;
  unitsPerDay: number;
  dailyCost: number;
}

export interface ExtendedSupplyBalance {
  def: ExtendedSupplyDef;
  domesticOutput: number;
  domesticConsumption: number;
  importedUnits: number;
  exportedUnits: number;
  availableSurplus: number;
  rawDeficit: number;
  netBalance: number;
  stockpile: number;
  bufferDays: number;
  dailyExportRevenue: number;
  dailyImportCost: number;
  autoExportEnabled: boolean;
  autoImportBinding: ExtendedAutoImportBinding | null;
  crisisActive: boolean;
  shortageWarning: boolean;
  domesticUnlocked: boolean;
}

export interface TradeDisruptionAlert {
  id: string;
  resourceId: SupplyResourceId | ExtendedSupplyId;
  isExtended?: boolean;
  resourceName: string;
  brokenPartnerId: string;
  brokenPartnerName: string;
  reason: string;
  alternatives: Array<{
    countryId: string;
    name: string;
    iso2: string;
    hasAgreement: boolean;
  }>;
}

export interface SupplyResourceBalance {
  endowment: SupplyResourceEndowment;
  facilityLevel: number;
  maxFacilityLevel: number;
  queuedFacilities: number;
  stockpile: number;
  domesticOutput: number;
  domesticConsumption: number;
  manualImportedUnits: number;
  autoImportedUnits: number;
  importedUnits: number;
  exportedUnits: number;
  availableSurplus: number;
  rawDeficit: number;
  netBalance: number;
  dailyExportRevenue: number;
  dailyImportCost: number;
  autoExportEnabled: boolean;
  autoImportBinding: AutoImportBinding | null;
}

export type GeoResourceBalance = SupplyResourceBalance;

export interface LiveMacroMetrics {
  nominalGdpBillions: number;
  baseGdpBillions: number;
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

export interface EconomyManagementSnapshot {
  countryId: string;
  taxPolicy: TaxPolicyId;
  taxRates: TaxRates;
  taxImpact: TaxImpactPreview;
  baseDailyFiscalRevenue: number;
  macro: LiveMacroMetrics;
  provinces: IndustrialProvinceDef[];
  provinceUsedSlots: Record<string, number>;
  /** Extra built/queued slots keyed by normalized Admin-1 province name */
  admin1ExtraSlots: Record<string, number>;
  constructionQueue: ConstructionJob[];
  maxConcurrentConstructions: number;
  /** Full 8-resource supply chain (Petrol, Doğalgaz, Demir/Çelik, Uranyum, Bor, Krom, Kereste, Beton) */
  supplyBalances: SupplyResourceBalance[];
  /** Backwards-compatible alias containing the original 6 geographic resources */
  geoBalances: SupplyResourceBalance[];
  autoExportSurplus: boolean;
  autoExportResources: Record<SupplyResourceId, boolean>;
  manualExportUnits: Record<SupplyResourceId, number>;
  importContracts: TradeImportContract[];
  tradePartners: TradePartnerAgreementView[];
  activeAgreementIds: string[];
  disruptedPartnerIds: string[];
  tradeAlerts: TradeDisruptionAlert[];
  dailyTaxRevenue: number;
  dailyResourceIncome: number;
  dailyMilitaryUpkeep: number;
  dailyExportRevenue: number;
  dailyImportCost: number;
  dailyTradeNet: number;
  completedBuildingsCount: number;
  /** Dynamic National Power Grid (MW/GW), 3 High-Tech Imports, 3 Basic Consumer Needs & Crisis Monitor */
  powerGrid: PowerGridSnapshot;
  extendedBalances: ExtendedSupplyBalance[];
  consumerFactoryCounts: Record<ConsumerFactoryId, number>;
  supplyCrises: SupplyCrisisEffects;
  domesticMicrochipsUnlocked: boolean;
  populationGrowthRatePct: number;
  healthQualityPct: number;
  workerProductivityPct: number;
}

export interface EconomyActionResult {
  ok: boolean;
  reason?:
    | 'queue-full'
    | 'not-coastal'
    | 'not-in-territory'
    | 'max-level'
    | 'max-slots'
    | 'insufficient-treasury'
    | 'insufficient-materials'
    | 'supplier-blocked'
    | 'no-trade-agreement'
    | 'foreign-province'
    | 'not-found';
  detail?: string;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function getCountryRichness(countryId: string): Record<StrategicResourceId, number> {
  if (COUNTRY_RESOURCE_PROFILES[countryId]) {
    return COUNTRY_RESOURCE_PROFILES[countryId];
  }
  let hash = 0;
  for (let i = 0; i < countryId.length; i++) {
    hash = (hash * 31 + countryId.charCodeAt(i)) >>> 0;
  }
  return {
    oil: 24 + (hash % 50),
    concrete: 45 + ((hash >> 3) % 40),
    timber: 36 + ((hash >> 5) % 48),
    steel: 38 + ((hash >> 7) % 45),
    rare_earth: 22 + ((hash >> 9) % 52),
  };
}

export function computeResourceDailyOutput(
  def: ResourceDefinition,
  richness: number,
  active: boolean,
  prioritized: boolean,
  civilianFactories: number
): number {
  if (!active) return 0;
  const richnessFactor = 0.45 + (richness / 100) * 1.15;
  const industrialBonus = 1 + Math.min(civilianFactories, 60) * 0.015;
  const priorityMultiplier = prioritized ? 1.6 : 1.0;
  return Math.max(1, Math.round(def.baseOutput * richnessFactor * industrialBonus * priorityMultiplier));
}

export interface EconomyBaselines {
  stability: number;
  manpower: number;
  dailyTechDelta: number;
}

function combineModifiers(a: MinistryModifiers, b: MinistryModifiers): MinistryModifiers {
  return {
    treasuryIncomePct: a.treasuryIncomePct + b.treasuryIncomePct,
    dailyTreasuryDeltaFlat: a.dailyTreasuryDeltaFlat + b.dailyTreasuryDeltaFlat,
    stabilityDelta: a.stabilityDelta + b.stabilityDelta,
    dailyPoliticalPowerFlat: a.dailyPoliticalPowerFlat + b.dailyPoliticalPowerFlat,
    dailyTechPct: a.dailyTechPct + b.dailyTechPct,
    civilianSpeedPct: a.civilianSpeedPct + b.civilianSpeedPct,
    militaryOutputPct: a.militaryOutputPct + b.militaryOutputPct,
    manpowerPct: a.manpowerPct + b.manpowerPct,
    resourcePct: {
      oil: a.resourcePct.oil + b.resourcePct.oil,
      concrete: a.resourcePct.concrete + b.resourcePct.concrete,
      timber: a.resourcePct.timber + b.resourcePct.timber,
      steel: a.resourcePct.steel + b.resourcePct.steel,
      rare_earth: a.resourcePct.rare_earth + b.resourcePct.rare_earth,
    },
    resourceFlat: {
      oil: a.resourceFlat.oil + b.resourceFlat.oil,
      concrete: a.resourceFlat.concrete + b.resourceFlat.concrete,
      timber: a.resourceFlat.timber + b.resourceFlat.timber,
      steel: a.resourceFlat.steel + b.resourceFlat.steel,
      rare_earth: a.resourceFlat.rare_earth + b.resourceFlat.rare_earth,
    },
  };
}

export function recalculateEconomySnapshot(
  snap: EconomySnapshot,
  modifiers: MinistryModifiers = createZeroModifiers(),
  bases?: EconomyBaselines
): EconomySnapshot {
  let resourceRevenue = 0;
  let activeCount = 0;
  let priorityCount = 0;

  const effectiveStability = Math.max(
    5,
    Math.min(100, Math.round((bases?.stability ?? snap.stability) + modifiers.stabilityDelta))
  );

  const updatedResources: StrategicResourceState[] = snap.resources.map((res) => {
    const def = RESOURCE_DEFINITIONS.find((d) => d.id === res.id) ?? RESOURCE_DEFINITIONS[0];
    const effectivePrioritized = res.active && res.prioritized;
    const baseDaily = computeResourceDailyOutput(
      def,
      res.richness,
      res.active,
      effectivePrioritized,
      snap.civilianFactories
    );
    const resMult = Math.max(0.25, 1 + (modifiers.resourcePct[res.id] ?? 0) / 100);
    const resFlat = modifiers.resourceFlat?.[res.id] ?? 0;
    const dailyOutput =
      baseDaily > 0 || resFlat > 0 ? Math.max(0, Math.round(baseDaily * resMult + resFlat)) : 0;

    if (res.active) activeCount += 1;
    if (effectivePrioritized) priorityCount += 1;
    resourceRevenue += dailyOutput * def.valuePerUnit;

    return {
      ...res,
      prioritized: effectivePrioritized,
      dailyOutput,
    };
  });

  const civilianIncome = snap.civilianFactories * 0.95;
  const militaryUpkeep = snap.militaryFactories * 0.45;
  const stabilityMultiplier = 0.72 + (effectiveStability / 100) * 0.45;
  const baseNetTreasury = (civilianIncome + resourceRevenue - militaryUpkeep) * stabilityMultiplier;
  const treasuryMult = Math.max(0.25, 1 + modifiers.treasuryIncomePct / 100);
  const dailyTreasuryDelta = round1(
    baseNetTreasury * treasuryMult + modifiers.dailyTreasuryDeltaFlat
  );

  const basePP = 1.2;
  const stabilityPP = (effectiveStability / 100) * 1.15;
  const activeFocusBonus = Math.min(0.45, activeCount * 0.06 + priorityCount * 0.08);
  const dailyPoliticalPowerDelta = Math.max(
    0.2,
    round1(basePP + stabilityPP + activeFocusBonus + modifiers.dailyPoliticalPowerFlat)
  );

  const speedMult = Math.max(0.35, 1 + modifiers.civilianSpeedPct / 100);
  const constructionSpeedPct = Math.max(
    35,
    Math.round((100 + snap.civilianFactories * 3.5) * speedMult)
  );

  const milMult = Math.max(0.25, 1 + modifiers.militaryOutputPct / 100);
  const dailyMilitaryOutput = Math.max(0, Math.round(snap.militaryFactories * 14 * milMult));

  const techMult = Math.max(0.25, 1 + modifiers.dailyTechPct / 100);
  const baseTech = bases?.dailyTechDelta ?? snap.dailyTechDelta;
  const dailyTechDelta = Math.max(0.01, Math.round(baseTech * techMult * 100) / 100);

  const manpowerMult = Math.max(0.5, 1 + modifiers.manpowerPct / 100);
  const baseManpower = bases?.manpower ?? snap.manpower;
  const manpower = Math.max(1000, Math.round(baseManpower * manpowerMult));

  return {
    ...snap,
    stability: effectiveStability,
    manpower,
    dailyTechDelta,
    resources: updatedResources,
    activePriorityCount: priorityCount,
    dailyTreasuryDelta,
    dailyPoliticalPowerDelta,
    constructionSpeedPct,
    dailyMilitaryOutput,
  };
}

export function createInitialEconomySnapshot(country: CountryData): EconomySnapshot {
  const gdpFactor = Math.max(0.4, Math.sqrt(Math.max(40, country.gdp) / 1000));
  const civilianFactories = Math.max(6, Math.min(48, Math.round(14 * gdpFactor)));
  const militaryFactories = Math.max(3, Math.min(30, Math.round(7 * gdpFactor)));
  const shipyards = isLandlockedCountry(country.id)
    ? 0
    : Math.max(1, Math.min(18, Math.round(4 * gdpFactor)));
  const maxFactorySlots = Math.max(
    civilianFactories + militaryFactories + 12,
    Math.round((civilianFactories + militaryFactories) * 1.55)
  );

  const richnessMap = getCountryRichness(country.id);
  const sortedByRichness = [...RESOURCE_DEFINITIONS].sort(
    (a, b) => richnessMap[b.id] - richnessMap[a.id]
  );
  const defaultPriorityIds = new Set<StrategicResourceId>([
    sortedByRichness[0].id,
    sortedByRichness[1].id,
  ]);

  const resources: StrategicResourceState[] = RESOURCE_DEFINITIONS.map((def) => {
    const richness = richnessMap[def.id];
    const active = richness >= 28 || defaultPriorityIds.has(def.id);
    const prioritized = defaultPriorityIds.has(def.id);
    return {
      id: def.id,
      name: def.name,
      category: def.category,
      unit: def.unit,
      richness,
      stockpile: Math.round(richness * 14 + 180),
      active,
      prioritized,
      dailyOutput: 0,
      valuePerUnit: def.valuePerUnit,
    };
  });

  const dailyTechDelta = Math.round((0.18 + (country.techPoints / 100) * 0.42) * 100) / 100;

  const baseSnap: EconomySnapshot = {
    countryId: country.id,
    treasury: Math.max(200, Math.round(country.treasury)),
    dailyTreasuryDelta: 0,
    politicalPower: 150,
    dailyPoliticalPowerDelta: 2.0,
    stability: Math.max(15, Math.min(100, Math.round(country.stability))),
    population: country.population,
    manpower: country.manpower,
    techPoints: country.techPoints,
    dailyTechDelta,
    civilianFactories,
    militaryFactories,
    shipyards,
    maxFactorySlots,
    civilianBuildCost: CIVILIAN_FACTORY_COST,
    militaryBuildCost: MILITARY_FACTORY_COST,
    constructionSpeedPct: 100,
    dailyMilitaryOutput: 0,
    resources,
    maxPriorities: MAX_RESOURCE_PRIORITIES,
    activePriorityCount: 0,
  };

  return recalculateEconomySnapshot(baseSnap);
}

export function advanceEconomyOneDay(snap: EconomySnapshot): EconomySnapshot {
  const nextTreasury = round1(Math.max(0, snap.treasury + snap.dailyTreasuryDelta));
  const nextPP = round1(snap.politicalPower + snap.dailyPoliticalPowerDelta);
  const nextTech = Math.round((snap.techPoints + snap.dailyTechDelta) * 100) / 100;
  const nextResources = snap.resources.map((res) =>
    res.active && res.dailyOutput > 0
      ? { ...res, stockpile: res.stockpile + res.dailyOutput }
      : res
  );

  return {
    ...snap,
    treasury: nextTreasury,
    politicalPower: nextPP,
    techPoints: nextTech,
    resources: nextResources,
  };
}

function createDefaultTurkeyCountry(): CountryData {
  return {
    id: 'TUR',
    iso2: 'tr',
    isoNumeric: '792',
    name: 'Türkiye',
    code: 'TR',
    region: 'Avrasya',
    capitalId: 'ankara',
    leaderName: 'Recep Tayyip Erdoğan',
    leaderTitle: 'Cumhurbaşkanı',
    population: 85.8,
    manpower: 54400,
    gdp: 1280,
    treasury: 1439,
    techPoints: 14.5,
    stability: 72,
    color: '#a8331c',
    labelPoint: [35.1, 39.1],
  };
}

function createZeroSupplyRecord(): Record<SupplyResourceId, number> {
  return {
    oil: 0,
    natural_gas: 0,
    steel: 0,
    uranium: 0,
    rare_earth: 0,
    chrome: 0,
    timber: 0,
    concrete: 0,
  };
}

function createFalseSupplyRecord(): Record<SupplyResourceId, boolean> {
  return {
    oil: false,
    natural_gas: false,
    steel: false,
    uranium: false,
    rare_earth: false,
    chrome: false,
    timber: false,
    concrete: false,
  };
}

function createZeroPowerPlantRecord(): Record<PowerPlantId, number> {
  return {
    power_gas: 0,
    power_coal: 0,
    power_hydro: 0,
    power_solar_wind: 0,
    power_nuclear: 0,
  };
}

function createZeroConsumerFactoryRecord(): Record<ConsumerFactoryId, number> {
  return {
    factory_food: 0,
    factory_textile: 0,
    factory_pharma: 0,
  };
}

function createFalseExtendedRecord(): Record<ExtendedSupplyId, boolean> {
  return {
    electricity: false,
    microchips: false,
    precision_machinery: false,
    medical_biotech: false,
    food: false,
    textiles: false,
    medicine: false,
  };
}

function createInitialExtendedStockpiles(
  baseline: CountryPowerAndNeedsBaseline
): Record<ExtendedSupplyId, number> {
  return {
    electricity: 0, // Electricity cannot be warehoused — live balance only
    microchips: baseline.domesticMicrochipsBase > 0 ? 450 : 210, // ~15 days buffer if not imported
    precision_machinery: baseline.domesticCncBase >= 20 ? 520 : 380, // ~31 days strategic buffer
    medical_biotech: baseline.domesticBiotechBase >= 18 ? 420 : 240, // ~26 days strategic buffer
    food: Math.max(120, Math.round(baseline.domesticFoodBase * 3.5)),
    textiles: Math.max(90, Math.round(baseline.domesticTextilesBase * 3)),
    medicine: Math.max(90, Math.round(baseline.domesticMedicineBase * 3.2)),
  };
}

function computeDomesticConsumption(
  endowment: SupplyResourceEndowment,
  civilianFactories: number,
  militaryFactories: number
): number {
  switch (endowment.id) {
    case 'oil':
      return Math.max(
        10,
        Math.round(endowment.baseDomesticDemand * 0.55) +
          militaryFactories * 3 +
          Math.round(civilianFactories * 0.75)
      );
    case 'natural_gas':
      return Math.max(
        12,
        Math.round(endowment.baseDomesticDemand * 0.65) +
          Math.round(civilianFactories * 1.4) +
          militaryFactories * 1
      );
    case 'steel':
      return Math.max(4, Math.round(civilianFactories * 0.45) + militaryFactories * 4 - 4);
    case 'chrome':
      return Math.max(4, Math.round(endowment.baseDomesticDemand * 0.7 + militaryFactories * 0.8));
    case 'concrete':
      return Math.max(8, Math.round(endowment.baseDomesticDemand * 0.75 + civilianFactories * 1.2));
    case 'timber':
      return Math.max(6, Math.round(endowment.baseDomesticDemand * 0.65 + civilianFactories * 0.7));
    case 'rare_earth':
      return Math.max(4, Math.round(endowment.baseDomesticDemand + civilianFactories * 0.35));
    case 'uranium':
      return Math.max(4, Math.round(endowment.baseDomesticDemand * 0.85 + civilianFactories * 0.15));
  }
}

const LEGACY_GEO_IDS = new Set<SupplyResourceId>([
  'rare_earth',
  'steel',
  'timber',
  'concrete',
  'oil',
  'uranium',
]);

function getInitialAgreementsForCountry(country: CountryData): Set<string> {
  if (country.id === 'TUR') {
    return new Set(['AZE', 'KAZ']);
  }
  const friendly = GLOBAL_TRADE_SUPPLIERS.filter(
    (s) => s.countryId !== country.id && getDiplomaticRelation(country.isoNumeric, s.isoNumeric).score >= 25
  )
    .slice(0, 2)
    .map((s) => s.countryId);
  return new Set(friendly);
}

/**
 * External zero-lag EconomyStore driven via `useSyncExternalStore`.
 */
export class EconomyStore implements ResourceSpender {
  private country: CountryData;
  private snapshot: EconomySnapshot;
  private managementSnapshot!: EconomyManagementSnapshot;
  private baselines: EconomyBaselines;
  private macroBaseline: CountryMacroBaseline;
  private initialFactories: { civilian: number; military: number; shipyards: number };
  private provinces: IndustrialProvinceDef[];
  private provinceUsedSlots: Record<string, number>;
  private admin1ExtraSlots: Record<string, number> = {};
  private endowments: SupplyResourceEndowment[];
  private facilityLevels: Record<SupplyResourceId, number>;
  private extraStockpiles: Record<'uranium' | 'natural_gas' | 'chrome', number>;
  private taxPolicy: TaxPolicyId = 'balanced';
  private taxRates: TaxRates = { ...DEFAULT_TAX_RATES };
  private constructionQueue: ConstructionJob[] = [];
  private autoExportSurplus = false;
  private autoExportResources: Record<SupplyResourceId, boolean> = createFalseSupplyRecord();
  private manualExportUnits: Record<SupplyResourceId, number> = createZeroSupplyRecord();
  private importContracts: TradeImportContract[] = [];
  private autoImportBindings: Partial<Record<SupplyResourceId, AutoImportBinding>> = {};
  private activeAgreements: Set<string>;
  private disruptedPartners: Set<string> = new Set();
  private tradeAlerts: TradeDisruptionAlert[] = [];
  private completedBuildingsCount = 0;
  private powerNeedsBaseline: CountryPowerAndNeedsBaseline;
  private addedPowerPlants: Record<PowerPlantId, number> = createZeroPowerPlantRecord();
  private addedConsumerFactories: Record<ConsumerFactoryId, number> =
    createZeroConsumerFactoryRecord();
  private extendedStockpiles: Record<ExtendedSupplyId, number>;
  private extendedAutoImports: Partial<Record<ExtendedSupplyId, ExtendedAutoImportBinding>> = {};
  private extendedAutoExports: Record<ExtendedSupplyId, boolean> = createFalseExtendedRecord();
  private domesticMicrochipsUnlocked = false;
  private supplyShockMultipliers: Partial<Record<ExtendedSupplyId, number>> = {};
  private cumulativeCrisisStabilityLoss = 0;
  private spentManpower = 0;
  private presidentialCrisisListener: ((supportDelta: number, reason: string) => void) | null = null;
  private jobSeq = 1;
  private contractSeq = 1;
  private alertSeq = 1;

  private ministryModifiers: MinistryModifiers = createZeroModifiers();
  private legislationModifiers: MinistryModifiers = createZeroModifiers();
  private ideologyModifiers: MinistryModifiers = createZeroModifiers();
  private listeners = new Set<() => void>();

  constructor(initialCountry?: CountryData) {
    this.country = initialCountry ?? createDefaultTurkeyCountry();
    const startSnap = createInitialEconomySnapshot(this.country);
    this.baselines = {
      stability: startSnap.stability,
      manpower: startSnap.manpower,
      dailyTechDelta: startSnap.dailyTechDelta,
    };
    this.macroBaseline = getCountryMacroBaseline(this.country);
    this.powerNeedsBaseline = getCountryPowerAndNeedsBaseline(this.country);
    this.extendedStockpiles = createInitialExtendedStockpiles(this.powerNeedsBaseline);
    this.domesticMicrochipsUnlocked = this.powerNeedsBaseline.domesticMicrochipsBase > 0;
    this.initialFactories = {
      civilian: startSnap.civilianFactories,
      military: startSnap.militaryFactories,
      shipyards: startSnap.shipyards,
    };
    this.provinces = getCountryIndustrialProvinces(this.country);
    this.provinceUsedSlots = this.initProvinceSlots(this.provinces);
    this.endowments = getCountrySupplyEndowments(this.country);
    this.facilityLevels = createZeroSupplyRecord();
    this.extraStockpiles = this.initExtraStockpiles(this.endowments);
    this.activeAgreements = getInitialAgreementsForCountry(this.country);

    this.snapshot = startSnap;
    this.snapshot = this.recalc(startSnap);
  }

  private initProvinceSlots(provinces: IndustrialProvinceDef[]): Record<string, number> {
    const map: Record<string, number> = {};
    provinces.forEach((p, idx) => {
      map[p.id] = Math.min(p.maxSlots - 2, Math.max(1, idx === 0 ? 3 : idx < 3 ? 2 : 1));
    });
    return map;
  }

  private initExtraStockpiles(
    endowments: SupplyResourceEndowment[]
  ): Record<'uranium' | 'natural_gas' | 'chrome', number> {
    const getAvail = (id: SupplyResourceId) =>
      endowments.find((e) => e.id === id)?.available ?? false;
    return {
      uranium: getAvail('uranium') ? 160 : 0,
      natural_gas: getAvail('natural_gas') ? 280 : 40,
      chrome: getAvail('chrome') ? 640 : 60,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): EconomySnapshot => this.snapshot;

  getManagementSnapshot = (): EconomyManagementSnapshot => this.managementSnapshot;

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private getBaseDailyFiscalRevenue(snap: EconomySnapshot): number {
    const stabilityMult = 0.72 + (this.baselines.stability / 100) * 0.45;
    const civIncome = snap.civilianFactories * 0.95;
    const resIncome = snap.resources.reduce((s, r) => s + r.dailyOutput * r.valuePerUnit, 0);
    return round1(Math.max(10, (civIncome + resIncome) * stabilityMult));
  }

  private buildManagementModifiers(snap: EconomySnapshot): MinistryModifiers {
    const mod = createZeroModifiers();
    const baseFiscal = this.getBaseDailyFiscalRevenue(snap);
    const taxImpact = computeTaxImpact(this.taxRates, baseFiscal);

    mod.treasuryIncomePct += taxImpact.treasuryPctDelta;
    mod.stabilityDelta += taxImpact.stabilityDelta;
    mod.civilianSpeedPct += taxImpact.constructionSpeedPctDelta;

    const addedShipyards = Math.max(0, snap.shipyards - this.initialFactories.shipyards);
    mod.dailyTreasuryDeltaFlat += round1(addedShipyards * 1.4);

    // Daily operating upkeep of newly built power plants
    for (const pid of POWER_PLANT_ORDER) {
      const count = this.addedPowerPlants[pid] ?? 0;
      if (count > 0) {
        mod.dailyTreasuryDeltaFlat -= round1(count * POWER_PLANT_SPECS[pid].dailyUpkeepM);
      }
    }

    // Apply accumulated stability erosion from prolonged Blackouts / Food / Basic Needs crises
    if (this.cumulativeCrisisStabilityLoss > 0) {
      mod.stabilityDelta -= Math.round(this.cumulativeCrisisStabilityLoss);
    }

    for (const endowment of this.endowments) {
      const level = this.facilityLevels[endowment.id] ?? 0;
      if (level <= 0) continue;
      if (
        endowment.id === 'oil' ||
        endowment.id === 'concrete' ||
        endowment.id === 'timber' ||
        endowment.id === 'steel' ||
        endowment.id === 'rare_earth'
      ) {
        mod.resourceFlat[endowment.id] += level * endowment.facilityOutputPerLevel;
      }
      if (endowment.id === 'concrete') {
        mod.civilianSpeedPct += level * 4;
      } else if (endowment.id === 'rare_earth') {
        mod.dailyTechPct += level * 2;
      }
    }

    return mod;
  }

  private computeSupplyBalancesAndManagement(snap: EconomySnapshot): {
    management: EconomyManagementSnapshot;
    dailyTradeNet: number;
  } {
    const baseFiscal = this.getBaseDailyFiscalRevenue(snap);
    const taxImpact = computeTaxImpact(this.taxRates, baseFiscal);

    const queuedByResource = createZeroSupplyRecord();
    for (const job of this.constructionQueue) {
      if (job.kind === 'resource' && job.resourceId) {
        queuedByResource[job.resourceId] += 1;
      }
    }

    let totalExportRevenue = 0;
    let totalImportCost = 0;

    const supplyBalances: SupplyResourceBalance[] = this.endowments.map((endowment) => {
      const level = this.facilityLevels[endowment.id] ?? 0;
      let domesticOutput = 0;
      let stockpile = 0;
      const indBonus = 1 + Math.min(snap.civilianFactories, 60) * 0.015;

      if (
        endowment.id === 'uranium' ||
        endowment.id === 'natural_gas' ||
        endowment.id === 'chrome'
      ) {
        stockpile = this.extraStockpiles[endowment.id];
        if (endowment.available) {
          const baseTier =
            endowment.id === 'chrome'
              ? endowment.richnessTier === 'abundant'
                ? 44
                : 28
              : endowment.id === 'natural_gas'
                ? endowment.richnessTier === 'abundant'
                  ? 56
                  : 18
                : endowment.richnessTier === 'abundant'
                  ? 18
                  : endowment.richnessTier === 'strong'
                    ? 13
                    : 8;
          domesticOutput = Math.round(
            (baseTier + level * endowment.facilityOutputPerLevel) * indBonus
          );
        }
      } else {
        const resState = snap.resources.find((r) => r.id === endowment.id);
        stockpile = resState?.stockpile ?? 0;
        domesticOutput = endowment.available ? (resState?.dailyOutput ?? 0) : 0;
      }

      let domesticConsumption = computeDomesticConsumption(
        endowment,
        snap.civilianFactories,
        snap.militaryFactories
      );
      // Newly built Gas and Nuclear power plants consume real Natural Gas & Uranium daily
      if (endowment.id === 'natural_gas') {
        domesticConsumption +=
          (this.addedPowerPlants.power_gas ?? 0) * POWER_PLANT_SPECS.power_gas.fuelUnitsPerDay;
      } else if (endowment.id === 'uranium') {
        domesticConsumption +=
          (this.addedPowerPlants.power_nuclear ?? 0) * POWER_PLANT_SPECS.power_nuclear.fuelUnitsPerDay;
      }

      const activeImports = this.importContracts.filter((c) => c.resourceId === endowment.id);
      const manualImportedUnits = activeImports.reduce((s, c) => s + c.unitsPerDay, 0);
      const manualImportCost = round1(activeImports.reduce((s, c) => s + c.dailyCost, 0));

      const rawDeficit = Math.max(0, domesticConsumption - domesticOutput - manualImportedUnits);

      // Live Auto-Import binding calculation (only when active & partner has active agreement & not disrupted)
      let binding = this.autoImportBindings[endowment.id] ?? null;
      let autoImportedUnits = 0;
      let autoImportCost = 0;
      if (binding) {
        const partnerValid =
          binding.active &&
          this.activeAgreements.has(binding.partnerCountryId) &&
          !this.disruptedPartners.has(binding.partnerCountryId);
        if (partnerValid && rawDeficit > 0) {
          const suppliers = getTradeSuppliersForResource(this.country, endowment.id, {
            tariffRelationDelta: taxImpact.tradeRelationDelta,
            tariffCostPct: taxImpact.tariffImportCostPct,
            activeAgreements: this.activeAgreements,
            disruptedPartners: this.disruptedPartners,
          });
          const match = suppliers.find((s) => s.partner.countryId === binding!.partnerCountryId);
          const mult = match?.effectiveUnitPriceMultiplier ?? 0.9;
          autoImportedUnits = rawDeficit;
          autoImportCost = round1(autoImportedUnits * endowment.importPricePerUnit * mult);
        }
        binding = {
          ...binding,
          unitsPerDay: autoImportedUnits,
          dailyCost: autoImportCost,
        };
        this.autoImportBindings[endowment.id] = binding;
      }

      const importedUnits = manualImportedUnits + autoImportedUnits;
      const dailyImportCost = round1(manualImportCost + autoImportCost);

      // Export strictly domestic surplus (never re-export imported goods)
      const availableSurplus = Math.max(0, domesticOutput - domesticConsumption);
      const resourceAutoExp =
        this.autoExportSurplus || Boolean(this.autoExportResources[endowment.id]);
      const exportedUnits = resourceAutoExp
        ? availableSurplus
        : Math.min(availableSurplus, this.manualExportUnits[endowment.id] ?? 0);

      // Having active trade agreements slightly enhances export realization (+8%)
      const agreementExportBonus = this.activeAgreements.size > 0 ? 1.08 : 1.0;
      const tariffExportPenalty = Math.max(0.75, 1 - Math.max(0, this.taxRates.tariffs - 12) * 0.008);
      const dailyExportRevenue = round1(
        exportedUnits * endowment.exportPricePerUnit * agreementExportBonus * tariffExportPenalty
      );

      totalExportRevenue += dailyExportRevenue;
      totalImportCost += dailyImportCost;

      return {
        endowment,
        facilityLevel: level,
        maxFacilityLevel: MAX_RESOURCE_FACILITY_LEVEL,
        queuedFacilities: queuedByResource[endowment.id] ?? 0,
        stockpile,
        domesticOutput,
        domesticConsumption,
        manualImportedUnits,
        autoImportedUnits,
        importedUnits,
        exportedUnits,
        availableSurplus,
        rawDeficit: Math.max(0, domesticConsumption - domesticOutput),
        netBalance: domesticOutput + importedUnits - domesticConsumption - exportedUnits,
        dailyExportRevenue,
        dailyImportCost,
        autoExportEnabled: resourceAutoExp,
        autoImportBinding: binding,
      };
    });

    // ---- DYNAMIC ELECTRICITY GRID, HIGH-TECH IMPORTS & BASIC CONSUMER NEEDS ----
    const totalResourceFacilities = Object.values(this.facilityLevels).reduce((a, b) => a + b, 0);
    const totalConsumerFactories = Object.values(this.addedConsumerFactories).reduce(
      (a, b) => a + b,
      0
    );

    const ngBal = supplyBalances.find((b) => b.endowment.id === 'natural_gas');
    const urBal = supplyBalances.find((b) => b.endowment.id === 'uranium');
    const ngShortageRatio =
      ngBal && ngBal.netBalance < 0
        ? Math.min(1, Math.abs(ngBal.netBalance) / Math.max(1, ngBal.domesticConsumption))
        : 0;
    const urShortageRatio =
      urBal && urBal.netBalance < 0
        ? Math.min(1, Math.abs(urBal.netBalance) / Math.max(1, urBal.domesticConsumption))
        : 0;

    const basePlants: Record<PowerPlantId, number> = {
      power_gas: this.powerNeedsBaseline.baseGasPlants,
      power_coal: this.powerNeedsBaseline.baseCoalPlants,
      power_hydro: this.powerNeedsBaseline.baseHydroPlants,
      power_solar_wind: this.powerNeedsBaseline.baseSolarWindPlants,
      power_nuclear: this.powerNeedsBaseline.baseNuclearPlants,
    };

    // Preliminary grid calculation (before cross-border power import/export)
    const rawGrid = computePowerGrid({
      baseCapacityMW: this.powerNeedsBaseline.basePowerCapacityMW,
      addedPlants: this.addedPowerPlants,
      basePlants,
      populationMillions: snap.population,
      civilianFactories: snap.civilianFactories,
      militaryFactories: snap.militaryFactories,
      shipyards: snap.shipyards,
      totalResourceFacilities,
      totalConsumerFactories,
      techPoints: snap.techPoints,
      importedMW: 0,
      exportedMW: 0,
      naturalGasShortageRatio: ngShortageRatio,
      uraniumShortageRatio: urShortageRatio,
    });

    const agreementExportBonus = this.activeAgreements.size > 0 ? 1.08 : 1.0;
    const tariffExportPenalty = Math.max(
      0.75,
      1 - Math.max(0, this.taxRates.tariffs - 12) * 0.008
    );

    const isMicrochipsUnlocked =
      this.domesticMicrochipsUnlocked ||
      this.powerNeedsBaseline.domesticMicrochipsBase > 0 ||
      snap.techPoints >= 28;

    let importedPowerMW = 0;
    let exportedPowerMW = 0;

    const extendedBalances: ExtendedSupplyBalance[] = EXTENDED_SUPPLY_ORDER.map((itemId) => {
      const def = EXTENDED_SUPPLY_DEFS[itemId];
      const shockMult = this.supplyShockMultipliers[itemId] ?? 1.0;
      let domesticOutput = 0;
      let domesticConsumption = 0;

      if (itemId === 'electricity') {
        domesticOutput = round1((rawGrid.domesticCapacityMW / 1000) * shockMult);
        domesticConsumption = round1(rawGrid.totalDemandMW / 1000);
      } else if (itemId === 'microchips') {
        const baseOut =
          this.powerNeedsBaseline.domesticMicrochipsBase > 0
            ? this.powerNeedsBaseline.domesticMicrochipsBase
            : isMicrochipsUnlocked
              ? 14
              : 0;
        domesticOutput = Math.round(baseOut * shockMult);
        domesticConsumption = Math.max(
          4,
          Math.round(
            snap.militaryFactories * 0.95 +
              snap.civilianFactories * 0.35 +
              Math.max(0, snap.techPoints - 10) * 0.25
          )
        );
      } else if (itemId === 'precision_machinery') {
        domesticOutput = Math.round(this.powerNeedsBaseline.domesticCncBase * shockMult);
        domesticConsumption = Math.max(
          4,
          Math.round(
            snap.civilianFactories * 0.65 + snap.militaryFactories * 0.75 + snap.shipyards * 0.4
          )
        );
      } else if (itemId === 'medical_biotech') {
        domesticOutput = Math.round(this.powerNeedsBaseline.domesticBiotechBase * shockMult);
        domesticConsumption = Math.max(
          3,
          Math.round(snap.population * 0.14 + snap.civilianFactories * 0.06)
        );
      } else if (itemId === 'food') {
        const addedOut =
          (this.addedConsumerFactories.factory_food ?? 0) *
          CONSUMER_FACTORY_SPECS.factory_food.dailyOutputUnits;
        domesticOutput = Math.round((this.powerNeedsBaseline.domesticFoodBase + addedOut) * shockMult);
        domesticConsumption = Math.max(4, Math.round(snap.population * 1.05));
      } else if (itemId === 'textiles') {
        const addedOut =
          (this.addedConsumerFactories.factory_textile ?? 0) *
          CONSUMER_FACTORY_SPECS.factory_textile.dailyOutputUnits;
        domesticOutput = Math.round(
          (this.powerNeedsBaseline.domesticTextilesBase + addedOut) * shockMult
        );
        domesticConsumption = Math.max(4, Math.round(snap.population * 0.72));
      } else {
        // medicine
        const addedOut =
          (this.addedConsumerFactories.factory_pharma ?? 0) *
          CONSUMER_FACTORY_SPECS.factory_pharma.dailyOutputUnits;
        domesticOutput = Math.round(
          (this.powerNeedsBaseline.domesticMedicineBase + addedOut) * shockMult
        );
        domesticConsumption = Math.max(4, Math.round(snap.population * 0.52));
      }

      const rawPowerDeficitMW = Math.max(
        0,
        rawGrid.totalDemandMW - Math.round(rawGrid.domesticCapacityMW * shockMult)
      );
      const rawDeficit =
        itemId === 'electricity'
          ? Math.ceil(rawPowerDeficitMW / 100) / 10
          : Math.max(0, domesticConsumption - domesticOutput);

      let binding = this.extendedAutoImports[itemId] ?? null;
      let importedUnits = 0;
      let dailyImportCost = 0;

      if (binding) {
        const partnerValid =
          binding.active &&
          this.activeAgreements.has(binding.partnerCountryId) &&
          !this.disruptedPartners.has(binding.partnerCountryId);
        if (partnerValid && rawDeficit > 0) {
          const suppliers = getExtendedSuppliersForItem(this.country, itemId, {
            tariffRelationDelta: taxImpact.tradeRelationDelta,
            tariffCostPct: taxImpact.tariffImportCostPct,
            activeAgreements: this.activeAgreements,
            disruptedPartners: this.disruptedPartners,
          });
          const match = suppliers.find((s) => s.partner.countryId === binding!.partnerCountryId);
          const mult = match?.effectiveUnitPriceMultiplier ?? 0.9;
          importedUnits = rawDeficit;
          dailyImportCost = round1(importedUnits * def.importPricePerUnit * mult);
        }
        binding = {
          ...binding,
          unitsPerDay: importedUnits,
          dailyCost: dailyImportCost,
        };
        this.extendedAutoImports[itemId] = binding;
      }

      const availableSurplus =
        itemId === 'electricity'
          ? round1(Math.max(0, domesticOutput - domesticConsumption))
          : Math.max(0, domesticOutput - domesticConsumption);

      const autoExpOn = Boolean(this.extendedAutoExports[itemId]);
      const exportedUnits = autoExpOn ? availableSurplus : 0;
      const dailyExportRevenue = round1(
        exportedUnits * def.exportPricePerUnit * agreementExportBonus * tariffExportPenalty
      );

      if (itemId === 'electricity') {
        importedPowerMW =
          importedUnits > 0 ? Math.max(Math.round(importedUnits * 1000), rawPowerDeficitMW) : 0;
        exportedPowerMW = Math.round(exportedUnits * 1000);
      }

      totalExportRevenue += dailyExportRevenue;
      totalImportCost += dailyImportCost;

      const netBalance =
        itemId === 'electricity'
          ? round1(domesticOutput + importedUnits - domesticConsumption - exportedUnits)
          : domesticOutput + importedUnits - domesticConsumption - exportedUnits;

      const stockpile = itemId === 'electricity' ? 0 : Math.max(0, Math.round(this.extendedStockpiles[itemId] ?? 0));
      const shortageWarning = netBalance < 0;
      const bufferDays =
        itemId === 'electricity'
          ? 0
          : netBalance < 0
            ? Math.ceil(stockpile / Math.max(1, Math.abs(netBalance)))
            : 999;
      const crisisActive =
        itemId === 'electricity' ? netBalance < 0 : netBalance < 0 && stockpile <= 0;

      return {
        def,
        domesticOutput,
        domesticConsumption,
        importedUnits,
        exportedUnits,
        availableSurplus,
        rawDeficit,
        netBalance,
        stockpile,
        bufferDays,
        dailyExportRevenue,
        dailyImportCost,
        autoExportEnabled: autoExpOn,
        autoImportBinding: binding,
        crisisActive,
        shortageWarning,
        domesticUnlocked: itemId === 'microchips' ? isMicrochipsUnlocked : true,
      };
    });

    const powerGrid = computePowerGrid({
      baseCapacityMW: Math.round(
        this.powerNeedsBaseline.basePowerCapacityMW * (this.supplyShockMultipliers.electricity ?? 1)
      ),
      addedPlants: this.addedPowerPlants,
      basePlants,
      populationMillions: snap.population,
      civilianFactories: snap.civilianFactories,
      militaryFactories: snap.militaryFactories,
      shipyards: snap.shipyards,
      totalResourceFacilities,
      totalConsumerFactories,
      techPoints: snap.techPoints,
      importedMW: importedPowerMW,
      exportedMW: exportedPowerMW,
      naturalGasShortageRatio: ngShortageRatio,
      uraniumShortageRatio: urShortageRatio,
    });

    // Compute Presidential Crisis Penalties from active shortages
    const extById = new Map(extendedBalances.map((b) => [b.def.id, b]));
    const chipBal = extById.get('microchips')!;
    const cncBal = extById.get('precision_machinery')!;
    const bioBal = extById.get('medical_biotech')!;
    const foodBal = extById.get('food')!;
    const textBal = extById.get('textiles')!;
    const medBal = extById.get('medicine')!;

    const crises: SupplyCrisisAlert[] = [];
    let factorySpeedPenaltyPct = 0;
    let constructionSpeedPenaltyPct = 0;
    let militaryOutputPenaltyPct = 0;
    let techSpeedPenaltyPct = 0;
    let inflationSurgePct = 0;
    let populationGrowthPenaltyPct = 0;
    let healthQualityPenaltyPct = 0;
    let dailyStabilityDrain = 0;
    let dailyRulingSupportDrain = 0;
    let defenseBottleneckActive = false;
    let strikeRiskActive = false;

    if (powerGrid.blackoutActive) {
      factorySpeedPenaltyPct += powerGrid.factorySpeedPenaltyPct;
      constructionSpeedPenaltyPct += Math.round(powerGrid.factorySpeedPenaltyPct * 0.6);
      militaryOutputPenaltyPct += powerGrid.factorySpeedPenaltyPct;
      techSpeedPenaltyPct += powerGrid.techSpeedPenaltyPct;
      dailyStabilityDrain += powerGrid.dailyStabilityLoss;
      dailyRulingSupportDrain -= 0.35;
      crises.push({
        id: 'crisis_blackout',
        itemId: 'electricity',
        severity: 'critical',
        title: `ELEKTRİK KESİNTİSİ (BLACKOUT) · -${(Math.abs(powerGrid.netMW) / 1000).toFixed(1)} GW`,
        description:
          'Ulusal elektrik tüketimi şebeke kapasitesini aştı. Sanayi tesislerinde kesintiler ve sokak protestoları başladı.',
        effectsSummary: `Fabrika Hızı ${powerGrid.factorySpeedPenaltyPct}%, İstikrar ${powerGrid.dailyStabilityLoss}%/gün, Ar-Ge ${powerGrid.techSpeedPenaltyPct}%`,
      });
    }

    if (chipBal.crisisActive) {
      militaryOutputPenaltyPct -= 25;
      techSpeedPenaltyPct -= 20;
      defenseBottleneckActive = true;
      crises.push({
        id: 'crisis_microchips',
        itemId: 'microchips',
        severity: 'critical',
        title: 'MİKROÇİP DARBOĞAZI — SAVUNMA SANAYİİ YAVAŞLADI',
        description:
          'İleri yarı iletken stoku tükendi. KAAN, SİHA, Radar ve ileri teknoloji fabrikaları parça bekliyor.',
        effectsSummary: 'Askeri Üretim -%25, Teknoloji Hızı -%20 · Tayvan/G.Kore/ABD/Japonya’dan ithal edin',
      });
    }

    if (cncBal.crisisActive) {
      constructionSpeedPenaltyPct -= 40;
      crises.push({
        id: 'crisis_cnc',
        itemId: 'precision_machinery',
        severity: 'critical',
        title: 'HASSAS CNC & MAKİNE KITLIĞI',
        description:
          'Sanayi makineleri ve hassas CNC tezgahı stoku tükendi; yeni fabrika kurulumları ağırlaştı.',
        effectsSummary: 'Fabrika İnşaat Hızı -%40 · Almanya/İtalya/Japonya’dan ithalat bağlayın',
      });
    }

    if (bioBal.crisisActive) {
      healthQualityPenaltyPct -= 18;
      populationGrowthPenaltyPct -= 0.25;
      crises.push({
        id: 'crisis_biotech',
        itemId: 'medical_biotech',
        severity: 'warning',
        title: 'TIBBİ CİHAZ & BİYOTEKNOLOJİ AÇIĞI',
        description:
          'Hastanelerde ileri görüntüleme ve biyoteknoloji cihaz tedariki kesildi.',
        effectsSummary: 'Sağlık Kalitesi -%18, Nüfus Artış Hızı -%0,25',
      });
    }

    if (foodBal.crisisActive) {
      inflationSurgePct += 14.5;
      populationGrowthPenaltyPct -= 0.45;
      dailyStabilityDrain -= 0.5;
      dailyRulingSupportDrain -= 0.45;
      crises.push({
        id: 'crisis_food',
        itemId: 'food',
        severity: 'critical',
        title: 'GIDA (YİYECEK) KITLIĞI & ENFLASYON KRİZİ',
        description:
          'Ulusal gıda stoğu tükendi! Market fiyatları fırladı, halk öfkesi doğrudan Başkanlığa yöneliyor.',
        effectsSummary: 'Enflasyon +%14,5, Nüfus Artışı Eksiye Düştü, İstikrar -%0,5/gün, İktidar Oyu Eriyor',
      });
    }

    if (textBal.crisisActive) {
      factorySpeedPenaltyPct -= 15;
      dailyStabilityDrain -= 0.25;
      dailyRulingSupportDrain -= 0.2;
      strikeRiskActive = true;
      crises.push({
        id: 'crisis_textiles',
        itemId: 'textiles',
        severity: 'warning',
        title: 'KIYAFET (TEKSTİL) TEDARİK AÇIĞI — GREV RİSKİ',
        description:
          'Temel giyim ürünlerinde arz sıkıntısı yaşanıyor; işçi verimliliği düşüyor, grev çağrıları arttı.',
        effectsSummary: 'İşçi Verimliliği -%15, İstikrar -%0,25/gün, Sokak Eylemleri Riski',
      });
    }

    if (medBal.crisisActive) {
      factorySpeedPenaltyPct -= 12;
      healthQualityPenaltyPct -= 15;
      dailyStabilityDrain -= 0.3;
      dailyRulingSupportDrain -= 0.25;
      strikeRiskActive = true;
      crises.push({
        id: 'crisis_medicine',
        itemId: 'medicine',
        severity: 'critical',
        title: 'TEMEL İLAÇ KITLIĞI — HALK SAĞLIĞI PROTESTOLARI',
        description:
          'Eczanelerde temel ilaç ve kimya ürünleri tükendi; iş gücü verimliliği ve halk memnuniyeti düşüyor.',
        effectsSummary: 'İşçi Verimliliği -%12, Sağlık -%15, İstikrar -%0,3/gün, Grev & Eylem Riski',
      });
    }

    const supplyCrises: SupplyCrisisEffects = {
      factorySpeedPenaltyPct: Math.max(-75, factorySpeedPenaltyPct),
      constructionSpeedPenaltyPct: Math.max(-75, constructionSpeedPenaltyPct),
      militaryOutputPenaltyPct: Math.max(-75, militaryOutputPenaltyPct),
      techSpeedPenaltyPct: Math.max(-65, techSpeedPenaltyPct),
      inflationSurgePct,
      populationGrowthPenaltyPct: round1(populationGrowthPenaltyPct * 10) / 10,
      healthQualityPenaltyPct,
      dailyStabilityDrain: round1(dailyStabilityDrain),
      dailyRulingSupportDrain: round1(dailyRulingSupportDrain),
      defenseBottleneckActive,
      strikeRiskActive,
      crises,
    };

    totalExportRevenue = round1(totalExportRevenue);
    totalImportCost = round1(totalImportCost);
    const dailyTradeNet = round1(totalExportRevenue - totalImportCost);

    const addedCiv = snap.civilianFactories - this.initialFactories.civilian;
    const addedMil = snap.militaryFactories - this.initialFactories.military;
    const addedShip = snap.shipyards - this.initialFactories.shipyards;
    const totalFacilities = totalResourceFacilities;

    const gdpDeltaBillions =
      addedCiv * 18 +
      addedMil * 10 +
      addedShip * 12 +
      totalFacilities * 9 +
      totalConsumerFactories * 8 +
      Math.round(totalExportRevenue * 0.45);
    const nominalGdpBillions = Math.max(20, this.macroBaseline.nominalGdpBillions + gdpDeltaBillions);
    const gdpRatio = nominalGdpBillions / Math.max(1, this.macroBaseline.nominalGdpBillions);
    const gdpPerCapitaUsd = Math.round(this.macroBaseline.gdpPerCapitaUsd * gdpRatio);

    const growthRatePct = round1(
      Math.max(
        -6.5,
        Math.min(
          12.5,
          this.macroBaseline.growthRatePct +
            taxImpact.growthPctDelta +
            addedCiv * 0.2 +
            totalFacilities * 0.12 +
            (powerGrid.blackoutActive ? -1.8 : 0) +
            (dailyTradeNet > 0 ? Math.min(1.4, dailyTradeNet * 0.03) : 0)
        )
      )
    );
    const inflationPct = round1(
      Math.max(
        0.5,
        this.macroBaseline.inflationPct +
          taxImpact.inflationDelta +
          supplyCrises.inflationSurgePct -
          totalFacilities * 0.25
      )
    );
    const unemploymentPct = round1(
      Math.max(
        2.1,
        this.macroBaseline.unemploymentPct -
          addedCiv * 0.2 -
          addedMil * 0.15 -
          addedShip * 0.12 -
          totalFacilities * 0.1 -
          totalConsumerFactories * 0.1
      )
    );

    const exportDeltaBillions = Math.round(
      addedShip * 6 + addedCiv * 3 + totalFacilities * 2 + totalExportRevenue * 1.6
    );
    const importDeltaBillions = Math.round(totalImportCost * 1.6);
    const exportsBillions = Math.max(1, this.macroBaseline.exportsBillions + exportDeltaBillions);
    const importsBillions = Math.max(1, this.macroBaseline.importsBillions + importDeltaBillions);
    const currentAccountBillions =
      this.macroBaseline.currentAccountBillions + exportDeltaBillions - importDeltaBillions;
    const centralBankReservesBillions = Math.max(
      4,
      Math.round(
        this.macroBaseline.centralBankReservesBillions +
          Math.max(-20, (exportDeltaBillions - importDeltaBillions) * 0.45) +
          (taxImpact.treasuryPctDelta > 8 ? 8 : taxImpact.treasuryPctDelta < -8 ? -4 : 0)
      )
    );
    const publicDebtToGdpPct = round1(
      Math.max(
        8,
        this.macroBaseline.publicDebtToGdpPct / Math.max(0.8, gdpRatio) +
          (taxImpact.treasuryPctDelta > 8 ? -1.8 : taxImpact.treasuryPctDelta < -8 ? 1.4 : 0)
      )
    );

    const stabilityMultiplier = 0.72 + (snap.stability / 100) * 0.45;
    const taxMult = Math.max(0.25, 1 + taxImpact.treasuryPctDelta / 100);
    const dailyTaxRevenue = round1(snap.civilianFactories * 0.95 * stabilityMultiplier * taxMult);
    const dailyResourceIncome = round1(
      snap.resources.reduce((s, r) => s + r.dailyOutput * r.valuePerUnit, 0) *
        stabilityMultiplier *
        taxMult
    );
    const dailyMilitaryUpkeep = round1(snap.militaryFactories * 0.45 * stabilityMultiplier);

    const populationGrowthRatePct =
      Math.round(
        (0.32 + taxImpact.populationGrowthDelta + supplyCrises.populationGrowthPenaltyPct) * 100
      ) / 100;
    const healthQualityPct = Math.max(25, Math.min(100, 82 + supplyCrises.healthQualityPenaltyPct));
    const workerProductivityPct = Math.max(
      30,
      Math.min(115, 100 + supplyCrises.factorySpeedPenaltyPct)
    );

    // Build global trade partners directory for Trade Agreement UI
    const tradePartners: TradePartnerAgreementView[] = GLOBAL_TRADE_SUPPLIERS.filter(
      (p) => p.countryId !== this.country.id
    )
      .map((p) => {
        const rel = getDiplomaticRelation(this.country.isoNumeric, p.isoNumeric);
        const disrupted = this.disruptedPartners.has(p.countryId);
        const hasAgreement = this.activeAgreements.has(p.countryId) && !disrupted;
        const blocked = disrupted || rel.score <= -35;
        const score = Math.max(
          -100,
          Math.min(
            100,
            rel.score + taxImpact.tradeRelationDelta + (hasAgreement ? 12 : 0) + (disrupted ? -70 : 0)
          )
        );
        return {
          countryId: p.countryId,
          iso2: p.iso2,
          name: p.name,
          exports: p.exports,
          relationScore: score,
          statusLabel: disrupted ? 'Savaş / Ambargo' : rel.statusLabel,
          hasAgreement,
          disrupted,
          blocked,
          blockReason: disrupted
            ? 'Savaş / Ambargo — Anlaşma Askıda'
            : blocked
              ? 'Yaptırım / Düşman — Anlaşma Yasak'
              : undefined,
        };
      })
      .sort((a, b) => {
        if (a.hasAgreement !== b.hasAgreement) return a.hasAgreement ? -1 : 1;
        if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
        return b.relationScore - a.relationScore;
      });

    const geoBalances = supplyBalances.filter((b) => LEGACY_GEO_IDS.has(b.endowment.id));

    const management: EconomyManagementSnapshot = {
      countryId: this.country.id,
      taxPolicy: this.taxPolicy,
      taxRates: { ...this.taxRates },
      taxImpact,
      baseDailyFiscalRevenue: baseFiscal,
      macro: {
        nominalGdpBillions,
        baseGdpBillions: this.macroBaseline.nominalGdpBillions,
        worldGdpRank: this.macroBaseline.worldGdpRank,
        gdpPerCapitaUsd,
        growthRatePct,
        inflationPct,
        unemploymentPct,
        exportsBillions,
        importsBillions,
        currentAccountBillions,
        centralBankReservesBillions,
        publicDebtToGdpPct,
      },
      provinces: this.provinces,
      provinceUsedSlots: { ...this.provinceUsedSlots },
      admin1ExtraSlots: { ...this.admin1ExtraSlots },
      constructionQueue: this.constructionQueue.map((j) => ({ ...j })),
      maxConcurrentConstructions: MAX_CONCURRENT_CONSTRUCTIONS,
      supplyBalances,
      geoBalances,
      autoExportSurplus: this.autoExportSurplus,
      autoExportResources: { ...this.autoExportResources },
      manualExportUnits: { ...this.manualExportUnits },
      importContracts: this.importContracts.map((c) => ({ ...c })),
      tradePartners,
      activeAgreementIds: Array.from(this.activeAgreements),
      disruptedPartnerIds: Array.from(this.disruptedPartners),
      tradeAlerts: this.tradeAlerts.map((a) => ({ ...a })),
      dailyTaxRevenue,
      dailyResourceIncome,
      dailyMilitaryUpkeep,
      dailyExportRevenue: totalExportRevenue,
      dailyImportCost: totalImportCost,
      dailyTradeNet,
      completedBuildingsCount: this.completedBuildingsCount,
      powerGrid,
      extendedBalances,
      consumerFactoryCounts: { ...this.addedConsumerFactories },
      supplyCrises,
      domesticMicrochipsUnlocked: isMicrochipsUnlocked,
      populationGrowthRatePct,
      healthQualityPct,
      workerProductivityPct,
    };

    return { management, dailyTradeNet };
  }

  private recalc(base: EconomySnapshot): EconomySnapshot {
    const economyMod = this.buildManagementModifiers(base);
    const combined = combineModifiers(
      combineModifiers(
        combineModifiers(this.ministryModifiers, this.legislationModifiers),
        this.ideologyModifiers
      ),
      economyMod
    );
    const computed = recalculateEconomySnapshot(base, combined, this.baselines);
    const { management, dailyTradeNet } = this.computeSupplyBalancesAndManagement(computed);
    this.managementSnapshot = management;

    const crises = management.supplyCrises;
    let adjustedSpeed = computed.constructionSpeedPct;
    let adjustedMil = computed.dailyMilitaryOutput;
    let adjustedTech = computed.dailyTechDelta;

    if (crises.constructionSpeedPenaltyPct < 0) {
      adjustedSpeed = Math.max(
        25,
        Math.round(adjustedSpeed * (1 + crises.constructionSpeedPenaltyPct / 100))
      );
    }
    if (crises.militaryOutputPenaltyPct < 0) {
      adjustedMil = Math.max(
        1,
        Math.round(adjustedMil * (1 + crises.militaryOutputPenaltyPct / 100))
      );
    }
    if (crises.techSpeedPenaltyPct < 0) {
      adjustedTech =
        Math.round(
          Math.max(0.05, adjustedTech * (1 + crises.techSpeedPenaltyPct / 100)) * 100
        ) / 100;
    }

    const adjustedManpower = Math.max(0, computed.manpower - this.spentManpower);

    if (
      dailyTradeNet !== 0 ||
      adjustedSpeed !== computed.constructionSpeedPct ||
      adjustedMil !== computed.dailyMilitaryOutput ||
      adjustedTech !== computed.dailyTechDelta ||
      adjustedManpower !== computed.manpower
    ) {
      return {
        ...computed,
        manpower: adjustedManpower,
        dailyTreasuryDelta: round1(computed.dailyTreasuryDelta + dailyTradeNet),
        constructionSpeedPct: adjustedSpeed,
        dailyMilitaryOutput: adjustedMil,
        dailyTechDelta: adjustedTech,
      };
    }
    return computed;
  }

  resetForCountry(country: CountryData) {
    this.country = country;
    const startSnap = createInitialEconomySnapshot(country);
    this.baselines = {
      stability: startSnap.stability,
      manpower: startSnap.manpower,
      dailyTechDelta: startSnap.dailyTechDelta,
    };
    this.macroBaseline = getCountryMacroBaseline(country);
    this.initialFactories = {
      civilian: startSnap.civilianFactories,
      military: startSnap.militaryFactories,
      shipyards: startSnap.shipyards,
    };
    this.provinces = getCountryIndustrialProvinces(country);
    this.provinceUsedSlots = this.initProvinceSlots(this.provinces);
    this.admin1ExtraSlots = {};
    this.endowments = getCountrySupplyEndowments(country);
    this.facilityLevels = createZeroSupplyRecord();
    this.extraStockpiles = this.initExtraStockpiles(this.endowments);
    this.taxPolicy = 'balanced';
    this.taxRates = { ...DEFAULT_TAX_RATES };
    this.constructionQueue = [];
    this.autoExportSurplus = false;
    this.autoExportResources = createFalseSupplyRecord();
    this.manualExportUnits = createZeroSupplyRecord();
    this.importContracts = [];
    this.autoImportBindings = {};
    this.activeAgreements = getInitialAgreementsForCountry(country);
    this.disruptedPartners = new Set();
    this.tradeAlerts = [];
    this.completedBuildingsCount = 0;
    this.powerNeedsBaseline = getCountryPowerAndNeedsBaseline(country);
    this.addedPowerPlants = createZeroPowerPlantRecord();
    this.addedConsumerFactories = createZeroConsumerFactoryRecord();
    this.extendedStockpiles = createInitialExtendedStockpiles(this.powerNeedsBaseline);
    this.extendedAutoImports = {};
    this.extendedAutoExports = createFalseExtendedRecord();
    this.domesticMicrochipsUnlocked = this.powerNeedsBaseline.domesticMicrochipsBase > 0;
    this.supplyShockMultipliers = {};
    this.cumulativeCrisisStabilityLoss = 0;
    this.spentManpower = 0;

    this.ministryModifiers = createZeroModifiers();
    this.legislationModifiers = createZeroModifiers();
    this.ideologyModifiers = createZeroModifiers();
    this.snapshot = this.recalc(startSnap);
    this.emit();
  }

  setPresidentialCrisisListener(fn: ((supportDelta: number, reason: string) => void) | null): void {
    this.presidentialCrisisListener = fn;
  }

  unlockDomesticMicrochips(): void {
    if (this.domesticMicrochipsUnlocked) return;
    this.domesticMicrochipsUnlocked = true;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  setSupplyShock(itemId: ExtendedSupplyId, outputMultiplier: number): void {
    this.supplyShockMultipliers[itemId] = Math.max(0, Math.min(2, outputMultiplier));
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  drainExtendedStockpile(itemId: ExtendedSupplyId): void {
    this.extendedStockpiles[itemId] = 0;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  getAvailableResources(): { politicalPower: number; treasury: number } {
    return {
      politicalPower: this.snapshot.politicalPower,
      treasury: this.snapshot.treasury,
    };
  }

  spendResources(ppCost: number, treasuryCost: number): boolean {
    const s = this.snapshot;
    if (s.politicalPower < ppCost || s.treasury < treasuryCost) {
      return false;
    }
    this.snapshot = {
      ...s,
      politicalPower: round1(Math.max(0, s.politicalPower - ppCost)),
      treasury: round1(Math.max(0, s.treasury - treasuryCost)),
    };
    this.emit();
    return true;
  }

  spendMilitaryProduction(cost: {
    treasury: number;
    manpower: number;
    oil: number;
    steel: number;
  }): { ok: boolean; reason?: string } {
    const s = this.snapshot;
    const oilStock = this.getStockpile('oil');
    const steelStock = this.getStockpile('steel');
    if (s.treasury < cost.treasury) {
      return { ok: false, reason: `Yetersiz Hazine ($${cost.treasury}M gerekli).` };
    }
    if (s.manpower < cost.manpower) {
      return {
        ok: false,
        reason: `Yetersiz İnsan Gücü (${cost.manpower.toLocaleString('tr-TR')} gerekli).`,
      };
    }
    if (oilStock < cost.oil) {
      return { ok: false, reason: `Yetersiz Petrol stoğu (${cost.oil} varil gerekli).` };
    }
    if (steelStock < cost.steel) {
      return { ok: false, reason: `Yetersiz Çelik stoğu (${cost.steel} ton gerekli).` };
    }

    this.spentManpower += cost.manpower;
    const nextResources = this.adjustStockpiles({
      oil: -cost.oil,
      steel: -cost.steel,
    });
    this.snapshot = {
      ...s,
      treasury: round1(Math.max(0, s.treasury - cost.treasury)),
      manpower: Math.max(0, s.manpower - cost.manpower),
      resources: nextResources,
    };
    this.emit();
    return { ok: true };
  }

  refundMilitaryProduction(refund: {
    treasury: number;
    manpower: number;
    oil: number;
    steel: number;
  }): void {
    const s = this.snapshot;
    this.spentManpower = Math.max(0, this.spentManpower - refund.manpower);
    const nextResources = this.adjustStockpiles({
      oil: refund.oil,
      steel: refund.steel,
    });
    this.snapshot = {
      ...s,
      treasury: round1(s.treasury + refund.treasury),
      manpower: s.manpower + refund.manpower,
      resources: nextResources,
    };
    this.emit();
  }

  setMinistryModifiers(modifiers: MinistryModifiers): void {
    this.ministryModifiers = modifiers;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  setLegislationModifiers(modifiers: MinistryModifiers): void {
    this.legislationModifiers = modifiers;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  setIdeologyModifiers(modifiers: MinistryModifiers): void {
    this.ideologyModifiers = modifiers;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  addTreasury(amount: number): void {
    if (amount <= 0) return;
    this.snapshot = {
      ...this.snapshot,
      treasury: round1(this.snapshot.treasury + amount),
    };
    this.emit();
  }

  applyStabilityDelta(delta: number): void {
    if (delta === 0) return;
    const nextStability = Math.max(5, Math.min(100, Math.round(this.snapshot.stability + delta)));
    this.snapshot = {
      ...this.snapshot,
      stability: nextStability,
    };
    this.emit();
  }

  applyDiplomaticTribute(treasuryAmount: number, resourceBonus: number): void {
    if (treasuryAmount <= 0 && resourceBonus <= 0) return;
    const nextResources =
      resourceBonus > 0
        ? this.snapshot.resources.map((r) =>
            r.id === 'steel' || r.id === 'oil'
              ? { ...r, stockpile: Math.round(r.stockpile + resourceBonus * 0.5) }
              : r
          )
        : this.snapshot.resources;
    this.snapshot = {
      ...this.snapshot,
      treasury: round1(this.snapshot.treasury + Math.max(0, treasuryAmount)),
      resources: nextResources,
    };
    this.emit();
  }

  setTaxPolicy(id: TaxPolicyId): void {
    this.taxPolicy = id;
    this.taxRates = { ...TAX_POLICY_PRESET_RATES[id] };
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  applyTaxRates(rates: TaxRates): void {
    this.taxRates = clampTaxRates(rates);
    const avg =
      (this.taxRates.income +
        this.taxRates.corporate +
        this.taxRates.vat +
        this.taxRates.tariffs +
        this.taxRates.wealth) /
      5;
    this.taxPolicy = avg <= 14 ? 'low' : avg >= 24 ? 'high' : 'balanced';
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  private getStockpile(id: StrategicResourceId): number {
    return this.snapshot.resources.find((r) => r.id === id)?.stockpile ?? 0;
  }

  private adjustStockpiles(
    deltas: Partial<Record<StrategicResourceId, number>>
  ): StrategicResourceState[] {
    return this.snapshot.resources.map((res) => {
      const delta = deltas[res.id] ?? 0;
      if (delta === 0) return res;
      return {
        ...res,
        stockpile: Math.max(0, Math.round(res.stockpile + delta)),
      };
    });
  }

  /**
   * Queues construction directly from an interactive Admin-1 province click on the WorldMapCanvas.
   */
  queueMapConstruction(
    toolId: MapBuildToolId,
    province: { id: string; name: string; lon: number; lat: number; countryIso3: string }
  ): EconomyActionResult {
    if (province.countryIso3 !== this.country.id) {
      return {
        ok: false,
        reason: 'foreign-province',
        detail: `Yalnızca kendi ülkenizin (${this.country.name}) illerinde inşaat yapabilirsiniz.`,
      };
    }

    const normKey = normalizeProvinceLookupKey(province.name);
    const profile = getAdmin1ConstructionProfile(this.country.id, province.name, this.endowments);
    const queuedHere = this.constructionQueue.filter((j) => j.admin1Key === normKey).length;
    const usedSlots = profile.baseUsedSlots + (this.admin1ExtraSlots[normKey] ?? 0) + queuedHere;

    const eligibility = evaluateMapBuildEligibility(
      this.country,
      province.name,
      toolId,
      usedSlots,
      this.endowments
    );
    if (!eligibility.eligible) {
      return {
        ok: false,
        reason:
          toolId === 'shipyard' && !profile.coastal
            ? 'not-coastal'
            : usedSlots >= profile.maxSlots
              ? 'max-slots'
              : 'not-in-territory',
        detail: eligibility.reason,
      };
    }

    if (this.constructionQueue.length >= MAX_CONCURRENT_CONSTRUCTIONS) {
      return {
        ok: false,
        reason: 'queue-full',
        detail: `Aynı anda en fazla ${MAX_CONCURRENT_CONSTRUCTIONS} inşaat projesi yürütülebilir.`,
      };
    }

    const tool = getMapBuildTools(this.country).find((t) => t.id === toolId);
    if (!tool) {
      return { ok: false, reason: 'not-found' };
    }

    if (tool.kind === 'resource') {
      const resId = tool.id as SupplyResourceId;
      const curLv = this.facilityLevels[resId] ?? 0;
      const queuedRes = this.constructionQueue.filter(
        (j) => j.kind === 'resource' && j.resourceId === resId
      ).length;
      if (curLv + queuedRes >= MAX_RESOURCE_FACILITY_LEVEL) {
        return {
          ok: false,
          reason: 'max-level',
          detail: `${tool.label} ulusal azami seviyeye (${MAX_RESOURCE_FACILITY_LEVEL}/${MAX_RESOURCE_FACILITY_LEVEL}) ulaştı.`,
        };
      }
    }

    const s = this.snapshot;
    if (s.treasury < tool.treasuryCost) {
      return {
        ok: false,
        reason: 'insufficient-treasury',
        detail: `Yetersiz Hazine ($${tool.treasuryCost}M gerekli).`,
      };
    }

    if (
      this.getStockpile('concrete') < tool.concreteCost ||
      this.getStockpile('steel') < tool.steelCost ||
      this.getStockpile('timber') < tool.timberCost
    ) {
      return {
        ok: false,
        reason: 'insufficient-materials',
        detail: `Yetersiz inşaat stoğu (${tool.concreteCost} Beton, ${tool.steelCost} Çelik${tool.timberCost > 0 ? `, ${tool.timberCost} Kereste` : ''} gerekli).`,
      };
    }

    const nextResources = this.adjustStockpiles({
      concrete: -tool.concreteCost,
      steel: -tool.steelCost,
      timber: -tool.timberCost,
    });

    this.constructionQueue.push({
      id: `job_${this.jobSeq++}`,
      kind: tool.kind,
      buildType: tool.kind === 'industrial' ? (tool.id as FacilityBuildType) : undefined,
      powerPlantId: tool.kind === 'power' ? (tool.id as PowerPlantId) : undefined,
      consumerFactoryId: tool.kind === 'consumer' ? (tool.id as ConsumerFactoryId) : undefined,
      resourceId: tool.kind === 'resource' ? (tool.id as SupplyResourceId) : undefined,
      provinceId: province.id,
      provinceName: province.name,
      admin1Key: normKey,
      lon: province.lon,
      lat: province.lat,
      label: `${tool.label} — ${province.name}`,
      totalDays: eligibility.effectiveBuildDays,
      progressDays: 0,
      treasuryCost: tool.treasuryCost,
      concreteCost: tool.concreteCost,
      steelCost: tool.steelCost,
      timberCost: tool.timberCost,
    });

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - tool.treasuryCost),
      resources: nextResources,
    });
    this.emit();
    return { ok: true };
  }

  queueIndustrialConstruction(type: FacilityBuildType, provinceId: string): EconomyActionResult {
    if (this.constructionQueue.length >= MAX_CONCURRENT_CONSTRUCTIONS) {
      return {
        ok: false,
        reason: 'queue-full',
        detail: `Aynı anda en fazla ${MAX_CONCURRENT_CONSTRUCTIONS} inşaat projesi yürütülebilir.`,
      };
    }

    const province = this.provinces.find((p) => p.id === provinceId);
    if (!province) {
      return { ok: false, reason: 'not-found', detail: 'Seçili il/bölge bulunamadı.' };
    }

    const spec = INDUSTRIAL_BUILD_SPECS[type];
    if (spec.coastalOnly && isLandlockedCountry(this.country.id)) {
      return {
        ok: false,
        reason: 'not-coastal',
        detail: 'Denize kıyısı olmayan ülkelerde tersane inşa edilemez',
      };
    }
    if (spec.coastalOnly && !province.coastal) {
      return {
        ok: false,
        reason: 'not-coastal',
        detail: 'Tersane yalnızca kıyı şehirlerine inşa edilebilir',
      };
    }

    const queuedInProvince = this.constructionQueue.filter(
      (j) => j.kind === 'industrial' && j.provinceId === provinceId
    ).length;
    const usedSlots = (this.provinceUsedSlots[provinceId] ?? 0) + queuedInProvince;
    if (usedSlots >= province.maxSlots) {
      return {
        ok: false,
        reason: 'max-slots',
        detail: `${province.name} sanayi parselleri dolu (${province.maxSlots}/${province.maxSlots}).`,
      };
    }

    const s = this.snapshot;
    if (s.treasury < spec.treasuryCost) {
      return {
        ok: false,
        reason: 'insufficient-treasury',
        detail: `Yetersiz Hazine ($${spec.treasuryCost}M gerekli).`,
      };
    }

    if (
      this.getStockpile('concrete') < spec.concreteCost ||
      this.getStockpile('steel') < spec.steelCost ||
      this.getStockpile('timber') < spec.timberCost
    ) {
      return {
        ok: false,
        reason: 'insufficient-materials',
        detail: `Yetersiz inşaat stoğu (${spec.concreteCost} Beton, ${spec.steelCost} Çelik, ${spec.timberCost} Kereste gerekli).`,
      };
    }

    const nextResources = this.adjustStockpiles({
      concrete: -spec.concreteCost,
      steel: -spec.steelCost,
      timber: -spec.timberCost,
    });

    const normKey = normalizeProvinceLookupKey(province.name.split('/')[0].trim());

    this.constructionQueue.push({
      id: `job_${this.jobSeq++}`,
      kind: 'industrial',
      buildType: type,
      provinceId: province.id,
      provinceName: province.name,
      admin1Key: normKey,
      label: `${spec.label} — ${province.name}`,
      totalDays: spec.buildDays,
      progressDays: 0,
      treasuryCost: spec.treasuryCost,
      concreteCost: spec.concreteCost,
      steelCost: spec.steelCost,
      timberCost: spec.timberCost,
    });

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - spec.treasuryCost),
      resources: nextResources,
    });
    this.emit();
    return { ok: true };
  }

  queueResourceFacility(resourceId: SupplyResourceId): EconomyActionResult {
    const endowment = this.endowments.find((e) => e.id === resourceId);
    if (!endowment) {
      return { ok: false, reason: 'not-found' };
    }

    if (!endowment.available) {
      return {
        ok: false,
        reason: 'not-in-territory',
        detail: endowment.regionNote,
      };
    }

    const currentLevel = this.facilityLevels[resourceId] ?? 0;
    const queuedForRes = this.constructionQueue.filter(
      (j) => j.kind === 'resource' && j.resourceId === resourceId
    ).length;
    if (currentLevel + queuedForRes >= MAX_RESOURCE_FACILITY_LEVEL) {
      return {
        ok: false,
        reason: 'max-level',
        detail: `${endowment.facilityName} azami kapasiteye (Seviye ${MAX_RESOURCE_FACILITY_LEVEL}) ulaştı.`,
      };
    }

    if (this.constructionQueue.length >= MAX_CONCURRENT_CONSTRUCTIONS) {
      return {
        ok: false,
        reason: 'queue-full',
        detail: `Aynı anda en fazla ${MAX_CONCURRENT_CONSTRUCTIONS} inşaat projesi yürütülebilir.`,
      };
    }

    const s = this.snapshot;
    if (s.treasury < endowment.facilityCostTreasury) {
      return {
        ok: false,
        reason: 'insufficient-treasury',
        detail: `Yetersiz Hazine ($${endowment.facilityCostTreasury}M gerekli).`,
      };
    }

    if (
      this.getStockpile('concrete') < endowment.facilityCostConcrete ||
      this.getStockpile('steel') < endowment.facilityCostSteel
    ) {
      return {
        ok: false,
        reason: 'insufficient-materials',
        detail: `Yetersiz stok (${endowment.facilityCostConcrete} Beton, ${endowment.facilityCostSteel} Çelik gerekli).`,
      };
    }

    const nextResources = this.adjustStockpiles({
      concrete: -endowment.facilityCostConcrete,
      steel: -endowment.facilityCostSteel,
    });

    const targetLevel = currentLevel + queuedForRes + 1;
    this.constructionQueue.push({
      id: `job_${this.jobSeq++}`,
      kind: 'resource',
      resourceId,
      label: `${endowment.facilityName} (Faz ${targetLevel})`,
      totalDays: endowment.facilityBuildDays,
      progressDays: 0,
      treasuryCost: endowment.facilityCostTreasury,
      concreteCost: endowment.facilityCostConcrete,
      steelCost: endowment.facilityCostSteel,
      timberCost: 0,
    });

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - endowment.facilityCostTreasury),
      resources: nextResources,
    });
    this.emit();
    return { ok: true };
  }

  queuePowerPlant(plantId: PowerPlantId): EconomyActionResult {
    const spec = POWER_PLANT_SPECS[plantId];
    if (!spec) return { ok: false, reason: 'not-found' };
    if (this.constructionQueue.length >= MAX_CONCURRENT_CONSTRUCTIONS) {
      return {
        ok: false,
        reason: 'queue-full',
        detail: `Aynı anda en fazla ${MAX_CONCURRENT_CONSTRUCTIONS} inşaat projesi yürütülebilir.`,
      };
    }
    const s = this.snapshot;
    if (s.treasury < spec.treasuryCost) {
      return {
        ok: false,
        reason: 'insufficient-treasury',
        detail: `Yetersiz Hazine ($${spec.treasuryCost}M gerekli).`,
      };
    }
    if (
      this.getStockpile('concrete') < spec.concreteCost ||
      this.getStockpile('steel') < spec.steelCost ||
      this.getStockpile('timber') < spec.timberCost
    ) {
      return {
        ok: false,
        reason: 'insufficient-materials',
        detail: `Yetersiz stok (${spec.concreteCost} Beton, ${spec.steelCost} Çelik gerekli).`,
      };
    }
    const nextResources = this.adjustStockpiles({
      concrete: -spec.concreteCost,
      steel: -spec.steelCost,
      timber: -spec.timberCost,
    });
    this.constructionQueue.push({
      id: `job_${this.jobSeq++}`,
      kind: 'power',
      powerPlantId: plantId,
      label: `${spec.label} (Ulusal Şebeke)`,
      totalDays: spec.buildDays,
      progressDays: 0,
      treasuryCost: spec.treasuryCost,
      concreteCost: spec.concreteCost,
      steelCost: spec.steelCost,
      timberCost: spec.timberCost,
    });
    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - spec.treasuryCost),
      resources: nextResources,
    });
    this.emit();
    return { ok: true };
  }

  queueConsumerFactory(factoryId: ConsumerFactoryId): EconomyActionResult {
    const spec = CONSUMER_FACTORY_SPECS[factoryId];
    if (!spec) return { ok: false, reason: 'not-found' };
    if (this.constructionQueue.length >= MAX_CONCURRENT_CONSTRUCTIONS) {
      return {
        ok: false,
        reason: 'queue-full',
        detail: `Aynı anda en fazla ${MAX_CONCURRENT_CONSTRUCTIONS} inşaat projesi yürütülebilir.`,
      };
    }
    const s = this.snapshot;
    if (s.treasury < spec.treasuryCost) {
      return {
        ok: false,
        reason: 'insufficient-treasury',
        detail: `Yetersiz Hazine ($${spec.treasuryCost}M gerekli).`,
      };
    }
    if (
      this.getStockpile('concrete') < spec.concreteCost ||
      this.getStockpile('steel') < spec.steelCost ||
      this.getStockpile('timber') < spec.timberCost
    ) {
      return {
        ok: false,
        reason: 'insufficient-materials',
        detail: `Yetersiz stok (${spec.concreteCost} Beton, ${spec.steelCost} Çelik gerekli).`,
      };
    }
    const nextResources = this.adjustStockpiles({
      concrete: -spec.concreteCost,
      steel: -spec.steelCost,
      timber: -spec.timberCost,
    });
    this.constructionQueue.push({
      id: `job_${this.jobSeq++}`,
      kind: 'consumer',
      consumerFactoryId: factoryId,
      label: `${spec.label}`,
      totalDays: spec.buildDays,
      progressDays: 0,
      treasuryCost: spec.treasuryCost,
      concreteCost: spec.concreteCost,
      steelCost: spec.steelCost,
      timberCost: spec.timberCost,
    });
    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - spec.treasuryCost),
      resources: nextResources,
    });
    this.emit();
    return { ok: true };
  }

  cancelConstructionJob(jobId: string): void {
    const idx = this.constructionQueue.findIndex((j) => j.id === jobId);
    if (idx === -1) return;
    const [job] = this.constructionQueue.splice(idx, 1);

    const nextResources = this.adjustStockpiles({
      concrete: Math.round(job.concreteCost * 0.7),
      steel: Math.round(job.steelCost * 0.7),
      timber: Math.round(job.timberCost * 0.7),
    });

    this.snapshot = this.recalc({
      ...this.snapshot,
      treasury: round1(this.snapshot.treasury + job.treasuryCost * 0.7),
      resources: nextResources,
    });
    this.emit();
  }

  // ==================== TRADE AGREEMENTS & AUTO-IMPORT / AUTO-EXPORT ====================

  signTradeAgreement(partnerCountryId: string): EconomyActionResult {
    const partner = GLOBAL_TRADE_SUPPLIERS.find((p) => p.countryId === partnerCountryId);
    if (!partner || partner.countryId === this.country.id) {
      return { ok: false, reason: 'not-found', detail: 'Ticaret ortağı bulunamadı.' };
    }
    const rel = getDiplomaticRelation(this.country.isoNumeric, partner.isoNumeric);
    if (rel.score <= -35) {
      return {
        ok: false,
        reason: 'supplier-blocked',
        detail: `${partner.name} ile diplomatik ilişkiler nedeniyle (${rel.statusLabel}) ticaret anlaşması imzalanamaz.`,
      };
    }

    this.disruptedPartners.delete(partnerCountryId);
    this.activeAgreements.add(partnerCountryId);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  cancelTradeAgreement(partnerCountryId: string): void {
    if (!this.activeAgreements.has(partnerCountryId)) return;
    this.activeAgreements.delete(partnerCountryId);
    this.disruptedPartners.add(partnerCountryId);
    this.haltPartnerRoutesWithAlert(
      partnerCountryId,
      'Diplomatik gerilim veya savaş nedeniyle ticaret anlaşması sona erdi.'
    );
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  private haltPartnerRoutesWithAlert(partnerCountryId: string, reasonText: string): void {
    const partner = GLOBAL_TRADE_SUPPLIERS.find((p) => p.countryId === partnerCountryId);
    const partnerName = partner?.name ?? partnerCountryId;

    // Remove manual contracts from broken partner
    this.importContracts = this.importContracts.filter(
      (c) => c.partnerCountryId !== partnerCountryId
    );

    // Halt any active Auto-Import bindings and generate red alert with alternative suppliers
    for (const resId of SUPPLY_RESOURCE_ORDER) {
      const binding = this.autoImportBindings[resId];
      if (!binding || binding.partnerCountryId !== partnerCountryId || !binding.active) continue;

      this.autoImportBindings[resId] = {
        ...binding,
        active: false,
        unitsPerDay: 0,
        dailyCost: 0,
      };

      const endowment = this.endowments.find((e) => e.id === resId);
      const alternatives = getTradeSuppliersForResource(this.country, resId, {
        activeAgreements: this.activeAgreements,
        disruptedPartners: this.disruptedPartners,
      })
        .filter((s) => !s.blocked && s.partner.countryId !== partnerCountryId)
        .slice(0, 3)
        .map((s) => ({
          countryId: s.partner.countryId,
          name: s.partner.name,
          iso2: s.partner.iso2,
          hasAgreement: s.hasAgreement,
        }));

      this.tradeAlerts.unshift({
        id: `alert_${this.alertSeq++}`,
        resourceId: resId,
        isExtended: false,
        resourceName: endowment?.shortName ?? resId,
        brokenPartnerId: partnerCountryId,
        brokenPartnerName: partnerName,
        reason: reasonText,
        alternatives,
      });
    }

    // Halt any active Extended Auto-Import bindings (Electricity, Microchips, CNC, Biotech, Food, Textiles, Medicine)
    for (const itemId of EXTENDED_SUPPLY_ORDER) {
      const binding = this.extendedAutoImports[itemId];
      if (!binding || binding.partnerCountryId !== partnerCountryId || !binding.active) continue;

      this.extendedAutoImports[itemId] = {
        ...binding,
        active: false,
        unitsPerDay: 0,
        dailyCost: 0,
      };

      const def = EXTENDED_SUPPLY_DEFS[itemId];
      const alternatives = getExtendedSuppliersForItem(this.country, itemId, {
        activeAgreements: this.activeAgreements,
        disruptedPartners: this.disruptedPartners,
      })
        .filter((s) => !s.blocked && s.partner.countryId !== partnerCountryId)
        .slice(0, 3)
        .map((s) => ({
          countryId: s.partner.countryId,
          name: s.partner.name,
          iso2: s.partner.iso2,
          hasAgreement: s.hasAgreement,
        }));

      this.tradeAlerts.unshift({
        id: `alert_${this.alertSeq++}`,
        resourceId: itemId,
        isExtended: true,
        resourceName: def.shortName,
        brokenPartnerId: partnerCountryId,
        brokenPartnerName: partnerName,
        reason: reasonText,
        alternatives,
      });
    }
  }

  breakTradeAgreement(partnerCountryId: string, reason = 'Ticaret anlaşması feshedildi'): void {
    this.activeAgreements.delete(partnerCountryId);
    this.haltPartnerRoutesWithAlert(partnerCountryId, reason);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  triggerPartnerDisruption(
    partnerCountryId: string,
    reason = 'Savaş / Diplomatik Ambargo nedeniyle tedarik hattı kesildi'
  ): void {
    this.activeAgreements.delete(partnerCountryId);
    this.disruptedPartners.add(partnerCountryId);
    this.haltPartnerRoutesWithAlert(partnerCountryId, reason);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  dismissTradeAlert(alertId: string): void {
    this.tradeAlerts = this.tradeAlerts.filter((a) => a.id !== alertId);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  bindAutoImport(resourceId: SupplyResourceId, partnerCountryId: string): EconomyActionResult {
    const suppliers = getTradeSuppliersForResource(this.country, resourceId, {
      tariffRelationDelta: this.managementSnapshot.taxImpact.tradeRelationDelta,
      tariffCostPct: this.managementSnapshot.taxImpact.tariffImportCostPct,
      activeAgreements: this.activeAgreements,
      disruptedPartners: this.disruptedPartners,
    });
    const evaluated = suppliers.find((s) => s.partner.countryId === partnerCountryId);
    if (!evaluated) {
      return { ok: false, reason: 'not-found', detail: 'Seçilen ülke bu kaynağı ihraç etmiyor.' };
    }
    if (evaluated.blocked) {
      return {
        ok: false,
        reason: 'supplier-blocked',
        detail: `${evaluated.partner.name} ile savaş/yaptırım nedeniyle otomatik ithalat bağlanamaz.`,
      };
    }
    if (!this.activeAgreements.has(partnerCountryId)) {
      return {
        ok: false,
        reason: 'no-trade-agreement',
        detail: `Otomatik ithalat için önce ${evaluated.partner.name} ile Ticaret Anlaşması imzalamalısınız.`,
      };
    }

    this.autoImportBindings[resourceId] = {
      resourceId,
      partnerCountryId: evaluated.partner.countryId,
      partnerName: evaluated.partner.name,
      partnerIso2: evaluated.partner.iso2,
      active: true,
      unitsPerDay: 0,
      dailyCost: 0,
    };

    // Clear any disruption alerts for this resource now that a healthy supplier is bound
    this.tradeAlerts = this.tradeAlerts.filter((a) => a.resourceId !== resourceId);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  toggleAutoImport(resourceId: SupplyResourceId, active: boolean): EconomyActionResult {
    const existing = this.autoImportBindings[resourceId];
    if (!existing) {
      return {
        ok: false,
        reason: 'not-found',
        detail: 'Önce bu kaynak için anlaşmalı bir tedarikçi ülke seçin.',
      };
    }
    if (active) {
      return this.bindAutoImport(resourceId, existing.partnerCountryId);
    }
    this.autoImportBindings[resourceId] = {
      ...existing,
      active: false,
      unitsPerDay: 0,
      dailyCost: 0,
    };
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  toggleResourceAutoExport(resourceId: SupplyResourceId): void {
    const next = !this.autoExportResources[resourceId];
    this.autoExportResources[resourceId] = next;
    if (!next) {
      this.autoExportSurplus = false;
    }
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  toggleAutoExport(): void {
    this.autoExportSurplus = !this.autoExportSurplus;
    for (const id of SUPPLY_RESOURCE_ORDER) {
      this.autoExportResources[id] = this.autoExportSurplus;
    }
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  bindExtendedAutoImport(itemId: ExtendedSupplyId, partnerCountryId: string): EconomyActionResult {
    const suppliers = getExtendedSuppliersForItem(this.country, itemId, {
      tariffRelationDelta: this.managementSnapshot.taxImpact.tradeRelationDelta,
      tariffCostPct: this.managementSnapshot.taxImpact.tariffImportCostPct,
      activeAgreements: this.activeAgreements,
      disruptedPartners: this.disruptedPartners,
    });
    const evaluated = suppliers.find((s) => s.partner.countryId === partnerCountryId);
    if (!evaluated) {
      return { ok: false, reason: 'not-found', detail: 'Seçilen ülke bu ürünü ihraç etmiyor.' };
    }
    if (evaluated.blocked) {
      return {
        ok: false,
        reason: 'supplier-blocked',
        detail: `${evaluated.partner.name} ile savaş/yaptırım nedeniyle otomatik ithalat bağlanamaz.`,
      };
    }
    if (!this.activeAgreements.has(partnerCountryId)) {
      return {
        ok: false,
        reason: 'no-trade-agreement',
        detail: `Otomatik ithalat için önce ${evaluated.partner.name} ile Ticaret Anlaşması imzalamalısınız.`,
      };
    }

    this.extendedAutoImports[itemId] = {
      itemId,
      partnerCountryId: evaluated.partner.countryId,
      partnerName: evaluated.partner.name,
      partnerIso2: evaluated.partner.iso2,
      active: true,
      unitsPerDay: 0,
      dailyCost: 0,
    };

    this.tradeAlerts = this.tradeAlerts.filter((a) => a.resourceId !== itemId);
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  toggleExtendedAutoImport(itemId: ExtendedSupplyId, active: boolean): EconomyActionResult {
    const existing = this.extendedAutoImports[itemId];
    if (!existing) {
      return {
        ok: false,
        reason: 'not-found',
        detail: 'Önce bu ürün için anlaşmalı bir tedarikçi ülke seçin.',
      };
    }
    if (active) {
      return this.bindExtendedAutoImport(itemId, existing.partnerCountryId);
    }
    this.extendedAutoImports[itemId] = {
      ...existing,
      active: false,
      unitsPerDay: 0,
      dailyCost: 0,
    };
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  toggleExtendedAutoExport(itemId: ExtendedSupplyId): void {
    this.extendedAutoExports[itemId] = !this.extendedAutoExports[itemId];
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  adjustManualExport(resourceId: SupplyResourceId, deltaUnits: number): void {
    const bal = this.managementSnapshot.supplyBalances.find((b) => b.endowment.id === resourceId);
    if (!bal) return;
    const current = this.manualExportUnits[resourceId] ?? 0;
    const next = Math.max(0, Math.min(bal.availableSurplus, current + deltaUnits));
    this.manualExportUnits[resourceId] = next;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  addImportContract(
    resourceId: SupplyResourceId,
    partnerCountryId: string,
    unitsPerDay = 15
  ): EconomyActionResult {
    const suppliers = getTradeSuppliersForResource(this.country, resourceId, {
      tariffRelationDelta: this.managementSnapshot.taxImpact.tradeRelationDelta,
      tariffCostPct: this.managementSnapshot.taxImpact.tariffImportCostPct,
      activeAgreements: this.activeAgreements,
      disruptedPartners: this.disruptedPartners,
    });
    const evaluated = suppliers.find((s) => s.partner.countryId === partnerCountryId);
    if (!evaluated) {
      return { ok: false, reason: 'not-found', detail: 'Tedarikçi ülke bu kaynağı ihraç etmiyor.' };
    }
    if (evaluated.blocked) {
      return {
        ok: false,
        reason: 'supplier-blocked',
        detail: `${evaluated.partner.name} ile diplomatik ilişki nedeniyle (${evaluated.statusLabel}) ithalat yapılamaz.`,
      };
    }

    const endowment = this.endowments.find((e) => e.id === resourceId)!;
    const unitPrice = endowment.importPricePerUnit * evaluated.effectiveUnitPriceMultiplier;
    const existing = this.importContracts.find(
      (c) => c.resourceId === resourceId && c.partnerCountryId === partnerCountryId
    );
    if (existing) {
      existing.unitsPerDay += unitsPerDay;
      existing.dailyCost = round1(existing.unitsPerDay * unitPrice);
    } else {
      this.importContracts.push({
        id: `imp_${this.contractSeq++}`,
        resourceId,
        partnerCountryId,
        partnerName: evaluated.partner.name,
        partnerIso2: evaluated.partner.iso2,
        unitsPerDay,
        dailyCost: round1(unitsPerDay * unitPrice),
      });
    }

    this.snapshot = this.recalc(this.snapshot);
    this.emit();
    return { ok: true };
  }

  removeImportContract(contractId: string): void {
    const prevLen = this.importContracts.length;
    this.importContracts = this.importContracts.filter((c) => c.id !== contractId);
    if (this.importContracts.length === prevLen) return;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  tickDay() {
    let nextSnap = advanceEconomyOneDay(this.snapshot);

    const balancesById = new Map(
      this.managementSnapshot.supplyBalances.map((b) => [b.endowment.id, b])
    );
    const hasActiveTrade =
      this.autoExportSurplus ||
      Object.values(this.autoExportResources).some(Boolean) ||
      this.importContracts.length > 0 ||
      Object.values(this.autoImportBindings).some((b) => b?.active) ||
      Object.values(this.manualExportUnits).some((v) => v > 0);

    if (hasActiveTrade) {
      nextSnap = {
        ...nextSnap,
        resources: nextSnap.resources.map((res) => {
          const bal = balancesById.get(res.id);
          if (!bal) return res;
          const tradeDelta = bal.importedUnits - bal.exportedUnits;
          if (tradeDelta === 0) return res;
          return {
            ...res,
            stockpile: Math.max(0, res.stockpile + tradeDelta),
          };
        }),
      };
    }

    for (const extraId of ['uranium', 'natural_gas', 'chrome'] as const) {
      const bal = balancesById.get(extraId);
      if (!bal) continue;
      const gain = Math.max(0, bal.domesticOutput + bal.importedUnits - bal.exportedUnits);
      if (gain > 0) {
        this.extraStockpiles[extraId] += gain;
      }
    }

    // Update stockpiles for High-Tech & Basic Consumer Needs (electricity is live-only)
    let crisisStateChanged = false;
    for (const extBal of this.managementSnapshot.extendedBalances) {
      const id = extBal.def.id;
      if (id === 'electricity') continue;
      const prevStock = this.extendedStockpiles[id] ?? 0;
      const nextStock = Math.max(0, Math.min(2500, prevStock + extBal.netBalance));
      this.extendedStockpiles[id] = nextStock;
      if ((prevStock > 0 && nextStock === 0) || (prevStock === 0 && nextStock > 0)) {
        crisisStateChanged = true;
      }
    }

    // Apply daily Stability & Presidential Ruling Party Support erosion during active crises
    const activeCrises = this.managementSnapshot.supplyCrises;
    if (activeCrises.dailyStabilityDrain < 0) {
      const prevRounded = Math.round(this.cumulativeCrisisStabilityLoss);
      this.cumulativeCrisisStabilityLoss = Math.min(
        45,
        Math.round((this.cumulativeCrisisStabilityLoss + Math.abs(activeCrises.dailyStabilityDrain)) * 100) /
          100
      );
      if (Math.round(this.cumulativeCrisisStabilityLoss) !== prevRounded) {
        crisisStateChanged = true;
      }
    } else if (this.cumulativeCrisisStabilityLoss > 0) {
      const prevRounded = Math.round(this.cumulativeCrisisStabilityLoss);
      this.cumulativeCrisisStabilityLoss = Math.max(
        0,
        Math.round((this.cumulativeCrisisStabilityLoss - 0.5) * 100) / 100
      );
      if (Math.round(this.cumulativeCrisisStabilityLoss) !== prevRounded) {
        crisisStateChanged = true;
      }
    }

    if (activeCrises.dailyRulingSupportDrain < 0 && this.presidentialCrisisListener) {
      this.presidentialCrisisListener(
        activeCrises.dailyRulingSupportDrain,
        activeCrises.crises[0]?.title ?? 'Tedarik Krizi'
      );
    }

    // Advance construction queue driven by live constructionSpeedPct
    let completedAny = false;
    if (this.constructionQueue.length > 0) {
      const speedStep = Math.max(0.35, round1(nextSnap.constructionSpeedPct / 100));
      const remaining: ConstructionJob[] = [];

      for (const job of this.constructionQueue) {
        const nextProgress = round1(job.progressDays + speedStep);
        if (nextProgress >= job.totalDays) {
          completedAny = true;
          this.completedBuildingsCount += 1;
          if (job.kind === 'industrial' && job.buildType) {
            if (job.buildType === 'civilian') {
              nextSnap = {
                ...nextSnap,
                civilianFactories: nextSnap.civilianFactories + 1,
                maxFactorySlots: Math.max(
                  nextSnap.maxFactorySlots,
                  nextSnap.civilianFactories + nextSnap.militaryFactories + 4
                ),
              };
            } else if (job.buildType === 'military') {
              nextSnap = {
                ...nextSnap,
                militaryFactories: nextSnap.militaryFactories + 1,
                maxFactorySlots: Math.max(
                  nextSnap.maxFactorySlots,
                  nextSnap.civilianFactories + nextSnap.militaryFactories + 4
                ),
              };
            } else if (job.buildType === 'shipyard') {
              nextSnap = {
                ...nextSnap,
                shipyards: nextSnap.shipyards + 1,
              };
            }
            if (job.provinceId && this.provinceUsedSlots[job.provinceId] !== undefined) {
              this.provinceUsedSlots[job.provinceId] += 1;
            }
            if (job.admin1Key) {
              this.admin1ExtraSlots[job.admin1Key] =
                (this.admin1ExtraSlots[job.admin1Key] ?? 0) + 1;
            }
          } else if (job.kind === 'power' && job.powerPlantId) {
            this.addedPowerPlants[job.powerPlantId] =
              (this.addedPowerPlants[job.powerPlantId] ?? 0) + 1;
            if (job.admin1Key) {
              this.admin1ExtraSlots[job.admin1Key] =
                (this.admin1ExtraSlots[job.admin1Key] ?? 0) + 1;
            }
          } else if (job.kind === 'consumer' && job.consumerFactoryId) {
            this.addedConsumerFactories[job.consumerFactoryId] =
              (this.addedConsumerFactories[job.consumerFactoryId] ?? 0) + 1;
            if (job.admin1Key) {
              this.admin1ExtraSlots[job.admin1Key] =
                (this.admin1ExtraSlots[job.admin1Key] ?? 0) + 1;
            }
          } else if (job.kind === 'resource' && job.resourceId) {
            this.facilityLevels[job.resourceId] = Math.min(
              MAX_RESOURCE_FACILITY_LEVEL,
              (this.facilityLevels[job.resourceId] ?? 0) + 1
            );
            if (job.admin1Key) {
              this.admin1ExtraSlots[job.admin1Key] =
                (this.admin1ExtraSlots[job.admin1Key] ?? 0) + 1;
            }
          }
        } else {
          remaining.push({ ...job, progressDays: nextProgress });
        }
      }

      this.constructionQueue = remaining;
    }

    if (completedAny || crisisStateChanged) {
      this.snapshot = this.recalc(nextSnap);
    } else {
      const { management } = this.computeSupplyBalancesAndManagement(nextSnap);
      this.managementSnapshot = management;
      this.snapshot = nextSnap;
    }

    this.emit();
  }

  buildCivilianFactory(): boolean {
    const s = this.snapshot;
    const used = s.civilianFactories + s.militaryFactories;
    if (used >= s.maxFactorySlots || s.treasury < s.civilianBuildCost) return false;

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - s.civilianBuildCost),
      civilianFactories: s.civilianFactories + 1,
    });
    this.emit();
    return true;
  }

  removeCivilianFactory(): boolean {
    const s = this.snapshot;
    if (s.civilianFactories <= 1) return false;

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury + Math.round(s.civilianBuildCost * 0.4)),
      civilianFactories: s.civilianFactories - 1,
    });
    this.emit();
    return true;
  }

  buildMilitaryFactory(): boolean {
    const s = this.snapshot;
    const used = s.civilianFactories + s.militaryFactories;
    if (used >= s.maxFactorySlots || s.treasury < s.militaryBuildCost) return false;

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury - s.militaryBuildCost),
      militaryFactories: s.militaryFactories + 1,
    });
    this.emit();
    return true;
  }

  removeMilitaryFactory(): boolean {
    const s = this.snapshot;
    if (s.militaryFactories <= 0) return false;

    this.snapshot = this.recalc({
      ...s,
      treasury: round1(s.treasury + Math.round(s.militaryBuildCost * 0.4)),
      militaryFactories: s.militaryFactories - 1,
    });
    this.emit();
    return true;
  }

  toggleResourceActive(id: StrategicResourceId) {
    const s = this.snapshot;
    const nextResources = s.resources.map((res) => {
      if (res.id !== id) return res;
      const nextActive = !res.active;
      return {
        ...res,
        active: nextActive,
        prioritized: nextActive ? res.prioritized : false,
      };
    });

    this.snapshot = this.recalc({
      ...s,
      resources: nextResources,
    });
    this.emit();
  }

  toggleResourcePriority(id: StrategicResourceId) {
    const s = this.snapshot;
    const target = s.resources.find((r) => r.id === id);
    if (!target) return;

    if (!target.prioritized) {
      const currentPriorities = s.resources.filter((r) => r.active && r.prioritized);
      let dropId: StrategicResourceId | null = null;
      if (currentPriorities.length >= s.maxPriorities) {
        dropId = currentPriorities[0].id;
      }

      const nextResources = s.resources.map((res) => {
        if (res.id === id) {
          return { ...res, active: true, prioritized: true };
        }
        if (dropId && res.id === dropId) {
          return { ...res, prioritized: false };
        }
        return res;
      });

      this.snapshot = this.recalc({
        ...s,
        resources: nextResources,
      });
      this.emit();
      return;
    }

    const nextResources = s.resources.map((res) =>
      res.id === id ? { ...res, prioritized: false } : res
    );
    this.snapshot = this.recalc({
      ...s,
      resources: nextResources,
    });
    this.emit();
  }
}
