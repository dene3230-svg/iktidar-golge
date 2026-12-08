export type MapLayerMode = 'political' | 'stability' | 'shadow' | 'economy';

export type AppScreenState = 'boot' | 'title' | 'playing' | 'paused';

export type MinistryTab =
  | null
  | 'government'
  | 'ministries'
  | 'economy'
  | 'laws'
  | 'diplomacy'
  | 'military'
  | 'shadow';

export type TerrainType = 'Düzlük' | 'Dağlık' | 'Sahil' | 'Çöl' | 'Orman';

export interface VersionManifest {
  version: string;
  releaseDate: string;
  minAppVersion: string;
  channel: string;
  changelog: string;
  files: {
    countries: string;
    cities: string;
    events: string;
    config: string;
  };
}

export interface PartyShare {
  name: string;
  share: number;
  color: string;
}

export interface NationalSpirit {
  id: string;
  name: string;
  effect: string;
  icon: 'anchor' | 'shield' | 'users' | 'flame' | 'coins' | 'cpu' | 'eye';
}

export interface PoliticalPolicies {
  conscription: 'volunteer' | 'limited' | 'extensive' | 'service_by_requirement';
  tradeLaw: 'free_trade' | 'export_focus' | 'limited_exports' | 'closed_economy';
  economyLaw: 'civilian' | 'early_mobilization' | 'partial_mobilization' | 'war_economy';
  pressLaw: 'free_press' | 'regulated_media' | 'state_guidance';
}

export interface CountryData {
  id: string;
  iso2: string;
  isoNumeric: string;
  name: string;
  code: string;
  region: string;
  capitalId: string;
  leaderName: string;
  leaderTitle: string;
  leaderImageUrl?: string;
  intelligenceAgency?: string;
  intelligenceAgencyShort?: string;
  intelligenceChief?: string;
  intelligenceChiefTitle?: string;
  nextElectionDate?: string;
  rulingParty: string;
  oppositionParties: string[];
  partyShares?: PartyShare[];
  nationalSpirits?: NationalSpirit[];
  regimeType: string;
  ideology: string;
  religion: string;
  population: number;
  manpower: number;
  gdp: number;
  treasury: number;
  techPoints: number;
  stability: number;
  bureaucracy: number;
  diplomacyPoints: number;
  shadowInfluence: number;
  shadowPoints: number;
  militaryPower: number;
  intelNetwork: number;
  publicSupport: number;
  prestige: number;
  color: string;
  labelPoint: [number, number];
  description: string;
  polygon?: [number, number][];
}

export type CityCategory = 'capital' | 'metropolis' | 'military' | 'energy' | 'intel' | 'finance';

export interface CityData {
  id: string;
  countryId: string;
  name: string;
  isCapital: boolean;
  tier: 1 | 2 | 3;
  category: CityCategory;
  terrain: TerrainType;
  tradeGood: string;
  religion: string;
  religionShare: number;
  taxRate: number;
  economyShare: number;
  development: number;
  revoltRisk: number;
  maxSlots: number;
  buildings?: string[];
  lon: number;
  lat: number;
  population: number;
  economy: number;
  stability: number;
  shadowCell: number;
  strategicNote: string;
}

export interface BuildingDef {
  id: string;
  name: string;
  category?: 'military' | 'civilian';
  iconKey?: 'radar' | 'supply' | 'barracks' | 'airbase' | 'fortress' | 'factory' | 'tech' | 'intel' | 'port';
  cost: number;
  taxBonus: number;
  manpowerBonus: number;
  techBonus: number;
  intelBonus: number;
  defenseBonus: number;
  supplyBonus?: number;
  radarRange?: number;
  casBonus?: number;
  description: string;
}

export interface UnitTypeDef {
  id: 'infantry' | 'armor' | 'air' | 'navy' | 'cyber';
  name: string;
  costGold: number;
  costManpower: number;
  power: number;
  description: string;
}

export type ArmyEchelon = 'brigade' | 'division' | 'corps' | 'army';

export type BrigadeSubtype =
  | 'commando'
  | 'armored'
  | 'mechanized'
  | 'artillery'
  | 'airborne';

export type BattalionType =
  | 'infantry_bn'
  | 'tank_bn'
  | 'artillery_bn'
  | 'uav_co'
  | 'aa_bn'
  | 'logistics_co';

export type CommanderRank =
  | 'brigadier'
  | 'major_general'
  | 'lieutenant_general'
  | 'general';

