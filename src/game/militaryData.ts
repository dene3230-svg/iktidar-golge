import type { CountryData } from '../types/game';
import { getCountryIndustrialProvinces, type IndustrialProvinceDef } from './economyData';
import { resolveOffshoreSeaAnchor } from './seaZones';
import { isLandlockedCountry } from './worldCountryCatalog';

export type ForceBranchId = 'land' | 'air' | 'navy' | 'air_defense';

export type MilitaryUnitId =
  | 'mechanized'
  | 'commando'
  | 'altay'
  | 'firtina'
  | 'pars'
  | 'kaan'
  | 'f16'
  | 'siha'
  | 'atak'
  | 'frigate'
  | 'submarine'
  | 'anadolu'
  | 'usv'
  | 'siper'
  | 'hisar'
  | 'korkut'
  | 'tayfun';

export interface ForceBranchMeta {
  id: ForceBranchId;
  name: string;
  shortName: string;
  accentHex: string;
  badgeCode: string;
  brigadePrefix: string;
  description: string;
}

export interface MilitaryUnitDef {
  id: MilitaryUnitId;
  branch: ForceBranchId;
  name: string;
  shortName: string;
  designation: string;
  roleSummary: string;
  treasuryCost: number;
  manpowerCost: number;
  oilCost: number;
  steelCost: number;
  buildDays: number;
  attack: number;
  defense: number;
  speed: number;
  piercing: number;
  maxHp: number;
  navalOnly?: boolean;
  isAirUnit?: boolean;
  isSiha?: boolean;
  isAirDefense?: boolean;
  airDefensePower?: number;
  isBallisticMissile?: boolean;
  missileStrikePower?: number;
}

export interface UnitStackItem {
  unitId: MilitaryUnitId;
  count: number;
}

export interface DeploymentBase {
  id: string;
  name: string;
  countryIso3: string;
  lon: number;
  lat: number;
  coastal: boolean;
  terrain: 'plain' | 'mountain' | 'urban' | 'coastal';
}

export interface BrigadeMovementOrder {
  targetProvinceId: string;
  targetProvinceName: string;
  targetCountryIso3: string;
  startLon: number;
  startLat: number;
  targetLon: number;
  targetLat: number;
  totalDays: number;
  elapsedDays: number;
  orderKind: 'move' | 'assault' | 'naval_move' | 'naval_assault' | 'air_transfer';
  embarkedSeaTransit?: boolean;
}

export interface AirMissionOrder {
  kind: 'patrol' | 'airstrike';
  targetDomain: 'land' | 'sea';
  targetName: string;
  targetCountryIso3?: string;
  targetLon: number;
  targetLat: number;
  remainingDays: number;
}

export interface EnemyNavalFleet {
  id: string;
  ownerCountryId: string;
  ownerIso2: string;
  ownerName: string;
  ownerColor: string;
  name: string;
  seaZoneId: string;
  seaZoneName: string;
  lon: number;
  lat: number;
  shipCount: number;
  powerRating: number;
  hpPct: number;
  destroyed: boolean;
}

export interface BrigadeEntity {
  id: string;
  ownerCountryId: string;
  ownerIso2: string;
  ownerName: string;
  ownerColor: string;
  name: string;
  branch: ForceBranchId;
  domain: 'land' | 'sea' | 'air';
  provinceId: string;
  provinceName: string;
  seaZoneId?: string;
  lon: number;
  lat: number;
  units: UnitStackItem[];
  hpPct: number;
  organizationPct: number;
  fortified: boolean;
  movement: BrigadeMovementOrder | null;
  airMission: AirMissionOrder | null;
  battleId: string | null;
  missileCooldownDays: number;
  bombardCooldownDays: number;
}

export interface TrainingJob {
  id: string;
  unitId: MilitaryUnitId;
  unitName: string;
  branch: ForceBranchId;
  provinceId: string;
  provinceName: string;
  lon: number;
  lat: number;
  mode: 'attach' | 'new';
  targetBrigadeId?: string;
  targetBrigadeName?: string;
  totalDays: number;
  progressDays: number;
  cost: {
    treasury: number;
    manpower: number;
    oil: number;
    steel: number;
  };
}

