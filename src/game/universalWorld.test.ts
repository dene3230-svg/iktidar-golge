import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { CountryData } from '../types/game';
import { AiWorldEconomyStore } from './aiWorldEconomyStore';
import {
  evaluateMapBuildEligibility,
  getCountryIndustrialProvinces,
  getCountrySupplyEndowments,
} from './economyData';
import { EconomyStore } from './economyStore';
import { getGovernanceProfile } from './governanceData';
import { getCountryIdeologyBlocs } from './ideologyData';
import { IdeologyStore } from './ideologyStore';
import { getCountryLegalCatalog } from './lawData';
import { LegislationStore } from './legislationStore';
import { lonLatToWorld, worldToLonLat } from './mapEngine';
import { getCountryMinistries } from './ministryData';
import { MinistryStore } from './ministryStore';
import { getCountryPowerAndNeedsBaseline } from './powerAndNeedsData';
import {
  hydrateAllWorldCountries,
  isLandlockedCountry,
  MAJOR_POWER_IDS,
  resolveCountryByMapShape,
} from './worldCountryCatalog';
import type { WorldCountryShape } from './worldGeometry';

function loadBaseCountries(): CountryData[] {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'public/live-data/countries.json'),
    'utf-8'
  );
  const parsed = JSON.parse(raw) as CountryData[] | { countries: CountryData[] };
  return Array.isArray(parsed) ? parsed : parsed.countries;
}

function makeFakeShape(isoNumeric: string, englishName: string, lon = 10, lat = 48): WorldCountryShape {
  const [wx, wy] = lonLatToWorld(lon, lat);
  return {
    isoNumeric,
    englishName,
    turkishName: englishName,
    baseColor: '#4a7096',
    rings: [[[wx - 2, wy - 2], [wx + 2, wy - 2], [wx + 2, wy + 2], [wx - 2, wy + 2]]],
    bbox: { minX: wx - 2, minY: wy - 2, maxX: wx + 2, maxY: wy + 2 },
    labelX: wx,
    labelY: wy,
    labelAngle: 0,
    area: 16,
  };
}

test('lonLatToWorld and worldToLonLat round-trip accurately', () => {
  const [wx, wy] = lonLatToWorld(35.1, 39.1);
  const [lon, lat] = worldToLonLat(wx, wy);
  assert.ok(Math.abs(lon - 35.1) < 1e-6);
  assert.ok(Math.abs(lat - 39.1) < 1e-6);
});

test('hydrateAllWorldCountries hydrates 180+ nations, preserves TUR & all 27 major powers', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);

  assert.ok(hydrated.length >= 180, `Expected >=180 hydrated countries, got ${hydrated.length}`);

  const byId = new Map(hydrated.map((c) => [c.id, c]));
  assert.equal(byId.size, hydrated.length, 'Every hydrated country must have a unique ID');

  // Verify Turkey is preserved intact
  const tur = byId.get('TUR');
  assert.ok(tur);
  assert.equal(tur.name, 'Türkiye');
  assert.ok(tur.population > 80 && tur.population < 100);

  // Verify all 27 major powers exist with sensible realistic scales
  for (const majorId of MAJOR_POWER_IDS) {
    const c = byId.get(majorId);
    assert.ok(c, `Major power ${majorId} must be hydrated`);
    assert.ok(c.gdp > 50, `${majorId} GDP should be > 50B`);
    assert.ok(c.population > 0.5 && c.population < 1600, `${majorId} population scale in millions`);
    assert.ok(c.techPoints >= 4 && c.techPoints <= 45, `${majorId} techPoints scale`);
  }

  // Verify small & non-preset nations are also hydrated cleanly (Iceland, Kenya, Bolivia, Switzerland, Hungary)
  for (const id of ['ISL', 'KEN', 'BOL', 'CHE', 'HUN', 'ETH', 'AFG', 'SGP', 'URY']) {
    const c = byId.get(id);
    assert.ok(c, `Expected minor/regional country ${id} to be hydrated`);
    assert.ok(c.name.length > 1);
    assert.ok(c.leaderName.length > 2);
    assert.ok(c.gdp > 0);
    assert.ok(c.population > 0);
  }
});

