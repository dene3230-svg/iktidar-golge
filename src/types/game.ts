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
  regimeType?: string;
  ideology?: string;
  rulingParty?: string;
  nextElectionDate?: string;
  partyShares?: Array<{ name: string; share: number; color: string }>;
  bureaucracy?: number;
  publicSupport?: number;
  population: number;
  manpower: number;
  gdp: number;
  treasury: number;
  techPoints: number;
  stability: number;
  color: string;
  labelPoint: [number, number];
  description?: string;
  polygon?: [number, number][];
}

export interface CityData {
  id: string;
  countryId: string;
  name: string;
  isCapital: boolean;
  tier: 1 | 2 | 3;
  lon: number;
  lat: number;
  population?: number;
}

export interface SelectedProvinceInfo {
  id: string;
  name: string;
  countryIso3: string;
  lon: number;
  lat: number;
}

export interface SelectedMapEntity {
  country: CountryData;
  province: SelectedProvinceInfo | null;
}

export interface GameDate {
  year: number;
  month: number;
  day: number;
}

export type SimSpeed = 0 | 1 | 2 | 3;

export interface GameClockSnapshot {
  date: GameDate;
  speed: SimSpeed;
  elapsedDays: number;
}

export type SidebarModuleId =
  | 'governance'
  | 'ministries'
  | 'economy'
  | 'military'
  | 'diplomacy'
  | 'intelligence';

export interface SidebarModuleMeta {
  id: SidebarModuleId;
  shortLabel: string;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
}

export type AppScreen = 'country-select' | 'playing';

export type StrategicResourceId =
  | 'oil'
  | 'concrete'
  | 'timber'
  | 'steel'
  | 'rare_earth';

export interface StrategicResourceState {
  id: StrategicResourceId;
  name: string;
  category: string;
  unit: string;
  /** Natural domestic deposit richness (1..100) for the selected country */
  richness: number;
  /** Current accumulated stockpile */
  stockpile: number;
  /** Whether extraction/production is currently active */
  active: boolean;
  /** Whether this resource has national priority (+60% output) */
  prioritized: boolean;
  /** Effective daily output given active state, priority, and civilian factories */
  dailyOutput: number;
  /** Daily treasury value generated per unit produced */
  valuePerUnit: number;
}

export type HudMetricId =
  | 'treasury'
  | 'political_power'
  | 'stability'
  | 'population'
  | 'technology'
  | 'civilian_factories'
  | 'military_factories'
  | 'shipyards'
  | 'oil'
  | 'timber'
  | 'concrete'
  | 'steel'
  | 'rare_earth';

export type HudMetricCategory = 'governance' | 'industry' | 'resources';

export interface EconomySnapshot {
  countryId: string;
  treasury: number;
  dailyTreasuryDelta: number;
  politicalPower: number;
  dailyPoliticalPowerDelta: number;
  stability: number;
  population: number;
  manpower: number;
  techPoints: number;
  dailyTechDelta: number;
  civilianFactories: number;
  militaryFactories: number;
  shipyards: number;
  maxFactorySlots: number;
  civilianBuildCost: number;
  militaryBuildCost: number;
  constructionSpeedPct: number;
  dailyMilitaryOutput: number;
  resources: StrategicResourceState[];
  maxPriorities: number;
  activePriorityCount: number;
}

export type MapModeId = 'political' | 'diplomacy' | 'population' | 'growth' | 'industry';

export interface MapViewportRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  zoom: number;
}