export interface WarState {
  enemyCountryId: string;
  enemyIso2: string;
  enemyName: string;
  enemyColor: string;
  startedDay: number;
  frontlineCity: string;
  frontlineLon: number;
  frontlineLat: number;
  terrain: 'plain' | 'mountain' | 'urban' | 'coastal';
  enemyCoastal: boolean;
  enemySeaZoneId?: string;
  enemySeaZoneName?: string;
  enemyNavalLon?: number;
  enemyNavalLat?: number;
  enemyGarrisonPower: number;
  enemyMaxPower: number;
  enemyAirDefensePower: number;
  enemyFortified: boolean;
  blockaded: boolean;
  playerCaptured: boolean;
  warScorePct: number;
  playerCasualties: number;
  enemyCasualties: number;
  occupiedProvincesCount: number;
}

export interface ActiveBattle {
  id: string;
  domain: 'land' | 'naval';
  enemyCountryId: string;
  enemyIso2: string;
  enemyName: string;
  provinceId?: string;
  provinceName: string;
  lon: number;
  lat: number;
  terrain: 'plain' | 'mountain' | 'urban' | 'coastal' | 'sea';
  attackerBrigadeIds: string[];
  attackerPower: number;
  defenderPower: number;
  airSupportBonusPct: number;
  enemyAirDefensePower: number;
  attackerAirLossPct: number;
  terrainDefenseBonusPct: number;
  fortificationBonusPct: number;
  progressPct: number;
  daysElapsed: number;
  attackerCasualties: number;
  defenderCasualties: number;
  missileStrikesHit: number;
  status: 'active' | 'victory' | 'defeat';
}

export interface CombatReport {
  id: string;
  day: number;
  severity: 'info' | 'victory' | 'warning' | 'strike';
  title: string;
  detail: string;
}

export interface NeighborFlashpoint {
  countryId: string;
  iso2: string;
  name: string;
  color: string;
  lon: number;
  lat: number;
  distanceKm: number;
  estimatedDefensePower: number;
  estimatedAirDefense: number;
  terrain: 'plain' | 'mountain' | 'urban' | 'coastal';
  atWar: boolean;
}

export const FORCE_BRANCHES: ForceBranchMeta[] = [
  {
    id: 'land',
    name: 'Kara Kuvvetleri Komutanlığı',
    shortName: 'Kara Kuvvetleri',
    accentHex: '#10b981',
    badgeCode: 'KKK',
    brigadePrefix: 'Tugay',
    description: 'Zırhlı, mekanize, komando ve ateş destek birlikleriyle kara hakimiyeti.',
  },
  {
    id: 'air',
    name: 'Hava Kuvvetleri Komutanlığı',
    shortName: 'Hava Kuvvetleri',
    accentHex: '#38bdf8',
    badgeCode: 'HVK',
    brigadePrefix: 'Hava Filosu',
    description: '5. nesil savaş uçakları, SİHA filoları ve yakın hava desteği.',
  },
  {
    id: 'navy',
    name: 'Deniz Kuvvetleri Komutanlığı',
    shortName: 'Deniz Kuvvetleri',
    accentHex: '#6366f1',
    badgeCode: 'DZK',
    brigadePrefix: 'Donanma Filosu',
    description: 'Sadece kıyı illeri ve tersanelerde üretilen Mavi Vatan vurucu güçleri.',
  },
  {
    id: 'air_defense',
    name: 'Hava & Füze Savunma',
    shortName: 'Hava Savunma',
    accentHex: '#f59e0b',
    badgeCode: 'HFS',
    brigadePrefix: 'Savunma Bataryası',
    description: 'Çelik Kubbe katmanlı hava savunma ağı ve stratejik balistik füzeler.',
  },
];

