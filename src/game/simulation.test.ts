import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  advanceTurn,
  applyDiplomaticAction,
  applyEventChoice,
  applyLobbyDeal,
  boostInfiltrationNetwork,
  compareVersions,
  constructBuildingInProvince,
  createCovertProxyParty,
  createInitialCampaign,
  deployIntelAgent,
  enactGovernanceLaw,
  evaluateOutcome,
  executeCovertOperation,
  executeMinistryAction,
  formatTurnDate,
  fundCovertProxyParty,
  launchSpyOperation,
  materializeAdmin1Province,
  resolveForeignSpyThreat,
  runCounterIntelSweep,
  simulateParliamentVote,
  toggleLaw,
  updateEconomyPolicy,
  updateIntelDirectorateBudget,
  updateMinistryBudget,
  upgradeIntelDirectorate,
} from './simulation';
import {
  WAR_UNIT_ORDER,
  adjustDetachmentUnitCount,
  advanceWarfareExpeditions,
  applyBattleOutcomeToCampaign,
  computeArmyDisplayStrength,
  createTacticalBattleState,
  estimateExpeditionPlan,
  executeAnnexationDemand,
  executeAiTurnForSide,
  executeNuclearStrikeOnCountry,
  getAttackableTargetIds,
  getEnemyArsenal,
  getReachableCells,
  launchExpedition,
  moveBattleDetachment,
  produceWarUnit,
  resolveAutoBattleInstant,
  retreatExpedition,
  splitForcesIntoDetachments,
  startSideTurn,
} from './warfareEngine';
import {
  computeOperationOdds,
  generateGraduatedIntelDossier,
  getAgencyProfile,
} from './intelligenceData';
import {
  buildAdmin1SpatialIndex,
  normalizeAdmin1NameKey,
  pickAdmin1Province,
  queryAdmin1InViewport,
  type Admin1ProvinceShape,
} from './admin1Loader';
import {
  getDefenseEmblem,
  getIntelligenceEmblem,
  getMinistryEmblem,
  getParliamentEmblem,
  getPartyEmblem,
  getStateCoatOfArms,
} from './emblemRegistry';
import {
  getImageCacheStats,
  isImageCachedLoaded,
  markImageStatus,
  resetImageCacheForTests,
} from '../services/imageCache';
import {
  GOVERNANCE_LAWS,
  MINISTRY_DEPARTMENTS,
  getInitialParliamentSeats,
} from './governanceData';
import {
  decodeCompactAdmin1Dataset,
  resolveAdmin1BaseColor,
  type CompactAdmin1Dataset,
} from './admin1Loader';
import {
  getCityTierOpacity,
  getProvinceOpacity,
  getVisibleCitiesForZoom,
  isPointInPolygon,
  lonLatToWorld,
  screenToWorld,
  worldToScreen,
} from './mapEngine';
import { clipPolygonByHalfPlane } from './worldGeometry';
import type { LiveDataBundle } from '../types/game';

function loadLiveDataFixture(): LiveDataBundle {
  const base = path.resolve(process.cwd(), 'public/live-data');
  const manifest = JSON.parse(fs.readFileSync(path.join(base, 'version.json'), 'utf-8'));
  const countries = JSON.parse(fs.readFileSync(path.join(base, 'countries.json'), 'utf-8')).countries;
  const cities = JSON.parse(fs.readFileSync(path.join(base, 'cities.json'), 'utf-8')).cities;
  const events = JSON.parse(fs.readFileSync(path.join(base, 'events.json'), 'utf-8')).events;
  const config = JSON.parse(fs.readFileSync(path.join(base, 'config.json'), 'utf-8'));

  return {
    manifest,
    countries,
    cities,
    events,
    config,
    source: 'bundled-offline',
    syncedAt: '2026-12-07T00:00:00Z',
  };
}

test('OTA semver comparison handles v2.0.0 upgrades cleanly', () => {
  assert.equal(compareVersions('2.0.0', '1.0.0'), 1);
  assert.equal(compareVersions('v2.1.0', '2.0.9'), 1);
  assert.equal(compareVersions('2.0.0', '2.0.0'), 0);
  assert.equal(compareVersions('1.9.9', '2.0.0'), -1);
});

test('Zoom Culling and Voronoi half-plane clipping produce watertight province subdivisions', () => {
  const bundle = loadLiveDataFixture();
  const viewport = { width: 1440, height: 900 };
  const [turX, turY] = lonLatToWorld(32.85, 39.93);

  assert.equal(getProvinceOpacity(1.5), 0);
  assert.ok(getProvinceOpacity(3.2) > 0.4);
  assert.equal(getProvinceOpacity(4.2), 1);
  assert.equal(getCityTierOpacity(1, 1.0), 1);
  assert.equal(getCityTierOpacity(3, 1.5), 0);

  const tacticalMarkers = getVisibleCitiesForZoom(
    bundle.cities,
    { x: turX, y: turY, zoom: 4.5 },
    viewport
  );
  assert.ok(tacticalMarkers.some((m) => m.city.id === 'polatli'));
  assert.ok(tacticalMarkers.some((m) => m.city.id === 'bolu'));

  // Square [0..10, 0..10] clipped by half-plane x <= 5 yields [0..5, 0..10]
  const square: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  const clipped = clipPolygonByHalfPlane(square, 5, 5, 1, 0);
  assert.equal(clipped.length, 4);
  assert.ok(clipped.every(([x]) => x <= 5.0001));

  // Roundtrip projection check
  const camera = { x: turX, y: turY, zoom: 3.5 };
  const [sx, sy] = worldToScreen(turX, turY, camera, viewport);
  const [bx, by] = screenToWorld(sx, sy, camera, viewport);
  assert.ok(Math.abs(bx - turX) < 1e-6);
  assert.ok(Math.abs(by - turY) < 1e-6);
  assert.equal(isPointInPolygon(2, 5, clipped), true);
});

