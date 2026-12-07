import type {
  ArmyEchelon,
  ArmyOrderType,
  ArmyUnit,
  BattalionType,
  BrigadeSubtype,
  CityData,
  CommanderRank,
  CommanderTraitId,
  CountryData,
  DivisionTemplate,
  MilitaryCommander,
  UnitComposition,
  UnitTypeDef,
} from '../types/game';

export const ECHELON_ORDER: ArmyEchelon[] = ['brigade', 'division', 'corps', 'army'];

export const ECHELON_META: Record<
  ArmyEchelon,
  {
    label: string;
    shortCode: string;
    symbol: string;
    requiredRank: CommanderRank;
    personnelScale: number; // multiplier applied on base composition personnel
    minPersonnel: number;
    maxPersonnelHint: string;
    costMultiplier: number;
    nextEchelon: ArmyEchelon | null;
    prevEchelon: ArmyEchelon | null;
  }
> = {
  brigade: {
    label: 'Tugay',
    shortCode: 'TUG',
    symbol: 'X',
    requiredRank: 'brigadier',
    personnelScale: 1.0,
    minPersonnel: 3000,
    maxPersonnelHint: '3.000 - 5.000',
    costMultiplier: 1.0,
    nextEchelon: 'division',
    prevEchelon: null,
  },
  division: {
    label: 'Tümen',
    shortCode: 'TÜM',
    symbol: 'XX',
    requiredRank: 'major_general',
    personnelScale: 2.8,
    minPersonnel: 10000,
    maxPersonnelHint: '10.000 - 15.000',
    costMultiplier: 2.35,
    nextEchelon: 'corps',
    prevEchelon: 'brigade',
  },
  corps: {
    label: 'Kolordu',
    shortCode: 'KOL',
    symbol: 'XXX',
    requiredRank: 'lieutenant_general',
    personnelScale: 8.5,
    minPersonnel: 30000,
    maxPersonnelHint: '30.000 - 50.000',
    costMultiplier: 5.5,
    nextEchelon: 'army',
    prevEchelon: 'division',
  },
  army: {
    label: 'Ordu',
    shortCode: 'ORD',
    symbol: 'XXXX',
    requiredRank: 'general',
    personnelScale: 22.0,
    minPersonnel: 100000,
    maxPersonnelHint: '100.000+',
    costMultiplier: 11.5,
    nextEchelon: null,
    prevEchelon: 'corps',
  },
};

export const BRIGADE_SUBTYPE_META: Record<
  BrigadeSubtype,
  {
    label: string;
    unitType: UnitTypeDef['id'];
    description: string;
  }
> = {
  commando: {
    label: 'Komando Tugayı',
    unitType: 'cyber',
    description: 'Dağlık ve sınır bölgelerinde yüksek terörle mücadele ve sızma önleme kabiliyeti.',
  },
  armored: {
    label: 'Zırhlı Tugay',
    unitType: 'armor',
    description: 'Ana muharebe tankları ile yüksek yarma ve şok taarruz gücü.',
  },
  mechanized: {
    label: 'Mekanize Piyade',
    unitType: 'infantry',
    description: 'Zırhlı personel taşıyıcılarla destekli dengeli cephe muharebe birliği.',
  },
  artillery: {
    label: 'Topçu Tugayı',
    unitType: 'infantry',
    description: 'Fırtına obüsleri ve ÇNRA bataryalarıyla uzun menzilli ateş üstünlüğü.',
  },
  airborne: {
    label: 'Hava İndirme Tugayı',
    unitType: 'air',
    description: 'Hızlı intikal, ani kuşatma ve derin darbe harekâtlarına özel birlik.',
  },
};

export interface BattalionDef {
  id: BattalionType;
  name: string;
  shortName: string;
  personnel: number;
  firepower: number;
  armor: number;
  speedDelta: number;
  supplyUse: number;
  moraleBonus: number;
  costGold: number;
  maxSlots: number;
  description: string;
}