export const MILITARY_UNITS: MilitaryUnitDef[] = [
  // 1. KARA KUVVETLERİ (5)
  {
    id: 'mechanized',
    branch: 'land',
    name: 'Mekanize Piyade Taburu',
    shortName: 'Mekanize Piyade',
    designation: 'ZMA-15 / ACV-15',
    roleSummary: 'Cephe tutma, şehir muharebesi ve geniş hat ilerleyişinin ana omurgası.',
    treasuryCost: 24,
    manpowerCost: 900,
    oilCost: 28,
    steelCost: 42,
    buildDays: 10,
    attack: 58,
    defense: 72,
    speed: 62,
    piercing: 42,
    maxHp: 100,
  },
  {
    id: 'commando',
    branch: 'land',
    name: 'Özel Kuvvetler / Komando Taburu',
    shortName: 'Bordo Bereliler',
    designation: 'ÖKK / Dağ Komando',
    roleSummary: 'Dağlık arazide yüksek taarruz, sızma ve tahkimat kırma uzmanlığı.',
    treasuryCost: 34,
    manpowerCost: 550,
    oilCost: 22,
    steelCost: 30,
    buildDays: 14,
    attack: 88,
    defense: 78,
    speed: 82,
    piercing: 66,
    maxHp: 100,
  },
  {
    id: 'altay',
    branch: 'land',
    name: 'Ana Muharebe Tank Taburu',
    shortName: 'ALTAY / Leopard 2A4',
    designation: 'ALTAY T1 / 120mm',
    roleSummary: 'Yüksek zırh koruması ve ağır ateş gücüyle düşman cephelerini yarma.',
    treasuryCost: 52,
    manpowerCost: 650,
    oilCost: 68,
    steelCost: 115,
    buildDays: 16,
    attack: 112,
    defense: 96,
    speed: 68,
    piercing: 98,
    maxHp: 100,
  },
  {
    id: 'firtina',
    branch: 'land',
    name: 'Kundağı Motorlu Topçu & ÇNRA Bataryası',
    shortName: 'FIRTINA-2 / TRG-300',
    designation: 'T-155 / KAPLAN ÇNRA',
    roleSummary: 'Uzun menzilli ateş desteğiyle taarruz öncesi düşman tahkimatlarını eritir.',
    treasuryCost: 44,
    manpowerCost: 480,
    oilCost: 52,
    steelCost: 92,
    buildDays: 13,
    attack: 104,
    defense: 54,
    speed: 58,
    piercing: 86,
    maxHp: 100,
  },
  {
    id: 'pars',
    branch: 'land',
    name: 'Zırhlı Tanksavar & Keşif Bölüğü',
    shortName: 'PARS / ALTUĞ',
    designation: '8x8 OMTAS / UMTAS',
    roleSummary: 'Yüksek süratli kanat kuşatması ve düşman tank taburlarına karşı zırh delici av.',
    treasuryCost: 32,
    manpowerCost: 420,
    oilCost: 40,
    steelCost: 64,
    buildDays: 11,
    attack: 74,
    defense: 66,
    speed: 92,
    piercing: 108,
    maxHp: 100,
  },

  // 2. HAVA KUVVETLERİ (4)
  {
    id: 'kaan',
    branch: 'air',
    name: '5. Nesil Muharip Uçak Filosu',
    shortName: 'KAAN 5. Nesil',
    designation: 'TF-X KAAN Stealth',
    roleSummary: 'Düşük radar görünürlüğü ile hava üstünlüğü ve derin stratejik taarruz.',
    treasuryCost: 92,
    manpowerCost: 320,
    oilCost: 95,
    steelCost: 130,
    buildDays: 24,
    attack: 148,
    defense: 114,
    speed: 145,
    piercing: 132,
    maxHp: 100,
    isAirUnit: true,
  },
  {
    id: 'f16',
    branch: 'air',
    name: 'Çok Maksatlı Av-Bombardıman Filosu',
    shortName: 'F-16 Blok 70',
    designation: 'F-16V / ÖZGÜR AESA',
    roleSummary: 'Hava-hava önleme ve cephe hatlarına hassas mühimmatlı yakın hava desteği.',
    treasuryCost: 68,
    manpowerCost: 340,
    oilCost: 82,
    steelCost: 96,
    buildDays: 18,
    attack: 116,
    defense: 92,
    speed: 132,
    piercing: 104,
    maxHp: 100,
    isAirUnit: true,
  },
  {
    id: 'siha',
    branch: 'air',
    name: 'Taarruz İHA / SİHA Filosu',
    shortName: 'AKINCI / KIZILELMA / ANKA-3',
    designation: 'SİHA Taarruz Kolları',
    roleSummary: 'Düşük insan gücü maliyetiyle kesintisiz keşif, radar bastırma ve nokta atışı.',
    treasuryCost: 48,
    manpowerCost: 180,
    oilCost: 48,
    steelCost: 66,
    buildDays: 12,
    attack: 102,
    defense: 62,
    speed: 112,
    piercing: 110,
    maxHp: 100,
    isAirUnit: true,
    isSiha: true,
  },
  {
    id: 'atak',
    branch: 'air',
    name: 'Ağır Taarruz Helikopter Filosu',
    shortName: 'ATAK / ATAK-2',
    designation: 'T129 / T929 Ağır Sınıf',
    roleSummary: 'Kara tugaylarına doğrudan alçak irtifa ateş desteği ve anti-zırh süpürme.',
    treasuryCost: 54,
    manpowerCost: 260,
    oilCost: 64,
    steelCost: 78,
    buildDays: 15,
    attack: 98,
    defense: 74,
    speed: 104,
    piercing: 116,
    maxHp: 100,
    isAirUnit: true,
  },

  // 3. DENİZ KUVVETLERİ (4 - Kıyı & Tersane Zorunlu)
  {
    id: 'frigate',
    branch: 'navy',
    name: 'İSTİF / BARBAROS Sınıfı Fırkateyn',
    shortName: 'İSTİF Fırkateyn',
    designation: 'TCG İSTANBUL / MİLGEM',
    roleSummary: 'ATMACA gemisavar ve MİDLAS dikey atım sistemiyle deniz kontrolü.',
    treasuryCost: 76,
    manpowerCost: 420,
    oilCost: 88,
    steelCost: 145,
    buildDays: 22,
    attack: 118,
    defense: 110,
    speed: 74,
    piercing: 102,
    maxHp: 100,
    navalOnly: true,
    airDefensePower: 28,
  },
  {
    id: 'submarine',
    branch: 'navy',
    name: 'REİS / MİLDEN Sınıfı Denizaltı',
    shortName: 'REİS / MİLDEN',
    designation: 'AIP Havadan Bağımsız',
    roleSummary: 'Sessiz stratejik pusu, düşman donanma ablukası ve kıyı hedeflerine füze.',
    treasuryCost: 84,
    manpowerCost: 280,
    oilCost: 62,
    steelCost: 138,
    buildDays: 24,
    attack: 134,
    defense: 88,
    speed: 66,
    piercing: 138,
    maxHp: 100,
    navalOnly: true,
  },
  {
    id: 'anadolu',
    branch: 'navy',
    name: 'Çok Maksatlı Amfibi Hücum Gemisi',
    shortName: 'TCG ANADOLU (SİHA Gemisi)',
    designation: 'L-400 LHD / TB3 Güverte',
    roleSummary: 'Deniz aşırı güç aktarımı, yüzer SİHA üssü ve amfibi harekat komuta gemisi.',
    treasuryCost: 128,
    manpowerCost: 780,
    oilCost: 125,
    steelCost: 210,
    buildDays: 30,
    attack: 142,
    defense: 148,
    speed: 60,
    piercing: 112,
    maxHp: 100,
    navalOnly: true,
    airDefensePower: 34,
  },
  {
    id: 'usv',
    branch: 'navy',
    name: 'Hücumbot ve SİDA Sürü Filosu',
    shortName: 'ULAQ / MARLİN SİDA',
    designation: 'Asimetrik Sürü Filosu',
    roleSummary: 'Boğazlar ve adalar denizinde yüksek süratli sürü saldırısı ve elektronik harp.',
    treasuryCost: 40,
    manpowerCost: 160,
    oilCost: 44,
    steelCost: 72,
    buildDays: 12,
    attack: 88,
    defense: 64,
    speed: 108,
    piercing: 92,
    maxHp: 100,
    navalOnly: true,
  },

  // 4. HAVA VE FÜZE SAVUNMA SİSTEMLERİ (4)
  {
    id: 'siper',
    branch: 'air_defense',
    name: 'Çelik Kubbe / SİPER Uzun Menzilli Hava Savunma',
    shortName: 'SİPER Çelik Kubbe',
    designation: 'SİPER Blok 1-2 (150km)',
    roleSummary: 'Bölgesel hava sahası kalkanı; düşman jet ve balistik füzelerini yüksek irtifada önler.',
    treasuryCost: 78,
    manpowerCost: 300,
    oilCost: 52,
    steelCost: 104,
    buildDays: 18,
    attack: 44,
    defense: 138,
    speed: 44,
    piercing: 124,
    maxHp: 100,
    isAirDefense: true,
    airDefensePower: 96,
  },
  {
    id: 'hisar',
    branch: 'air_defense',
    name: 'HİSAR-O+ / HİSAR-A+ Hava Savunma Sistemi',
    shortName: 'HİSAR-O+ / A+',
    designation: 'Orta & Alçak İrtifa Ağ',
    roleSummary: 'Tugay ve stratejik tesisleri taarruz uçakları ile seyir füzelerinden korur.',
    treasuryCost: 52,
    manpowerCost: 240,
    oilCost: 38,
    steelCost: 74,
    buildDays: 14,
    attack: 36,
    defense: 108,
    speed: 56,
    piercing: 96,
    maxHp: 100,
    isAirDefense: true,
    airDefensePower: 68,
  },
  {
    id: 'korkut',
    branch: 'air_defense',
    name: 'KORKUT & EJDERHA Anti-İHA / Yakın Savunma',
    shortName: 'KORKUT / EJDERHA',
    designation: '35mm ATOM + HPM Anti-İHA',
    roleSummary: 'Düşman SİHA sürüleri, kamikaze dronlar ve alçak irtifa helikopterlere karşı zırhlı kalkan.',
    treasuryCost: 38,
    manpowerCost: 210,
    oilCost: 32,
    steelCost: 62,
    buildDays: 11,
    attack: 48,
    defense: 92,
    speed: 68,
    piercing: 82,
    maxHp: 100,
    isAirDefense: true,
    airDefensePower: 58,
  },
  {
    id: 'tayfun',
    branch: 'air_defense',
    name: 'TAYFUN / BORA Balistik Füze Bataryası',
    shortName: 'TAYFUN / BORA',
    designation: '560+ km Taktik Balistik',
    roleSummary: 'Düşman cephe gerisi, hava savunma bataryaları ve tahkimatlarını doğrudan vurur.',
    treasuryCost: 86,
    manpowerCost: 260,
    oilCost: 66,
    steelCost: 118,
    buildDays: 20,
    attack: 162,
    defense: 48,
    speed: 52,
    piercing: 154,
    maxHp: 100,
    isBallisticMissile: true,
    missileStrikePower: 140,
  },
];