test('2026 campaign creation, zero-lag empty legacy armies, building construction, peace-state lock, and war declaration', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  assert.equal(state.countries.TUR.leaderName, 'Recep Tayyip Erdoğan');
  assert.equal(state.countries.USA.leaderName, 'Donald Trump');
  assert.equal(state.countries.DEU.leaderName, 'Friedrich Merz');
  assert.equal(formatTurnDate(state.year, state.month, state.day), '15 Şubat 2026');
  // Zero legacy laggy army units spawned in CampaignState
  assert.equal(state.armies.length, 0);

  // Construct factory in Ankara
  const factory = bundle.config.buildings[0];
  const ankaraBuildingsBefore = state.cities.ankara.buildings?.length ?? 0;
  const bRes = constructBuildingInProvince(state, 'ankara', factory);
  assert.equal(bRes.ok, true);
  state = bRes.next;
  assert.equal(state.cities.ankara.buildings?.length, ankaraBuildingsBefore + 1);

  // Verify Modern Age 2 warfare state initialized with all 8 unit classes
  assert.ok(state.warfare);
  assert.equal(WAR_UNIT_ORDER.length, 8);
  assert.ok(state.warfare.playerArsenal.infantry > 100000);
  assert.ok(state.warfare.playerArsenal.tanks > 500);

  // Fabricate Casus Belli against Greece, then formally Declare War
  const cbRes = applyDiplomaticAction(state, 'GRC', 'fabricate_cb');
  assert.equal(cbRes.ok, true);
  state = cbRes.next;
  assert.equal(state.relations.GRC.casusBelli, true);

  const stabilityBeforeWar = state.countries.TUR.stability;
  const warRes = applyDiplomaticAction(state, 'GRC', 'war');
  assert.equal(warRes.ok, true);
  state = warRes.next;
  assert.equal(state.relations.GRC.status, 'war');
  assert.equal(state.countries.TUR.stability, stabilityBeforeWar);
});

test('Economy policy, diplomacy, laws, covert operations, events, and win/loss evaluation', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  // Economy policy update affects social groups
  state = updateEconomyPolicy(state, { incomeTax: 36 });
  assert.equal(state.economyPolicy.incomeTax, 36);

  // Diplomacy trade pact
  const dipRes = applyDiplomaticAction(state, 'USA', 'trade');
  assert.equal(dipRes.ok, true);
  state = dipRes.next;
  assert.equal(state.relations.USA.status, 'trade');

  // Toggle law & execute covert op
  state = toggleLaw(state, 'law_defense_export');
  assert.ok(state.activeLawIds.includes('law_defense_export'));

  const op = bundle.config.covertOperations[0];
  const opRes = executeCovertOperation(state, op, { type: 'country', id: 'GRC' }, bundle.config);
  assert.equal(opRes.ok, true);
  state = opRes.next;

  // Advance full month: incoming event must queue in pendingEvents (zero forced popup!)
  state = advanceTurn(state, bundle.events, bundle.config, 0);
  assert.equal(state.turn, 2);
  assert.equal(state.activeEvent, null);
  assert.ok(state.pendingEvents.length >= 1);
  const opened = { ...state, activeEvent: state.pendingEvents[0] };
  state = applyEventChoice(opened, opened.activeEvent!.choices[0], bundle.config);
  assert.equal(state.activeEvent, null);
  assert.equal(state.pendingEvents.length, 0);

  // Endless Sandbox checks: game NEVER auto-ends under max shadow, zero stability, bankruptcy, 100% conquest, or 0 cities (exile)
  const maxShadowState = {
    ...state,
    countries: { ...state.countries, TUR: { ...state.countries.TUR, shadowInfluence: 100, stability: 100 } },
  };
  assert.equal(evaluateOutcome(maxShadowState, bundle.config).outcome, 'ongoing');

  const crisisState = {
    ...state,
    countries: { ...state.countries, TUR: { ...state.countries.TUR, stability: 0, treasury: -9999 } },
  };
  assert.equal(evaluateOutcome(crisisState, bundle.config).outcome, 'ongoing');
  const advancedAfterCrisis = advanceTurn(crisisState, bundle.events, bundle.config, 0);
  assert.equal(advancedAfterCrisis.outcome, 'ongoing');
  assert.equal(advancedAfterCrisis.turn, crisisState.turn + 1);

  // 100% World Conquest continues seamlessly without ending
  const worldConquestCities: typeof state.cities = {};
  for (const [id, city] of Object.entries(state.cities)) {
    worldConquestCities[id] = { ...city, countryId: 'TUR' };
  }
  const worldConquestState = { ...state, cities: worldConquestCities };
  assert.equal(evaluateOutcome(worldConquestState, bundle.config).outcome, 'ongoing');
  assert.equal(advanceTurn(worldConquestState, bundle.events, bundle.config, 0).outcome, 'ongoing');

  // Losing all cities (Government-in-Exile / Underground Resistance) continues seamlessly
  const exileCities: typeof state.cities = {};
  for (const [id, city] of Object.entries(state.cities)) {
    exileCities[id] = { ...city, countryId: 'GRC' };
  }
  const exileState = { ...state, cities: exileCities };
  assert.equal(evaluateOutcome(exileState, bundle.config).outcome, 'ongoing');
  const advancedExile = advanceTurn(exileState, bundle.events, bundle.config, 0);
  assert.equal(advancedExile.outcome, 'ongoing');
  assert.equal(advancedExile.turn, exileState.turn + 1);
});

