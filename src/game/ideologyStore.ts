import type { CountryData, StrategicResourceId } from '../types/game';
import {
  getGovernanceProfile,
  type ParliamentOverview,
  type PoliticalPartyData,
} from './governanceData';
import {
  getCountryIdeologyBlocs,
  getIdeologyBlocById,
  POWER_SHIFT_PP_COST,
  POWER_SHIFT_SUPPORT_THRESHOLD,
  PROPAGANDA_OPERATIONS,
  TRANSITION_TURBULENCE_DAYS,
  TRANSITION_TURBULENCE_STABILITY_PENALTY,
  type IdeologyBlocDef,
  type IdeologyBlocId,
  type PropagandaOperationDef,
} from './ideologyData';
import type { ModifierPayload } from './ministryData';
import {
  createZeroModifiers,
  type MinistryModifiers,
  type ResourceSpender,
} from './ministryStore';

export const IDEOLOGY_STORAGE_KEY = 'iktidar_golge_ideology_v1';

export interface ActivePropagandaOp {
  opId: string;
  name: string;
  targetBlocId: IdeologyBlocId;
  remainingDays: number;
  durationDays: number;
  sideEffectLabel: string;
  tempModifiers: ModifierPayload;
}

export interface IdeologySnapshot {
  countryId: string;
  blocs: IdeologyBlocDef[];
  rulingBlocId: IdeologyBlocId;
  rulingBloc: IdeologyBlocDef;
  targetBlocId: IdeologyBlocId | null;
  targetBloc: IdeologyBlocDef | null;
  support: Record<IdeologyBlocId, number>;
  activeOperations: ActivePropagandaOp[];
  turbulenceDaysRemaining: number;
  powerShiftsCount: number;
  liveParliament: ParliamentOverview;
  modifiers: MinistryModifiers;
  /** Delta applied to GovernancePanel display metrics */
  publicSupportDelta: number;
  bureaucracyDelta: number;
}

export interface IdeologyActionResult {
  ok: boolean;
  reason?:
    | 'already-ruling'
    | 'no-target'
    | 'op-not-found'
    | 'op-active'
    | 'insufficient-pp'
    | 'insufficient-treasury'
    | 'insufficient-support';
  missingPP?: number;
  missingTreasury?: number;
  missingSupport?: number;
  newSupportPct?: number;
  newRulingPartyName?: string;
}

interface PersistedIdeologyCountry {
  rulingBlocId: IdeologyBlocId;
  targetBlocId: IdeologyBlocId | null;
  support: Record<IdeologyBlocId, number>;
  activeOperations: ActivePropagandaOp[];
  turbulenceDaysRemaining: number;
  powerShiftsCount: number;
}

