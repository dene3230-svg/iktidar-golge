import type {
  CampaignState,
  CityData,
  CityStrikeDebuff,
  CombatSimulationReport,
  CommanderRank,
  CommanderTraitId,
  CountryData,
  ForceClassId,
  ForceInventory,
  FrontlineArmy,
  MilitaryStoreState,
  RemoteStrikeType,
} from '../types/game';

/**
 * MODERN AGE + HOI4 ZERO-LAG MILITARY ENGINE (`MilitaryStore`)
 * - Zero per-unit pathfinding or marching loops.
 * - Lives in a single mutable React `useRef<MilitaryStoreState>` so 60 FPS canvas pan/zoom
 *   and daily simulation ticks NEVER trigger heavy React re-renders.
 * - Pure deterministic helper functions for force production, Lv 1-10 tech upgrades,
 *   HOI4 commander portrait roster, 1-click automatic border distribution, remote air/missile/naval
 *   strikes, and instant Modern Age province conquest combat.
 */

export interface ForceClassDef {
  id: ForceClassId;
  name: string;
  shortName: string;
  unitLabel: string;
  batchAmount: number;
  costGold: number;
  costManpower: number;
  powerPerUnit: number;
  accentColor: string;
  roleTag: string;
  description: string;
  techUpgradeBaseGold: number;
  techUpgradeBaseTech: number;
}

export const FORCE_CLASS_ORDER: ForceClassId[] = [
  'infantry',
  'armor',
  'artillery',
  'air_uav',
  'air_defense',
  'navy',
];

export const FORCE_CLASS_CATALOG: Record<ForceClassId, ForceClassDef> = {
  infantry: {
    id: 'infantry',
    name: 'Piyade ve Komando Tugayları',
    shortName: 'Piyade',
    unitLabel: 'Asker',
    batchAmount: 1000,
    costGold: 35,
    costManpower: 1000,
    powerPerUnit: 0.012,
    accentColor: '#38bdf8',
    roleTag: 'Kara Tutuş & İşgal',
    description: 'Sınır güvenliği, şehir muharebesi ve meskun mahal fethinin ana belkemiği.',
    techUpgradeBaseGold: 95,
    techUpgradeBaseTech: 4,
  },
  armor: {
    id: 'armor',
    name: 'Ana Muharebe Tankı ve Zırhlı Birlikler',
    shortName: 'Tank & Zırhlı',
    unitLabel: 'Tank',
    batchAmount: 25,
    costGold: 75,
    costManpower: 350,
    powerPerUnit: 0.95,
    accentColor: '#eab308',
    roleTag: 'Yarma & Zırhlı Taarruz',
    description: 'Düşman tahkimatını yaran yüksek zırhlı Altay / modern MBT ve ZPT taburları.',
    techUpgradeBaseGold: 130,
    techUpgradeBaseTech: 6,
  },
  artillery: {
    id: 'artillery',
    name: 'Topçu, ÇNRA ve Balistik Füze Bataryaları',
    shortName: 'Topçu & Füze',
    unitLabel: 'Batarya',
    batchAmount: 15,
    costGold: 85,
    costManpower: 220,
    powerPerUnit: 1.45,
    accentColor: '#f97316',
    roleTag: 'Ateş Desteği & Balistik',
    description: 'Uzun menzilli Fırtına obüsleri, ÇNRA ve balistik füze saldırılarıyla savunma kırar.',
    techUpgradeBaseGold: 140,
    techUpgradeBaseTech: 6,
  },
  air_uav: {
    id: 'air_uav',
    name: 'SİHA ve Savaş Uçağı Filoları',
    shortName: 'SİHA & Hava',
    unitLabel: 'Hava Aracı',
    batchAmount: 10,
    costGold: 110,
    costManpower: 140,
    powerPerUnit: 2.8,
    accentColor: '#60a5fa',
    roleTag: 'Hava Üstünlüğü & Bombardıman',
    description: 'Taarruz SİHA (Akıncı/Kızılelma) ve 5. nesil jet filolarıyla cephe üstünlüğü sağlar.',
    techUpgradeBaseGold: 165,
    techUpgradeBaseTech: 8,
  },
  air_defense: {
    id: 'air_defense',
    name: 'Hava Savunma Sistemleri',
    shortName: 'Hava Savunma',
    unitLabel: 'Sistem',
    batchAmount: 10,
    costGold: 90,
    costManpower: 160,
    powerPerUnit: 2.1,
    accentColor: '#34d399',
    roleTag: 'Hava Kalkanı & Füze Önleme',
    description: 'Çelik Kubbe / SİPER katmanlı radar ve füze kalkanı ile düşman hava gücünü etkisiz kılar.',
    techUpgradeBaseGold: 145,
    techUpgradeBaseTech: 7,
  },
  navy: {
    id: 'navy',
    name: 'Deniz Kuvvetleri (Fırkateyn ve Denizaltılar)',
    shortName: 'Donanma',
    unitLabel: 'Gemi',
    batchAmount: 2,
    costGold: 120,
    costManpower: 260,
    powerPerUnit: 9.5,
    accentColor: '#22d3ee',
    roleTag: 'Deniz Ablukası & Mavi Vatan',
    description: 'Fırkateyn, korvet ve denizaltılarla düşman kıyılarına deniz ablukası ve ateş desteği sunar.',
    techUpgradeBaseGold: 160,
    techUpgradeBaseTech: 7,
  },
};

export const MAX_TECH_LEVEL = 10;

export const ARMY_COLORS = [
  '#38bdf8', // Cyber Blue
  '#eab308', // Imperial Gold
  '#34d399', // Emerald Tactical
  '#f97316', // Amber Strike
  '#a855f7', // Violet SpecOps
  '#f43f5e', // Crimson Spearhead
];

interface OfficerSeed {
  name: string;
  rank: CommanderRank;
  traitId: CommanderTraitId;
  traitName: string;
  traitBonusLabel: string;
  skill: number;
}