test('Global Natural Earth Admin-1 dataset includes all 81 Turkish provinces, 51 US states/DC, and materializes worldwide provinces cleanly', () => {
  const admin1Path = path.resolve(process.cwd(), 'public/live-data/world-admin1.json');
  const raw = JSON.parse(fs.readFileSync(admin1Path, 'utf-8')) as CompactAdmin1Dataset;
  const shapes = decodeCompactAdmin1Dataset(raw);

  assert.ok(shapes.length >= 4000, `Expected >=4000 global Admin-1 provinces, got ${shapes.length}`);

  const turkeyProvinces = shapes.filter((p) => p.countryIso3 === 'TUR');
  assert.equal(turkeyProvinces.length, 81, 'All 81 provinces of Turkey must be present');

  const turNames = new Set(turkeyProvinces.map((p) => p.name));
  for (const required of ['Isparta', 'Muğla', 'Denizli', 'Antalya', 'İstanbul', 'Ankara', 'Van', 'Trabzon']) {
    assert.ok(turNames.has(required), `Missing required Turkish province: ${required}`);
  }

  const usStates = shapes.filter((p) => p.countryIso3 === 'USA');
  assert.equal(usStates.length, 51, 'All 50 US states + DC must be present');

  // Materialize Isparta in Turkey and a non-major world province (e.g., Iraq / Baghdad or any IRQ province)
  const bundle = loadLiveDataFixture();
  const state = createInitialCampaign(bundle, 'TUR');

  const isparta = turkeyProvinces.find((p) => p.name === 'Isparta')!;
  const matTur = materializeAdmin1Province(state, {
    id: isparta.id,
    name: isparta.name,
    countryIso3: isparta.countryIso3,
    countryIso2: isparta.countryIso2,
    countryName: isparta.countryName,
    lon: isparta.lon,
    lat: isparta.lat,
    area: isparta.area,
    baseColor: resolveAdmin1BaseColor(isparta.countryIso3),
  });
  assert.equal(matTur.next.cities[matTur.cityId].name, 'Isparta');
  assert.equal(matTur.next.cities[matTur.cityId].countryId, 'TUR');

  const iraqProv = shapes.find((p) => p.countryIso3 === 'IRQ')!;
  const matIrq = materializeAdmin1Province(matTur.next, {
    id: iraqProv.id,
    name: iraqProv.name,
    countryIso3: iraqProv.countryIso3,
    countryIso2: iraqProv.countryIso2,
    countryName: iraqProv.countryName,
    lon: iraqProv.lon,
    lat: iraqProv.lat,
    area: iraqProv.area,
    baseColor: resolveAdmin1BaseColor(iraqProv.countryIso3),
  });
  assert.ok(matIrq.next.countries.IRQ, 'Parent minor country IRQ should be lazily created');
  assert.equal(matIrq.next.relations.IRQ.status, 'neutral');

  // Enemy arsenal is generated on-demand for lazily materialized minor countries too
  const irqArsenal = getEnemyArsenal(matIrq.next, 'IRQ');
  assert.ok(irqArsenal.infantry > 10000);
});