const DEFAULT_TURKEY: CountryData = {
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

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function addPayload(target: MinistryModifiers, payload: ModifierPayload, scale = 1): void {
  if (payload.treasuryIncomePct) target.treasuryIncomePct += payload.treasuryIncomePct * scale;
  if (payload.dailyTreasuryDeltaFlat)
    target.dailyTreasuryDeltaFlat += payload.dailyTreasuryDeltaFlat * scale;
  if (payload.stabilityDelta) target.stabilityDelta += payload.stabilityDelta * scale;
  if (payload.dailyPoliticalPowerFlat)
    target.dailyPoliticalPowerFlat += payload.dailyPoliticalPowerFlat * scale;
  if (payload.dailyTechPct) target.dailyTechPct += payload.dailyTechPct * scale;
  if (payload.civilianSpeedPct) target.civilianSpeedPct += payload.civilianSpeedPct * scale;
  if (payload.militaryOutputPct) target.militaryOutputPct += payload.militaryOutputPct * scale;
  if (payload.manpowerPct) target.manpowerPct += payload.manpowerPct * scale;
  if (payload.resourcePct) {
    for (const [k, v] of Object.entries(payload.resourcePct)) {
      if (typeof v === 'number') target.resourcePct[k as StrategicResourceId] += v * scale;
    }
  }
  if (payload.resourceFlat) {
    for (const [k, v] of Object.entries(payload.resourceFlat)) {
      if (typeof v === 'number') target.resourceFlat[k as StrategicResourceId] += v * scale;
    }
  }
}

export function buildInitialSupport(blocs: readonly IdeologyBlocDef[]): Record<IdeologyBlocId, number> {
  const map: Record<IdeologyBlocId, number> = {
    akp: 38,
    chp: 24.5,
    nationalist: 16.5,
    left: 11,
    liberal: 10,
  };
  for (const b of blocs) {
    map[b.id] = b.initialSupportPct;
  }
  return map;
}

/**
 * Pure helper: raises target bloc's support by `gain` while trimming rival blocs proportionally
 * so total support stays balanced at 100.0%.
 */
export function shiftBlocSupport(
  current: Record<IdeologyBlocId, number>,
  targetId: IdeologyBlocId,
  gain: number
): Record<IdeologyBlocId, number> {
  const next = { ...current };
  const prevTarget = next[targetId];
  const desiredTarget = Math.min(82, round1(prevTarget + gain));
  const actualGain = round1(desiredTarget - prevTarget);
  if (actualGain <= 0) return next;

  const others = (Object.keys(next) as IdeologyBlocId[]).filter((id) => id !== targetId);
  const reducibleTotal = others.reduce((sum, id) => sum + Math.max(0, next[id] - 2), 0);
  if (reducibleTotal <= 0) return next;

  const appliedGain = Math.min(actualGain, reducibleTotal);
  let remainingCut = appliedGain;
  for (let i = 0; i < others.length; i++) {
    const id = others[i];
    const avail = Math.max(0, next[id] - 2);
    const share =
      i === others.length - 1
        ? Math.min(avail, remainingCut)
        : Math.min(avail, round1((avail / reducibleTotal) * appliedGain));
    next[id] = round1(next[id] - share);
    remainingCut = round1(remainingCut - share);
  }

  // Ensure exact conservation to 100.0
  const othersSum = others.reduce((s, id) => s + next[id], 0);
  next[targetId] = round1(Math.max(2, 100 - othersSum));
  return next;
}

/**
 * Pure helper: computes live Parliament seat distribution reflecting the active ruling ideology.
 * Day-1 baseline (AK Parti with 0 power shifts) keeps the exact 2026 TBMM seat count intact.
 */
export function buildLiveParliament(
  baseParliament: ParliamentOverview,
  rulingBlocId: IdeologyBlocId,
  support: Record<IdeologyBlocId, number>,
  powerShiftsCount: number
): ParliamentOverview {
  if (rulingBlocId === 'akp' && powerShiftsCount === 0) {
    return baseParliament;
  }

  const occupiedTotal = baseParliament.totalSeats - baseParliament.vacantSeats;
  const isTurkey = baseParliament.shortName === 'TBMM';

  // Map each party to its primary bloc to recompute seat shares realistically after early election
  const blocToPartyId: Record<IdeologyBlocId, string[]> = {
    akp: ['akp'],
    chp: ['chp'],
    nationalist: ['mhp', 'iyi'],
    left: ['dem'],
    liberal: ['yeniyol'],
  };

  const rulingPartyIds = new Set(blocToPartyId[rulingBlocId]);
  const rulingSupport = Math.max(45, support[rulingBlocId] ?? 48);
  // Winner receives a realistic D'Hondt majority seat bonus (~53% to 61% of occupied seats)
  const winnerSeatShare = Math.min(0.62, Math.max(0.525, (rulingSupport + 8) / 100));
  const winnerTotalSeats = Math.round(occupiedTotal * winnerSeatShare);
  const oppositionPool = Math.max(10, occupiedTotal - winnerTotalSeats);

  // If non-Turkey country, update the top party role & ruling majority cleanly
  if (!isTurkey) {
    const parties: PoliticalPartyData[] = baseParliament.parties.map((p, idx) => {
      if (idx === 0) {
        return {
          ...p,
          seats: winnerTotalSeats,
          role: 'ruling',
          roleLabel: 'Yeni İktidar',
        };
      }
      const restCount = Math.max(1, baseParliament.parties.length - 1);
      const seatShare = Math.max(1, Math.floor(oppositionPool / restCount));
      return {
        ...p,
        seats: seatShare,
        role: idx === 1 ? 'main-opposition' : 'opposition',
        roleLabel: idx === 1 ? 'Ana Muhalefet' : 'Muhalefet',
      };
    });
    const sum = parties.reduce((s, p) => s + p.seats, 0);
    if (parties.length > 0 && sum !== occupiedTotal) {
      parties[0] = { ...parties[0], seats: parties[0].seats + (occupiedTotal - sum) };
    }
    return { ...baseParliament, parties };
  }

  // Turkey TBMM realistic seat redistribution across real parties
  const oppParties = baseParliament.parties.filter((p) => !rulingPartyIds.has(p.id));
  const oppWeight = oppParties.reduce((s, p) => {
    const baseW =
      p.id === 'akp'
        ? support.akp
        : p.id === 'chp'
          ? support.chp
          : p.id === 'mhp'
            ? support.nationalist * 0.55
            : p.id === 'iyi'
              ? support.nationalist * 0.45
              : p.id === 'dem'
                ? support.left
                : p.id === 'yeniyol'
                  ? support.liberal
                  : 4;
    return s + Math.max(2, baseW);
  }, 0);

  const updatedParties: PoliticalPartyData[] = baseParliament.parties.map((p) => {
    if (rulingPartyIds.has(p.id)) {
      const isPrimary =
        rulingBlocId !== 'nationalist' || p.id === 'mhp';
      const seats =
        rulingBlocId === 'nationalist'
          ? p.id === 'mhp'
            ? Math.round(winnerTotalSeats * 0.58)
            : winnerTotalSeats - Math.round(winnerTotalSeats * 0.58)
          : winnerTotalSeats;
      return {
        ...p,
        seats,
        role: isPrimary ? 'ruling' : 'alliance',
        roleLabel: isPrimary ? 'İktidar' : 'İktidar İttifakı',
      };
    }

    const w =
      p.id === 'akp'
        ? support.akp
        : p.id === 'chp'
          ? support.chp
          : p.id === 'mhp'
            ? support.nationalist * 0.55
            : p.id === 'iyi'
              ? support.nationalist * 0.45
              : p.id === 'dem'
                ? support.left
                : p.id === 'yeniyol'
                  ? support.liberal
                  : 4;
    const seats = Math.max(4, Math.round((Math.max(2, w) / oppWeight) * oppositionPool));
    return {
      ...p,
      seats,
      role: 'opposition',
      roleLabel: 'Muhalefet',
    };
  });

  // Fix rounding drift so occupied seats equal exact occupiedTotal (592)
  const totalNow = updatedParties.reduce((s, p) => s + p.seats, 0);
  const diff = occupiedTotal - totalNow;
  const primaryIdx = updatedParties.findIndex((p) => p.role === 'ruling');
  if (primaryIdx >= 0 && diff !== 0) {
    updatedParties[primaryIdx] = {
      ...updatedParties[primaryIdx],
      seats: Math.max(10, updatedParties[primaryIdx].seats + diff),
    };
  }

  // Designate largest opposition party as Ana Muhalefet
  let maxOppIdx = -1;
  let maxOppSeats = -1;
  updatedParties.forEach((p, idx) => {
    if (p.role !== 'ruling' && p.role !== 'alliance' && p.seats > maxOppSeats) {
      maxOppSeats = p.seats;
      maxOppIdx = idx;
    }
  });
  if (maxOppIdx >= 0) {
    updatedParties[maxOppIdx] = {
      ...updatedParties[maxOppIdx],
      role: 'main-opposition',
      roleLabel: 'Ana Muhalefet',
    };
  }

  return {
    ...baseParliament,
    parties: updatedParties,
  };
}

/**
 * Pure computation of live EconomyStore modifiers from active ruling ideology (relative to day-1 baseline),
 * running propaganda side effects, and 45-day Transition Turbulence (-18% stability).
 */
export function computeIdeologyEffects(
  blocs: readonly IdeologyBlocDef[],
  rulingBlocId: IdeologyBlocId,
  activeOperations: readonly ActivePropagandaOp[],
  turbulenceDaysRemaining: number
): {
  modifiers: MinistryModifiers;
  publicSupportDelta: number;
  bureaucracyDelta: number;
} {
  const modifiers = createZeroModifiers();
  const defaultBloc = blocs[0];
  const rulingBloc = getIdeologyBlocById(blocs, rulingBlocId);

  let publicSupportDelta = 0;
  let bureaucracyDelta = 0;

  if (rulingBloc.id !== defaultBloc.id) {
    addPayload(modifiers, rulingBloc.modifiers, 1);
    addPayload(modifiers, defaultBloc.modifiers, -1);
    publicSupportDelta += (rulingBloc.publicSupportBonus ?? 0) - (defaultBloc.publicSupportBonus ?? 0);
    bureaucracyDelta += (rulingBloc.bureaucracyDelta ?? 0) - (defaultBloc.bureaucracyDelta ?? 0);
  }

  for (const op of activeOperations) {
    addPayload(modifiers, op.tempModifiers, 1);
  }

  if (turbulenceDaysRemaining > 0) {
    modifiers.stabilityDelta += TRANSITION_TURBULENCE_STABILITY_PENALTY;
    publicSupportDelta -= 6;
  }

  return { modifiers, publicSupportDelta, bureaucracyDelta };
}

function loadPersistedIdeology(
  countryId: string,
  blocs: readonly IdeologyBlocDef[]
): PersistedIdeologyCountry {
  const fallback: PersistedIdeologyCountry = {
    rulingBlocId: 'akp',
    targetBlocId: null,
    support: buildInitialSupport(blocs),
    activeOperations: [],
    turbulenceDaysRemaining: 0,
    powerShiftsCount: 0,
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(IDEOLOGY_STORAGE_KEY);
    if (!raw) return fallback;
    const all = JSON.parse(raw) as Record<string, PersistedIdeologyCountry>;
    const saved = all[countryId];
    if (!saved) return fallback;

    const validIds = new Set(blocs.map((b) => b.id));
    const rulingBlocId = validIds.has(saved.rulingBlocId) ? saved.rulingBlocId : 'akp';
    const targetBlocId =
      saved.targetBlocId && validIds.has(saved.targetBlocId) && saved.targetBlocId !== rulingBlocId
        ? saved.targetBlocId
        : null;
    const support = { ...fallback.support, ...(saved.support ?? {}) };
    return {
      rulingBlocId,
      targetBlocId,
      support,
      activeOperations: Array.isArray(saved.activeOperations) ? saved.activeOperations : [],
      turbulenceDaysRemaining: Math.max(0, Number(saved.turbulenceDaysRemaining) || 0),
      powerShiftsCount: Math.max(0, Number(saved.powerShiftsCount) || 0),
    };
  } catch {
    return fallback;
  }
}

function savePersistedIdeology(countryId: string, state: PersistedIdeologyCountry): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(IDEOLOGY_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, PersistedIdeologyCountry>) : {};
    all[countryId] = state;
    window.localStorage.setItem(IDEOLOGY_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota issues
  }
}