const TURKISH_OFFICER_POOL: OfficerSeed[] = [
  {
    name: 'Metin Tokel',
    rank: 'general',
    traitId: 'armor_expert',
    traitName: 'Zırhlı Yarma Uzmanı',
    traitBonusLabel: 'Tank & Taarruz +%18',
    skill: 5,
  },
  {
    name: 'Levent Ergün',
    rank: 'lieutenant_general',
    traitId: 'border_security',
    traitName: 'Sınır Hattı & Tahkimat',
    traitBonusLabel: 'Nöbet Savunma +%20',
    skill: 4,
  },
  {
    name: 'Emre Tayanç',
    rank: 'major_general',
    traitId: 'uav_joint_ops',
    traitName: 'Müşterek SİHA Harekatı',
    traitBonusLabel: 'SİHA & Hava +%22',
    skill: 4,
  },
  {
    name: 'Kemal Yeni',
    rank: 'general',
    traitId: 'artillery_master',
    traitName: 'Topçu & Füze Barajı',
    traitBonusLabel: 'Füze & Topçu +%20',
    skill: 5,
  },
  {
    name: 'Hakan Tunç',
    rank: 'brigadier',
    traitId: 'mountain_commando',
    traitName: 'Dağ & Komando Harekatı',
    traitBonusLabel: 'Piyade Taarruz +%16',
    skill: 3,
  },
  {
    name: 'Selçuk Bayraktaroğlu',
    rank: 'general',
    traitId: 'logistics_genius',
    traitName: 'Stratejik Lojistik',
    traitBonusLabel: 'Kayıp Azaltma -%15',
    skill: 5,
  },
  {
    name: 'Veli Tarakcı',
    rank: 'lieutenant_general',
    traitId: 'border_security',
    traitName: 'Hava Savunma Koordinasyonu',
    traitBonusLabel: 'Savunma +%18',
    skill: 4,
  },
  {
    name: 'Bahtiyar Ersay',
    rank: 'major_general',
    traitId: 'armor_expert',
    traitName: 'Mekanize Yıldırım',
    traitBonusLabel: 'Zırhlı Hız & Etki +%16',
    skill: 4,
  },
];

const GLOBAL_OFFICER_POOL: OfficerSeed[] = [
  {
    name: 'Marcus Vance',
    rank: 'general',
    traitId: 'uav_joint_ops',
    traitName: 'Hava-Kara Müşterek Harekat',
    traitBonusLabel: 'Hava & SİHA +%20',
    skill: 5,
  },
  {
    name: 'Viktor Sokolov',
    rank: 'lieutenant_general',
    traitId: 'artillery_master',
    traitName: 'Ağır Topçu & Füze Doktrini',
    traitBonusLabel: 'Topçu & Füze +%20',
    skill: 4,
  },
  {
    name: 'Elena Lindqvist',
    rank: 'major_general',
    traitId: 'border_security',
    traitName: 'Hat Savunma Uzmanı',
    traitBonusLabel: 'Nöbet Savunma +%18',
    skill: 4,
  },
  {
    name: 'Kenji Takahashi',
    rank: 'general',
    traitId: 'logistics_genius',
    traitName: 'Deniz-Hava Entegrasyonu',
    traitBonusLabel: 'Kayıp Azaltma -%15',
    skill: 5,
  },
  {
    name: 'Julian Mercier',
    rank: 'brigadier',
    traitId: 'armor_expert',
    traitName: 'Zırhlı Öncü Komutanı',
    traitBonusLabel: 'Tank Taarruz +%16',
    skill: 3,
  },
  {
    name: 'Tariq Al-Mansoor',
    rank: 'major_general',
    traitId: 'mountain_commando',
    traitName: 'Hızlı İntikal Tugayı',
    traitBonusLabel: 'Piyade Taarruz +%16',
    skill: 4,
  },
];

export const EMPTY_INVENTORY = (): ForceInventory => ({
  infantry: 0,
  armor: 0,
  artillery: 0,
  air_uav: 0,
  air_defense: 0,
  navy: 0,
});

export function cloneInventory(inv: ForceInventory): ForceInventory {
  return {
    infantry: inv.infantry,
    armor: inv.armor,
    artillery: inv.artillery,
    air_uav: inv.air_uav,
    air_defense: inv.air_defense,
    navy: inv.navy,
  };
}

export function getTechMultiplier(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_TECH_LEVEL, level));
  return 1 + (clamped - 1) * 0.14;
}

export function getTechUpgradeCost(
  forceId: ForceClassId,
  currentLevel: number
): { gold: number; techPoints: number } {
  const def = FORCE_CLASS_CATALOG[forceId];
  const factor = Math.pow(1.38, Math.max(0, currentLevel - 1));
  return {
    gold: Math.round(def.techUpgradeBaseGold * factor),
    techPoints: Math.round(def.techUpgradeBaseTech * (1 + (currentLevel - 1) * 0.45)),
  };
}

export function computeInventoryCombatPower(
  inv: ForceInventory,
  techLevels?: Record<ForceClassId, number> | number
): number {
  let total = 0;
  for (const id of FORCE_CLASS_ORDER) {
    const qty = inv[id] ?? 0;
    if (qty <= 0) continue;
    const lv = typeof techLevels === 'number' ? techLevels : (techLevels?.[id] ?? 1);
    total += qty * FORCE_CLASS_CATALOG[id].powerPerUnit * getTechMultiplier(lv);
  }
  return Math.round(total);
}