test('resolveCountryByMapShape never returns unplayable ISO_ stubs', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);

  const cheShape = makeFakeShape('756', 'Switzerland', 8.2, 46.8);
  const resolvedChe = resolveCountryByMapShape(cheShape, hydrated);
  assert.equal(resolvedChe.id, 'CHE');
  assert.equal(resolvedChe.name, 'İsviçre');

  const unknownShape = makeFakeShape('998', 'Atlantis Territory', -30, 35);
  const resolvedUnknown = resolveCountryByMapShape(unknownShape, hydrated);
  assert.ok(resolvedUnknown.id.length > 0);
  assert.ok(resolvedUnknown.gdp > 0);
  assert.ok(resolvedUnknown.population > 0);
});

test('Universal governance, ideology, laws & ministries populate cleanly for Major Powers, Turkey, and Minor Nations', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);
  const byId = new Map(hydrated.map((c) => [c.id, c]));

  const sampleIds = ['TUR', 'USA', 'RUS', 'CHN', 'DEU', 'IRN', 'SAU', 'KOR', 'KAZ', 'CHE', 'ISL', 'KEN', 'BOL'];

  for (const id of sampleIds) {
    const country = byId.get(id);
    assert.ok(country, `Country ${id} missing`);

    const gov = getGovernanceProfile(country);
    assert.ok(gov.constitutional.officialName.length > 2, `${id} officialName`);
    assert.ok(gov.cabinet.length >= 10, `${id} cabinet >= 10 (got ${gov.cabinet.length})`);
    assert.ok(gov.parliament.totalSeats > 0, `${id} parliament totalSeats > 0`);
    assert.ok(gov.parliament.parties.length >= 1, `${id} parliament has parties`);

    const blocs = getCountryIdeologyBlocs(country);
    assert.equal(blocs.length, 5, `${id} must have 5 ideology blocs`);
    assert.ok(blocs[0].partyName.length > 1, `${id} ruling bloc partyName`);

    const legal = getCountryLegalCatalog(country);
    assert.ok(legal.constitutionTitle.length > 5, `${id} constitutionTitle`);
    assert.ok(legal.articles.length >= 4, `${id} constitutional articles`);
    assert.ok(legal.laws.length >= 8, `${id} national laws`);
    assert.ok(legal.exclusiveLaws.length >= 10, `${id} party-exclusive laws`);

    const ministries = getCountryMinistries(country);
    assert.ok(ministries.length >= 10, `${id} ministries count >= 10`);
    const defense = ministries.find((m) => m.key === 'defense');
    assert.ok(defense && defense.institutions.length >= 1, `${id} defense ministry institutions`);
    assert.ok(
      defense.institutions.some((inst) => inst.projects.length >= 2),
      `${id} defense ministry projects`
    );

    // Ensure all stores reset cleanly without throwing for every single country
    const econStore = new EconomyStore(country);
    const minStore = new MinistryStore(country, econStore);
    const legStore = new LegislationStore(country, econStore);
    const ideoStore = new IdeologyStore(country, econStore, legStore);
    assert.equal(econStore.getSnapshot().countryId, id);
    assert.equal(minStore.getSnapshot().countryId, id);
    assert.equal(legStore.getSnapshot().countryId, id);
    assert.equal(ideoStore.getSnapshot().countryId, id);
    assert.ok(econStore.getManagementSnapshot().powerGrid.totalCapacityMW > 0);
  }

  // Verify specific real-world major power content
  const usaMin = getCountryMinistries(byId.get('USA')!);
  const usaDefNames = usaMin.find((m) => m.key === 'defense')!.institutions.map((i) => i.name).join(' ');
  assert.ok(usaDefNames.includes('Lockheed Martin'), 'USA defense must include Lockheed Martin');

  const deuMin = getCountryMinistries(byId.get('DEU')!);
  const deuDefNames = deuMin.find((m) => m.key === 'defense')!.institutions.map((i) => i.name).join(' ');
  assert.ok(deuDefNames.includes('Rheinmetall'), 'DEU defense must include Rheinmetall');

  const turGov = getGovernanceProfile(byId.get('TUR')!);
  assert.equal(turGov.cabinet.length, 18, 'Turkey must keep its full 18-minister cabinet intact');
  assert.equal(turGov.parliament.totalSeats, 600, 'Turkey TBMM must stay 600 seats');
});

