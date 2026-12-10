import assert from 'node:assert/strict';
import test from 'node:test';
import type { CountryData } from '../types/game';
import { DiplomacyStore } from './diplomacyStore';
import { EconomyStore } from './economyStore';
import { MAX_ZOOM } from './mapEngine';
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
  gdp: 1520,
  treasury: 1800,
  techPoints: 14.5,
  stability: 72,
  color: '#a8331c',
  labelPoint: [35.1, 39.1],
};

const GREECE: CountryData = {
  id: 'GRC',
  iso2: 'gr',
  isoNumeric: '300',
  name: 'Yunanistan',
  code: 'GR',
  region: 'Avrupa',
  capitalId: 'athens',
  leaderName: 'Kyriakos Mitsotakis',
  leaderTitle: 'Başbakan',
  population: 10.4,
  manpower: 9200,
  gdp: 245,
  treasury: 410,
  techPoints: 11.2,
  stability: 70,
  color: '#2563eb',
  labelPoint: [22.9, 39.1],
};

const GEORGIA: CountryData = {
  id: 'GEO',
  iso2: 'ge',
  isoNumeric: '268',
  name: 'Gürcistan',
  code: 'GE',
  region: 'Kafkasya',
  capitalId: 'tbilisi',
  leaderName: 'İrakli Kobahidze',
  leaderTitle: 'Başbakan',
  population: 3.7,
  manpower: 3500,
  gdp: 34,
  treasury: 90,
  techPoints: 6.4,
  stability: 66,
  color: '#0f766e',
  labelPoint: [43.5, 42.1],
};

const ALL_COUNTRIES = [TURKEY, GREECE, GEORGIA];

function createStores() {
  const econ = new EconomyStore(TURKEY);
  // Give generous PP & treasury for testing multi-step diplomacy chains
  for (let i = 0; i < 90; i++) econ.tickDay();
  econ.addTreasury(5000);

  const dip = new DiplomacyStore(TURKEY, econ);
  dip.resetForCountry(TURKEY, ALL_COUNTRIES);

  const mil = new MilitaryStore(TURKEY, econ);
  mil.setDiplomacyStore(dip);
  mil.resetForCountry(TURKEY, ALL_COUNTRIES);

  return { econ, dip, mil };
}

test('Deep zoom MAX_ZOOM is at least 3x previous 14.0 limit', () => {
  assert.ok(MAX_ZOOM >= 42, `Expected MAX_ZOOM >= 42, got ${MAX_ZOOM}`);
});

test('Peacetime border enforcement blocks peaceful foreign crossing and allows friendly/access/wartime attacks', () => {
  const { dip, mil } = createStores();
  const landBrg = mil.getSnapshot().brigades.find((b) => b.branch === 'land')!;
  const airBrg = mil.getSnapshot().brigades.find((b) => b.branch === 'air')!;

  // 1. Moving into own province succeeds freely
  const ownMove = mil.orderSmartMoveOrAttack(landBrg.id, {
    provinceId: 'tr_izmir',
    provinceName: 'İzmir',
    countryIso3: 'TUR',
    lon: 27.14,
    lat: 38.42,
    isWater: false,
  });
  assert.equal(ownMove.ok, true);

  // 2. Clicking peaceful foreign country (Greece) MUST fail with exact warning
  const peacefulCross = mil.orderSmartMoveOrAttack(landBrg.id, {
    provinceId: 'gr_thessaloniki',
    provinceName: 'Selanik',
    countryIso3: 'GRC',
    lon: 22.94,
    lat: 40.64,
    isWater: false,
  });
  assert.equal(peacefulCross.ok, false);
  assert.equal(
    peacefulCross.reason,
    'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin'
  );

  // 3. Air strike on peaceful foreign country MUST also be blocked
  const peacefulStrike = mil.orderAirMission(airBrg.id, 'airstrike', {
    targetName: 'Atina',
    targetCountryIso3: 'GRC',
    lon: 23.72,
    lat: 37.98,
    isWater: false,
  });
  assert.equal(peacefulStrike.ok, false);
  assert.equal(
    peacefulStrike.reason,
    'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin'
  );

  // 4. Granting military access with Georgia allows peaceful movement into Georgia
  while (dip.getRecord(GEORGIA).relationScore < 30) {
    dip.improveRelations(GEORGIA);
  }
  const accessRes = dip.requestMilitaryAccess(GEORGIA);
  assert.equal(accessRes.ok, true);
  assert.equal(dip.canTraverseCountry('GEO'), true);

  const accessMove = mil.orderSmartMoveOrAttack(landBrg.id, {
    provinceId: 'ge_batumi',
    provinceName: 'Batum',
    countryIso3: 'GEO',
    lon: 41.63,
    lat: 41.64,
    isWater: false,
  });
  assert.equal(accessMove.ok, true);

  // 5. Declaring war on Greece unlocks red wartime assault via smart move
  const warRes = mil.declareWar('GRC', true);
  assert.equal(warRes.ok, true);
  const warAssault = mil.orderSmartMoveOrAttack(landBrg.id, {
    provinceId: 'gr_thessaloniki',
    provinceName: 'Selanik',
    countryIso3: 'GRC',
    lon: 22.94,
    lat: 40.64,
    isWater: false,
  });
  assert.equal(warAssault.ok, true);
  assert.equal(
    mil.getSnapshot().brigades.find((b) => b.id === landBrg.id)?.movement?.orderKind,
    'assault'
  );
});

