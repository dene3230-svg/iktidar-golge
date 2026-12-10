import type { CountryData } from '../types/game';
import {
  getCountrySupplyEndowments,
  type SupplyResourceId,
} from './economyData';
import { getDiplomaticRelation } from './mapModes';
import {
  getCountryPowerAndNeedsBaseline,
  type ExtendedSupplyId,
} from './powerAndNeedsData';

export type GlobalTradeItemId = SupplyResourceId | ExtendedSupplyId;

export interface AiCountryEconomyState {
  countryId: string;
  iso2: string;
  isoNumeric: string;
  name: string;
  region: string;
  gdpBillions: number;
  treasuryM: number;
  dailyGdpGrowthM: number;
  industrialOutputIndex: number;
  /** Live daily tradeable surplus units per resource/good (>0 means AI can export) */
  surpluses: Partial<Record<GlobalTradeItemId, number>>;
  /** Live trade liquidity / supply readiness (50..130%) */
  supplyReadinessPct: number;
}

export interface AiTradeEvaluation {
  accepted: boolean;
  partnerName: string;
  relationScore: number;
  availableSurplus: number;
  priceMultiplier: number;
  reason: string;
}

export interface AiWorldEconomySnapshot {
  simulatedCountriesCount: number;
  simDay: number;
  globalTradeIndexPct: number;
  totalDailySurplusUnits: number;
  topExporters: Array<{
    countryId: string;
    iso2: string;
    name: string;
    primaryExports: string[];
    surplusUnits: number;
    readinessPct: number;
  }>;
}

const ITEM_SHORT_LABELS: Record<GlobalTradeItemId, string> = {
  oil: 'Petrol',
  natural_gas: 'Doğalgaz',
  steel: 'Çelik',
  uranium: 'Uranyum',
  rare_earth: 'Bor/NTE',
  chrome: 'Krom',
  timber: 'Kereste',
  concrete: 'Çimento',
  electricity: 'Elektrik',
  microchips: 'Mikroçip',
  precision_machinery: 'Hassas Makine',
  medical_biotech: 'Biyoteknoloji',
  food: 'Gıda',
  textiles: 'Tekstil',
  medicine: 'İlaç',
};

function buildInitialAiState(country: CountryData): AiCountryEconomyState {
  const endowments = getCountrySupplyEndowments(country);
  const powerBase = getCountryPowerAndNeedsBaseline(country);
  const gdpScale = Math.max(0.35, Math.min(3.5, Math.sqrt(Math.max(1, country.gdp) / 600)));

  const surpluses: Partial<Record<GlobalTradeItemId, number>> = {};

  for (const e of endowments) {
    if (!e.available) continue;
    const tierBonus =
      e.richnessTier === 'abundant' ? 2.1 : e.richnessTier === 'strong' ? 1.25 : 0.6;
    const rawSurplus = Math.round(18 * gdpScale * tierBonus);
    if (rawSurplus > 6) {
      surpluses[e.id] = rawSurplus;
    }
  }

  // High-tech & basic consumer surpluses derived from real 2026 baselines
  if (powerBase.domesticMicrochipsBase >= 20) {
    surpluses.microchips = Math.round(powerBase.domesticMicrochipsBase * 0.9);
  }
  if (powerBase.domesticCncBase >= 20) {
    surpluses.precision_machinery = Math.round(powerBase.domesticCncBase * 0.85);
  }
  if (powerBase.domesticBiotechBase >= 18) {
    surpluses.medical_biotech = Math.round(powerBase.domesticBiotechBase * 0.85);
  }
  const pop = Math.max(0.5, country.population);
  const foodSurplus = Math.round(powerBase.domesticFoodBase - pop * 0.95);
  if (foodSurplus > 8) surpluses.food = foodSurplus;
  const textileSurplus = Math.round(powerBase.domesticTextilesBase - pop * 0.65);
  if (textileSurplus > 6) surpluses.textiles = textileSurplus;
  const medSurplus = Math.round(powerBase.domesticMedicineBase - pop * 0.48);
  if (medSurplus > 5) surpluses.medicine = medSurplus;

  // Power exporters (strong hydro/nuclear/gas producers)
  if (powerBase.baseNuclearPlants >= 2 || powerBase.baseHydroPlants >= 3 || country.gdp >= 400) {
    surpluses.electricity = Math.max(4, Math.round(gdpScale * 7));
  }

  return {
    countryId: country.id,
    iso2: country.iso2,
    isoNumeric: country.isoNumeric,
    name: country.name,
    region: country.region,
    gdpBillions: country.gdp,
    treasuryM: country.treasury,
    dailyGdpGrowthM: Number((country.gdp * 0.0022).toFixed(2)),
    industrialOutputIndex: Math.round(80 + Math.min(45, Math.sqrt(country.gdp))),
    surpluses,
    supplyReadinessPct: 100,
  };
}

