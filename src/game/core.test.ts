import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildAdmin1SpatialIndex,
  decodeCompactAdmin1Dataset,
  queryAdmin1InViewport,
  type CompactAdmin1Dataset,
} from './admin1Loader';
import {
  advanceCalendarDays,
  createFallbackCountry,
  formatPopulation,
  formatTurkishDate,
  GameClockStore,
  INITIAL_GAME_DATE,
  SIDEBAR_MODULES,
} from './gameClock';
import {
  clampCamera,
  getProvinceOpacity,
  lonLatToWorld,
  screenToWorld,
  worldToScreen,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './mapEngine';
import { EconomyStore } from './economyStore';
import {
  addHudSlot,
  DEFAULT_HUD_SLOTS,
  formatHudMetricReadout,
  HUD_METRIC_CATALOG,
  MAX_HUD_SLOTS,
  removeHudSlot,
  replaceHudSlot,
  sanitizeHudSlots,
} from './hudSlots';
import {
  formatGrowthBadge,
  formatMapPopulationBadge,
  getCountryMetricsByIso,
  getDiplomaticRelation,
  getGrowthMapColor,
  getIndustryMapColor,
  getMapModeMeta,
  getPopulationHeatmapColor,
  MAP_MODES,
  resolveMapModeFill,
} from './mapModes';
import {
  computeHemicycleDots,
  getCoalitionSeatCount,
  getGovernanceProfile,
} from './governanceData';
import {
  getCountryMinistries,
  INSTITUTION_UPGRADE_TIERS,
  POLICY_COOLDOWN_DAYS,
} from './ministryData';
import { MinistryStore } from './ministryStore';
import { getWorldCountryShapes } from './worldGeometry';

test('hudSlots supports swapping, adding up to 6, removing down to 1, and sanitizing saved prefs', () => {
  assert.equal(HUD_METRIC_CATALOG.length, 13);
  assert.deepEqual(DEFAULT_HUD_SLOTS, ['treasury', 'political_power', 'stability']);

  // Replace slot 0 (treasury) with timber, and slot 1 (political_power) with oil
  let slots = replaceHudSlot(DEFAULT_HUD_SLOTS, 0, 'timber');
  slots = replaceHudSlot(slots, 1, 'oil');
  assert.deepEqual(slots, ['timber', 'oil', 'stability']);

  // Replacing with an already-displayed metric cleanly swaps positions without duplicates
  const swapped = replaceHudSlot(slots, 0, 'stability');
  assert.deepEqual(swapped, ['stability', 'oil', 'timber']);

  // Add up to MAX_HUD_SLOTS (6) and enforce cap
  let expanded = addHudSlot(slots, 'steel');
  expanded = addHudSlot(expanded, 'shipyards');
  expanded = addHudSlot(expanded, 'rare_earth');
  assert.equal(expanded.length, MAX_HUD_SLOTS);
  const capped = addHudSlot(expanded, 'concrete');
  assert.equal(capped.length, MAX_HUD_SLOTS);

  // Removing stops cleanly at 1 slot minimum
  let reduced = removeHudSlot(['treasury', 'oil'], 1);
  assert.deepEqual(reduced, ['treasury']);
  assert.deepEqual(removeHudSlot(reduced, 0), ['treasury']);

  // Sanitize filters duplicates/invalid IDs and falls back cleanly
  assert.deepEqual(sanitizeHudSlots(['oil', 'oil', 'bogus', 'steel']), ['oil', 'steel']);
  assert.deepEqual(sanitizeHudSlots('corrupt'), DEFAULT_HUD_SLOTS);

  // Every single one of the 13 catalog metrics formats cleanly from EconomySnapshot
  const snap = new EconomyStore().getSnapshot();
  for (const meta of HUD_METRIC_CATALOG) {
    const out = formatHudMetricReadout(meta.id, snap);
    assert.ok(out.value.length > 0 && out.delta.length > 0, `Metric ${meta.id} must format`);
  }
});

test('EconomyStore manages factories, 5 strategic resources, priority cap, and daily ticks', () => {
  const store = new EconomyStore();
  const initial = store.getSnapshot();

  assert.equal(initial.resources.length, 5);
  assert.deepEqual(
    initial.resources.map((r) => r.id),
    ['oil', 'concrete', 'timber', 'steel', 'rare_earth']
  );
  assert.equal(initial.politicalPower, 150);
  assert.ok(initial.dailyTreasuryDelta > 0);
  assert.ok(initial.dailyPoliticalPowerDelta > 0);

  // Build civilian factory: costs treasury, increases civilian count and daily treasury income
  const builtCiv = store.buildCivilianFactory();
  assert.equal(builtCiv, true);
  const afterCiv = store.getSnapshot();
  assert.equal(afterCiv.civilianFactories, initial.civilianFactories + 1);
  assert.equal(afterCiv.treasury, initial.treasury - initial.civilianBuildCost);
  assert.ok(afterCiv.dailyTreasuryDelta > initial.dailyTreasuryDelta);

  // Build military factory: increases military count & daily equipment output
  const builtMil = store.buildMilitaryFactory();
  assert.equal(builtMil, true);
  const afterMil = store.getSnapshot();
  assert.equal(afterMil.militaryFactories, initial.militaryFactories + 1);
  assert.ok(afterMil.dailyMilitaryOutput > afterCiv.dailyMilitaryOutput);

  // Toggle resource active/off and priority cap (max 2)
  store.toggleResourcePriority('oil');
  const afterPrio = store.getSnapshot();
  assert.equal(afterPrio.activePriorityCount, 2);
  const oil = afterPrio.resources.find((r) => r.id === 'oil')!;
  assert.equal(oil.active, true);
  assert.equal(oil.prioritized, true);
  assert.ok(oil.dailyOutput > 0);

  // Deactivating oil drops its daily output to 0 and clears priority
  store.toggleResourceActive('oil');
  const afterOff = store.getSnapshot();
  const oilOff = afterOff.resources.find((r) => r.id === 'oil')!;
  assert.equal(oilOff.active, false);
  assert.equal(oilOff.prioritized, false);
  assert.equal(oilOff.dailyOutput, 0);

  // Daily tick advances treasury, political power, and active resource stockpiles
  const beforeTick = store.getSnapshot();
  const activeRes = beforeTick.resources.find((r) => r.active)!;
  store.tickDay();
  const afterTick = store.getSnapshot();
  assert.ok(afterTick.treasury > beforeTick.treasury);
  assert.ok(afterTick.politicalPower > beforeTick.politicalPower);
  const activeResAfter = afterTick.resources.find((r) => r.id === activeRes.id)!;
  assert.equal(activeResAfter.stockpile, activeRes.stockpile + activeRes.dailyOutput);
});

test('endless calendar handles leap years and multi-century advancement with no end cap', () => {
  const feb2028 = advanceCalendarDays({ year: 2028, month: 2, day: 28 }, 1);
  assert.deepEqual(feb2028, { year: 2028, month: 2, day: 29 });

  const mar2028 = advanceCalendarDays(feb2028, 1);
  assert.deepEqual(mar2028, { year: 2028, month: 3, day: 1 });

  const farFuture = advanceCalendarDays(INITIAL_GAME_DATE, 36525);
  assert.ok(farFuture.year >= 2125, 'Calendar must advance endlessly without any turn cap');
  assert.equal(formatTurkishDate({ year: 2026, month: 1, day: 1 }), '1 Ocak 2026');
});

test('GameClockStore manages speed, pause, and isolated subscriber notifications cleanly', () => {
  const store = new GameClockStore(INITIAL_GAME_DATE, 0);
  let notifications = 0;
  const unsub = store.subscribe(() => {
    notifications += 1;
  });

  store.advanceDays(5);
  assert.deepEqual(store.getSnapshot().date, { year: 2026, month: 1, day: 6 });
  assert.equal(store.getSnapshot().elapsedDays, 5);
  assert.equal(notifications, 1);

  store.setSpeed(3);
  assert.equal(store.getSnapshot().speed, 3);
  store.togglePause();
  assert.equal(store.getSnapshot().speed, 0);
  store.togglePause();
  assert.equal(store.getSnapshot().speed, 3);

  unsub();
  store.dispose();
});

test('sidebar skeleton exposes the exact 6 required modular slots', () => {
  assert.equal(SIDEBAR_MODULES.length, 6);
  assert.deepEqual(
    SIDEBAR_MODULES.map((m) => m.id),
    ['governance', 'ministries', 'economy', 'military', 'diplomacy', 'intelligence']
  );
});

test('mapEngine projection round-trips accurately and clamps camera bounds', () => {
  const [wx, wy] = lonLatToWorld(32.85, 39.93); // Ankara
  assert.ok(wx > 0 && wx < WORLD_WIDTH);
  assert.ok(wy > 0 && wy < WORLD_HEIGHT);

  const cam = clampCamera({ x: wx, y: wy, zoom: 2.5 }, { width: 1440, height: 900 });
  const [sx, sy] = worldToScreen(wx, wy, cam, { width: 1440, height: 900 });
  const [rx, ry] = screenToWorld(sx, sy, cam, { width: 1440, height: 900 });
  assert.ok(Math.abs(rx - wx) < 1e-6);
  assert.ok(Math.abs(ry - wy) < 1e-6);

  assert.equal(getProvinceOpacity(1.5), 0);
  assert.equal(getProvinceOpacity(4.0), 1);
});

test('preserved worldGeometry & admin1 datasets load intact with viewport culling', () => {
  const shapes = getWorldCountryShapes();
  assert.ok(shapes.length > 150, 'Natural Earth 50m world countries must load');
  assert.ok(
    shapes.some((s) => s.isoNumeric === '792' && s.turkishName === 'TÜRKİYE'),
    'Turkey shape must be present'
  );

  const admin1Path = path.resolve(process.cwd(), 'public/live-data/world-admin1.json');
  const rawAdmin1 = JSON.parse(fs.readFileSync(admin1Path, 'utf8')) as CompactAdmin1Dataset;
  const provinces = decodeCompactAdmin1Dataset(rawAdmin1);
  assert.ok(provinces.length > 4000, 'Global Admin-1 dataset must remain intact');
  assert.equal(
    provinces.filter((p) => p.countryIso3 === 'TUR').length,
    81,
    'All 81 Turkish provinces must remain intact'
  );

  const spatialIndex = buildAdmin1SpatialIndex(provinces);
  const [trX, trY] = lonLatToWorld(35, 39);
  const culled = queryAdmin1InViewport(spatialIndex, trX - 90, trY - 45, trX + 90, trY + 45);
  assert.ok(culled.length > 50 && culled.length < 400, 'Spatial grid must cull off-screen continents');
});

test('preserved countries.json contains 2026 leaders and fallback builder works cleanly', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<{ id: string; leaderName: string; name: string }>;
  };

  assert.equal(payload.countries.length, 20);
  const tur = payload.countries.find((c) => c.id === 'TUR');
  const usa = payload.countries.find((c) => c.id === 'USA');
  const grc = payload.countries.find((c) => c.id === 'GRC');
  assert.equal(tur?.leaderName, 'Recep Tayyip Erdoğan');
  assert.equal(usa?.leaderName, 'Donald Trump');
  assert.equal(grc?.leaderName, 'Kiryakos Miçotakis');

  const fallback = createFallbackCountry({
    id: 'ISO_616',
    iso2: 'pl',
    isoNumeric: '616',
    name: 'Polonya',
    color: '#bd5d28',
    lon: 19.1,
    lat: 52.1,
  });
  assert.equal(fallback.name, 'Polonya');
  assert.ok(fallback.population > 0);
  assert.equal(formatPopulation(85.8), '85,8 Mn');
});