export type CommanderTraitId =
  | 'armor_expert'
  | 'mountain_commando'
  | 'logistics_genius'
  | 'border_security'
  | 'artillery_master'
  | 'uav_joint_ops';

export interface MilitaryCommander {
  id: string;
  countryId: string;
  name: string;
  rank: CommanderRank;
  traitId: CommanderTraitId;
  traitName: string;
  traitBonusLabel: string;
  skill: number; // 1..6
  xp: number; // 0..100+
  assignedUnitId: string | null;
  accentColor: string;
}

export type ArmyOrderType =
  | 'idle'
  | 'border_patrol'
  | 'entrench'
  | 'high_alert'
  | 'rest_resupply'
  | 'battle_plan';

export interface UnitComposition {
  infantry_bn: number;
  tank_bn: number;
  artillery_bn: number;
  uav_co: number;
  aa_bn: number;
  logistics_co: number;
}

export interface DivisionTemplate {
  id: string;
  name: string;
  echelon: ArmyEchelon;
  brigadeSubtype: BrigadeSubtype;
  composition: UnitComposition;
  isDefault?: boolean;
}

export interface BattlePlan {
  id: string;
  armyId: string;
  name: string;
  color: string;
  frontlineProvinceIds: string[];
  targetProvinceIds: string[];
  planningBonus: number; // 0..30 (%)
  active: boolean;
}

export interface ArmyUnit {
  id: string;
  countryId: string;
  provinceId: string;
  name: string;
  echelon: ArmyEchelon;
  parentId: string | null;
  brigadeSubtype?: BrigadeSubtype;
  commanderId: string | null;
  commanderName: string;
  personnel: number;
  maxPersonnel: number;
  strength: number; // Legacy/display combat power rating derived from composition + personnel
  firepower: number;
  armor: number;
  speed: number;
  supplyUse: number;
  morale: number; // 0..100
  supply: number; // 0..100
  entrenchment: number; // 0..40 (%)
  experience: number; // 0..100
  order: ArmyOrderType;
  composition: UnitComposition;
  templateId?: string;
  unitType: UnitTypeDef['id'];
  targetProvinceId: string | null;
  marchProgress: number; // 0..1 when marching between provinces
}

export interface EconomyPolicy {
  incomeTax: number; // 5..45 %
  corporateTax: number; // 5..45 %
  vatTax: number; // 5..30 %
  interestRate: number; // 1..60 %
  budgetEducation: number; // 0..100
  budgetHealth: number; // 0..100
  budgetDefense: number; // 0..100
  budgetInfrastructure: number; // 0..100
  budgetRnd: number; // 0..100
  externalDebt: number;
  inflation: number;
}

export interface CabinetState {
  interior: string;
  foreign: string;
  treasury: string;
  defense: string;
  intelligence: string;
}

export interface SocialGroupsSupport {
  youth: number;
  workers: number;
  capital: number;
  conservatives: number;
  seculars: number;
}

export type DiplomaticStatus = 'neutral' | 'trade' | 'non_aggression' | 'alliance' | 'embargo' | 'war';

export type DiplomaticActionType =
  | 'improve_relations'
  | 'trade'
  | 'non_aggression'
  | 'alliance'
  | 'embargo'
  | 'fabricate_cb'
  | 'war'
  | 'peace'
  | 'establish_intel';

export interface DiplomaticRelation {
  countryId: string;
  score: number; // -100..100
  status: DiplomaticStatus;
  casusBelli?: boolean;
  casusBelliReason?: string;
  enemyCasusBelliAgainstPlayer?: boolean;
  enemyCasusBelliReason?: string;
  intelNetworkLevel?: number; // 0..100 foreign spy network coverage
}

export type IntelDirectorateId = 'cyber' | 'foreign_ops' | 'counterintel' | 'field_agents';

export interface IntelDirectorateState {
  id: IntelDirectorateId;
  level: number; // 1..5
  budget: number; // 0..100
}

export type ProxyPartyIdeology =
  | 'nationalist'
  | 'reformist'
  | 'populist'
  | 'regionalist';

export interface CovertProxyParty {
  id: string;
  targetCountryId: string;
  name: string;
  ideology: ProxyPartyIdeology;
  voteShare: number; // 1..65 %
  monthlyFunding: number; // 0 | 25 | 55 | 95 Gold/month
  foundedTurn: number;
  exposed: boolean;
}

export type SpyOperationType =
  | 'coup'
  | 'assassination'
  | 'blackmail'
  | 'sabotage'
  | 'media_disinfo';

