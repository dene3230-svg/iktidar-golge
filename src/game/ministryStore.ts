import type { CountryData, StrategicResourceId } from '../types/game';
import type { MinisterEffect } from './governanceData';
import {
  getCountryMinistries,
  POLICY_COOLDOWN_DAYS,
  type MinistryDefinition,
  type MinistryKey,
  type MinistryPolicyDef,
  type ModifierPayload,
  type ProjectDef,
} from './ministryData';

export const MINISTRIES_STORAGE_KEY = 'iktidar_golge_ministries_v2';

export type ProjectStatus = 'idle' | 'active' | 'completed';

export interface ProjectRuntimeState {
  status: ProjectStatus;
  remainingDays: number;
  totalDays: number;
}

export interface MinistryRuntimeState {
  selectedPolicyId: string;
  cooldownDays: number;
  /** Runtime progress keyed by ProjectDef.id */
  projects: Record<string, ProjectRuntimeState>;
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
  resourceFlat: Record<StrategicResourceId, number>;
}

export interface LiveMinisterCabinetOverlay {
  activePolicyName: string;
  effects: MinisterEffect[];
  summary: string;
  completedProjectsCount: number;
}

export interface MinistryStoreSnapshot {
  countryId: string;
  definitions: MinistryDefinition[];
  states: Record<MinistryKey, MinistryRuntimeState>;
  /** Net modifiers relative to starting default balanced policies + all completed national projects */
  modifiers: MinistryModifiers;
  /** Keyed by CabinetMinisterData.id for direct O(1) lookup in GovernancePanel */
  cabinetOverlays: Record<string, LiveMinisterCabinetOverlay>;
  /** Number of strategic national projects currently under execution */
  activeProjectsCount: number;
  /** Number of strategic national projects completed */
  completedProjectsCount: number;
}