test('mapModes provides 5 modes with legends, realistic diplomacy scores, and heatmap color scales', () => {
  assert.equal(MAP_MODES.length, 5);
  assert.deepEqual(
    MAP_MODES.map((m) => m.id),
    ['political', 'diplomacy', 'population', 'growth', 'industry']
  );
  for (const mode of MAP_MODES) {
    assert.ok(mode.legend.length >= 3, `Mode ${mode.id} must have a dynamic color legend`);
    assert.equal(getMapModeMeta(mode.id).id, mode.id);
  }

  // Diplomacy: focus country is Bright Blue, Turkey-Azerbaijan is Ally Dark Green, Turkey-Greece Tense Orange, Turkey-Israel Hostile Dark Red
  const selfRel = getDiplomaticRelation('792', '792');
  assert.equal(selfRel.isFocus, true);
  assert.equal(selfRel.color, '#2563eb');

  const turAze = getDiplomaticRelation('792', '031');
  assert.ok(turAze.score >= 80);
  assert.equal(turAze.color, '#15803d');
  assert.equal(turAze.statusLabel, 'Müttefik');

  const turGrc = getDiplomaticRelation('792', '300');
  assert.ok(turGrc.score <= -11 && turGrc.score >= -50);
  assert.equal(turGrc.color, '#ea580c');

  const turIsr = getDiplomaticRelation('792', '376');
  assert.ok(turIsr.score < -50);
  assert.equal(turIsr.color, '#991b1b');

  // Population, Growth, and Industry heatmaps + badges
  assert.equal(getPopulationHeatmapColor(1408), '#7f1d1d');
  assert.equal(getPopulationHeatmapColor(10), '#fde047');
  assert.equal(formatMapPopulationBadge(1408), '1,41Mr');
  assert.equal(formatMapPopulationBadge(85.8), '85,8M');

  assert.equal(getGrowthMapColor(2.3), '#15803d');
  assert.equal(getGrowthMapColor(-0.54), '#dc2626');
  assert.equal(formatGrowthBadge(0.68), '+%0,7');
  assert.equal(formatGrowthBadge(-0.42), '-%0,4');

  assert.equal(getIndustryMapColor(96), '#d97706');
  assert.equal(getIndustryMapColor(28), '#7c3aed');
  assert.equal(getIndustryMapColor(6), '#1e3a5f');

  // Live player factory override flows cleanly through resolveMapModeFill
  const boostedMetrics = getCountryMetricsByIso('792', undefined, {
    countryIsoNumeric: '792',
    totalFactories: 72,
  });
  assert.equal(boostedMetrics.factories, 72);
  assert.equal(
    resolveMapModeFill('792', '#a8331c', undefined, {
      mode: 'industry',
      focusIsoNumeric: '792',
      playerFactoryOverride: { countryIsoNumeric: '792', totalFactories: 72 },
    }),
    '#d97706'
  );

  // Fallback metrics for arbitrary ISO codes stay in realistic bounds (no signed bitshift negative wrap)
  for (const iso of ['740', '218', '558', '591', '192', '320', '340']) {
    const m = getCountryMetricsByIso(iso);
    assert.ok(m.popMillions >= 1.4, `popMillions for ${iso}`);
    assert.ok(m.growthPct >= -0.4 && m.growthPct <= 2.4, `growthPct for ${iso} got ${m.growthPct}`);
    assert.ok(m.factories >= 2 && m.factories <= 18, `factories for ${iso} got ${m.factories}`);
  }
});