test('Diplomacy actions, treaties, sanctions, and diplomatic vassalage enforce thresholds', () => {
  const { dip, mil } = createStores();
  const baseRel = dip.getRecord(GEORGIA).relationScore;

  const imp = dip.improveRelations(GEORGIA);
  assert.equal(imp.ok, true);
  assert.equal(dip.getRecord(GEORGIA).relationScore, Math.min(100, baseRel + 15));

  const note = dip.sendDiplomaticNote(GEORGIA);
  assert.equal(note.ok, true);

  // Raise relation above +80 for NAP, Alliance, and Diplomatic Vassalage
  for (let i = 0; i < 6; i++) {
    dip.improveRelations(GEORGIA);
  }
  assert.ok(dip.getRecord(GEORGIA).relationScore >= 80);

  if (!dip.getRecord(GEORGIA).nonAggressionPact) {
    assert.equal(dip.signNonAggressionPact(GEORGIA).ok, true);
  }
  if (!dip.getRecord(GEORGIA).militaryAlliance) {
    assert.equal(dip.proposeMilitaryAlliance(GEORGIA).ok, true);
  }

  // Toggle trade & sanctions
  const tradeBefore = dip.getRecord(GEORGIA).tradeAgreement;
  assert.equal(dip.toggleTradeAgreement(GEORGIA).ok, true);
  assert.equal(dip.getRecord(GEORGIA).tradeAgreement, !tradeBefore);

  // Ensure relation >= 80 and propose diplomatic vassalage (Turkey GDP >> Georgia GDP)
  while (dip.getRecord(GEORGIA).relationScore < 80) {
    dip.improveRelations(GEORGIA);
  }
  const vasRes = dip.proposeDiplomaticVassalage(GEORGIA, 900);
  assert.equal(vasRes.ok, true);
  assert.equal(dip.getRecord(GEORGIA).isVassal, true);
  assert.ok(dip.getRecord(GEORGIA).vassalDailyTreasury > 0);
  assert.ok(mil.getSnapshot().brigades.length > 0);
});

test('20-day Casus Belli avoids -25% stability penalty, while sudden war applies -25% stability shock', () => {
  // Case A: Sudden war without Casus Belli
  const a = createStores();
  const stabBeforeSudden = a.econ.getSnapshot().stability;
  const suddenRes = a.mil.declareWar('GRC', true);
  assert.equal(suddenRes.ok, true);
  assert.equal(
    Math.round(a.econ.getSnapshot().stability),
    Math.max(5, Math.round(stabBeforeSudden - 25))
  );

  // Case B: Fabricate 20-day Casus Belli first
  const b = createStores();
  const cbRes = b.dip.startCasusBelli(GREECE, 'border_security');
  assert.equal(cbRes.ok, true);
  assert.equal(b.dip.getRecord(GREECE).casusBelli?.ready, false);

  for (let d = 0; d < 20; d++) {
    b.dip.tickDay();
  }
  assert.equal(b.dip.getRecord(GREECE).casusBelli?.ready, true);

  const stabBeforeLegit = b.econ.getSnapshot().stability;
  const legitRes = b.mil.declareWar('GRC', false);
  assert.equal(legitRes.ok, true);
  assert.equal(Math.round(b.econ.getSnapshot().stability), Math.round(stabBeforeLegit));
});

test('Battle victory occupies province and Peace Treaty annexes land, enforces vassalage (>=75%), and pays daily tribute/reparations', () => {
  const { econ, dip, mil } = createStores();
  mil.declareWar('GRC', true);

  // Launch multiple land brigades at Thessaloniki to win decisively and occupy the province
  const landBrigades = mil.getSnapshot().brigades.filter((b) => b.branch === 'land');
  for (const brg of landBrigades) {
    mil.orderAssault(brg.id, 'GRC', {
      provinceId: 'gr_thessaloniki',
      name: 'Selanik',
      lon: 22.94,
      lat: 40.64,
    });
  }

  for (let day = 0; day < 40; day++) {
    mil.tickDay();
  }

  const snap = mil.getSnapshot();
  const war = snap.wars.find((w) => w.enemyCountryId === 'GRC')!;
  assert.ok(war, 'War with Greece should still be active before peace treaty');
  assert.ok(
    snap.occupiedProvinces.some((p) => p.provinceId === 'gr_thessaloniki'),
    'Winning assault should occupy gr_thessaloniki'
  );
  assert.ok(war.warScorePct > 0, `Expected positive war score, got ${war.warScorePct}`);

  // If war score < 75, verify vassalage is rejected
  if (war.warScorePct < 75) {
    const rejectVassal = mil.concludePeaceTreaty('GRC', {
      enemyCountryId: 'GRC',
      whitePeace: false,
      annexProvinceIds: [],
      makeVassal: true,
      warReparations: false,
    });
    assert.equal(rejectVassal.ok, false);
  }

  // Annex Thessaloniki + demand 365-day war reparations if budget allows, else annex Thessaloniki
  const provCost =
    snap.occupiedProvinces.find((p) => p.provinceId === 'gr_thessaloniki')?.warScoreCost ?? 24;
  const wantReparations = war.warScorePct >= provCost + 20;
  const peaceRes = mil.concludePeaceTreaty('GRC', {
    enemyCountryId: 'GRC',
    whitePeace: false,
    annexProvinceIds: war.warScorePct >= provCost ? ['gr_thessaloniki'] : [],
    makeVassal: false,
    warReparations: wantReparations,
  });
  assert.equal(peaceRes.ok, true, peaceRes.reason);
  assert.equal(mil.getSnapshot().wars.length, 0);

  if (war.warScorePct >= provCost) {
    assert.equal(dip.getProvinceOwner('gr_thessaloniki', 'GRC'), 'TUR');
  }
  if (wantReparations) {
    assert.equal(dip.getRecord(GREECE).reparationsDaysLeft, 365);
    const treasuryBefore = econ.getSnapshot().treasury;
    dip.tickDay();
    assert.ok(econ.getSnapshot().treasury > treasuryBefore);
  }
});