export interface ActionResult {
  ok: boolean;
  reason?:
    | 'already-active'
    | 'already-completed'
    | 'cooldown'
    | 'insufficient-pp'
    | 'insufficient-treasury'
    | 'not-found';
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
    resourceFlat: {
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
  if (payload.resourceFlat) {
    for (const [resId, flat] of Object.entries(payload.resourceFlat)) {
      if (typeof flat === 'number') {
        target.resourceFlat[resId as StrategicResourceId] += flat * scale;
      }
    }
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function listMinistryProjects(def: MinistryDefinition): ProjectDef[] {
  const list: ProjectDef[] = [];
  for (const inst of def.institutions) {
    for (const proj of inst.projects) {
      list.push(proj);
    }
  }
  return list;
}

export function createDefaultMinistryStates(
  definitions: MinistryDefinition[]
): Record<MinistryKey, MinistryRuntimeState> {
  const result = {} as Record<MinistryKey, MinistryRuntimeState>;
  for (const def of definitions) {
    const projects: Record<string, ProjectRuntimeState> = {};
    for (const proj of listMinistryProjects(def)) {
      projects[proj.id] = {
        status: 'idle',
        remainingDays: 0,
        totalDays: proj.durationDays,
      };
    }
    result[def.key] = {
      selectedPolicyId: def.defaultPolicyId,
      cooldownDays: 0,
      projects,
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

    for (const proj of listMinistryProjects(def)) {
      const pState = runtime?.projects[proj.id];
      if (pState?.status === 'completed') {
        addModifierPayload(current, proj.modifiers, 1);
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
    resourceFlat: {
      oil: round2(current.resourceFlat.oil - baseline.resourceFlat.oil),
      concrete: round2(current.resourceFlat.concrete - baseline.resourceFlat.concrete),
      timber: round2(current.resourceFlat.timber - baseline.resourceFlat.timber),
      steel: round2(current.resourceFlat.steel - baseline.resourceFlat.steel),
      rare_earth: round2(current.resourceFlat.rare_earth - baseline.resourceFlat.rare_earth),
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
    const completedNames: string[] = [];

    for (const proj of listMinistryProjects(def)) {
      if (runtime?.projects[proj.id]?.status === 'completed') {
        completedNames.push(proj.name);
        for (const eff of proj.effects) {
          effects.push(eff);
        }
      }
    }

    const summary =
      completedNames.length > 0
        ? `Aktif politika: ${activePolicy.name}. Tamamlanan ulusal projeler: ${completedNames.join(', ')}.`
        : `Aktif politika: ${activePolicy.name} — ${activePolicy.description}`;

    overlays[def.ministerId] = {
      activePolicyName: activePolicy.name,
      effects,
      summary,
      completedProjectsCount: completedNames.length,
    };
  }

  return overlays;
}

function countProjectStats(
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): { active: number; completed: number } {
  let active = 0;
  let completed = 0;
  for (const def of definitions) {
    const runtime = states[def.key];
    if (!runtime) continue;
    for (const proj of listMinistryProjects(def)) {
      const st = runtime.projects[proj.id]?.status;
      if (st === 'active') active += 1;
      else if (st === 'completed') completed += 1;
    }
  }
  return { active, completed };
}

function buildSnapshot(
  countryId: string,
  definitions: MinistryDefinition[],
  states: Record<MinistryKey, MinistryRuntimeState>
): MinistryStoreSnapshot {
  const stats = countProjectStats(definitions, states);
  return {
    countryId,
    definitions,
    states,
    modifiers: computeNetMinistryModifiers(definitions, states),
    cabinetOverlays: computeCabinetOverlays(definitions, states),
    activeProjectsCount: stats.active,
    completedProjectsCount: stats.completed,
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

      const projects: Record<string, ProjectRuntimeState> = {};
      for (const proj of listMinistryProjects(def)) {
        const savedProj = savedMin.projects?.[proj.id];
        if (savedProj?.status === 'completed') {
          projects[proj.id] = { status: 'completed', remainingDays: 0, totalDays: proj.durationDays };
        } else if (
          savedProj?.status === 'active' &&
          typeof savedProj.remainingDays === 'number' &&
          savedProj.remainingDays > 0
        ) {
          projects[proj.id] = {
            status: 'active',
            remainingDays: Math.min(proj.durationDays, Math.floor(savedProj.remainingDays)),
            totalDays: proj.durationDays,
          };
        } else {
          projects[proj.id] = { status: 'idle', remainingDays: 0, totalDays: proj.durationDays };
        }
      }

      defaults[def.key] = {
        selectedPolicyId: validPolicy,
        cooldownDays,
        projects,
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
 * External zero-lag store for all 16 Ministries, Strategic Policies (60-95 PP + 30-day cooldown),
 * and Concrete Real-World National Projects (PP + Treasury + Multi-day execution).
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
   * Advances policy cooldowns and active strategic project timelines by 1 in-game day.
   * Zero React renders when idle.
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

      let nextProjects = runtime.projects;
      for (const proj of listMinistryProjects(def)) {
        const pState = runtime.projects[proj.id];
        if (pState && pState.status === 'active' && pState.remainingDays > 0) {
          if (nextProjects === runtime.projects) {
            nextProjects = { ...runtime.projects };
          }
          const remaining = pState.remainingDays - 1;
          if (remaining <= 0) {
            nextProjects[proj.id] = {
              status: 'completed',
              remainingDays: 0,
              totalDays: proj.durationDays,
            };
          } else {
            nextProjects[proj.id] = {
              status: 'active',
              remainingDays: remaining,
              totalDays: proj.durationDays,
            };
          }
          minChanged = true;
        }
      }

      if (minChanged) {
        nextStates[def.key] = {
          ...runtime,
          cooldownDays: nextCooldown,
          projects: nextProjects,
        };
        changed = true;
      }
    }

    if (!changed) return;
    this.snapshot = buildSnapshot(prev.countryId, prev.definitions, nextStates);
    this.emit();
  }

  /**
   * Switches a ministry's strategic policy (60 - 95 PP) and starts a 30-day bureaucratic cooldown.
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
   * Launches a concrete real-world national project under a ministry institution.
   * Immediately deducts Political Power (PP) and Treasury ($) and starts the live daily progress timer.
   */
  startProject(ministryKey: MinistryKey, projectId: string): ActionResult {
    const prev = this.snapshot;
    const def = prev.definitions.find((d) => d.key === ministryKey);
    const runtime = prev.states[ministryKey];
    if (!def || !runtime) return { ok: false, reason: 'not-found' };

    const projDef = listMinistryProjects(def).find((p) => p.id === projectId);
    const pState = runtime.projects[projectId];
    if (!projDef || !pState) return { ok: false, reason: 'not-found' };

    if (pState.status === 'active') {
      return { ok: false, reason: 'already-active' };
    }
    if (pState.status === 'completed') {
      return { ok: false, reason: 'already-completed' };
    }

    if (this.spender) {
      const avail = this.spender.getAvailableResources();
      if (avail.politicalPower < projDef.ppCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(projDef.ppCost - avail.politicalPower),
        };
      }
      if (avail.treasury < projDef.treasuryCost) {
        return {
          ok: false,
          reason: 'insufficient-treasury',
          missingTreasury: Math.ceil(projDef.treasuryCost - avail.treasury),
        };
      }
      const spent = this.spender.spendResources(projDef.ppCost, projDef.treasuryCost);
      if (!spent) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    const nextStates: Record<MinistryKey, MinistryRuntimeState> = {
      ...prev.states,
      [ministryKey]: {
        ...runtime,
        projects: {
          ...runtime.projects,
          [projectId]: {
            status: 'active',
            remainingDays: projDef.durationDays,
            totalDays: projDef.durationDays,
          },
        },
      },
    };

    this.snapshot = buildSnapshot(prev.countryId, prev.definitions, nextStates);
    this.emit();
    return { ok: true };
  }
}
