import type {
  BattleDetachment,
  BattleResultReport,
  BattleStrikeLog,
  BattleTerrainType,
  CampaignState,
  CountryData,
  MilitaryExpedition,
  TacticalBattleState,
  WarArmyCounts,
  WarUnitClassId,
  WarfareState,
} from '../types/game';

/**
 * MODERN AGE 2 STYLE ZERO-LAG WARFARE & DETACHMENT ENGINE
 * Pure, deterministic, mobile-friendly combat, expedition, and 2D tactical grid logic.
 */

export interface WarUnitClassDef {
  id: WarUnitClassId;
  name: string;
  shortName: string;
  category: 'ground' | 'air' | 'naval';
  powerPerUnit: number;
  personnelEquivalent: number;
  batchSize: number;
  costGold: number;
  costManpower: number;
  moveRange: number;
  attackRange: number;
  accentColor: string;
  description: string;
}

export const WAR_UNIT_ORDER: WarUnitClassId[] = [
  'infantry',
  'artillery',
  'apc',
  'tanks',
  'helicopters',
  'bombers',
  'submarines',
  'warships',
];

export const WAR_UNIT_CATALOG: Record<WarUnitClassId, WarUnitClassDef> = {
  infantry: {
    id: 'infantry',
    name: 'Piyade',
    shortName: 'Piyade',
    category: 'ground',
    powerPerUnit: 1.0,
    personnelEquivalent: 1,
    batchSize: 5000,
    costGold: 45,
    costManpower: 5000,
    moveRange: 2,
    attackRange: 1,
    accentColor: '#38bdf8',
    description: 'Şehir ve arazi kontrolünün temel kara gücü. Orman ve tepede yüksek savunma sağlar.',
  },
  artillery: {
    id: 'artillery',
    name: 'Toplar',
    shortName: 'Topçu',
    category: 'ground',
    powerPerUnit: 22,
    personnelEquivalent: 12,
    batchSize: 50,
    costGold: 65,
    costManpower: 450,
    moveRange: 1,
    attackRange: 3,
    accentColor: '#f97316',
    description: 'Uzun menzilli obüs ve roket bataryaları; düşman müfrezelerini uzaktan yıpratır.',
  },
  apc: {
    id: 'apc',
    name: 'Zırhlı Personel Araçları (ZPT)',
    shortName: 'ZPT',
    category: 'ground',
    powerPerUnit: 16,
    personnelEquivalent: 8,
    batchSize: 60,
    costGold: 55,
    costManpower: 400,
    moveRange: 3,
    attackRange: 2,
    accentColor: '#34d399',
    description: 'Hızlı mekanize intikal ve piyade destek ateşi sağlayan tekerlekli/paletli zırhlılar.',
  },
  tanks: {
    id: 'tanks',
    name: 'Tanklar',
    shortName: 'Tank',
    category: 'ground',
    powerPerUnit: 38,
    personnelEquivalent: 18,
    batchSize: 40,
    costGold: 95,
    costManpower: 350,
    moveRange: 2,
    attackRange: 2,
    accentColor: '#eab308',
    description: 'Ağır zırhlı ana muharebe tankları; cephe hattını yaran vurucu kara kuvveti.',
  },
  helicopters: {
    id: 'helicopters',
    name: 'Helikopterler',
    shortName: 'Helikopter',
    category: 'air',
    powerPerUnit: 58,
    personnelEquivalent: 25,
    batchSize: 15,
    costGold: 110,
    costManpower: 180,
    moveRange: 4,
    attackRange: 2,
    accentColor: '#60a5fa',
    description: 'Nehir ve engelleri aşan taarruz helikopterleri; zırhlı birliklere karşı ölümcüldür.',
  },
  bombers: {
    id: 'bombers',
    name: 'Bombardıman Uçakları',
    shortName: 'Uçak',
    category: 'air',
    powerPerUnit: 95,
    personnelEquivalent: 40,
    batchSize: 10,
    costGold: 145,
    costManpower: 140,
    moveRange: 4,
    attackRange: 3,
    accentColor: '#a855f7',
    description: 'Stratejik hava filoları ve taarruz uçakları; en uzun menzilli ağır darbe gücü.',
  },
  submarines: {
    id: 'submarines',
    name: 'Denizaltılar',
    shortName: 'Denizaltı',
    category: 'naval',
    powerPerUnit: 135,
    personnelEquivalent: 55,
    batchSize: 2,
    costGold: 130,
    costManpower: 160,
    moveRange: 3,
    attackRange: 2,
    accentColor: '#22d3ee',
    description: 'Kıyı hattında gizli torpido ve seyir füzesi desteği sağlayan denizaltı filosu.',
  },
  warships: {
    id: 'warships',
    name: 'Savaş Gemileri',
    shortName: 'Gemi',
    category: 'naval',
    powerPerUnit: 170,
    personnelEquivalent: 80,
    batchSize: 2,
    costGold: 160,
    costManpower: 240,
    moveRange: 3,
    attackRange: 3,
    accentColor: '#0ea5e9',
    description: 'Fırkateyn ve muhripler; kıyı bombardımanı ve deniz üstünlüğü sağlar.',
  },
};

export function createEmptyArmyCounts(): WarArmyCounts {
  return {
    infantry: 0,
    artillery: 0,
    apc: 0,
    tanks: 0,
    helicopters: 0,
    bombers: 0,
    submarines: 0,
    warships: 0,
  };
}

export function cloneArmyCounts(src: WarArmyCounts): WarArmyCounts {
  return {
    infantry: src.infantry ?? 0,
    artillery: src.artillery ?? 0,
    apc: src.apc ?? 0,
    tanks: src.tanks ?? 0,
    helicopters: src.helicopters ?? 0,
    bombers: src.bombers ?? 0,
    submarines: src.submarines ?? 0,
    warships: src.warships ?? 0,
  };
}

export function addArmyCounts(a: WarArmyCounts, b: WarArmyCounts): WarArmyCounts {
  const out = createEmptyArmyCounts();
  for (const id of WAR_UNIT_ORDER) {
    out[id] = Math.max(0, (a[id] ?? 0) + (b[id] ?? 0));
  }
  return out;
}

export function subtractArmyCounts(a: WarArmyCounts, b: WarArmyCounts): WarArmyCounts {
  const out = createEmptyArmyCounts();
  for (const id of WAR_UNIT_ORDER) {
    out[id] = Math.max(0, (a[id] ?? 0) - (b[id] ?? 0));
  }
  return out;
}

export function computeArmyPower(counts: WarArmyCounts): number {
  let total = 0;
  for (const id of WAR_UNIT_ORDER) {
    total += (counts[id] ?? 0) * WAR_UNIT_CATALOG[id].powerPerUnit;
  }
  return Math.round(total);
}

