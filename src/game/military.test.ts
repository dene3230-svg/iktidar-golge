import assert from 'node:assert/strict';
import test from 'node:test';
import type { CountryData } from '../types/game';
import { EconomyStore } from './economyStore';
import {
  computeBrigadeStats,
  FORCE_BRANCHES,
  getUnitsByBranch,
  MILITARY_UNITS,
} from './militaryData';
import { MilitaryStore } from './militaryStore';

const TURKEY: CountryData = {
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
  treasury: 1800,
  techPoints: 14.5,
  stability: 72,
  color: '#a8331c',
  labelPoint: [35.1, 39.1],
};

const SWITZERLAND: CountryData = {
  id: 'CHE',
  iso2: 'ch',
  isoNumeric: '756',
  name: 'İsviçre',
  code: 'CH',
  region: 'Avrupa',
  capitalId: 'bern',
  leaderName: 'Karin Keller-Sutter',
  leaderTitle: 'Konfederasyon Başkanı',
  population: 8.9,
  manpower: 14500,
  gdp: 905,
  treasury: 1400,
  techPoints: 18.2,
  stability: 84,
  color: '#d83b3b',
  labelPoint: [8.2, 46.8],
};

const GREECE: CountryData = {
  id: 'GRC',
  iso2: 'gr',
  isoNumeric: '300',
  name: 'Yunanistan',
  code: 'GR',
  region: 'Avrupa',
  capitalId: 'athens',
  leaderName: 'Kiryakos Miçotakis',
  leaderTitle: 'Başbakan',
  population: 10.4,
  manpower: 16200,
  gdp: 245,
  treasury: 680,
  techPoints: 12.1,
  stability: 70,
  color: '#2563eb',
  labelPoint: [22.9, 39.1],
};

test('all 17 military units exist across 4 Force Commands with complete stats and costs', () => {
  assert.equal(FORCE_BRANCHES.length, 4);
  assert.equal(MILITARY_UNITS.length, 17);
  assert.equal(getUnitsByBranch('land').length, 5);
  assert.equal(getUnitsByBranch('air').length, 4);
  assert.equal(getUnitsByBranch('navy').length, 4);
  assert.equal(getUnitsByBranch('air_defense').length, 4);

  for (const unit of MILITARY_UNITS) {
    assert.ok(unit.treasuryCost > 0);
    assert.ok(unit.manpowerCost > 0);
    assert.ok(unit.oilCost > 0);
    assert.ok(unit.steelCost > 0);
    assert.ok(unit.buildDays >= 10);
    assert.ok(unit.attack > 0 && unit.defense > 0 && unit.speed > 0 && unit.piercing > 0);
  }
});

test('Turkey starts with authentic 2026 garrisons while landlocked Switzerland has zero naval units and blocks naval training', () => {
  const econTur = new EconomyStore(TURKEY);
  const milTur = new MilitaryStore(TURKEY, econTur);
  const turSnap = milTur.getSnapshot();
  assert.ok(turSnap.brigades.length >= 6);
  assert.ok(turSnap.brigades.some((b) => b.branch === 'navy'));
  assert.ok(turSnap.ballisticMissileBatteries >= 1);

  const econChe = new EconomyStore(SWITZERLAND);
  const milChe = new MilitaryStore(SWITZERLAND, econChe);
  const cheSnap = milChe.getSnapshot();
  assert.equal(cheSnap.isLandlocked, true);
  assert.equal(
    cheSnap.brigades.filter((b) => b.branch === 'navy').length,
    0,
    'Landlocked country must never start with naval fleets'
  );

  const navRes = milChe.queueUnitTraining({
    unitId: 'frigate',
    provinceId: cheSnap.bases[0].id,
    mode: 'new',
  });
  assert.equal(navRes.ok, false);
});