export const BATTALION_CATALOG: BattalionDef[] = [
  {
    id: 'infantry_bn',
    name: 'Piyade Taburu',
    shortName: 'Piyade',
    personnel: 850,
    firepower: 12,
    armor: 3,
    speedDelta: 0,
    supplyUse: 4,
    moraleBonus: 3,
    costGold: 22,
    maxSlots: 8,
    description: 'Temel hat tutma, şehir ve dağ muharebesi unsuru.',
  },
  {
    id: 'tank_bn',
    name: 'Tank Taburu',
    shortName: 'Tank',
    personnel: 520,
    firepower: 24,
    armor: 26,
    speedDelta: 4,
    supplyUse: 11,
    moraleBonus: 4,
    costGold: 55,
    maxSlots: 6,
    description: 'Altay / Leopard zırhlı yarma ve yüksek ateş gücü.',
  },
  {
    id: 'artillery_bn',
    name: 'Obüs / Topçu Bataryası',
    shortName: 'Obüs/Topçu',
    personnel: 460,
    firepower: 28,
    armor: 5,
    speedDelta: -3,
    supplyUse: 9,
    moraleBonus: 2,
    costGold: 44,
    maxSlots: 5,
    description: 'Fırtına K/M obüsleriyle ağır ateş desteği ve tahkimat kırma.',
  },
  {
    id: 'uav_co',
    name: 'SİHA / İHA Bölüğü',
    shortName: 'SİHA/İHA',
    personnel: 240,
    firepower: 21,
    armor: 2,
    speedDelta: 5,
    supplyUse: 6,
    moraleBonus: 5,
    costGold: 48,
    maxSlots: 4,
    description: 'Bayraktar/Akıncı hassas hedef tespiti, keşif ve zırh imha.',
  },
  {
    id: 'aa_bn',
    name: 'Hava Savunma Bataryası',
    shortName: 'Hava Sav.',
    personnel: 380,
    firepower: 14,
    armor: 10,
    speedDelta: -2,
    supplyUse: 7,
    moraleBonus: 4,
    costGold: 42,
    maxSlots: 4,
    description: 'Hisar / Siper katmanlı hava savunma şemsiyesi.',
  },
  {
    id: 'logistics_co',
    name: 'İstihkam ve Lojistik Destek',
    shortName: 'Lojistik',
    personnel: 420,
    firepower: 4,
    armor: 4,
    speedDelta: 4,
    supplyUse: -6, // Reduces net supply consumption!
    moraleBonus: 7,
    costGold: 30,
    maxSlots: 4,
    description: 'İkmal tüketimini azaltır, mevzilenme hızını ve morali yükseltir.',
  },
];

export const COMMANDER_RANK_META: Record<
  CommanderRank,
  {
    label: string;
    shortTitle: string;
    stars: number;
    echelon: ArmyEchelon;
    nextRank: CommanderRank | null;
    promoteXp: number;
  }
> = {
  brigadier: {
    label: 'Tuğgeneral',
    shortTitle: 'Tuğg.',
    stars: 1,
    echelon: 'brigade',
    nextRank: 'major_general',
    promoteXp: 100,
  },
  major_general: {
    label: 'Tümgeneral',
    shortTitle: 'Tümg.',
    stars: 2,
    echelon: 'division',
    nextRank: 'lieutenant_general',
    promoteXp: 120,
  },
  lieutenant_general: {
    label: 'Korgeneral',
    shortTitle: 'Korg.',
    stars: 3,
    echelon: 'corps',
    nextRank: 'general',
    promoteXp: 150,
  },
  general: {
    label: 'Orgeneral',
    shortTitle: 'Org.',
    stars: 4,
    echelon: 'army',
    nextRank: null,
    promoteXp: 999,
  },
};

export const COMMANDER_TRAITS: Record<
  CommanderTraitId,
  {
    name: string;
    bonusLabel: string;
    tankAttackMult?: number;
    mountainDefMult?: number;
    supplyUseMult?: number;
    borderSecurityMult?: number;
    firepowerMult?: number;
    casMult?: number;
  }
> = {
  armor_expert: {
    name: 'Zırhlı Harp Uzmanı',
    bonusLabel: '+%15 Tank Saldırısı',
    tankAttackMult: 1.15,
  },
  mountain_commando: {
    name: 'Dağ ve Komando Uzmanı',
    bonusLabel: '+%20 Engebeli Arazi Savunması',
    mountainDefMult: 1.2,
  },
  logistics_genius: {
    name: 'Lojistik Dehası',
    bonusLabel: '-%15 İkmal Tüketimi',
    supplyUseMult: 0.85,
  },
  border_security: {
    name: 'Sınır Güvenliği Uzmanı',
    bonusLabel: '+%25 Sınır Devriyesi & Terör Önleme',
    borderSecurityMult: 1.25,
  },
  artillery_master: {
    name: 'Topçu ve Ateş Desteği Ustası',
    bonusLabel: '+%15 Ateş Gücü',
    firepowerMult: 1.15,
  },
  uav_joint_ops: {
    name: 'SİHA & Müşterek Harekat',
    bonusLabel: '+%20 Yakın Hava Desteği',
    casMult: 1.2,
  },
};

export const ARMY_ORDER_META: Record<
  ArmyOrderType,
  {
    label: string;
    shortLabel: string;
    description: string;
    accentColor: string;
  }