/** Total military strength displayed in Modern Age 2 format (e.g. 107.4k) */
export function computeArmyDisplayStrength(counts: WarArmyCounts): number {
  let total = 0;
  for (const id of WAR_UNIT_ORDER) {
    total += (counts[id] ?? 0) * WAR_UNIT_CATALOG[id].personnelEquivalent;
  }
  return Math.round(total);
}

export function computeTotalUnitCount(counts: WarArmyCounts): number {
  let sum = 0;
  for (const id of WAR_UNIT_ORDER) sum += counts[id] ?? 0;
  return sum;
}

export function formatStrengthCompact(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(val >= 100_000 ? 0 : 1)}k`;
  return String(Math.round(val));
}

export function formatExactNumber(val: number): string {
  return Math.round(val).toLocaleString('tr-TR');
}

/** Realistic 2026 national arsenal scaled from each country's militaryPower */
export function buildInitialCountryArsenal(country: CountryData): WarArmyCounts {
  const mp = Math.max(14, country.militaryPower || 42);
  const scale = Math.pow(mp / 72, 1.35);

  if (country.id === 'TUR') {
    return {
      infantry: 145000,
      artillery: 920,
      apc: 1480,
      tanks: 640,
      helicopters: 165,
      bombers: 92,
      submarines: 14,
      warships: 24,
    };
  }

  return {
    infantry: Math.max(12000, Math.round((85000 * scale) / 500) * 500),
    artillery: Math.max(40, Math.round(520 * scale)),
    apc: Math.max(70, Math.round(780 * scale)),
    tanks: Math.max(25, Math.round(380 * scale)),
    helicopters: Math.max(8, Math.round(95 * scale)),
    bombers: Math.max(6, Math.round(56 * scale)),
    submarines: Math.max(0, mp >= 35 ? Math.round(8 * scale) : 0),
    warships: Math.max(1, Math.round(14 * scale)),
  };
}

export function createInitialWarfareState(
  playerCountryId: string,
  countries: Record<string, CountryData>
): WarfareState {
  const player = countries[playerCountryId];
  const playerArsenal = player
    ? buildInitialCountryArsenal(player)
    : {
        infantry: 110000,
        artillery: 600,
        apc: 950,
        tanks: 450,
        helicopters: 120,
        bombers: 70,
        submarines: 10,
        warships: 18,
      };

  const enemyArsenals: Record<string, WarArmyCounts> = {};
  for (const c of Object.values(countries)) {
    if (c.id === playerCountryId) continue;
    enemyArsenals[c.id] = buildInitialCountryArsenal(c);
  }

  return {
    playerArsenal,
    enemyArsenals,
    expeditions: [],
    lastBattleResult: null,
  };
}

export function getEnemyArsenal(campaign: CampaignState, countryId: string): WarArmyCounts {
  const existing = campaign.warfare?.enemyArsenals?.[countryId];
  if (existing) return cloneArmyCounts(existing);
  const country = campaign.countries[countryId];
  if (!country) return createEmptyArmyCounts();
  return buildInitialCountryArsenal(country);
}

/** Produce units in Defense Industry panel directly into playerArsenal */
export function produceWarUnit(
  campaign: CampaignState,
  unitId: WarUnitClassId,
  batches = 1
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return { ok: false, next: campaign, message: 'Ülke bulunamadı.' };
  const def = WAR_UNIT_CATALOG[unitId];
  const count = Math.max(1, Math.min(10, Math.floor(batches)));
  const goldCost = def.costGold * count;
  const mpCost = def.costManpower * count;

  if (player.treasury < goldCost) {
    return { ok: false, next: campaign, message: `Yetersiz hazine: ${goldCost} Altın gerekli.` };
  }
  if (player.manpower < mpCost) {
    return {
      ok: false,
      next: campaign,
      message: `Yetersiz insan gücü: ${formatExactNumber(mpCost)} gerekli.`,
    };
  }

  const added = def.batchSize * count;
  const nextArsenal = cloneArmyCounts(campaign.warfare.playerArsenal);
  nextArsenal[unitId] += added;

  const next: CampaignState = {
    ...campaign,
    countries: {
      ...campaign.countries,
      [campaign.playerCountryId]: {
        ...player,
        treasury: player.treasury - goldCost,
        manpower: Math.max(0, player.manpower - mpCost),
      },
    },
    warfare: {
      ...campaign.warfare,
      playerArsenal: nextArsenal,
    },
  };

  return {
    ok: true,
    next,
    message: `+${formatExactNumber(added)} ${def.name} ana ordu envanterine eklendi.`,
  };
}

/** Calculate great-circle-like travel days, operation cost, and Force Balance meter */
export function estimateExpeditionPlan(
  campaign: CampaignState,
  targetCountryId: string,
  selectedForces: WarArmyCounts
): {
  costGold: number;
  costSupply: number;
  travelDays: number;
  playerPower: number;
  playerDisplayStrength: number;
  enemyPower: number;
  enemyDisplayStrength: number;
  balancePct: number;
  hasUnResolution: boolean;
  diplomaticPenaltyWarning: string | null;
} {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  const enemyArsenal = getEnemyArsenal(campaign, targetCountryId);

  const playerPower = computeArmyPower(selectedForces);
  const playerDisplayStrength = computeArmyDisplayStrength(selectedForces);
  const enemyPower = Math.max(1, computeArmyPower(enemyArsenal));
  const enemyDisplayStrength = computeArmyDisplayStrength(enemyArsenal);

  const totalPower = playerPower + enemyPower;
  const balancePct =
    totalPower > 0 ? Math.max(4, Math.min(96, Math.round((playerPower / totalPower) * 100))) : 50;

  // Distance in degrees -> realistic 8..34 days transit
  const pLon = player?.labelPoint?.[0] ?? 32.85;
  const pLat = player?.labelPoint?.[1] ?? 39.93;
  const tLon = target?.labelPoint?.[0] ?? 51.39;
  const tLat = target?.labelPoint?.[1] ?? 35.69;
  const degDist = Math.hypot((tLon - pLon) * Math.cos(((pLat + tLat) * Math.PI) / 360), tLat - pLat);
  const travelDays = Math.max(8, Math.min(34, Math.round(7 + degDist * 0.48)));

  // Operation gold & supply cost scales reasonably with expedition size
  const costGold = Math.max(35, Math.min(650, Math.round(28 + playerPower * 0.00055 + travelDays * 1.4)));
  const costSupply = Math.max(120, Math.round(playerDisplayStrength * 0.015 + travelDays * 18));

  const rel = campaign.relations[targetCountryId];
  const hasUnResolution = Boolean(rel?.status === 'war' || rel?.casusBelli);
  const diplomaticPenaltyWarning = hasUnResolution
    ? null
    : 'BM kararı veya Casus Belli olmadan başlatılan saldırı diplomatik ilişkilerde ağır ceza (-25 ilişki, -4 istikrar) doğurur.';

  return {
    costGold,
    costSupply,
    travelDays,
    playerPower,
    playerDisplayStrength,
    enemyPower,
    enemyDisplayStrength,
    balancePct,
    hasUnResolution,
    diplomaticPenaltyWarning,
  };
}

/** Step 2 -> 3: Launch expedition into transit ('en_route') */
export function launchExpedition(
  campaign: CampaignState,
  targetCountryId: string,
  selectedForces: WarArmyCounts,
  targetProvinceId: string | null = null
): { ok: boolean; next: CampaignState; expedition?: MilitaryExpedition; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  if (!player || !target || targetCountryId === campaign.playerCountryId) {
    return { ok: false, next: campaign, message: 'Geçerli bir hedef ülke seçin.' };
  }

  const totalUnits = computeTotalUnitCount(selectedForces);
  if (totalUnits <= 0) {
    return { ok: false, next: campaign, message: 'Sefer için en az bir askeri birlik seçmelisiniz.' };
  }

  // Clamp selected forces to available arsenal
  const clamped = createEmptyArmyCounts();
  for (const id of WAR_UNIT_ORDER) {
    clamped[id] = Math.max(0, Math.min(campaign.warfare.playerArsenal[id] ?? 0, Math.floor(selectedForces[id] ?? 0)));
  }
  if (computeTotalUnitCount(clamped) <= 0) {
    return { ok: false, next: campaign, message: 'Seçilen birlikler envanterde mevcut değil.' };
  }

  const plan = estimateExpeditionPlan(campaign, targetCountryId, clamped);
  if (player.treasury < plan.costGold) {
    return {
      ok: false,
      next: campaign,
      message: `Sefer maliyeti karşılanamıyor (${plan.costGold} Altın gerekli).`,
    };
  }

  const nextArsenal = subtractArmyCounts(campaign.warfare.playerArsenal, clamped);
  const existingRel = campaign.relations[targetCountryId] ?? {
    countryId: targetCountryId,
    score: 0,
    status: 'neutral' as const,
  };

  // Update relations to War + apply UN penalty if unsanctioned
  const nextRelations = {
    ...campaign.relations,
    [targetCountryId]: {
      ...existingRel,
      status: 'war' as const,
      score: Math.max(-100, existingRel.score - (plan.hasUnResolution ? 20 : 45)),
    },
  };

  const targetCity = targetProvinceId ? campaign.cities[targetProvinceId] : null;
  const expedition: MilitaryExpedition = {
    id: `exp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    attackerCountryId: campaign.playerCountryId,
    targetCountryId,
    targetCountryName: target.name,
    targetProvinceId: targetCity?.id ?? target.capitalId ?? null,
    forces: clamped,
    totalDays: plan.travelDays,
    daysRemaining: plan.travelDays,
    status: 'en_route',
    costGold: plan.costGold,
    costSupply: plan.costSupply,
    originLon: player.labelPoint[0],
    originLat: player.labelPoint[1],
    targetLon: targetCity?.lon ?? target.labelPoint[0],
    targetLat: targetCity?.lat ?? target.labelPoint[1],
    unSanctioned: plan.hasUnResolution,
    label: `Askeri İşgal - ${target.name}`,
  };

  // Ensure enemy arsenal is initialized in state
  const nextEnemyArsenals = {
    ...campaign.warfare.enemyArsenals,
    [targetCountryId]: getEnemyArsenal(campaign, targetCountryId),
  };

  const next: CampaignState = {
    ...campaign,
    relations: nextRelations,
    countries: {
      ...campaign.countries,
      [campaign.playerCountryId]: {
        ...player,
        treasury: player.treasury - plan.costGold,
        stability: Math.max(5, player.stability - (plan.hasUnResolution ? 0 : 4)),
      },
    },
    warfare: {
      ...campaign.warfare,
      playerArsenal: nextArsenal,
      enemyArsenals: nextEnemyArsenals,
      expeditions: [...campaign.warfare.expeditions, expedition],
    },
  };

  return {
    ok: true,
    next,
    expedition,
    message: `${target.name} üzerine askeri sefer başlatıldı! İntikal süresi: ${plan.travelDays} gün.`,
  };
}