test('State Governance & TBMM Legislation: 40 laws, 600-seat roll-call voting, opposition lobbying, and decree enactment', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  // Verify 40 laws spanning all 6 categories
  assert.equal(GOVERNANCE_LAWS.length, 40);
  const categories = new Set(GOVERNANCE_LAWS.map((l) => l.category));
  assert.equal(categories.size, 6);

  // Verify Turkey starts with exact 600-seat TBMM distribution
  const seats = getInitialParliamentSeats(state.countries.TUR);
  const seatTotal = seats.reduce((sum, p) => sum + p.seats, 0);
  assert.equal(seatTotal, 600);

  // Enact a Presidential Decree directly without parliamentary vote
  const decree = GOVERNANCE_LAWS.find((l) => l.method === 'decree')!;
  assert.ok(decree, 'At least one Presidential Decree must exist');
  const decRes = enactGovernanceLaw(state, decree);
  assert.equal(decRes.ok, true);
  state = decRes.next;
  assert.ok(state.enactedGovernanceLaws?.includes(decree.id));

  // Constitutional amendment requires 360/600 and should initially fail without lobbying
  const constLaw = GOVERNANCE_LAWS.find((l) => l.id === 'gov_constitutional_amendment')!;
  assert.ok(constLaw);
  const initialVote = simulateParliamentVote(state, constLaw, []);
  assert.equal(initialVote.totalSeats, 600);
  assert.equal(initialVote.requiredYes, 360);
  assert.equal(initialVote.passed, false);

  // Attempting to enact failed bill must be rejected
  const rejectedEnact = enactGovernanceLaw(state, constLaw, initialVote);
  assert.equal(rejectedEnact.ok, false);

  // Apply opposition lobbying deals and re-vote until threshold is met
  const deal1 = applyLobbyDeal(state, 'amendment_compromise');
  assert.equal(deal1.ok, true);
  state = deal1.next;

  const deal2 = applyLobbyDeal(state, 'budget_concession');
  assert.equal(deal2.ok, true);
  state = deal2.next;

  const boostedVote = simulateParliamentVote(state, constLaw, [
    'amendment_compromise',
    'budget_concession',
  ]);
  assert.ok(boostedVote.yesTotal > initialVote.yesTotal, 'Lobbying must increase Yes votes');
  assert.equal(boostedVote.passed, true);

  const enactedRes = enactGovernanceLaw(state, constLaw, boostedVote);
  assert.equal(enactedRes.ok, true);
  state = enactedRes.next;
  assert.ok(state.enactedGovernanceLaws?.includes(constLaw.id));
});

test('10-Ministry Command Center: Interior agencies, budget allocation, and concrete ministry operations', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  assert.equal(MINISTRY_DEPARTMENTS.length, 10);
  const interior = MINISTRY_DEPARTMENTS.find((m) => m.id === 'interior')!;
  assert.ok(interior);
  assert.ok(interior.subUnits.some((a) => a.name.includes('Emniyet')));
  assert.ok(interior.subUnits.some((a) => a.name.includes('Jandarma')));
  assert.ok(interior.subUnits.some((a) => a.name.includes('Sahil Güvenlik')));

  const secBefore = state.nationalIndices?.internalSecurity ?? 70;
  const crimeOp = interior.actions.find((a) => a.id === 'int_op_crime')!;
  assert.ok(crimeOp);
  const opRes = executeMinistryAction(state, crimeOp);
  assert.equal(opRes.ok, true);
  state = opRes.next;
  assert.ok((state.nationalIndices?.internalSecurity ?? 0) > secBefore);

  const armorBuy = interior.actions.find((a) => a.id === 'int_buy_armor_uav')!;
  assert.ok(armorBuy);
  const lvlBefore = state.ministryLevels?.interior ?? 1;
  const buyRes = executeMinistryAction(state, armorBuy);
  assert.equal(buyRes.ok, true);
  state = buyRes.next;
  assert.ok((state.ministryLevels?.interior ?? 0) > lvlBefore);

  state = updateMinistryBudget(state, 'interior', 92);
  assert.equal(state.ministryBudgets?.interior, 92);
});

test('Foreign Country HOI4 Diplomacy: improve_relations and establish_intel actions update state', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  const relBefore = state.relations.GRC.score;
  const impRes = applyDiplomaticAction(state, 'GRC', 'improve_relations');
  assert.equal(impRes.ok, true);
  state = impRes.next;
  assert.equal(state.relations.GRC.score, Math.min(100, relBefore + 14));

  const intelBefore = state.relations.GRC.intelNetworkLevel ?? 0;
  const intelRes = applyDiplomaticAction(state, 'GRC', 'establish_intel');
  assert.equal(intelRes.ok, true);
  state = intelRes.next;
  assert.equal(state.relations.GRC.intelNetworkLevel, intelBefore + 25);
});