export function formatShortSoldiers(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`;
  return String(Math.round(count));
}

export function formatArmyBriefSummary(inv: ForceInventory): string {
  const soldiers = inv.infantry.toLocaleString('tr-TR');
  return `${soldiers} Asker / ${inv.armor} Tank`;
}

export function getTotalPlayerInventory(store: MilitaryStoreState): ForceInventory {
  const total = cloneInventory(store.reservePool);
  for (const army of store.armies) {
    for (const id of FORCE_CLASS_ORDER) {
      total[id] += army.forces[id] ?? 0;
    }
  }
  return total;
}

export function getCountryTotalMilitarySummary(
  store: MilitaryStoreState,
  countryId: string,
  fallbackPower = 40
): { totalSoldiers: number; totalPower: number; tanks: number; airUav: number } {
  if (countryId === store.playerCountryId) {
    const inv = getTotalPlayerInventory(store);
    return {
      totalSoldiers: inv.infantry,
      totalPower: computeInventoryCombatPower(inv, store.techLevels),
      tanks: inv.armor,
      airUav: inv.air_uav,
    };
  }
  const aiInv = store.aiCountryForces[countryId];
  if (aiInv) {
    const lv = store.aiTechLevels[countryId] ?? 1;
    return {
      totalSoldiers: aiInv.infantry,
      totalPower: computeInventoryCombatPower(aiInv, lv),
      tanks: aiInv.armor,
      airUav: aiInv.air_uav,
    };
  }
  const estSoldiers = Math.max(6000, Math.round(fallbackPower * 1600));
  return {
    totalSoldiers: estSoldiers,
    totalPower: Math.round(fallbackPower * 18),
    tanks: Math.round(fallbackPower * 3),
    airUav: Math.round(fallbackPower * 0.7),
  };
}

/** Build realistic AI inventory scaled by 2026 militaryPower rating */
function buildInitialForceInventoryForCountry(country: CountryData): ForceInventory {
  const mp = Math.max(15, country.militaryPower || 40);
  const scale = mp / 80;
  return {
    infantry: Math.round((32000 + mp * 1850) / 1000) * 1000,
    armor: Math.max(25, Math.round(240 * scale + mp * 2.4)),
    artillery: Math.max(15, Math.round(135 * scale + mp * 1.4)),
    air_uav: Math.max(8, Math.round(68 * scale + mp * 0.85)),
    air_defense: Math.max(6, Math.round(48 * scale + mp * 0.65)),
    navy: Math.max(2, Math.round(14 * scale + mp * 0.16)),
  };
}

/** Squared Euclidean distance in lon/lat space (fast O(1) heuristic for border city matching) */
function distSqLonLat(aLon: number, aLat: number, bLon: number, bLat: number): number {
  const dLon = (aLon - bLon) * Math.cos(((aLat + bLat) * 0.5 * Math.PI) / 180);
  const dLat = aLat - bLat;
  return dLon * dLon + dLat * dLat;
}

/**
 * Find the player's border cities facing `targetCountryId`, cleanly ordered along the frontier
 * polyline so the Canvas draws a razor-sharp Frontline & Watch Line without zig-zagging.
 */
export function computeBorderProvincesForFrontier(
  cities: Record<string, CityData>,
  countries: Record<string, CountryData>,
  playerCountryId: string,
  targetCountryId: string,
  maxBorderProvinces = 5
): string[] {
  const playerCities = Object.values(cities).filter((c) => c.countryId === playerCountryId);
  if (playerCities.length === 0) return [];

  const targetCities = Object.values(cities).filter((c) => c.countryId === targetCountryId);
  const targetCountry = countries[targetCountryId];

  const targetPoints: [number, number][] =
    targetCities.length > 0
      ? targetCities.map((c) => [c.lon, c.lat])
      : targetCountry
        ? [targetCountry.labelPoint]
        : [];

  if (targetPoints.length === 0) {
    return playerCities.slice(0, Math.min(3, playerCities.length)).map((c) => c.id);
  }

  // Score every player city by its shortest distance to any city of the target country
  const scored = playerCities.map((pc) => {
    let minD = Infinity;
    for (const [tlon, tlat] of targetPoints) {
      const d = distSqLonLat(pc.lon, pc.lat, tlon, tlat);
      if (d < minD) minD = d;
    }
    return { city: pc, dist: Math.sqrt(minD) };
  });

  scored.sort((a, b) => a.dist - b.dist);

  // Pick all cities within 1.85x of the closest frontier distance (clamped to 2..maxBorderProvinces)
  const minDist = scored[0].dist;
  const threshold = Math.max(minDist * 1.85, minDist + 2.6);
  const selected = scored
    .filter((s, idx) => idx < 2 || (idx < maxBorderProvinces && s.dist <= threshold))
    .slice(0, maxBorderProvinces)
    .map((s) => s.city);

  if (selected.length <= 2) {
    return selected.map((c) => c.id);
  }

  // Order border cities smoothly along the perpendicular axis to the target centroid
  // so the frontline polyline never crosses itself.
  let tLon = 0;
  let tLat = 0;
  for (const [lon, lat] of targetPoints) {
    tLon += lon;
    tLat += lat;
  }
  tLon /= targetPoints.length;
  tLat /= targetPoints.length;

  let pLon = 0;
  let pLat = 0;
  for (const c of selected) {
    pLon += c.lon;
    pLat += c.lat;
  }
  pLon /= selected.length;
  pLat /= selected.length;

  const dx = tLon - pLon;
  const dy = tLat - pLat;
  // Tangent vector along the border is (-dy, dx)
  const tanX = -dy;
  const tanY = dx;

  selected.sort(
    (a, b) =>
      (a.lon - pLon) * tanX +
      (a.lat - pLat) * tanY -
      ((b.lon - pLon) * tanX + (b.lat - pLat) * tanY)
  );

  return selected.map((c) => c.id);
}

/** Find the best neighbor countries for quick 1-tap border deployment chips */
export function getNearestNeighborCountries(
  countries: Record<string, CountryData>,
  cities: Record<string, CityData>,
  playerCountryId: string,
  limit = 7
): CountryData[] {
  const player = countries[playerCountryId];
  if (!player) return [];
  const playerCities = Object.values(cities).filter((c) => c.countryId === playerCountryId);
  const pPoints: [number, number][] =
    playerCities.length > 0 ? playerCities.map((c) => [c.lon, c.lat]) : [player.labelPoint];

  const others = Object.values(countries).filter((c) => c.id !== playerCountryId);
  const scored = others.map((other) => {
    const oCities = Object.values(cities).filter((c) => c.countryId === other.id);
    const oPoints: [number, number][] =
      oCities.length > 0 ? oCities.map((c) => [c.lon, c.lat]) : [other.labelPoint];
    let minD = Infinity;
    for (const [plon, plat] of pPoints) {
      for (const [olon, olat] of oPoints) {
        const d = distSqLonLat(plon, plat, olon, olat);
        if (d < minD) minD = d;
      }
    }
    return { country: other, dist: minD };
  });

  scored.sort((a, b) => a.dist - b.dist);
  return scored.slice(0, limit).map((s) => s.country);
}

/**
 * Initialize a brand-new zero-lag MilitaryStore for a campaign.
 * Gives the player 3 starting HOI4 commanders (with realistic initial border/reserve setups)
 * plus a Ready Reserve Pool ready to reinforce immediately.
 */
export function createInitialMilitaryStore(campaign: CampaignState): MilitaryStoreState {
  // Restore persisted snapshot if present in a loaded save slot
  if (campaign.militarySnapshot && campaign.militarySnapshot.playerCountryId === campaign.playerCountryId) {
    return {
      ...campaign.militarySnapshot,
      activeStrikes: [],
      version: (campaign.militarySnapshot.version ?? 0) + 1,
    };
  }

  const player = campaign.countries[campaign.playerCountryId];
  const playerTotal = player
    ? buildInitialForceInventoryForCountry(player)
    : { infantry: 120000, armor: 360, artillery: 180, air_uav: 80, air_defense: 60, navy: 18 };

  // Split starting forces: ~68% distributed across 3 active HOI4 armies, ~32% in Ready Reserve Pool
  const reservePool: ForceInventory = {
    infantry: Math.max(15000, Math.round((playerTotal.infantry * 0.32) / 1000) * 1000),
    armor: Math.max(40, Math.round(playerTotal.armor * 0.3)),
    artillery: Math.max(25, Math.round(playerTotal.artillery * 0.3)),
    air_uav: Math.max(16, Math.round(playerTotal.air_uav * 0.32)),
    air_defense: Math.max(14, Math.round(playerTotal.air_defense * 0.32)),
    navy: Math.max(4, Math.round(playerTotal.navy * 0.4)),
  };

  const officerPool = campaign.playerCountryId === 'TUR' ? TURKISH_OFFICER_POOL : GLOBAL_OFFICER_POOL;
  const neighbors = getNearestNeighborCountries(
    campaign.countries,
    campaign.cities,
    campaign.playerCountryId,
    4
  );

  const shareSplits = [0.42, 0.34, 0.24];
  const armyNames =
    campaign.playerCountryId === 'TUR'
      ? ['1. Ordu (Batı)', '2. Ordu (Doğu)', '3. Ordu (İhtiyat)']
      : ['1. Merkez Ordusu', '2. Sınır Ordusu', '3. İhtiyat Kolordusu'];

  const orderedAutoNeighbors =
    campaign.playerCountryId === 'TUR'
      ? [
          campaign.countries.GRC ?? neighbors[0] ?? null,
          campaign.countries.IRN ?? neighbors[1] ?? null,
        ]
      : [neighbors[0] ?? null, neighbors[1] ?? null];

  const armies: FrontlineArmy[] = shareSplits.map((ratio, idx) => {
    const seed = officerPool[idx % officerPool.length];
    const forces: ForceInventory = {
      infantry: Math.max(12000, Math.round(((playerTotal.infantry - reservePool.infantry) * ratio) / 1000) * 1000),
      armor: Math.max(25, Math.round((playerTotal.armor - reservePool.armor) * ratio)),
      artillery: Math.max(15, Math.round((playerTotal.artillery - reservePool.artillery) * ratio)),
      air_uav: Math.max(8, Math.round((playerTotal.air_uav - reservePool.air_uav) * ratio)),
      air_defense: Math.max(6, Math.round((playerTotal.air_defense - reservePool.air_defense) * ratio)),
      navy: Math.max(1, Math.round((playerTotal.navy - reservePool.navy) * ratio)),
    };

    // Deploy 1st and 2nd armies automatically on key neighbor borders for immediate HOI4 frontline feel; 3rd starts in reserve
    const autoNeighbor = idx < 2 ? orderedAutoNeighbors[idx] ?? null : null;
    const borderIds = autoNeighbor
      ? computeBorderProvincesForFrontier(
          campaign.cities,
          campaign.countries,
          campaign.playerCountryId,
          autoNeighbor.id,
          4
        )
      : [];

    const power = computeInventoryCombatPower(forces, 1);

    return {
      id: `army-${idx + 1}`,
      countryId: campaign.playerCountryId,
      armyName: armyNames[idx],
      commanderName: seed.name,
      rank: seed.rank,
      traitId: seed.traitId,
      traitName: seed.traitName,
      traitBonusLabel: seed.traitBonusLabel,
      skill: seed.skill,
      xp: idx === 0 ? 45 : 20,
      color: ARMY_COLORS[idx % ARMY_COLORS.length],
      forces,
      order: borderIds.length > 0 ? 'border_watch' : 'reserve',
      targetCountryId: borderIds.length > 0 && autoNeighbor ? autoNeighbor.id : null,
      assignedProvinceIds: borderIds,
      fortification: borderIds.length > 0 ? 14 : 0,
      deterrence: borderIds.length > 0 ? Math.min(100, Math.round(power / 35)) : 0,
    };
  });

  // Compact AI force inventories (no individual units, zero CPU overhead!)
  const aiCountryForces: Record<string, ForceInventory> = {};
  const aiTechLevels: Record<string, number> = {};
  for (const c of Object.values(campaign.countries)) {
    if (c.id === campaign.playerCountryId) continue;
    aiCountryForces[c.id] = buildInitialForceInventoryForCountry(c);
    aiTechLevels[c.id] = Math.max(1, Math.min(5, Math.round((c.militaryPower || 45) / 24)));
  }

  return {
    playerCountryId: campaign.playerCountryId,
    reservePool,
    techLevels: {
      infantry: 1,
      armor: 1,
      artillery: 1,
      air_uav: 1,
      air_defense: 1,
      navy: 1,
    },
    armies,
    aiCountryForces,
    aiTechLevels,
    cityDebuffs: {},
    activeStrikes: [],
    lastCombatReport: null,
    version: 1,
  };
}

/** Produce units into the Ready Reserve Pool (batch x1 or x5) */
export function produceForceUnit(
  store: MilitaryStoreState,
  playerCountry: CountryData,
  forceId: ForceClassId,
  batches = 1
): {
  ok: boolean;
  message: string;
  goldSpent: number;
  manpowerSpent: number;
  unitsAdded: number;
} {
  const def = FORCE_CLASS_CATALOG[forceId];
  const count = Math.max(1, Math.min(10, Math.floor(batches)));
  const goldCost = def.costGold * count;
  const mpCost = def.costManpower * count;

  if (playerCountry.treasury < goldCost) {
    return {
      ok: false,
      message: `Yetersiz hazine: ${goldCost} Altın gerekli.`,
      goldSpent: 0,
      manpowerSpent: 0,
      unitsAdded: 0,
    };
  }
  if (playerCountry.manpower < mpCost) {
    return {
      ok: false,
      message: `Yetersiz insan gücü: ${mpCost.toLocaleString('tr-TR')} gerekli.`,
      goldSpent: 0,
      manpowerSpent: 0,
      unitsAdded: 0,
    };
  }

  const unitsAdded = def.batchAmount * count;
  store.reservePool[forceId] = (store.reservePool[forceId] ?? 0) + unitsAdded;
  store.version += 1;

  return {
    ok: true,
    message: `+${unitsAdded.toLocaleString('tr-TR')} ${def.unitLabel} (${def.shortName}) Hazır Yedek Havuzuna eklendi.`,
    goldSpent: goldCost,
    manpowerSpent: mpCost,
    unitsAdded,
  };
}

/** Upgrade force class technology level (Lv 1 -> Lv 10) */
export function upgradeForceTech(
  store: MilitaryStoreState,
  playerCountry: CountryData,
  forceId: ForceClassId
): { ok: boolean; message: string; goldSpent: number; techSpent: number; newLevel: number } {
  const current = store.techLevels[forceId] ?? 1;
  if (current >= MAX_TECH_LEVEL) {
    return {
      ok: false,
      message: `${FORCE_CLASS_CATALOG[forceId].shortName} azami teknoloji seviyesinde (Sv. 10).`,
      goldSpent: 0,
      techSpent: 0,
      newLevel: current,
    };
  }

  const cost = getTechUpgradeCost(forceId, current);
  if (playerCountry.treasury < cost.gold) {
    return {
      ok: false,
      message: `Teknoloji yükseltmesi için ${cost.gold} Altın gerekli.`,
      goldSpent: 0,
      techSpent: 0,
      newLevel: current,
    };
  }
  if (playerCountry.techPoints < cost.techPoints) {
    return {
      ok: false,
      message: `Teknoloji yükseltmesi için ${cost.techPoints} Teknoloji Puanı gerekli.`,
      goldSpent: 0,
      techSpent: 0,
      newLevel: current,
    };
  }

  const nextLv = current + 1;
  store.techLevels[forceId] = nextLv;
  store.version += 1;

  return {
    ok: true,
    message: `${FORCE_CLASS_CATALOG[forceId].shortName} Sv.${nextLv} modernize edildi (+%${(nextLv - 1) * 14} muharebe gücü).`,
    goldSpent: cost.gold,
    techSpent: cost.techPoints,
    newLevel: nextLv,
  };
}

/** Recruit/create a new HOI4 Commander & Army Group into the bottom portrait strip */
export function recruitNewCommanderArmy(
  store: MilitaryStoreState,
  playerCountry: CountryData
): { ok: boolean; message: string; army?: FrontlineArmy; goldSpent: number } {
  const MAX_ARMIES = 6;
  if (store.armies.length >= MAX_ARMIES) {
    return {
      ok: false,
      message: `En fazla ${MAX_ARMIES} aktif ordu komutanlığı kurulabilir.`,
      goldSpent: 0,
    };
  }

  const recruitCost = 90;
  if (playerCountry.treasury < recruitCost) {
    return {
      ok: false,
      message: `Yeni ordu karargahı kurmak için ${recruitCost} Altın gerekli.`,
      goldSpent: 0,
    };
  }

  const idx = store.armies.length;
  const pool = store.playerCountryId === 'TUR' ? TURKISH_OFFICER_POOL : GLOBAL_OFFICER_POOL;
  const usedNames = new Set(store.armies.map((a) => a.commanderName));
  const seed = pool.find((o) => !usedNames.has(o.name)) ?? pool[idx % pool.length];

  // Auto-seed small vanguard from reservePool if available so new commander isn't empty
  const starterForces = EMPTY_INVENTORY();
  if (store.reservePool.infantry >= 5000) {
    starterForces.infantry = 5000;
    store.reservePool.infantry -= 5000;
  }
  if (store.reservePool.armor >= 25) {
    starterForces.armor = 25;
    store.reservePool.armor -= 25;
  }
  if (store.reservePool.artillery >= 15) {
    starterForces.artillery = 15;
    store.reservePool.artillery -= 15;
  }

  const newArmy: FrontlineArmy = {
    id: `army-${Date.now().toString(36)}-${idx + 1}`,
    countryId: store.playerCountryId,
    armyName: `${idx + 1}. Ordu`,
    commanderName: seed.name,
    rank: seed.rank,
    traitId: seed.traitId,
    traitName: seed.traitName,
    traitBonusLabel: seed.traitBonusLabel,
    skill: seed.skill,
    xp: 0,
    color: ARMY_COLORS[idx % ARMY_COLORS.length],
    forces: starterForces,
    order: 'reserve',
    targetCountryId: null,
    assignedProvinceIds: [],
    fortification: 0,
    deterrence: 0,
  };

  store.armies.push(newArmy);
  store.version += 1;

  return {
    ok: true,
    message: `${newArmy.armyName} (${seed.name}) karargahı kuruldu ve komutan şeridine eklendi.`,
    army: newArmy,
    goldSpent: recruitCost,
  };
}

/**
 * Transfer units between the Ready Reserve Pool and a Commander's Army.
 * Positive `deltaBatches` reinforces the commander from reserve; negative returns units to reserve.
 */
export function transferForceBetweenReserveAndArmy(
  store: MilitaryStoreState,
  armyId: string,
  forceId: ForceClassId,
  deltaBatches: number
): { ok: boolean; moved: number; message: string } {
  const army = store.armies.find((a) => a.id === armyId);
  if (!army) return { ok: false, moved: 0, message: 'Ordu bulunamadı.' };

  const def = FORCE_CLASS_CATALOG[forceId];
  const requestedQty = Math.abs(deltaBatches) * def.batchAmount;

  if (deltaBatches > 0) {
    const avail = store.reservePool[forceId] ?? 0;
    const moved = Math.min(avail, requestedQty);
    if (moved <= 0) {
      return {
        ok: false,
        moved: 0,
        message: `Hazır Yedek Havuzunda ${def.shortName} kalmadı. Önce üretim yapın.`,
      };
    }
    store.reservePool[forceId] -= moved;
    army.forces[forceId] += moved;
    if (army.order !== 'reserve') {
      army.deterrence = Math.min(
        100,
        Math.round(computeInventoryCombatPower(army.forces, store.techLevels) / 35)
      );
    }
    store.version += 1;
    return {
      ok: true,
      moved,
      message: `${army.armyName} emrine +${moved.toLocaleString('tr-TR')} ${def.unitLabel} takviye edildi.`,
    };
  } else {
    const avail = army.forces[forceId] ?? 0;
    const moved = Math.min(avail, requestedQty);
    if (moved <= 0) return { ok: false, moved: 0, message: 'İade edilecek birlik yok.' };
    army.forces[forceId] -= moved;
    store.reservePool[forceId] += moved;
    if (army.order !== 'reserve') {
      army.deterrence = Math.min(
        100,
        Math.round(computeInventoryCombatPower(army.forces, store.techLevels) / 35)
      );
    }
    store.version += 1;
    return {
      ok: true,
      moved,
      message: `${moved.toLocaleString('tr-TR')} ${def.unitLabel} Hazır Yedek Havuzuna çekildi.`,
    };
  }
}

/**
 * ONE-CLICK AUTOMATIC BORDER DEPLOYMENT (HOI4 Frontline & Watch Line)
 * Instantly and evenly distributes the commander's army across all border provinces facing
 * `targetCountryId` with zero pathfinding or laggy marching loops.
 */
export function deployCommanderToBorder(
  store: MilitaryStoreState,
  campaign: CampaignState,
  armyId: string,
  targetCountryId: string
): { ok: boolean; message: string; assignedProvinceIds: string[] } {
  const army = store.armies.find((a) => a.id === armyId);
  if (!army) {
    return { ok: false, message: 'Komutan bulunamadı.', assignedProvinceIds: [] };
  }
  if (targetCountryId === store.playerCountryId) {
    return {
      ok: false,
      message: 'Sınır hattı kurmak için komşu bir yabancı ülke seçin.',
      assignedProvinceIds: [],
    };
  }

  const targetCountry = campaign.countries[targetCountryId];
  if (!targetCountry) {
    return { ok: false, message: 'Hedef ülke bulunamadı.', assignedProvinceIds: [] };
  }

  const borderIds = computeBorderProvincesForFrontier(
    campaign.cities,
    campaign.countries,
    store.playerCountryId,
    targetCountryId,
    5
  );

  if (borderIds.length === 0) {
    return {
      ok: false,
      message: 'Konuşlanacak sınır şehri bulunamadı.',
      assignedProvinceIds: [],
    };
  }

  army.targetCountryId = targetCountryId;
  army.assignedProvinceIds = borderIds;
  army.order =
    campaign.relations[targetCountryId]?.status === 'war' ? 'offensive' : 'border_watch';
  army.fortification = Math.max(army.fortification, 12);
  army.deterrence = Math.min(
    100,
    Math.round(computeInventoryCombatPower(army.forces, store.techLevels) / 35)
  );
  store.version += 1;

  const perCitySoldiers = Math.round(army.forces.infantry / borderIds.length);
  return {
    ok: true,
    assignedProvinceIds: borderIds,
    message: `${army.armyName} (${army.commanderName}), ${targetCountry.name} sınırındaki ${borderIds.length} şehre eşit dağıtıldı (~${formatShortSoldiers(perCitySoldiers)} asker/il · Nöbet Hattı aktif).`,
  };
}

/** Recall a commander from a border back into central reserve */
export function recallCommanderToReserve(
  store: MilitaryStoreState,
  armyId: string
): { ok: boolean; message: string } {
  const army = store.armies.find((a) => a.id === armyId);
  if (!army) return { ok: false, message: 'Komutan bulunamadı.' };
  army.order = 'reserve';
  army.targetCountryId = null;
  army.assignedProvinceIds = [];
  army.fortification = 0;
  army.deterrence = 0;
  store.version += 1;
  return { ok: true, message: `${army.armyName} merkez ihtiyat konumuna çekildi.` };
}

/** Compute the evenly distributed garrison share stationed in a specific province */
export function getProvinceBorderGarrison(
  store: MilitaryStoreState,
  provinceId: string
): {
  army: FrontlineArmy;
  soldiers: number;
  tanks: number;
  artillery: number;
  airUav: number;
}[] {
  const list: {
    army: FrontlineArmy;
    soldiers: number;
    tanks: number;
    artillery: number;
    airUav: number;
  }[] = [];

  for (const army of store.armies) {
    if (army.assignedProvinceIds.length === 0) continue;
    if (!army.assignedProvinceIds.includes(provinceId)) continue;
    const n = army.assignedProvinceIds.length;
    list.push({
      army,
      soldiers: Math.round(army.forces.infantry / n),
      tanks: Math.round(army.forces.armor / n),
      artillery: Math.round(army.forces.artillery / n),
      airUav: Math.round(army.forces.air_uav / n),
    });
  }
  return list;
}

/**
 * REMOTE WAR STRIKES (Airstrike, Ballistic Missile, Naval Blockade)
 * Weakens enemy city defense before ground assault. Requires active War status.
 */
export function executeRemoteStrike(
  store: MilitaryStoreState,
  campaign: CampaignState,
  targetProvinceId: string,
  strikeType: RemoteStrikeType
): {
  ok: boolean;
  message: string;
  goldSpent: number;
  debuff?: CityStrikeDebuff;
} {
  const targetCity = campaign.cities[targetProvinceId];
  if (!targetCity) {
    return { ok: false, message: 'Hedef şehir bulunamadı.', goldSpent: 0 };
  }
  if (targetCity.countryId === store.playerCountryId) {
    return { ok: false, message: 'Kendi şehrinize saldırı düzenlenemez.', goldSpent: 0 };
  }

  const rel = campaign.relations[targetCity.countryId];
  if (!rel || rel.status !== 'war') {
    const cName = campaign.countries[targetCity.countryId]?.name ?? targetCity.countryId;
    return {
      ok: false,
      message: `${cName} ile barış halindesiniz! Saldırı için önce Diplomatik menüden Savaş İlanı verin.`,
      goldSpent: 0,
    };
  }

  const player = campaign.countries[store.playerCountryId];
  const totalPlayer = getTotalPlayerInventory(store);

  const strikeSpecs: Record<
    RemoteStrikeType,
    {
      label: string;
      reqForce: ForceClassId;
      minQty: number;
      goldCost: number;
      defPen: number;
      moralePen: number;
      color: string;
    }
  > = {
    airstrike: {
      label: 'Hava Bombardımanı (SİHA & Jet)',
      reqForce: 'air_uav',
      minQty: 5,
      goldCost: 55,
      defPen: 18,
      moralePen: 12,
      color: '#38bdf8',
    },
    ballistic_missile: {
      label: 'Balistik Füze Saldırısı',
      reqForce: 'artillery',
      minQty: 8,
      goldCost: 75,
      defPen: 24,
      moralePen: 16,
      color: '#f97316',
    },
    naval_blockade: {
      label: 'Deniz Ablukası & Kıyı Ateşi',
      reqForce: 'navy',
      minQty: 2,
      goldCost: 60,
      defPen: 16,
      moralePen: 18,
      color: '#22d3ee',
    },
  };

  const spec = strikeSpecs[strikeType];
  if ((totalPlayer[spec.reqForce] ?? 0) < spec.minQty) {
    return {
      ok: false,
      message: `${spec.label} için en az ${spec.minQty} ${FORCE_CLASS_CATALOG[spec.reqForce].unitLabel} (${FORCE_CLASS_CATALOG[spec.reqForce].shortName}) gerekli.`,
      goldSpent: 0,
    };
  }
  if (!player || player.treasury < spec.goldCost) {
    return {
      ok: false,
      message: `${spec.label} için ${spec.goldCost} Altın gerekli.`,
      goldSpent: 0,
    };
  }

  // Apply debuff scaled by player tech level
  const techBonus = getTechMultiplier(store.techLevels[spec.reqForce] ?? 1);
  const existing = store.cityDebuffs[targetProvinceId] ?? {
    defensePenalty: 0,
    moralePenalty: 0,
    blockaded: false,
    strikeCount: 0,
  };

  const nextDebuff: CityStrikeDebuff = {
    defensePenalty: Math.min(65, Math.round(existing.defensePenalty + spec.defPen * techBonus)),
    moralePenalty: Math.min(40, Math.round(existing.moralePenalty + spec.moralePen)),
    blockaded: existing.blockaded || strikeType === 'naval_blockade',
    strikeCount: existing.strikeCount + 1,
    lastStrikeType: strikeType,
  };
  store.cityDebuffs[targetProvinceId] = nextDebuff;

  // Inflict direct attrition on target country forces
  const aiInv = store.aiCountryForces[targetCity.countryId];
  if (aiInv) {
    aiInv.infantry = Math.max(2000, Math.round(aiInv.infantry * 0.96));
    aiInv.armor = Math.max(5, Math.round(aiInv.armor * 0.95));
    if (strikeType === 'ballistic_missile') {
      aiInv.air_defense = Math.max(2, Math.round(aiInv.air_defense * 0.9));
    }
  }

  // Launch origin = nearest player city to target
  const playerCities = Object.values(campaign.cities).filter(
    (c) => c.countryId === store.playerCountryId
  );
  let origin = playerCities[0] ?? { lon: player.labelPoint[0], lat: player.labelPoint[1] };
  let bestD = Infinity;
  for (const pc of playerCities) {
    const d = distSqLonLat(pc.lon, pc.lat, targetCity.lon, targetCity.lat);
    if (d < bestD) {
      bestD = d;
      origin = pc;
    }
  }

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  store.activeStrikes = [
    ...store.activeStrikes.filter((s) => now - s.createdAt < s.durationMs),
    {
      id: `strike-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      strikeType,
      fromLon: origin.lon,
      fromLat: origin.lat,
      toLon: targetCity.lon,
      toLat: targetCity.lat,
      color: spec.color,
      createdAt: now,
      durationMs: 1350,
    },
  ];
  store.version += 1;

  return {
    ok: true,
    goldSpent: spec.goldCost,
    debuff: nextDebuff,
    message: `${targetCity.name} hedefine ${spec.label} icra edildi! Şehir savunması -%${nextDebuff.defensePenalty} zayıflatıldı.`,
  };
}