/** Advance all active en_route & returning expeditions by N days */
export function advanceWarfareExpeditions(
  campaign: CampaignState,
  daysElapsed: number
): {
  next: CampaignState;
  arrivedExpeditionIds: string[];
  returnedMessages: string[];
} {
  if (!campaign.warfare || campaign.warfare.expeditions.length === 0 || daysElapsed <= 0) {
    return { next: campaign, arrivedExpeditionIds: [], returnedMessages: [] };
  }

  let nextArsenal = cloneArmyCounts(campaign.warfare.playerArsenal);
  const arrivedExpeditionIds: string[] = [];
  const returnedMessages: string[] = [];
  const remainingExpeditions: MilitaryExpedition[] = [];

  for (const exp of campaign.warfare.expeditions) {
    if (exp.status === 'en_route') {
      const rem = Math.max(0, exp.daysRemaining - daysElapsed);
      if (rem === 0) {
        arrivedExpeditionIds.push(exp.id);
        remainingExpeditions.push({ ...exp, daysRemaining: 0, status: 'awaiting_battle' });
      } else {
        remainingExpeditions.push({ ...exp, daysRemaining: rem });
      }
    } else if (exp.status === 'returning') {
      const rem = Math.max(0, exp.daysRemaining - daysElapsed);
      if (rem === 0) {
        nextArsenal = addArmyCounts(nextArsenal, exp.forces);
        returnedMessages.push(
          `${exp.targetCountryName} seferinden sağ kurtulan birlikler (${formatStrengthCompact(
            computeArmyDisplayStrength(exp.forces)
          )}) ana orduya katıldı.`
        );
      } else {
        remainingExpeditions.push({ ...exp, daysRemaining: rem });
      }
    } else {
      remainingExpeditions.push(exp);
    }
  }

  return {
    next: {
      ...campaign,
      warfare: {
        ...campaign.warfare,
        playerArsenal: nextArsenal,
        expeditions: remainingExpeditions,
      },
    },
    arrivedExpeditionIds,
    returnedMessages,
  };
}

