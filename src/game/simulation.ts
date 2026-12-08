import {
  getInitialMinistryBudgets,
  getInitialMinistryLevels,
  getInitialNationalIndices,
  getInitialParliamentSeats,
} from './governanceData';
import {
  ARMY_ORDER_META,
  BRIGADE_SUBTYPE_META,
  COMMANDER_RANK_META,
  COMMANDER_TRAITS,
  ECHELON_META,
  ECHELON_ORDER,
  computeCompositionStats,
  createInitialCommanders,
  createInitialDivisionTemplates,
  createInitialOrderOfBattle,
} from './militaryData';
import {
  ASSASSINATION_ROLES,
  INTEL_DIRECTORATES,
  PROXY_IDEOLOGY_META,
  SPY_OPERATIONS_CATALOG,
  computeOperationOdds,
  createInitialIntelligenceState,
  getAgencyProfile,
  getAssignedAgentsCount,
  getDirectorateUpgradeCost,
  getMaxFieldAgents,
} from './intelligenceData';
import {
  advanceWarfareExpeditions,
  createInitialWarfareState,
} from './warfareEngine';
import type {
  ArmyEchelon,
  ArmyOrderType,
  ArmyUnit,
  AssassinationTargetRole,
  BattlePlan,
  BuildingDef,
  CabinetState,
  CampaignState,
  CommanderRank,
  CountryData,
  CovertOperationDef,
  CovertProxyParty,
  CrisisEvent,
  DiplomaticActionType,
  DiplomaticRelation,
  DiplomaticScandalRecord,
  DiplomaticStatus,
  DivisionTemplate,
  EconomyPolicy,
  EventChoice,
  GameBalanceConfig,
  GovernanceLawDef,
  IntelDirectorateId,
  LiveDataBundle,
  LobbyDealType,
  MilitaryCommander,
  MinistryActionDef,
  MinistryId,
  OperationLogEntry,
  ParliamentVotePartyBreakdown,
  ParliamentVoteResult,
  PartyShare,
  PoliticalPolicies,
  ProxyPartyIdeology,
  SocialGroupsSupport,
  SpyOperationType,
  TargetIntelNetwork,
  TerrainType,
  UnitComposition,
  UnitTypeDef,
} from '../types/game';

export interface NationalFocusDef {
  id: string;
  name: string;
  description: string;
  rewardLabel: string;
  treasuryReward?: number;
  techReward?: number;
  stabilityReward?: number;
  shadowReward?: number;
  manpowerReward?: number;
}

export const NATIONAL_FOCUSES: NationalFocusDef[] = [
  {
    id: 'focus_defense_leap',
    name: 'Milli Savunma Atılımı',
    description: 'İHA, radar ve zırhlı üretim hatlarını hızlandırarak askeri caydırıcılığı artır.',
    rewardLabel: 'Teknoloji +12 · İnsan Gücü +6.0k',
    techReward: 12,
    manpowerReward: 6000,
  },
  {
    id: 'focus_economic_shield',
    name: 'Ekonomik İstikrar Kalkanı',
    description: 'Stratejik yatırım ve ihracat teşvikleriyle devlet hazinesini güçlendir.',
    rewardLabel: 'Hazine +380 · İstikrar +4',
    treasuryReward: 380,
    stabilityReward: 4,
  },
  {
    id: 'focus_shadow_doctrine',
    name: 'Derin İstihbarat Doktrini',
    description: 'Sınır ötesi gölge hücrelerini koordine et ve karşı istihbaratı modernize et.',
    rewardLabel: 'Gölge +8 · Teknoloji +6',
    shadowReward: 8,
    techReward: 6,
  },
  {
    id: 'focus_regional_summit',
    name: 'Bölgesel Enerji Zirvesi',
    description: 'Komşu başkentlerle enerji ve ticaret koridorları üzerinden prestij kazan.',
    rewardLabel: 'Hazine +220 · İstikrar +6',
    treasuryReward: 220,
    stabilityReward: 6,
  },
];

export const POLITICAL_POLICY_OPTIONS: Record<
  keyof PoliticalPolicies,
  { id: string; label: string; shortLabel: string; effect: string }[]
> = {
  conscription: [
    { id: 'volunteer', label: 'Profesyonel Gönüllü', shortLabel: 'Gönüllü', effect: 'Halk +2 · İnsan Gücü Standart' },
    { id: 'limited', label: 'Sınırlı Zorunlu', shortLabel: 'Sınırlı', effect: 'İnsan Gücü +450/ay' },
    { id: 'extensive', label: 'Geniş Seferberlik', shortLabel: 'Geniş', effect: 'İnsan Gücü +1100/ay · İstikrar -1' },
    { id: 'service_by_requirement', label: 'Topyekûn Hazırlık', shortLabel: 'Topyekûn', effect: 'İnsan Gücü +1900/ay · Hazine -25' },
  ],
  tradeLaw: [
    { id: 'free_trade', label: 'Serbest Ticaret', shortLabel: 'Serbest', effect: 'Teknoloji +1.2 · Hazine +22' },
    { id: 'export_focus', label: 'İhracat Odaklı', shortLabel: 'İhracat', effect: 'Hazine +34 · Teknoloji +0.6' },
    { id: 'limited_exports', label: 'Korumacı Ticaret', shortLabel: 'Korumacı', effect: 'İstikrar +1 · Hazine +14' },
    { id: 'closed_economy', label: 'Kapalı Ekonomi', shortLabel: 'Kapalı', effect: 'Gölge +2 · Hazine -12' },
  ],
  economyLaw: [
    { id: 'civilian', label: 'Sivil Ekonomi', shortLabel: 'Sivil', effect: 'Halk +3 · Hazine +18' },
    { id: 'early_mobilization', label: 'Erken Seferberlik', shortLabel: 'Erken Sef.', effect: 'Savunma Gücü +6 · Hazine +12' },
    { id: 'partial_mobilization', label: 'Kısmi Seferberlik', shortLabel: 'Kısmi Sef.', effect: 'Ordu Bakım -%15 · İnsan Gücü +300' },
    { id: 'war_economy', label: 'Savaş Ekonomisi', shortLabel: 'Savaş Eko.', effect: 'Hazine +45 · İstikrar -2' },
  ],
  pressLaw: [
    { id: 'free_press', label: 'Bağımsız Basın', shortLabel: 'Serbest', effect: 'Halk +3 · Diplomasi +0.8' },
    { id: 'regulated_media', label: 'Düzenli Medya', shortLabel: 'Düzenli', effect: 'İstikrar +1 · Gölge +1' },
    { id: 'state_guidance', label: 'Stratejik İletişim', shortLabel: 'Kontrollü', effect: 'Gölge +3 · İstikrar +2 · Halk -2' },
  ],
};

export interface ResearchSlotDef {
  id: string;
  name: string;
  shortName: string;
  category: string;
  effect: string;
  costGold: number;
  techBonus: number;
  treasuryBonus: number;
  intelBonus: number;
}

export const RESEARCH_PRODUCTION_SLOTS: ResearchSlotDef[] = [
  {
    id: 'res_defense',
    name: 'Savunma Sanayii Kümelenmesi',
    shortName: 'Savunma',
    category: 'Askeri Üretim',
    effect: 'Teknoloji +1.1 · Ordu Maliyeti -%10',
    costGold: 120,
    techBonus: 1.1,
    treasuryBonus: 8,
    intelBonus: 0,
  },
  {
    id: 'res_industry',
    name: 'Ağır Sanayi & Lojistik',
    shortName: 'Sanayi',
    category: 'Ekonomik Üretim',
    effect: 'Hazine +28/ay',
    costGold: 140,
    techBonus: 0.3,
    treasuryBonus: 28,
    intelBonus: 0,
  },
  {
    id: 'res_tech',
    name: 'Yarı İletken & Yapay Zeka',
    shortName: 'Teknoloji',
    category: 'Ar-Ge Merkezi',
    effect: 'Teknoloji +1.8/ay',
    costGold: 160,
    techBonus: 1.8,
    treasuryBonus: 0,
    intelBonus: 0.5,
  },
  {
    id: 'res_energy',
    name: 'Enerji & Nükleer Altyapı',
    shortName: 'Enerji',
    category: 'Stratejik Altyapı',
    effect: 'Hazine +24/ay · Teknoloji +0.6',
    costGold: 150,
    techBonus: 0.6,
    treasuryBonus: 24,
    intelBonus: 0,
  },
  {
    id: 'res_cyber',
    name: 'Siber İstihbarat Direktörlüğü',
    shortName: 'Siber',
    category: 'Gölge Kapasite',
    effect: 'Gölge Puanı +1.6 · Teknoloji +0.8',
    costGold: 130,
    techBonus: 0.8,
    treasuryBonus: 0,
    intelBonus: 1.6,
  },
];

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export const CABINET_CANDIDATES: Record<
  keyof CabinetState,
  { name: string; bonusLabel: string; treasuryBonus?: number; stabilityBonus?: number; shadowBonus?: number; intelBonus?: number; diplomacyBonus?: number; militaryBonus?: number }[]
> = {
  interior: [
    { name: 'Ali Yerlikaya', bonusLabel: 'İstikrar +2 · İsyan Riski -2%', stabilityBonus: 2 },
    { name: 'Süleyman Soylu', bonusLabel: 'Gölge +2 · İç Güvenlik +3', shadowBonus: 2, stabilityBonus: 1 },
    { name: 'Teknokrat Bürokrat', bonusLabel: 'Bürokrasi +2 · Halk +1', stabilityBonus: 1 },
  ],
  foreign: [
    { name: 'Hakan Fidan', bonusLabel: 'Diplomasi +1.5 · İstihbarat +2', diplomacyBonus: 1.5, intelBonus: 2 },
    { name: 'Mevlüt Çavuşoğlu', bonusLabel: 'Diplomasi +2.2 · İlişkiler +3', diplomacyBonus: 2.2 },
    { name: 'Kariyer Büyükelçi', bonusLabel: 'Ticaret +10 · Barış +1.5', diplomacyBonus: 1.5, treasuryBonus: 10 },
  ],
  treasury: [
    { name: 'Mehmet Şimşek', bonusLabel: 'Enflasyon -0.8% · Bütçe +18', treasuryBonus: 18 },
    { name: 'Kalkınmacı Ekonomist', bonusLabel: 'Büyüme +22 · Halk +2', treasuryBonus: 22 },
    { name: 'Merkez Bankası Teknisyeni', bonusLabel: 'Dış Borç Faizi -15%', treasuryBonus: 14 },
  ],
  defense: [
    { name: 'Yaşar Güler', bonusLabel: 'Ordu Gücü +5 · Savunma +10%', militaryBonus: 5 },
    { name: 'Savunma Sanayi Mühendisi', bonusLabel: 'Teknoloji +1.4 · Birlik Maliyeti -10%', militaryBonus: 3 },
    { name: 'Özel Harekât Komutanı', bonusLabel: 'Taarruz +12% · Gölge +1', militaryBonus: 4, shadowBonus: 1 },
  ],
  intelligence: [
    { name: 'İbrahim Kalın', bonusLabel: 'İstihbarat +3 · Gölge +2', intelBonus: 3, shadowBonus: 2 },
    { name: 'Siber İstihbarat Direktörü', bonusLabel: 'Teknoloji +1.2 · Siber +4', intelBonus: 2, shadowBonus: 1 },
    { name: 'Saha Operasyon Şefi', bonusLabel: 'Gölge +3 · Karşı İstihbarat +3', shadowBonus: 3, intelBonus: 2 },
  ],
};

export function formatTurnDate(year: number, month: number, day?: number): string {
  const safeMonth = (((month - 1) % 12) + 12) % 12;
  if (typeof day === 'number') {
    return `${day} ${TURKISH_MONTHS[safeMonth]} ${year}`;
  }
  return `${TURKISH_MONTHS[safeMonth]} ${year}`;
}