export type AssassinationTargetRole =
  | 'chief_of_staff'
  | 'intel_chief'
  | 'defense_minister'
  | 'head_of_state';

export interface TargetIntelNetwork {
  countryId: string;
  infiltration: number; // 0..100
  assignedAgents: number; // 0..4
  activeMediaCampaign: boolean;
  doubleAgentBonus: number; // 0..20 exposure reduction from turned enemy moles
  puppetAligned?: boolean;
  lastScandalTurn?: number;
}

export interface ForeignSpyThreat {
  id: string;
  originCountryId: string;
  agencyShort: string;
  agencyFull: string;
  codename: string;
  targetSector: 'Genelkurmay' | 'Dışişleri' | 'Savunma Sanayii' | 'Enerji Altyapısı' | 'Medya & Siyaset';
  infiltrationProgress: number; // 10..100
  detected: boolean;
  status: 'active' | 'captured' | 'double_agent' | 'expelled';
  discoveredTurn?: number;
}

export interface DiplomaticScandalRecord {
  id: string;
  turn: number;
  dateLabel: string;
  targetCountryId: string;
  targetCountryName: string;
  agencyShort: string;
  operationLabel: string;
  consequences: string;
}

export interface IntelligenceAgencyState {
  directorates: Record<IntelDirectorateId, IntelDirectorateState>;
  networks: Record<string, TargetIntelNetwork>;
  proxyParties: Record<string, CovertProxyParty>; // keyed by targetCountryId
  foreignThreats: ForeignSpyThreat[];
  scandals: DiplomaticScandalRecord[];
  counterSweepCooldownTurn: number;
}

export interface EventChoiceEffects {
  treasuryDelta: number;
  stabilityDelta: number;
  shadowInfluenceDelta: number;
  intelDelta: number;
  publicSupportDelta: number;
  militaryDelta: number;
}

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  effects: EventChoiceEffects;
  outcomeText: string;
}

export interface CrisisEvent {
  id: string;
  title: string;
  category: 'Ekonomi' | 'İstihbarat' | 'Diplomasi' | 'İç Güvenlik' | 'Medya';
  severity: 'Düşük' | 'Orta' | 'Yüksek' | 'Kritik';
  minTurn: number;
  description: string;
  choices: EventChoice[];
}

export interface CovertOperationDef {
  id: string;
  name: string;
  description: string;
  costTreasury: number;
  costIntel: number;
  targetShadowDelta: number;
  targetStabilityDelta: number;
  playerShadowDelta: number;
  playerIntelDelta: number;
  playerStabilityDelta: number;
  treasuryReward?: number;
}

export interface LawDef {
  id: string;
  name: string;
  category: string;
  description: string;
  monthlyTreasury: number;
  monthlyStability: number;
  monthlyShadow: number;
  monthlyIntel: number;
  monthlySupport: number;
}

export interface GameBalanceConfig {
  schemaVersion: number;
  startingYear: number;
  startingMonth: number;
  startingDay?: number;
  turnMonthsStep: number;
  defaultCountryId: string;
  baseTaxMultiplier: number;
  shadowUpkeepFactor: number;
  victoryConditions: {
    minShadowInfluence: number;
    minStability: number;
    label: string;
  };
  defeatConditions: {
    maxCollapseStability: number;
    minBankruptTreasury: number;
    label: string;
  };
  buildings: BuildingDef[];
  unitTypes: UnitTypeDef[];
  covertOperations: CovertOperationDef[];
  laws: LawDef[];
}

export interface LiveDataBundle {
  manifest: VersionManifest;
  countries: CountryData[];
  cities: CityData[];
  events: CrisisEvent[];
  config: GameBalanceConfig;
  source: 'remote' | 'cache' | 'bundled-offline';
  syncedAt: string;
}

export interface OperationLogEntry {
  id: string;
  turn: number;
  dateLabel: string;
  title: string;
  detail: string;
  tone: 'neutral' | 'positive' | 'warning' | 'critical';
}

export type GovernanceLawCategory =
  | 'Ekonomi & Vergi'
  | 'İç Güvenlik & Adalet'
  | 'Basın & Dijital Medya'
  | 'Sosyal Politikalar'
  | 'Dış Politika & Göç'
  | 'Savunma & Teknoloji';

export type EnactmentMethod = 'decree' | 'parliament' | 'constitutional';