/** Step 3 Option 3: Retreat & cancel operation, returning troops home */
export function retreatExpedition(
  campaign: CampaignState,
  expeditionId: string
): { next: CampaignState; message: string } {
  const exp = campaign.warfare.expeditions.find((e) => e.id === expeditionId);
  if (!exp) return { next: campaign, message: 'Sefer bulunamadı.' };

  const returnDays = Math.max(4, Math.round(exp.totalDays * 0.5));
  const updated = campaign.warfare.expeditions.map((e) =>
    e.id === expeditionId
      ? {
          ...e,
          status: 'returning' as const,
          totalDays: returnDays,
          daysRemaining: returnDays,
          originLon: e.targetLon,
          originLat: e.targetLat,
          targetLon: e.originLon,
          targetLat: e.originLat,
          label: `Geri Dönen Birlikler - ${e.targetCountryName}`,
        }
      : e
  );

  return {
    next: {
      ...campaign,
      warfare: {
        ...campaign.warfare,
        expeditions: updated,
      },
    },
    message: `${exp.targetCountryName} seferi iptal edildi. Birlikler ${returnDays} gün içinde üsse dönecek.`,
  };
}

/** Step 4: Automatically split selected forces evenly into 3 detachments (1., 2., 3. Müfreze) */
export function splitForcesIntoDetachments(
  forces: WarArmyCounts
): [WarArmyCounts, WarArmyCounts, WarArmyCounts] {
  const d1 = createEmptyArmyCounts();
  const d2 = createEmptyArmyCounts();
  const d3 = createEmptyArmyCounts();
  const groups = [d1, d2, d3];

  for (const id of WAR_UNIT_ORDER) {
    const total = Math.max(0, Math.floor(forces[id] ?? 0));
    const base = Math.floor(total / 3);
    const rem = total % 3;
    for (let i = 0; i < 3; i++) {
      groups[i][id] = base + (i < rem ? 1 : 0);
    }
  }

  return [d1, d2, d3];
}

/** Adjust a unit count inside one detachment by moving delta from/to the other detachments */
export function adjustDetachmentUnitCount(
  detachments: [WarArmyCounts, WarArmyCounts, WarArmyCounts],
  totalForces: WarArmyCounts,
  detachmentIndex: 0 | 1 | 2,
  unitId: WarUnitClassId,
  desiredValue: number
): [WarArmyCounts, WarArmyCounts, WarArmyCounts] {
  const next: [WarArmyCounts, WarArmyCounts, WarArmyCounts] = [
    cloneArmyCounts(detachments[0]),
    cloneArmyCounts(detachments[1]),
    cloneArmyCounts(detachments[2]),
  ];

  const total = Math.max(0, totalForces[unitId] ?? 0);
  const clamped = Math.max(0, Math.min(total, Math.floor(desiredValue)));
  const remainder = total - clamped;
  next[detachmentIndex][unitId] = clamped;

  const otherIndices = ([0, 1, 2] as const).filter((i) => i !== detachmentIndex);
  const otherCurrentSum = next[otherIndices[0]][unitId] + next[otherIndices[1]][unitId];

  if (otherCurrentSum === 0) {
    const half = Math.floor(remainder / 2);
    next[otherIndices[0]][unitId] = half + (remainder % 2);
    next[otherIndices[1]][unitId] = half;
  } else {
    const ratio0 = next[otherIndices[0]][unitId] / otherCurrentSum;
    const v0 = Math.round(remainder * ratio0);
    next[otherIndices[0]][unitId] = v0;
    next[otherIndices[1]][unitId] = Math.max(0, remainder - v0);
  }

  return next;
}

// ==================== STEP 5: 2D TACTICAL BATTLEFIELD ENGINE ====================

export const BATTLE_COLS = 10;
export const BATTLE_ROWS = 6;

export const TERRAIN_META: Record<
  BattleTerrainType,
  { label: string; defenseBonusPct: number; rangeBonus: number; passableGround: boolean }
> = {
  plain: { label: 'Ova', defenseBonusPct: 0, rangeBonus: 0, passableGround: true },
  hill: { label: 'Tepe (+%25 Sav / +1 Menzil)', defenseBonusPct: 25, rangeBonus: 1, passableGround: true },
  forest: { label: 'Orman (+%18 Sav)', defenseBonusPct: 18, rangeBonus: 0, passableGround: true },
  river: { label: 'Nehir (Geçit Gerekli)', defenseBonusPct: 0, rangeBonus: 0, passableGround: false },
  bridge: { label: 'Köprü', defenseBonusPct: -5, rangeBonus: 0, passableGround: true },
  coast: { label: 'Kıyı Denizi', defenseBonusPct: 10, rangeBonus: 0, passableGround: false },
};

function getDetachmentMovementRange(det: BattleDetachment): number {
  const hasAir = det.forces.helicopters > 0 || det.forces.bombers > 0;
  const hasFast = det.forces.apc > 0 || det.forces.tanks > 0;
  const hasNavalOnly =
    det.forces.infantry + det.forces.artillery + det.forces.apc + det.forces.tanks + det.forces.helicopters + det.forces.bombers === 0 &&
    det.forces.submarines + det.forces.warships > 0;
  if (hasNavalOnly) return 3;
  if (hasAir && det.forces.infantry === 0 && det.forces.tanks === 0) return 4;
  if (hasFast) return 3;
  return 2;
}

export function getDetachmentAttackRange(det: BattleDetachment, terrain: BattleTerrainType): number {
  let base = 2;
  if (det.forces.bombers > 0 || det.forces.artillery > 0 || det.forces.warships > 0) {
    base = 3;
  } else if (det.forces.tanks > 0 || det.forces.apc > 0 || det.forces.helicopters > 0 || det.forces.submarines > 0) {
    base = 2;
  } else {
    base = 1;
  }
  return base + (TERRAIN_META[terrain]?.rangeBonus ?? 0);
}

function isDetachmentAirMobile(det: BattleDetachment): boolean {
  return det.forces.helicopters > 0 || det.forces.bombers > 0;
}

function isDetachmentNavalOnly(det: BattleDetachment): boolean {
  const nonNaval =
    det.forces.infantry +
    det.forces.artillery +
    det.forces.apc +
    det.forces.tanks +
    det.forces.helicopters +
    det.forces.bombers;
  return nonNaval === 0 && det.forces.submarines + det.forces.warships > 0;
}

