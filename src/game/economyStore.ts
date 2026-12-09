import type {
  CountryData,
  EconomySnapshot,
  StrategicResourceId,
  StrategicResourceState,
} from '../types/game';
import { createZeroModifiers, type MinistryModifiers, type ResourceSpender } from './ministryStore';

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
  TUR: { oil: 32, concrete: 88, timber: 64, steel: 78, rare_earth: 96 }, // World leader in Boron + strong steel/cement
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

/**
 * Pure calculation of daily output for a single strategic resource.
 */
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

/**
 * Pure recalculation of all derived economy metrics (daily treasury delta, daily PP, resource outputs, etc.),
 * incorporating live strategic policy & state institution modifiers from MinistryStore.
 */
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
    const dailyOutput = baseDaily > 0 ? Math.max(1, Math.round(baseDaily * resMult)) : 0;

    if (res.active) activeCount += 1;
    if (effectivePrioritized) priorityCount += 1;
    resourceRevenue += dailyOutput * def.valuePerUnit;

    return {
      ...res,
      prioritized: effectivePrioritized,
      dailyOutput,
    };
  });

  // Civilian factories drive base fiscal revenue; military factories draw light upkeep
  const civilianIncome = snap.civilianFactories * 0.95;
  const militaryUpkeep = snap.militaryFactories * 0.45;
  const stabilityMultiplier = 0.72 + (effectiveStability / 100) * 0.45;
  const baseNetTreasury = (civilianIncome + resourceRevenue - militaryUpkeep) * stabilityMultiplier;
  const treasuryMult = Math.max(0.25, 1 + modifiers.treasuryIncomePct / 100);
  const dailyTreasuryDelta = round1(
    baseNetTreasury * treasuryMult + modifiers.dailyTreasuryDeltaFlat
  );

  // Political Power grows steadily every day based on stability, focus, and ministry bonuses
  const basePP = 1.2;
  const stabilityPP = (effectiveStability / 100) * 1.15;
  const activeFocusBonus = Math.min(0.45, activeCount * 0.06 + priorityCount * 0.08);
  const dailyPoliticalPowerDelta = Math.max(
    0.2,
    round1(basePP + stabilityPP + activeFocusBonus + modifiers.dailyPoliticalPowerFlat)
  );

  const speedMult = Math.max(0.4, 1 + modifiers.civilianSpeedPct / 100);
  const constructionSpeedPct = Math.max(40, Math.round((100 + snap.civilianFactories * 3.5) * speedMult));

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

/**
 * Creates a deterministic, balanced starting economy state for any chosen country.
 */
export function createInitialEconomySnapshot(country: CountryData): EconomySnapshot {
  const gdpFactor = Math.max(0.4, Math.sqrt(Math.max(40, country.gdp) / 1000));
  const civilianFactories = Math.max(6, Math.min(48, Math.round(14 * gdpFactor)));
  const militaryFactories = Math.max(3, Math.min(30, Math.round(7 * gdpFactor)));
  const shipyards = Math.max(1, Math.min(18, Math.round(4 * gdpFactor)));
  const maxFactorySlots = Math.max(
    civilianFactories + militaryFactories + 12,
    Math.round((civilianFactories + militaryFactories) * 1.55)
  );

  const richnessMap = getCountryRichness(country.id);
  // Pick the country's top 2 richest deposits as default active priorities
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

/**
 * Pure daily tick reducer for EconomySnapshot (called once per in-game day).
 */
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

/**
 * External zero-lag EconomyStore driven via `useSyncExternalStore`.
 * Keeps WorldMapCanvas, App, and LeftSidebar at ZERO re-renders as daily treasury,
 * political power, and resource stockpiles tick forward at 1x/2x/3x.
 */
export class EconomyStore implements ResourceSpender {
  private snapshot: EconomySnapshot;
  private baselines: EconomyBaselines;
  private ministryModifiers: MinistryModifiers = createZeroModifiers();
  private listeners = new Set<() => void>();

  constructor(initialCountry?: CountryData) {
    const startSnap = initialCountry
      ? createInitialEconomySnapshot(initialCountry)
      : createInitialEconomySnapshot({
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
        });
    this.baselines = {
      stability: startSnap.stability,
      manpower: startSnap.manpower,
      dailyTechDelta: startSnap.dailyTechDelta,
    };
    this.snapshot = startSnap;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): EconomySnapshot => this.snapshot;

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private recalc(base: EconomySnapshot): EconomySnapshot {
    return recalculateEconomySnapshot(base, this.ministryModifiers, this.baselines);
  }

  resetForCountry(country: CountryData) {
    const startSnap = createInitialEconomySnapshot(country);
    this.baselines = {
      stability: startSnap.stability,
      manpower: startSnap.manpower,
      dailyTechDelta: startSnap.dailyTechDelta,
    };
    this.ministryModifiers = createZeroModifiers();
    this.snapshot = startSnap;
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

  setMinistryModifiers(modifiers: MinistryModifiers): void {
    this.ministryModifiers = modifiers;
    this.snapshot = this.recalc(this.snapshot);
    this.emit();
  }

  tickDay() {
    this.snapshot = advanceEconomyOneDay(this.snapshot);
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

    // If turning priority ON, auto-activate the resource and cap total priorities cleanly
    if (!target.prioritized) {
      let currentPriorities = s.resources.filter((r) => r.active && r.prioritized);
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

    // Turning priority OFF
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