test('unit training deducts Treasury/Manpower/Oil/Steel and supports both Attach to Brigade and New Brigade modes', () => {
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);

  const beforeEcon = econ.getSnapshot();
  const beforeOil = beforeEcon.resources.find((r) => r.id === 'oil')!.stockpile;
  const beforeSteel = beforeEcon.resources.find((r) => r.id === 'steel')!.stockpile;
  const landBrigade = mil.getSnapshot().brigades.find((b) => b.branch === 'land')!;
  const beforeBattalions = computeBrigadeStats(landBrigade).totalBattalions;

  // 1. Attach mechanized infantry to existing brigade
  const attachRes = mil.queueUnitTraining({
    unitId: 'mechanized',
    provinceId: landBrigade.provinceId,
    mode: 'attach',
    targetBrigadeId: landBrigade.id,
  });
  assert.equal(attachRes.ok, true);

  const afterSpend = econ.getSnapshot();
  assert.ok(afterSpend.treasury < beforeEcon.treasury);
  assert.ok(afterSpend.manpower < beforeEcon.manpower);
  assert.ok(afterSpend.resources.find((r) => r.id === 'oil')!.stockpile < beforeOil);
  assert.ok(afterSpend.resources.find((r) => r.id === 'steel')!.stockpile < beforeSteel);

  // 2. Create a new independent brigade
  const prevCount = mil.getSnapshot().brigades.length;
  const newRes = mil.queueUnitTraining({
    unitId: 'commando',
    provinceId: mil.getSnapshot().bases[0].id,
    mode: 'new',
  });
  assert.equal(newRes.ok, true);

  // Advance 15 days so both training jobs finish
  for (let i = 0; i < 15; i++) {
    mil.tickDay();
  }

  const afterSnap = mil.getSnapshot();
  assert.equal(afterSnap.trainingQueue.length, 0);
  assert.equal(afterSnap.brigades.length, prevCount + 1);
  const updatedLand = afterSnap.brigades.find((b) => b.id === landBrigade.id)!;
  assert.equal(computeBrigadeStats(updatedLand).totalBattalions, beforeBattalions + 1);
});

test('Age of History 3 brigade operations: Fortify (+35%), Split, Merge, and Province Movement with transit days', () => {
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);

  const brg = mil.getSnapshot().brigades.find((b) => b.id === 'brg_tur_land_1')!;
  const baseDef = computeBrigadeStats(brg).defense;

  // Fortify boosts defense by +35%
  assert.equal(mil.toggleFortifyBrigade(brg.id).ok, true);
  const fortDef = computeBrigadeStats(
    mil.getSnapshot().brigades.find((b) => b.id === brg.id)!
  ).defense;
  assert.ok(fortDef > baseDef);

  // Split multi-battalion brigade into 2 independent brigades
  const countBeforeSplit = mil.getSnapshot().brigades.length;
  const splitRes = mil.splitBrigade(brg.id);
  assert.equal(splitRes.ok, true);
  assert.ok(splitRes.brigadeId);
  assert.equal(mil.getSnapshot().brigades.length, countBeforeSplit + 1);

  // Merge them back together
  const mergeRes = mil.mergeBrigades(splitRes.brigadeId!, brg.id);
  assert.equal(mergeRes.ok, true);
  assert.equal(mil.getSnapshot().brigades.length, countBeforeSplit);

  // Order province movement -> interpolates and completes after transit days
  const moveRes = mil.orderMoveBrigade(brg.id, {
    provinceId: 'tur_ankara',
    provinceName: 'Ankara',
    countryIso3: 'TUR',
    lon: 32.86,
    lat: 39.93,
  });
  assert.equal(moveRes.ok, true);
  const moving = mil.getSnapshot().brigades.find((b) => b.id === brg.id)!;
  assert.ok(moving.movement !== null);
  const days = moving.movement!.totalDays;
  for (let i = 0; i < days; i++) {
    mil.tickDay();
  }
  const arrived = mil.getSnapshot().brigades.find((b) => b.id === brg.id)!;
  assert.equal(arrived.movement, null);
  assert.equal(arrived.provinceName, 'Ankara');
});

test('Warfare, live combat with Air Support & Enemy Air Defense, and TAYFUN Ballistic Missile strike', () => {
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);
  mil.resetForCountry(TURKEY, [TURKEY, GREECE, SWITZERLAND]);

  assert.equal(mil.declareWar('GRC').ok, true);
  assert.equal(mil.getSnapshot().wars.length, 1);

  const warBefore = mil.getSnapshot().wars[0];
  const garrisonBefore = warBefore.enemyGarrisonPower;

  // Dispatch 1st brigade to assault Greece
  assert.equal(mil.orderAssault('brg_tur_land_1', 'GRC').ok, true);
  for (let i = 0; i < 6; i++) {
    mil.tickDay();
  }

  const battle = mil.getSnapshot().battles.find((b) => b.enemyCountryId === 'GRC');
  assert.ok(battle, 'Battle must start after transit completes');
  assert.ok(battle!.airSupportBonusPct > 0, 'Friendly Air Wings provide Air Support bonus');
  assert.ok(battle!.attackerAirLossPct > 0, 'Enemy Air Defense causes attacker air losses');

  // Fire TAYFUN ballistic missile strike -> breaks enemy fortification & drops enemy defense power
  const strikeRes = mil.launchBallisticMissileStrike('GRC', battle!.id);
  assert.equal(strikeRes.ok, true);
  const afterStrikeSnap = mil.getSnapshot();
  assert.equal(afterStrikeSnap.wars[0].enemyFortified, false);
  assert.ok(afterStrikeSnap.wars[0].enemyGarrisonPower < garrisonBefore);
  assert.equal(afterStrikeSnap.readyMissileBatteries, 0, 'Battery enters reload cooldown after launch');
});