export interface GovernanceLawEffects {
  treasuryDelta?: number;
  stabilityDelta?: number;
  supportDelta?: number;
  securityDelta?: number;
  polarizationDelta?: number;
  inflationDelta?: number;
  unemploymentDelta?: number;
  shadowDelta?: number;
  militaryDelta?: number;
  diplomacyDelta?: number;
  techDelta?: number;
  monthlyTreasury?: number;
  monthlyStability?: number;
  monthlySupport?: number;
}

export interface GovernanceLawDef {
  id: string;
  name: string;
  category: GovernanceLawCategory;
  method: EnactmentMethod;
  requiredThresholdRatio?: number; // e.g., 0.501 (301/600), 0.6 (360/600), 0.667 (400/600)
  costTreasury: number;
  costBureaucracy: number;
  description: string;
  effects: GovernanceLawEffects;
  /** Ideological appeal modifiers (-1..+1) per parliamentary bloc */
  stance: {
    ruling: number;
    coalition: number;
    mainOpposition: number;
    nationalist: number;
    minorOpposition: number;
  };
}

export type ParliamentBloc =
  | 'ruling'
  | 'coalition'
  | 'mainOpposition'
  | 'nationalist'
  | 'minorOpposition';

export interface ParliamentPartySeat {
  id: string;
  name: string;
  shortName: string;
  seats: number;
  color: string;
  bloc: ParliamentBloc;
}

export interface ParliamentVotePartyBreakdown {
  partyId: string;
  partyName: string;
  shortName: string;
  color: string;
  totalSeats: number;
  yes: number;
  no: number;
  abstain: number;
}

export type LobbyDealType = 'budget_concession' | 'amendment_compromise' | 'shadow_pressure';

export interface ParliamentVoteResult {
  lawId: string;
  totalSeats: number;
  requiredYes: number;
  yesTotal: number;
  noTotal: number;
  abstainTotal: number;
  passed: boolean;
  referendumEligible?: boolean;
  lobbyBonusYes: number;
  appliedLobbyDeals: LobbyDealType[];
  breakdown: ParliamentVotePartyBreakdown[];
}

export interface NationalIndices {
  unemployment: number; // % 2..35
  polarization: number; // % 5..100
  internalSecurity: number; // % 5..100
}

export type MinistryId =
  | 'interior'
  | 'defense'
  | 'treasury'
  | 'foreign'
  | 'justice'
  | 'education'
  | 'health'
  | 'industry'
  | 'energy'
  | 'transport';

export interface MinistrySubUnit {
  id: string;
  name: string;
  role: string;
  baseReadiness: number;
}

export interface MinistryActionDef {
  id: string;
  ministryId: MinistryId;
  name: string;
  tag: 'Operasyon' | 'Alım & Tedarik' | 'Personel' | 'Proje' | 'Tedbir';
  description: string;
  costTreasury: number;
  costIntel?: number;
  costManpower?: number;
  maxExecutions?: number;
  effects: {
    stabilityDelta?: number;
    supportDelta?: number;
    securityDelta?: number;
    polarizationDelta?: number;
    inflationDelta?: number;
    unemploymentDelta?: number;
    militaryDelta?: number;
    techDelta?: number;
    diplomacyDelta?: number;
    intelDelta?: number;
    manpowerDelta?: number;
    treasuryDelta?: number;
    gdpDelta?: number;
    ministryLevelDelta?: number;
  };
}

export interface MinistryDepartmentDef {
  id: MinistryId;
  name: string;
  shortName: string;
  turkishMinister2026: string;
  genericTitle: string;
  mission: string;
  accentColor: string;
  subUnits: MinistrySubUnit[];
  actions: MinistryActionDef[];
}

export interface CampaignState {
  playerCountryId: string;
  turn: number;
  year: number;
  month: number;
  day: number;
  countries: Record<string, CountryData>;
  cities: Record<string, CityData>;
  armies: ArmyUnit[];
  commanders: MilitaryCommander[];
  divisionTemplates: DivisionTemplate[];
  battlePlans: BattlePlan[];
  economyPolicy: EconomyPolicy;
  cabinet: CabinetState;
  socialGroups: SocialGroupsSupport;
  relations: Record<string, DiplomaticRelation>;
  militaryTechLevel: number;
  activeFocusId: string | null;
  focusProgress: number;
  politicalPolicies: PoliticalPolicies;
  activeResearchSlots: string[];
  activeLawIds: string[];
  enactedGovernanceLaws: string[];
  nationalIndices: NationalIndices;
  parliamentSeats: ParliamentPartySeat[];
  ministryBudgets: Record<MinistryId, number>;
  ministryLevels: Record<MinistryId, number>;
  completedMinistryActions: Record<string, number>;
  intelligence: IntelligenceAgencyState;
  resolvedEventIds: string[];
  activeEvent: CrisisEvent | null;
  pendingEvents: CrisisEvent[];
  lastOutcomeText: string | null;
  operationsCount: number;
  logs: OperationLogEntry[];
  outcome: 'ongoing' | 'victory' | 'defeat';
  outcomeReason: string | null;
  dataVersion: string;
  /** Modern Age 2 Warfare, 8-class Arsenal, Expeditions & Returning Troops state */
  warfare: WarfareState;
}