/** Find the closest enemy border province of `targetCountryId` to launch an offensive against */
export function pickFrontlineEnemyTargetProvince(
  campaign: CampaignState,
  army: FrontlineArmy,
  targetCountryId: string
): CityData | null {
  const enemyCities = Object.values(campaign.cities).filter(
    (c) => c.countryId === targetCountryId
  );
  if (enemyCities.length === 0) return null;

  const anchorCities = army.assignedProvinceIds
    .map((id) => campaign.cities[id])
    .filter((c): c is CityData => Boolean(c));
  const fallbackAnchors =
    anchorCities.length > 0
      ? anchorCities
      : Object.values(campaign.cities).filter((c) => c.countryId === army.countryId);

  let bestCity = enemyCities[0];
  let bestDist = Infinity;
  for (const ec of enemyCities) {
    for (const ac of fallbackAnchors) {
      const d = distSqLonLat(ac.lon, ac.lat, ec.lon, ec.lat);
      if (d < bestDist) {
        bestDist = d;
        bestCity = ec;
      }
    }
  }
  return bestCity;
}

/**
 * MODERN AGE INSTANT COMBAT SIMULATION & PROVINCE CONQUEST
 * - Strictly enforces Peace-State Lock (requires active War status).
 * - Calculates Ground, Armor, Artillery/Missile, Air/SİHA Superiority vs Enemy Air Defense,
 *   Commander Skill/Trait bonus, Terrain/Building Fortification, and Strike Debuffs.
 * - On victory: transfers province ownership & automatically advances the commander's frontline!
 */