test('Naval fleets always deploy strictly on open water (never inland) and newly constructed ships launch offshore', async () => {
  const { isWaterLonLat } = await import('./seaZones');
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);

  const startingFleets = mil.getSnapshot().brigades.filter((b) => b.branch === 'navy');
  assert.ok(startingFleets.length >= 1, 'Turkey must start with at least 1 Naval Task Group');
  for (const fleet of startingFleets) {
    assert.equal(fleet.domain, 'sea');
    assert.equal(
      isWaterLonLat(fleet.lon, fleet.lat),
      true,
      `Starting naval fleet ${fleet.name} must sit on open water, got (${fleet.lon}, ${fleet.lat})`
    );
  }

  // Queue a brand new Frigate at coastal Izmir base -> must launch offshore on water
  const izmirBase = mil.getSnapshot().bases.find((b) => b.coastal)!;
  const qRes = mil.queueUnitTraining({
    unitId: 'frigate',
    provinceId: izmirBase.id,
    mode: 'new',
  });
  assert.equal(qRes.ok, true);

  for (let d = 0; d < 28; d++) {
    mil.tickDay();
  }
  const allFleets = mil.getSnapshot().brigades.filter((b) => b.branch === 'navy');
  assert.equal(allFleets.length, startingFleets.length + 1);
  const newestFleet = allFleets[allFleets.length - 1];
  assert.equal(
    isWaterLonLat(newestFleet.lon, newestFleet.lat),
    true,
    `Newly launched frigate must spawn on water, got (${newestFleet.lon}, ${newestFleet.lat})`
  );
});

test('Domain movement rules: Navy moves only on sea zones, Land moves only on land with overseas embarkation', async () => {
  const { SEA_ZONES } = await import('./seaZones');
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);

  const navy = mil.getSnapshot().brigades.find((b) => b.branch === 'navy')!;
  const land = mil.getSnapshot().brigades.find((b) => b.branch === 'land')!;

  // Navy REJECTED from moving inland (Ankara)
  const inlandNavy = mil.orderMoveBrigade(navy.id, {
    provinceId: 'tur_ankara',
    provinceName: 'Ankara',
    countryIso3: 'TUR',
    lon: 32.86,
    lat: 39.93,
  });
  assert.equal(inlandNavy.ok, false, 'Naval fleets must be blocked from moving inland');

  // Navy ALLOWED to sail to Batı Karadeniz sea zone
  const blackSeaWest = SEA_ZONES.find((z) => z.id === 'sea_west_black')!;
  const seaMove = mil.orderMoveBrigade(navy.id, {
    seaZoneId: blackSeaWest.id,
    provinceName: blackSeaWest.name,
    countryIso3: 'SEA',
    lon: blackSeaWest.lon,
    lat: blackSeaWest.lat,
    isWater: true,
  });
  assert.equal(seaMove.ok, true);
  assert.equal(
    mil.getSnapshot().brigades.find((b) => b.id === navy.id)!.movement?.orderKind,
    'naval_move'
  );

  // Land brigade REJECTED from halting on open sea
  const landToSea = mil.orderMoveBrigade(land.id, {
    seaZoneId: blackSeaWest.id,
    provinceName: blackSeaWest.name,
    countryIso3: 'SEA',
    lon: blackSeaWest.lon,
    lat: blackSeaWest.lat,
    isWater: true,
  });
  assert.equal(landToSea.ok, false, 'Land brigades must not halt on open water');

  // Land brigade crossing open sea (Istanbul -> Egypt / Alexandria) sets embarkedSeaTransit = true
  const overseasMove = mil.orderMoveBrigade(land.id, {
    provinceId: 'egy_cairo',
    provinceName: 'Kahire',
    countryIso3: 'EGY',
    lon: 31.23,
    lat: 30.04,
    isWater: false,
  });
  assert.equal(overseasMove.ok, true);
  assert.equal(
    mil.getSnapshot().brigades.find((b) => b.id === land.id)!.movement?.embarkedSeaTransit,
    true,
    'Overseas land movement must automatically engage port embarkation'
  );
});