> = {
  idle: {
    label: 'Garnizon Hazır Kıta',
    shortLabel: 'Hazır Kıta',
    description: 'Standart garnizon nöbeti ve normal ikmal tüketimi.',
    accentColor: '#94a3b8',
  },
  border_patrol: {
    label: 'Sınır Güvenliği ve Devriye',
    shortLabel: 'Sınır Devriyesi',
    description:
      'Barış zamanında aktiftir. Sınır hattında kaçakçılığı ve terör sızmalarını önler, iç güvenliği yükseltir ve isyan riskini hızla düşürür.',
    accentColor: '#38bdf8',
  },
  entrench: {
    label: 'Mevzilen ve Tahkimat Yap',
    shortLabel: 'Tahkimat',
    description:
      'Şehirde savunma mevzileri ve siperler kazarak zamanla +%40\'a kadar savunma bonusu biriktirir.',
    accentColor: '#eab308',
  },
  high_alert: {
    label: 'Teyakkuz / Alarm Durumu',
    shortLabel: 'Teyakkuz',
    description:
      'Tam mühimmat ve yüksek hazırlık seviyesi (+%15 muharebe tepkisi, sınır ihlaline anında karşılık; bakım maliyeti hafif artar).',
    accentColor: '#f97316',
  },
  rest_resupply: {
    label: 'Kışlada Dinlen ve İkmal Yenile',
    shortLabel: 'Dinlenme & İkmal',
    description:
      'Yıpranmış birliklerin personel eksiklerini hızla tamamlar, ikmal ve moral seviyesini yükseltir.',
    accentColor: '#10b981',
  },
  battle_plan: {
    label: 'Savaş Planı İcrası',
    shortLabel: 'Savaş Planı',
    description:
      'Çizilmiş cephe hattı ve taarruz okları boyunca koordineli harekât icra eder (Planlama Bonusu aktif).',
    accentColor: '#ef4444',
  },
};

export interface DerivedUnitStats {
  maxPersonnel: number;
  firepower: number;
  armor: number;
  speed: number;
  supplyUse: number;
  moraleCap: number;
  strength: number;
  costGold: number;
  costManpower: number;
}

/**
 * Deterministically computes real combat metrics from an ArmyUnit's echelon,
 * battalion composition (Division Designer), and assigned commander traits.
 */
export function computeCompositionStats(
  echelon: ArmyEchelon,
  composition: UnitComposition,
  commander?: MilitaryCommander | null
): DerivedUnitStats {
  const eMeta = ECHELON_META[echelon];
  let basePersonnel = 0;
  let firepower = 0;
  let armor = 0;
  let speed = 58;
  let supplyUse = 12;
  let moraleBonus = 0;
  let baseGold = 45;

  for (const bDef of BATTALION_CATALOG) {
    const count = Math.max(0, Math.round(composition[bDef.id] ?? 0));
    if (count === 0) continue;
    basePersonnel += bDef.personnel * count;
    firepower += bDef.firepower * count;
    armor += bDef.armor * count;
    speed += bDef.speedDelta * count;
    supplyUse += bDef.supplyUse * count;
    moraleBonus += bDef.moraleBonus * count;
    baseGold += bDef.costGold * count;
  }

  // Ensure minimum realistic floor even if player trims battalions down
  basePersonnel = Math.max(2600, basePersonnel);
  const maxPersonnel = Math.round(basePersonnel * eMeta.personnelScale);

  // Scale combat stats cleanly by echelon
  const combatScale =
    echelon === 'brigade'
      ? 1.0
      : echelon === 'division'
        ? 1.85
        : echelon === 'corps'
          ? 3.1
          : 5.2;

  let scaledFirepower = Math.round(Math.max(12, firepower) * combatScale);
  let scaledArmor = Math.round(Math.max(4, armor) * (echelon === 'brigade' ? 1 : 1.15));
  let scaledSupply = Math.max(8, Math.round(supplyUse * (echelon === 'brigade' ? 1 : echelon === 'division' ? 1.55 : echelon === 'corps' ? 2.4 : 3.6)));

  if (commander) {
    const trait = COMMANDER_TRAITS[commander.traitId];
    const skillMult = 1 + (commander.skill - 1) * 0.04;
    scaledFirepower = Math.round(scaledFirepower * skillMult);
    if (trait.tankAttackMult && (composition.tank_bn ?? 0) > 0) {
      scaledFirepower = Math.round(scaledFirepower * trait.tankAttackMult);
    }
    if (trait.firepowerMult) {
      scaledFirepower = Math.round(scaledFirepower * trait.firepowerMult);
    }
    if (trait.supplyUseMult) {
      scaledSupply = Math.max(6, Math.round(scaledSupply * trait.supplyUseMult));
    }
  }

  const clampedSpeed = Math.max(25, Math.min(96, Math.round(speed)));
  const moraleCap = Math.max(70, Math.min(100, 76 + moraleBonus));

  // Derive legacy strength counter used on map badges and combat resolution
  const strength = Math.max(
    6,
    Math.round((scaledFirepower * 0.32 + scaledArmor * 0.14 + maxPersonnel / 3200) * 0.72)
  );

  const costGold = Math.round(baseGold * eMeta.costMultiplier);
  const costManpower = Math.round(maxPersonnel * 0.45);

  return {
    maxPersonnel,
    firepower: scaledFirepower,
    armor: scaledArmor,
    speed: clampedSpeed,
    supplyUse: scaledSupply,
    moraleCap,
    strength,
    costGold,
    costManpower,
  };
}