test('governanceData provides exact 2026 Turkey TBMM 600 seats, 18 Cabinet ministers, and dynamic global profiles', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };

  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const turProfile = getGovernanceProfile(tur);

  assert.equal(turProfile.constitutional.officialName, 'Türkiye Cumhuriyeti');
  assert.equal(turProfile.constitutional.governmentType, 'Cumhurbaşkanlığı Hükümet Sistemi');
  assert.equal(turProfile.constitutional.publicSupportPct, 52.4);
  assert.equal(turProfile.constitutional.bureaucracyEfficiencyPct, 74);

  // Verify exact 600-seat TBMM distribution (592 occupied + 8 vacant = 600)
  assert.equal(turProfile.parliament.totalSeats, 600);
  assert.equal(turProfile.parliament.simpleMajority, 301);
  assert.equal(turProfile.parliament.constitutionalMajority, 360);
  assert.equal(turProfile.parliament.vacantSeats, 8);
  const occupied = turProfile.parliament.parties.reduce((s, p) => s + p.seats, 0);
  assert.equal(occupied + turProfile.parliament.vacantSeats, 600);
  assert.equal(getCoalitionSeatCount(turProfile.parliament), 327);

  // Verify all 18 Turkish Cabinet ministers
  assert.equal(turProfile.cabinet.length, 18);
  const names = turProfile.cabinet.map((m) => m.name);
  for (const required of [
    'Cevdet Yılmaz',
    'Hakan Fidan',
    'Mehmet Şimşek',
    'Yaşar Güler',
    'Mustafa Çiftçi',
    'Akın Gürlek',
    'Mehmet Fatih Kacır',
    'Alparslan Bayraktar',
    'Murat Kurum',
    'Abdulkadir Uraloğlu',
    'İbrahim Yumaklı',
    'Ömer Bolat',
    'Kemal Memişoğlu',
    'Yusuf Tekin',
    'Mahinur Özdemir Göktaş',
    'Vedat Işıkhan',
    'Mehmet Nuri Ersoy',
    'Osman Aşkın Bak',
  ]) {
    assert.ok(names.includes(required), `Missing 2026 minister: ${required}`);
  }
  for (const minister of turProfile.cabinet) {
    assert.ok(
      minister.effects.some((e) => e.kind === 'positive' && e.label.startsWith('+')),
      `Minister ${minister.name} must have a positive (+) bonus`
    );
    assert.ok(
      minister.effects.some((e) => e.kind === 'negative' && e.label.startsWith('-')),
      `Minister ${minister.name} must have a negative (-) cost/tradeoff`
    );
    assert.ok(minister.summary.length > 12, `Minister ${minister.name} must have a summary`);
  }

  // Hemicycle dots are valid finite coordinates covering all parties
  const dots = computeHemicycleDots(turProfile.parliament, 126);
  assert.equal(dots.length, 126);
  for (const d of dots) {
    assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y));
  }

  // Major foreign country (USA & DEU) and dynamic fallback country
  const usa = payload.countries.find((c) => c.id === 'USA')!;
  const usaProfile = getGovernanceProfile(usa);
  assert.equal(usaProfile.constitutional.officialName, 'Amerika Birleşik Devletleri');
  assert.equal(usaProfile.parliament.totalSeats, 435);
  assert.ok(usaProfile.cabinet.some((m) => m.name === 'Marco Rubio'));
  assert.ok(usaProfile.cabinet.every((m) => m.effects.length >= 2 && m.summary.length > 10));

  const deu = payload.countries.find((c) => c.id === 'DEU')!;
  const deuProfile = getGovernanceProfile(deu);
  assert.equal(deuProfile.parliament.totalSeats, 630);
  assert.ok(deuProfile.cabinet.some((m) => m.name === 'Boris Pistorius'));

  const fallbackCountry = createFallbackCountry({
    id: 'ISO_616',
    iso2: 'pl',
    isoNumeric: '616',
    name: 'Polonya',
    color: '#bd5d28',
    lon: 19.1,
    lat: 52.1,
  });
  const polProfile = getGovernanceProfile(fallbackCountry);
  assert.ok(polProfile.parliament.totalSeats >= 150);
  assert.equal(polProfile.cabinet.length, 6);
  assert.ok(polProfile.cabinet.every((m) => m.effects.length >= 2));
});