// ==================== MODERN AGE 2 WARFARE & DETACHMENT SYSTEM ====================

export type WarUnitClassId =
  | 'infantry'
  | 'artillery'
  | 'apc'
  | 'tanks'
  | 'helicopters'
  | 'bombers'
  | 'submarines'
  | 'warships';

export type WarArmyCounts = Record<WarUnitClassId, number>;

export type ExpeditionStatus = 'en_route' | 'awaiting_battle' | 'returning';

export interface MilitaryExpedition {
  id: string;
  attackerCountryId: string;
  targetCountryId: string;
  targetCountryName: string;
  targetProvinceId: string | null;
  forces: WarArmyCounts;
  totalDays: number;
  daysRemaining: number;
  status: ExpeditionStatus;
  costGold: number;
  costSupply: number;
  originLon: number;
  originLat: number;
  targetLon: number;
  targetLat: number;
  unSanctioned: boolean;
  label: string;
}

export interface BattleResultReport {
  id: string;
  expeditionId: string;
  victory: boolean;
  attackerCountryId: string;
  attackerCountryName: string;
  attackerIso2: string;
  defenderCountryId: string;
  defenderCountryName: string;
  defenderIso2: string;
  attackerInitial: WarArmyCounts;
  attackerLosses: WarArmyCounts;
  attackerSurvivors: WarArmyCounts;
  defenderInitial: WarArmyCounts;
  defenderLosses: WarArmyCounts;
  defenderSurvivors: WarArmyCounts;
  conqueredProvinceNames: string[];
  conqueredCount: number;
  returnDays: number;
  turnsFought: number;
  summary: string;
}

export interface WarfareState {
  playerArsenal: WarArmyCounts;
  enemyArsenals: Record<string, WarArmyCounts>;
  expeditions: MilitaryExpedition[];
  lastBattleResult: BattleResultReport | null;
}

export type BattleTerrainType = 'plain' | 'hill' | 'forest' | 'river' | 'bridge' | 'coast';

export interface BattleDetachment {
  id: string;
  side: 'player' | 'enemy';
  index: 1 | 2 | 3;
  name: string;
  col: number;
  row: number;
  initialForces: WarArmyCounts;
  forces: WarArmyCounts;
  hasMoved: boolean;
  hasAttacked: boolean;
  eliminated: boolean;
}

export interface BattleStrikeLog {
  id: string;
  attackerId: string;
  attackerName: string;
  attackerSide: 'player' | 'enemy';
  targetId: string;
  targetName: string;
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  destroyed: WarArmyCounts;
  totalDestroyed: number;
  terrainBonusLabel: string | null;
  timestamp: number;
}

export interface TacticalBattleState {
  expeditionId: string;
  attackerCountryId: string;
  attackerCountryName: string;
  attackerIso2: string;
  defenderCountryId: string;
  defenderCountryName: string;
  defenderIso2: string;
  cols: number;
  rows: number;
  hasCoast: boolean;
  grid: BattleTerrainType[][];
  detachments: BattleDetachment[];
  turn: number;
  activeSide: 'player' | 'enemy';
  winner: 'player' | 'enemy' | null;
  recentLogs: BattleStrikeLog[];
  lastDestroyedBanner: BattleStrikeLog | null;
}

export interface SaveSlotMeta {
  slotId: number;
  savedAt: string;
  countryId: string;
  countryName: string;
  turn: number;
  dateLabel: string;
  treasury: number;
  stability: number;
  shadowInfluence: number;
  dataVersion: string;
}

export interface SaveSlotRecord {
  meta: SaveSlotMeta;
  campaign: CampaignState;
}

export interface GameSettings {
  sfxEnabled: boolean;
  sfxVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  notificationsEnabled: boolean;
  remoteBaseUrl: string;
}

export interface SelectionTarget {
  type: 'country' | 'city';
  id: string;
}

export interface MapPulse {
  id: string;
  lon: number;
  lat: number;
  color: string;
  createdAt: number;
  durationMs: number;
}