test('Landlocked nations strictly forbid shipyards everywhere while coastal nations allow them on coasts', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);
  const byId = new Map(hydrated.map((c) => [c.id, c]));

  for (const landlockedId of ['KAZ', 'CHE', 'HUN', 'AFG', 'ETH', 'BOL']) {
    assert.equal(isLandlockedCountry(landlockedId), true, `${landlockedId} must be landlocked`);
    const country = byId.get(landlockedId)!;
    const provinces = getCountryIndustrialProvinces(country);
    assert.ok(provinces.every((p) => !p.coastal), `${landlockedId} must have zero coastal provinces`);

    const endowments = getCountrySupplyEndowments(country);
    const mapCheck = evaluateMapBuildEligibility(country, provinces[0].name, 'shipyard', 1, endowments);
    assert.equal(mapCheck.eligible, false);
    assert.ok(
      (mapCheck.reason ?? '').includes('Denize kıyısı olmayan'),
      `Expected Turkish landlocked denial reason for ${landlockedId}, got: ${mapCheck.reason}`
    );

    const store = new EconomyStore(country);
    assert.equal(store.getSnapshot().shipyards, 0, `${landlockedId} should start with 0 shipyards`);
    const panelRes = store.queueIndustrialConstruction('shipyard', provinces[0].id);
    assert.equal(panelRes.ok, false);
    assert.equal(panelRes.reason, 'not-coastal');
  }

  // Coastal check (Turkey / Istanbul)
  const tur = byId.get('TUR')!;
  const turEndow = getCountrySupplyEndowments(tur);
  const istanbulShipyard = evaluateMapBuildEligibility(tur, 'Istanbul', 'shipyard', 2, turEndow);
  assert.equal(istanbulShipyard.eligible, true, 'Istanbul must allow shipyard construction');
});

test('Regional geographic resource endowments and high-tech baselines reflect real-world geography', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);
  const byId = new Map(hydrated.map((c) => [c.id, c]));

  const hasRes = (id: string, resId: string) =>
    getCountrySupplyEndowments(byId.get(id)!).find((e) => e.id === resId)?.available ?? false;

  assert.equal(hasRes('SAU', 'oil'), true, 'Saudi Arabia has oil');
  assert.equal(hasRes('SAU', 'timber'), false, 'Arid Saudi Arabia lacks domestic timber');
  assert.equal(hasRes('KAZ', 'uranium'), true, 'Kazakhstan has abundant uranium');
  assert.equal(hasRes('TUR', 'rare_earth'), true, 'Turkey has Boron/Rare Earth');
  assert.equal(hasRes('CHE', 'oil'), false, 'Switzerland lacks domestic oil');
  assert.equal(hasRes('BRA', 'timber'), true, 'Brazil has abundant timber');

  assert.ok(
    getCountryPowerAndNeedsBaseline(byId.get('TWN')!).domesticMicrochipsBase > 20,
    'Taiwan produces domestic microchips'
  );
  assert.equal(
    getCountryPowerAndNeedsBaseline(byId.get('TUR')!).domesticMicrochipsBase,
    0,
    'Turkey starts without domestic microchips until unlocked'
  );
});

test('AiWorldEconomyStore simulates ~180+ AI nations daily and evaluates diplomatic trade proposals', () => {
  const base = loadBaseCountries();
  const hydrated = hydrateAllWorldCountries(base, []);
  const tur = hydrated.find((c) => c.id === 'TUR')!;

  const aiStore = new AiWorldEconomyStore(hydrated, tur.id);
  const snap0 = aiStore.getSnapshot();
  assert.equal(snap0.simulatedCountriesCount, hydrated.length - 1);
  assert.ok(snap0.totalDailySurplusUnits > 1000);
  assert.ok(snap0.topExporters.length >= 6);

  // Advance 6 days and confirm state ticks smoothly
  for (let d = 0; d < 6; d++) {
    aiStore.tickDay();
  }
  const snap6 = aiStore.getSnapshot();
  assert.equal(snap6.simDay, 6);
  assert.ok(snap6.globalTradeIndexPct >= 75 && snap6.globalTradeIndexPct <= 125);

  // Diplomatic evaluation: friendly partner accepted
  const azeEval = aiStore.evaluateTradeProposal(tur, 'AZE', 'natural_gas');
  assert.equal(azeEval.accepted, true);
  assert.ok(azeEval.availableSurplus > 0);
});