export interface IdeologyEconomySink extends ResourceSpender {
  setIdeologyModifiers(modifiers: MinistryModifiers): void;
}

export interface IdeologyLegislationBridge {
  setRulingContext(rulingBlocId: IdeologyBlocId, liveParliament: ParliamentOverview): void;
}

/**
 * External zero-lag IdeologyStore managing ruling party ideology, target party propaganda campaigns,
 * 45% support threshold + 150 PP early election power shifts, 45-day Transition Turbulence (-18% stability),
 * live TBMM seat updates, and party-exclusive law unlocking.
 */
export class IdeologyStore {
  private country: CountryData;
  private blocs: IdeologyBlocDef[];
  private rulingBlocId: IdeologyBlocId;
  private targetBlocId: IdeologyBlocId | null;
  private support: Record<IdeologyBlocId, number>;
  private activeOperations: ActivePropagandaOp[];
  private turbulenceDaysRemaining: number;
  private powerShiftsCount: number;
  private snapshot: IdeologySnapshot;
  private economySink: IdeologyEconomySink | null;
  private legislationBridge: IdeologyLegislationBridge | null;
  private persistEnabled: boolean;
  private listeners = new Set<() => void>();

  constructor(
    initialCountry: CountryData = DEFAULT_TURKEY,
    economySink: IdeologyEconomySink | null = null,
    legislationBridge: IdeologyLegislationBridge | null = null,
    persistEnabled = true
  ) {
    this.country = initialCountry;
    this.economySink = economySink;
    this.legislationBridge = legislationBridge;
    this.persistEnabled = persistEnabled;
    this.blocs = getCountryIdeologyBlocs(initialCountry);

    const loaded = persistEnabled
      ? loadPersistedIdeology(initialCountry.id, this.blocs)
      : {
          rulingBlocId: 'akp' as IdeologyBlocId,
          targetBlocId: null,
          support: buildInitialSupport(this.blocs),
          activeOperations: [],
          turbulenceDaysRemaining: 0,
          powerShiftsCount: 0,
        };

    this.rulingBlocId = loaded.rulingBlocId;
    this.targetBlocId = loaded.targetBlocId;
    this.support = loaded.support;
    this.activeOperations = loaded.activeOperations;
    this.turbulenceDaysRemaining = loaded.turbulenceDaysRemaining;
    this.powerShiftsCount = loaded.powerShiftsCount;
    this.snapshot = this.buildSnapshot();
    this.syncExternal();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): IdeologySnapshot => this.snapshot;