export function createInitialDivisionTemplates(): DivisionTemplate[] {
  return [
    {
      id: 'tpl_commando_bde',
      name: 'Dağ ve Komando Tugayı',
      echelon: 'brigade',
      brigadeSubtype: 'commando',
      isDefault: true,
      composition: {
        infantry_bn: 3,
        tank_bn: 0,
        artillery_bn: 1,
        uav_co: 1,
        aa_bn: 1,
        logistics_co: 1,
      },
    },
    {
      id: 'tpl_armored_bde',
      name: 'Altay Zırhlı Tugayı',
      echelon: 'brigade',
      brigadeSubtype: 'armored',
      isDefault: true,
      composition: {
        infantry_bn: 1,
        tank_bn: 3,
        artillery_bn: 1,
        uav_co: 1,
        aa_bn: 1,
        logistics_co: 1,
      },
    },
    {
      id: 'tpl_mech_div',
      name: 'Mekanize Piyade Tümeni',
      echelon: 'division',
      brigadeSubtype: 'mechanized',
      isDefault: true,
      composition: {
        infantry_bn: 4,
        tank_bn: 2,
        artillery_bn: 2,
        uav_co: 1,
        aa_bn: 1,
        logistics_co: 2,
      },
    },
    {
      id: 'tpl_artillery_bde',
      name: 'Fırtına Topçu Tugayı',
      echelon: 'brigade',
      brigadeSubtype: 'artillery',
      isDefault: true,
      composition: {
        infantry_bn: 1,
        tank_bn: 0,
        artillery_bn: 3,
        uav_co: 2,
        aa_bn: 1,
        logistics_co: 1,
      },
    },
    {
      id: 'tpl_airborne_bde',
      name: 'Hava İndirme Tugayı',
      echelon: 'brigade',
      brigadeSubtype: 'airborne',
      isDefault: true,
      composition: {
        infantry_bn: 3,
        tank_bn: 0,
        artillery_bn: 1,
        uav_co: 2,
        aa_bn: 1,
        logistics_co: 1,
      },
    },
  ];
}

function makeCommander(
  id: string,
  countryId: string,
  name: string,
  rank: CommanderRank,
  traitId: CommanderTraitId,
  skill: number,
  xp: number,
  assignedUnitId: string | null,
  accentColor: string
): MilitaryCommander {
  const trait = COMMANDER_TRAITS[traitId];
  return {
    id,
    countryId,
    name,
    rank,
    traitId,
    traitName: trait.name,
    traitBonusLabel: trait.bonusLabel,
    skill,
    xp,
    assignedUnitId,
    accentColor,
  };
}