export function resolveInstantCombat(
  store: MilitaryStoreState,
  campaign: CampaignState,
  armyId: string,
  targetProvinceId: string
): {
  ok: boolean;
  message: string;
  report?: CombatSimulationReport;
  capturedProvinceId?: string;
  previousOwnerId?: string;
} {
  const army = store.armies.find((a) => a.id === armyId);
  if (!army) {
    return { ok: false, message: 'Taarruz için bir komutan ordusu seçin.' };
  }

  const targetCity = campaign.cities[targetProvinceId];
  if (!targetCity) {
    return { ok: false, message: 'Hedef şehir bulunamadı.' };
  }
  if (targetCity.countryId === store.playerCountryId) {
    return { ok: false, message: 'Bu şehir zaten kontrolünüz altında.' };
  }

  const defenderCountryId = targetCity.countryId;
  const defenderCountry = campaign.countries[defenderCountryId];
  const rel = campaign.relations[defenderCountryId];

  // STRICT PEACE-STATE LOCK
  if (!rel || rel.status !== 'war') {
    return {
      ok: false,
      message: `${defenderCountry?.name ?? defenderCountryId} ile barış halindesiniz! İşgal için önce Diplomatik menüden Casus Belli / Savaş İlanı verin.`,
    };
  }

  // Must have combat forces in the attacking army
  if (army.forces.infantry < 1000 && army.forces.armor < 10) {
    return {
      ok: false,
      message: `${army.armyName} emrinde yeterli kara birliği yok! Hazır Yedek Havuzundan takviye yapın.`,
    };
  }

  // Ensure AI defender has an inventory
  if (!store.aiCountryForces[defenderCountryId]) {
    store.aiCountryForces[defenderCountryId] = defenderCountry
      ? buildInitialForceInventoryForCountry(defenderCountry)
      : { infantry: 35000, armor: 100, artillery: 50, air_uav: 25, air_defense: 20, navy: 6 };
  }
  const aiTotal = store.aiCountryForces[defenderCountryId];
  const aiLv = store.aiTechLevels[defenderCountryId] ?? 1;

  // Defender allocates a proportional frontier garrison to defend this province
  const enemyCitiesCount = Math.max(
    1,
    Object.values(campaign.cities).filter((c) => c.countryId === defenderCountryId).length
  );
  const garrisonFraction = Math.min(0.65, Math.max(0.22, (targetCity.isCapital ? 1.55 : 1.0) / Math.sqrt(enemyCitiesCount)));
  const defGarrison: ForceInventory = {
    infantry: Math.max(2500, Math.round((aiTotal.infantry * garrisonFraction) / 100) * 100),
    armor: Math.max(8, Math.round(aiTotal.armor * garrisonFraction)),
    artillery: Math.max(5, Math.round(aiTotal.artillery * garrisonFraction)),
    air_uav: Math.max(3, Math.round(aiTotal.air_uav * garrisonFraction)),
    air_defense: Math.max(3, Math.round(aiTotal.air_defense * garrisonFraction)),
    navy: Math.round(aiTotal.navy * garrisonFraction),
  };

  // --- ATTACKER SCORE BREAKDOWN ---
  const infTech = getTechMultiplier(store.techLevels.infantry);
  const armTech = getTechMultiplier(store.techLevels.armor);
  const artTech = getTechMultiplier(store.techLevels.artillery);
  const airTech = getTechMultiplier(store.techLevels.air_uav);

  const traitGroundMult =
    army.traitId === 'armor_expert' || army.traitId === 'mountain_commando' ? 1.16 : 1.0;
  const traitArtMult = army.traitId === 'artillery_master' ? 1.2 : 1.0;
  const traitAirMult = army.traitId === 'uav_joint_ops' ? 1.22 : 1.0;

  const attackerGround = Math.round(
    (army.forces.infantry * FORCE_CLASS_CATALOG.infantry.powerPerUnit * infTech +
      army.forces.armor * FORCE_CLASS_CATALOG.armor.powerPerUnit * armTech) *
      traitGroundMult
  );
  const attackerMissile = Math.round(
    army.forces.artillery * FORCE_CLASS_CATALOG.artillery.powerPerUnit * artTech * traitArtMult
  );
  const rawAirUav =
    army.forces.air_uav * FORCE_CLASS_CATALOG.air_uav.powerPerUnit * airTech * traitAirMult;

  const defenderAirDefense = Math.round(
    defGarrison.air_defense * FORCE_CLASS_CATALOG.air_defense.powerPerUnit * getTechMultiplier(aiLv)
  );
  const attackerAirUav = Math.max(0, Math.round(rawAirUav - defenderAirDefense * 0.45));

  const commanderBonusPct = army.skill * 4 + (army.fortification > 0 ? 5 : 0);
  const attackerScore = Math.round(
    (attackerGround + attackerMissile + attackerAirUav) * (1 + commanderBonusPct / 100)
  );

  // --- DEFENDER SCORE BREAKDOWN ---
  const debuff = store.cityDebuffs[targetProvinceId];
  const strikeDebuffPct = debuff?.defensePenalty ?? 0;

  const terrainFort =
    targetCity.terrain === 'Dağlık' ? 22 : targetCity.terrain === 'Orman' ? 12 : 6;
  const buildingFort = (targetCity.buildings ?? []).includes('b_aa_fortress') ? 16 : 0;
  const capitalFort = targetCity.isCapital ? 15 : 0;
  const defenderFortificationPct = terrainFort + buildingFort + capitalFort;

  const defenderGround = Math.round(
    (defGarrison.infantry * FORCE_CLASS_CATALOG.infantry.powerPerUnit +
      defGarrison.armor * FORCE_CLASS_CATALOG.armor.powerPerUnit +
      defGarrison.artillery * FORCE_CLASS_CATALOG.artillery.powerPerUnit * 0.7) *
      getTechMultiplier(aiLv)
  );

  const effectiveFortMult = Math.max(
    0.35,
    1 + defenderFortificationPct / 100 - strikeDebuffPct / 100
  );
  const defenderScore = Math.max(10, Math.round(defenderGround * effectiveFortMult));

  const attackerWins = attackerScore >= defenderScore;
  const ratio = attackerWins
    ? Math.min(3.5, attackerScore / Math.max(1, defenderScore))
    : Math.min(3.5, defenderScore / Math.max(1, attackerScore));

  // Proportional losses (logistics trait mitigates attacker casualties)
  const logisticsMitigation = army.traitId === 'logistics_genius' ? 0.85 : 1.0;
  const atkLossRate = (attackerWins ? 0.14 / Math.sqrt(ratio) : 0.24) * logisticsMitigation;
  const defLossRate = attackerWins ? 0.42 : 0.18 / Math.sqrt(ratio);

  const attackerLosses: ForceInventory = {
    infantry: Math.min(army.forces.infantry, Math.round((army.forces.infantry * atkLossRate) / 100) * 100),
    armor: Math.min(army.forces.armor, Math.round(army.forces.armor * atkLossRate)),
    artillery: Math.min(army.forces.artillery, Math.round(army.forces.artillery * atkLossRate * 0.65)),
    air_uav: Math.min(army.forces.air_uav, Math.round(army.forces.air_uav * atkLossRate * 0.55)),
    air_defense: 0,
    navy: 0,
  };

  const defenderLosses: ForceInventory = {
    infantry: Math.min(aiTotal.infantry, Math.round((defGarrison.infantry * defLossRate) / 100) * 100),
    armor: Math.min(aiTotal.armor, Math.round(defGarrison.armor * defLossRate)),
    artillery: Math.min(aiTotal.artillery, Math.round(defGarrison.artillery * defLossRate)),
    air_uav: Math.min(aiTotal.air_uav, Math.round(defGarrison.air_uav * defLossRate * 0.5)),
    air_defense: Math.min(aiTotal.air_defense, Math.round(defGarrison.air_defense * defLossRate * 0.6)),
    navy: 0,
  };

  // Apply losses to both sides
  for (const id of FORCE_CLASS_ORDER) {
    army.forces[id] = Math.max(0, army.forces[id] - attackerLosses[id]);
    aiTotal[id] = Math.max(0, aiTotal[id] - defenderLosses[id]);
  }

  // Advance frontline automatically if province is conquered!
  if (attackerWins) {
    army.xp += 22;
    army.order = 'offensive';
    army.targetCountryId = defenderCountryId;
    if (!army.assignedProvinceIds.includes(targetProvinceId)) {
      army.assignedProvinceIds = [...army.assignedProvinceIds.slice(-4), targetProvinceId];
    }
    delete store.cityDebuffs[targetProvinceId];
  } else {
    army.xp += 8;
  }

  const report: CombatSimulationReport = {
    id: `battle-${Date.now()}`,
    winner: attackerWins ? 'attacker' : 'defender',
    captured: attackerWins,
    targetProvinceId,
    targetProvinceName: targetCity.name,
    defenderCountryId,
    defenderCountryName: defenderCountry?.name ?? defenderCountryId,
    attackerArmyId: army.id,
    attackerArmyName: army.armyName,
    commanderName: army.commanderName,
    attackerScore,
    defenderScore,
    breakdown: {
      attackerGround,
      attackerAirUav,
      attackerMissile,
      attackerCommanderBonusPct: commanderBonusPct,
      defenderGround,
      defenderAirDefense,
      defenderFortificationPct,
      strikeDebuffPct,
    },
    attackerLosses,
    defenderLosses,
    summary: attackerWins
      ? `${army.armyName} (${army.commanderName}), ${targetCity.name} savunmasını yararak şehri fethetti! Sınır hattı ileri taşındı.`
      : `${targetCity.name} savunması (${defenderCountry?.name}) taarruzu püskürttü. Hava/Füze bombardımanı ile savunmayı zayıflatıp tekrar deneyin.`,
  };

  store.lastCombatReport = report;
  store.version += 1;

  return {
    ok: true,
    message: report.summary,
    report,
    capturedProvinceId: attackerWins ? targetProvinceId : undefined,
    previousOwnerId: defenderCountryId,
  };
}

/**
 * Lightweight passive monthly maintenance inside MilitaryStore (zero React re-renders!):
 * - Border-watch armies gradually build fortification up to 35%.
 * - AI nations gently replenish minor losses if not bankrupt.
 */
export function tickMilitaryStorePassive(store: MilitaryStoreState): void {
  for (const army of store.armies) {
    if (army.order === 'border_watch' && army.assignedProvinceIds.length > 0) {
      army.fortification = Math.min(35, army.fortification + 3);
    }
  }
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (store.activeStrikes.length > 0) {
    store.activeStrikes = store.activeStrikes.filter((s) => now - s.createdAt < s.durationMs);
  }
}