test('Modern Age 2 Warfare Steps 1-4: 8-class production, Force Selection, UN penalty, Transit countdown, Retreat & 3-Detachment split', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');
  state = {
    ...state,
    countries: {
      ...state.countries,
      TUR: { ...state.countries.TUR, treasury: 5000, manpower: 500000, diplomacyPoints: 40 },
    },
  };

  // Produce all 8 unit classes
  for (const unitId of WAR_UNIT_ORDER) {
    const before = state.warfare.playerArsenal[unitId];
    const prod = produceWarUnit(state, unitId, 1);
    assert.equal(prod.ok, true, `Failed to produce ${unitId}`);
    state = prod.next;
    assert.ok(state.warfare.playerArsenal[unitId] > before);
  }

  // Estimate expedition plan to Greece (without UN resolution)
  const sendForces = { ...state.warfare.playerArsenal };
  const plan = estimateExpeditionPlan(state, 'GRC', sendForces);
  assert.equal(plan.hasUnResolution, false);
  assert.ok(plan.diplomaticPenaltyWarning && plan.diplomaticPenaltyWarning.length > 0);
  assert.ok(plan.travelDays >= 6 && plan.travelDays <= 35);
  assert.ok(plan.costGold > 0 && plan.costSupply > 0);
  assert.ok(plan.playerPower > plan.enemyPower);

  // Launching deducts forces from playerArsenal & spawns en_route expedition
  const launched = launchExpedition(state, 'GRC', sendForces, 'athens');
  assert.equal(launched.ok, true);
  assert.ok(launched.expedition);
  state = launched.next;
  assert.equal(state.warfare.playerArsenal.infantry, 0);
  assert.equal(state.warfare.expeditions.length, 1);
  assert.equal(state.warfare.expeditions[0].status, 'en_route');

  // Tick days until arrival -> transitions to awaiting_battle
  const arrival = advanceWarfareExpeditions(state, launched.expedition!.totalDays);
  state = arrival.next;
  assert.ok(arrival.arrivedExpeditionIds.includes(launched.expedition!.id));
  assert.equal(state.warfare.expeditions[0].status, 'awaiting_battle');

  // Test 3-Detachment auto-split & manual rebalance preserves exact totals
  const split = splitForcesIntoDetachments(state.warfare.expeditions[0].forces);
  assert.equal(
    split[0].infantry + split[1].infantry + split[2].infantry,
    state.warfare.expeditions[0].forces.infantry
  );
  const edited = adjustDetachmentUnitCount(
    split,
    state.warfare.expeditions[0].forces,
    0,
    'tanks',
    split[0].tanks + 200
  );
  assert.equal(
    edited[0].tanks + edited[1].tanks + edited[2].tanks,
    state.warfare.expeditions[0].forces.tanks
  );

  // Test Retreat turns expedition into 'returning' and eventually restores troops to playerArsenal
  const ret = retreatExpedition(state, launched.expedition!.id);
  state = ret.next;
  assert.equal(state.warfare.expeditions[0].status, 'returning');
  const returned = advanceWarfareExpeditions(state, state.warfare.expeditions[0].daysRemaining);
  state = returned.next;
  assert.equal(state.warfare.expeditions.length, 0);
  assert.equal(state.warfare.playerArsenal.infantry, sendForces.infantry);
});

test('Modern Age 2 Warfare Steps 5-6: 2D Tactical Grid, Movement/Attack, Auto-Battle Conquest, Returning Troops, Nuclear & Annexation', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');
  state = {
    ...state,
    countries: {
      ...state.countries,
      TUR: { ...state.countries.TUR, treasury: 6000, diplomacyPoints: 50 },
    },
  };

  // Launch overwhelming expedition against Greece
  const sendForces = { ...state.warfare.playerArsenal };
  const launchRes = launchExpedition(state, 'GRC', sendForces, 'athens');
  assert.equal(launchRes.ok, true);
  state = advanceWarfareExpeditions(launchRes.next, launchRes.expedition!.totalDays).next;
  const exp = state.warfare.expeditions[0];
  assert.equal(exp.status, 'awaiting_battle');

  // Step 5: Build 2D Tactical Battlefield, verify grid terrain, movement & combat
  let battle = createTacticalBattleState(state, exp, splitForcesIntoDetachments(exp.forces));
  assert.equal(battle.detachments.length, 6);
  const p1 = battle.detachments.find((d) => d.side === 'player')!;
  const reachable = getReachableCells(battle, p1.id);
  assert.ok(reachable.length > 0, 'Player detachment must have reachable tiles');

  // Move player detachment forward toward bridge/center
  const forwardTile = [...reachable].sort((a, b) => b.col - a.col)[0];
  battle = moveBattleDetachment(battle, p1.id, forwardTile.col, forwardTile.row);
  assert.equal(battle.detachments.find((d) => d.id === p1.id)!.hasMoved, true);

  // Run automated turns until decisive battle winner is determined
  let guard = 0;
  while (!battle.winner && guard < 30) {
    const pTurn = executeAiTurnForSide(battle, 'player');
    battle = pTurn.next;
    if (battle.winner) break;
    battle = startSideTurn(battle, 'enemy');
    const eTurn = executeAiTurnForSide(battle, 'enemy');
    battle = eTurn.next;
    if (battle.winner) break;
    battle = startSideTurn(battle, 'player');
    guard += 1;
  }
  assert.equal(battle.winner, 'player', 'Overwhelming Turkish force should win tactical battle');
  assert.ok(battle.recentLogs.length > 0, 'Combat should log destroyed unit strikes');

  // Step 6: Apply victory (builds 8-class report, annexes Greek provinces + queues returning troops)
  const applied = applyBattleOutcomeToCampaign(state, battle);
  const report = applied.report;
  state = applied.next;
  assert.equal(report.victory, true);
  assert.ok(report.conqueredCount > 0);
  assert.ok(computeArmyDisplayStrength(report.attackerSurvivors) > 0);
  assert.equal(state.cities.athens.countryId, 'TUR');
  assert.equal(state.warfare.expeditions.length, 1);
  assert.equal(state.warfare.expeditions[0].status, 'returning');

  // Advance returning countdown -> surviving units rejoin playerArsenal
  const afterReturn = advanceWarfareExpeditions(state, state.warfare.expeditions[0].daysRemaining);
  state = afterReturn.next;
  assert.equal(state.warfare.expeditions.length, 0);
  assert.ok(state.warfare.playerArsenal.infantry > 0);

  // Instant Auto-Resolve helper smoke check
  const irnLaunch = launchExpedition(state, 'IRN', { ...state.warfare.playerArsenal }, null);
  assert.equal(irnLaunch.ok, true);
  const autoBattle = resolveAutoBattleInstant(irnLaunch.next, irnLaunch.expedition!);
  assert.ok(autoBattle.winner === 'player' || autoBattle.winner === 'enemy');

  // Nuclear Strike & Annexation Demand checks
  const irnRelBefore = state.relations.IRN.score;
  const nucRes = executeNuclearStrikeOnCountry(state, 'IRN');
  assert.equal(nucRes.ok, true);
  state = nucRes.next;
  assert.equal(state.relations.IRN.status, 'war');
  assert.ok(state.relations.IRN.score <= irnRelBefore - 60);

  // Test annexation demand against weakened country
  const weakState: typeof state = {
    ...state,
    warfare: {
      ...state.warfare,
      enemyArsenals: {
        ...state.warfare.enemyArsenals,
        AZE: {
          infantry: 1000,
          artillery: 0,
          apc: 0,
          tanks: 0,
          helicopters: 0,
          bombers: 0,
          submarines: 0,
          warships: 0,
        },
      },
    },
  };
  const annexRes = executeAnnexationDemand(weakState, 'AZE');
  assert.equal(annexRes.ok, true);

  // Also ensure attackable targets helper works cleanly on a fresh battle
  const freshBattle = createTacticalBattleState(
    irnLaunch.next,
    irnLaunch.expedition!,
    splitForcesIntoDetachments(irnLaunch.expedition!.forces)
  );
  assert.ok(Array.isArray(getAttackableTargetIds(freshBattle, freshBattle.detachments[0].id)));
});

