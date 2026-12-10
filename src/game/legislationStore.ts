import type { CountryData, StrategicResourceId } from '../types/game';
import {
  getCoalitionSeatCount,
  getGovernanceProfile,
  type ParliamentOverview,
} from './governanceData';
import type { IdeologyBlocId } from './ideologyData';
import type { IdeologyLegislationBridge } from './ideologyStore';
import {
  getCountryLegalCatalog,
  type ConstitutionalArticleDef,
  type ConstitutionalOptionDef,
  type CountryLegalCatalog,
  type LawDef,
} from './lawData';
import type { ModifierPayload } from './ministryData';
import {
  createZeroModifiers,
  type MinistryModifiers,
  type ResourceSpender,
} from './ministryStore';

export const LEGISLATION_STORAGE_KEY = 'iktidar_golge_legislation_v1';

export interface NegotiablePartyOffer {
  partyId: string;
  partyName: string;
  shortName: string;
  color: string;
  seats: number;
  ppCost: number;
}

export interface ConstitutionalLiveOverlay {
  governmentTypeOverride: string | null;
  electoralSystemOverride: string | null;
  publicSupportDelta: number;
  bureaucracyEfficiencyDelta: number;
  rulingSeatsDelta: number;
}

export interface LegislationSnapshot {
  countryId: string;
  rulingBlocId: IdeologyBlocId;
  catalog: CountryLegalCatalog;
  /** Selected option ID per constitutional article ID */
  articleSelections: Record<string, string>;
  /** Map of lawId -> active boolean (covers both General National & Party-Exclusive laws) */
  activeLaws: Record<string, boolean>;
  /** Count of currently active statutes (general + exclusive) */
  activeLawsCount: number;
  /** Number of constitutional amendments enacted beyond baseline */
  amendmentsCount: number;
  /** Parliamentary vote numbers */
  totalSeats: number;
  simpleMajority: number;
  referendumThreshold: number; // 3/5 (360 in TBMM)
  directThreshold: number; // 2/3 (400 in TBMM)
  baseRulingSeats: number;
  effectiveRulingSeats: number;
  negotiableParties: NegotiablePartyOffer[];
  /** Net live modifiers pushed to EconomyStore */
  modifiers: MinistryModifiers;
  /** Live constitutional display overrides for GovernancePanel */
  constitutionalOverlay: ConstitutionalLiveOverlay;
}

export interface LegislationActionResult {
  ok: boolean;
  reason?:
    | 'immutable'
    | 'already-active'
    | 'already-inactive'
    | 'insufficient-pp'
    | 'insufficient-seats'
    | 'locked-by-ideology'
    | 'not-found';
  passageMode?: 'referendum' | 'direct' | 'simple-majority' | 'repealed';
  missingPP?: number;
  missingSeats?: number;
  totalVotes?: number;
  requiredBlocId?: IdeologyBlocId;
  instantTreasuryGranted?: number;
}