export const MILITARY_UNIT_BY_ID: Record<MilitaryUnitId, MilitaryUnitDef> = Object.fromEntries(
  MILITARY_UNITS.map((u) => [u.id, u])
) as Record<MilitaryUnitId, MilitaryUnitDef>;

export const FORCE_BRANCH_BY_ID: Record<ForceBranchId, ForceBranchMeta> = Object.fromEntries(
  FORCE_BRANCHES.map((b) => [b.id, b])
) as Record<ForceBranchId, ForceBranchMeta>;

export function getUnitsByBranch(branch: ForceBranchId): MilitaryUnitDef[] {
  return MILITARY_UNITS.filter((u) => u.branch === branch);
}

export function computeBrigadeStats(brigade: Pick<BrigadeEntity, 'units' | 'hpPct' | 'fortified'>): {
  totalBattalions: number;
  attack: number;
  defense: number;
  speed: number;
  piercing: number;
  airDefensePower: number;
  powerRating: number;
  hasBallisticMissiles: boolean;
  missileStrikePower: number;
  airSupportPower: number;
  sihaShare: number;
} {
  let totalBattalions = 0;
  let attack = 0;
  let defense = 0;
  let piercing = 0;
  let speedSum = 0;
  let airDefensePower = 0;
  let missileStrikePower = 0;
  let airSupportPower = 0;
  let sihaUnits = 0;
  let airUnits = 0;

  for (const item of brigade.units) {
    if (item.count <= 0) continue;
    const def = MILITARY_UNIT_BY_ID[item.unitId];
    if (!def) continue;
    totalBattalions += item.count;
    attack += def.attack * item.count;
    defense += def.defense * item.count;
    piercing += def.piercing * item.count;
    speedSum += def.speed * item.count;
    if (def.airDefensePower) {
      airDefensePower += def.airDefensePower * item.count;
    }
    if (def.isBallisticMissile && def.missileStrikePower) {
      missileStrikePower += def.missileStrikePower * item.count;
    }
    if (def.isAirUnit) {
      airUnits += item.count;
      airSupportPower += def.attack * item.count;
      if (def.isSiha) sihaUnits += item.count;
    }
  }

  const hpFactor = Math.max(0.15, brigade.hpPct / 100);
  const fortBonus = brigade.fortified ? 1.35 : 1.0;
  const effAttack = Math.round(attack * hpFactor);
  const effDefense = Math.round(defense * hpFactor * fortBonus);
  const avgSpeed = totalBattalions > 0 ? Math.round(speedSum / totalBattalions) : 60;
  const avgPiercing = totalBattalions > 0 ? Math.round(piercing / totalBattalions) : 50;
  const powerRating = Math.max(
    10,
    Math.round((effAttack * 0.55 + effDefense * 0.45) * 0.85)
  );

  return {
    totalBattalions,
    attack: effAttack,
    defense: effDefense,
    speed: avgSpeed,
    piercing: avgPiercing,
    airDefensePower: Math.round(airDefensePower * hpFactor),
    powerRating,
    hasBallisticMissiles: missileStrikePower > 0,
    missileStrikePower: Math.round(missileStrikePower * hpFactor),
    airSupportPower: Math.round(airSupportPower * hpFactor),
    sihaShare: airUnits > 0 ? sihaUnits / airUnits : 0,
  };
}