test('Intelligence HQ: Real 2026 agencies, 4 directorates, graduated dossier (25/50/75/100%), and covert proxy party funding', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  // Verify real 2026 intelligence agencies & chiefs
  assert.equal(getAgencyProfile(state.countries.TUR).agencyShort, 'MİT');
  assert.equal(getAgencyProfile(state.countries.TUR).chiefName, 'İbrahim Kalın');
  assert.equal(getAgencyProfile(state.countries.USA).agencyShort, 'CIA');
  assert.equal(getAgencyProfile(state.countries.USA).chiefName, 'John Ratcliffe');
  assert.equal(getAgencyProfile(state.countries.RUS).agencyShort, 'SVR / FSB');
  assert.equal(getAgencyProfile(state.countries.RUS).chiefName, 'Sergey Narişkin');
  assert.equal(getAgencyProfile('ISR').agencyShort, 'MOSSAD');
  assert.equal(getAgencyProfile('ISR').chiefName, 'David Barnea');

  // Upgrade Cyber Directorate & adjust budget
  const cyberLvlBefore = state.intelligence.directorates.cyber.level;
  const upgRes = upgradeIntelDirectorate(state, 'cyber');
  assert.equal(upgRes.ok, true);
  state = upgRes.next;
  assert.equal(state.intelligence.directorates.cyber.level, cyberLvlBefore + 1);
  state = updateIntelDirectorateBudget(state, 'cyber', 85);
  assert.equal(state.intelligence.directorates.cyber.budget, 85);

  // Deploy field agent to FRA and verify graduated dossier thresholds (0% -> 25% -> 50% -> 75% -> 100%)
  const dossier0 = generateGraduatedIntelDossier(state, 'FRA');
  assert.equal(dossier0.every((t) => !t.unlocked), true);

  const depRes = deployIntelAgent(state, 'FRA', 1);
  assert.equal(depRes.ok, true);
  state = depRes.next;
  assert.equal(state.intelligence.networks.FRA.assignedAgents, 1);

  // Boost FRA infiltration to 100% step by step (8 -> 33 -> 58 -> 83 -> 100)
  state = boostInfiltrationNetwork(state, 'FRA').next;
  assert.equal(generateGraduatedIntelDossier(state, 'FRA')[0].unlocked, true);
  assert.equal(generateGraduatedIntelDossier(state, 'FRA')[1].unlocked, false);

  state = boostInfiltrationNetwork(state, 'FRA').next;
  assert.equal(generateGraduatedIntelDossier(state, 'FRA')[1].unlocked, true);

  state = boostInfiltrationNetwork(state, 'FRA').next;
  assert.equal(generateGraduatedIntelDossier(state, 'FRA')[2].unlocked, true);

  state = boostInfiltrationNetwork(state, 'FRA').next;
  assert.equal(state.intelligence.networks.FRA.infiltration, 100);
  assert.equal(generateGraduatedIntelDossier(state, 'FRA')[3].unlocked, true);

  // Create covert proxy party in FRA & fund with black money burst
  const proxyRes = createCovertProxyParty(state, 'FRA', 'Yeni Ufuklar Reform Hareketi', 'reformist');
  assert.equal(proxyRes.ok, true);
  state = proxyRes.next;
  const voteBefore = state.intelligence.proxyParties.FRA.voteShare;
  assert.ok(
    state.countries.FRA.partyShares?.some((p) => p.name === 'Yeni Ufuklar Reform Hareketi')
  );

  const fundRes = fundCovertProxyParty(state, 'FRA', 'burst');
  assert.equal(fundRes.ok, true);
  state = fundRes.next;
  assert.equal(state.intelligence.proxyParties.FRA.voteShare, voteBefore + 7);
});

