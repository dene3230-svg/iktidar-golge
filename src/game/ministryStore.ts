import type { CountryData, StrategicResourceId } from '../types/game';
import type { MinisterEffect } from './governanceData';
import {
  getCountryMinistries,
  getUpgradeTierForLevel,
  MAX_INSTITUTION_LEVEL,
  POLICY_COOLDOWN_DAYS,
  type InstitutionDef,
  type MinistryDefinition,
  type MinistryKey,
  type MinistryPolicyDef,
  type ModifierPayload,
} from './ministryData';

export const MINISTRIES_STORAGE_KEY = 'iktidar_golge_ministries_v1';

export interface InstitutionProgress {
  level: number;
  upgradeRemainingDays: number;
  upgradeTotalDays: number;
}

export interface MinistryRuntimeState {
  selectedPolicyId: string;
  cooldownDays: number;
  institutions: Record<string, InstitutionProgress>;
}

export interface MinistryModifiers {
  treasuryIncomePct: number;
  dailyTreasuryDeltaFlat: number;
  stabilityDelta: number;
  dailyPoliticalPowerFlat: number;
  dailyTechPct: number;
  civilianSpeedPct: number;
  militaryOutputPct: number;
  manpowerPct: number;
  resourcePct: Record<StrategicResourceId, number>;
}

export interface LiveMinisterCabinetOverlay {
  activePolicyName: string;
  effects: MinisterEffect[];
  summary: string;
  upgradedInstitutionsCount: number;
}

export interface MinistryStoreSnapshot {
  countryId: string;
  definitions: MinistryDefinition[];
  states: Record<MinistryKey, MinistryRuntimeState>;
  /** Net modifiers relative to starting default balanced policies */
  modifiers: MinistryModifiers;
  /** Keyed by CabinetMinisterData.id for direct O(1) lookup in GovernancePanel */
  cabinetOverlays: Record<string, LiveMinisterCabinetOverlay>;
  /** Number of active institutional reforms currently in progress */
  activeReformsCount: number;
}

export interface ActionResult {
  ok: boolean;
  reason?: 'already-active' | 'cooldown' | 'max-level' | 'upgrading' | 'insufficient-pp' | 'insufficient-treasury' | 'not-found';
  missingPP?: number;
  missingTreasury?: number;
}

export function createZeroModifiers(): MinistryModifiers {
  return {
    treasuryIncomePct: 0,
    dailyTreasuryDeltaFlat: 0,
    stabilityDelta: 0,
    dailyPoliticalPowerFlat: 0,
    dailyTechPct: 0,
    civilianSpeedPct: 0,
    militaryOutputPct: 0,
    manpowerPct: 0,
    resourcePct: {
      oil: 0,
      concrete: 0,
      timber: 0,
      steel: 0,
      rare_earth: 0,
    },
  };
}