/** Build a balanced 10x6 2D Tactical Battlefield with hills, forests, river + 2 bridges, and optional coastal lane */
export function createTacticalBattleState(
  campaign: CampaignState,
  expedition: MilitaryExpedition,
  playerDetachments: [WarArmyCounts, WarArmyCounts, WarArmyCounts]
): TacticalBattleState {
  const attacker = campaign.countries[expedition.attackerCountryId];
  const defender = campaign.countries[expedition.targetCountryId];
  const enemyFull = getEnemyArsenal(campaign, expedition.targetCountryId);
  const enemyDetachments = splitForcesIntoDetachments(enemyFull);

  const hasNavalUnits =
    expedition.forces.warships +
      expedition.forces.submarines +
      enemyFull.warships +
      enemyFull.submarines >
    0;

  // Deterministic terrain seed based on target country ID
  const seed = expedition.targetCountryId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const grid: BattleTerrainType[][] = [];
  for (let r = 0; r < BATTLE_ROWS; r++) {
    const row: BattleTerrainType[] = [];
    for (let c = 0; c < BATTLE_COLS; c++) {
      if (hasNavalUnits && r === BATTLE_ROWS - 1) {
        row.push('coast');
      } else if (c === 4 || (c === 5 && r === 2)) {
        row.push('river');
      } else {
        row.push('plain');
      }
    }
    grid.push(row);
  }

  // Place 2 strategic bridges crossing the central river
  const bridgeRow1 = 1;
  const bridgeRow2 = hasNavalUnits ? 3 : 4;
  grid[bridgeRow1][4] = 'bridge';
  grid[bridgeRow2][4] = 'bridge';
  if (grid[2][5] === 'river') grid[2][5] = 'plain';

  // Place strategic hills and forests symmetrically with subtle variation
  const hillCoords: [number, number][] = [
    [2, 1],
    [3, 3],
    [6, 1],
    [7, 3],
    [seed % 2 === 0 ? 3 : 2, 0],
    [seed % 2 === 0 ? 6 : 7, 0],
  ];
  for (const [c, r] of hillCoords) {
    if (r < (hasNavalUnits ? BATTLE_ROWS - 1 : BATTLE_ROWS) && grid[r][c] === 'plain') {
      grid[r][c] = 'hill';
    }
  }

  const forestCoords: [number, number][] = [
    [2, 2],
    [3, 4],
    [6, 2],
    [7, 4],
    [5, 0],
    [5, 3],
  ];
  for (const [c, r] of forestCoords) {
    if (r < (hasNavalUnits ? BATTLE_ROWS - 1 : BATTLE_ROWS) && grid[r][c] === 'plain') {
      grid[r][c] = 'forest';
    }
  }

  const startRows = hasNavalUnits ? [0, 2, 4] : [1, 3, 4];

  const detachments: BattleDetachment[] = [];
  for (let i = 0; i < 3; i++) {
    const pForces = cloneArmyCounts(playerDetachments[i]);
    const pEmpty = computeTotalUnitCount(pForces) === 0;
    detachments.push({
      id: `p-det-${i + 1}`,
      side: 'player',
      index: (i + 1) as 1 | 2 | 3,
      name: `${i + 1}. Müfreze`,
      col: i === 1 ? 1 : 0,
      row: startRows[i],
      initialForces: cloneArmyCounts(pForces),
      forces: pForces,
      hasMoved: false,
      hasAttacked: false,
      eliminated: pEmpty,
    });
  }

  for (let i = 0; i < 3; i++) {
    const eForces = cloneArmyCounts(enemyDetachments[i]);
    const eEmpty = computeTotalUnitCount(eForces) === 0;
    detachments.push({
      id: `e-det-${i + 1}`,
      side: 'enemy',
      index: (i + 1) as 1 | 2 | 3,
      name: `${defender?.name ?? 'Düşman'} ${i + 1}. Müfreze`,
      col: i === 1 ? BATTLE_COLS - 2 : BATTLE_COLS - 1,
      row: startRows[i],
      initialForces: cloneArmyCounts(eForces),
      forces: eForces,
      hasMoved: false,
      hasAttacked: false,
      eliminated: eEmpty,
    });
  }

  return {
    expeditionId: expedition.id,
    attackerCountryId: expedition.attackerCountryId,
    attackerCountryName: attacker?.name ?? expedition.attackerCountryId,
    attackerIso2: attacker?.iso2 ?? 'tr',
    defenderCountryId: expedition.targetCountryId,
    defenderCountryName: defender?.name ?? expedition.targetCountryId,
    defenderIso2: defender?.iso2 ?? 'ir',
    cols: BATTLE_COLS,
    rows: BATTLE_ROWS,
    hasCoast: hasNavalUnits,
    grid,
    detachments,
    turn: 1,
    activeSide: 'player',
    winner: null,
    recentLogs: [],
    lastDestroyedBanner: null,
  };
}

/** BFS reachable cells for a detachment (respects river/bridges, coast, occupied cells) */
export function getReachableCells(
  battle: TacticalBattleState,
  detachmentId: string
): { col: number; row: number }[] {
  const det = battle.detachments.find((d) => d.id === detachmentId);
  if (!det || det.eliminated || det.hasMoved) return [];

  const maxSteps = getDetachmentMovementRange(det);
  const airMobile = isDetachmentAirMobile(det);
  const navalOnly = isDetachmentNavalOnly(det);

  const occupied = new Set<string>();
  for (const other of battle.detachments) {
    if (!other.eliminated && other.id !== det.id) {
      occupied.add(`${other.col},${other.row}`);
    }
  }

  const visited = new Map<string, number>();
  const queue: { col: number; row: number; dist: number }[] = [
    { col: det.col, row: det.row, dist: 0 },
  ];
  visited.set(`${det.col},${det.row}`, 0);

  const results: { col: number; row: number }[] = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist >= maxSteps) continue;

    for (const [dc, dr] of dirs) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (nc < 0 || nc >= battle.cols || nr < 0 || nr >= battle.rows) continue;
      const key = `${nc},${nr}`;
      if (occupied.has(key)) continue;

      const tile = battle.grid[nr][nc];
      if (navalOnly) {
        if (tile !== 'coast') continue;
      } else if (tile === 'coast') {
        if (!airMobile) continue;
      } else if (tile === 'river' && !airMobile) {
        continue;
      }

      const nextDist = cur.dist + 1;
      const prev = visited.get(key);
      if (prev !== undefined && prev <= nextDist) continue;
      visited.set(key, nextDist);
      results.push({ col: nc, row: nr });
      queue.push({ col: nc, row: nr, dist: nextDist });
    }
  }

  return results;
}

/** Enemy detachments within effective attack range (including Hill +1 range bonus) */
export function getAttackableTargetIds(
  battle: TacticalBattleState,
  detachmentId: string
): string[] {
  const det = battle.detachments.find((d) => d.id === detachmentId);
  if (!det || det.eliminated || det.hasAttacked) return [];

  const tile = battle.grid[det.row][det.col];
  const range = getDetachmentAttackRange(det, tile);

  return battle.detachments
    .filter((other) => {
      if (other.eliminated || other.side === det.side) return false;
      const dist = Math.abs(other.col - det.col) + Math.abs(other.row - det.row);
      return dist <= range;
    })
    .map((o) => o.id);
}