export function clampStat(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function compareVersions(a: string, b: string): number {
  const partsA = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const partsB = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < maxLen; i++) {
    const va = partsA[i] ?? 0;
    const vb = partsB[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function getTerrainDefenseBonus(terrain: TerrainType): number {
  switch (terrain) {
    case 'Dağlık':
      return 1.3;
    case 'Orman':
      return 1.15;
    case 'Sahil':
      return 1.1;
    case 'Çöl':
      return 1.08;
    default:
      return 1.0;
  }
}

export function createInitialCampaign(
  bundle: LiveDataBundle,
  selectedCountryId?: string
): CampaignState {
  const countriesMap: CampaignState['countries'] = {};
  for (const c of bundle.countries) {
    countriesMap[c.id] = {
      ...c,
      oppositionParties: [...(c.oppositionParties ?? [])],
      labelPoint: [c.labelPoint[0], c.labelPoint[1]],
    };
  }

  const citiesMap: CampaignState['cities'] = {};
  for (const city of bundle.cities) {
    citiesMap[city.id] = {
      ...city,
      buildings: [...(city.buildings ?? [])],
    };
  }

  const playerCountryId =
    selectedCountryId && countriesMap[selectedCountryId]
      ? selectedCountryId
      : countriesMap[bundle.config.defaultCountryId]
        ? bundle.config.defaultCountryId
        : bundle.countries[0]?.id ?? 'TUR';

  const playerCountry = countriesMap[playerCountryId];
  const startDay = bundle.config.startingDay ?? 15;
  const dateLabel = formatTurnDate(bundle.config.startingYear, bundle.config.startingMonth, startDay);

  // Pre-build authentic starter military facilities on key strategic provinces
  if (playerCountryId === 'TUR') {
    const addInitialBld = (cityId: string, bldId: string) => {
      const c = citiesMap[cityId];
      if (c && !c.buildings?.includes(bldId)) {
        c.buildings = [...(c.buildings ?? []), bldId];
      }
    };
    addInitialBld('ankara', 'b_barracks_training');
    addInitialBld('istanbul', 'b_supply_hub');
    addInitialBld('izmir', 'b_airbase_uav');
    addInitialBld('erzurum', 'b_radar_tower');
    addInitialBld('sanliurfa', 'b_radar_tower');
    addInitialBld('gaziantep', 'b_radar_tower');
    addInitialBld('konya', 'b_airbase_uav');
  }

  // Legacy per-unit army arrays remain empty; active Modern Age + HOI4 military state lives in zero-lag MilitaryStore (useRef)
  const commanders: CampaignState['commanders'] = [];
  const divisionTemplates: CampaignState['divisionTemplates'] = [];
  const armies: CampaignState['armies'] = [];

  const intelligence = createInitialIntelligenceState(playerCountryId, countriesMap);

  // Initial diplomatic relations with all other nations
  const relations: Record<string, DiplomaticRelation> = {};
  for (const c of bundle.countries) {
    if (c.id === playerCountryId) continue;
    let score = 10;
    let status: DiplomaticStatus = 'neutral';
    if (playerCountryId === 'TUR') {
      if (c.id === 'AZE') {
        score = 88;
        status = 'alliance';
      } else if (c.id === 'KAZ') {
        score = 64;
        status = 'trade';
      } else if (c.id === 'DEU' || c.id === 'ITA' || c.id === 'GBR') {
        score = 38;
        status = 'trade';
      } else if (c.id === 'GRC') {
        score = -18;
      } else if (c.id === 'IRN' || c.id === 'RUS') {
        score = 12;
        status = 'non_aggression';
      }
    }
    relations[c.id] = {
      countryId: c.id,
      score,
      status,
      intelNetworkLevel: intelligence.networks[c.id]?.infiltration ?? 0,
    };
  }

  const economyPolicy: EconomyPolicy = {
    incomeTax: 22,
    corporateTax: 25,
    vatTax: 18,
    interestRate: 36,
    budgetEducation: 22,
    budgetHealth: 20,
    budgetDefense: 26,
    budgetInfrastructure: 18,
    budgetRnd: 14,
    externalDebt: Math.round((playerCountry?.gdp ?? 1000) * 0.24),
    inflation: playerCountryId === 'TUR' ? 24.5 : 4.2,
  };

  const cabinet: CabinetState = {
    interior: CABINET_CANDIDATES.interior[0].name,
    foreign: CABINET_CANDIDATES.foreign[0].name,
    treasury: CABINET_CANDIDATES.treasury[0].name,
    defense: CABINET_CANDIDATES.defense[0].name,
    intelligence: CABINET_CANDIDATES.intelligence[0].name,
  };

  const socialGroups: SocialGroupsSupport = {
    youth: 52,
    workers: 55,
    capital: 63,
    conservatives: 68,
    seculars: 48,
  };

  const initialLog: OperationLogEntry = {
    id: `log-init-${Date.now()}`,
    turn: 1,
    dateLabel,
    title: 'Komuta Merkezi Aktif',
    detail: `${playerCountry?.name ?? playerCountryId} (${playerCountry?.leaderName ?? ''}) adına yönetim devralındı.`,
    tone: 'neutral',
  };

  return {
    playerCountryId,
    turn: 1,
    year: bundle.config.startingYear,
    month: bundle.config.startingMonth,
    day: startDay,
    countries: countriesMap,
    cities: citiesMap,
    armies,
    commanders,
    divisionTemplates,
    battlePlans: [],
    economyPolicy,
    cabinet,
    socialGroups,
    relations,
    militaryTechLevel: 1,
    activeFocusId: null,
    focusProgress: 0,
    politicalPolicies: {
      conscription: 'limited',
      tradeLaw: 'export_focus',
      economyLaw: 'early_mobilization',
      pressLaw: 'regulated_media',
    },
    activeResearchSlots: ['res_defense', 'res_industry'],
    activeLawIds: [],
    enactedGovernanceLaws: [],
    nationalIndices: playerCountry
      ? getInitialNationalIndices(playerCountry)
      : { unemployment: 9.0, polarization: 50, internalSecurity: 72 },
    parliamentSeats: playerCountry ? getInitialParliamentSeats(playerCountry) : [],
    ministryBudgets: getInitialMinistryBudgets(),
    ministryLevels: getInitialMinistryLevels(),
    completedMinistryActions: {},
    intelligence,
    warfare: createInitialWarfareState(playerCountryId, countriesMap),
    resolvedEventIds: [],
    activeEvent: null,
    pendingEvents: [],
    lastOutcomeText: null,
    operationsCount: 0,
    logs: [initialLog],
    outcome: 'ongoing',
    outcomeReason: null,
    dataVersion: bundle.manifest.version,
  };
}

export function calculateMonthlyProjection(
  campaign: CampaignState,
  config: GameBalanceConfig
): {
  treasuryDelta: number;
  manpowerDelta: number;
  techDelta: number;
  bureaucracyDelta: number;
  diplomacyDelta: number;
  shadowPointsDelta: number;
  stabilityDelta: number;
  shadowDelta: number;
  intelDelta: number;
  supportDelta: number;
} {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) {
    return {
      treasuryDelta: 0,
      manpowerDelta: 0,
      techDelta: 0,
      bureaucracyDelta: 0,
      diplomacyDelta: 0,
      shadowPointsDelta: 0,
      stabilityDelta: 0,
      shadowDelta: 0,
      intelDelta: 0,
      supportDelta: 0,
    };
  }

  const ownedCities = Object.values(campaign.cities).filter(
    (c) => c.countryId === campaign.playerCountryId
  );

  // Province tax + building bonuses
  let provinceTaxSum = 0;
  let buildingManpower = 0;
  let buildingTech = 0;
  let buildingIntel = 0;

  for (const city of ownedCities) {
    provinceTaxSum += city.taxRate * 14;
    for (const bId of city.buildings ?? []) {
      const b = config.buildings?.find((x) => x.id === bId);
      if (!b) continue;
      provinceTaxSum += b.taxBonus * 14;
      buildingManpower += b.manpowerBonus;
      buildingTech += b.techBonus;
      buildingIntel += b.intelBonus;
    }
  }

  const pol = campaign.economyPolicy;
  const taxFactor = (pol.incomeTax + pol.corporateTax + pol.vatTax) / 65;
  const grossRevenue = Math.round((player.gdp * config.baseTaxMultiplier + provinceTaxSum) * taxFactor);

  // Budget expenditure + army upkeep
  const totalBudgetShare =
    pol.budgetEducation +
    pol.budgetHealth +
    pol.budgetDefense +
    pol.budgetInfrastructure +
    pol.budgetRnd;
  const budgetCost = Math.round(totalBudgetShare * 0.28);
  const playerArmies = campaign.armies.filter((a) => a.countryId === campaign.playerCountryId);
  const armyUpkeep = Math.round(
    playerArmies.reduce((sum, a) => {
      const base = (a.personnel ?? a.strength * 1000) / 14000;
      const alertMult = a.order === 'high_alert' ? 1.25 : a.order === 'rest_resupply' ? 0.85 : 1.0;
      return sum + base * alertMult;
    }, 0)
  );
  const debtInterest = Math.round(pol.externalDebt * 0.015);

  // Trade agreements bonus
  const tradeAllies = Object.values(campaign.relations).filter(
    (r) => r.status === 'trade' || r.status === 'alliance'
  ).length;
  const tradeIncome = tradeAllies * 6;

  // Cabinet bonuses
  const treasuryMin = CABINET_CANDIDATES.treasury.find((m) => m.name === campaign.cabinet.treasury);
  const foreignMin = CABINET_CANDIDATES.foreign.find((m) => m.name === campaign.cabinet.foreign);
  const interiorMin = CABINET_CANDIDATES.interior.find((m) => m.name === campaign.cabinet.interior);
  const intelMin = CABINET_CANDIDATES.intelligence.find((m) => m.name === campaign.cabinet.intelligence);

  const isGovernmentInExile = ownedCities.length === 0;
  const exileResistanceIncome = isGovernmentInExile ? 45 : 0;
  let treasuryDelta = Number(
    (
      grossRevenue +
      tradeIncome +
      exileResistanceIncome +
      (treasuryMin?.treasuryBonus ?? 0) -
      budgetCost -
      armyUpkeep -
      debtInterest
    ).toFixed(1)
  );
  let manpowerDelta = Math.round(450 + ownedCities.length * 42 + buildingManpower + pol.budgetDefense * 6);
  let techDelta = Number((2.1 + pol.budgetRnd * 0.09 + pol.budgetEducation * 0.04 + buildingTech).toFixed(2));
  let bureaucracyDelta = Number((2.4 + (interiorMin?.stabilityBonus ?? 0) * 0.6).toFixed(2));
  let diplomacyDelta = Number((1.6 + (foreignMin?.diplomacyBonus ?? 0) * 0.5).toFixed(2));
  let shadowPointsDelta = Number(
    (1.2 + (isGovernmentInExile ? 2.5 : 0) + (intelMin?.shadowBonus ?? 0) * 0.6 + buildingIntel).toFixed(1)
  );

  let stabilityDelta =
    pol.incomeTax > 32 ? -2 : pol.budgetHealth + pol.budgetEducation >= 45 ? 1 : 0;
  let shadowDelta = intelMin?.shadowBonus ?? 0;
  let intelDelta = 1 + (intelMin?.intelBonus ?? 0);
  let supportDelta = pol.incomeTax > 30 ? -2 : pol.vatTax < 15 ? 2 : 0;

  // Political Panel policy slots + research/production slots bonuses
  const pPol = campaign.politicalPolicies;
  if (pPol) {
    if (pPol.conscription === 'limited') manpowerDelta += 450;
    else if (pPol.conscription === 'extensive') {
      manpowerDelta += 1100;
      stabilityDelta -= 1;
    } else if (pPol.conscription === 'service_by_requirement') {
      manpowerDelta += 1900;
      treasuryDelta = Number((treasuryDelta - 25).toFixed(1));
    }

    if (pPol.tradeLaw === 'free_trade') {
      treasuryDelta = Number((treasuryDelta + 22).toFixed(1));
      techDelta = Number((techDelta + 1.2).toFixed(2));
    } else if (pPol.tradeLaw === 'export_focus') {
      treasuryDelta = Number((treasuryDelta + 34).toFixed(1));
      techDelta = Number((techDelta + 0.6).toFixed(2));
    } else if (pPol.tradeLaw === 'limited_exports') {
      treasuryDelta = Number((treasuryDelta + 14).toFixed(1));
      stabilityDelta += 1;
    } else if (pPol.tradeLaw === 'closed_economy') {
      treasuryDelta = Number((treasuryDelta - 12).toFixed(1));
      shadowDelta += 2;
    }

    if (pPol.economyLaw === 'civilian') {
      treasuryDelta = Number((treasuryDelta + 18).toFixed(1));
      supportDelta += 2;
    } else if (pPol.economyLaw === 'war_economy') {
      treasuryDelta = Number((treasuryDelta + 45).toFixed(1));
      stabilityDelta -= 2;
    }

    if (pPol.pressLaw === 'free_press') {
      diplomacyDelta = Number((diplomacyDelta + 0.8).toFixed(2));
      supportDelta += 2;
    } else if (pPol.pressLaw === 'state_guidance') {
      shadowDelta += 2;
      stabilityDelta += 1;
      supportDelta -= 2;
    }
  }

  for (const slotId of campaign.activeResearchSlots ?? []) {
    const slot = RESEARCH_PRODUCTION_SLOTS.find((s) => s.id === slotId);
    if (!slot) continue;
    techDelta = Number((techDelta + slot.techBonus).toFixed(2));
    treasuryDelta = Number((treasuryDelta + slot.treasuryBonus).toFixed(1));
    shadowPointsDelta = Number((shadowPointsDelta + slot.intelBonus).toFixed(1));
  }

  for (const lawId of campaign.activeLawIds) {
    const law = config.laws.find((l) => l.id === lawId);
    if (!law) continue;
    treasuryDelta = Number((treasuryDelta + law.monthlyTreasury).toFixed(1));
    stabilityDelta += law.monthlyStability;
    shadowDelta += law.monthlyShadow;
    intelDelta += law.monthlyIntel;
    supportDelta += law.monthlySupport;
    if (lawId === 'law_conscription') {
      manpowerDelta += 900;
    }
  }

  return {
    treasuryDelta,
    manpowerDelta,
    techDelta,
    bureaucracyDelta,
    diplomacyDelta,
    shadowPointsDelta,
    stabilityDelta,
    shadowDelta,
    intelDelta,
    supportDelta,
  };
}

/**
 * Endless Sandbox Rule: The campaign NEVER ends automatically regardless of Shadow Influence,
 * Stability, Treasury, Turn/Date, 100% World Conquest, or Government-in-Exile status.
 */
export function evaluateOutcome(
  _campaign: CampaignState,
  _config: GameBalanceConfig
): { outcome: 'ongoing' | 'victory' | 'defeat'; reason: string | null } {
  return { outcome: 'ongoing', reason: null };
}

export function pickNextCrisisEvent(
  campaign: CampaignState,
  events: CrisisEvent[],
  deterministicIndex?: number
): CrisisEvent | null {
  const eligible = events.filter(
    (ev) => ev.minTurn <= campaign.turn && !campaign.resolvedEventIds.includes(ev.id)
  );
  if (eligible.length === 0) return null;
  const idx =
    typeof deterministicIndex === 'number'
      ? Math.abs(deterministicIndex) % eligible.length
      : (campaign.turn * 7 + campaign.operationsCount * 3) % eligible.length;
  return eligible[idx];
}

/** Order an army to march from its current province to a target province */
export function orderArmyMove(
  campaign: CampaignState,
  armyId: string,
  targetProvinceId: string
): { next: CampaignState; ok: boolean; message: string } {
  const army = campaign.armies.find((a) => a.id === armyId);
  const targetProv = campaign.cities[targetProvinceId];
  if (!army || !targetProv) {
    return { next: campaign, ok: false, message: 'Birlik veya hedef eyalet bulunamadı.' };
  }
  if (army.countryId !== campaign.playerCountryId) {
    return { next: campaign, ok: false, message: 'Yalnızca kendi ordularınızı hareket ettirebilirsiniz.' };
  }
  if (army.provinceId === targetProvinceId) {
    return { next: campaign, ok: false, message: 'Birlik zaten bu eyalette konuşlu.' };
  }

  // Strict War Declaration Rule: peaceful border invasion is strictly forbidden!
  if (targetProv.countryId !== campaign.playerCountryId) {
    const rel = campaign.relations[targetProv.countryId];
    if (!rel || rel.status !== 'war') {
      const hostName = campaign.countries[targetProv.countryId]?.name ?? targetProv.countryId;
      return {
        next: campaign,
        ok: false,
        message: `${hostName} ile barış halindesiniz! Sınırı geçmek için önce Diplomasi menüsünden Casus Belli üretin veya resmi Savaş İlan edin.`,
      };
    }
  }

  const nextArmies = campaign.armies.map((a) =>
    a.id === armyId
      ? { ...a, targetProvinceId, marchProgress: 0.15 }
      : a
  );

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const isHostileTarget = targetProv.countryId !== campaign.playerCountryId;
  const msg = isHostileTarget
    ? `${army.name}, düşman bölgesi ${targetProv.name} yönüne taarruza geçti.`
    : `${army.name}, ${targetProv.name} yönüne harekete geçti.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: nextArmies,
      logs: [
        {
          id: `log-march-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: isHostileTarget ? 'Askeri Taarruz Emri' : 'Birlik İntikali',
          detail: msg,
          tone: isHostileTarget ? 'warning' : 'neutral',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Advance all marching armies by a progress delta and resolve arrivals / battles */
export function resolveMarchingArmies(
  campaign: CampaignState,
  config: GameBalanceConfig,
  stepDelta = 0.5
): CampaignState {
  let nextCities = { ...campaign.cities };
  let nextCountries = { ...campaign.countries };
  let nextArmies = campaign.armies.map((a) => ({ ...a }));
  let nextCommanders = (campaign.commanders ?? []).map((c) => ({ ...c }));
  let nextLogs = [...campaign.logs];
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);

  const removedIds = new Set<string>();

  const hasNearbyFriendlyAirbase = (countryId: string, lon: number, lat: number): boolean => {
    for (const c of Object.values(nextCities)) {
      if (c.countryId !== countryId) continue;
      if (!c.buildings?.includes('b_airbase_uav')) continue;
      if (Math.hypot(c.lon - lon, c.lat - lat) <= 6.5) return true;
    }
    return false;
  };

  for (const army of nextArmies) {
    if (removedIds.has(army.id) || !army.targetProvinceId) continue;

    // Speed modifies march step slightly
    const speedFactor = Math.max(0.85, Math.min(1.45, (army.speed ?? 60) / 60));
    army.marchProgress = Math.min(1, army.marchProgress + stepDelta * speedFactor);
    if (army.marchProgress < 1) continue;

    const targetId = army.targetProvinceId;
    const targetProv = nextCities[targetId];
    if (!targetProv) {
      army.targetProvinceId = null;
      army.marchProgress = 0;
      continue;
    }

    // Friendly arrival — preserve distinct hierarchy formations in same province
    if (targetProv.countryId === army.countryId) {
      army.provinceId = targetId;
      army.targetProvinceId = null;
      army.marchProgress = 0;
      army.entrenchment = 0;
      continue;
    }

    // Hostile province arrival — double-check formal war status (if peace signed mid-march, halt cleanly)
    if (army.countryId === campaign.playerCountryId) {
      const hostRel = campaign.relations[targetProv.countryId];
      if (!hostRel || hostRel.status !== 'war') {
        army.targetProvinceId = null;
        army.marchProgress = 0;
        continue;
      }
    }

    // Run tactical combat with entrenchment, high alert, CAS airbases, battle plan bonus, and commander traits!
    const defenders = nextArmies.filter(
      (other) =>
        !removedIds.has(other.id) &&
        other.countryId === targetProv.countryId &&
        other.provinceId === targetId
    );
    const defenderTotalStrength = defenders.reduce((s, d) => s + d.strength, 0);
    const avgDefenderEntrenchment =
      defenders.length > 0
        ? defenders.reduce((s, d) => s + (d.entrenchment ?? 0), 0) / defenders.length
        : 0;

    const terrainMult = getTerrainDefenseBonus(targetProv.terrain);
    const buildingDefense = (targetProv.buildings ?? []).reduce((sum, bId) => {
      const b = config.buildings?.find((x) => x.id === bId);
      return sum + (b?.defenseBonus ?? 0);
    }, 0);

    // Check active battle plan planning bonus for this army or its parent chain
    const matchingPlan = (campaign.battlePlans ?? []).find(
      (p) =>
        p.active &&
        (p.armyId === army.id || p.armyId === army.parentId) &&
        p.targetProvinceIds.includes(targetId)
    );
    const planBonusMult = matchingPlan ? 1 + (matchingPlan.planningBonus ?? 0) / 100 : 1.0;

    const atkCmd = army.commanderId
      ? nextCommanders.find((c) => c.id === army.commanderId)
      : undefined;
    const casMult = hasNearbyFriendlyAirbase(army.countryId, targetProv.lon, targetProv.lat)
      ? atkCmd?.traitId === 'uav_joint_ops'
        ? 1.24
        : 1.18
      : 1.0;
    const alertMult = army.order === 'high_alert' ? 1.15 : 1.0;
    const supplyMult = (army.supply ?? 90) < 30 ? 0.72 : 1.0;
    const moraleMult = 0.75 + ((army.morale ?? 85) / 100) * 0.35;

    const attackPower =
      army.strength *
      (1 + (campaign.militaryTechLevel - 1) * 0.12) *
      (army.unitType === 'armor' ? 1.15 : 1.0) *
      planBonusMult *
      casMult *
      alertMult *
      supplyMult *
      moraleMult;

    const defensePower =
      (defenderTotalStrength + 6 + buildingDefense * 2.6) *
      terrainMult *
      (1 + avgDefenderEntrenchment / 100);

    if (attackPower >= defensePower) {
      // Attacker wins and captures the province!
      const lossRatio = Math.min(0.6, defensePower / (attackPower * 1.5));
      const losses = Math.max(1, Math.round(army.strength * lossRatio));
      army.strength = Math.max(2, army.strength - losses);
      army.personnel = Math.max(
        500,
        Math.round((army.personnel ?? 4000) * Math.max(0.42, 1 - lossRatio * 0.85))
      );
      army.experience = Math.min(100, (army.experience ?? 20) + 12);
      army.entrenchment = 0;
      army.provinceId = targetId;
      army.targetProvinceId = null;
      army.marchProgress = 0;

      // Grant combat XP to victorious commander
      if (atkCmd) {
        atkCmd.xp += 28;
      }

      for (const def of defenders) {
        removedIds.add(def.id);
      }

      const prevOwnerName = nextCountries[targetProv.countryId]?.name ?? targetProv.countryId;
      nextCities[targetId] = {
        ...targetProv,
        countryId: army.countryId,
        isCapital: false,
        revoltRisk: Math.min(40, targetProv.revoltRisk + 12),
      };

      const attackerCountry = nextCountries[army.countryId];
      if (attackerCountry) {
        nextCountries[army.countryId] = {
          ...attackerCountry,
          prestige: attackerCountry.prestige + 3,
        };
      }

      nextLogs = [
        {
          id: `log-win-${Date.now()}-${targetId}`,
          turn: campaign.turn,
          dateLabel,
          title: `${targetProv.name} Ele Geçirildi`,
          detail: `${army.name}, ${prevOwnerName} savunmasını kırdı (${losses} güç kaybı${casMult > 1 ? ' · SİHA CAS' : ''}${matchingPlan ? ' · Plan Bonusu' : ''}).`,
          tone: 'positive',
        },
        ...nextLogs.slice(0, 29),
      ];
    } else {
      // Defender holds; attacker retreats with casualties
      const atkLosses = Math.max(2, Math.round(army.strength * 0.4));
      army.strength = Math.max(1, army.strength - atkLosses);
      army.personnel = Math.max(400, Math.round((army.personnel ?? 4000) * 0.65));
      army.morale = Math.max(20, (army.morale ?? 80) - 14);
      army.targetProvinceId = null;
      army.marchProgress = 0;

      if (atkCmd) {
        atkCmd.xp += 10;
      }

      for (const def of defenders) {
        def.strength = Math.max(2, Math.round(def.strength * 0.74));
        def.personnel = Math.max(400, Math.round((def.personnel ?? 4000) * 0.78));
      }

      nextLogs = [
        {
          id: `log-defeat-${Date.now()}-${targetId}`,
          turn: campaign.turn,
          dateLabel,
          title: `${targetProv.name} Taarruzu Püskürtüldü`,
          detail: `${army.name} ağır savunma karşısında geri çekildi (${atkLosses} güç kaybı).`,
          tone: 'critical',
        },
        ...nextLogs.slice(0, 29),
      ];
    }
  }

  return {
    ...campaign,
    cities: nextCities,
    countries: nextCountries,
    armies: nextArmies.filter((a) => !removedIds.has(a.id)),
    commanders: nextCommanders,
    logs: nextLogs,
  };
}

/**
 * Processes tactical orders (Border Patrol, Entrenchment, High Alert, Rest & Resupply),
 * Supply Hub coverage / attrition, Commander XP, and HOI4 Battle Plan planning bonus accumulation.
 */
export function processMilitarySimulationTick(
  campaign: CampaignState,
  daysToAdvance: number
): CampaignState {
  const scale = daysToAdvance >= 15 ? 1.0 : 0.35;
  const nextCities = { ...campaign.cities };
  const nextCommanders = (campaign.commanders ?? []).map((c) => ({ ...c }));
  let securityBoost = 0;
  let highAlertGoldCost = 0;

  // Locate player Supply Hubs / Ports / Capitals for regional logistics coverage
  const playerSupplySources = Object.values(nextCities).filter(
    (c) =>
      c.countryId === campaign.playerCountryId &&
      (c.isCapital ||
        c.buildings?.includes('b_supply_hub') ||
        c.buildings?.includes('b_port'))
  );

  const hasSupplyCoverage = (prov: typeof nextCities[string] | undefined, countryId: string): boolean => {
    if (!prov) return true;
    if (countryId !== campaign.playerCountryId) return true;
    if (
      prov.isCapital ||
      prov.buildings?.includes('b_supply_hub') ||
      prov.buildings?.includes('b_port')
    ) {
      return true;
    }
    return playerSupplySources.some(
      (hub) => Math.hypot(hub.lon - prov.lon, hub.lat - prov.lat) <= 4.6
    );
  };

  const nextArmies = campaign.armies.map((army) => {
    if (army.countryId !== campaign.playerCountryId) return army;
    const next = { ...army };
    const prov = nextCities[army.provinceId];
    const cmd = next.commanderId
      ? nextCommanders.find((c) => c.id === next.commanderId)
      : undefined;

    const supplied = hasSupplyCoverage(prov, army.countryId);
    const heavyUnit = army.echelon === 'army' || army.echelon === 'corps';

    // 1. Supply Hub Logistics & Attrition
    if (supplied) {
      next.supply = Math.min(100, Math.round((next.supply ?? 90) + 12 * scale));
    } else {
      const drain = (heavyUnit ? 9 : 4) * scale * (cmd?.traitId === 'logistics_genius' ? 0.7 : 1);
      next.supply = Math.max(10, Math.round((next.supply ?? 90) - drain));
      if (next.supply < 25) {
        // Attrition from poor logistics
        next.personnel = Math.max(
          Math.round((next.maxPersonnel ?? 4000) * 0.4),
          Math.round((next.personnel ?? 4000) * (1 - 0.035 * scale))
        );
        next.morale = Math.max(25, Math.round((next.morale ?? 80) - 5 * scale));
      }
    }

    // 2. Tactical Orders (Peacetime & Wartime)
    if (!next.targetProvinceId) {
      switch (next.order) {
        case 'border_patrol': {
          // Peacetime & wartime border security: drops revoltRisk, boosts national internalSecurity & commander XP
          const traitMult = cmd?.traitId === 'border_security' ? 1.25 : 1.0;
          if (prov) {
            nextCities[prov.id] = {
              ...prov,
              revoltRisk: Math.max(0, Math.round(prov.revoltRisk - 3 * scale * traitMult)),
              stability: Math.min(100, Math.round(prov.stability + 1.5 * scale)),
            };
          }
          securityBoost += 1.2 * scale * traitMult;
          if (cmd) cmd.xp += Math.round(5 * scale);
          break;
        }
        case 'entrench': {
          const engBonus = (next.composition?.logistics_co ?? 0) * 1.5;
          next.entrenchment = Math.min(
            40,
            Math.round((next.entrenchment ?? 0) + (6 + engBonus) * scale)
          );
          if (cmd) cmd.xp += Math.round(2 * scale);
          break;
        }
        case 'high_alert': {
          next.morale = Math.min(100, Math.round((next.morale ?? 85) + 4 * scale));
          highAlertGoldCost += Math.round(4 * scale);
          if (cmd) cmd.xp += Math.round(3 * scale);
          break;
        }
        case 'rest_resupply': {
          const maxP = next.maxPersonnel ?? 4000;
          next.personnel = Math.min(maxP, Math.round((next.personnel ?? maxP) + maxP * 0.14 * scale));
          next.morale = Math.min(100, Math.round((next.morale ?? 80) + 12 * scale));
          next.supply = Math.min(100, Math.round((next.supply ?? 80) + 20 * scale));
          // Recover strength smoothly toward full template rating
          const fullStats = computeCompositionStats(next.echelon, next.composition, cmd);
          const ratio = next.personnel / Math.max(1, fullStats.maxPersonnel);
          next.strength = Math.max(next.strength, Math.round(fullStats.strength * ratio));
          break;
        }
        default:
          break;
      }
    }

    return next;
  });

  // 3. Accumulate HOI4 Battle Plan Planning Bonus (0..30%)
  const nextPlans = (campaign.battlePlans ?? []).map((plan) => {
    if (plan.frontlineProvinceIds.length === 0 || plan.targetProvinceIds.length === 0) {
      return plan;
    }
    return {
      ...plan,
      planningBonus: Math.min(30, Math.round(plan.planningBonus + 7 * scale)),
    };
  });

  const prevIndices = campaign.nationalIndices ?? {
    unemployment: 8.8,
    polarization: 56,
    internalSecurity: 76,
  };
  const nextIndices = {
    ...prevIndices,
    internalSecurity: clampStat(prevIndices.internalSecurity + Math.round(securityBoost), 5, 100),
  };

  const player = campaign.countries[campaign.playerCountryId];
  const nextCountries =
    player && highAlertGoldCost > 0
      ? {
          ...campaign.countries,
          [campaign.playerCountryId]: {
            ...player,
            treasury: Math.round(player.treasury - highAlertGoldCost),
          },
        }
      : campaign.countries;

  return {
    ...campaign,
    cities: nextCities,
    countries: nextCountries,
    armies: nextArmies,
    commanders: nextCommanders,
    battlePlans: nextPlans,
    nationalIndices: nextIndices,
  };
}

/** Advance simulation by 5 days (used by real-time play speed) or full month (manual turn) */
export function advanceSimulationStep(
  campaign: CampaignState,
  events: CrisisEvent[],
  config: GameBalanceConfig,
  daysToAdvance = 30,
  deterministicEventIdx?: number
): CampaignState {
  // Zero-lag architecture: tick lightweight Modern Age 2 expedition transit & returning timers
  const expStep = advanceWarfareExpeditions(campaign, daysToAdvance);
  const working = expStep.next;

  let nextDay = working.day + daysToAdvance;
  let nextMonth = working.month;
  let nextYear = working.year;
  let crossedMonth = false;

  while (nextDay > 30) {
    nextDay -= 30;
    nextMonth += 1;
    crossedMonth = true;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  }

  if (!crossedMonth) {
    return {
      ...working,
      day: nextDay,
      month: nextMonth,
      year: nextYear,
    };
  }

  const player = working.countries[working.playerCountryId];
  if (!player) return working;

  const nextTurn = working.turn + 1;
  const dateLabel = formatTurnDate(nextYear, nextMonth, nextDay);
  const proj = calculateMonthlyProjection(working, config);

  // Update inflation gently from interest rate
  const inflationDelta = working.economyPolicy.interestRate >= 35 ? -0.6 : 0.7;
  const nextInflation = Math.max(1.5, Number((working.economyPolicy.inflation + inflationDelta).toFixed(1)));

  // Advance National Focus progress smoothly
  let nextFocusId = working.activeFocusId;
  let nextFocusProgress = working.focusProgress;
  let focusLog: OperationLogEntry | null = null;
  let bonusTreasury = 0;
  let bonusTech = 0;
  let bonusStability = 0;
  let bonusShadow = 0;
  let bonusManpower = 0;

  if (nextFocusId) {
    nextFocusProgress = Math.min(100, nextFocusProgress + 34);
    if (nextFocusProgress >= 100) {
      const focusDef = NATIONAL_FOCUSES.find((f) => f.id === nextFocusId);
      if (focusDef) {
        bonusTreasury = focusDef.treasuryReward ?? 0;
        bonusTech = focusDef.techReward ?? 0;
        bonusStability = focusDef.stabilityReward ?? 0;
        bonusShadow = focusDef.shadowReward ?? 0;
        bonusManpower = focusDef.manpowerReward ?? 0;
        focusLog = {
          id: `log-focus-${nextTurn}`,
          turn: nextTurn,
          dateLabel,
          title: `Ulusal Odak Tamamlandı: ${focusDef.name}`,
          detail: focusDef.rewardLabel,
          tone: 'positive',
        };
      }
      nextFocusId = null;
      nextFocusProgress = 0;
    }
  }

  const updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury + proj.treasuryDelta + bonusTreasury),
    manpower: Math.max(0, Math.round(player.manpower + proj.manpowerDelta + bonusManpower)),
    techPoints: Number((player.techPoints + proj.techDelta + bonusTech).toFixed(1)),
    bureaucracy: Math.round(player.bureaucracy + proj.bureaucracyDelta),
    diplomacyPoints: Number((player.diplomacyPoints + proj.diplomacyDelta).toFixed(1)),
    shadowPoints: Math.round(player.shadowPoints + proj.shadowPointsDelta),
    stability: clampStat(player.stability + proj.stabilityDelta + bonusStability),
    shadowInfluence: clampStat(player.shadowInfluence + proj.shadowDelta + bonusShadow),
    intelNetwork: clampStat(player.intelNetwork + proj.intelDelta),
    publicSupport: clampStat(player.publicSupport + proj.supportDelta),
  };

  // Queue incoming crisis event into non-intrusive top-bar notification inbox (NEVER auto-popup!)
  const alreadyQueued = new Set([
    ...working.resolvedEventIds,
    ...(working.pendingEvents ?? []).map((e) => e.id),
    ...(working.activeEvent ? [working.activeEvent.id] : []),
  ]);
  const incomingEvent = pickNextCrisisEvent(
    { ...working, turn: nextTurn, resolvedEventIds: Array.from(alreadyQueued) },
    events,
    deterministicEventIdx
  );
  const nextPendingEvents =
    incomingEvent && (working.pendingEvents?.length ?? 0) < 4
      ? [...(working.pendingEvents ?? []), incomingEvent]
      : working.pendingEvents ?? [];

  const baseLogs: OperationLogEntry[] = [
    ...(focusLog ? [focusLog] : []),
    {
      id: `log-turn-${nextTurn}`,
      turn: nextTurn,
      dateLabel,
      title: `Aylık Bütçe Raporu (Tur ${nextTurn})`,
      detail: `Hazine ${proj.treasuryDelta >= 0 ? '+' : ''}${proj.treasuryDelta}, İnsan Gücü +${proj.manpowerDelta}, Teknoloji +${proj.techDelta}.`,
      tone: proj.treasuryDelta >= 0 ? 'neutral' : 'warning',
    },
    ...working.logs.slice(0, 28),
  ];

  const nextState: CampaignState = {
    ...working,
    turn: nextTurn,
    year: nextYear,
    month: nextMonth,
    day: nextDay,
    activeFocusId: nextFocusId,
    focusProgress: nextFocusProgress,
    pendingEvents: nextPendingEvents,
    economyPolicy: {
      ...working.economyPolicy,
      inflation: nextInflation,
    },
    countries: {
      ...working.countries,
      [working.playerCountryId]: updatedPlayer,
    },
    lastOutcomeText: null,
    logs: baseLogs,
  };

  const intelUpdatedState = processIntelligenceSimulationTick(nextState);

  return {
    ...intelUpdatedState,
    outcome: 'ongoing',
    outcomeReason: null,
  };
}