test('ministryData & MinistryStore enforce PP scarcity, 30-day cooldowns, Level 1-5 upgrades, and live HUD/Cabinet sync', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };

  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const usa = payload.countries.find((c) => c.id === 'USA')!;

  // 1. Verify Turkey has all 11 ministries, 3 policies each, and exact requested national institutions
  const turMins = getCountryMinistries(tur);
  assert.equal(turMins.length, 11);
  for (const m of turMins) {
    assert.equal(m.policies.length, 3, `Ministry ${m.key} must have 3 policies`);
    for (const p of m.policies) {
      assert.ok(p.effects.some((e) => e.kind === 'positive'), `Policy ${p.id} needs + bonus`);
      assert.ok(p.effects.some((e) => e.kind === 'negative'), `Policy ${p.id} needs - cost`);
      assert.ok(p.ppCost >= 40 && p.ppCost <= 120, `Policy ${p.id} PP cost out of range`);
    }
    assert.ok(m.institutions.length >= 2, `Ministry ${m.key} must have linked institutions`);
  }

  const allTurInstNames = turMins.flatMap((m) => m.institutions.map((i) => i.name));
  for (const agency of [
    'ASELSAN',
    'TUSAŞ (TAI)',
    'ROKETSAN',
    'Makine ve Kimya Endüstrisi (MKE)',
    'TÜBİTAK',
    'KOSGEB',
    'Türkiye Uzay Ajansı (TUA)',
    'Türkiye Petrolleri (TPAO)',
    'BOTAŞ',
    'TENMAK',
    'Emniyet Genel Müdürlüğü (EGM)',
    'Jandarma Genel Komutanlığı',
    'AFAD',
    'TİKA',
    'YTB & Diplomasi Akademisi',
    'TCMB (Merkez Bankası)',
    'Gelir İdaresi Başkanlığı',
    'Orman Genel Müdürlüğü (OGM)',
    'Toprak Mahsulleri Ofisi (TMO)',
    'Karayolları Genel Müdürlüğü',
    'TCDD & Liman İşletmeleri',
  ]) {
    assert.ok(allTurInstNames.includes(agency), `Missing Turkish institution: ${agency}`);
  }

  // Verify foreign countries get their own authentic equivalent institutions
  const usaInstNames = getCountryMinistries(usa).flatMap((m) => m.institutions.map((i) => i.name));
  assert.ok(usaInstNames.includes('DARPA'));
  assert.ok(usaInstNames.includes('Federal Reserve (FED)'));
  assert.ok(usaInstNames.includes('NASA'));

  // Verify exact escalating PP curve 50 -> 95 -> 160 -> 250
  assert.deepEqual(
    INSTITUTION_UPGRADE_TIERS.map((t) => t.ppCost),
    [50, 95, 160, 250]
  );

  // 2. Live Policy Switch, 30-Day Cooldown & Immediate HUD/Cabinet Synchronization
  const econ = new EconomyStore(tur);
  const mins = new MinistryStore(tur, econ, false);

  const beforeEcon = econ.getSnapshot();
  assert.equal(beforeEcon.politicalPower, 150);
  assert.equal(beforeEcon.stability, 72);

  // Switch Hazine ve Maliye (Mehmet Şimşek) to "Sıkı Maliye & Kemer Sıkma" (75 PP)
  const switchRes = mins.changePolicy('treasury', 'tr_austerity');
  assert.equal(switchRes.ok, true);

  const afterPolicyEcon = econ.getSnapshot();
  assert.equal(afterPolicyEcon.politicalPower, 75, 'Must deduct exactly 75 PP');
  assert.ok(afterPolicyEcon.stability < beforeEcon.stability, 'Austerity must reduce stability immediately');
  assert.ok(
    afterPolicyEcon.dailyTreasuryDelta > beforeEcon.dailyTreasuryDelta,
    'Austerity must boost daily treasury income immediately'
  );

  // Cooldown must be 30 days and block another change immediately
  assert.equal(mins.getSnapshot().states.treasury.cooldownDays, POLICY_COOLDOWN_DAYS);
  const blockedCooldown = mins.changePolicy('treasury', 'tr_growth');
  assert.equal(blockedCooldown.ok, false);
  assert.equal(blockedCooldown.reason, 'cooldown');

  // Cabinet overlay for Mehmet Şimşek (tur_treasury) must reflect the new policy immediately
  const simsekOverlay = mins.getSnapshot().cabinetOverlays['tur_treasury'];
  assert.equal(simsekOverlay.activePolicyName, 'Sıkı Maliye & Kemer Sıkma');
  assert.ok(simsekOverlay.effects.some((e) => e.label.includes('+14% Bütçe Geliri')));
  assert.ok(simsekOverlay.effects.some((e) => e.label.includes('-6% İstikrar')));

  // 3. Institution Upgrade (ASELSAN Lv 1 -> 2 costs 50 PP + $60M, 20 days reform)
  const upgradeRes = mins.upgradeInstitution('defense', 'inst_aselsan');
  assert.equal(upgradeRes.ok, true);
  assert.equal(econ.getSnapshot().politicalPower, 25, '75 PP - 50 PP = 25 PP remaining');
  assert.equal(econ.getSnapshot().treasury, beforeEcon.treasury - 60);
  assert.equal(mins.getSnapshot().states.defense.institutions['inst_aselsan'].upgradeRemainingDays, 20);

  // With only 25 PP left, attempting another upgrade (50 PP) must fail and report missingPP = 25
  const blockedPP = mins.upgradeInstitution('defense', 'inst_tusas');
  assert.equal(blockedPP.ok, false);
  assert.equal(blockedPP.reason, 'insufficient-pp');
  assert.equal(blockedPP.missingPP, 25);

  // Advance 20 days -> ASELSAN reaches Level 2 and immediately boosts dailyTechDelta & Cabinet overlay
  const techBeforeReformComplete = econ.getSnapshot().dailyTechDelta;
  for (let d = 0; d < 20; d++) {
    mins.tickDay();
  }
  assert.equal(mins.getSnapshot().states.defense.institutions['inst_aselsan'].level, 2);
  assert.equal(mins.getSnapshot().states.defense.institutions['inst_aselsan'].upgradeRemainingDays, 0);
  assert.ok(
    econ.getSnapshot().dailyTechDelta > techBeforeReformComplete,
    'ASELSAN Lv.2 must boost daily tech rate in EconomyStore'
  );
  const gulerOverlay = mins.getSnapshot().cabinetOverlays['tur_defense'];
  assert.ok(
    gulerOverlay.effects.some((e) => e.label.includes('ASELSAN Sv.2')),
    'Defense minister Cabinet overlay must reflect upgraded ASELSAN Sv.2'
  );

  // Advance 10 more days (total 30 days) -> Treasury cooldown finishes
  for (let d = 0; d < 10; d++) {
    mins.tickDay();
  }
  assert.equal(mins.getSnapshot().states.treasury.cooldownDays, 0);
});