export function moveBattleDetachment(
  battle: TacticalBattleState,
  detachmentId: string,
  col: number,
  row: number
): TacticalBattleState {
  const reachable = getReachableCells(battle, detachmentId);
  if (!reachable.some((c) => c.col === col && c.row === row)) return battle;

  return {
    ...battle,
    detachments: battle.detachments.map((d) =>
      d.id === detachmentId ? { ...d, col, row, hasMoved: true } : d
    ),
  };
}

function checkBattleWinner(detachments: BattleDetachment[]): 'player' | 'enemy' | null {
  const playerAlive = detachments.some((d) => d.side === 'player' && !d.eliminated);
  const enemyAlive = detachments.some((d) => d.side === 'enemy' && !d.eliminated);
  if (!enemyAlive) return 'player';
  if (!playerAlive) return 'enemy';
  return null;
}

/** Resolve tactical strike between two detachments on the 2D battlefield */
export function attackBattleDetachment(
  battle: TacticalBattleState,
  attackerId: string,
  targetId: string
): { next: TacticalBattleState; strikeLog: BattleStrikeLog | null } {
  const attacker = battle.detachments.find((d) => d.id === attackerId);
  const target = battle.detachments.find((d) => d.id === targetId);
  if (!attacker || !target || attacker.eliminated || target.eliminated || attacker.hasAttacked) {
    return { next: battle, strikeLog: null };
  }

  const validTargets = getAttackableTargetIds(battle, attackerId);
  if (!validTargets.includes(targetId)) {
    return { next: battle, strikeLog: null };
  }

  const atkTile = battle.grid[attacker.row][attacker.col];
  const defTile = battle.grid[target.row][target.col];
  const defBonusPct = TERRAIN_META[defTile]?.defenseBonusPct ?? 0;
  const atkHillBonus = atkTile === 'hill' ? 1.15 : 1.0;

  const atkPower = computeArmyPower(attacker.forces) * atkHillBonus;
  const defPower = Math.max(1, computeArmyPower(target.forces));

  // Combined arms bonus when attacker brings armor/air/artillery together
  let synergy = 1.0;
  if (attacker.forces.tanks > 0 && attacker.forces.infantry > 0) synergy += 0.08;
  if (attacker.forces.artillery > 0) synergy += 0.07;
  if (attacker.forces.helicopters > 0 || attacker.forces.bombers > 0) synergy += 0.12;
  if (attacker.forces.warships > 0 || attacker.forces.submarines > 0) synergy += 0.08;

  const rawDamagePower =
    (atkPower * 0.42 * synergy) / (1 + defBonusPct / 100);
  // Fraction of defender detachment destroyed in this volley (20%..100%)
  const ratio = rawDamagePower / defPower;
  const killFraction = Math.min(1, Math.max(0.16, ratio * 0.85));

  const destroyed = createEmptyArmyCounts();
  const nextTargetForces = cloneArmyCounts(target.forces);
  let totalDestroyed = 0;

  for (const id of WAR_UNIT_ORDER) {
    const qty = target.forces[id] ?? 0;
    if (qty <= 0) continue;
    const lost =
      killFraction >= 0.94
        ? qty
        : Math.min(qty, Math.max(qty > 0 ? 1 : 0, Math.round(qty * killFraction)));
    destroyed[id] = lost;
    nextTargetForces[id] = Math.max(0, qty - lost);
    totalDestroyed += lost;
  }

  const targetEliminated = computeTotalUnitCount(nextTargetForces) <= 0;

  // Defender counter-fire (minor attrition on attacker if target survives and is in range)
  const nextAttackerForces = cloneArmyCounts(attacker.forces);
  if (!targetEliminated) {
    const counterFraction = Math.min(0.16, (defPower / Math.max(1, atkPower)) * 0.09);
    for (const id of WAR_UNIT_ORDER) {
      const qty = attacker.forces[id] ?? 0;
      if (qty <= 0) continue;
      const counterLoss = Math.min(qty - (id === 'infantry' && qty > 10 ? 1 : 0), Math.floor(qty * counterFraction));
      nextAttackerForces[id] = Math.max(0, qty - counterLoss);
    }
  }
  const attackerEliminated = computeTotalUnitCount(nextAttackerForces) <= 0;

  const terrainBonusLabel =
    defBonusPct > 0
      ? `${TERRAIN_META[defTile].label}`
      : atkTile === 'hill'
        ? 'Tepe Ateş Avantajı (+%15)'
        : null;

  const strikeLog: BattleStrikeLog = {
    id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    attackerId: attacker.id,
    attackerName: attacker.name,
    attackerSide: attacker.side,
    targetId: target.id,
    targetName: target.name,
    fromCol: attacker.col,
    fromRow: attacker.row,
    toCol: target.col,
    toRow: target.row,
    destroyed,
    totalDestroyed,
    terrainBonusLabel,
    timestamp: Date.now(),
  };

  const nextDetachments = battle.detachments.map((d) => {
    if (d.id === attacker.id) {
      return {
        ...d,
        forces: nextAttackerForces,
        hasAttacked: true,
        eliminated: attackerEliminated,
      };
    }
    if (d.id === target.id) {
      return {
        ...d,
        forces: nextTargetForces,
        eliminated: targetEliminated,
      };
    }
    return d;
  });

  const winner = checkBattleWinner(nextDetachments);

  return {
    next: {
      ...battle,
      detachments: nextDetachments,
      winner,
      recentLogs: [strikeLog, ...battle.recentLogs].slice(0, 8),
      lastDestroyedBanner: strikeLog,
    },
    strikeLog,
  };
}

/** Reset turn flags for a side */
export function startSideTurn(
  battle: TacticalBattleState,
  side: 'player' | 'enemy'
): TacticalBattleState {
  return {
    ...battle,
    activeSide: side,
    turn: side === 'player' ? battle.turn + 1 : battle.turn,
    detachments: battle.detachments.map((d) =>
      d.side === side ? { ...d, hasMoved: false, hasAttacked: false } : d
    ),
  };
}