  setLegislationBridge(bridge: IdeologyLegislationBridge | null): void {
    this.legislationBridge = bridge;
    this.syncExternal();
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private syncExternal(): void {
    this.economySink?.setIdeologyModifiers(this.snapshot.modifiers);
    this.legislationBridge?.setRulingContext(
      this.snapshot.rulingBlocId,
      this.snapshot.liveParliament
    );
  }

  private buildSnapshot(): IdeologySnapshot {
    const profile = getGovernanceProfile(this.country);
    const liveParliament = buildLiveParliament(
      profile.parliament,
      this.rulingBlocId,
      this.support,
      this.powerShiftsCount
    );
    const { modifiers, publicSupportDelta, bureaucracyDelta } = computeIdeologyEffects(
      this.blocs,
      this.rulingBlocId,
      this.activeOperations,
      this.turbulenceDaysRemaining
    );
    const rulingBloc = getIdeologyBlocById(this.blocs, this.rulingBlocId);
    const targetBloc = this.targetBlocId
      ? getIdeologyBlocById(this.blocs, this.targetBlocId)
      : null;

    return {
      countryId: this.country.id,
      blocs: this.blocs,
      rulingBlocId: this.rulingBlocId,
      rulingBloc,
      targetBlocId: this.targetBlocId,
      targetBloc,
      support: { ...this.support },
      activeOperations: [...this.activeOperations],
      turbulenceDaysRemaining: this.turbulenceDaysRemaining,
      powerShiftsCount: this.powerShiftsCount,
      liveParliament,
      modifiers,
      publicSupportDelta,
      bureaucracyDelta,
    };
  }

  private commit(): void {
    this.snapshot = this.buildSnapshot();
    if (this.persistEnabled) {
      savePersistedIdeology(this.country.id, {
        rulingBlocId: this.rulingBlocId,
        targetBlocId: this.targetBlocId,
        support: this.support,
        activeOperations: this.activeOperations,
        turbulenceDaysRemaining: this.turbulenceDaysRemaining,
        powerShiftsCount: this.powerShiftsCount,
      });
    }
    this.syncExternal();
    this.emit();
  }

  resetForCountry(country: CountryData): void {
    this.country = country;
    this.blocs = getCountryIdeologyBlocs(country);
    const loaded = this.persistEnabled
      ? loadPersistedIdeology(country.id, this.blocs)
      : {
          rulingBlocId: 'akp' as IdeologyBlocId,
          targetBlocId: null,
          support: buildInitialSupport(this.blocs),
          activeOperations: [],
          turbulenceDaysRemaining: 0,
          powerShiftsCount: 0,
        };
    this.rulingBlocId = loaded.rulingBlocId;
    this.targetBlocId = loaded.targetBlocId;
    this.support = loaded.support;
    this.activeOperations = loaded.activeOperations;
    this.turbulenceDaysRemaining = loaded.turbulenceDaysRemaining;
    this.powerShiftsCount = loaded.powerShiftsCount;
    this.snapshot = this.buildSnapshot();
    this.syncExternal();
    this.emit();
  }

  /** Selects a non-ruling ideological bloc as the propaganda campaign target */
  selectTargetBloc(blocId: IdeologyBlocId): IdeologyActionResult {
    if (blocId === this.rulingBlocId) {
      return { ok: false, reason: 'already-ruling' };
    }
    this.targetBlocId = blocId;
    this.commit();
    return { ok: true };
  }

  /** Runs one of the 5 timed Propaganda / Press operations to raise target party support */
  runPropagandaOperation(opId: string): IdeologyActionResult {
    if (!this.targetBlocId || this.targetBlocId === this.rulingBlocId) {
      return { ok: false, reason: 'no-target' };
    }

    const op: PropagandaOperationDef | undefined = PROPAGANDA_OPERATIONS.find((o) => o.id === opId);
    if (!op) return { ok: false, reason: 'op-not-found' };

    if (this.activeOperations.some((a) => a.opId === opId)) {
      return { ok: false, reason: 'op-active' };
    }

    if (this.economySink) {
      const avail = this.economySink.getAvailableResources();
      if (avail.politicalPower < op.ppCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(op.ppCost - avail.politicalPower),
        };
      }
      if (avail.treasury < op.treasuryCost) {
        return {
          ok: false,
          reason: 'insufficient-treasury',
          missingTreasury: Math.ceil(op.treasuryCost - avail.treasury),
        };
      }
      if (!this.economySink.spendResources(op.ppCost, op.treasuryCost)) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    this.support = shiftBlocSupport(this.support, this.targetBlocId, op.supportGainPct);
    this.activeOperations = [
      ...this.activeOperations,
      {
        opId: op.id,
        name: op.name,
        targetBlocId: this.targetBlocId,
        remainingDays: op.durationDays,
        durationDays: op.durationDays,
        sideEffectLabel: op.sideEffectLabel,
        tempModifiers: op.tempModifiers,
      },
    ];
    this.commit();
    return { ok: true, newSupportPct: this.support[this.targetBlocId] };
  }

  /**
   * Executes Early Election / Power Transition once target support >= 45% and >= 150 PP.
   * Applies immediate -18% Stability for 45 days ("Geçiş Dönemi Türbülansı") and updates Parliament & Laws.
   */
  executePowerShift(): IdeologyActionResult {
    if (!this.targetBlocId || this.targetBlocId === this.rulingBlocId) {
      return { ok: false, reason: 'no-target' };
    }

    const currentSupport = this.support[this.targetBlocId] ?? 0;
    if (currentSupport < POWER_SHIFT_SUPPORT_THRESHOLD) {
      return {
        ok: false,
        reason: 'insufficient-support',
        missingSupport: round1(POWER_SHIFT_SUPPORT_THRESHOLD - currentSupport),
      };
    }

    if (this.economySink) {
      const avail = this.economySink.getAvailableResources();
      if (avail.politicalPower < POWER_SHIFT_PP_COST) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(POWER_SHIFT_PP_COST - avail.politicalPower),
        };
      }
      if (!this.economySink.spendResources(POWER_SHIFT_PP_COST, 0)) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    const newBloc = getIdeologyBlocById(this.blocs, this.targetBlocId);
    this.rulingBlocId = this.targetBlocId;
    this.targetBlocId = null;
    this.activeOperations = [];
    this.turbulenceDaysRemaining = TRANSITION_TURBULENCE_DAYS;
    this.powerShiftsCount += 1;
    this.commit();

    return { ok: true, newRulingPartyName: newBloc.partyName };
  }