export function createInitialCommanders(playerCountry: CountryData): MilitaryCommander[] {
  const cid = playerCountry.id;
  if (cid === 'TUR') {
    return [
      // Orgeneraller (Ordu Komutanları)
      makeCommander('cmd_tur_1', 'TUR', 'Metin Tokel', 'general', 'armor_expert', 5, 65, 'army-tur-1st', '#38bdf8'),
      makeCommander('cmd_tur_2', 'TUR', 'Kemal Yeni', 'general', 'border_security', 5, 72, 'army-tur-2nd', '#eab308'),
      makeCommander('cmd_tur_3', 'TUR', 'Veli Tarakcı', 'general', 'mountain_commando', 4, 48, 'army-tur-3rd', '#10b981'),
      makeCommander('cmd_tur_4', 'TUR', 'İrfan Özsert', 'general', 'uav_joint_ops', 5, 55, 'army-tur-aegean', '#38bdf8'),
      makeCommander('cmd_tur_5', 'TUR', 'Selçuk Bayraktaroğlu', 'general', 'logistics_genius', 6, 84, null, '#eab308'),
      // Korgeneraller (Kolordu Komutanları)
      makeCommander('cmd_tur_6', 'TUR', 'Levent Ergün', 'lieutenant_general', 'armor_expert', 4, 80, 'corps-tur-3rd', '#38bdf8'),
      makeCommander('cmd_tur_7', 'TUR', 'Bahtiyar Ersay', 'lieutenant_general', 'uav_joint_ops', 5, 92, 'corps-tur-7th', '#f97316'),
      makeCommander('cmd_tur_8', 'TUR', 'Tuncay Altuğ', 'lieutenant_general', 'mountain_commando', 4, 40, 'corps-tur-9th', '#10b981'),
      makeCommander('cmd_tur_9', 'TUR', 'Gültekin Yaralı', 'lieutenant_general', 'logistics_genius', 3, 55, null, '#94a3b8'),
      // Tümgeneraller (Tümen Komutanları)
      makeCommander('cmd_tur_10', 'TUR', 'Zorlu Topaloğlu', 'major_general', 'border_security', 4, 115, 'div-tur-3rd', '#38bdf8'),
      makeCommander('cmd_tur_11', 'TUR', 'Emre Tayanç', 'major_general', 'armor_expert', 4, 62, 'div-tur-1st-mech', '#eab308'),
      makeCommander('cmd_tur_12', 'TUR', 'İlkay Altındağ', 'major_general', 'artillery_master', 3, 44, null, '#f97316'),
      // Tuğgeneraller (Tugay Komutanları)
      makeCommander('cmd_tur_13', 'TUR', 'Hakan Tunç', 'brigadier', 'armor_expert', 3, 105, 'bde-tur-2nd-arm', '#eab308'),
      makeCommander('cmd_tur_14', 'TUR', 'Alper Eser', 'brigadier', 'mountain_commando', 4, 88, 'bde-tur-1st-cmdo', '#10b981'),
      makeCommander('cmd_tur_15', 'TUR', 'Murat Yetkin', 'brigadier', 'artillery_master', 3, 52, 'bde-tur-57th-art', '#38bdf8'),
      makeCommander('cmd_tur_16', 'TUR', 'Serdar Atasoy', 'brigadier', 'logistics_genius', 3, 35, null, '#94a3b8'),
    ];
  }

  const internationalNames: Record<string, string[]> = {
    USA: ['Christopher Cavoli', 'Randy George', 'Michael Kurilla', 'Charles Flynn', 'Laura Richardson', 'Andrew Poppas', 'James Rainey', 'Gregory Guillot', 'Douglas Sims', 'Bryan Fenton'],
    RUS: ['Valery Gerasimov', 'Oleg Salyukov', 'Andrey Mordvichev', 'Alexander Lapin', 'Sergey Kuzovlev', 'Mikhail Teplinsky', 'Yevgeny Nikiforov', 'Rustam Muradov', 'Ivan Popov', 'Dmitry Bulgakov'],
    DEU: ['Carsten Breuer', 'Alfons Mais', 'Andreas Hoppe', 'Harald Gante', 'Jörg Vollmer', 'Michael Hochwart', 'Christian Freuding', 'Markus Laubenthal', 'Gunnar Brügner', 'Stefan Lüth'],
    FRA: ['Thierry Burkhard', 'Pierre Schill', 'Bertrand Toujouse', 'Vincent Giraud', 'Nicolas Le Nen', 'Christophe Abad', 'Laurent Michon', 'Hervé Pierre', 'Éric Bellot', 'Pascal Ianni'],
    GBR: ['Tony Radakin', 'Roly Walker', 'Sharon Nesmith', 'Ralph Wooddisse', 'Tom Copinger-Symes', 'James Bowder', 'Nick Perry', 'Chris Tickell', 'Tim Hyams', 'Giles Hill'],
  };

  const pool = internationalNames[cid] ?? [
    `${playerCountry.name} Org. Komutanı I`,
    `${playerCountry.name} Org. Komutanı II`,
    `${playerCountry.name} Korg. Komutanı I`,
    `${playerCountry.name} Korg. Komutanı II`,
    `${playerCountry.name} Tümg. Komutanı I`,
    `${playerCountry.name} Tümg. Komutanı II`,
    `${playerCountry.name} Tuğg. Komutanı I`,
    `${playerCountry.name} Tuğg. Komutanı II`,
    `${playerCountry.name} Tuğg. Komutanı III`,
    `${playerCountry.name} Tuğg. Komutanı IV`,
  ];

  const traits: CommanderTraitId[] = [
    'armor_expert',
    'logistics_genius',
    'uav_joint_ops',
    'border_security',
    'mountain_commando',
    'artillery_master',
  ];

  const specs: { rank: CommanderRank; unitId: string | null; skill: number; xp: number }[] = [
    { rank: 'general', unitId: `army-${cid.toLowerCase()}-1st`, skill: 5, xp: 60 },
    { rank: 'general', unitId: null, skill: 4, xp: 35 },
    { rank: 'lieutenant_general', unitId: `corps-${cid.toLowerCase()}-1st`, skill: 4, xp: 75 },
    { rank: 'lieutenant_general', unitId: null, skill: 3, xp: 40 },
    { rank: 'major_general', unitId: `div-${cid.toLowerCase()}-1st`, skill: 4, xp: 105 },
    { rank: 'major_general', unitId: null, skill: 3, xp: 45 },
    { rank: 'brigadier', unitId: `bde-${cid.toLowerCase()}-1st`, skill: 3, xp: 105 },
    { rank: 'brigadier', unitId: `bde-${cid.toLowerCase()}-2nd`, skill: 3, xp: 50 },
    { rank: 'brigadier', unitId: null, skill: 3, xp: 30 },
    { rank: 'brigadier', unitId: null, skill: 2, xp: 20 },
  ];

  return specs.map((sp, i) =>
    makeCommander(
      `cmd_${cid.toLowerCase()}_${i + 1}`,
      cid,
      pool[i % pool.length],
      sp.rank,
      traits[i % traits.length],
      sp.skill,
      sp.xp,
      sp.unitId,
      playerCountry.color
    )
  );
}