/** Backwards-compatible monthly turn advance helper */
export function advanceTurn(
  campaign: CampaignState,
  events: CrisisEvent[],
  config: GameBalanceConfig,
  deterministicEventIdx?: number
): CampaignState {
  return advanceSimulationStep(campaign, events, config, 30, deterministicEventIdx);
}

export function constructBuildingInProvince(
  campaign: CampaignState,
  provinceId: string,
  building: BuildingDef
): { next: CampaignState; ok: boolean; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const province = campaign.cities[provinceId];
  if (!player || !province) return { next: campaign, ok: false, message: 'Bölge bulunamadı.' };
  if (province.countryId !== campaign.playerCountryId) {
    return { next: campaign, ok: false, message: 'Yalnızca kendi eyaletlerinizde bina inşa edebilirsiniz.' };
  }
  const currentBuildings = province.buildings ?? [];
  if (currentBuildings.length >= province.maxSlots) {
    return { next: campaign, ok: false, message: 'Bu eyaletteki tüm bina slotları dolu.' };
  }
  if (player.treasury < building.cost) {
    return { next: campaign, ok: false, message: `Yetersiz hazine (Gerekli: ${building.cost}).` };
  }

  const nextProvince = {
    ...province,
    buildings: [...currentBuildings, building.id],
    development: province.development + 1,
    taxRate: Number((province.taxRate + building.taxBonus).toFixed(2)),
    revoltRisk: Math.max(0, province.revoltRisk - (building.id === 'b_intel_center' ? 3 : 0)),
  };

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${province.name} eyaletinde "${building.name}" inşa edildi.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - building.cost),
        },
      },
      cities: {
        ...campaign.cities,
        [provinceId]: nextProvince,
      },
      logs: [
        {
          id: `log-bld-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'İnşaat Tamamlandı',
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

export function recruitArmyUnit(
  campaign: CampaignState,
  provinceId: string,
  unitType: UnitTypeDef
): { next: CampaignState; ok: boolean; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const province = campaign.cities[provinceId];
  if (!player || !province || province.countryId !== campaign.playerCountryId) {
    return { next: campaign, ok: false, message: 'Geçerli bir kendi eyaletinizi seçin.' };
  }
  if (player.treasury < unitType.costGold) {
    return { next: campaign, ok: false, message: `Yetersiz hazine (Gerekli: ${unitType.costGold}).` };
  }
  if (player.manpower < unitType.costManpower) {
    return { next: campaign, ok: false, message: `Yetersiz insan gücü (Gerekli: ${unitType.costManpower}).` };
  }

  const existing = campaign.armies.find(
    (a) =>
      a.countryId === campaign.playerCountryId &&
      a.provinceId === provinceId &&
      !a.targetProvinceId
  );

  const defaultComp: UnitComposition = {
    infantry_bn: unitType.id === 'armor' ? 1 : 3,
    tank_bn: unitType.id === 'armor' ? 3 : 0,
    artillery_bn: 1,
    uav_co: unitType.id === 'air' || unitType.id === 'cyber' ? 2 : 1,
    aa_bn: 1,
    logistics_co: 1,
  };
  const hasBarracks = Boolean(province.buildings?.includes('b_barracks_training'));
  const derived = computeCompositionStats('brigade', defaultComp, null);

  const nextArmies = existing
    ? campaign.armies.map((a) =>
        a.id === existing.id
          ? {
              ...a,
              strength: a.strength + unitType.power,
              personnel: a.personnel + unitType.costManpower,
              maxPersonnel: Math.max(a.maxPersonnel, a.personnel + unitType.costManpower),
            }
          : a
      )
    : [
        ...campaign.armies,
        {
          id: `army-${campaign.playerCountryId}-${Date.now()}`,
          countryId: campaign.playerCountryId,
          provinceId,
          name: `${province.name} ${unitType.name}`,
          echelon: 'brigade' as ArmyEchelon,
          parentId: null,
          brigadeSubtype: unitType.id === 'armor' ? ('armored' as const) : ('mechanized' as const),
          commanderId: null,
          commanderName: 'Komutan Atanmamış',
          personnel: derived.maxPersonnel,
          maxPersonnel: derived.maxPersonnel,
          strength: Math.max(unitType.power, derived.strength),
          firepower: derived.firepower,
          armor: derived.armor,
          speed: derived.speed,
          supplyUse: derived.supplyUse,
          morale: hasBarracks ? 94 : 84,
          supply: 96,
          entrenchment: 0,
          experience: hasBarracks ? 35 : 15,
          order: 'idle' as ArmyOrderType,
          composition: defaultComp,
          unitType: unitType.id,
          targetProvinceId: null,
          marchProgress: 0,
        },
      ];

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${province.name} bölgesinde ${unitType.name} (+${unitType.power}) konuşlandırıldı.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: nextArmies,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - unitType.costGold),
          manpower: Math.max(0, player.manpower - unitType.costManpower),
          militaryPower: clampStat(player.militaryPower + 2),
        },
      },
      logs: [
        {
          id: `log-rec-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'Yeni Birlik Konuşlandı',
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

export function applyDiplomaticAction(
  campaign: CampaignState,
  targetCountryId: string,
  action: DiplomaticActionType
): { next: CampaignState; ok: boolean; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const currentRel = campaign.relations[targetCountryId];
  if (!player || !target || !currentRel) {
    return { next: campaign, ok: false, message: 'Hedef ülke bulunamadı.' };
  }

  if (action === 'fabricate_cb') {
    if (currentRel.status === 'war') {
      return { next: campaign, ok: false, message: `${target.name} ile zaten savaş halindesiniz.` };
    }
    if (currentRel.casusBelli) {
      return { next: campaign, ok: false, message: `${target.name} için zaten aktif bir Casus Belli mevcut.` };
    }
  }
  if (action === 'war' && currentRel.status === 'war') {
    return { next: campaign, ok: false, message: `${target.name} ile zaten savaş halindesiniz.` };
  }

  if (action === 'establish_intel') {
    const intelCostGold = 65;
    if (player.treasury < intelCostGold) {
      return {
        next: campaign,
        ok: false,
        message: `Yetersiz hazine. İstihbarat ağı kurmak için ${intelCostGold} Altın gerekli.`,
      };
    }
    const prevNet = currentRel.intelNetworkLevel ?? 0;
    if (prevNet >= 100) {
      return {
        next: campaign,
        ok: false,
        message: `${target.name} içinde istihbarat ağınız zaten maksimum (%100) seviyede.`,
      };
    }
    const nextNet = Math.min(100, prevNet + 25);
    const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
    const msg = `${target.name} içinde gizli istihbarat ağı genişletildi (%${nextNet} kapsama).`;
    const prevIntel = campaign.intelligence;
    const prevTargetNet = prevIntel?.networks?.[targetCountryId];
    return {
      ok: true,
      message: msg,
      next: {
        ...campaign,
        countries: {
          ...campaign.countries,
          [campaign.playerCountryId]: {
            ...player,
            treasury: Math.round(player.treasury - intelCostGold),
            intelNetwork: clampStat(player.intelNetwork + 3),
          },
        },
        relations: {
          ...campaign.relations,
          [targetCountryId]: {
            ...currentRel,
            intelNetworkLevel: nextNet,
          },
        },
        intelligence: prevIntel
          ? {
              ...prevIntel,
              networks: {
                ...prevIntel.networks,
                [targetCountryId]: {
                  countryId: targetCountryId,
                  infiltration: nextNet,
                  assignedAgents: prevTargetNet?.assignedAgents ?? 0,
                  activeMediaCampaign: prevTargetNet?.activeMediaCampaign ?? false,
                  doubleAgentBonus: prevTargetNet?.doubleAgentBonus ?? 0,
                  puppetAligned: prevTargetNet?.puppetAligned,
                  lastScandalTurn: prevTargetNet?.lastScandalTurn,
                },
              },
            }
          : prevIntel,
        logs: [
          {
            id: `log-intel-${Date.now()}`,
            turn: campaign.turn,
            dateLabel,
            title: `İstihbarat Ağı · ${target.name}`,
            detail: msg,
            tone: 'positive',
          },
          ...campaign.logs.slice(0, 29),
        ],
      },
    };
  }

  const hasCb = Boolean(currentRel.casusBelli);
  const diploCost =
    action === 'improve_relations'
      ? 3
      : action === 'war'
        ? hasCb
          ? 4
          : 10
        : 8;
  if (player.diplomacyPoints < diploCost) {
    return { next: campaign, ok: false, message: `Yetersiz diplomasi puanı (Gerekli: ${diploCost}).` };
  }

  let nextStatus: DiplomaticStatus = currentRel.status;
  let nextCasusBelli = Boolean(currentRel.casusBelli);
  let nextCasusBelliReason = currentRel.casusBelliReason;
  let scoreDelta = 0;
  let stabilityDelta = 0;
  let msg = '';

  switch (action) {
    case 'improve_relations':
      scoreDelta = 14;
      msg = `${target.name} başkentine özel diplomatik heyet gönderildi (İlişki +14).`;
      break;
    case 'trade':
      nextStatus = 'trade';
      scoreDelta = 15;
      msg = `${target.name} ile kapsamlı ticaret ve enerji anlaşması imzalandı.`;
      break;
    case 'non_aggression':
      nextStatus = 'non_aggression';
      scoreDelta = 12;
      msg = `${target.name} ile saldırmazlık paktı yürürlüğe girdi.`;
      break;
    case 'alliance':
      nextStatus = 'alliance';
      nextCasusBelli = false;
      nextCasusBelliReason = undefined;
      scoreDelta = 28;
      msg = `${target.name} ile stratejik askeri ittifak kuruldu.`;
      break;
    case 'embargo':
      nextStatus = 'embargo';
      scoreDelta = -25;
      msg = `${target.name} için ekonomik ambargo devreye alındı.`;
      break;
    case 'fabricate_cb':
      nextCasusBelli = true;
      nextCasusBelliReason = 'Sınır ve Egemenlik İhlali İddiası';
      scoreDelta = -18;
      msg = `${target.name} için resmi Savaş Gerekçesi (Casus Belli) oluşturuldu. Artık savaş ilan edebilirsiniz.`;
      break;
    case 'war':
      nextStatus = 'war';
      nextCasusBelli = false;
      nextCasusBelliReason = undefined;
      scoreDelta = -70;
      stabilityDelta = hasCb ? 0 : -4;
      msg = hasCb
        ? `${target.name} devletine Casus Belli gerekçesiyle resmi Savaş İlan edildi! Birlikler artık sınırı geçebilir.`
        : `${target.name} devletine gerekçesiz Savaş İlan edildi (İstikrar -4)! Birlikler artık sınırı geçebilir.`;
      break;
    case 'peace':
      nextStatus = 'neutral';
      nextCasusBelli = false;
      nextCasusBelliReason = undefined;
      scoreDelta = 20;
      msg = `${target.name} ile ateşkes ve barış antlaşması imzalandı.`;
      break;
  }

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          diplomacyPoints: Number((player.diplomacyPoints - diploCost).toFixed(1)),
          stability: clampStat(player.stability + stabilityDelta),
          prestige: player.prestige + (action === 'alliance' ? 2 : 0),
        },
      },
      relations: {
        ...campaign.relations,
        [targetCountryId]: {
          countryId: targetCountryId,
          score: clampStat(currentRel.score + scoreDelta, -100, 100),
          status: nextStatus,
          casusBelli: nextCasusBelli,
          casusBelliReason: nextCasusBelliReason,
          enemyCasusBelliAgainstPlayer: currentRel.enemyCasusBelliAgainstPlayer,
          enemyCasusBelliReason: currentRel.enemyCasusBelliReason,
          intelNetworkLevel: currentRel.intelNetworkLevel ?? 0,
        },
      },
      logs: [
        {
          id: `log-dip-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Diplomasi · ${target.name}`,
          detail: msg,
          tone: action === 'war' || action === 'embargo' || action === 'fabricate_cb' ? 'warning' : 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

export function updateEconomyPolicy(
  campaign: CampaignState,
  patch: Partial<EconomyPolicy>
): CampaignState {
  const nextPolicy = { ...campaign.economyPolicy, ...patch };
  // Dynamically reflect tax pressure on social groups
  const taxBurden = nextPolicy.incomeTax + nextPolicy.vatTax - 40;
  const socialGroups: SocialGroupsSupport = {
    ...campaign.socialGroups,
    workers: clampStat(60 - taxBurden + Math.round(nextPolicy.budgetHealth * 0.25)),
    capital: clampStat(72 - Math.round(nextPolicy.corporateTax * 0.65) + Math.round(nextPolicy.budgetInfrastructure * 0.2)),
    youth: clampStat(52 - Math.round(nextPolicy.vatTax * 0.4) + Math.round(nextPolicy.budgetEducation * 0.4)),
  };

  return {
    ...campaign,
    economyPolicy: nextPolicy,
    socialGroups,
  };
}

export function updateCabinetMember(
  campaign: CampaignState,
  role: keyof CabinetState,
  memberName: string
): CampaignState {
  return {
    ...campaign,
    cabinet: {
      ...campaign.cabinet,
      [role]: memberName,
    },
  };
}

export function applyEventChoice(
  campaign: CampaignState,
  choice: EventChoice,
  config: GameBalanceConfig
): CampaignState {
  const player = campaign.countries[campaign.playerCountryId];
  const activeEvent = campaign.activeEvent;
  if (!player || !activeEvent) return campaign;

  const ef = choice.effects;
  const updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury + ef.treasuryDelta * 4),
    stability: clampStat(player.stability + ef.stabilityDelta),
    shadowInfluence: clampStat(player.shadowInfluence + ef.shadowInfluenceDelta),
    intelNetwork: clampStat(player.intelNetwork + ef.intelDelta),
    publicSupport: clampStat(player.publicSupport + ef.publicSupportDelta),
    militaryPower: clampStat(player.militaryPower + ef.militaryDelta),
  };

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const nextState: CampaignState = {
    ...campaign,
    countries: {
      ...campaign.countries,
      [campaign.playerCountryId]: updatedPlayer,
    },
    resolvedEventIds: [...campaign.resolvedEventIds, activeEvent.id],
    pendingEvents: (campaign.pendingEvents ?? []).filter((e) => e.id !== activeEvent.id),
    activeEvent: null,
    lastOutcomeText: choice.outcomeText,
    logs: [
      {
        id: `log-evt-${activeEvent.id}-${campaign.turn}`,
        turn: campaign.turn,
        dateLabel,
        title: activeEvent.title,
        detail: `${choice.label} — ${choice.outcomeText}`,
        tone: ef.stabilityDelta < -3 ? 'warning' : 'positive',
      },
      ...campaign.logs.slice(0, 29),
    ],
  };

  return {
    ...nextState,
    outcome: 'ongoing',
    outcomeReason: null,
  };
}

export function executeCovertOperation(
  campaign: CampaignState,
  operation: CovertOperationDef,
  target: { type: 'country' | 'city'; id: string },
  config: GameBalanceConfig
): { next: CampaignState; ok: boolean; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return { next: campaign, ok: false, message: 'Ülke bulunamadı.' };

  if (player.treasury < operation.costTreasury) {
    return {
      next: campaign,
      ok: false,
      message: `Yetersiz hazine. Gerekli: ${operation.costTreasury}.`,
    };
  }
  if (player.intelNetwork < operation.costIntel) {
    return {
      next: campaign,
      ok: false,
      message: `Yetersiz istihbarat kapasitesi. Gerekli: %${operation.costIntel}.`,
    };
  }

  const nextCountries = { ...campaign.countries };
  const nextCities = { ...campaign.cities };
  let targetName = '';

  const updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury - operation.costTreasury + (operation.treasuryReward ?? 0)),
    intelNetwork: clampStat(player.intelNetwork - operation.costIntel + operation.playerIntelDelta),
    shadowInfluence: clampStat(player.shadowInfluence + operation.playerShadowDelta),
    shadowPoints: Math.max(0, player.shadowPoints + 2),
    stability: clampStat(player.stability + operation.playerStabilityDelta),
  };
  nextCountries[campaign.playerCountryId] = updatedPlayer;

  if (target.type === 'city' && nextCities[target.id]) {
    const targetCity = nextCities[target.id];
    targetName = targetCity.name;
    nextCities[target.id] = {
      ...targetCity,
      shadowCell: clampStat(targetCity.shadowCell + operation.targetShadowDelta),
      stability: clampStat(targetCity.stability + operation.targetStabilityDelta),
    };
    const host = nextCountries[targetCity.countryId];
    if (host && host.id !== campaign.playerCountryId) {
      nextCountries[host.id] = {
        ...host,
        shadowInfluence: clampStat(host.shadowInfluence + Math.round(operation.targetShadowDelta * 0.4)),
        stability: clampStat(host.stability + Math.round(operation.targetStabilityDelta * 0.5)),
      };
    }
  } else if (target.type === 'country' && nextCountries[target.id]) {
    const targetCountry = nextCountries[target.id];
    targetName = targetCountry.name;
    if (targetCountry.id === campaign.playerCountryId) {
      nextCountries[targetCountry.id] = {
        ...updatedPlayer,
        shadowInfluence: clampStat(updatedPlayer.shadowInfluence + Math.round(operation.targetShadowDelta * 0.5)),
        stability: clampStat(updatedPlayer.stability + Math.round(operation.targetStabilityDelta * 0.5)),
      };
    } else {
      nextCountries[targetCountry.id] = {
        ...targetCountry,
        shadowInfluence: clampStat(targetCountry.shadowInfluence + operation.targetShadowDelta),
        stability: clampStat(targetCountry.stability + operation.targetStabilityDelta),
      };
    }
  } else {
    return { next: campaign, ok: false, message: 'Hedef bölge bulunamadı.' };
  }

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const message = `${targetName} üzerinde "${operation.name}" başarıyla yürütüldü.`;

  const nextState: CampaignState = {
    ...campaign,
    countries: nextCountries,
    cities: nextCities,
    operationsCount: campaign.operationsCount + 1,
    logs: [
      {
        id: `log-op-${Date.now()}-${campaign.operationsCount}`,
        turn: campaign.turn,
        dateLabel,
        title: operation.name,
        detail: message,
        tone: 'positive',
      },
      ...campaign.logs.slice(0, 29),
    ],
  };

  return {
    next: {
      ...nextState,
      outcome: 'ongoing',
      outcomeReason: null,
    },
    ok: true,
    message,
  };
}