interface PersistedLegislationCountry {
  articleSelections: Record<string, string>;
  activeLaws: Record<string, boolean>;
  grantedInstantBonuses?: Record<string, boolean>;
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

function getAllCatalogLaws(catalog: CountryLegalCatalog): LawDef[] {
  return [...catalog.laws, ...catalog.exclusiveLaws];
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

export function buildDefaultSelections(catalog: CountryLegalCatalog): PersistedLegislationCountry {
  const articleSelections: Record<string, string> = {};
  for (const art of catalog.articles) {
    articleSelections[art.id] = art.defaultOptionId;
  }
  const activeLaws: Record<string, boolean> = {};
  for (const law of getAllCatalogLaws(catalog)) {
    activeLaws[law.id] = law.defaultActive;
  }
  return { articleSelections, activeLaws, grantedInstantBonuses: {} };
}

function loadPersistedState(
  countryId: string,
  catalog: CountryLegalCatalog
): PersistedLegislationCountry {
  const defaults = buildDefaultSelections(catalog);
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(LEGISLATION_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, PersistedLegislationCountry>;
    const saved = parsed[countryId];
    if (!saved) return defaults;

    const mergedArticles = { ...defaults.articleSelections };
    for (const art of catalog.articles) {
      const candidate = saved.articleSelections?.[art.id];
      if (!art.immutable && candidate && art.options.some((o) => o.id === candidate)) {
        mergedArticles[art.id] = candidate;
      }
    }

    const mergedLaws = { ...defaults.activeLaws };
    for (const law of getAllCatalogLaws(catalog)) {
      if (typeof saved.activeLaws?.[law.id] === 'boolean') {
        mergedLaws[law.id] = saved.activeLaws[law.id];
      }
    }
    return {
      articleSelections: mergedArticles,
      activeLaws: mergedLaws,
      grantedInstantBonuses: saved.grantedInstantBonuses ?? {},
    };
  } catch {
    return defaults;
  }
}

function savePersistedState(countryId: string, state: PersistedLegislationCountry): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(LEGISLATION_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, PersistedLegislationCountry>) : {};
    all[countryId] = state;
    window.localStorage.setItem(LEGISLATION_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

function buildNegotiablePartiesFromParliament(parl: ParliamentOverview): NegotiablePartyOffer[] {
  return parl.parties
    .filter((p) => p.role !== 'ruling' && p.role !== 'alliance' && p.seats > 0)
    .map((p) => {
      const ratio = p.seats / Math.max(1, parl.totalSeats);
      const ppCost = Math.max(10, Math.min(65, Math.round(10 + ratio * 240)));
      return {
        partyId: p.id,
        partyName: p.name,
        shortName: p.shortName,
        color: p.color,
        seats: p.seats,
        ppCost,
      };
    });
}

/**
 * Pure computation of net economic modifiers & constitutional display overlays relative to day-1 baseline.
 */
export function computeLegislationEffects(
  catalog: CountryLegalCatalog,
  articleSelections: Record<string, string>,
  activeLaws: Record<string, boolean>
): {
  modifiers: MinistryModifiers;
  overlay: ConstitutionalLiveOverlay;
  activeLawsCount: number;
  amendmentsCount: number;
} {
  const modifiers = createZeroModifiers();
  const overlay: ConstitutionalLiveOverlay = {
    governmentTypeOverride: null,
    electoralSystemOverride: null,
    publicSupportDelta: 0,
    bureaucracyEfficiencyDelta: 0,
    rulingSeatsDelta: 0,
  };

  let amendmentsCount = 0;
  for (const art of catalog.articles) {
    const selectedId = articleSelections[art.id] ?? art.defaultOptionId;
    const activeOpt = art.options.find((o) => o.id === selectedId) ?? art.options[0];
    const defaultOpt = art.options.find((o) => o.id === art.defaultOptionId) ?? art.options[0];

    if (activeOpt.id !== defaultOpt.id) {
      amendmentsCount += 1;
      addPayload(modifiers, activeOpt.modifiers, 1);
      addPayload(modifiers, defaultOpt.modifiers, -1);
      if (activeOpt.governmentTypeOverride) {
        overlay.governmentTypeOverride = activeOpt.governmentTypeOverride;
      }
      if (activeOpt.electoralSystemOverride) {
        overlay.electoralSystemOverride = activeOpt.electoralSystemOverride;
      }
      if (activeOpt.publicSupportDelta) overlay.publicSupportDelta += activeOpt.publicSupportDelta;
      if (activeOpt.bureaucracyEfficiencyDelta)
        overlay.bureaucracyEfficiencyDelta += activeOpt.bureaucracyEfficiencyDelta;
      if (activeOpt.rulingSeatsDelta) overlay.rulingSeatsDelta += activeOpt.rulingSeatsDelta;
    }
  }

  let activeLawsCount = 0;
  for (const law of getAllCatalogLaws(catalog)) {
    const isActive = Boolean(activeLaws[law.id]);
    if (isActive) activeLawsCount += 1;

    const netScale = (isActive ? 1 : 0) - (law.defaultActive ? 1 : 0);
    if (netScale !== 0) {
      addPayload(modifiers, law.modifiers, netScale);
      if (law.publicSupportDelta) overlay.publicSupportDelta += law.publicSupportDelta * netScale;
      if (law.bureaucracyEfficiencyDelta)
        overlay.bureaucracyEfficiencyDelta += law.bureaucracyEfficiencyDelta * netScale;
    }
  }

  return { modifiers, overlay, activeLawsCount, amendmentsCount };
}

export interface LegislationEconomySink extends ResourceSpender {
  setLegislationModifiers(modifiers: MinistryModifiers): void;
  addTreasury?(amount: number): void;
}

/**
 * External zero-lag LegislationStore managing 2026 Constitutional Amendments (3/5 & 2/3 TBMM rules +
 * opposition negotiation), General National Laws, and Party/Ideology-Exclusive Laws unlocked by IdeologyStore.
 */
export class LegislationStore implements IdeologyLegislationBridge {
  private country: CountryData;
  private catalog: CountryLegalCatalog;
  private rulingBlocId: IdeologyBlocId = 'akp';
  private liveParliamentOverride: ParliamentOverview | null = null;
  private articleSelections: Record<string, string>;
  private activeLaws: Record<string, boolean>;
  private grantedInstantBonuses: Record<string, boolean>;
  private snapshot: LegislationSnapshot;
  private economySink: LegislationEconomySink | null;
  private persistEnabled: boolean;
  private listeners = new Set<() => void>();

  constructor(
    initialCountry: CountryData = DEFAULT_TURKEY,
    economySink: LegislationEconomySink | null = null,
    persistEnabled = true
  ) {
    this.country = initialCountry;
    this.economySink = economySink;
    this.persistEnabled = persistEnabled;
    this.catalog = getCountryLegalCatalog(initialCountry);
    const loaded = persistEnabled
      ? loadPersistedState(initialCountry.id, this.catalog)
      : buildDefaultSelections(this.catalog);
    this.articleSelections = loaded.articleSelections;
    this.activeLaws = loaded.activeLaws;
    this.grantedInstantBonuses = loaded.grantedInstantBonuses ?? {};
    this.snapshot = this.buildSnapshot();
    this.syncEconomy();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): LegislationSnapshot => this.snapshot;

  setRulingContext(rulingBlocId: IdeologyBlocId, liveParliament: ParliamentOverview): void {
    this.rulingBlocId = rulingBlocId;
    this.liveParliamentOverride = liveParliament;
    this.snapshot = this.buildSnapshot();
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private syncEconomy(): void {
    this.economySink?.setLegislationModifiers(this.snapshot.modifiers);
  }

  private buildSnapshot(): LegislationSnapshot {
    const parl =
      this.liveParliamentOverride ?? getGovernanceProfile(this.country).parliament;
    const baseRulingSeats = getCoalitionSeatCount(parl);
    const { modifiers, overlay, activeLawsCount, amendmentsCount } = computeLegislationEffects(
      this.catalog,
      this.articleSelections,
      this.activeLaws
    );

    const effectiveRulingSeats = Math.max(
      1,
      Math.min(parl.totalSeats - parl.vacantSeats, baseRulingSeats + overlay.rulingSeatsDelta)
    );
    const referendumThreshold = parl.constitutionalMajority;
    const directThreshold =
      parl.totalSeats === 600 ? 400 : Math.ceil((parl.totalSeats * 2) / 3);

    return {
      countryId: this.country.id,
      rulingBlocId: this.rulingBlocId,
      catalog: this.catalog,
      articleSelections: { ...this.articleSelections },
      activeLaws: { ...this.activeLaws },
      activeLawsCount,
      amendmentsCount,
      totalSeats: parl.totalSeats,
      simpleMajority: parl.simpleMajority,
      referendumThreshold,
      directThreshold,
      baseRulingSeats,
      effectiveRulingSeats,
      negotiableParties: buildNegotiablePartiesFromParliament(parl),
      modifiers,
      constitutionalOverlay: overlay,
    };
  }

  private commit(): void {
    this.snapshot = this.buildSnapshot();
    if (this.persistEnabled) {
      savePersistedState(this.country.id, {
        articleSelections: this.articleSelections,
        activeLaws: this.activeLaws,
        grantedInstantBonuses: this.grantedInstantBonuses,
      });
    }
    this.syncEconomy();
    this.emit();
  }

  resetForCountry(country: CountryData): void {
    this.country = country;
    this.catalog = getCountryLegalCatalog(country);
    this.rulingBlocId = 'akp';
    this.liveParliamentOverride = null;
    const loaded = this.persistEnabled
      ? loadPersistedState(country.id, this.catalog)
      : buildDefaultSelections(this.catalog);
    this.articleSelections = loaded.articleSelections;
    this.activeLaws = loaded.activeLaws;
    this.grantedInstantBonuses = loaded.grantedInstantBonuses ?? {};
    this.snapshot = this.buildSnapshot();
    this.syncEconomy();
    this.emit();
  }

  evaluateCoalitionVote(negotiatedPartyIds: string[]): {
    totalVotes: number;
    negotiationPpCost: number;
    meetsSimpleMajority: boolean;
    meetsReferendum: boolean;
    meetsDirect: boolean;
  } {
    const idSet = new Set(negotiatedPartyIds);
    let extraSeats = 0;
    let negotiationPpCost = 0;
    for (const offer of this.snapshot.negotiableParties) {
      if (idSet.has(offer.partyId)) {
        extraSeats += offer.seats;
        negotiationPpCost += offer.ppCost;
      }
    }
    const totalVotes = Math.min(
      this.snapshot.totalSeats,
      this.snapshot.effectiveRulingSeats + extraSeats
    );
    return {
      totalVotes,
      negotiationPpCost,
      meetsSimpleMajority: totalVotes >= this.snapshot.simpleMajority,
      meetsReferendum: totalVotes >= this.snapshot.referendumThreshold,
      meetsDirect: totalVotes >= this.snapshot.directThreshold,
    };
  }

  amendConstitution(
    articleId: string,
    optionId: string,
    negotiatedPartyIds: string[] = []
  ): LegislationActionResult {
    const article: ConstitutionalArticleDef | undefined = this.catalog.articles.find(
      (a) => a.id === articleId
    );
    if (!article) return { ok: false, reason: 'not-found' };
    if (article.immutable) return { ok: false, reason: 'immutable' };

    const option: ConstitutionalOptionDef | undefined = article.options.find(
      (o) => o.id === optionId
    );
    if (!option) return { ok: false, reason: 'not-found' };
    if (this.articleSelections[articleId] === optionId) {
      return { ok: false, reason: 'already-active' };
    }

    const vote = this.evaluateCoalitionVote(negotiatedPartyIds);
    if (!vote.meetsReferendum) {
      return {
        ok: false,
        reason: 'insufficient-seats',
        missingSeats: this.snapshot.referendumThreshold - vote.totalVotes,
        totalVotes: vote.totalVotes,
      };
    }

    const totalPpCost = option.ppCost + vote.negotiationPpCost;
    if (this.economySink) {
      const avail = this.economySink.getAvailableResources();
      if (avail.politicalPower < totalPpCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(totalPpCost - avail.politicalPower),
        };
      }
      if (!this.economySink.spendResources(totalPpCost, 0)) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    this.articleSelections = {
      ...this.articleSelections,
      [articleId]: optionId,
    };
    this.commit();
    return {
      ok: true,
      passageMode: vote.meetsDirect ? 'direct' : 'referendum',
      totalVotes: vote.totalVotes,
    };
  }

  /**
   * Enacts a General National Law or a Party-Exclusive Law (locked unless its exclusiveBlocId governs).
   */
  enactLaw(lawId: string, negotiatedPartyIds: string[] = []): LegislationActionResult {
    const allLaws = getAllCatalogLaws(this.catalog);
    const law: LawDef | undefined = allLaws.find((l) => l.id === lawId);
    if (!law) return { ok: false, reason: 'not-found' };
    if (this.activeLaws[lawId]) return { ok: false, reason: 'already-active' };

    if (law.exclusiveBlocId && law.exclusiveBlocId !== this.rulingBlocId) {
      return {
        ok: false,
        reason: 'locked-by-ideology',
        requiredBlocId: law.exclusiveBlocId,
      };
    }

    const vote = this.evaluateCoalitionVote(negotiatedPartyIds);
    if (!vote.meetsSimpleMajority) {
      return {
        ok: false,
        reason: 'insufficient-seats',
        missingSeats: this.snapshot.simpleMajority - vote.totalVotes,
        totalVotes: vote.totalVotes,
      };
    }

    const totalPpCost = law.ppCost + vote.negotiationPpCost;
    if (this.economySink) {
      const avail = this.economySink.getAvailableResources();
      if (avail.politicalPower < totalPpCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(totalPpCost - avail.politicalPower),
        };
      }
      if (!this.economySink.spendResources(totalPpCost, 0)) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    const nextLaws = { ...this.activeLaws };
    if (law.exclusiveGroup) {
      for (const sibling of allLaws) {
        if (sibling.exclusiveGroup === law.exclusiveGroup) {
          nextLaws[sibling.id] = false;
        }
      }
    }
    nextLaws[lawId] = true;
    this.activeLaws = nextLaws;

    let instantTreasuryGranted = 0;
    if (law.instantTreasuryBonus && !this.grantedInstantBonuses[law.id]) {
      this.grantedInstantBonuses = { ...this.grantedInstantBonuses, [law.id]: true };
      this.economySink?.addTreasury?.(law.instantTreasuryBonus);
      instantTreasuryGranted = law.instantTreasuryBonus;
    }

    this.commit();

    return {
      ok: true,
      passageMode: 'simple-majority',
      totalVotes: vote.totalVotes,
      instantTreasuryGranted: instantTreasuryGranted > 0 ? instantTreasuryGranted : undefined,
    };
  }

  /**
   * Repeals any currently active statute (including party-exclusive laws passed by a previous government).
   */
  repealLaw(lawId: string, negotiatedPartyIds: string[] = []): LegislationActionResult {
    const allLaws = getAllCatalogLaws(this.catalog);
    const law: LawDef | undefined = allLaws.find((l) => l.id === lawId);
    if (!law) return { ok: false, reason: 'not-found' };
    if (!this.activeLaws[lawId]) return { ok: false, reason: 'already-inactive' };

    const vote = this.evaluateCoalitionVote(negotiatedPartyIds);
    if (!vote.meetsSimpleMajority) {
      return {
        ok: false,
        reason: 'insufficient-seats',
        missingSeats: this.snapshot.simpleMajority - vote.totalVotes,
        totalVotes: vote.totalVotes,
      };
    }

    const totalPpCost = law.repealPpCost + vote.negotiationPpCost;
    if (this.economySink) {
      const avail = this.economySink.getAvailableResources();
      if (avail.politicalPower < totalPpCost) {
        return {
          ok: false,
          reason: 'insufficient-pp',
          missingPP: Math.ceil(totalPpCost - avail.politicalPower),
        };
      }
      if (!this.economySink.spendResources(totalPpCost, 0)) {
        return { ok: false, reason: 'insufficient-pp' };
      }
    }

    this.activeLaws = {
      ...this.activeLaws,
      [lawId]: false,
    };
    this.commit();

    return { ok: true, passageMode: 'repealed', totalVotes: vote.totalVotes };
  }
}