function buildArmyUnit(params: {
  id: string;
  countryId: string;
  provinceId: string;
  name: string;
  echelon: ArmyEchelon;
  parentId: string | null;
  brigadeSubtype: BrigadeSubtype;
  commander?: MilitaryCommander | null;
  fallbackCommanderName?: string;
  composition: UnitComposition;
  order?: ArmyOrderType;
  entrenchment?: number;
  morale?: number;
  supply?: number;
  experience?: number;
  templateId?: string;
}): ArmyUnit {
  const stats = computeCompositionStats(params.echelon, params.composition, params.commander);
  const rankPrefix = params.commander
    ? `${COMMANDER_RANK_META[params.commander.rank].shortTitle} ${params.commander.name}`
    : params.fallbackCommanderName ?? 'Komutan Atanmamış';

  return {
    id: params.id,
    countryId: params.countryId,
    provinceId: params.provinceId,
    name: params.name,
    echelon: params.echelon,
    parentId: params.parentId,
    brigadeSubtype: params.brigadeSubtype,
    commanderId: params.commander?.id ?? null,
    commanderName: rankPrefix,
    personnel: stats.maxPersonnel,
    maxPersonnel: stats.maxPersonnel,
    strength: stats.strength,
    firepower: stats.firepower,
    armor: stats.armor,
    speed: stats.speed,
    supplyUse: stats.supplyUse,
    morale: params.morale ?? 86,
    supply: params.supply ?? 94,
    entrenchment: params.entrenchment ?? 0,
    experience: params.experience ?? 28,
    order: params.order ?? 'idle',
    composition: { ...params.composition },
    templateId: params.templateId,
    unitType: BRIGADE_SUBTYPE_META[params.brigadeSubtype].unitType,
    targetProvinceId: null,
    marchProgress: 0,
  };
}

/**
 * Generates the initial 2026 hierarchical Order of Battle for the player nation
 * (full 4-tier TSK hierarchy for Turkey, realistic hierarchy for any selected nation)
 * plus rival national garrisons across the globe.
 */