export function toggleLaw(campaign: CampaignState, lawId: string): CampaignState {
  const exists = campaign.activeLawIds.includes(lawId);
  const activeLawIds = exists
    ? campaign.activeLawIds.filter((id) => id !== lawId)
    : [...campaign.activeLawIds, lawId];

  // Adjust social group approvals dynamically based on active laws
  const hasPress = activeLawIds.includes('law_press_control');
  const hasOhal = activeLawIds.includes('law_ohal');
  const hasMigration = activeLawIds.includes('law_migration_strict');
  const hasSocial = activeLawIds.includes('law_social_media');

  const socialGroups: SocialGroupsSupport = {
    ...campaign.socialGroups,
    youth: clampStat(56 - (hasSocial ? 12 : 0) - (hasOhal ? 8 : 0)),
    seculars: clampStat(52 - (hasPress ? 10 : 0) - (hasOhal ? 10 : 0)),
    conservatives: clampStat(66 + (hasMigration ? 8 : 0) - (hasOhal ? 3 : 0)),
  };

  return {
    ...campaign,
    activeLawIds,
    socialGroups,
  };
}

export function setNationalFocus(campaign: CampaignState, focusId: string): CampaignState {
  return {
    ...campaign,
    activeFocusId: focusId,
    focusProgress: 12,
  };
}

export function updatePoliticalPolicy<K extends keyof PoliticalPolicies>(
  campaign: CampaignState,
  key: K,
  value: PoliticalPolicies[K]
): CampaignState {
  return {
    ...campaign,
    politicalPolicies: {
      ...campaign.politicalPolicies,
      [key]: value,
    },
  };
}

export function toggleResearchSlot(
  campaign: CampaignState,
  slotId: string
): { next: CampaignState; ok: boolean; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const def = RESEARCH_PRODUCTION_SLOTS.find((s) => s.id === slotId);
  if (!player || !def) return { next: campaign, ok: false, message: 'Slot bulunamadı.' };

  const current = campaign.activeResearchSlots ?? [];
  if (current.includes(slotId)) {
    return {
      ok: true,
      message: `${def.name} devre dışı bırakıldı.`,
      next: {
        ...campaign,
        activeResearchSlots: current.filter((id) => id !== slotId),
      },
    };
  }

  if (player.treasury < def.costGold) {
    return {
      next: campaign,
      ok: false,
      message: `Yetersiz hazine (Gerekli: ${def.costGold}).`,
    };
  }

  return {
    ok: true,
    message: `${def.name} aktifleştirildi (${def.effect}).`,
    next: {
      ...campaign,
      activeResearchSlots: [...current, slotId],
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: player.treasury - def.costGold,
        },
      },
    },
  };
}

export function openPendingEvent(campaign: CampaignState, eventId?: string): CampaignState {
  const queue = campaign.pendingEvents ?? [];
  if (queue.length === 0) return campaign;
  const picked = eventId ? queue.find((e) => e.id === eventId) ?? queue[0] : queue[0];
  return {
    ...campaign,
    activeEvent: picked,
  };
}

export function dismissActiveEvent(campaign: CampaignState): CampaignState {
  return {
    ...campaign,
    activeEvent: null,
  };
}

function normalizeProvinceKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const TRADE_GOODS_POOL = [
  'Sanayi & Teknoloji',
  'Tarım & Gıda',
  'Enerji & Maden',
  'Tekstil & İmalat',
  'Lojistik & Liman',
  'Turizm & Hizmet',
  'Savunma & Çelik',
  'Kimya & İlaç',
];

export interface Admin1ProvinceBrief {
  id: string;
  name: string;
  countryIso3: string;
  countryIso2: string;
  countryName: string;
  lon: number;
  lat: number;
  area: number;
  baseColor: string;
}

/**
 * Ensures any clicked or targeted global Natural Earth Admin-1 province exists as a full
 * manageable/conquerable CityData entity inside CampaignState (lazily creating its parent
 * country & diplomatic relation if it is outside the initial 20 playable major powers).
 */
export function materializeAdmin1Province(
  campaign: CampaignState,
  prov: Admin1ProvinceBrief
): { next: CampaignState; cityId: string } {
  if (campaign.cities[prov.id]) {
    return { next: campaign, cityId: prov.id };
  }

  // Match existing strategic city by normalized name inside the same sovereign country
  const targetNorm = normalizeProvinceKey(prov.name);
  for (const existing of Object.values(campaign.cities)) {
    if (
      existing.countryId === prov.countryIso3 &&
      normalizeProvinceKey(existing.name) === targetNorm
    ) {
      return { next: campaign, cityId: existing.id };
    }
  }

  const h = deterministicHash(prov.id);
  const absLat = Math.abs(prov.lat);
  const terrain: TerrainType =
    absLat < 26 && prov.lon > -15 && prov.lon < 60
      ? 'Çöl'
      : h % 5 === 0
        ? 'Dağlık'
        : h % 5 === 1
          ? 'Sahil'
          : h % 5 === 2
            ? 'Orman'
            : 'Düzlük';

  const popMillions = Number(
    Math.max(
      0.18,
      Math.min(14.5, 0.35 + Math.sqrt(Math.max(0.2, prov.area)) * 0.42 + (h % 28) * 0.09)
    ).toFixed(2)
  );
  const economyShare = Number(Math.max(1.2, Math.min(18.5, 1.8 + (h % 70) * 0.14)).toFixed(1));
  const taxRate = Number((0.42 + (h % 45) * 0.015).toFixed(2));
  const development = 28 + (h % 58);

  let nextCountries = campaign.countries;
  let nextRelations = campaign.relations;

  if (!campaign.countries[prov.countryIso3]) {
    const minorCountry = {
      id: prov.countryIso3,
      code: prov.countryIso2 || prov.countryIso3.slice(0, 2),
      iso2: prov.countryIso2 || prov.countryIso3.slice(0, 2),
      isoNumeric: prov.countryIso3,
      name: prov.countryName,
      region: 'Küresel Bölge',
      capitalId: prov.id,
      leaderName: `${prov.countryName} Devlet Başkanı`,
      leaderTitle: 'Devlet Başkanı',
      regimeType: 'Cumhuriyet',
      rulingParty: 'Ulusal Hükümet',
      oppositionParties: ['Muhalefet Bloğu'],
      ideology: 'Ulusal Egemenlik',
      religion:
        prov.countryIso3 === 'IRN' ||
        prov.countryIso3 === 'IRQ' ||
        prov.countryIso3 === 'SYR' ||
        prov.countryIso3 === 'JOR' ||
        prov.countryIso3 === 'LBY' ||
        prov.countryIso3 === 'DZA' ||
        prov.countryIso3 === 'MAR' ||
        prov.countryIso3 === 'PAK'
          ? 'İslam'
          : 'Bölgesel Demografi',
      description: `${prov.countryName} devlet yönetimi ve tüm idari eyaletleri.`,
      color: prov.baseColor,
      labelPoint: [prov.lon, prov.lat] as [number, number],
      treasury: 320 + (h % 480),
      gdp: 120 + (h % 520),
      population: Number((popMillions * 3.2).toFixed(1)),
      manpower: 18000 + (h % 35000),
      techPoints: 8 + (h % 14),
      bureaucracy: 75 + (h % 65),
      diplomacyPoints: 18 + (h % 20),
      shadowPoints: 6 + (h % 12),
      prestige: 6 + (h % 18),
      stability: 54 + (h % 26),
      shadowInfluence: 35 + (h % 30),
      militaryPower: 42 + (h % 32),
      intelNetwork: 38 + (h % 28),
      publicSupport: 52 + (h % 24),
    };
    nextCountries = {
      ...campaign.countries,
      [prov.countryIso3]: minorCountry,
    };
    if (prov.countryIso3 !== campaign.playerCountryId && !campaign.relations[prov.countryIso3]) {
      nextRelations = {
        ...campaign.relations,
        [prov.countryIso3]: {
          countryId: prov.countryIso3,
          score: (h % 40) - 15,
          status: 'neutral',
        },
      };
    }
  }

  const parentCountry = nextCountries[prov.countryIso3];
  const newCity = {
    id: prov.id,
    countryId: prov.countryIso3,
    name: prov.name,
    isCapital: false,
    tier: 2 as const,
    category: (h % 4 === 0 ? 'energy' : h % 4 === 1 ? 'military' : 'metropolis') as
      | 'energy'
      | 'military'
      | 'metropolis',
    terrain,
    tradeGood: TRADE_GOODS_POOL[h % TRADE_GOODS_POOL.length],
    religion: parentCountry?.religion ?? 'Bölgesel Demografi',
    religionShare: 64 + (h % 30),
    taxRate,
    economyShare,
    development,
    revoltRisk: 3 + (h % 12),
    maxSlots: 4,
    buildings: [] as string[],
    lon: prov.lon,
    lat: prov.lat,
    population: popMillions,
    economy: 44 + (h % 42),
    stability: 58 + (h % 24),
    shadowCell: prov.countryIso3 === campaign.playerCountryId ? 52 + (h % 26) : 12 + (h % 20),
    strategicNote: `${prov.name} (${prov.countryName}) — küresel idari eyalet merkezi.`,
  };

  return {
    cityId: prov.id,
    next: {
      ...campaign,
      countries: nextCountries,
      relations: nextRelations,
      cities: {
        ...campaign.cities,
        [prov.id]: newCity,
      },
    },
  };
}

/**
 * Simulates a realistic parliamentary (TBMM / National Assembly) roll-call vote for any law.
 * Computes exact party-by-party Yes / No / Abstain tallies based on bloc stances, public support,
 * polarization, and any active opposition lobbying / negotiation deals.
 */
export function simulateParliamentVote(
  campaign: CampaignState,
  law: GovernanceLawDef,
  appliedLobbyDeals: LobbyDealType[] = []
): ParliamentVoteResult {
  const player = campaign.countries[campaign.playerCountryId];
  const seats =
    campaign.parliamentSeats && campaign.parliamentSeats.length > 0
      ? campaign.parliamentSeats
      : player
        ? getInitialParliamentSeats(player)
        : [];
  const totalSeats = seats.reduce((acc, p) => acc + p.seats, 0) || 600;

  const requiredYes =
    law.method === 'constitutional'
      ? Math.ceil(totalSeats * (law.requiredThresholdRatio ?? 0.6))
      : Math.floor(totalSeats / 2) + 1;

  const supportFactor = ((player?.publicSupport ?? 55) - 52) / 140; // roughly -0.15..+0.25
  const polarizationPenalty = ((campaign.nationalIndices?.polarization ?? 55) - 50) / 220;

  // Lobbying boosts opposition willingness to vote Yes
  let oppLobbyShift = 0;
  let coalitionLobbyShift = 0;
  for (const deal of appliedLobbyDeals) {
    if (deal === 'budget_concession') {
      oppLobbyShift += 0.24;
      coalitionLobbyShift += 0.1;
    } else if (deal === 'amendment_compromise') {
      oppLobbyShift += 0.34;
      coalitionLobbyShift += 0.06;
    } else if (deal === 'shadow_pressure') {
      oppLobbyShift += 0.28;
      coalitionLobbyShift += 0.14;
    }
  }

  let yesTotal = 0;
  let noTotal = 0;
  let abstainTotal = 0;
  let baseYesWithoutLobby = 0;

  const breakdown: ParliamentVotePartyBreakdown[] = seats.map((party) => {
    const rawStance = law.stance[party.bloc] ?? 0;
    const isOpposition =
      party.bloc === 'mainOpposition' ||
      party.bloc === 'nationalist' ||
      party.bloc === 'minorOpposition';

    // Base approval ratio without lobby
    const baseScore = Math.max(
      0,
      Math.min(
        1,
        (rawStance + 1) * 0.5 +
          supportFactor * (isOpposition ? 0.35 : 0.6) -
          (isOpposition ? polarizationPenalty : 0)
      )
    );
    const baseYesRatio =
      rawStance >= 0.75
        ? Math.min(0.99, 0.84 + (rawStance - 0.75) * 0.6 + supportFactor * 0.2)
        : rawStance <= -0.6
          ? Math.max(0.02, 0.08 + (rawStance + 0.6) * 0.15)
          : Math.max(0.05, Math.min(0.95, baseScore));

    const boostedYesRatio = Math.max(
      0.02,
      Math.min(0.99, baseYesRatio + (isOpposition ? oppLobbyShift : coalitionLobbyShift))
    );

    const baseYes = Math.round(party.seats * baseYesRatio);
    baseYesWithoutLobby += baseYes;

    const yes = Math.min(party.seats, Math.round(party.seats * boostedYesRatio));
    const remaining = party.seats - yes;
    const abstainRatio =
      rawStance > -0.35 && rawStance < 0.45 ? 0.26 : isOpposition ? 0.08 : 0.18;
    const abstain = Math.min(remaining, Math.round(remaining * abstainRatio));
    const no = Math.max(0, party.seats - yes - abstain);

    yesTotal += yes;
    noTotal += no;
    abstainTotal += abstain;

    return {
      partyId: party.id,
      partyName: party.name,
      shortName: party.shortName,
      color: party.color,
      totalSeats: party.seats,
      yes,
      no,
      abstain,
    };
  });

  const directConstitutional = Math.ceil((totalSeats * 2) / 3);
  const passed = yesTotal >= requiredYes;
  const referendumEligible =
    law.method === 'constitutional' && yesTotal >= requiredYes && yesTotal < directConstitutional;

  return {
    lawId: law.id,
    totalSeats,
    requiredYes,
    yesTotal,
    noTotal,
    abstainTotal,
    passed,
    referendumEligible,
    lobbyBonusYes: Math.max(0, yesTotal - baseYesWithoutLobby),
    appliedLobbyDeals,
    breakdown,
  };
}