/**
 * Lightweight, O(N) daily background economic simulation for ALL non-player AI nations.
 * Runs 1 flat pass per in-game day (~0.15ms for ~190 countries), keeping the map at 60 FPS
 * while powering live global resource surpluses and diplomatic trade evaluation.
 */
export class AiWorldEconomyStore {
  private states = new Map<string, AiCountryEconomyState>();
  private stateList: AiCountryEconomyState[] = [];
  private playerCountryId = 'TUR';
  private simDay = 0;
  private listeners = new Set<() => void>();
  private snapshot: AiWorldEconomySnapshot;

  constructor(countries: CountryData[] = [], playerCountryId = 'TUR') {
    this.snapshot = this.buildEmptySnapshot();
    if (countries.length > 0) {
      this.initializeWorld(countries, playerCountryId);
    }
  }

  private buildEmptySnapshot(): AiWorldEconomySnapshot {
    return {
      simulatedCountriesCount: 0,
      simDay: 0,
      globalTradeIndexPct: 100,
      totalDailySurplusUnits: 0,
      topExporters: [],
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): AiWorldEconomySnapshot => this.snapshot;

  initializeWorld(countries: CountryData[], playerCountryId: string): void {
    this.playerCountryId = playerCountryId;
    this.simDay = 0;
    this.states.clear();
    this.stateList = [];

    for (const c of countries) {
      if (c.id === playerCountryId) continue;
      const st = buildInitialAiState(c);
      this.states.set(c.id, st);
      this.stateList.push(st);
    }

    this.rebuildSnapshot();
    this.emit();
  }

  setPlayerCountry(countries: CountryData[], playerCountryId: string): void {
    if (this.states.size === 0 || countries.length > this.stateList.length + 1) {
      this.initializeWorld(countries, playerCountryId);
      return;
    }
    if (this.playerCountryId === playerCountryId) return;
    this.initializeWorld(countries, playerCountryId);
  }

  /** Executes 1 lightweight O(N) simulation day across all ~190 AI economies */
  tickDay(): void {
    this.simDay += 1;
    const phase = this.simDay * 0.19;

    for (let i = 0; i < this.stateList.length; i++) {
      const st = this.stateList[i];
      // Smooth deterministic production/consumption cycle per country
      const wave = Math.sin(phase + i * 0.47);
      const readiness = Math.max(76, Math.min(124, Math.round(100 + wave * 16)));
      st.supplyReadinessPct = readiness;
      st.treasuryM = Math.max(20, Math.round((st.treasuryM + st.dailyGdpGrowthM * (readiness / 100)) * 10) / 10);
    }

    // Rebuild UI snapshot every 3 days (or day 1) to avoid unnecessary React allocations
    if (this.simDay === 1 || this.simDay % 3 === 0) {
      this.rebuildSnapshot();
      this.emit();
    }
  }

  getAiCountryState(countryId: string): AiCountryEconomyState | undefined {
    return this.states.get(countryId);
  }

  /**
   * Evaluates a player's diplomatic trade request against an AI country's real diplomatic stance
   * and live simulated surplus capacity.
   */
  evaluateTradeProposal(
    playerCountry: CountryData,
    partnerCountryId: string,
    itemId?: GlobalTradeItemId,
    partnerIsoNumericFallback?: string
  ): AiTradeEvaluation {
    const ai = this.states.get(partnerCountryId);
    const partnerIsoNum = ai?.isoNumeric ?? partnerIsoNumericFallback ?? '';
    const partnerName = ai?.name ?? partnerCountryId;
    const rel = partnerIsoNum
      ? getDiplomaticRelation(playerCountry.isoNumeric, partnerIsoNum)
      : { score: 0, statusLabel: 'Nötr' };

    if (rel.score <= -35) {
      return {
        accepted: false,
        partnerName,
        relationScore: rel.score,
        availableSurplus: 0,
        priceMultiplier: 1.4,
        reason: `${partnerName} düşmanca ilişkiler (${rel.score}) nedeniyle ticaret teklifini reddetti.`,
      };
    }

    const readinessFactor = ai ? ai.supplyReadinessPct / 100 : 1;
    let availableSurplus = 25;
    if (ai && itemId) {
      const baseSurp = ai.surpluses[itemId] ?? 0;
      availableSurplus = Math.round(baseSurp * readinessFactor);
    } else if (ai) {
      let sum = 0;
      for (const v of Object.values(ai.surpluses)) sum += v ?? 0;
      availableSurplus = Math.round(sum * readinessFactor);
    }

    // Diplomatic + live AI market supply pricing
    const dipMult = rel.score >= 50 ? 0.88 : rel.score >= 15 ? 0.96 : rel.score >= -10 ? 1.06 : 1.18;
    const supplyMult = readinessFactor >= 1.08 ? 0.94 : readinessFactor <= 0.85 ? 1.08 : 1.0;
    const priceMultiplier = Math.round(dipMult * supplyMult * 100) / 100;

    return {
      accepted: true,
      partnerName,
      relationScore: rel.score,
      availableSurplus: Math.max(8, availableSurplus),
      priceMultiplier,
      reason:
        rel.score >= 45
          ? `${partnerName} müttefik önceliği ve %${ai?.supplyReadinessPct ?? 100} arz kapasitesiyle teklifi onayladı.`
          : `${partnerName} diplomatik koşullar ve mevcut üretim fazlasıyla ticareti onayladı.`,
    };
  }

  private rebuildSnapshot(): void {
    let totalSurplus = 0;
    let readinessSum = 0;

    const ranked: Array<{
      st: AiCountryEconomyState;
      sum: number;
      topItems: string[];
    }> = [];

    for (const st of this.stateList) {
      readinessSum += st.supplyReadinessPct;
      const factor = st.supplyReadinessPct / 100;
      const entries = Object.entries(st.surpluses) as Array<[GlobalTradeItemId, number]>;
      let sum = 0;
      for (const [, val] of entries) sum += Math.round(val * factor);
      totalSurplus += sum;

      if (sum > 0) {
        entries.sort((a, b) => b[1] - a[1]);
        ranked.push({
          st,
          sum,
          topItems: entries.slice(0, 3).map(([k]) => ITEM_SHORT_LABELS[k]),
        });
      }
    }

    ranked.sort((a, b) => b.sum - a.sum);

    this.snapshot = {
      simulatedCountriesCount: this.stateList.length,
      simDay: this.simDay,
      globalTradeIndexPct:
        this.stateList.length > 0 ? Math.round(readinessSum / this.stateList.length) : 100,
      totalDailySurplusUnits: totalSurplus,
      topExporters: ranked.slice(0, 8).map((r) => ({
        countryId: r.st.countryId,
        iso2: r.st.iso2,
        name: r.st.name,
        primaryExports: r.topItems,
        surplusUnits: r.sum,
        readinessPct: r.st.supplyReadinessPct,
      })),
    };
  }

  private emit(): void {
    for (const l of this.listeners) l();
  }
}