export function createInitialOrderOfBattle(
  countries: CountryData[],
  cities: CityData[],
  playerCountryId: string,
  commanders: MilitaryCommander[]
): ArmyUnit[] {
  const armies: ArmyUnit[] = [];
  const cmdByUnit = new Map<string, MilitaryCommander>();
  for (const cmd of commanders) {
    if (cmd.assignedUnitId) cmdByUnit.set(cmd.assignedUnitId, cmd);
  }

  const pickCity = (countryId: string, preferredIds: string[]): string | null => {
    for (const id of preferredIds) {
      if (cities.some((c) => c.id === id && c.countryId === countryId)) return id;
    }
    const owned = cities.filter((c) => c.countryId === countryId);
    return owned[0]?.id ?? null;
  };

  for (const country of countries) {
    if (country.id === playerCountryId && country.id === 'TUR') {
      const ist = pickCity('TUR', ['istanbul', 'bursa', 'ankara']) ?? 'istanbul';
      const ank = pickCity('TUR', ['ankara', 'konya', 'eskisehir']) ?? ist;
      const izmir = pickCity('TUR', ['izmir', 'antalya', 'bursa']) ?? ist;
      const gaziantep = pickCity('TUR', ['sanliurfa', 'gaziantep', 'adana', 'diyarbakir']) ?? ank;
      const erzurum = pickCity('TUR', ['erzurum', 'van', 'sivas', 'trabzon']) ?? ank;
      const kayseri = pickCity('TUR', ['kayseri', 'sivas', 'konya', 'ankara']) ?? ank;

      // 1. Ordu (Marmara & Batı) -> 3. Kolordu -> 1. Mekanize Tümen + 2. Zırhlı Tugay
      armies.push(
        buildArmyUnit({
          id: 'army-tur-1st',
          countryId: 'TUR',
          provinceId: ist,
          name: '1. Ordu Komutanlığı',
          echelon: 'army',
          parentId: null,
          brigadeSubtype: 'mechanized',
          commander: cmdByUnit.get('army-tur-1st'),
          composition: { infantry_bn: 4, tank_bn: 2, artillery_bn: 2, uav_co: 2, aa_bn: 2, logistics_co: 2 },
          order: 'entrench',
          entrenchment: 12,
          experience: 44,
        }),
        buildArmyUnit({
          id: 'corps-tur-3rd',
          countryId: 'TUR',
          provinceId: ist,
          name: '3. Kolordu (NATO HRF)',
          echelon: 'corps',
          parentId: 'army-tur-1st',
          brigadeSubtype: 'armored',
          commander: cmdByUnit.get('corps-tur-3rd'),
          composition: { infantry_bn: 3, tank_bn: 3, artillery_bn: 2, uav_co: 1, aa_bn: 1, logistics_co: 2 },
          order: 'high_alert',
          experience: 48,
        }),
        buildArmyUnit({
          id: 'div-tur-1st-mech',
          countryId: 'TUR',
          provinceId: ank,
          name: '1. Mekanize Piyade Tümeni',
          echelon: 'division',
          parentId: 'corps-tur-3rd',
          brigadeSubtype: 'mechanized',
          commander: cmdByUnit.get('div-tur-1st-mech'),
          composition: { infantry_bn: 4, tank_bn: 2, artillery_bn: 2, uav_co: 1, aa_bn: 1, logistics_co: 2 },
          order: 'idle',
          templateId: 'tpl_mech_div',
          experience: 36,
        }),
        buildArmyUnit({
          id: 'bde-tur-2nd-arm',
          countryId: 'TUR',
          provinceId: ank,
          name: '2. Zırhlı Tugay',
          echelon: 'brigade',
          parentId: 'div-tur-1st-mech',
          brigadeSubtype: 'armored',
          commander: cmdByUnit.get('bde-tur-2nd-arm'),
          composition: { infantry_bn: 1, tank_bn: 3, artillery_bn: 1, uav_co: 1, aa_bn: 1, logistics_co: 1 },
          order: 'idle',
          templateId: 'tpl_armored_bde',
          experience: 40,
        }),
        // 2. Ordu (Güney Sınırı) -> 7. Kolordu -> 3. Piyade Tümeni (Sınır Devriyesi!) + 1. Komando Tugayı
        buildArmyUnit({
          id: 'army-tur-2nd',
          countryId: 'TUR',
          provinceId: gaziantep,
          name: '2. Ordu Komutanlığı',
          echelon: 'army',
          parentId: null,
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get('army-tur-2nd'),
          composition: { infantry_bn: 4, tank_bn: 2, artillery_bn: 2, uav_co: 3, aa_bn: 1, logistics_co: 2 },
          order: 'border_patrol',
          experience: 58,
        }),
        buildArmyUnit({
          id: 'corps-tur-7th',
          countryId: 'TUR',
          provinceId: gaziantep,
          name: '7. Kolordu Komutanlığı',
          echelon: 'corps',
          parentId: 'army-tur-2nd',
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get('corps-tur-7th'),
          composition: { infantry_bn: 4, tank_bn: 1, artillery_bn: 2, uav_co: 2, aa_bn: 1, logistics_co: 2 },
          order: 'border_patrol',
          experience: 52,
        }),
        buildArmyUnit({
          id: 'div-tur-3rd',
          countryId: 'TUR',
          provinceId: gaziantep,
          name: '3. Piyade Tümeni',
          echelon: 'division',
          parentId: 'corps-tur-7th',
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get('div-tur-3rd'),
          composition: { infantry_bn: 4, tank_bn: 1, artillery_bn: 2, uav_co: 2, aa_bn: 1, logistics_co: 2 },
          order: 'border_patrol',
          templateId: 'tpl_mech_div',
          experience: 55,
        }),
        buildArmyUnit({
          id: 'bde-tur-1st-cmdo',
          countryId: 'TUR',
          provinceId: kayseri,
          name: '1. Komando Tugayı (Kayseri)',
          echelon: 'brigade',
          parentId: 'div-tur-3rd',
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get('bde-tur-1st-cmdo'),
          composition: { infantry_bn: 3, tank_bn: 0, artillery_bn: 1, uav_co: 2, aa_bn: 1, logistics_co: 1 },
          order: 'high_alert',
          templateId: 'tpl_commando_bde',
          experience: 64,
        }),
        // 3. Ordu (Doğu Cephesi) -> 9. Kolordu
        buildArmyUnit({
          id: 'army-tur-3rd',
          countryId: 'TUR',
          provinceId: erzurum,
          name: '3. Ordu Komutanlığı',
          echelon: 'army',
          parentId: null,
          brigadeSubtype: 'mechanized',
          commander: cmdByUnit.get('army-tur-3rd'),
          composition: { infantry_bn: 4, tank_bn: 1, artillery_bn: 3, uav_co: 2, aa_bn: 1, logistics_co: 2 },
          order: 'entrench',
          entrenchment: 16,
          experience: 42,
        }),
        buildArmyUnit({
          id: 'corps-tur-9th',
          countryId: 'TUR',
          provinceId: erzurum,
          name: '9. Kolordu Komutanlığı',
          echelon: 'corps',
          parentId: 'army-tur-3rd',
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get('corps-tur-9th'),
          composition: { infantry_bn: 4, tank_bn: 1, artillery_bn: 2, uav_co: 1, aa_bn: 1, logistics_co: 2 },
          order: 'border_patrol',
          experience: 38,
        }),
        // Ege Ordusu -> 57. Topçu Tugayı
        buildArmyUnit({
          id: 'army-tur-aegean',
          countryId: 'TUR',
          provinceId: izmir,
          name: 'Ege Ordusu Komutanlığı',
          echelon: 'army',
          parentId: null,
          brigadeSubtype: 'airborne',
          commander: cmdByUnit.get('army-tur-aegean'),
          composition: { infantry_bn: 3, tank_bn: 1, artillery_bn: 2, uav_co: 2, aa_bn: 2, logistics_co: 2 },
          order: 'idle',
          experience: 45,
        }),
        buildArmyUnit({
          id: 'bde-tur-57th-art',
          countryId: 'TUR',
          provinceId: izmir,
          name: '57. Topçu Tugayı',
          echelon: 'brigade',
          parentId: 'army-tur-aegean',
          brigadeSubtype: 'artillery',
          commander: cmdByUnit.get('bde-tur-57th-art'),
          composition: { infantry_bn: 1, tank_bn: 0, artillery_bn: 3, uav_co: 2, aa_bn: 1, logistics_co: 1 },
          order: 'entrench',
          entrenchment: 10,
          templateId: 'tpl_artillery_bde',
          experience: 40,
        })
      );
      continue;
    }

    const ownedCities = cities.filter((c) => c.countryId === country.id);
    if (ownedCities.length === 0) continue;
    const cap = ownedCities.find((c) => c.isCapital) ?? ownedCities[0];
    const second = ownedCities.find((c) => c.id !== cap.id) ?? cap;

    if (country.id === playerCountryId) {
      const slug = country.id.toLowerCase();
      armies.push(
        buildArmyUnit({
          id: `army-${slug}-1st`,
          countryId: country.id,
          provinceId: cap.id,
          name: `${country.name} 1. Ordu`,
          echelon: 'army',
          parentId: null,
          brigadeSubtype: 'mechanized',
          commander: cmdByUnit.get(`army-${slug}-1st`),
          composition: { infantry_bn: 4, tank_bn: 2, artillery_bn: 2, uav_co: 2, aa_bn: 1, logistics_co: 2 },
          order: 'idle',
          experience: 40,
        }),
        buildArmyUnit({
          id: `corps-${slug}-1st`,
          countryId: country.id,
          provinceId: cap.id,
          name: '1. Kolordu Komutanlığı',
          echelon: 'corps',
          parentId: `army-${slug}-1st`,
          brigadeSubtype: 'armored',
          commander: cmdByUnit.get(`corps-${slug}-1st`),
          composition: { infantry_bn: 3, tank_bn: 2, artillery_bn: 2, uav_co: 1, aa_bn: 1, logistics_co: 2 },
          order: 'entrench',
          entrenchment: 10,
        }),
        buildArmyUnit({
          id: `div-${slug}-1st`,
          countryId: country.id,
          provinceId: second.id,
          name: '1. Mekanize Tümeni',
          echelon: 'division',
          parentId: `corps-${slug}-1st`,
          brigadeSubtype: 'mechanized',
          commander: cmdByUnit.get(`div-${slug}-1st`),
          composition: { infantry_bn: 4, tank_bn: 2, artillery_bn: 2, uav_co: 1, aa_bn: 1, logistics_co: 2 },
          order: 'border_patrol',
          templateId: 'tpl_mech_div',
        }),
        buildArmyUnit({
          id: `bde-${slug}-1st`,
          countryId: country.id,
          provinceId: cap.id,
          name: '1. Zırhlı Tugay',
          echelon: 'brigade',
          parentId: `div-${slug}-1st`,
          brigadeSubtype: 'armored',
          commander: cmdByUnit.get(`bde-${slug}-1st`),
          composition: { infantry_bn: 1, tank_bn: 3, artillery_bn: 1, uav_co: 1, aa_bn: 1, logistics_co: 1 },
          templateId: 'tpl_armored_bde',
        }),
        buildArmyUnit({
          id: `bde-${slug}-2nd`,
          countryId: country.id,
          provinceId: second.id,
          name: '2. Komando Tugayı',
          echelon: 'brigade',
          parentId: `div-${slug}-1st`,
          brigadeSubtype: 'commando',
          commander: cmdByUnit.get(`bde-${slug}-2nd`),
          composition: { infantry_bn: 3, tank_bn: 0, artillery_bn: 1, uav_co: 1, aa_bn: 1, logistics_co: 1 },
          order: 'border_patrol',
          templateId: 'tpl_commando_bde',
        })
      );
    } else {
      // Rival nation realistic corps/division garrison
      const echelon: ArmyEchelon = country.militaryPower >= 82 ? 'corps' : 'division';
      armies.push(
        buildArmyUnit({
          id: `army-${country.id}-cap`,
          countryId: country.id,
          provinceId: cap.id,
          name: `${country.name} ${echelon === 'corps' ? '1. Kolordu' : '1. Tümen'}`,
          echelon,
          parentId: null,
          brigadeSubtype: country.militaryPower >= 80 ? 'armored' : 'mechanized',
          fallbackCommanderName: `${country.code} Merkez Komutanı`,
          composition: {
            infantry_bn: 3,
            tank_bn: country.militaryPower >= 80 ? 2 : 1,
            artillery_bn: 2,
            uav_co: 1,
            aa_bn: 1,
            logistics_co: 1,
          },
          entrenchment: 8,
        })
      );
    }
  }

  return armies;
}

export function formatPersonnel(personnel: number): string {
  if (personnel >= 1000) {
    return `${(personnel / 1000).toFixed(1)}k`;
  }
  return String(personnel);
}