export function haversineKm(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeTransitDays(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
  brigadeSpeed: number
): number {
  const km = haversineKm(lon1, lat1, lon2, lat2);
  if (km < 45) return 1;
  const speedKmPerDay = Math.max(110, brigadeSpeed * 3.1);
  return Math.max(2, Math.min(18, Math.ceil(km / speedKmPerDay)));
}

export function getTerrainDefenseBonusPct(
  terrain: DeploymentBase['terrain'] | 'sea'
): number {
  switch (terrain) {
    case 'mountain':
      return 32;
    case 'urban':
      return 24;
    case 'coastal':
      return 14;
    case 'sea':
      return 0;
    default:
      return 6;
  }
}

export function getTerrainLabel(terrain: DeploymentBase['terrain'] | 'sea'): string {
  switch (terrain) {
    case 'mountain':
      return 'Dağlık Arazi (+%32 Savunma)';
    case 'urban':
      return 'Meskun Mahal (+%24 Savunma)';
    case 'coastal':
      return 'Kıyı & Boğaz (+%14 Savunma)';
    case 'sea':
      return 'Açık Deniz Harekat Alanı';
    default:
      return 'Ova / Açık Arazi (+%6 Savunma)';
  }
}

export function getCountryDeploymentBases(country: CountryData): DeploymentBase[] {
  const landlocked = isLandlockedCountry(country.id);
  const indProvs: IndustrialProvinceDef[] = getCountryIndustrialProvinces(country);

  if (country.id === 'TUR') {
    return [
      { id: 'tur_istanbul', name: 'İstanbul (1. Ordu)', countryIso3: 'TUR', lon: 28.98, lat: 41.01, coastal: true, terrain: 'urban' },
      { id: 'tur_ankara', name: 'Ankara (Genelkurmay)', countryIso3: 'TUR', lon: 32.86, lat: 39.93, coastal: false, terrain: 'urban' },
      { id: 'tur_izmir', name: 'İzmir (Ege Ordusu)', countryIso3: 'TUR', lon: 27.14, lat: 38.42, coastal: true, terrain: 'coastal' },
      { id: 'tur_kocaeli', name: 'Gölcük / Kocaeli', countryIso3: 'TUR', lon: 29.92, lat: 40.76, coastal: true, terrain: 'coastal' },
      { id: 'tur_eskisehir', name: 'Eskişehir (1. Ana Jet)', countryIso3: 'TUR', lon: 30.52, lat: 39.77, coastal: false, terrain: 'plain' },
      { id: 'tur_gaziantep', name: 'Gaziantep / Malatya (2. Ordu)', countryIso3: 'TUR', lon: 37.38, lat: 37.06, coastal: false, terrain: 'mountain' },
      { id: 'tur_erzurum', name: 'Erzurum (3. Ordu)', countryIso3: 'TUR', lon: 41.27, lat: 39.9, coastal: false, terrain: 'mountain' },
      { id: 'tur_mersin', name: 'Mersin / Aksaz', countryIso3: 'TUR', lon: 34.64, lat: 36.8, coastal: true, terrain: 'coastal' },
    ];
  }

  const bases: DeploymentBase[] = indProvs.slice(0, 6).map((p, idx) => {
    const lonOffset = idx === 0 ? 0 : Math.cos(idx * 1.45) * 1.65;
    const latOffset = idx === 0 ? 0 : Math.sin(idx * 1.45) * 1.15;
    return {
      id: p.id,
      name: p.name,
      countryIso3: country.id,
      lon: Math.max(-175, Math.min(175, country.labelPoint[0] + lonOffset)),
      lat: Math.max(-55, Math.min(72, country.labelPoint[1] + latOffset)),
      coastal: landlocked ? false : p.coastal,
      terrain: idx === 0 ? 'urban' : p.coastal && !landlocked ? 'coastal' : idx % 2 === 1 ? 'mountain' : 'plain',
    };
  });

  if (bases.length === 0) {
    bases.push({
      id: `${country.id.toLowerCase()}_hq`,
      name: `${country.name} Merkez Karargah`,
      countryIso3: country.id,
      lon: country.labelPoint[0],
      lat: country.labelPoint[1],
      coastal: !landlocked,
      terrain: 'urban',
    });
  }

  return bases;
}

/**
 * Authentic 2026 deployed starting garrisons for Turkey and all 230+ world nations.
 * Strictly 0 naval forces for landlocked nations!
 */
export function createInitialBrigadesForCountry(country: CountryData): BrigadeEntity[] {
  const bases = getCountryDeploymentBases(country);
  const landlocked = isLandlockedCountry(country.id);

  const makeBrigade = (
    id: string,
    name: string,
    branch: ForceBranchId,
    base: DeploymentBase,
    units: UnitStackItem[],
    fortified = false
  ): BrigadeEntity => {
    if (branch === 'navy') {
      const offshore = resolveOffshoreSeaAnchor(base.lon, base.lat, base.id);
      return {
        id,
        ownerCountryId: country.id,
        ownerIso2: country.iso2,
        ownerName: country.name,
        ownerColor: country.color,
        name,
        branch,
        domain: 'sea',
        provinceId: offshore.seaZoneId,
        provinceName: offshore.seaZoneName,
        seaZoneId: offshore.seaZoneId,
        lon: offshore.lon,
        lat: offshore.lat,
        units,
        hpPct: 100,
        organizationPct: 100,
        fortified: false,
        movement: null,
        airMission: null,
        battleId: null,
        missileCooldownDays: 0,
        bombardCooldownDays: 0,
      };
    }

    return {
      id,
      ownerCountryId: country.id,
      ownerIso2: country.iso2,
      ownerName: country.name,
      ownerColor: country.color,
      name,
      branch,
      domain: branch === 'air' ? 'air' : 'land',
      provinceId: base.id,
      provinceName: base.name,
      lon: base.lon,
      lat: base.lat,
      units,
      hpPct: 100,
      organizationPct: 100,
      fortified,
      movement: null,
      airMission: null,
      battleId: null,
      missileCooldownDays: 0,
      bombardCooldownDays: 0,
    };
  };

  if (country.id === 'TUR') {
    const ist = bases[0];
    const ank = bases[1];
    const izmir = bases[2];
    const golcuk = bases[3];
    const esk = bases[4];
    const gaz = bases[5];
    const erz = bases[6];
    return [
      makeBrigade(
        'brg_tur_land_1',
        '1. Zırhlı & Mekanize Tugay',
        'land',
        ist,
        [
          { unitId: 'altay', count: 1 },
          { unitId: 'mechanized', count: 2 },
          { unitId: 'firtina', count: 1 },
        ],
        false
      ),
      makeBrigade(
        'brg_tur_land_2',
        '2. Özel Kuvvetler & Sınır Tugayı',
        'land',
        gaz,
        [
          { unitId: 'commando', count: 2 },
          { unitId: 'pars', count: 1 },
          { unitId: 'firtina', count: 1 },
        ],
        true
      ),
      makeBrigade(
        'brg_tur_land_3',
        '3. Doğu Dağ & Zırhlı Tugayı',
        'land',
        erz,
        [
          { unitId: 'mechanized', count: 2 },
          { unitId: 'altay', count: 1 },
        ],
        true
      ),
      makeBrigade(
        'brg_tur_air_1',
        '1. Ana Jet & SİHA Filosu',
        'air',
        esk,
        [
          { unitId: 'f16', count: 2 },
          { unitId: 'siha', count: 2 },
          { unitId: 'atak', count: 1 },
        ],
        false
      ),
      makeBrigade(
        'brg_tur_navy_1',
        '1. Donanma Görev Grubu (TCG ANADOLU)',
        'navy',
        golcuk,
        [
          { unitId: 'anadolu', count: 1 },
          { unitId: 'frigate', count: 2 },
          { unitId: 'submarine', count: 1 },
          { unitId: 'usv', count: 1 },
        ],
        false
      ),
      makeBrigade(
        'brg_tur_ad_1',
        'Çelik Kubbe & TAYFUN Komutanlığı',
        'air_defense',
        ank,
        [
          { unitId: 'siper', count: 1 },
          { unitId: 'hisar', count: 1 },
          { unitId: 'korkut', count: 1 },
          { unitId: 'tayfun', count: 1 },
        ],
        true
      ),
      makeBrigade(
        'brg_tur_ad_2',
        'Ege Hava Savunma Bataryası',
        'air_defense',
        izmir,
        [
          { unitId: 'hisar', count: 1 },
          { unitId: 'korkut', count: 1 },
        ],
        true
      ),
    ];
  }

  // Universal 2026 starting garrisons scaled smoothly by GDP & population for all 230+ nations
  const powerTier =
    country.gdp >= 2500 ? 3 : country.gdp >= 450 ? 2 : country.gdp >= 90 ? 1 : 0;
  const hq = bases[0];
  const base2 = bases[1] ?? hq;
  const base3 = bases[2] ?? base2;
  const coastalBase = bases.find((b) => b.coastal) ?? hq;

  const list: BrigadeEntity[] = [
    makeBrigade(
      `brg_${country.id.toLowerCase()}_land_1`,
      '1. Muhafız & Mekanize Tugayı',
      'land',
      hq,
      powerTier >= 2
        ? [
            { unitId: 'altay', count: powerTier === 3 ? 2 : 1 },
            { unitId: 'mechanized', count: 2 },
            { unitId: 'firtina', count: 1 },
          ]
        : [
            { unitId: 'mechanized', count: powerTier === 1 ? 2 : 1 },
            { unitId: 'pars', count: 1 },
          ],
      true
    ),
  ];

  if (powerTier >= 1) {
    list.push(
      makeBrigade(
        `brg_${country.id.toLowerCase()}_land_2`,
        '2. Sınır & Komando Tugayı',
        'land',
        base2,
        [
          { unitId: 'commando', count: 1 },
          { unitId: 'mechanized', count: 1 },
          ...(powerTier >= 2 ? [{ unitId: 'altay' as MilitaryUnitId, count: 1 }] : []),
        ],
        false
      )
    );
  }

  list.push(
    makeBrigade(
      `brg_${country.id.toLowerCase()}_air_1`,
      '1. Hava Filosu',
      'air',
      base3,
      powerTier >= 3
        ? [
            { unitId: 'kaan', count: 1 },
            { unitId: 'f16', count: 2 },
            { unitId: 'siha', count: 1 },
          ]
        : powerTier >= 1
          ? [
              { unitId: 'f16', count: 1 },
              { unitId: 'siha', count: 1 },
            ]
          : [{ unitId: 'siha', count: 1 }],
      false
    )
  );

  if (!landlocked) {
    list.push(
      makeBrigade(
        `brg_${country.id.toLowerCase()}_navy_1`,
        '1. Donanma Filosu',
        'navy',
        coastalBase,
        powerTier >= 3
          ? [
              { unitId: 'anadolu', count: 1 },
              { unitId: 'frigate', count: 2 },
              { unitId: 'submarine', count: 1 },
            ]
          : powerTier >= 1
            ? [
                { unitId: 'frigate', count: 1 },
                { unitId: 'usv', count: 1 },
              ]
            : [{ unitId: 'usv', count: 1 }],
        false
      )
    );
  }

  list.push(
    makeBrigade(
      `brg_${country.id.toLowerCase()}_ad_1`,
      '1. Hava Savunma Bataryası',
      'air_defense',
      hq,
      powerTier >= 2
        ? [
            { unitId: 'siper', count: 1 },
            { unitId: 'hisar', count: 1 },
            { unitId: 'tayfun', count: 1 },
          ]
        : [
            { unitId: 'hisar', count: 1 },
            { unitId: 'korkut', count: 1 },
          ],
      true
    )
  );

  return list;
}

export function computeNeighborFlashpoints(
  playerCountry: CountryData,
  allCountries: CountryData[],
  activeWarIds: Set<string>
): NeighborFlashpoint[] {
  const [pLon, pLat] = playerCountry.labelPoint;
  const candidates = allCountries
    .filter((c) => c.id !== playerCountry.id)
    .map((c) => {
      const dist = Math.round(haversineKm(pLon, pLat, c.labelPoint[0], c.labelPoint[1]));
      const gdpScale = Math.sqrt(Math.max(20, c.gdp) / 100);
      const estDefense = Math.max(115, Math.min(920, Math.round(95 + gdpScale * 78)));
      const estAirDefense = Math.max(24, Math.min(260, Math.round(20 + gdpScale * 26)));
      const hash = c.id.charCodeAt(0) + c.id.charCodeAt(1) * 7;
      const terrain: DeploymentBase['terrain'] =
        hash % 4 === 0
          ? 'mountain'
          : hash % 4 === 1
            ? 'urban'
            : isLandlockedCountry(c.id)
              ? 'plain'
              : 'coastal';
      return {
        countryId: c.id,
        iso2: c.iso2,
        name: c.name,
        color: c.color,
        lon: c.labelPoint[0],
        lat: c.labelPoint[1],
        distanceKm: dist,
        estimatedDefensePower: estDefense,
        estimatedAirDefense: estAirDefense,
        terrain,
        atWar: activeWarIds.has(c.id),
      };
    });

  candidates.sort((a, b) => {
    if (a.atWar !== b.atWar) return a.atWar ? -1 : 1;
    return a.distanceKm - b.distanceKm;
  });

  return candidates.slice(0, 10);
}