test('Covert Operations (Sabotage, Exposed Assassination Diplomatic Scandal, Coup) & Counterintelligence Sweep/Double Agent', () => {
  const bundle = loadLiveDataFixture();
  let state = createInitialCampaign(bundle, 'TUR');

  // Give plenty of treasury & 100% infiltration on GRC to test all high-risk operations cleanly
  state = {
    ...state,
    countries: {
      ...state.countries,
      TUR: { ...state.countries.TUR, treasury: 3000, intelNetwork: 90, prestige: 25 },
    },
    cities: {
      ...state.cities,
      athens: { ...state.cities.athens, buildings: ['b_radar_tower', 'b_factory'] },
    },
    intelligence: {
      ...state.intelligence,
      networks: {
        ...state.intelligence.networks,
        GRC: {
          countryId: 'GRC',
          infiltration: 100,
          assignedAgents: 2,
          activeMediaCampaign: false,
          doubleAgentBonus: 0,
        },
      },
    },
  };

  // 1. Successful unexposed Sabotage destroys a building in Athens & hits target military/treasury
  const sabOdds = computeOperationOdds(state, 'GRC', 'sabotage');
  assert.equal(sabOdds.unlocked, true);
  const athensBldsBefore = state.cities.athens.buildings!.length;
  const sabRes = launchSpyOperation(state, 'GRC', 'sabotage', {
    rolls: { successRoll: 1, exposureRoll: 100 },
  });
  assert.equal(sabRes.ok, true);
  assert.equal(sabRes.succeeded, true);
  assert.equal(sabRes.exposed, false);
  state = sabRes.next;
  assert.equal(state.cities.athens.buildings!.length, athensBldsBefore - 1);

  // 2. Exposed Assassination triggers severe Diplomatic Scandal (relation <= -90, embargo, enemy Casus Belli, pending crisis event)
  const prestigeBefore = state.countries.TUR.prestige;
  const expRes = launchSpyOperation(state, 'GRC', 'assassination', {
    assassinationRole: 'chief_of_staff',
    rolls: { successRoll: 1, exposureRoll: 1 },
  });
  assert.equal(expRes.ok, true);
  assert.equal(expRes.exposed, true);
  state = expRes.next;
  assert.ok(state.relations.GRC.score <= -90);
  assert.equal(state.relations.GRC.status, 'embargo');
  assert.equal(state.relations.GRC.enemyCasusBelliAgainstPlayer, true);
  assert.ok(state.countries.TUR.prestige < prestigeBefore);
  assert.equal(state.intelligence.networks.GRC.infiltration, 65); // -35% penalty
  assert.equal(state.intelligence.scandals.length, 1);
  assert.ok(state.pendingEvents.some((e) => e.title.includes('MİT')));

  // 3. Restore 100% infiltration & run successful unexposed Coup -> installs allied puppet regime
  state = {
    ...state,
    intelligence: {
      ...state.intelligence,
      networks: {
        ...state.intelligence.networks,
        GRC: { ...state.intelligence.networks.GRC, infiltration: 100 },
      },
    },
  };
  const coupRes = launchSpyOperation(state, 'GRC', 'coup', {
    rolls: { successRoll: 1, exposureRoll: 100 },
  });
  assert.equal(coupRes.ok, true);
  assert.equal(coupRes.succeeded, true);
  assert.equal(coupRes.exposed, false);
  state = coupRes.next;
  assert.equal(state.relations.GRC.status, 'alliance');
  assert.equal(state.relations.GRC.score, 85);
  assert.equal(state.intelligence.networks.GRC.puppetAligned, true);

  // 4. Counterintelligence Sweep uncovers hidden foreign spy cell; Turn Double Agent neutralizes & boosts infiltration
  const detectedBefore = state.intelligence.foreignThreats.filter((t) => t.detected).length;
  const sweepRes = runCounterIntelSweep(state);
  assert.equal(sweepRes.ok, true);
  assert.ok(sweepRes.revealedCount >= 1);
  state = sweepRes.next;
  assert.ok(state.intelligence.foreignThreats.filter((t) => t.detected).length > detectedBefore);

  const firstDetected = state.intelligence.foreignThreats.find(
    (t) => t.status === 'active' && t.detected
  )!;
  assert.ok(firstDetected);
  const dblRes = resolveForeignSpyThreat(state, firstDetected.id, 'turn_double');
  assert.equal(dblRes.ok, true);
  state = dblRes.next;
  assert.equal(
    state.intelligence.foreignThreats.find((t) => t.id === firstDetected.id)?.status,
    'double_agent'
  );
  assert.ok((state.intelligence.networks[firstDetected.originCountryId]?.doubleAgentBonus ?? 0) >= 10);
});