function addModifierPayload(target: MinistryModifiers, payload: ModifierPayload, scale = 1): void {
  if (payload.treasuryIncomePct) target.treasuryIncomePct += payload.treasuryIncomePct * scale;
  if (payload.dailyTreasuryDeltaFlat) target.dailyTreasuryDeltaFlat += payload.dailyTreasuryDeltaFlat * scale;
  if (payload.stabilityDelta) target.stabilityDelta += payload.stabilityDelta * scale;
  if (payload.dailyPoliticalPowerFlat) target.dailyPoliticalPowerFlat += payload.dailyPoliticalPowerFlat * scale;
  if (payload.dailyTechPct) target.dailyTechPct += payload.dailyTechPct * scale;
  if (payload.civilianSpeedPct) target.civilianSpeedPct += payload.civilianSpeedPct * scale;
  if (payload.militaryOutputPct) target.militaryOutputPct += payload.militaryOutputPct * scale;
  if (payload.manpowerPct) target.manpowerPct += payload.manpowerPct * scale;
  if (payload.resourcePct) {
    for (const [resId, pct] of Object.entries(payload.resourcePct)) {
      if (typeof pct === 'number') {
        target.resourcePct[resId as StrategicResourceId] += pct * scale;
      }
    }
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function createDefaultMinistryStates(
  definitions: MinistryDefinition[]
): Record<MinistryKey, MinistryRuntimeState> {
  const result = {} as Record<MinistryKey, MinistryRuntimeState>;
  for (const def of definitions) {
    const institutions: Record<string, InstitutionProgress> = {};
    for (const inst of def.institutions) {
      institutions[inst.id] = {
        level: 1,
        upgradeRemainingDays: 0,
        upgradeTotalDays: 0,
      };
    }
    result[def.key] = {
      selectedPolicyId: def.defaultPolicyId,
      cooldownDays: 0,
      institutions,
    };
  }
  return result;
}

export function computeNetMinistryModifiers(
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): MinistryModifiers {
  const current = createZeroModifiers();
  const baseline = createZeroModifiers();

  for (const def of definitions) {
    const defaultPolicy =
      def.policies.find((p) => p.id === def.defaultPolicyId) ?? def.policies[0];
    addModifierPayload(baseline, defaultPolicy.modifiers, 1);

    const runtime = states[def.key];
    const activePolicy =
      def.policies.find((p) => p.id === runtime?.selectedPolicyId) ?? defaultPolicy;
    addModifierPayload(current, activePolicy.modifiers, 1);

    for (const inst of def.institutions) {
      const prog = runtime?.institutions[inst.id];
      const bonusLevels = Math.max(0, (prog?.level ?? 1) - 1);
      if (bonusLevels > 0) {
        addModifierPayload(current, inst.perLevelModifiers, bonusLevels);
      }
    }
  }

  return {
    treasuryIncomePct: round2(current.treasuryIncomePct - baseline.treasuryIncomePct),
    dailyTreasuryDeltaFlat: round2(current.dailyTreasuryDeltaFlat - baseline.dailyTreasuryDeltaFlat),
    stabilityDelta: Math.round(current.stabilityDelta - baseline.stabilityDelta),
    dailyPoliticalPowerFlat: round2(current.dailyPoliticalPowerFlat - baseline.dailyPoliticalPowerFlat),
    dailyTechPct: round2(current.dailyTechPct - baseline.dailyTechPct),
    civilianSpeedPct: round2(current.civilianSpeedPct - baseline.civilianSpeedPct),
    militaryOutputPct: round2(current.militaryOutputPct - baseline.militaryOutputPct),
    manpowerPct: round2(current.manpowerPct - baseline.manpowerPct),
    resourcePct: {
      oil: round2(current.resourcePct.oil - baseline.resourcePct.oil),
      concrete: round2(current.resourcePct.concrete - baseline.resourcePct.concrete),
      timber: round2(current.resourcePct.timber - baseline.resourcePct.timber),
      steel: round2(current.resourcePct.steel - baseline.resourcePct.steel),
      rare_earth: round2(current.resourcePct.rare_earth - baseline.resourcePct.rare_earth),
    },
  };
}

export function computeCabinetOverlays(
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): Record<string, LiveMinisterCabinetOverlay> {
  const overlays: Record<string, LiveMinisterCabinetOverlay> = {};

  for (const def of definitions) {
    const runtime = states[def.key];
    const activePolicy: MinistryPolicyDef =
      def.policies.find((p) => p.id === runtime?.selectedPolicyId) ??
      def.policies.find((p) => p.id === def.defaultPolicyId) ??
      def.policies[0];

    const effects: MinisterEffect[] = [...activePolicy.effects];
    const upgradedNames: string[] = [];

    for (const inst of def.institutions) {
      const lvl = runtime?.institutions[inst.id]?.level ?? 1;
      if (lvl > 1) {
        upgradedNames.push(`${inst.shortName} Sv.${lvl}`);
        effects.push({
          label: `${inst.perLevelPositiveLabel(lvl)} (${inst.shortName} Sv.${lvl})`,
          kind: 'positive',
        });
      }
    }

    const summary =
      upgradedNames.length > 0
        ? `Aktif politika: ${activePolicy.name}. Geliştirilen kurumlar: ${upgradedNames.join(', ')}.`
        : `Aktif politika: ${activePolicy.name} — ${activePolicy.description}`;

    overlays[def.ministerId] = {
      activePolicyName: activePolicy.name,
      effects,
      summary,
      upgradedInstitutionsCount: upgradedNames.length,
    };
  }

  return overlays;
}

function countActiveReforms(
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): number {
  let count = 0;
  for (const def of definitions) {
    const runtime = states[def.key];
    if (!runtime) continue;
    for (const inst of def.institutions) {
      if ((runtime.institutions[inst.id]?.upgradeRemainingDays ?? 0) > 0) {
        count += 1;
      }
    }
  }
  return count;
}

function buildSnapshot(
  countryId: string,
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): MinistryStoreSnapshot {
  return {
    countryId,
    definitions,
    states,
    modifiers: computeNetMinistryModifiers(definitions, states),
    cabinetOverlays: computeCabinetOverlays(definitions, states),
    activeReformsCount: countActiveReforms(definitions, states),
  };
}

function loadPersistedStates(
  countryId: string,
  definitions: MinistryDefinition[]
): Record<MinistryKey, MinistryRuntimeState> {
  const defaults = createDefaultMinistryStates(definitions);
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(MINISTRIES_STORAGE_KEY);
    if (!raw) return defaults;
    const all = JSON.parse(raw) as Record<string, Partial<Record<MinistryKey, MinistryRuntimeState>>>;
    const savedCountry = all?.[countryId];
    if (!savedCountry) return defaults;

    for (const def of definitions) {
      const savedMin = savedCountry[def.key];
      if (!savedMin) continue;
      const validPolicy = def.policies.some((p) => p.id === savedMin.selectedPolicyId)
        ? savedMin.selectedPolicyId
        : def.defaultPolicyId;
      const cooldownDays =
        typeof savedMin.cooldownDays === 'number' && Number.isFinite(savedMin.cooldownDays)
          ? Math.max(0, Math.min(POLICY_COOLDOWN_DAYS, Math.floor(savedMin.cooldownDays)))
          : 0;

      const institutions: Record<string, InstitutionProgress> = {};
      for (const inst of def.institutions) {
        const savedInst = savedMin.institutions?.[inst.id];
        const level =
          typeof savedInst?.level === 'number' && Number.isFinite(savedInst.level)
            ? Math.max(1, Math.min(MAX_INSTITUTION_LEVEL, Math.floor(savedInst.level)))
            : 1;
        const upgradeRemainingDays =
          level < MAX_INSTITUTION_LEVEL &&
          typeof savedInst?.upgradeRemainingDays === 'number' &&
          savedInst.upgradeRemainingDays > 0
            ? Math.floor(savedInst.upgradeRemainingDays)
            : 0;
        const upgradeTotalDays =
          upgradeRemainingDays > 0 && typeof savedInst?.upgradeTotalDays === 'number'
            ? Math.max(upgradeRemainingDays, Math.floor(savedInst.upgradeTotalDays))
            : 0;
        institutions[inst.id] = { level, upgradeRemainingDays, upgradeTotalDays };
      }

      defaults[def.key] = {
        selectedPolicyId: validPolicy,
        cooldownDays,
        institutions,
      };
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function persistStates(
  countryId: string,
  states: Record<MinistryKey, MinistryRuntimeState>
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(MINISTRIES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    parsed[countryId] = states;
    window.localStorage.setItem(MINISTRIES_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ResourceSpender {
  getAvailableResources(): { politicalPower: number; treasury: number };
  spendResources(ppCost: number, treasuryCost: number): boolean;
  setMinistryModifiers(modifiers: MinistryModifiers): void;
}

/**
 * External zero-lag store for Ministries, Strategic Policies (30-day cooldown),
 * and State Institution Upgrades (Levels 1-5 with multi-day reforms).
 * Synchronizes directly with EconomyStore (TopHUD) and GovernancePanel (Cabinet).
 */
export class MinistryStore {
  private snapshot: MinistryStoreSnapshot;
  private listeners = new Set<() => void>();
  private spender: ResourceSpender | null;
  private persistEnabled: boolean;

  constructor(initialCountry?: CountryData, spender?: ResourceSpender, persistEnabled = true) {
    this.spender = spender ?? null;
    this.persistEnabled = persistEnabled;
    const country: CountryData = initialCountry ?? {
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

    const definitions = getCountryMinistries(country);
    const states = this.persistEnabled
      ? loadPersistedStates(country.id, definitions)
      : createDefaultMinistryStates(definitions);
    this.snapshot = buildSnapshot(country.id, definitions, states);
    this.spender?.setMinistryModifiers(this.snapshot.modifiers);
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): MinistryStoreSnapshot => this.snapshot;

  private emit(): void {
    this.spender?.setMinistryModifiers(this.snapshot.modifiers);
    if (this.persistEnabled) {
      persistStates(this.snapshot.countryId, this.snapshot.states);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  resetForCountry(country: CountryData, resetSaved = false): void {
    const definitions = getCountryMinistries(country);
    const states =
      this.persistEnabled && !resetSaved
        ? loadPersistedStates(country.id, definitions)
        : createDefaultMinistryStates(definitions);
    this.snapshot = buildSnapshot(country.id, definitions, states);
    this.emit();
  }

  /**
   * Advances ministry policy cooldowns and institutional reform timers by 1 in-game day.
   * Only emits if at least one cooldown or reform timer changed (0 wasted React renders when idle!).
   */
  tickDay(): void {
    const prev = this.snapshot;
    let changed = false;
    const nextStates = { ...prev.states };

    for (const def of prev.definitions) {
      const runtime = prev.states[def.key];
      let minChanged = false;
      let nextCooldown = runtime.cooldownDays;
      if (nextCooldown > 0) {
        nextCooldown -= 1;
        minChanged = true;
      }

      let nextInstitutions = runtime.institutions;
      for (const inst of def.institutions) {
        const prog = runtime.institutions[inst.id];
        if (prog && prog.upgradeRemainingDays > 0) {
          if (nextInstitutions === runtime.institutions) {
            nextInstitutions = { ...runtime.institutions };
          }
          const remaining = prog.upgradeRemainingDays - 1;
          if (remaining <= 0) {
            nextInstitutions[inst.id] = {
              level: Math.min(MAX_INSTITUTION_LEVEL, prog.level + 1),
              upgradeRemainingDays: 0,
              upgradeTotalDays: 0,
            };
          } else {
            nextInstitutions[inst.id] = {
              ...prog,
              upgradeRemainingDays: remaining,
            };
          }
          minChanged = true;
        }
      }

      if (minChanged) {
        nextStates[def.key] = {
          ...runtime,
          cooldownDays: nextCooldown,
          institutions: nextInstitutions,
        };
        changed = true;
      }
    }

    if (!changed) return;
    this.snapshot = buildSnapshot(prev.countryId, prev.definitions, nextStates);
    this.emit();
  }

  /**
   * Switches a ministry's strategic policy if not on cooldown and PP is sufficient.
   * Deducts PP immediately and starts a 30-day bureaucratic cooldown.
   */
  changePolicy(ministryKey: MinistryKey, policyId: string): ActionResult {
    const prev = this.snapshot;
    const def = prev.definitions.find((d) => d.key === ministryKey);
    const runtime = prev.states[ministryKey];
    if (!def || !runtime) return { ok: false, reason: 'not-found' };

    if (runtime.selectedPolicyId === policyId) {
      return { ok: false, reason: 'already-active' };
    }
    if (runtime.cooldownDays > 0) {
      return { ok: false, reason: 'cooldown' };
    }

    const policy = def.policies.find((p) => p.id === policyId);
    if (!policy) return { ok: false, reason: 'not-found' };

    if (this.spender) {
      const avail = this.spender.getAvailableResources();
      if (avail.politicalPower < policy.ppCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(policy.ppCost - avail.politicalPower),
        };
      }
      const spent = this.spender.spendResources(policy.ppCost, 0);
      if (!spent) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    const nextStates: Record<MinistryKey, MinistryRuntimeState> = {
      ...prev.states,
      [ministryKey]: {
        ...runtime,
        selectedPolicyId: policyId,
        cooldownDays: POLICY_COOLDOWN_DAYS,
      },
    };

    this.snapshot = buildSnapshot(prev.countryId, prev.definitions, nextStates);
    this.emit();
    return { ok: true };
  }

  /**
   * Starts a multi-day institutional capacity reform (Level 1->5).
   * Requires escalating Political Power (50 -> 95 -> 160 -> 250 PP) + Treasury support ($).
   */
  upgradeInstitution(ministryKey: MinistryKey, institutionId: string): ActionResult {
    const prev = this.snapshot;
    const def = prev.definitions.find((d) => d.key === ministryKey);
    const runtime = prev.states[ministryKey];
    if (!def || !runtime) return { ok: false, reason: 'not-found' };

    const instDef: InstitutionDef | undefined = def.institutions.find((i) => i.id === institutionId);
    const prog = runtime.institutions[institutionId];
    if (!instDef || !prog) return { ok: false, reason: 'not-found' };

    if (prog.upgradeRemainingDays > 0) {
      return { ok: false, reason: 'upgrading' };
    }

    const tier = getUpgradeTierForLevel(prog.level);
    if (!tier) {
      return { ok: false, reason: 'max-level' };
    }

    if (this.spender) {
      const avail = this.spender.getAvailableResources();
      if (avail.politicalPower < tier.ppCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(tier.ppCost - avail.politicalPower),
        };
      }
      if (avail.treasury < tier.treasuryCost) {
        return {
          ok: false,
          reason: 'insufficient-treasury',
          missingTreasury: Math.ceil(tier.treasuryCost - avail.treasury),
        };
      }
      const spent = this.spender.spendResources(tier.ppCost, tier.treasuryCost);
      if (!spent) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    const nextStates: Record<MinistryKey, MinistryRuntimeState> = {
      ...prev.states,
      [ministryKey]: {
        ...runtime,
        institutions: {
          ...runtime.institutions,
          [institutionId]: {
            ...prog,
            upgradeRemainingDays: tier.durationDays,
            upgradeTotalDays: tier.durationDays,
          },
        },
      },
    };

    this.snapshot = buildSnapshot(prev.countryId, prev.definitions, nextStates);
    this.emit();
    return { ok: true };
  }
}