/**
 * Pays the cost of a parliamentary lobbying / opposition negotiation concession
 * so the player can flip undecided or opposition seats and re-vote.
 */
export function applyLobbyDeal(
  campaign: CampaignState,
  deal: LobbyDealType
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return { ok: false, next: campaign, message: 'Ülke bulunamadı.' };

  if (deal === 'budget_concession') {
    if (player.treasury < 120) {
      return { ok: false, next: campaign, message: 'Yetersiz hazine (Gerekli: 120 Altın).' };
    }
    return {
      ok: true,
      message: 'Muhalefet bölgelerine yatırım ödeneği sözü verildi (-120 Altın). Meclis kulisinde destek arttı.',
      next: {
        ...campaign,
        countries: {
          ...campaign.countries,
          [campaign.playerCountryId]: {
            ...player,
            treasury: Math.round(player.treasury - 120),
          },
        },
      },
    };
  }

  if (deal === 'amendment_compromise') {
    if (player.diplomacyPoints < 4) {
      return { ok: false, next: campaign, message: 'Yetersiz diplomasi puanı (Gerekli: 4.0).' };
    }
    return {
      ok: true,
      message: 'Komisyonda muhalefet şerhleri metne eklendi (-4 Dip · Kutuplaşma -3). Geniş uzlaşı sağlandı.',
      next: {
        ...campaign,
        nationalIndices: {
          ...(campaign.nationalIndices ?? { unemployment: 8.8, polarization: 56, internalSecurity: 76 }),
          polarization: clampStat((campaign.nationalIndices?.polarization ?? 56) - 3, 5, 100),
        },
        countries: {
          ...campaign.countries,
          [campaign.playerCountryId]: {
            ...player,
            diplomacyPoints: Number((player.diplomacyPoints - 4).toFixed(1)),
          },
        },
      },
    };
  }

  // shadow_pressure
  if (player.intelNetwork < 6) {
    return { ok: false, next: campaign, message: 'Yetersiz istihbarat ağı (Gerekli: %6).' };
  }
  return {
    ok: true,
    message: 'Gölge kulis mekanizması devreye alındı (-%6 İstihbarat · +3 Gölge). Kararsız vekiller ikna edildi.',
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          intelNetwork: clampStat(player.intelNetwork - 6),
          shadowInfluence: clampStat(player.shadowInfluence + 3),
        },
      },
    },
  };
}

/**
 * Enacts either a Presidential Decree directly or a TBMM / Constitutional Law after passing vote.
 */
export function enactGovernanceLaw(
  campaign: CampaignState,
  law: GovernanceLawDef,
  voteResult?: ParliamentVoteResult
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return { ok: false, next: campaign, message: 'Ülke bulunamadı.' };

  const alreadyEnacted = campaign.enactedGovernanceLaws ?? [];
  if (alreadyEnacted.includes(law.id)) {
    return { ok: false, next: campaign, message: `"${law.name}" zaten yürürlükte.` };
  }

  if (law.method !== 'decree' && (!voteResult || !voteResult.passed)) {
    return {
      ok: false,
      next: campaign,
      message: `Bu yasa için TBMM oylamasında en az ${voteResult?.requiredYes ?? 301} kabul oyu gereklidir.`,
    };
  }

  if (player.treasury < law.costTreasury) {
    return {
      ok: false,
      next: campaign,
      message: `Yetersiz hazine (Gerekli: ${law.costTreasury} Altın).`,
    };
  }

  const ef = law.effects;
  const indices = campaign.nationalIndices ?? getInitialNationalIndices(player);
  const nextIndices = {
    unemployment: Number(
      Math.max(2.0, Math.min(35.0, indices.unemployment + (ef.unemploymentDelta ?? 0))).toFixed(1)
    ),
    polarization: clampStat(indices.polarization + (ef.polarizationDelta ?? 0), 5, 100),
    internalSecurity: clampStat(indices.internalSecurity + (ef.securityDelta ?? 0), 5, 100),
  };

  const nextInflation = Number(
    Math.max(1.5, campaign.economyPolicy.inflation + (ef.inflationDelta ?? 0)).toFixed(1)
  );

  const updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury - law.costTreasury + (ef.treasuryDelta ?? 0)),
    bureaucracy: Math.max(0, Math.round(player.bureaucracy - Math.min(player.bureaucracy, Math.round(law.costBureaucracy * 0.4)))),
    stability: clampStat(player.stability + (ef.stabilityDelta ?? 0)),
    publicSupport: clampStat(player.publicSupport + (ef.supportDelta ?? 0)),
    shadowInfluence: clampStat(player.shadowInfluence + (ef.shadowDelta ?? 0)),
    militaryPower: clampStat(player.militaryPower + (ef.militaryDelta ?? 0)),
    diplomacyPoints: Number(Math.max(0, player.diplomacyPoints + (ef.diplomacyDelta ?? 0)).toFixed(1)),
    techPoints: Number(Math.max(0, player.techPoints + (ef.techDelta ?? 0)).toFixed(1)),
  };

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const methodLabel =
    law.method === 'decree'
      ? 'Cumhurbaşkanlığı Kararnamesi'
      : voteResult
        ? `TBMM (${voteResult.yesTotal}/${voteResult.totalSeats} Kabul)`
        : 'TBMM Yasası';
  const msg = `${law.name} — ${methodLabel} ile Resmi Gazete'de yayımlanarak yürürlüğe girdi.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      enactedGovernanceLaws: [...alreadyEnacted, law.id],
      nationalIndices: nextIndices,
      economyPolicy: {
        ...campaign.economyPolicy,
        inflation: nextInflation,
      },
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: updatedPlayer,
      },
      logs: [
        {
          id: `log-law-${law.id}-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Resmi Gazete · ${law.category}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Executes a concrete operational, procurement, recruitment, or project action inside any of the 10 cabinet ministries.
 */