/** Smart tactical AI for one side (used for Enemy Turn AND Player Auto-Commander!) */
export function executeAiTurnForSide(
  battle: TacticalBattleState,
  side: 'player' | 'enemy'
): { next: TacticalBattleState; actions: BattleStrikeLog[] } {
  let working: TacticalBattleState = {
    ...battle,
    activeSide: side,
    detachments: battle.detachments.map((d) =>
      d.side === side ? { ...d, hasMoved: false, hasAttacked: false } : d
    ),
  };
  const actions: BattleStrikeLog[] = [];

  const unitIds = working.detachments
    .filter((d) => d.side === side && !d.eliminated)
    .map((d) => d.id);

  for (const uid of unitIds) {
    if (working.winner) break;
    let unit = working.detachments.find((d) => d.id === uid);
    if (!unit || unit.eliminated) continue;

    // 1. Check if already in attack range; otherwise move toward closest opponent (preferring hills/bridges!)
    let targets = getAttackableTargetIds(working, uid);
    if (targets.length === 0) {
      const enemies = working.detachments.filter((d) => d.side !== side && !d.eliminated);
      if (enemies.length === 0) break;

      const reachable = getReachableCells(working, uid);
      if (reachable.length > 0) {
        let bestCell = reachable[0];
        let bestScore = -Infinity;
        for (const cell of reachable) {
          let minDist = Infinity;
          for (const e of enemies) {
            const dist = Math.abs(e.col - cell.col) + Math.abs(e.row - cell.row);
            if (dist < minDist) minDist = dist;
          }
          const tile = working.grid[cell.row][cell.col];
          const tileBonus = tile === 'hill' ? 1.4 : tile === 'forest' ? 0.6 : tile === 'bridge' ? 0.4 : 0;
          const score = -minDist * 2.2 + tileBonus;
          if (score > bestScore) {
            bestScore = score;
            bestCell = cell;
          }
        }
        working = moveBattleDetachment(working, uid, bestCell.col, bestCell.row);
        unit = working.detachments.find((d) => d.id === uid)!;
      }
      targets = getAttackableTargetIds(working, uid);
    }

    // 2. Attack weakest reachable enemy detachment to eliminate threats efficiently
    if (targets.length > 0 && !unit.hasAttacked) {
      const targetObjs = targets
        .map((tid) => working.detachments.find((d) => d.id === tid)!)
        .filter(Boolean)
        .sort((a, b) => computeArmyPower(a.forces) - computeArmyPower(b.forces));
      const { next, strikeLog } = attackBattleDetachment(working, uid, targetObjs[0].id);
      working = next;
      if (strikeLog) actions.push(strikeLog);
    }
  }

  return { next: working, actions };
}

/** Build the final 8-class BattleResultReport from a concluded TacticalBattleState */
export function buildBattleResultReport(
  battle: TacticalBattleState,
  conqueredProvinceNames: string[],
  returnDays: number
): BattleResultReport {
  let attackerInitial = createEmptyArmyCounts();
  let attackerSurvivors = createEmptyArmyCounts();
  let defenderInitial = createEmptyArmyCounts();
  let defenderSurvivors = createEmptyArmyCounts();

  for (const d of battle.detachments) {
    if (d.side === 'player') {
      attackerInitial = addArmyCounts(attackerInitial, d.initialForces);
      attackerSurvivors = addArmyCounts(attackerSurvivors, d.forces);
    } else {
      defenderInitial = addArmyCounts(defenderInitial, d.initialForces);
      defenderSurvivors = addArmyCounts(defenderSurvivors, d.forces);
    }
  }

  const attackerLosses = subtractArmyCounts(attackerInitial, attackerSurvivors);
  const defenderLosses = subtractArmyCounts(defenderInitial, defenderSurvivors);
  const victory = battle.winner === 'player';

  const summary = victory
    ? `${battle.attackerCountryName} orduları ${battle.defenderCountryName} savunmasını dağıtarak kesin zafer kazandı! ${
        conqueredProvinceNames.length > 0
          ? `${conqueredProvinceNames.join(', ')} topraklarımıza katıldı.`
          : 'Hedef bölge kontrol altına alındı.'
      }`
    : `${battle.defenderCountryName} savunması taarruzu durdurdu. Hayatta kalan müfrezeler ana üsse geri çekiliyor.`;

  return {
    id: `res-${Date.now().toString(36)}`,
    expeditionId: battle.expeditionId,
    victory,
    attackerCountryId: battle.attackerCountryId,
    attackerCountryName: battle.attackerCountryName,
    attackerIso2: battle.attackerIso2,
    defenderCountryId: battle.defenderCountryId,
    defenderCountryName: battle.defenderCountryName,
    defenderIso2: battle.defenderIso2,
    attackerInitial,
    attackerLosses,
    attackerSurvivors,
    defenderInitial,
    defenderLosses,
    defenderSurvivors,
    conqueredProvinceNames,
    conqueredCount: conqueredProvinceNames.length,
    returnDays,
    turnsFought: battle.turn,
    summary,
  };
}

/** Step 3 Option 2: Instant "Otomatik Sonuç" simulation using the exact same tactical rules */
export function resolveAutoBattleInstant(
  campaign: CampaignState,
  expedition: MilitaryExpedition
): TacticalBattleState {
  const playerSplit = splitForcesIntoDetachments(expedition.forces);
  let battle = createTacticalBattleState(campaign, expedition, playerSplit);

  let guard = 0;
  while (!battle.winner && guard < 40) {
    guard++;
    const pTurn = executeAiTurnForSide(battle, 'player');
    battle = pTurn.next;
    if (battle.winner) break;
    const eTurn = executeAiTurnForSide(battle, 'enemy');
    battle = eTurn.next;
    if (!battle.winner) {
      battle = startSideTurn(battle, 'player');
    }
  }

  // Tie-breaker if stalemate reached after 40 turns
  if (!battle.winner) {
    const pPower = battle.detachments
      .filter((d) => d.side === 'player')
      .reduce((s, d) => s + computeArmyPower(d.forces), 0);
    const ePower = battle.detachments
      .filter((d) => d.side === 'enemy')
      .reduce((s, d) => s + computeArmyPower(d.forces), 0);
    battle = { ...battle, winner: pPower >= ePower ? 'player' : 'enemy' };
  }

  return battle;
}