  /** Daily tick decrementing active propaganda campaigns and 45-day Transition Turbulence */
  tickDay(): void {
    if (this.activeOperations.length === 0 && this.turbulenceDaysRemaining <= 0) {
      return;
    }

    if (this.activeOperations.length > 0) {
      this.activeOperations = this.activeOperations
        .map((op) => ({ ...op, remainingDays: op.remainingDays - 1 }))
        .filter((op) => op.remainingDays > 0);
    }

    if (this.turbulenceDaysRemaining > 0) {
      this.turbulenceDaysRemaining = Math.max(0, this.turbulenceDaysRemaining - 1);
    }

    this.commit();
  }

  /** Erodes ruling party public support when prolonged supply crises (Food / Blackout / Basic Needs) hit citizens */
  applyPresidentialCrisisShock(deltaPct: number): void {
    if (deltaPct >= 0) return;
    const loss = Math.min(2.5, Math.abs(deltaPct));
    const currentRuling = this.support[this.rulingBlocId] ?? 20;
    const nextRuling = Math.max(8, round1(currentRuling - loss));
    const actualLoss = round1(currentRuling - nextRuling);
    if (actualLoss <= 0) return;

    const others = (Object.keys(this.support) as IdeologyBlocId[]).filter(
      (id) => id !== this.rulingBlocId
    );
    const share = round1(actualLoss / Math.max(1, others.length));
    const nextSupport = { ...this.support, [this.rulingBlocId]: nextRuling };
    let distributed = 0;
    others.forEach((id, idx) => {
      const add = idx === others.length - 1 ? round1(actualLoss - distributed) : share;
      nextSupport[id] = round1((nextSupport[id] ?? 0) + add);
      distributed = round1(distributed + add);
    });

    this.support = nextSupport;
    this.commit();
  }
}