test('Admin-1 Spatial Grid Viewport Culling skips off-screen continents and deduplicates multi-cell provinces', () => {
  const makeBoxProvince = (
    id: string,
    name: string,
    iso3: string,
    lon: number,
    lat: number,
    halfW: number,
    halfH: number
  ): Admin1ProvinceShape => {
    const [cx, cy] = lonLatToWorld(lon, lat);
    const ring: [number, number][] = [
      [cx - halfW, cy - halfH],
      [cx + halfW, cy - halfH],
      [cx + halfW, cy + halfH],
      [cx - halfW, cy + halfH],
      [cx - halfW, cy - halfH],
    ];
    return {
      id,
      name,
      normKey: `${iso3}|${normalizeAdmin1NameKey(name)}`,
      countryIso3: iso3,
      countryIso2: iso3.slice(0, 2).toLowerCase(),
      countryName: iso3,
      lon,
      lat,
      centerX: cx,
      centerY: cy,
      bbox: { minX: cx - halfW, minY: cy - halfH, maxX: cx + halfW, maxY: cy + halfH },
      area: halfW * halfH * 4,
      shadeOffset: 0,
      rings: [ring],
      path2d: null,
    };
  };

  // Large multi-cell province in Turkey, plus provinces in USA and Australia
  const turkeyProv = makeBoxProvince('tr-ank', 'Ankara', 'TUR', 32.85, 39.93, 95, 55);
  const usaProv = makeBoxProvince('us-tx', 'Texas', 'USA', -99.9, 31.96, 40, 30);
  const ausProv = makeBoxProvince('au-nsw', 'New South Wales', 'AUS', 147.0, -32.0, 40, 30);
  const provinces = [turkeyProv, usaProv, ausProv];

  const spatialIndex = buildAdmin1SpatialIndex(provinces);
  const out: Admin1ProvinceShape[] = [];

  // Query viewport centered strictly on Turkey
  queryAdmin1InViewport(
    spatialIndex,
    turkeyProv.centerX - 120,
    turkeyProv.centerY - 80,
    turkeyProv.centerX + 120,
    turkeyProv.centerY + 80,
    out
  );

  // Must return ONLY Ankara once (deduplicated across multiple grid cells) and skip USA + Australia
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 'tr-ank');

  // Verify O(1)-cell hit-test resolves Turkey province and returns null in mid-ocean
  const hit = pickAdmin1Province(turkeyProv.centerX, turkeyProv.centerY, provinces, spatialIndex);
  assert.equal(hit?.id, 'tr-ank');
  const [oceanX, oceanY] = lonLatToWorld(-140, -10);
  assert.equal(pickAdmin1Province(oceanX, oceanY, provinces, spatialIndex), null);
});

test('In-memory image cache stores loaded status without duplicate entries', () => {
  resetImageCacheForTests();
  const sampleUrl = 'https://upload.wikimedia.org/wikipedia/commons/sample-crest.png';
  assert.equal(isImageCachedLoaded(sampleUrl), false);

  markImageStatus(sampleUrl, 'loaded');
  assert.equal(isImageCachedLoaded(sampleUrl), true);

  const stats = getImageCacheStats();
  assert.equal(stats.loadedUrls, 1);
  assert.equal(stats.urlEntries, 1);

  resetImageCacheForTests();
  assert.equal(isImageCachedLoaded(sampleUrl), false);
});

test('Global Official Emblem Registry covers PSIA (Japan), major agencies, state coats of arms, ministries, and parties', () => {
  // Japan MUST be PSIA
  const jpnAgency = getAgencyProfile('JPN', 'Japonya');
  assert.equal(jpnAgency.agencyShort, 'PSIA');
  assert.ok(jpnAgency.agencyFull.includes('Kamu Güvenliği İstihbarat Ajansı'));

  const jpnEmblem = getIntelligenceEmblem('JPN', 'Japonya');
  assert.equal(jpnEmblem.shortCode, 'PSIA');
  assert.equal(jpnEmblem.motif, 'psia');

  // Major world agencies
  assert.equal(getIntelligenceEmblem('TUR', 'Türkiye').shortCode, 'MİT');
  assert.equal(getIntelligenceEmblem('USA', 'ABD').shortCode, 'CIA');
  assert.equal(getIntelligenceEmblem('RUS', 'Rusya').shortCode, 'SVR / FSB');
  assert.equal(getIntelligenceEmblem('ISR', 'İsrail').shortCode, 'MOSSAD');
  assert.equal(getIntelligenceEmblem('IND', 'Hindistan').shortCode, 'R&AW');
  assert.equal(getIntelligenceEmblem('KOR', 'Güney Kore').shortCode, 'NIS');

  // State coats of arms, defense, parliament, ministries, and party emblems (both major and arbitrary countries)
  const turCoa = getStateCoatOfArms('TUR', 'Türkiye');
  assert.ok(turCoa.imageUrl && turCoa.imageUrl.includes('wikimedia.org'));

  const minorCoa = getStateCoatOfArms('PER', 'Peru');
  assert.equal(minorCoa.shortCode, 'PER');
  assert.ok(minorCoa.motif.startsWith('crest_'));

  assert.equal(getDefenseEmblem('TUR').shortCode, 'TSK');
  assert.equal(getParliamentEmblem('TUR').shortCode, 'TBMM');
  assert.equal(getMinistryEmblem('treasury', 'TUR').shortCode, 'HMB');
  assert.equal(getPartyEmblem('AK Parti').shortCode, 'AKP');
  assert.equal(getPartyEmblem('CHP').shortCode, 'CHP');
  assert.equal(getPartyEmblem('Yeni Ufuklar Reform Hareketi').shortCode, 'YUR');
});