/** Step 6: Apply battle outcome to CampaignState (conquer territory on victory + queue Returning Troops) */
export function applyBattleOutcomeToCampaign(
  campaign: CampaignState,
  finishedBattle: TacticalBattleState
): { next: CampaignState; report: BattleResultReport } {
  const exp = campaign.warfare.expeditions.find((e) => e.id === finishedBattle.expeditionId);
  const victory = finishedBattle.winner === 'player';
  const defenderId = finishedBattle.defenderCountryId;
  const playerId = campaign.playerCountryId;

  const nextCities = { ...campaign.cities };
  const conqueredProvinceNames: string[] = [];

  if (victory) {
    // Annex target province + all remaining cities of the defeated nation if decisive victory (or up to 5 key cities per campaign)
    const enemyCities = Object.values(nextCities).filter((c) => c.countryId === defenderId);
    const toAnnex = enemyCities.length <= 6 ? enemyCities : enemyCities.slice(0, 5);
    for (const c of toAnnex) {
      nextCities[c.id] = {
        ...c,
        countryId: playerId,
        revoltRisk: Math.min(40, c.revoltRisk + 10),
      };
      conqueredProvinceNames.push(c.name);
    }
  }

  const returnDays = Math.max(5, Math.round((exp?.totalDays ?? 14) * 0.65));
  const report = buildBattleResultReport(finishedBattle, conqueredProvinceNames, returnDays);

  // Update enemy arsenal with survivors (or minor garrison floor if cities remain)
  const remainingEnemyCities = Object.values(nextCities).filter((c) => c.countryId === defenderId).length;
  const nextEnemyArsenal =
    remainingEnemyCities > 0
      ? addArmyCounts(report.defenderSurvivors, {
          ...createEmptyArmyCounts(),
          infantry: 4000,
          tanks: 15,
        })
      : createEmptyArmyCounts();

  // Remove completed expedition and add Returning Troops expedition if any survived
  const filteredExps = campaign.warfare.expeditions.filter(
    (e) => e.id !== finishedBattle.expeditionId
  );
  const hasSurvivors = computeTotalUnitCount(report.attackerSurvivors) > 0;
  if (hasSurvivors && exp) {
    filteredExps.push({
      ...exp,
      id: `ret-${Date.now().toString(36)}`,
      forces: cloneArmyCounts(report.attackerSurvivors),
      totalDays: returnDays,
      daysRemaining: returnDays,
      status: 'returning',
      // Swap origin/target so arrow points back home!
      originLon: exp.targetLon,
      originLat: exp.targetLat,
      targetLon: exp.originLon,
      targetLat: exp.originLat,
      label: `Geri Dönen Birlikler - ${exp.targetCountryName}`,
    });
  }

  const player = campaign.countries[playerId];
  const nextCountries = {
    ...campaign.countries,
    ...(player
      ? {
          [playerId]: {
            ...player,
            prestige: Math.max(0, player.prestige + (victory ? 6 : -3)),
          },
        }
      : {}),
  };

  return {
    next: {
      ...campaign,
      cities: nextCities,
      countries: nextCountries,
      operationsCount: campaign.operationsCount + 1,
      warfare: {
        ...campaign.warfare,
        enemyArsenals: {
          ...campaign.warfare.enemyArsenals,
          [defenderId]: nextEnemyArsenal,
        },
        expeditions: filteredExps,
        lastBattleResult: report,
      },
    },
    report,
  };
}

/** Special Country Strategic Actions (Nuclear Strike & Annexation Demand) */
export function executeNuclearStrikeOnCountry(
  campaign: CampaignState,
  targetCountryId: string
): { ok: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  if (!player || !target) return { ok: false, next: campaign, message: 'Hedef ülke bulunamadı.' };
  if (player.treasury < 320) {
    return { ok: false, next: campaign, message: 'Nükleer füze konuşlandırması için 320 Altın gerekli.' };
  }

  const enemyArsenal = getEnemyArsenal(campaign, targetCountryId);
  const crippled = createEmptyArmyCounts();
  for (const id of WAR_UNIT_ORDER) {
    crippled[id] = Math.round(enemyArsenal[id] * 0.42);
  }

  // Global diplomatic fallout
  const nextRelations = { ...campaign.relations };
  for (const [cid, rel] of Object.entries(nextRelations)) {
    nextRelations[cid] = {
      ...rel,
      score: Math.max(-100, rel.score - (cid === targetCountryId ? 85 : 22)),
      status: cid === targetCountryId ? 'war' : rel.status,
    };
  }

  return {
    ok: true,
    next: {
      ...campaign,
      relations: nextRelations,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: player.treasury - 320,
          stability: Math.max(5, player.stability - 8),
          prestige: Math.max(0, player.prestige - 5),
        },
        [targetCountryId]: {
          ...target,
          stability: Math.max(5, target.stability - 35),
          militaryPower: Math.max(8, Math.round(target.militaryPower * 0.5)),
        },
      },
      warfare: {
        ...campaign.warfare,
        enemyArsenals: {
          ...campaign.warfare.enemyArsenals,
          [targetCountryId]: crippled,
        },
      },
    },
    message: `${target.name} hedeflerine nükleer saldırı icra edildi! Düşman ordusunun %58'i imha oldu; uluslararası tepki sertleşti.`,
  };
}

export function executeAnnexationDemand(
  campaign: CampaignState,
  targetCountryId: string
): { ok: boolean; accepted: boolean; next: CampaignState; message: string } {
  const player = campaign.countries[campaign.playerCountryId];
  const target = campaign.countries[targetCountryId];
  if (!player || !target) return { ok: false, accepted: false, next: campaign, message: 'Ülke bulunamadı.' };
  if (player.diplomacyPoints < 12) {
    return {
      ok: false,
      accepted: false,
      next: campaign,
      message: 'İlhak talebi için en az 12 Diplomasi Puanı gerekli.',
    };
  }

  const playerPower = computeArmyPower(campaign.warfare.playerArsenal);
  const enemyPower = Math.max(1, computeArmyPower(getEnemyArsenal(campaign, targetCountryId)));
  const rel = campaign.relations[targetCountryId]?.score ?? 0;
  const accepted = playerPower >= enemyPower * 2.2 && (rel >= 45 || target.stability <= 30);

  const nextCities = { ...campaign.cities };
  let annexedCount = 0;
  if (accepted) {
    for (const c of Object.values(nextCities)) {
      if (c.countryId === targetCountryId) {
        nextCities[c.id] = { ...c, countryId: campaign.playerCountryId };
        annexedCount++;
      }
    }
  }

  const nextRelations = {
    ...campaign.relations,
    [targetCountryId]: {
      ...(campaign.relations[targetCountryId] ?? { countryId: targetCountryId, score: 0, status: 'neutral' }),
      score: accepted ? 100 : Math.max(-100, rel - 30),
    },
  };

  return {
    ok: true,
    accepted,
    next: {
      ...campaign,
      cities: nextCities,
      relations: nextRelations,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          diplomacyPoints: Number(Math.max(0, player.diplomacyPoints - 12).toFixed(1)),
          prestige: player.prestige + (accepted ? 8 : 0),
        },
      },
    },
    message: accepted
      ? `${target.name} ilhak talebini kabul etti! ${annexedCount} bölge barışçıl biçimde topraklarımıza katıldı.`
      : `${target.name} ilhak talebini reddetti! (Kabul için 2.2x askeri üstünlük ve yüksek ilişki veya düşük düşman istikrarı gerekir.)`,
  };
}