test('Naval warfare: coastal war spawns enemy fleet offshore, fleet encounter triggers naval battle, coastal bombardment imposes blockade', () => {
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);
  mil.resetForCountry(TURKEY, [TURKEY, GREECE, SWITZERLAND]);

  assert.equal(mil.declareWar('GRC').ok, true);
  const snapAfterWar = mil.getSnapshot();
  assert.equal(snapAfterWar.enemyFleets.length, 1, 'Coastal enemy must deploy offshore naval fleet');
  const enemyFleet = snapAfterWar.enemyFleets[0];
  assert.equal(enemyFleet.ownerCountryId, 'GRC');
  assert.equal(enemyFleet.destroyed, false);

  const playerFleet = snapAfterWar.brigades.find((b) => b.branch === 'navy')!;

  // Coastal Bombardment & Sea Blockade
  const garrisonBefore = snapAfterWar.wars[0].enemyGarrisonPower;
  const bombRes = mil.orderNavalBombardment(playerFleet.id, 'GRC');
  assert.equal(bombRes.ok, true);
  const snapAfterBomb = mil.getSnapshot();
  assert.equal(snapAfterBomb.wars[0].blockaded, true);
  assert.equal(snapAfterBomb.wars[0].enemyFortified, false);
  assert.ok(snapAfterBomb.wars[0].enemyGarrisonPower < garrisonBefore);

  // Sail friendly fleet into enemy sea sector -> live Naval Battle triggers
  const navalAttack = mil.orderAssault(playerFleet.id, 'GRC', {
    name: enemyFleet.seaZoneName,
    lon: enemyFleet.lon,
    lat: enemyFleet.lat,
  });
  assert.equal(navalAttack.ok, true);
  for (let d = 0; d < 10; d++) {
    mil.tickDay();
  }
  const navalBattle = mil.getSnapshot().battles.find((b) => b.domain === 'naval');
  assert.ok(navalBattle, 'Encountering enemy fleet in sea sector must trigger a naval battle');
  assert.equal(navalBattle!.terrain, 'sea');
});

test('Air Force rapid 1-day airbase transfer and Air Strike missions over both Sea Zones and Land targets', () => {
  const econ = new EconomyStore(TURKEY);
  const mil = new MilitaryStore(TURKEY, econ);
  mil.resetForCountry(TURKEY, [TURKEY, GREECE, SWITZERLAND]);

  const airWing = mil.getSnapshot().brigades.find((b) => b.branch === 'air')!;

  // Air Force rapid 1-day airbase transfer to Izmir
  const transfer = mil.orderMoveBrigade(airWing.id, {
    provinceId: 'tur_izmir',
    provinceName: 'İzmir',
    countryIso3: 'TUR',
    lon: 27.14,
    lat: 38.42,
    isWater: false,
  });
  assert.equal(transfer.ok, true);
  assert.equal(
    mil.getSnapshot().brigades.find((b) => b.id === airWing.id)!.movement?.totalDays,
    1
  );
  mil.tickDay();
  assert.equal(mil.getSnapshot().brigades.find((b) => b.id === airWing.id)!.movement, null);

  // Declare war on Greece -> enemy naval fleet spawns offshore
  assert.equal(mil.declareWar('GRC').ok, true);
  const enemyFleetBefore = mil.getSnapshot().enemyFleets[0];
  const powerBefore = enemyFleetBefore.powerRating;

  // Launch Air Strike directly over the enemy fleet's sea zone!
  const seaStrike = mil.orderAirMission(airWing.id, 'airstrike', {
    targetName: enemyFleetBefore.seaZoneName,
    targetCountryIso3: 'GRC',
    lon: enemyFleetBefore.lon,
    lat: enemyFleetBefore.lat,
    isWater: true,
  });
  assert.equal(seaStrike.ok, true);
  const afterSeaStrike = mil.getSnapshot();
  assert.equal(
    afterSeaStrike.brigades.find((b) => b.id === airWing.id)!.airMission?.targetDomain,
    'sea'
  );
  assert.ok(
    afterSeaStrike.enemyFleets[0].powerRating < powerBefore,
    'Air Strike over sea must directly damage enemy naval fleet'
  );

  // Also launch Air Patrol over land target
  const landPatrol = mil.orderAirMission(airWing.id, 'patrol', {
    targetName: 'Atina',
    targetCountryIso3: 'GRC',
    lon: 23.72,
    lat: 37.98,
    isWater: false,
  });
  assert.equal(landPatrol.ok, true);
  assert.equal(
    mil.getSnapshot().brigades.find((b) => b.id === airWing.id)!.airMission?.targetDomain,
    'land'
  );
});