export function executeMinistryAction(
  campaign: CampaignState,
  action: MinistryActionDef
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return { ok: false, next: campaign, message: 'Ülke bulunamadı.' };

  const completed = campaign.completedMinistryActions ?? {};
  const count = completed[action.id] ?? 0;
  if (action.maxExecutions && count >= action.maxExecutions) {
    return {
      ok: false,
      next: campaign,
      message: `"${action.name}" maksimum kapasiteye (${action.maxExecutions}/${action.maxExecutions}) ulaştı.`,
    };
  }

  if (player.treasury < action.costTreasury) {
    return {
      ok: false,
      next: campaign,
      message: `Yetersiz hazine (Gerekli: ${action.costTreasury} Altın).`,
    };
  }
  if (action.costIntel && player.intelNetwork < action.costIntel) {
    return {
      ok: false,
      next: campaign,
      message: `Yetersiz istihbarat kapasitesi (Gerekli: %${action.costIntel}).`,
    };
  }
  if (action.costManpower && player.manpower < action.costManpower) {
    return {
      ok: false,
      next: campaign,
      message: `Yetersiz insan gücü (Gerekli: ${action.costManpower}).`,
    };
  }

  const ef = action.effects;
  const indices = campaign.nationalIndices ?? getInitialNationalIndices(player);
  const nextIndices = {
    unemployment: Number(
      Math.max(2.0, Math.min(35.0, indices.unemployment + (ef.unemploymentDelta ?? 0))).toFixed(1)
    ),
    polarization: clampStat(indices.polarization + (ef.polarizationDelta ?? 0), 5, 100),
    internalSecurity: clampStat(indices.internalSecurity + (ef.securityDelta ?? 0), 5, 100),
  };

  const nextInflation = Number(
    Math.max(1.5, campaign.economyPolicy.inflation + (ef.inflationDelta ?? 0)).toFixed(1)
  );

  const prevLevels = campaign.ministryLevels ?? getInitialMinistryLevels();
  const nextLevel = Math.min(
    10,
    (prevLevels[action.ministryId] ?? 1) + (ef.ministryLevelDelta ?? 0)
  );

  const updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury - action.costTreasury + (ef.treasuryDelta ?? 0)),
    manpower: Math.max(0, Math.round(player.manpower - (action.costManpower ?? 0) + (ef.manpowerDelta ?? 0))),
    intelNetwork: clampStat(player.intelNetwork - (action.costIntel ?? 0) + (ef.intelDelta ?? 0)),
    stability: clampStat(player.stability + (ef.stabilityDelta ?? 0)),
    publicSupport: clampStat(player.publicSupport + (ef.supportDelta ?? 0)),
    militaryPower: clampStat(player.militaryPower + (ef.militaryDelta ?? 0)),
    techPoints: Number(Math.max(0, player.techPoints + (ef.techDelta ?? 0)).toFixed(1)),
    diplomacyPoints: Number(Math.max(0, player.diplomacyPoints + (ef.diplomacyDelta ?? 0)).toFixed(1)),
    gdp: Math.max(50, Math.round(player.gdp + (ef.gdpDelta ?? 0))),
  };

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${action.name} başarıyla icra edildi.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      nationalIndices: nextIndices,
      ministryLevels: {
        ...prevLevels,
        [action.ministryId]: nextLevel,
      },
      completedMinistryActions: {
        ...completed,
        [action.id]: count + 1,
      },
      economyPolicy: {
        ...campaign.economyPolicy,
        inflation: nextInflation,
      },
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: updatedPlayer,
      },
      logs: [
        {
          id: `log-min-${action.id}-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Bakanlık İcraatı · ${action.tag}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

export function updateMinistryBudget(
  campaign: CampaignState,
  ministryId: MinistryId,
  budget: number
): CampaignState {
  const prev = campaign.ministryBudgets ?? getInitialMinistryBudgets();
  return {
    ...campaign,
    ministryBudgets: {
      ...prev,
      [ministryId]: clampStat(budget, 20, 100),
    },
  };
}

// ============================================================================
// GENERAL STAFF & TSK HIERARCHICAL MILITARY COMMAND ENGINE
// ============================================================================

const RANK_LEVEL: Record<CommanderRank, number> = {
  brigadier: 1,
  major_general: 2,
  lieutenant_general: 3,
  general: 4,
};

/**
 * Sets a tactical peace or wartime order on a player army unit.
 */
export function setArmyOrder(
  campaign: CampaignState,
  armyId: string,
  order: ArmyOrderType
): { ok: boolean; next: CampaignState; message: string } {
  const target = campaign.armies.find(
    (a) => a.id === armyId && a.countryId === campaign.playerCountryId
  );
  if (!target) {
    return { ok: false, next: campaign, message: 'Birlik bulunamadı.' };
  }

  const meta = ARMY_ORDER_META[order];
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const provName = campaign.cities[target.provinceId]?.name ?? target.provinceId;
  const msg = `${target.name} (${provName}) için "${meta.label}" emri verildi.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: campaign.armies.map((a) =>
        a.id === armyId
          ? {
              ...a,
              order,
              targetProvinceId: order === 'battle_plan' ? a.targetProvinceId : null,
              marchProgress: order === 'battle_plan' ? a.marchProgress : 0,
            }
          : a
      ),
      logs: [
        {
          id: `log-ord-${armyId}-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Harekat Emri · ${meta.shortLabel}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Assigns a ranked officer to command a Brigade/Division/Corps/Army.
 * Enforces authentic rank eligibility (Tuğgeneral -> Tugay, Tümgeneral -> Tümen, Korgeneral -> Kolordu, Orgeneral -> Ordu).
 */
export function assignCommanderToUnit(
  campaign: CampaignState,
  commanderId: string,
  unitId: string | null
): { ok: boolean; next: CampaignState; message: string } {
  const cmd = (campaign.commanders ?? []).find((c) => c.id === commanderId);
  if (!cmd) return { ok: false, next: campaign, message: 'Komutan bulunamadı.' };

  if (unitId === null) {
    const prevUnitId = cmd.assignedUnitId;
    return {
      ok: true,
      message: `${COMMANDER_RANK_META[cmd.rank].shortTitle} ${cmd.name} karargah rezervine çekildi.`,
      next: {
        ...campaign,
        commanders: campaign.commanders.map((c) =>
          c.id === commanderId ? { ...c, assignedUnitId: null } : c
        ),
        armies: campaign.armies.map((a) => {
          if (a.id !== prevUnitId) return a;
          const stats = computeCompositionStats(a.echelon, a.composition, null);
          return {
            ...a,
            commanderId: null,
            commanderName: 'Komutan Atanmamış',
            firepower: stats.firepower,
            supplyUse: stats.supplyUse,
            strength: stats.strength,
          };
        }),
      },
    };
  }

  const unit = campaign.armies.find(
    (a) => a.id === unitId && a.countryId === campaign.playerCountryId
  );
  if (!unit) return { ok: false, next: campaign, message: 'Hedef birlik bulunamadı.' };

  const requiredRank = ECHELON_META[unit.echelon].requiredRank;
  if (RANK_LEVEL[cmd.rank] < RANK_LEVEL[requiredRank]) {
    return {
      ok: false,
      next: campaign,
      message: `${unit.name} (${ECHELON_META[unit.echelon].label}) için en az ${COMMANDER_RANK_META[requiredRank].label} rütbesi gereklidir.`,
    };
  }

  const prevUnitIdOfCmd = cmd.assignedUnitId;
  const prevCmdOfUnit = unit.commanderId;

  const nextCommanders = campaign.commanders.map((c) => {
    if (c.id === commanderId) return { ...c, assignedUnitId: unitId };
    if (c.id === prevCmdOfUnit) return { ...c, assignedUnitId: null };
    return c;
  });

  const nextArmies = campaign.armies.map((a) => {
    if (a.id === unitId) {
      const stats = computeCompositionStats(a.echelon, a.composition, cmd);
      return {
        ...a,
        commanderId: cmd.id,
        commanderName: `${COMMANDER_RANK_META[cmd.rank].shortTitle} ${cmd.name}`,
        firepower: stats.firepower,
        supplyUse: stats.supplyUse,
        strength: stats.strength,
      };
    }
    if (prevUnitIdOfCmd && a.id === prevUnitIdOfCmd) {
      const stats = computeCompositionStats(a.echelon, a.composition, null);
      return {
        ...a,
        commanderId: null,
        commanderName: 'Komutan Atanmamış',
        firepower: stats.firepower,
        supplyUse: stats.supplyUse,
        strength: stats.strength,
      };
    }
    return a;
  });

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${COMMANDER_RANK_META[cmd.rank].label} ${cmd.name}, ${unit.name} komutanlığına atandı (${cmd.traitBonusLabel}).`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      commanders: nextCommanders,
      armies: nextArmies,
      logs: [
        {
          id: `log-cmd-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'Genelkurmay Atama Kararı',
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Promotes an experienced commander to the next rank (Tuğgeneral -> Tümgeneral -> Korgeneral -> Orgeneral).
 */
export function promoteCommander(
  campaign: CampaignState,
  commanderId: string
): { ok: boolean; next: CampaignState; message: string } {
  const cmd = (campaign.commanders ?? []).find((c) => c.id === commanderId);
  if (!cmd) return { ok: false, next: campaign, message: 'Komutan bulunamadı.' };

  const rankMeta = COMMANDER_RANK_META[cmd.rank];
  if (!rankMeta.nextRank) {
    return { ok: false, next: campaign, message: `${cmd.name} zaten en yüksek rütbede (Orgeneral).` };
  }
  if (cmd.xp < rankMeta.promoteXp) {
    return {
      ok: false,
      next: campaign,
      message: `Terfi için ${rankMeta.promoteXp} tecrübe puanı gerekli (Mevcut: ${cmd.xp} XP).`,
    };
  }

  const nextRank = rankMeta.nextRank;
  const nextRankMeta = COMMANDER_RANK_META[nextRank];
  const updatedCmd: MilitaryCommander = {
    ...cmd,
    rank: nextRank,
    skill: Math.min(6, cmd.skill + 1),
    xp: Math.max(0, cmd.xp - rankMeta.promoteXp),
  };

  const nextCommanders = campaign.commanders.map((c) =>
    c.id === commanderId ? updatedCmd : c
  );
  const nextArmies = campaign.armies.map((a) => {
    if (a.commanderId !== commanderId) return a;
    const stats = computeCompositionStats(a.echelon, a.composition, updatedCmd);
    return {
      ...a,
      commanderName: `${nextRankMeta.shortTitle} ${updatedCmd.name}`,
      firepower: stats.firepower,
      supplyUse: stats.supplyUse,
      strength: stats.strength,
    };
  });

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${updatedCmd.name}, Yüksek Askeri Şura kararıyla ${nextRankMeta.label} rütbesine terfi ettirildi (Yetenek Sv.${updatedCmd.skill}).`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      commanders: nextCommanders,
      armies: nextArmies,
      logs: [
        {
          id: `log-prom-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'YAŞ Terfi Kararı',
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Updates an existing unit's battalion composition (Division Designer live edit).
 */
export function updateArmyComposition(
  campaign: CampaignState,
  armyId: string,
  nextComposition: UnitComposition
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const unit = campaign.armies.find(
    (a) => a.id === armyId && a.countryId === campaign.playerCountryId
  );
  if (!player || !unit) return { ok: false, next: campaign, message: 'Birlik bulunamadı.' };

  const totalBattalions =
    nextComposition.infantry_bn +
    nextComposition.tank_bn +
    nextComposition.artillery_bn +
    nextComposition.uav_co +
    nextComposition.aa_bn +
    nextComposition.logistics_co;
  if (totalBattalions < 2) {
    return { ok: false, next: campaign, message: 'Birlikte en az 2 muharip/destek taburu bulunmalıdır.' };
  }

  const cmd = unit.commanderId
    ? campaign.commanders.find((c) => c.id === unit.commanderId)
    : null;
  const prevStats = computeCompositionStats(unit.echelon, unit.composition, cmd);
  const newStats = computeCompositionStats(unit.echelon, nextComposition, cmd);

  const deltaGold = Math.max(0, Math.round((newStats.costGold - prevStats.costGold) * 0.45));
  if (deltaGold > 0 && player.treasury < deltaGold) {
    return {
      ok: false,
      next: campaign,
      message: `Teçhizat yenileme için yetersiz hazine (Gerekli: ${deltaGold} Altın).`,
    };
  }

  const msg = `${unit.name} tabur düzeni güncellendi (Ateş Gücü: ${newStats.firepower} · Zırh: ${newStats.armor} · İkmal: ${newStats.supplyUse}).`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries:
        deltaGold > 0
          ? {
              ...campaign.countries,
              [campaign.playerCountryId]: {
                ...player,
                treasury: Math.round(player.treasury - deltaGold),
              },
            }
          : campaign.countries,
      armies: campaign.armies.map((a) =>
        a.id === armyId
          ? {
              ...a,
              composition: { ...nextComposition },
              maxPersonnel: newStats.maxPersonnel,
              personnel: Math.min(newStats.maxPersonnel, Math.max(a.personnel, Math.round(newStats.maxPersonnel * 0.85))),
              firepower: newStats.firepower,
              armor: newStats.armor,
              speed: newStats.speed,
              supplyUse: newStats.supplyUse,
              strength: newStats.strength,
            }
          : a
      ),
    },
  };
}

/**
 * Saves or updates a Division Template in the General Staff Division Designer.
 */
export function saveDivisionTemplate(
  campaign: CampaignState,
  template: DivisionTemplate
): CampaignState {
  const existing = (campaign.divisionTemplates ?? []).some((t) => t.id === template.id);
  const nextTemplates = existing
    ? campaign.divisionTemplates.map((t) => (t.id === template.id ? template : t))
    : [...(campaign.divisionTemplates ?? []), template];

  return {
    ...campaign,
    divisionTemplates: nextTemplates,
  };
}

/**
 * Recruits a brand-new Brigade / Division / Corps from a Division Template into an owned province.
 * Provinces with "Kışla ve Eğitim Merkezi" (b_barracks_training) grant -15% cost and +20 veteran experience!
 */
export function recruitFromTemplate(
  campaign: CampaignState,
  provinceId: string,
  templateId: string,
  parentId: string | null = null,
  customName?: string
): { ok: boolean; next: CampaignState; message: string; unitId?: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const province = campaign.cities[provinceId];
  const tpl = (campaign.divisionTemplates ?? []).find((t) => t.id === templateId);
  if (!player || !province || province.countryId !== campaign.playerCountryId) {
    return { ok: false, next: campaign, message: 'Geçerli bir kendi eyaletinizi seçin.' };
  }
  if (!tpl) {
    return { ok: false, next: campaign, message: 'Birlik şablonu bulunamadı.' };
  }

  const hasBarracks = Boolean(province.buildings?.includes('b_barracks_training'));
  const stats = computeCompositionStats(tpl.echelon, tpl.composition, null);
  const finalGoldCost = hasBarracks ? Math.round(stats.costGold * 0.85) : stats.costGold;

  if (player.treasury < finalGoldCost) {
    return { ok: false, next: campaign, message: `Yetersiz hazine (Gerekli: ${finalGoldCost} Altın).` };
  }
  if (player.manpower < stats.costManpower) {
    return { ok: false, next: campaign, message: `Yetersiz insan gücü (Gerekli: ${stats.costManpower}).` };
  }

  const sameEchelonCount = campaign.armies.filter(
    (a) => a.countryId === campaign.playerCountryId && a.echelon === tpl.echelon
  ).length;
  const unitId = `unit-${campaign.playerCountryId.toLowerCase()}-${tpl.echelon}-${Date.now()}`;
  const unitName = customName?.trim() || `${sameEchelonCount + 1}. ${tpl.name}`;

  const newUnit: ArmyUnit = {
    id: unitId,
    countryId: campaign.playerCountryId,
    provinceId,
    name: unitName,
    echelon: tpl.echelon,
    parentId,
    brigadeSubtype: tpl.brigadeSubtype,
    commanderId: null,
    commanderName: 'Komutan Atanmamış',
    personnel: stats.maxPersonnel,
    maxPersonnel: stats.maxPersonnel,
    strength: stats.strength,
    firepower: stats.firepower,
    armor: stats.armor,
    speed: stats.speed,
    supplyUse: stats.supplyUse,
    morale: hasBarracks ? 94 : 84,
    supply: 96,
    entrenchment: 0,
    experience: hasBarracks ? 35 : 15,
    order: 'idle',
    composition: { ...tpl.composition },
    templateId: tpl.id,
    unitType: BRIGADE_SUBTYPE_META[tpl.brigadeSubtype].unitType,
    targetProvinceId: null,
    marchProgress: 0,
  };

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${unitName} (${ECHELON_META[tpl.echelon].label} · ${stats.maxPersonnel.toLocaleString('tr-TR')} personel), ${province.name} garnizonunda teşkil edildi${hasBarracks ? ' (Kışla Tecrübe Bonusu!)' : ''}.`;

  return {
    ok: true,
    unitId,
    message: msg,
    next: {
      ...campaign,
      armies: [...campaign.armies, newUnit],
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - finalGoldCost),
          manpower: Math.max(0, player.manpower - stats.costManpower),
          militaryPower: clampStat(player.militaryPower + (tpl.echelon === 'brigade' ? 1 : 2)),
        },
      },
      logs: [
        {
          id: `log-tplrec-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Yeni ${ECHELON_META[tpl.echelon].label} Teşkil Edildi`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Splits a higher-echelon formation into two lower-echelon units:
 * Ordu -> 2 Kolordu, Kolordu -> 2 Tümen, Tümen -> 2 Tugay.
 */
export function splitArmyUnit(
  campaign: CampaignState,
  armyId: string
): { ok: boolean; next: CampaignState; message: string } {
  const unit = campaign.armies.find(
    (a) => a.id === armyId && a.countryId === campaign.playerCountryId
  );
  if (!unit) return { ok: false, next: campaign, message: 'Birlik bulunamadı.' };

  const prevEchelon = ECHELON_META[unit.echelon].prevEchelon;
  if (!prevEchelon) {
    return { ok: false, next: campaign, message: 'Tugay en alt taktik kademedir; daha fazla bölünemez.' };
  }

  const childStats = computeCompositionStats(prevEchelon, unit.composition, null);
  const childLabel = ECHELON_META[prevEchelon].label;
  const halfPers = Math.max(
    ECHELON_META[prevEchelon].minPersonnel,
    Math.min(childStats.maxPersonnel, Math.round(unit.personnel * 0.5))
  );

  const idA = `${unit.id}-a-${Date.now()}`;
  const idB = `${unit.id}-b-${Date.now() + 1}`;
  const subtype = unit.brigadeSubtype ?? 'mechanized';

  const unitA: ArmyUnit = {
    ...unit,
    id: idA,
    name: `${unit.name} · 1. ${childLabel}`,
    echelon: prevEchelon,
    commanderId: null,
    commanderName: 'Komutan Atanmamış',
    personnel: halfPers,
    maxPersonnel: childStats.maxPersonnel,
    strength: childStats.strength,
    firepower: childStats.firepower,
    armor: childStats.armor,
    speed: childStats.speed,
    supplyUse: childStats.supplyUse,
    brigadeSubtype: subtype,
    targetProvinceId: null,
    marchProgress: 0,
  };

  const unitB: ArmyUnit = {
    ...unitA,
    id: idB,
    name: `${unit.name} · 2. ${childLabel}`,
  };

  // Release old commander back to reserve & re-parent any children to unitA
  const nextCommanders = campaign.commanders.map((c) =>
    c.assignedUnitId === unit.id ? { ...c, assignedUnitId: null } : c
  );

  const nextArmies = campaign.armies
    .filter((a) => a.id !== unit.id)
    .map((a) => (a.parentId === unit.id ? { ...a, parentId: unit.parentId } : a));

  nextArmies.push(unitA, unitB);

  const msg = `${unit.name} bölünerek iki ayrı ${childLabel} teşkil edildi.`;
  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: nextArmies,
      commanders: nextCommanders,
      battlePlans: (campaign.battlePlans ?? []).filter((p) => p.armyId !== unit.id),
    },
  };
}

/**
 * Merges two same-echelon player formations into the next echelon up
 * (2 Tugay -> 1 Tümen, 2 Tümen -> 1 Kolordu, 2 Kolordu -> 1 Ordu).
 */
export function mergeArmyUnits(
  campaign: CampaignState,
  primaryId: string,
  secondaryId: string
): { ok: boolean; next: CampaignState; message: string } {
  if (primaryId === secondaryId) {
    return { ok: false, next: campaign, message: 'Birleştirmek için iki farklı birlik seçin.' };
  }
  const unitA = campaign.armies.find(
    (a) => a.id === primaryId && a.countryId === campaign.playerCountryId
  );
  const unitB = campaign.armies.find(
    (a) => a.id === secondaryId && a.countryId === campaign.playerCountryId
  );
  if (!unitA || !unitB) {
    return { ok: false, next: campaign, message: 'Birleştirilecek birlikler bulunamadı.' };
  }
  if (unitA.echelon !== unitB.echelon) {
    return { ok: false, next: campaign, message: 'Yalnızca aynı kademedeki iki birlik birleştirilebilir.' };
  }

  const nextEchelon = ECHELON_META[unitA.echelon].nextEchelon;
  if (!nextEchelon) {
    return { ok: false, next: campaign, message: 'Ordu en üst stratejik kademedir; daha üst kademeye birleştirilemez.' };
  }

  // Merge battalion compositions capped cleanly
  const mergedComp: UnitComposition = {
    infantry_bn: Math.min(8, Math.max(unitA.composition.infantry_bn, unitB.composition.infantry_bn) + 1),
    tank_bn: Math.min(6, Math.max(unitA.composition.tank_bn, unitB.composition.tank_bn)),
    artillery_bn: Math.min(5, Math.max(unitA.composition.artillery_bn, unitB.composition.artillery_bn) + 1),
    uav_co: Math.min(4, Math.max(unitA.composition.uav_co, unitB.composition.uav_co)),
    aa_bn: Math.min(4, Math.max(unitA.composition.aa_bn, unitB.composition.aa_bn)),
    logistics_co: Math.min(4, Math.max(unitA.composition.logistics_co, unitB.composition.logistics_co) + 1),
  };

  const mergedStats = computeCompositionStats(nextEchelon, mergedComp, null);
  const echelonLabel = ECHELON_META[nextEchelon].label;
  const existingNextCount = campaign.armies.filter(
    (a) => a.countryId === campaign.playerCountryId && a.echelon === nextEchelon
  ).length;

  const mergedUnit: ArmyUnit = {
    ...unitA,
    name: `${existingNextCount + 1}. Birleşik ${echelonLabel}`,
    echelon: nextEchelon,
    parentId: nextEchelon === 'army' ? null : unitA.parentId,
    commanderId: null,
    commanderName: 'Komutan Atanmamış',
    composition: mergedComp,
    maxPersonnel: mergedStats.maxPersonnel,
    personnel: Math.min(mergedStats.maxPersonnel, Math.max(unitA.personnel + unitB.personnel, ECHELON_META[nextEchelon].minPersonnel)),
    strength: mergedStats.strength,
    firepower: mergedStats.firepower,
    armor: mergedStats.armor,
    speed: mergedStats.speed,
    supplyUse: mergedStats.supplyUse,
    morale: Math.round((unitA.morale + unitB.morale) * 0.5),
    supply: Math.round((unitA.supply + unitB.supply) * 0.5),
    experience: Math.round((unitA.experience + unitB.experience) * 0.5),
    targetProvinceId: null,
    marchProgress: 0,
  };

  // Release both commanders to reserve (higher rank now required!)
  const nextCommanders = campaign.commanders.map((c) =>
    c.assignedUnitId === unitA.id || c.assignedUnitId === unitB.id
      ? { ...c, assignedUnitId: null }
      : c
  );

  const nextArmies = campaign.armies
    .filter((a) => a.id !== unitB.id)
    .map((a) => {
      if (a.id === unitA.id) return mergedUnit;
      if (a.parentId === unitB.id) return { ...a, parentId: unitA.id };
      return a;
    });

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${unitA.name} ve ${unitB.name} birleştirilerek "${mergedUnit.name}" (${echelonLabel}) kuruldu.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: nextArmies,
      commanders: nextCommanders,
      logs: [
        {
          id: `log-mrg-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Yeni ${echelonLabel} Teşkili`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Re-links a subordinate unit to a higher-echelon HQ in the command tree.
 */
export function reassignArmyParent(
  campaign: CampaignState,
  armyId: string,
  newParentId: string | null
): { ok: boolean; next: CampaignState; message: string } {
  const unit = campaign.armies.find(
    (a) => a.id === armyId && a.countryId === campaign.playerCountryId
  );
  if (!unit) return { ok: false, next: campaign, message: 'Birlik bulunamadı.' };

  if (newParentId) {
    const parent = campaign.armies.find(
      (a) => a.id === newParentId && a.countryId === campaign.playerCountryId
    );
    if (!parent) return { ok: false, next: campaign, message: 'Üst karargah bulunamadı.' };
    if (ECHELON_ORDER.indexOf(parent.echelon) <= ECHELON_ORDER.indexOf(unit.echelon)) {
      return {
        ok: false,
        next: campaign,
        message: 'Birlik yalnızca kendisinden daha üst bir kademeye bağlanabilir.',
      };
    }
  }

  return {
    ok: true,
    message: `${unit.name} emir-komuta zinciri güncellendi.`,
    next: {
      ...campaign,
      armies: campaign.armies.map((a) =>
        a.id === armyId ? { ...a, parentId: newParentId } : a
      ),
    },
  };
}

const PLAN_COLORS = ['#38bdf8', '#eab308', '#f97316', '#a855f7', '#10b981'];

/**
 * Creates or updates a HOI4-style Frontline & Offensive Battle Plan for an Army or Corps.
 */
export function upsertBattlePlan(
  campaign: CampaignState,
  armyId: string,
  patch: {
    frontlineProvinceId?: string;
    targetProvinceId?: string;
    name?: string;
    clearFrontline?: boolean;
    clearTargets?: boolean;
  }
): CampaignState {
  const plans = campaign.battlePlans ?? [];
  const existing = plans.find((p) => p.armyId === armyId);
  const unit = campaign.armies.find((a) => a.id === armyId);

  if (!existing) {
    const newPlan: BattlePlan = {
      id: `plan-${armyId}-${Date.now()}`,
      armyId,
      name: patch.name ?? `${unit?.name ?? 'Harekat'} Taarruz Planı`,
      color: PLAN_COLORS[plans.length % PLAN_COLORS.length],
      frontlineProvinceIds: patch.frontlineProvinceId ? [patch.frontlineProvinceId] : [],
      targetProvinceIds: patch.targetProvinceId ? [patch.targetProvinceId] : [],
      planningBonus: 6,
      active: false,
    };
    return {
      ...campaign,
      battlePlans: [...plans, newPlan],
    };
  }

  let nextFront = patch.clearFrontline ? [] : [...existing.frontlineProvinceIds];
  if (patch.frontlineProvinceId) {
    if (nextFront.includes(patch.frontlineProvinceId)) {
      nextFront = nextFront.filter((id) => id !== patch.frontlineProvinceId);
    } else {
      nextFront.push(patch.frontlineProvinceId);
    }
  }

  let nextTargets = patch.clearTargets ? [] : [...existing.targetProvinceIds];
  if (patch.targetProvinceId) {
    if (nextTargets.includes(patch.targetProvinceId)) {
      nextTargets = nextTargets.filter((id) => id !== patch.targetProvinceId);
    } else {
      nextTargets.push(patch.targetProvinceId);
    }
  }

  return {
    ...campaign,
    battlePlans: plans.map((p) =>
      p.id === existing.id
        ? {
            ...p,
            name: patch.name ?? p.name,
            frontlineProvinceIds: nextFront,
            targetProvinceIds: nextTargets,
            planningBonus: Math.max(p.planningBonus, nextFront.length > 0 && nextTargets.length > 0 ? 8 : p.planningBonus),
          }
        : p
    ),
  };
}

export function deleteBattlePlan(campaign: CampaignState, planId: string): CampaignState {
  return {
    ...campaign,
    battlePlans: (campaign.battlePlans ?? []).filter((p) => p.id !== planId),
  };
}

/**
 * Executes a prepared HOI4 Battle Plan: strictly enforces War Declaration against target owners,
 * then dispatches the headquarters unit and all subordinate formations along the drawn offensive arrows!
 */
export function executeBattlePlan(
  campaign: CampaignState,
  planId: string
): { ok: boolean; next: CampaignState; message: string } {
  const plan = (campaign.battlePlans ?? []).find((p) => p.id === planId);
  if (!plan) return { ok: false, next: campaign, message: 'Savaş planı bulunamadı.' };

  if (plan.targetProvinceIds.length === 0) {
    return { ok: false, next: campaign, message: 'Planı başlatmak için haritada en az bir düşman hedefi çizin.' };
  }

  // Strictly verify formal state of war with target province owners
  const targetOwners = new Set<string>();
  for (const tid of plan.targetProvinceIds) {
    const city = campaign.cities[tid];
    if (city && city.countryId !== campaign.playerCountryId) {
      targetOwners.add(city.countryId);
    }
  }

  for (const ownerId of targetOwners) {
    const rel = campaign.relations[ownerId];
    if (!rel || rel.status !== 'war') {
      const ownerName = campaign.countries[ownerId]?.name ?? ownerId;
      return {
        ok: false,
        next: campaign,
        message: `${ownerName} ile savaş halinde değilsiniz! Plan hazır (+%${plan.planningBonus} bonus) — taarruz için önce Casus Belli ile Savaş İlan edin.`,
      };
    }
  }

  // Collect headquarters unit + all subordinate formations in its tree
  const participatingIds = new Set<string>([plan.armyId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const a of campaign.armies) {
      if (a.countryId === campaign.playerCountryId && a.parentId && participatingIds.has(a.parentId) && !participatingIds.has(a.id)) {
        participatingIds.add(a.id);
        expanded = true;
      }
    }
  }

  const targetIds = plan.targetProvinceIds.filter((tid) => Boolean(campaign.cities[tid]));
  if (targetIds.length === 0) {
    return { ok: false, next: campaign, message: 'Geçerli hedef eyalet bulunamadı.' };
  }

  let cursor = 0;
  const nextArmies = campaign.armies.map((a) => {
    if (!participatingIds.has(a.id)) return a;
    const assignedTarget = targetIds[cursor % targetIds.length];
    cursor += 1;
    return {
      ...a,
      order: 'battle_plan' as ArmyOrderType,
      targetProvinceId: assignedTarget,
      marchProgress: 0.08,
    };
  });

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${plan.name} başlatıldı! ${participatingIds.size} birlik (+%${plan.planningBonus} planlama bonusu) taarruza geçti.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      armies: nextArmies,
      battlePlans: campaign.battlePlans.map((p) =>
        p.id === planId ? { ...p, active: true } : p
      ),
      logs: [
        {
          id: `log-plan-exec-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'Genel Taarruz Planı Başlatıldı',
          detail: msg,
          tone: 'critical',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Determines whether a foreign army is revealed through Fog of War by
 * player Radar Towers (b_radar_tower), Airbases (b_airbase_uav), Border Armies,
 * War status, or Foreign Spy Network coverage >= 25%.
 */
export function isEnemyArmyRevealedByRadar(
  campaign: CampaignState,
  enemyArmy: ArmyUnit
): boolean {
  if (enemyArmy.countryId === campaign.playerCountryId) return true;
  const rel = campaign.relations[enemyArmy.countryId];
  const networkLevel = Math.max(
    rel?.intelNetworkLevel ?? 0,
    campaign.intelligence?.networks?.[enemyArmy.countryId]?.infiltration ?? 0
  );
  if (rel?.status === 'alliance' || networkLevel >= 25) return true;

  const enemyCity = campaign.cities[enemyArmy.provinceId];
  if (!enemyCity) return false;

  // Check player Radar Towers (extended 9.5 deg range) & Airbases (6.5 deg) & normal borders (3.4 deg)
  for (const city of Object.values(campaign.cities)) {
    if (city.countryId !== campaign.playerCountryId) continue;
    const hasRadar = city.buildings?.includes('b_radar_tower');
    const hasAirbase = city.buildings?.includes('b_airbase_uav');
    const dist = Math.hypot(city.lon - enemyCity.lon, city.lat - enemyCity.lat);
    if (hasRadar && dist <= 9.5) return true;
    if (hasAirbase && dist <= 6.2) return true;
    if (dist <= 3.2) return true;
  }

  return false;
}

// ============================================================================
// INTELLIGENCE AGENCY & SHADOW OPERATIONS ENGINE (MİT / CIA / MOSSAD / SVR ...)
// ============================================================================

function ensureTargetPartyShares(country: CountryData): PartyShare[] {
  if (country.partyShares && country.partyShares.length > 0) {
    return country.partyShares.map((p) => ({ ...p }));
  }
  const opp1 = country.oppositionParties?.[0] ?? 'Ana Muhalefet Bloğu';
  const opp2 = country.oppositionParties?.[1] ?? 'Diğer Partiler';
  return [
    { name: country.rulingParty, share: 48, color: '#eab308' },
    { name: opp1, share: 32, color: '#38bdf8' },
    { name: opp2, share: 20, color: '#64748b' },
  ];
}

function injectOrGrowProxyPartyShare(
  country: CountryData,
  proxyName: string,
  proxyColor: string,
  targetVoteShare: number
): PartyShare[] {
  const shares = ensureTargetPartyShares(country);
  const clampedTarget = Math.max(2, Math.min(65, Math.round(targetVoteShare)));
  const existingIdx = shares.findIndex((p) => p.name === proxyName);
  const prevShare = existingIdx >= 0 ? shares[existingIdx].share : 0;
  const delta = Math.max(0, clampedTarget - prevShare);

  const others = shares.filter((_, idx) => idx !== existingIdx);
  let remainingDrain = delta;
  const adjustedOthers = others.map((p, idx) => {
    // Erode ruling party first, then remaining blocs proportionally
    const maxCut = Math.max(0, p.share - 4);
    const desired = idx === 0 ? Math.ceil(remainingDrain * 0.65) : Math.ceil(remainingDrain * 0.35);
    const cut = Math.min(maxCut, Math.min(remainingDrain, desired));
    remainingDrain -= cut;
    return { ...p, share: p.share - cut };
  });

  if (remainingDrain > 0) {
    for (const p of adjustedOthers) {
      if (remainingDrain <= 0) break;
      const cut = Math.min(Math.max(0, p.share - 3), remainingDrain);
      p.share -= cut;
      remainingDrain -= cut;
    }
  }

  const othersTotal = adjustedOthers.reduce((s, p) => s + p.share, 0);
  const finalProxyShare = Math.max(2, 100 - othersTotal);

  return [
    ...adjustedOthers,
    { name: proxyName, share: finalProxyShare, color: proxyColor },
  ];
}

function getOrCreateTargetNetwork(
  campaign: CampaignState,
  targetCountryId: string
): TargetIntelNetwork {
  const existing = campaign.intelligence?.networks?.[targetCountryId];
  if (existing) return { ...existing };
  return {
    countryId: targetCountryId,
    infiltration: campaign.relations[targetCountryId]?.intelNetworkLevel ?? 0,
    assignedAgents: 0,
    activeMediaCampaign: false,
    doubleAgentBonus: 0,
  };
}

/**
 * Processes monthly intelligence network growth, monthly covert proxy funding,
 * active media campaigns, and foreign spy threat detection/progression.
 */
export function processIntelligenceSimulationTick(campaign: CampaignState): CampaignState {
  const intel = campaign.intelligence;
  const player = campaign.countries[campaign.playerCountryId];
  if (!intel || !player) return campaign;

  const cyber = intel.directorates.cyber ?? { id: 'cyber', level: 1, budget: 50 };
  const counter = intel.directorates.counterintel ?? { id: 'counterintel', level: 1, budget: 50 };
  const field = intel.directorates.field_agents ?? { id: 'field_agents', level: 1, budget: 50 };
  const foreignOps = intel.directorates.foreign_ops ?? { id: 'foreign_ops', level: 1, budget: 50 };

  let treasurySpent = Math.round(
    (cyber.budget + counter.budget + field.budget + foreignOps.budget) * 0.055
  );

  const nextCountries = { ...campaign.countries };
  const nextRelations = { ...campaign.relations };
  const nextNetworks = { ...intel.networks };
  const nextProxyParties = { ...intel.proxyParties };

  // 1. Passive Infiltration Growth from Assigned Field Agents & Cyber Directorate
  for (const [targetId, net] of Object.entries(nextNetworks)) {
    if (!nextCountries[targetId] || targetId === campaign.playerCountryId) continue;
    let inf = net.infiltration;
    if (net.assignedAgents > 0 && inf < 100) {
      const cyberGain = cyber.level + Math.round(cyber.budget / 45);
      const gain = Math.max(2, net.assignedAgents * 4 + cyberGain);
      inf = Math.min(100, inf + gain);
    }
    nextNetworks[targetId] = { ...net, infiltration: inf };

    if (nextRelations[targetId]) {
      nextRelations[targetId] = {
        ...nextRelations[targetId],
        intelNetworkLevel: inf,
      };
    }

    // Ongoing media disinformation gently erodes target stability
    if (net.activeMediaCampaign) {
      const tc = nextCountries[targetId];
      if (tc) {
        nextCountries[targetId] = {
          ...tc,
          stability: clampStat(tc.stability - 2),
          publicSupport: clampStat(tc.publicSupport - 2),
        };
      }
      treasurySpent += 12;
    }
  }

  // 2. Monthly Offshore Funding for Covert Proxy Parties
  for (const [targetId, party] of Object.entries(nextProxyParties)) {
    if (party.monthlyFunding <= 0) continue;
    const tc = nextCountries[targetId];
    if (!tc) continue;
    if (player.treasury - treasurySpent < party.monthlyFunding) continue;

    treasurySpent += party.monthlyFunding;
    const voteGain = party.monthlyFunding >= 90 ? 4 : party.monthlyFunding >= 50 ? 3 : 2;
    const nextShare = Math.min(60, party.voteShare + voteGain);
    const meta = PROXY_IDEOLOGY_META[party.ideology];

    nextProxyParties[targetId] = {
      ...party,
      voteShare: nextShare,
    };
    nextCountries[targetId] = {
      ...tc,
      partyShares: injectOrGrowProxyPartyShare(tc, party.name, meta.color, nextShare),
      stability: clampStat(tc.stability - 1),
    };
  }

  // 3. Foreign Spy Threats progression & passive Counterintel detection
  const counterStrength = counter.level * 12 + Math.round(counter.budget * 0.35);
  let intelLeak = 0;
  const nextThreats = intel.foreignThreats.map((threat) => {
    if (threat.status !== 'active') return threat;
    const progressStep = Math.max(1, 5 - Math.floor(counter.level * 0.8));
    const nextProgress = Math.min(100, threat.infiltrationProgress + progressStep);
    const autoDetected =
      threat.detected || (counterStrength >= 48 && nextProgress >= 42);
    if (nextProgress >= 75) {
      intelLeak += 1;
    }
    return {
      ...threat,
      infiltrationProgress: nextProgress,
      detected: autoDetected,
      discoveredTurn: autoDetected ? threat.discoveredTurn ?? campaign.turn : undefined,
    };
  });

  nextCountries[campaign.playerCountryId] = {
    ...player,
    treasury: Math.round(player.treasury - treasurySpent),
    intelNetwork: clampStat(player.intelNetwork - intelLeak),
  };

  return {
    ...campaign,
    countries: nextCountries,
    relations: nextRelations,
    intelligence: {
      ...intel,
      networks: nextNetworks,
      proxyParties: nextProxyParties,
      foreignThreats: nextThreats,
    },
  };
}

/** Upgrades one of the 4 Intelligence Directorates (Sv.1 -> Sv.5) */
export function upgradeIntelDirectorate(
  campaign: CampaignState,
  dirId: IntelDirectorateId
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const intel = campaign.intelligence;
  if (!player || !intel) return { ok: false, next: campaign, message: 'İstihbarat teşkilatı bulunamadı.' };

  const current = intel.directorates[dirId];
  if (!current) return { ok: false, next: campaign, message: 'Daire bulunamadı.' };
  if (current.level >= 5) {
    return { ok: false, next: campaign, message: 'Bu daire zaten azami (Sv. 5) seviyesinde.' };
  }

  const cost = getDirectorateUpgradeCost(dirId, current.level);
  if (player.treasury < cost) {
    return { ok: false, next: campaign, message: `Yetersiz hazine (Gerekli: ${cost} Altın).` };
  }

  const def = INTEL_DIRECTORATES.find((d) => d.id === dirId);
  const nextLevel = current.level + 1;
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${def?.name ?? dirId} Sv. ${nextLevel} seviyesine yükseltildi (-${cost} Altın).`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - cost),
          intelNetwork: clampStat(player.intelNetwork + 3),
        },
      },
      intelligence: {
        ...intel,
        directorates: {
          ...intel.directorates,
          [dirId]: { ...current, level: nextLevel },
        },
      },
      logs: [
        {
          id: `log-intel-upg-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'Teşkilat Modernizasyonu',
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Updates budget allocation (0..100) for one of the 4 Intelligence Directorates */
export function updateIntelDirectorateBudget(
  campaign: CampaignState,
  dirId: IntelDirectorateId,
  budget: number
): CampaignState {
  const intel = campaign.intelligence;
  if (!intel || !intel.directorates[dirId]) return campaign;
  const clamped = Math.max(0, Math.min(100, Math.round(budget)));
  return {
    ...campaign,
    intelligence: {
      ...intel,
      directorates: {
        ...intel.directorates,
        [dirId]: {
          ...intel.directorates[dirId],
          budget: clamped,
        },
      },
    },
  };
}

/** Assigns (+1) or recalls (-1) a field agent to/from a target country's infiltration network */
export function deployIntelAgent(
  campaign: CampaignState,
  targetCountryId: string,
  delta: 1 | -1
): { ok: boolean; next: CampaignState; message: string } {
  const intel = campaign.intelligence;
  const target = campaign.countries[targetCountryId];
  if (!intel || !target || targetCountryId === campaign.playerCountryId) {
    return { ok: false, next: campaign, message: 'Geçerli hedef ülke bulunamadı.' };
  }

  const net = getOrCreateTargetNetwork(campaign, targetCountryId);
  if (delta > 0) {
    const used = getAssignedAgentsCount(intel);
    const maxAgents = getMaxFieldAgents(intel);
    if (used >= maxAgents) {
      return {
        ok: false,
        next: campaign,
        message: `Aktif saha ajanı limiti dolu (${used}/${maxAgents}). Saha Ajanları Dairesini yükseltin.`,
      };
    }
    if (net.assignedAgents >= 4) {
      return {
        ok: false,
        next: campaign,
        message: `${target.name} içinde azami 4 saha ajanı görevlendirilebilir.`,
      };
    }
  } else if (net.assignedAgents <= 0) {
    return { ok: false, next: campaign, message: 'Bu ülkede geri çekilecek ajan yok.' };
  }

  const nextAgents = net.assignedAgents + delta;
  const immediateInf = delta > 0 ? Math.min(100, Math.max(net.infiltration, 8)) : net.infiltration;
  const currentRel = campaign.relations[targetCountryId] ?? {
    countryId: targetCountryId,
    score: 0,
    status: 'neutral' as DiplomaticStatus,
  };

  return {
    ok: true,
    message:
      delta > 0
        ? `${target.name} sahasına yeni ajan konuşlandırıldı (${nextAgents} aktif ajan).`
        : `${target.name} sahasından bir ajan merkeze çekildi (${nextAgents} aktif ajan).`,
    next: {
      ...campaign,
      relations: {
        ...campaign.relations,
        [targetCountryId]: {
          ...currentRel,
          intelNetworkLevel: immediateInf,
        },
      },
      intelligence: {
        ...intel,
        networks: {
          ...intel.networks,
          [targetCountryId]: {
            ...net,
            assignedAgents: nextAgents,
            infiltration: immediateInf,
          },
        },
      },
    },
  };
}

/** Immediately expands infiltration coverage (+25%) in a target country for Gold */
export function boostInfiltrationNetwork(
  campaign: CampaignState,
  targetCountryId: string
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const intel = campaign.intelligence;
  if (!player || !target || !intel || targetCountryId === campaign.playerCountryId) {
    return { ok: false, next: campaign, message: 'Hedef ülke bulunamadı.' };
  }

  const net = getOrCreateTargetNetwork(campaign, targetCountryId);
  if (net.infiltration >= 100) {
    return {
      ok: false,
      next: campaign,
      message: `${target.name} içinde zaten %100 Kozmik Oda sızması sağlandı.`,
    };
  }

  const costGold = 65;
  if (player.treasury < costGold) {
    return { ok: false, next: campaign, message: `Yetersiz hazine (Gerekli: ${costGold} Altın).` };
  }

  const nextInf = Math.min(100, net.infiltration + 25);
  const currentRel = campaign.relations[targetCountryId] ?? {
    countryId: targetCountryId,
    score: 0,
    status: 'neutral' as DiplomaticStatus,
  };
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const agency = getAgencyProfile(player);
  const msg = `${agency.agencyShort} ${target.name} sızma ağını %${nextInf} seviyesine yükseltti!`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - costGold),
          intelNetwork: clampStat(player.intelNetwork + 2),
        },
      },
      relations: {
        ...campaign.relations,
        [targetCountryId]: {
          ...currentRel,
          intelNetworkLevel: nextInf,
        },
      },
      intelligence: {
        ...intel,
        networks: {
          ...intel.networks,
          [targetCountryId]: {
            ...net,
            infiltration: nextInf,
          },
        },
      },
      logs: [
        {
          id: `log-inf-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Sızma Ağı · ${target.name} (%${nextInf})`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Creates a covert proxy political party inside a target country (requires >= 25% infiltration) */
export function createCovertProxyParty(
  campaign: CampaignState,
  targetCountryId: string,
  partyName: string,
  ideology: ProxyPartyIdeology
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const intel = campaign.intelligence;
  if (!player || !target || !intel || targetCountryId === campaign.playerCountryId) {
    return { ok: false, next: campaign, message: 'Hedef ülke bulunamadı.' };
  }

  const trimmed = partyName.trim();
  if (trimmed.length < 3) {
    return { ok: false, next: campaign, message: 'Paravan parti adı en az 3 karakter olmalıdır.' };
  }

  if (intel.proxyParties[targetCountryId]) {
    return {
      ok: false,
      next: campaign,
      message: `${target.name} içinde zaten aktif bir paravan partiniz bulunuyor.`,
    };
  }

  const net = getOrCreateTargetNetwork(campaign, targetCountryId);
  if (net.infiltration < 25) {
    return {
      ok: false,
      next: campaign,
      message: `Gizli siyasi parti kurmak için ${target.name} içinde en az %25 sızma ağı gerekli.`,
    };
  }

  const costGold = 120;
  if (player.treasury < costGold) {
    return { ok: false, next: campaign, message: `Yetersiz hazine (Gerekli: ${costGold} Altın).` };
  }

  const meta = PROXY_IDEOLOGY_META[ideology];
  const initialVote = Math.min(16, 8 + Math.floor(net.infiltration / 25));
  const proxyParty: CovertProxyParty = {
    id: `proxy-${targetCountryId.toLowerCase()}-${Date.now()}`,
    targetCountryId,
    name: trimmed,
    ideology,
    voteShare: initialVote,
    monthlyFunding: 25,
    foundedTurn: campaign.turn,
    exposed: false,
  };

  const nextPartyShares = injectOrGrowProxyPartyShare(target, trimmed, meta.color, initialVote);
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `${target.name} içinde "${trimmed}" paravan siyasi partisi kuruldu (%${initialVote} başlangıç oyu).`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - costGold),
          shadowInfluence: clampStat(player.shadowInfluence + 2),
        },
        [targetCountryId]: {
          ...target,
          partyShares: nextPartyShares,
          stability: clampStat(target.stability - 2),
        },
      },
      intelligence: {
        ...intel,
        proxyParties: {
          ...intel.proxyParties,
          [targetCountryId]: proxyParty,
        },
      },
      logs: [
        {
          id: `log-proxy-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Paravan Parti · ${target.name}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Sends covert black-money cash injection (burst) or configures monthly offshore funding for a proxy party */
export function fundCovertProxyParty(
  campaign: CampaignState,
  targetCountryId: string,
  mode: 'burst' | 'monthly',
  monthlyAmount?: 0 | 25 | 55 | 95
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const intel = campaign.intelligence;
  const party = intel?.proxyParties?.[targetCountryId];
  if (!player || !target || !intel || !party) {
    return { ok: false, next: campaign, message: 'Bu ülkede fonlanacak paravan parti bulunamadı.' };
  }

  if (mode === 'monthly') {
    const nextMonthly = monthlyAmount ?? 25;
    return {
      ok: true,
      message:
        nextMonthly === 0
          ? `${party.name} aylık gizli fonlaması durduruldu.`
          : `${party.name} aylık offshore fonu ${nextMonthly} Altın/ay olarak ayarlandı.`,
      next: {
        ...campaign,
        intelligence: {
          ...intel,
          proxyParties: {
            ...intel.proxyParties,
            [targetCountryId]: {
              ...party,
              monthlyFunding: nextMonthly,
            },
          },
        },
      },
    };
  }

  // One-shot covert black-money / crypto burst injection
  const burstCost = 110;
  if (player.treasury < burstCost) {
    return { ok: false, next: campaign, message: `Yetersiz hazine (Gerekli: ${burstCost} Altın).` };
  }

  const nextVote = Math.min(62, party.voteShare + 7);
  const meta = PROXY_IDEOLOGY_META[party.ideology];
  const nextPartyShares = injectOrGrowProxyPartyShare(target, party.name, meta.color, nextVote);
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const msg = `"${party.name}" hesabına gizli kripto/kara para aktarıldı! Oy oranı %${nextVote} oldu.`;

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - burstCost),
          shadowInfluence: clampStat(player.shadowInfluence + 2),
        },
        [targetCountryId]: {
          ...target,
          partyShares: nextPartyShares,
          stability: clampStat(target.stability - 3),
          publicSupport: clampStat(target.publicSupport - 4),
        },
      },
      intelligence: {
        ...intel,
        proxyParties: {
          ...intel.proxyParties,
          [targetCountryId]: {
            ...party,
            voteShare: nextVote,
          },
        },
      },
      logs: [
        {
          id: `log-fund-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Gizli Fonlama · ${target.name}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/**
 * Executes a high-risk covert operation (Coup, Assassination, Blackmail, Sabotage, Media Disinfo).
 * Computes exact Success% and Exposure% odds; rolls (or uses deterministic test rolls);
 * applies operation effects on success AND full Diplomatic Scandal consequences on exposure!
 */
export function launchSpyOperation(
  campaign: CampaignState,
  targetCountryId: string,
  opType: SpyOperationType,
  options?: {
    assassinationRole?: AssassinationTargetRole;
    rolls?: { successRoll: number; exposureRoll: number };
  }
): {
  ok: boolean;
  succeeded: boolean;
  exposed: boolean;
  next: CampaignState;
  message: string;
} {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const intel = campaign.intelligence;
  if (!player || !target || !intel || targetCountryId === campaign.playerCountryId) {
    return {
      ok: false,
      succeeded: false,
      exposed: false,
      next: campaign,
      message: 'Hedef ülke bulunamadı.',
    };
  }

  const role = options?.assassinationRole ?? 'chief_of_staff';
  const odds = computeOperationOdds(campaign, targetCountryId, opType, role);
  if (!odds.unlocked) {
    return {
      ok: false,
      succeeded: false,
      exposed: false,
      next: campaign,
      message: odds.lockReason ?? 'Operasyon şartları sağlanmadı.',
    };
  }

  const opMeta = SPY_OPERATIONS_CATALOG.find((o) => o.id === opType)!;
  const playerAgency = getAgencyProfile(player);
  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);

  const successRoll =
    options?.rolls?.successRoll ?? Math.floor(Math.random() * 100) + 1;
  const exposureRoll =
    options?.rolls?.exposureRoll ?? Math.floor(Math.random() * 100) + 1;

  const succeeded = successRoll <= odds.successChance;
  // Failed operations have slightly elevated exposure risk (+12%)
  const effectiveExposure = succeeded ? odds.exposureRisk : Math.min(95, odds.exposureRisk + 12);
  const exposed = exposureRoll <= effectiveExposure;

  const nextCountries = { ...campaign.countries };
  const nextCities = { ...campaign.cities };
  let nextArmies = campaign.armies.map((a) => ({ ...a }));
  const nextRelations = { ...campaign.relations };
  const nextNetworks = { ...intel.networks };
  const nextProxyParties = { ...intel.proxyParties };
  let nextScandals = [...intel.scandals];
  let nextPendingEvents = [...(campaign.pendingEvents ?? [])];

  const currentRel: DiplomaticRelation = nextRelations[targetCountryId] ?? {
    countryId: targetCountryId,
    score: 0,
    status: 'neutral',
  };
  const currentNet = getOrCreateTargetNetwork(campaign, targetCountryId);

  let updatedPlayer = {
    ...player,
    treasury: Math.round(player.treasury - odds.costTreasury),
    intelNetwork: clampStat(player.intelNetwork - odds.costIntel),
    shadowPoints: player.shadowPoints + 3,
  };
  let updatedTarget = { ...target };
  let updatedRel = { ...currentRel };
  let updatedNet = { ...currentNet };

  let outcomeSummary = '';

  if (succeeded) {
    updatedPlayer = {
      ...updatedPlayer,
      shadowInfluence: clampStat(updatedPlayer.shadowInfluence + 4),
    };

    switch (opType) {
      case 'media_disinfo': {
        updatedTarget = {
          ...updatedTarget,
          stability: clampStat(updatedTarget.stability - 9),
          publicSupport: clampStat(updatedTarget.publicSupport - 10),
        };
        updatedNet = { ...updatedNet, activeMediaCampaign: true };
        const proxy = nextProxyParties[targetCountryId];
        if (proxy) {
          const nextVote = Math.min(62, proxy.voteShare + 5);
          const pMeta = PROXY_IDEOLOGY_META[proxy.ideology];
          nextProxyParties[targetCountryId] = { ...proxy, voteShare: nextVote };
          updatedTarget = {
            ...updatedTarget,
            partyShares: injectOrGrowProxyPartyShare(updatedTarget, proxy.name, pMeta.color, nextVote),
          };
        }
        outcomeSummary = `${target.name} medyasında dezenformasyon dalgası başladı! Hedef istikrar -9, halk desteği -10.`;
        break;
      }

      case 'sabotage': {
        // Destroy a building/military facility in one of target's provinces if available
        const targetCities = Object.values(nextCities).filter((c) => c.countryId === targetCountryId);
        const cityWithBld = targetCities.find((c) => (c.buildings?.length ?? 0) > 0);
        let destroyedNote = 'savunma ikmal ağı ağır hasar aldı';
        if (cityWithBld && cityWithBld.buildings) {
          const removedId = cityWithBld.buildings[cityWithBld.buildings.length - 1];
          nextCities[cityWithBld.id] = {
            ...cityWithBld,
            buildings: cityWithBld.buildings.slice(0, -1),
            stability: clampStat(cityWithBld.stability - 10),
          };
          destroyedNote = `${cityWithBld.name} içindeki stratejik tesis (${removedId}) imha edildi`;
        }
        updatedTarget = {
          ...updatedTarget,
          militaryPower: clampStat(updatedTarget.militaryPower - 10, 5, 100),
          treasury: Math.max(0, Math.round(updatedTarget.treasury - 140)),
          stability: clampStat(updatedTarget.stability - 6),
        };
        nextArmies = nextArmies.map((a) =>
          a.countryId === targetCountryId
            ? { ...a, supply: Math.max(15, (a.supply ?? 85) - 25), morale: Math.max(25, (a.morale ?? 80) - 12) }
            : a
        );
        outcomeSummary = `Sabotaj başarılı! ${target.name} ${destroyedNote} (Ordu Gücü -10, Hazine -140).`;
        break;
      }

      case 'blackmail': {
        updatedPlayer = {
          ...updatedPlayer,
          treasury: Math.round(updatedPlayer.treasury + 150),
          prestige: updatedPlayer.prestige + 2,
        };
        updatedTarget = {
          ...updatedTarget,
          treasury: Math.max(0, Math.round(updatedTarget.treasury - 150)),
          stability: clampStat(updatedTarget.stability - 5),
        };
        updatedRel = {
          ...updatedRel,
          score: clampStat(updatedRel.score + 28, -100, 100),
          status: updatedRel.status === 'embargo' ? 'trade' : updatedRel.status,
          enemyCasusBelliAgainstPlayer: false,
          enemyCasusBelliReason: undefined,
        };
        outcomeSummary = `Gözdağı & Şantaj başarılı! ${target.leaderName} yönetimi geri adım attı: ambargo/CB iptal, +150 Altın taviz, ilişki +28.`;
        break;
      }

      case 'assassination': {
        const roleDef = ASSASSINATION_ROLES.find((r) => r.id === role)!;
        if (role === 'chief_of_staff') {
          updatedTarget = {
            ...updatedTarget,
            militaryPower: clampStat(updatedTarget.militaryPower - 14, 5, 100),
            stability: clampStat(updatedTarget.stability - 10),
          };
          nextArmies = nextArmies.map((a) =>
            a.countryId === targetCountryId
              ? { ...a, morale: Math.max(18, (a.morale ?? 80) - 25), strength: Math.max(2, Math.round(a.strength * 0.85)) }
              : a
          );
        } else if (role === 'intel_chief') {
          updatedTarget = {
            ...updatedTarget,
            intelNetwork: clampStat(updatedTarget.intelNetwork - 22, 5, 100),
            stability: clampStat(updatedTarget.stability - 9),
          };
          updatedNet = {
            ...updatedNet,
            infiltration: Math.min(100, updatedNet.infiltration + 15),
          };
        } else if (role === 'defense_minister') {
          updatedTarget = {
            ...updatedTarget,
            stability: clampStat(updatedTarget.stability - 12),
            militaryPower: clampStat(updatedTarget.militaryPower - 7, 5, 100),
          };
        } else {
          // head_of_state
          updatedTarget = {
            ...updatedTarget,
            leaderName: `${target.name} Geçici Konsey Başkanı`,
            leaderTitle: 'Geçici Devlet Başkanı',
            stability: clampStat(updatedTarget.stability - 24),
            publicSupport: clampStat(updatedTarget.publicSupport - 18),
          };
        }
        outcomeSummary = `Örtülü Tasfiye başarılı! ${target.name} — ${roleDef.label} gizemli bir kaza/saldırı ile etkisiz hale getirildi.`;
        break;
      }

      case 'coup': {
        const proxy = nextProxyParties[targetCountryId];
        const newRuling = proxy?.name ?? `${player.name} Yanlısı Ulusal Kurtuluş Konseyi`;
        const newLeader = `${target.name} Geçiş Hükümeti Lideri`;
        updatedTarget = {
          ...updatedTarget,
          rulingParty: newRuling,
          leaderName: newLeader,
          leaderTitle: 'Ulusal Geçiş Başkanı',
          stability: clampStat(Math.max(42, updatedTarget.stability - 14)),
          partyShares: [
            { name: newRuling, share: 58, color: '#10b981' },
            { name: target.rulingParty, share: 22, color: '#ef4444' },
            { name: 'Diğer Muhalefet', share: 20, color: '#64748b' },
          ],
        };
        updatedRel = {
          ...updatedRel,
          score: 85,
          status: 'alliance',
          casusBelli: false,
          enemyCasusBelliAgainstPlayer: false,
          enemyCasusBelliReason: undefined,
        };
        updatedNet = {
          ...updatedNet,
          puppetAligned: true,
        };
        updatedPlayer = {
          ...updatedPlayer,
          prestige: updatedPlayer.prestige + 6,
          shadowInfluence: clampStat(updatedPlayer.shadowInfluence + 8),
        };
        outcomeSummary = `DARBE BAŞARILI! ${target.name} hükümeti devrildi; "${newRuling}" iktidara geldi ve müttefik kukla rejim kuruldu!`;
        break;
      }
    }
  } else {
    outcomeSummary = `${target.name} üzerindeki "${opMeta.shortName}" operasyonu saha engelleri nedeniyle başarısız oldu.`;
  }

  // EXPOSURE -> SEVERE DIPLOMATIC SCANDAL!
  if (exposed) {
    const isMajorOp = opType === 'coup' || opType === 'assassination' || opType === 'sabotage';
    const relationFloor = isMajorOp ? -90 : -55;
    updatedRel = {
      ...updatedRel,
      score: Math.min(updatedRel.score - (isMajorOp ? 75 : 35), relationFloor),
      status: updatedRel.status === 'war' ? 'war' : 'embargo',
      enemyCasusBelliAgainstPlayer: true,
      enemyCasusBelliReason: `${playerAgency.agencyShort} Gizli Operasyon Skandalı (${opMeta.shortName})`,
    };
    updatedNet = {
      ...updatedNet,
      infiltration: Math.max(0, updatedNet.infiltration - 35),
      lastScandalTurn: campaign.turn,
    };
    updatedPlayer = {
      ...updatedPlayer,
      prestige: Math.max(0, updatedPlayer.prestige - (isMajorOp ? 3 : 1)),
      diplomacyPoints: Math.max(0, Number((updatedPlayer.diplomacyPoints - 4).toFixed(1))),
    };

    const scandalConseq = isMajorOp
      ? `Büyükelçiler geri çekildi, ticaret iptal edilip ambargo uygulandı (İlişki ${updatedRel.score}), ${target.name} savaş gerekçesi (Casus Belli) kazandı ve sızma ağımız -%35 darbe aldı.`
      : `Resmi diplomatik nota verildi, ambargo başlatıldı (İlişki ${updatedRel.score}) ve sızma ağımız -%35 geriledi.`;

    const scandalRecord: DiplomaticScandalRecord = {
      id: `scandal-${Date.now()}`,
      turn: campaign.turn,
      dateLabel,
      targetCountryId,
      targetCountryName: target.name,
      agencyShort: playerAgency.agencyShort,
      operationLabel: opMeta.name,
      consequences: scandalConseq,
    };
    nextScandals = [scandalRecord, ...nextScandals.slice(0, 14)];

    // Queue non-blocking Diplomatic Scandal crisis event into notification inbox!
    const scandalEvent: CrisisEvent = {
      id: `evt-scandal-${targetCountryId}-${campaign.turn}-${Date.now()}`,
      title: `DİPLOMATİK SKANDAL: ${playerAgency.agencyShort} Operasyonu İfşa Oldu!`,
      category: 'Diplomasi',
      severity: 'Kritik',
      minTurn: campaign.turn,
      description: `${target.name} karşı istihbaratı, ${playerAgency.agencyShort} tarafından yürütülen "${opMeta.name}" operasyonunu basına sızdırdı! Büyükelçiler geri çekildi ve uluslararası kamuoyunda ağır kriz patlak verdi.`,
      choices: [
        {
          id: 'scandal-deny',
          label: 'Kesin Dille Yalanla ("Haydut Hücre İddiası")',
          summary: 'İstihbarat -4 · Gölge +3 · Prestij Korunur',
          effects: {
            treasuryDelta: -10,
            stabilityDelta: -1,
            shadowInfluenceDelta: 3,
            intelDelta: -4,
            publicSupportDelta: 1,
            militaryDelta: 0,
          },
          outcomeText: `${playerAgency.agencyShort} iddiaları "dezenformasyon" olarak reddetti; gerilim yüksek kalmaya devam ediyor.`,
        },
        {
          id: 'scandal-scapegoat',
          label: 'Saha Şefini Görevden Al & Tazminat Öde',
          summary: 'Hazine -120 · İstikrar +2 · Kriz Yumuşar',
          effects: {
            treasuryDelta: -30,
            stabilityDelta: 2,
            shadowInfluenceDelta: -3,
            intelDelta: -2,
            publicSupportDelta: -1,
            militaryDelta: 0,
          },
          outcomeText: 'Diplomatik kriz kontrollü biçimde soğutuldu ancak teşkilat içi moral sarsıldı.',
        },
      ],
    };
    if (nextPendingEvents.length < 5) {
      nextPendingEvents = [scandalEvent, ...nextPendingEvents];
    }

    outcomeSummary += ` ⚠️ İFŞA OLDU! ${playerAgency.agencyShort} skandalı patlak verdi (${target.name} ambargo & Casus Belli)!`;
  }

  updatedRel.intelNetworkLevel = updatedNet.infiltration;
  nextCountries[campaign.playerCountryId] = updatedPlayer;
  nextCountries[targetCountryId] = updatedTarget;
  nextRelations[targetCountryId] = updatedRel;
  nextNetworks[targetCountryId] = updatedNet;

  return {
    ok: true,
    succeeded,
    exposed,
    message: outcomeSummary,
    next: {
      ...campaign,
      countries: nextCountries,
      cities: nextCities,
      armies: nextArmies,
      relations: nextRelations,
      pendingEvents: nextPendingEvents,
      operationsCount: campaign.operationsCount + 1,
      intelligence: {
        ...intel,
        networks: nextNetworks,
        proxyParties: nextProxyParties,
        scandals: nextScandals,
      },
      logs: [
        {
          id: `log-spyop-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: exposed
            ? `SKANDAL: ${opMeta.shortName} (${target.name})`
            : `${opMeta.shortName} · ${target.name}`,
          detail: outcomeSummary,
          tone: exposed ? 'critical' : succeeded ? 'positive' : 'warning',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Runs a domestic Counterintelligence Sweep to uncover hidden foreign sleeper agents */
export function runCounterIntelSweep(
  campaign: CampaignState
): { ok: boolean; revealedCount: number; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const intel = campaign.intelligence;
  if (!player || !intel) {
    return { ok: false, revealedCount: 0, next: campaign, message: 'Teşkilat bulunamadı.' };
  }

  const costGold = 70;
  if (player.treasury < costGold) {
    return {
      ok: false,
      revealedCount: 0,
      next: campaign,
      message: `Yetersiz hazine (Gerekli: ${costGold} Altın).`,
    };
  }

  const undetected = intel.foreignThreats.filter((t) => t.status === 'active' && !t.detected);
  const counterLevel = intel.directorates.counterintel?.level ?? 1;
  const maxReveal = Math.max(1, Math.min(undetected.length, counterLevel >= 3 ? 2 : 1));
  const toRevealIds = new Set(undetected.slice(0, maxReveal).map((t) => t.id));

  const nextThreats = intel.foreignThreats.map((t) =>
    toRevealIds.has(t.id)
      ? { ...t, detected: true, discoveredTurn: campaign.turn }
      : t
  );

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const playerAgency = getAgencyProfile(player);
  const msg =
    toRevealIds.size > 0
      ? `${playerAgency.agencyShort} Kontrespiyonaj süpürmesi ${toRevealIds.size} yabancı ajan hücresini deşifre etti!`
      : `Süpürme tamamlandı: Yeni gizli hücre tespit edilmedi (İç Güvenlik +3).`;

  return {
    ok: true,
    revealedCount: toRevealIds.size,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: Math.round(player.treasury - costGold),
          intelNetwork: clampStat(player.intelNetwork + 2),
        },
      },
      nationalIndices: {
        ...campaign.nationalIndices,
        internalSecurity: clampStat((campaign.nationalIndices?.internalSecurity ?? 75) + 3),
      },
      intelligence: {
        ...intel,
        foreignThreats: nextThreats,
        counterSweepCooldownTurn: campaign.turn,
      },
      logs: [
        {
          id: `log-sweep-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: 'Karşı Casusluk Süpürmesi',
          detail: msg,
          tone: toRevealIds.size > 0 ? 'warning' : 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}

/** Resolves a detected foreign spy cell via Capture & Interrogate, Turn Double Agent, or Expel & Expose */
export function resolveForeignSpyThreat(
  campaign: CampaignState,
  threatId: string,
  action: 'interrogate' | 'turn_double' | 'expel'
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const intel = campaign.intelligence;
  if (!player || !intel) {
    return { ok: false, next: campaign, message: 'Teşkilat bulunamadı.' };
  }

  const threat = intel.foreignThreats.find((t) => t.id === threatId);
  if (!threat || threat.status !== 'active' || !threat.detected) {
    return {
      ok: false,
      next: campaign,
      message: 'İşlem yapılacak tespit edilmiş yabancı ajan hücresi bulunamadı.',
    };
  }

  const dateLabel = formatTurnDate(campaign.year, campaign.month, campaign.day);
  const nextNetworks = { ...intel.networks };
  const nextRelations = { ...campaign.relations };
  let updatedPlayer = { ...player };
  let nextStatus: 'captured' | 'double_agent' | 'expelled' = 'captured';
  let msg = '';

  if (action === 'interrogate') {
    nextStatus = 'captured';
    updatedPlayer = {
      ...updatedPlayer,
      intelNetwork: clampStat(updatedPlayer.intelNetwork + 8),
      shadowPoints: updatedPlayer.shadowPoints + 4,
    };
    const origNet = getOrCreateTargetNetwork(campaign, threat.originCountryId);
    const boosted = Math.min(100, origNet.infiltration + 14);
    nextNetworks[threat.originCountryId] = { ...origNet, infiltration: boosted };
    if (nextRelations[threat.originCountryId]) {
      nextRelations[threat.originCountryId] = {
        ...nextRelations[threat.originCountryId],
        intelNetworkLevel: boosted,
      };
    }
    msg = `${threat.agencyShort} ajanı "${threat.codename}" yakalanıp sorgulandı! İstihbarat +8, ${threat.originCountryId} sızma +14%.`;
  } else if (action === 'turn_double') {
    nextStatus = 'double_agent';
    const origNet = getOrCreateTargetNetwork(campaign, threat.originCountryId);
    const boostedInf = Math.min(100, origNet.infiltration + 20);
    nextNetworks[threat.originCountryId] = {
      ...origNet,
      infiltration: boostedInf,
      doubleAgentBonus: Math.min(20, origNet.doubleAgentBonus + 10),
    };
    if (nextRelations[threat.originCountryId]) {
      nextRelations[threat.originCountryId] = {
        ...nextRelations[threat.originCountryId],
        intelNetworkLevel: boostedInf,
      };
    }
    updatedPlayer = {
      ...updatedPlayer,
      shadowInfluence: clampStat(updatedPlayer.shadowInfluence + 4),
    };
    msg = `${threat.agencyShort} ajanı "${threat.codename}" ÇİFT TARAFLI AJAN yapıldı! ${threat.originCountryId} sızma +20% ve ifşa riski -%10!`;
  } else {
    nextStatus = 'expelled';
    updatedPlayer = {
      ...updatedPlayer,
      prestige: updatedPlayer.prestige + 3,
      diplomacyPoints: Number((updatedPlayer.diplomacyPoints + 5).toFixed(1)),
      publicSupport: clampStat(updatedPlayer.publicSupport + 3),
    };
    const rel = nextRelations[threat.originCountryId];
    if (rel) {
      nextRelations[threat.originCountryId] = {
        ...rel,
        score: clampStat(rel.score - 22, -100, 100),
      };
    }
    msg = `${threat.agencyShort} hücresi "${threat.codename}" basına ifşa edilerek sınır dışı edildi! (+3 Prestij · +5 Diplomasi · +3 Halk).`;
  }

  return {
    ok: true,
    message: msg,
    next: {
      ...campaign,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: updatedPlayer,
      },
      relations: nextRelations,
      nationalIndices: {
        ...campaign.nationalIndices,
        internalSecurity: clampStat((campaign.nationalIndices?.internalSecurity ?? 75) + 4),
      },
      intelligence: {
        ...intel,
        networks: nextNetworks,
        foreignThreats: intel.foreignThreats.map((t) =>
          t.id === threatId ? { ...t, status: nextStatus } : t
        ),
      },
      logs: [
        {
          id: `log-ci-${Date.now()}`,
          turn: campaign.turn,
          dateLabel,
          title: `Kontrespiyonaj · ${threat.agencyShort}`,
          detail: msg,
          tone: 'positive',
        },
        ...campaign.logs.slice(0, 29),
      ],
    },
  };
}



