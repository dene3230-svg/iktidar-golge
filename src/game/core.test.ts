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
  computeTaxImpact,
  DEFAULT_TAX_RATES,
  evaluateMapBuildEligibility,
  getCountryGeoEndowments,
  getCountryMacroBaseline,
  getCountrySupplyEndowments,
  getTradeSuppliersForResource,
} from './economyData';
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
  PARTY_LOGO_SPECS,
  POWER_SHIFT_PP_COST,
  POWER_SHIFT_SUPPORT_THRESHOLD,
  PROPAGANDA_OPERATIONS,
  TRANSITION_TURBULENCE_DAYS,
  TUR_IDEOLOGY_BLOCS,
} from './ideologyData';
import { IdeologyStore } from './ideologyStore';
import { getCountryLegalCatalog, LAW_CATEGORIES } from './lawData';
import { LegislationStore } from './legislationStore';
import { getCountryMinistries, POLICY_COOLDOWN_DAYS } from './ministryData';
import { MinistryStore } from './ministryStore';
import {
  getCabinetMinisterEmblem,
  getInstitutionEmblem,
  getMinistryEmblem,
  TUR_INSTITUTION_EMBLEMS,
  TUR_MINISTRY_EMBLEMS,
} from './officialEmblems';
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
  assert.ok(polProfile.cabinet.length >= 6);
  assert.ok(polProfile.cabinet.every((m) => m.effects.length >= 2));
});

test('ministryData & MinistryStore enforce 16 ministries, 60-95 PP policies, 30-day cooldowns, 4-6 real projects per institution, and live HUD/Cabinet sync', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };

  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const usa = payload.countries.find((c) => c.id === 'USA')!;

  // 1. Verify Turkey has all 16 ministries, 3 policies (60-95 PP) each, and 4-6 real national projects per institution
  const turMins = getCountryMinistries(tur);
  assert.equal(turMins.length, 16);
  let totalProjects = 0;
  for (const m of turMins) {
    assert.equal(m.policies.length, 3, `Ministry ${m.key} must have 3 policies`);
    for (const p of m.policies) {
      assert.ok(p.effects.some((e) => e.kind === 'positive'), `Policy ${p.id} needs + bonus`);
      assert.ok(p.effects.some((e) => e.kind === 'negative'), `Policy ${p.id} needs - cost`);
      assert.ok(p.ppCost >= 60 && p.ppCost <= 95, `Policy ${p.id} PP cost (${p.ppCost}) must be 60-95 PP`);
    }
    assert.ok(m.institutions.length >= 1, `Ministry ${m.key} must have linked institutions`);
    for (const inst of m.institutions) {
      assert.ok(
        inst.projects.length >= 4 && inst.projects.length <= 6,
        `Institution ${inst.id} must have 4-6 real-world projects (got ${inst.projects.length})`
      );
      for (const proj of inst.projects) {
        totalProjects += 1;
        assert.ok(proj.imageUrl.includes('upload.wikimedia.org'), `Project ${proj.id} must have real photo URL`);
        assert.ok(proj.ppCost >= 45 && proj.treasuryCost >= 120 && proj.durationDays >= 25);
        assert.ok(proj.effects.length >= 1);
      }
    }
  }
  assert.equal(totalProjects, 120, 'Turkey must ship with all 120 real-world 2026 national projects');

  // Defense specifically has 5 corporate giants and 27 projects
  const defenseMin = turMins.find((m) => m.key === 'defense')!;
  assert.equal(defenseMin.institutions.length, 5);
  assert.deepEqual(
    defenseMin.institutions.map((i) => [i.id, i.projects.length]),
    [
      ['inst_aselsan', 6],
      ['inst_tusas', 5],
      ['inst_roketsan', 6],
      ['inst_havelsan_stm', 5],
      ['inst_bmc_baykar_mke', 5],
    ]
  );

  const allTurProjectNames = turMins.flatMap((m) =>
    m.institutions.flatMap((i) => i.projects.map((p) => p.name))
  );
  for (const reqProj of [
    'Çelik Kubbe Çok Katmanlı Hava Savunma Ağı',
    'KORAL-2 Yeni Nesil Kara Konuşlu Elektronik Harp',
    'EJDERHA / AD 200 Yüksek Güçlü Elektromanyetik Anti-İHA',
    'KAAN Seri Üretim ve Özgün Motor Fazı (TF35000)',
    'GÖKHAN Ramjet İtkili Uzun Menzilli Hava-Hava Füzesi',
    'MİLGEM İSTİF Sınıfı Fırkateynler (TCG İzmir, İzmit, İçel)',
    'MİLDEN Millî Denizaltı İnşa Programı',
    'ALTAY Yeni Nesil Ana Muharebe Tankı Seri Üretimi',
    'Bayraktar KIZILELMA & TCG Anadolu TB3 Filosu',
    'Diyarbakır Kaya Petrolü (Ankonvansiyonel) Sondaj Programı',
    'Gabar Şehit Esma Çevik Petrol Sahası Genişletme',
    'Akkuyu Nükleer 2. Reaktör & 3.000 MW Yüzer GES Programı',
    'Irak-Türkiye Kalkınma Yolu Projesi (Basra-Avrupa Koridoru)',
    'Ankara-İzmir 508 km Yüksek Hızlı Tren Hattı',
    'Orta Koridor & Zengezur Bağlantısı (Kars-Iğdır-Nahçıvan)',
    'İGA İstanbul Havalimanı Yeni Pist & Kargo Üssü Faz-3',
    'TOGG Batarya (SIRO) ve Yerli Mobilite Ekosistemi',
  ]) {
    assert.ok(allTurProjectNames.includes(reqProj), `Missing required project: ${reqProj}`);
  }

  // Foreign powers automatically load their own agencies & flagship national projects
  const usaMins = getCountryMinistries(usa);
  assert.equal(usaMins.length, 16);
  const usaInstNames = usaMins.flatMap((m) => m.institutions.map((i) => i.name));
  assert.ok(usaInstNames.includes('DARPA'));
  assert.ok(usaInstNames.includes('Federal Reserve (FED)'));
  assert.ok(usaInstNames.includes('NASA & CHIPS Bilim Kurulu'));

  // 2. Live Policy Switch (80 PP), 30-Day Cooldown & Immediate HUD/Cabinet Synchronization
  const econ = new EconomyStore(tur);
  const mins = new MinistryStore(tur, econ, false);

  const beforeEcon = econ.getSnapshot();
  assert.equal(beforeEcon.politicalPower, 150);
  assert.equal(beforeEcon.stability, 72);

  // Switch Hazine ve Maliye (Mehmet Şimşek) to "Sıkı Maliye & Kemer Sıkma" (80 PP)
  const switchRes = mins.changePolicy('treasury', 'tr_austerity');
  assert.equal(switchRes.ok, true);

  const afterPolicyEcon = econ.getSnapshot();
  assert.equal(afterPolicyEcon.politicalPower, 70, 'Must deduct exactly 80 PP');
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

  const simsekOverlay = mins.getSnapshot().cabinetOverlays['tur_treasury'];
  assert.equal(simsekOverlay.activePolicyName, 'Sıkı Maliye & Kemer Sıkma');
  assert.ok(simsekOverlay.effects.some((e) => e.label.includes('+14% Bütçe Geliri')));

  // 3. Start Concrete Real-World National Project: Gabar Petrol Sahası (70 PP + $280M, 40 days)
  const oilBefore = econ.getSnapshot().resources.find((r) => r.id === 'oil')!.dailyOutput;
  const startGabar = mins.startProject('energy', 'proj_tpao_gabar');
  assert.equal(startGabar.ok, true);
  assert.equal(econ.getSnapshot().politicalPower, 0, '70 PP - 70 PP = 0 PP remaining');
  assert.equal(econ.getSnapshot().treasury, beforeEcon.treasury - 280);
  assert.equal(mins.getSnapshot().activeProjectsCount, 1);
  assert.equal(mins.getSnapshot().states.energy.projects['proj_tpao_gabar'].status, 'active');
  assert.equal(mins.getSnapshot().states.energy.projects['proj_tpao_gabar'].remainingDays, 40);

  // Starting another project with 0 PP must fail and report exact missing PP
  const blockedPP = mins.startProject('defense', 'proj_korkut_gokdeniz');
  assert.equal(blockedPP.ok, false);
  assert.equal(blockedPP.reason, 'insufficient-pp');
  assert.equal(blockedPP.missingPP, 50);

  // Advance 40 days -> Gabar completes, grants +35/day Oil immediately, and appears in Cabinet overlay!
  for (let d = 0; d < 40; d++) {
    mins.tickDay();
  }
  assert.equal(mins.getSnapshot().states.energy.projects['proj_tpao_gabar'].status, 'completed');
  assert.equal(mins.getSnapshot().activeProjectsCount, 0);
  assert.equal(mins.getSnapshot().completedProjectsCount, 1);
  assert.equal(mins.getSnapshot().states.treasury.cooldownDays, 0, '30-day cooldown must also finish');

  const oilAfter = econ.getSnapshot().resources.find((r) => r.id === 'oil')!.dailyOutput;
  assert.equal(oilAfter, oilBefore + 35, 'Gabar completion must add +35/day Oil to EconomyStore immediately');

  const energyOverlay = mins.getSnapshot().cabinetOverlays['tur_energy'];
  assert.equal(energyOverlay.completedProjectsCount, 1);
  assert.ok(
    energyOverlay.effects.some((e) => e.label.includes('+35/gün Petrol Üretimi')),
    'Energy Minister Cabinet overlay must sync completed Gabar project bonus'
  );
});

test('officialEmblems provides Wikimedia Commons URLs and fallback specs for all 16 TR ministries, 26 agencies, and foreign powers', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };
  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const usa = payload.countries.find((c) => c.id === 'USA')!;

  // All 16 Turkish ministries have official Wikimedia Commons emblem URLs
  const turMins = getCountryMinistries(tur);
  assert.equal(Object.keys(TUR_MINISTRY_EMBLEMS).length, 16);
  for (const m of turMins) {
    const emb = getMinistryEmblem('TUR', m.key, m.shortTitle);
    assert.ok(emb.imageUrls.length >= 1, `Turkish ministry ${m.key} must have Wikimedia emblem URL`);
    assert.ok(emb.imageUrls[0].includes('upload.wikimedia.org'), `Ministry ${m.key} must use Wikimedia Commons`);
  }

  // All 18 Turkish Cabinet ministers resolve to official emblems
  const turProfile = getGovernanceProfile(tur);
  for (const cm of turProfile.cabinet) {
    const emb = getCabinetMinisterEmblem('TUR', cm.id, cm.category, cm.shortMinistry);
    assert.ok(emb.imageUrls.length >= 1, `Cabinet minister ${cm.id} must have official emblem URL`);
  }

  // Every Turkish institution across all 16 ministries resolves to a verified Wikimedia emblem URL
  for (const m of turMins) {
    for (const inst of m.institutions) {
      assert.ok(TUR_INSTITUTION_EMBLEMS[inst.id], `Missing institution emblem spec: ${inst.id}`);
      const emb = getInstitutionEmblem('TUR', inst.id, inst.shortName, m.key);
      assert.ok(
        emb.imageUrls.length >= 1 && emb.imageUrls[0].includes('upload.wikimedia.org'),
        `Institution ${inst.id} must have verified Wikimedia logo URL`
      );
    }
  }

  // Foreign powers resolve to their own official national/agency seals
  const usaDef = getMinistryEmblem(usa.id, 'defense', 'Savunma');
  assert.ok(usaDef.imageUrls[0].includes('Department_of_Defense'));
  const usaDarpa = getInstitutionEmblem(usa.id, 'usa_darpa', 'DARPA', 'defense');
  assert.ok(usaDarpa.imageUrls[0].includes('DARPA'));
});

test('lawData & LegislationStore enforce 1982 Constitution immutability, TBMM 360/400 coalition rules, 18 real 2026 laws, and live HUD sync', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };
  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const usa = payload.countries.find((c) => c.id === 'USA')!;

  // 1. Catalog verification: 5 constitutional articles (Madde 1-3 immutable), 5 categories, 18 laws (5 default active)
  const turCat = getCountryLegalCatalog(tur);
  assert.equal(LAW_CATEGORIES.length, 5);
  assert.equal(turCat.articles.length, 5);
  assert.equal(turCat.articles[0].id, 'art_1_3_state_form');
  assert.equal(turCat.articles[0].immutable, true);
  assert.equal(turCat.laws.length, 18);
  assert.equal(turCat.laws.filter((l) => l.defaultActive).length, 5);

  const usaCat = getCountryLegalCatalog(usa);
  assert.equal(usaCat.articles.length, 5);
  assert.equal(usaCat.laws.length, 18);

  // 2. Initialize linked EconomyStore + MinistryStore + LegislationStore (day-1 baseline remains intact)
  const econ = new EconomyStore(tur);
  const mins = new MinistryStore(tur, econ, false);
  const legs = new LegislationStore(tur, econ, false);

  const baselineEcon = econ.getSnapshot();
  assert.equal(baselineEcon.stability, 72);
  assert.equal(baselineEcon.politicalPower, 150);
  const initLeg = legs.getSnapshot();
  assert.equal(initLeg.totalSeats, 600);
  assert.equal(initLeg.simpleMajority, 301);
  assert.equal(initLeg.referendumThreshold, 360);
  assert.equal(initLeg.directThreshold, 400);
  assert.equal(initLeg.effectiveRulingSeats, 327);
  assert.equal(initLeg.activeLawsCount, 5);
  assert.ok(initLeg.negotiableParties.length >= 4, 'Opposition parties must be negotiable');

  // 3. Immutable Madde 1-3 cannot be amended
  const immRes = legs.amendConstitution('art_1_3_state_form', 'opt_republic_immutable', ['iyi', 'yeniyol']);
  assert.equal(immRes.ok, false);
  assert.equal(immRes.reason, 'immutable');

  // 4. Constitutional amendment without opposition support fails (327 < 360 -> 33 missing seats)
  const noSeatsRes = legs.amendConstitution('art_8_101_gov_system', 'opt_semi_presidential', []);
  assert.equal(noSeatsRes.ok, false);
  assert.equal(noSeatsRes.reason, 'insufficient-seats');
  assert.equal(noSeatsRes.missingSeats, 33);

  // 5. Enact Strict Border Control & Phased Return Law (65 PP, 327 >= 301) -> replaces Temporary Protection
  const strictRes = legs.enactLaw('law_mig_strict_return');
  assert.equal(strictRes.ok, true);
  assert.equal(strictRes.passageMode, 'simple-majority');
  assert.equal(legs.getSnapshot().activeLaws['law_mig_strict_return'], true);
  assert.equal(legs.getSnapshot().activeLaws['law_mig_temp_protection'], false);

  const afterBorderEcon = econ.getSnapshot();
  assert.equal(afterBorderEcon.politicalPower, 85, '150 - 65 = 85 PP');
  assert.equal(afterBorderEcon.stability, 82, 'Replacing -6% with +4% yields exact +10% Stability');
  assert.ok(
    afterBorderEcon.dailyTreasuryDelta > baselineEcon.dailyTreasuryDelta + 14,
    'Replacing -$15M/day cost boosts daily treasury delta immediately'
  );

  // 6. Enact Rare Earth Monopoly (85 PP) -> +25/day rare_earth immediately, stacking with MinistryStore
  const rareBefore = econ.getSnapshot().resources.find((r) => r.id === 'rare_earth')!.dailyOutput;
  const rareRes = legs.enactLaw('law_en_rare_earth_monopoly');
  assert.equal(rareRes.ok, true);
  assert.equal(econ.getSnapshot().politicalPower, 0, '85 - 85 = 0 PP');
  const rareAfter = econ.getSnapshot().resources.find((r) => r.id === 'rare_earth')!.dailyOutput;
  assert.equal(rareAfter, rareBefore + 25, 'Rare earth monopoly must add +25/day immediately');

  // 7. Repeal 5651/7418 Social Media Control Law (50 PP -> insufficient with 0 PP, then advance days to earn PP)
  const blockedRepeal = legs.repealLaw('law_dig_5651_7418');
  assert.equal(blockedRepeal.ok, false);
  assert.equal(blockedRepeal.reason, 'insufficient-pp');
  assert.equal(blockedRepeal.missingPP, 50);

  for (let d = 0; d < 180; d++) {
    econ.tickDay();
    mins.tickDay();
  }
  assert.ok(econ.getSnapshot().politicalPower >= 350);

  const repealRes = legs.repealLaw('law_dig_5651_7418');
  assert.equal(repealRes.ok, true);
  assert.equal(repealRes.passageMode, 'repealed');
  assert.equal(legs.getSnapshot().activeLaws['law_dig_5651_7418'], false);

  // 8. Negotiate İYİ (+26) + YYP (+20) => 373 votes (>= 360 Referendum) to amend Madde 8 & 101 to Yarı Başkanlık
  const amendRes = legs.amendConstitution('art_8_101_gov_system', 'opt_semi_presidential', [
    'iyi',
    'yeniyol',
  ]);
  assert.equal(amendRes.ok, true);
  assert.equal(amendRes.passageMode, 'referendum');
  assert.equal(amendRes.totalVotes, 373);
  assert.equal(
    legs.getSnapshot().constitutionalOverlay.governmentTypeOverride,
    'Yarı Başkanlık Sistemi'
  );
  assert.equal(legs.getSnapshot().amendmentsCount, 1);

  // 9. Negotiate YENİ (+90) => 417 votes (>= 400 Direct Adoption) to amend Madde 67 Election Threshold to %3
  const directRes = legs.amendConstitution('art_67_election', 'opt_threshold_3', ['yeni']);
  assert.equal(directRes.ok, true);
  assert.equal(directRes.passageMode, 'direct');
  assert.equal(directRes.totalVotes, 417);
  assert.equal(
    legs.getSnapshot().constitutionalOverlay.electoralSystemOverride,
    '%3 Baraj · Geniş Nispi Temsil'
  );
  assert.equal(legs.getSnapshot().effectiveRulingSeats, 309, '327 - 18 seats after %3 threshold reform');
  assert.equal(legs.getSnapshot().amendmentsCount, 2);
});

test('ideologyData, IdeologyStore & exclusive laws enforce official logos, 5 propaganda ops, 45%+150PP power shift, 45-day turbulence, and exclusive law locks', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };
  const tur = payload.countries.find((c) => c.id === 'TUR')!;

  // 1. Verify official Wikimedia logo specs, 5 blocs, 5 propaganda ops, and 15 exclusive laws (3 per bloc)
  for (const id of ['akp', 'chp', 'mhp', 'iyi', 'dem', 'yeniyol'] as const) {
    assert.ok(
      PARTY_LOGO_SPECS[id].imageUrls.some((u) => u.includes('upload.wikimedia.org')),
      `Party ${id} must have official Wikimedia logo URL`
    );
  }
  assert.equal(TUR_IDEOLOGY_BLOCS.length, 5);
  assert.equal(PROPAGANDA_OPERATIONS.length, 5);

  const turCat = getCountryLegalCatalog(tur);
  assert.equal(turCat.exclusiveLaws.length, 15);
  for (const bloc of TUR_IDEOLOGY_BLOCS) {
    const count = turCat.exclusiveLaws.filter((l) => l.exclusiveBlocId === bloc.id).length;
    assert.equal(count, 3, `Bloc ${bloc.id} must have exactly 3 exclusive laws`);
  }

  // 2. Wire EconomyStore + LegislationStore + IdeologyStore
  const econ = new EconomyStore(tur);
  const legs = new LegislationStore(tur, econ, false);
  const ideos = new IdeologyStore(tur, econ, legs, false);

  assert.equal(ideos.getSnapshot().rulingBlocId, 'akp');
  assert.equal(econ.getSnapshot().stability, 72);

  // While AK Parti rules, AK Parti exclusive law works, CHP exclusive law is locked!
  const akpLawRes = legs.enactLaw('law_excl_akp_defense_fund'); // 75 PP
  assert.equal(akpLawRes.ok, true);
  assert.equal(legs.getSnapshot().activeLaws['law_excl_akp_defense_fund'], true);

  const lockedChpRes = legs.enactLaw('law_excl_chp_science_edu');
  assert.equal(lockedChpRes.ok, false);
  assert.equal(lockedChpRes.reason, 'locked-by-ideology');
  assert.equal(lockedChpRes.requiredBlocId, 'chp');

  // 3. Select CHP as target ideology -> cannot shift power before 45% support
  const selRes = ideos.selectTargetBloc('chp');
  assert.equal(selRes.ok, true);
  assert.equal(ideos.getSnapshot().targetBlocId, 'chp');
  assert.equal(ideos.getSnapshot().rulingBlocId, 'akp');

  const earlyShift = ideos.executePowerShift();
  assert.equal(earlyShift.ok, false);
  assert.equal(earlyShift.reason, 'insufficient-support');

  // Accumulate PP & Treasury to fund all 5 propaganda operations (total 270 PP + $580M)
  for (let d = 0; d < 220; d++) {
    econ.tickDay();
    ideos.tickDay();
  }
  assert.ok(econ.getSnapshot().politicalPower >= 450);

  const stabilityBeforeOps = econ.getSnapshot().stability;
  const chpBefore = ideos.getSnapshot().support.chp; // 24.5%
  for (const op of PROPAGANDA_OPERATIONS) {
    const opRes = ideos.runPropagandaOperation(op.id);
    assert.equal(opRes.ok, true, `Propaganda op ${op.id} must succeed`);
  }

  // Duplicate active operation must be rejected
  const dupRes = ideos.runPropagandaOperation('prop_tv_press');
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.reason, 'op-active');

  // Support rose by exact +21.0% (24.5 -> 45.5 >= 45%) and stability dropped temporarily during ops!
  const chpAfterOps = ideos.getSnapshot().support.chp;
  assert.ok(chpAfterOps >= POWER_SHIFT_SUPPORT_THRESHOLD, `Expected >=45%, got ${chpAfterOps}`);
  assert.equal(Math.round((chpAfterOps - chpBefore) * 10) / 10, 21.0);
  assert.ok(econ.getSnapshot().stability < stabilityBeforeOps - 12);

  // Advance 25 days so propaganda temp side effects expire and PP recovers >= 150
  for (let d = 0; d < 25; d++) {
    econ.tickDay();
    ideos.tickDay();
  }
  assert.equal(ideos.getSnapshot().activeOperations.length, 0);

  // 4. Execute Early Election / Power Shift -> CHP takes power!
  const ppBeforeShift = econ.getSnapshot().politicalPower;
  const shiftRes = ideos.executePowerShift();
  assert.equal(shiftRes.ok, true);
  assert.equal(shiftRes.newRulingPartyName, 'CHP');
  assert.equal(ideos.getSnapshot().rulingBlocId, 'chp');
  assert.equal(ideos.getSnapshot().turbulenceDaysRemaining, TRANSITION_TURBULENCE_DAYS);
  assert.equal(Math.round(ppBeforeShift - econ.getSnapshot().politicalPower), POWER_SHIFT_PP_COST);

  // Stability suffers immediate -18% Transition Turbulence + CHP ideology delta
  const stabilityInCrisis = econ.getSnapshot().stability;
  assert.ok(stabilityInCrisis <= 46, `Expected crisis stability <= 46, got ${stabilityInCrisis}`);

  // TBMM seats dynamically updated: CHP is now ruling with >= 301 majority!
  const liveChpSeat = ideos.getSnapshot().liveParliament.parties.find((p) => p.id === 'chp')!;
  assert.equal(liveChpSeat.role, 'ruling');
  assert.ok(liveChpSeat.seats >= 301, `CHP must command TBMM majority (got ${liveChpSeat.seats})`);
  assert.equal(legs.getSnapshot().rulingBlocId, 'chp');
  assert.ok(legs.getSnapshot().effectiveRulingSeats >= 301);

  // CHP exclusive law is now UNLOCKED, AK Parti's other law is LOCKED, AND CHP can REPEAL AK Parti's enacted law!
  for (let d = 0; d < 60; d++) {
    econ.tickDay();
    ideos.tickDay();
  }
  // 45-day Transition Turbulence must have fully expired -> stability recovered by +18!
  assert.equal(ideos.getSnapshot().turbulenceDaysRemaining, 0);
  assert.equal(econ.getSnapshot().stability, stabilityInCrisis + 18);

  const chpLawRes = legs.enactLaw('law_excl_chp_science_edu');
  assert.equal(chpLawRes.ok, true);
  assert.equal(legs.getSnapshot().activeLaws['law_excl_chp_science_edu'], true);

  const akpLockedNow = legs.enactLaw('law_excl_akp_mega_infra');
  assert.equal(akpLockedNow.ok, false);
  assert.equal(akpLockedNow.reason, 'locked-by-ideology');

  const repealOldAkpLaw = legs.repealLaw('law_excl_akp_defense_fund');
  assert.equal(repealOldAkpLaw.ok, true, 'New ruling party must be able to repeal former party exclusive law');
  assert.equal(legs.getSnapshot().activeLaws['law_excl_akp_defense_fund'], false);

  // 5. Verify Yeni Yol privatization law grants +$800M instant Treasury bonus once
  legs.setRulingContext('liberal', ideos.getSnapshot().liveParliament);
  const cashBeforePriv = econ.getSnapshot().treasury;
  const privRes = legs.enactLaw('law_excl_lib_privatization');
  assert.equal(privRes.ok, true);
  assert.equal(privRes.instantTreasuryGranted, 800);
  assert.equal(econ.getSnapshot().treasury, cashBeforePriv + 800);
});

test('economyData & EconomyStore enforce 2026 macro numbers, coastal shipyards, geographic resource locks, and diplomatic global trade', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };

  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const irn = payload.countries.find((c) => c.id === 'IRN')!;
  const sau = payload.countries.find((c) => c.id === 'SAU')!;
  const kaz = payload.countries.find((c) => c.id === 'KAZ')!;

  // 1. Exact 2026 Turkey Macroeconomic Baselines
  const turMacro = getCountryMacroBaseline(tur);
  assert.equal(turMacro.nominalGdpBillions, 1520);
  assert.equal(turMacro.worldGdpRank, 17);
  assert.equal(turMacro.gdpPerCapitaUsd, 17650);
  assert.equal(turMacro.growthRatePct, 3.4);
  assert.equal(turMacro.inflationPct, 21.5);
  assert.equal(turMacro.unemploymentPct, 8.6);
  assert.equal(turMacro.exportsBillions, 278);
  assert.equal(turMacro.importsBillions, 342);
  assert.equal(turMacro.currentAccountBillions, -24);
  assert.equal(turMacro.centralBankReservesBillions, 168);
  assert.equal(turMacro.publicDebtToGdpPct, 29.5);

  // 2. Geographic Realism Locks across Turkey, Iran, Kazakhstan, Saudi Arabia
  const turEndow = getCountryGeoEndowments(tur);
  assert.equal(turEndow.find((e) => e.id === 'rare_earth')?.available, true);
  assert.equal(turEndow.find((e) => e.id === 'uranium')?.available, false);

  const irnEndow = getCountryGeoEndowments(irn);
  assert.equal(irnEndow.find((e) => e.id === 'uranium')?.available, true);
  assert.equal(irnEndow.find((e) => e.id === 'rare_earth')?.available, false);

  const kazEndow = getCountryGeoEndowments(kaz);
  assert.equal(kazEndow.find((e) => e.id === 'uranium')?.available, true);
  assert.equal(kazEndow.find((e) => e.id === 'rare_earth')?.available, false);

  const sauEndow = getCountryGeoEndowments(sau);
  assert.equal(sauEndow.find((e) => e.id === 'oil')?.available, true);
  assert.equal(sauEndow.find((e) => e.id === 'timber')?.available, false);

  // 3. Coastal Shipyard Rule, Resource Stockpile Deduction & Live GDP Growth on Completion
  const econ = new EconomyStore(tur);
  const initSnap = econ.getSnapshot();
  const initMgmt = econ.getManagementSnapshot();
  assert.equal(initMgmt.macro.nominalGdpBillions, 1520);

  // Inland Ankara cannot build a shipyard
  const badShipyard = econ.queueIndustrialConstruction('shipyard', 'tr_ank');
  assert.equal(badShipyard.ok, false);
  assert.equal(badShipyard.reason, 'not-coastal');

  // Coastal Istanbul CAN build a shipyard -> deducts treasury & concrete/steel/timber immediately
  const concreteBefore = initSnap.resources.find((r) => r.id === 'concrete')!.stockpile;
  const goodShipyard = econ.queueIndustrialConstruction('shipyard', 'tr_ist');
  assert.equal(goodShipyard.ok, true);
  assert.equal(econ.getManagementSnapshot().constructionQueue.length, 1);
  assert.equal(econ.getSnapshot().treasury, initSnap.treasury - 110);
  assert.equal(
    econ.getSnapshot().resources.find((r) => r.id === 'concrete')!.stockpile,
    concreteBefore - 65
  );

  // Turkey cannot build Uranium extraction facility, CAN build Bor/NTE facility
  const lockedUranium = econ.queueResourceFacility('uranium');
  assert.equal(lockedUranium.ok, false);
  assert.equal(lockedUranium.reason, 'not-in-territory');

  const borFacility = econ.queueResourceFacility('rare_earth');
  assert.equal(borFacility.ok, true);
  assert.equal(econ.getManagementSnapshot().constructionQueue.length, 2);

  // Advance 25 days -> both Istanbul Shipyard and Bor facility complete, boosting GDP & output!
  const borOutputBefore = econ.getSnapshot().resources.find((r) => r.id === 'rare_earth')!.dailyOutput;
  for (let d = 0; d < 25; d++) {
    econ.tickDay();
  }
  const afterBuildSnap = econ.getSnapshot();
  const afterBuildMgmt = econ.getManagementSnapshot();
  assert.equal(afterBuildMgmt.constructionQueue.length, 0);
  assert.equal(afterBuildSnap.shipyards, initSnap.shipyards + 1);
  assert.equal(
    afterBuildMgmt.geoBalances.find((b) => b.endowment.id === 'rare_earth')!.facilityLevel,
    1
  );
  assert.equal(
    afterBuildSnap.resources.find((r) => r.id === 'rare_earth')!.dailyOutput,
    borOutputBefore + 22
  );
  assert.ok(
    afterBuildMgmt.macro.nominalGdpBillions > 1520,
    'Completed shipyard and Bor facility must grow Nominal GDP'
  );

  // 4. Tax Policy Switching updates dailyTreasuryDelta & Stability immediately
  const dailyBeforeTax = econ.getSnapshot().dailyTreasuryDelta;
  const stabBeforeTax = econ.getSnapshot().stability;
  econ.setTaxPolicy('high');
  assert.ok(econ.getSnapshot().dailyTreasuryDelta > dailyBeforeTax);
  assert.equal(econ.getSnapshot().stability, stabBeforeTax - 6);
  econ.setTaxPolicy('balanced');

  // 5. Global Resource Market: Auto-Export Forex & Diplomatic Import Restrictions
  const dailyBeforeExport = econ.getSnapshot().dailyTreasuryDelta;
  const exportsBefore = econ.getManagementSnapshot().macro.exportsBillions;
  econ.toggleAutoExport();
  assert.ok(econ.getManagementSnapshot().dailyExportRevenue > 0);
  assert.ok(econ.getSnapshot().dailyTreasuryDelta > dailyBeforeExport);
  assert.ok(econ.getManagementSnapshot().macro.exportsBillions > exportsBefore);

  // Importing Oil from hostile Israel (ISR) must be blocked; importing Uranium from ally Kazakhstan (KAZ) must succeed
  const oilSuppliers = getTradeSuppliersForResource(tur, 'oil');
  const isrSupplier = oilSuppliers.find((s) => s.partner.countryId === 'ISR');
  assert.ok(isrSupplier && isrSupplier.blocked === true);

  const blockedImport = econ.addImportContract('oil', 'ISR', 15);
  assert.equal(blockedImport.ok, false);
  assert.equal(blockedImport.reason, 'supplier-blocked');

  const uraniumImport = econ.addImportContract('uranium', 'KAZ', 15);
  assert.equal(uraniumImport.ok, true);
  const uraniumBal = econ
    .getManagementSnapshot()
    .geoBalances.find((b) => b.endowment.id === 'uranium')!;
  assert.equal(uraniumBal.importedUnits, 15);
  assert.ok(uraniumBal.netBalance >= 0, 'Importing 15/day uranium must cover Turkey domestic uranium need');
});

test('5-slider taxes, Admin-1 map construction rules, 8-resource supply chain, trade agreements, and auto-import/export disruption alerts', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };
  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const econ = new EconomyStore(tur);

  // 1. 5-Slider Tax System & Live Fiscal Preview
  const zeroImpact = computeTaxImpact(DEFAULT_TAX_RATES, 30);
  assert.equal(zeroImpact.treasuryPctDelta, 0);
  assert.equal(zeroImpact.stabilityDelta, 0);
  assert.equal(zeroImpact.constructionSpeedPctDelta, 0);
  assert.equal(zeroImpact.inflationDelta, 0);
  assert.equal(zeroImpact.growthPctDelta, 0);
  assert.equal(zeroImpact.tradeRelationDelta, 0);

  const baseSnap = econ.getSnapshot();
  const baseMgmt = econ.getManagementSnapshot();

  // Raising all 5 taxes hikes daily treasury & inflation while hurting stability, build speed, growth, and trade relations
  econ.applyTaxRates({
    income: 35,
    corporate: 36,
    vat: 32,
    tariffs: 28,
    wealth: 38,
  });
  const highTaxSnap = econ.getSnapshot();
  const highTaxMgmt = econ.getManagementSnapshot();
  assert.ok(highTaxSnap.dailyTreasuryDelta > baseSnap.dailyTreasuryDelta);
  assert.ok(highTaxSnap.stability < baseSnap.stability);
  assert.ok(highTaxSnap.constructionSpeedPct < baseSnap.constructionSpeedPct);
  assert.ok(highTaxMgmt.macro.inflationPct > baseMgmt.macro.inflationPct);
  assert.ok(highTaxMgmt.macro.growthRatePct < baseMgmt.macro.growthRatePct);
  assert.ok(highTaxMgmt.taxImpact.tradeRelationDelta < 0);

  // Lowering Corporate Tax speeds up industrial construction speed immediately
  econ.applyTaxRates({ ...DEFAULT_TAX_RATES, corporate: 8 });
  assert.ok(
    econ.getSnapshot().constructionSpeedPct > baseSnap.constructionSpeedPct,
    'Lower corporate tax must speed up industrial construction'
  );
  econ.applyTaxRates({ ...DEFAULT_TAX_RATES });

  // 2. Interactive Map Admin-1 Province Construction Rules (Turkey 81 provinces)
  const turEndowments = getCountrySupplyEndowments(tur);
  assert.equal(turEndowments.length, 8);

  // Shipyard strictly blocked in inland Ankara with exact Turkish error
  const ankaraShipyard = econ.queueMapConstruction('shipyard', {
    id: 'TR-06',
    name: 'Ankara',
    lon: 32.85,
    lat: 39.93,
    countryIso3: 'TUR',
  });
  assert.equal(ankaraShipyard.ok, false);
  assert.equal(ankaraShipyard.reason, 'not-coastal');
  assert.equal(ankaraShipyard.detail, 'Tersane yalnızca kıyı şehirlerine inşa edilebilir');

  // Shipyard allowed in coastal Istanbul -> records map coordinates & increments shipyards upon completion
  const shipyardsBefore = econ.getSnapshot().shipyards;
  const istShipyard = econ.queueMapConstruction('shipyard', {
    id: 'TR-34',
    name: 'İstanbul',
    lon: 28.98,
    lat: 41.01,
    countryIso3: 'TUR',
  });
  assert.equal(istShipyard.ok, true);
  const queuedShip = econ.getManagementSnapshot().constructionQueue[0];
  assert.equal(queuedShip.lon, 28.98);
  assert.equal(queuedShip.lat, 41.01);
  assert.equal(queuedShip.provinceName, 'İstanbul');

  // Geographic deposit locks per province: Bor in Eskişehir OK, Bor in Ankara blocked; Oil in Batman OK, Oil in Konya blocked; Timber in Kastamonu OK; Uranium blocked everywhere in TR
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Eskişehir', 'rare_earth', 3, turEndowments).eligible,
    true
  );
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Ankara', 'rare_earth', 5, turEndowments).eligible,
    false
  );
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Batman', 'oil', 2, turEndowments).eligible,
    true
  );
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Konya', 'oil', 3, turEndowments).eligible,
    false
  );
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Kastamonu', 'timber', 1, turEndowments).eligible,
    true
  );
  assert.equal(
    evaluateMapBuildEligibility(tur, 'Ankara', 'uranium', 2, turEndowments).eligible,
    false
  );

  const eskBor = econ.queueMapConstruction('rare_earth', {
    id: 'TR-26',
    name: 'Eskişehir',
    lon: 30.52,
    lat: 39.78,
    countryIso3: 'TUR',
  });
  assert.equal(eskBor.ok, true);

  for (let d = 0; d < 35; d++) {
    econ.tickDay();
  }
  assert.equal(econ.getSnapshot().shipyards, shipyardsBefore + 1);
  assert.equal(
    econ.getManagementSnapshot().supplyBalances.find((b) => b.endowment.id === 'rare_earth')!
      .facilityLevel,
    1
  );

  // 3. 8-Resource Supply Chain & Trade Agreements
  const supplyIds = econ.getManagementSnapshot().supplyBalances.map((b) => b.endowment.id);
  assert.deepEqual(supplyIds, [
    'oil',
    'natural_gas',
    'steel',
    'uranium',
    'rare_earth',
    'chrome',
    'timber',
    'concrete',
  ]);

  // Sign agreement with Iraq succeeds; hostile Israel blocked
  const irqSign = econ.signTradeAgreement('IRQ');
  assert.equal(irqSign.ok, true);
  assert.ok(econ.getManagementSnapshot().activeAgreementIds.includes('IRQ'));

  const isrSign = econ.signTradeAgreement('ISR');
  assert.equal(isrSign.ok, false);
  assert.equal(isrSign.reason, 'supplier-blocked');

  // 4. Auto-Import, Per-Resource Auto-Export & Red Disruption Alert
  // Binding Auto-Import to Russia BEFORE signing agreement fails with 'no-trade-agreement'
  const noAgreeBind = econ.bindAutoImport('oil', 'RUS');
  assert.equal(noAgreeBind.ok, false);
  assert.equal(noAgreeBind.reason, 'no-trade-agreement');

  // Binding Oil Auto-Import to Azerbaijan (active agreement) automatically covers full Oil deficit!
  const dailyBeforeAutoImp = econ.getSnapshot().dailyTreasuryDelta;
  const azeOilBind = econ.bindAutoImport('oil', 'AZE');
  assert.equal(azeOilBind.ok, true);
  const oilAfterBind = econ
    .getManagementSnapshot()
    .supplyBalances.find((b) => b.endowment.id === 'oil')!;
  assert.ok(oilAfterBind.autoImportedUnits > 0, 'Auto-Import must buy exact daily oil deficit');
  assert.equal(oilAfterBind.netBalance, 0, 'Auto-Import must cover oil deficit down to 0');
  assert.ok(econ.getSnapshot().dailyTreasuryDelta < dailyBeforeAutoImp);

  // Per-resource Auto-Export for Bor (rare_earth) sells surplus & boosts daily Treasury delta
  const dailyBeforeBorExp = econ.getSnapshot().dailyTreasuryDelta;
  econ.toggleResourceAutoExport('rare_earth');
  const borAfterExp = econ
    .getManagementSnapshot()
    .supplyBalances.find((b) => b.endowment.id === 'rare_earth')!;
  assert.equal(borAfterExp.autoExportEnabled, true);
  assert.ok(borAfterExp.exportedUnits > 0);
  assert.ok(econ.getSnapshot().dailyTreasuryDelta > dailyBeforeBorExp);

  // Partner war/embargo disruption immediately halts Auto-Import and fires Red Alert with alternatives
  econ.triggerPartnerDisruption('AZE');
  const afterDisruptMgmt = econ.getManagementSnapshot();
  const oilAfterDisrupt = afterDisruptMgmt.supplyBalances.find((b) => b.endowment.id === 'oil')!;
  assert.equal(oilAfterDisrupt.autoImportedUnits, 0);
  assert.equal(oilAfterDisrupt.autoImportBinding?.active, false);
  assert.equal(afterDisruptMgmt.tradeAlerts.length, 1);
  assert.equal(afterDisruptMgmt.tradeAlerts[0].brokenPartnerId, 'AZE');
  assert.equal(afterDisruptMgmt.tradeAlerts[0].resourceId, 'oil');
  assert.ok(
    afterDisruptMgmt.tradeAlerts[0].alternatives.some((a) => a.countryId === 'IRQ'),
    'Disruption alert must suggest eligible alternative supplier (Iraq)'
  );

  // Re-binding oil Auto-Import to Iraq (already has active agreement) resolves alert & restores supply!
  const rebindIrq = econ.bindAutoImport('oil', 'IRQ');
  assert.equal(rebindIrq.ok, true);
  assert.equal(econ.getManagementSnapshot().tradeAlerts.length, 0);
  assert.equal(
    econ.getManagementSnapshot().supplyBalances.find((b) => b.endowment.id === 'oil')!.netBalance,
    0
  );
});

test('dynamic electricity grid (MW/GW), power plant geography, 3 non-domestic high-tech imports, and basic consumer needs presidential crises', () => {
  const countriesPath = path.resolve(process.cwd(), 'public/live-data/countries.json');
  const payload = JSON.parse(fs.readFileSync(countriesPath, 'utf8')) as {
    countries: Array<import('../types/game').CountryData>;
  };
  const tur = payload.countries.find((c) => c.id === 'TUR')!;
  const econ = new EconomyStore(tur);
  const ideology = new IdeologyStore(tur);
  econ.setPresidentialCrisisListener((deltaPct) => {
    ideology.applyPresidentialCrisisShock(deltaPct);
  });

  // 1. Dynamic Electricity Grid: Day-1 Turkey healthy (+2.7 GW margin); 2 new military factories (+3.6 GW) trigger Blackout!
  const initMgmt = econ.getManagementSnapshot();
  assert.equal(initMgmt.powerGrid.blackoutActive, false);
  assert.ok(initMgmt.powerGrid.totalCapacityMW > initMgmt.powerGrid.totalDemandMW);
  assert.equal(initMgmt.powerGrid.netMW, initMgmt.powerGrid.totalCapacityMW - initMgmt.powerGrid.totalDemandMW);

  const demandBefore = initMgmt.powerGrid.totalDemandMW;
  const speedBefore = econ.getSnapshot().constructionSpeedPct;

  assert.equal(econ.queueIndustrialConstruction('military', 'tr_ist').ok, true);
  assert.equal(econ.queueIndustrialConstruction('military', 'tr_ank').ok, true);
  for (let d = 0; d < 25; d++) {
    econ.tickDay();
  }

  const blackoutMgmt = econ.getManagementSnapshot();
  assert.ok(blackoutMgmt.powerGrid.totalDemandMW > demandBefore, 'New factories must raise real-time electricity demand');
  assert.equal(blackoutMgmt.powerGrid.blackoutActive, true, 'Exceeding grid capacity must trigger Blackout');
  assert.ok(
    blackoutMgmt.powerGrid.factorySpeedPenaltyPct <= -20 &&
      blackoutMgmt.powerGrid.factorySpeedPenaltyPct >= -60,
    'Blackout must apply -20%..-60% factory speed penalty'
  );
  assert.ok(econ.getSnapshot().constructionSpeedPct < speedBefore, 'Blackout must slow construction speed');
  assert.ok(blackoutMgmt.powerGrid.dailyStabilityLoss < 0, 'Blackout must erode daily stability');

  // Binding cross-border Electricity Auto-Import from Azerbaijan (active agreement) immediately resolves Blackout!
  const bindPower = econ.bindExtendedAutoImport('electricity', 'AZE');
  assert.equal(bindPower.ok, true);
  assert.equal(econ.getManagementSnapshot().powerGrid.blackoutActive, false);

  // Unbinding power and building a Gas Power Plant also restores domestic capacity!
  econ.toggleExtendedAutoImport('electricity', false);
  assert.equal(econ.getManagementSnapshot().powerGrid.blackoutActive, true);
  const capBeforePlant = econ.getManagementSnapshot().powerGrid.domesticCapacityMW;
  const gasPlantRes = econ.queuePowerPlant('power_gas');
  assert.equal(gasPlantRes.ok, true);
  for (let d = 0; d < 35; d++) {
    econ.tickDay();
  }
  assert.ok(
    econ.getManagementSnapshot().powerGrid.domesticCapacityMW > capBeforePlant,
    'Completed power plant must increase domestic GW capacity'
  );
  assert.equal(econ.getManagementSnapshot().powerGrid.blackoutActive, false);

  // 2. Power Plant Map Geography Rules (HES river/mountain basins & Nuclear coastal cooling water)
  const turEndowments = getCountrySupplyEndowments(tur);
  assert.equal(evaluateMapBuildEligibility(tur, 'Elazığ', 'power_hydro', 2, turEndowments).eligible, true);
  assert.equal(evaluateMapBuildEligibility(tur, 'Artvin', 'power_hydro', 1, turEndowments).eligible, true);
  const konyaHydro = evaluateMapBuildEligibility(tur, 'Konya', 'power_hydro', 2, turEndowments);
  assert.equal(konyaHydro.eligible, false);
  assert.equal(konyaHydro.reason, 'HES yalnızca nehir ve dağlık havzalara kurulabilir');

  assert.equal(evaluateMapBuildEligibility(tur, 'Mersin', 'power_nuclear', 2, turEndowments).eligible, true);
  assert.equal(evaluateMapBuildEligibility(tur, 'Sinop', 'power_nuclear', 1, turEndowments).eligible, true);
  const ankaraNuclear = evaluateMapBuildEligibility(tur, 'Ankara', 'power_nuclear', 3, turEndowments);
  assert.equal(ankaraNuclear.eligible, false);
  assert.equal(ankaraNuclear.reason, 'Nükleer santral soğutma suyu için kıyı illerine kurulabilir');

  // 3. Non-Domestic High-Tech Imports: Microchips (0 domestic), Precision CNC (-40% build speed), Medical Biotech
  const econTech = new EconomyStore(tur);
  const initChip = econTech.getManagementSnapshot().extendedBalances.find((b) => b.def.id === 'microchips')!;
  assert.equal(initChip.domesticOutput, 0, 'Turkey must start with 0 domestic microchip production');
  assert.equal(initChip.domesticUnlocked, false);

  // Draining microchips triggers defense bottleneck (-25% military output, -20% tech speed)
  const milOutHealthy = econTech.getSnapshot().dailyMilitaryOutput;
  econTech.drainExtendedStockpile('microchips');
  const chipCrisis = econTech.getManagementSnapshot();
  assert.equal(chipCrisis.supplyCrises.defenseBottleneckActive, true);
  assert.ok(chipCrisis.supplyCrises.militaryOutputPenaltyPct <= -25);
  assert.ok(chipCrisis.supplyCrises.techSpeedPenaltyPct <= -20);
  assert.ok(econTech.getSnapshot().dailyMilitaryOutput < milOutHealthy);

  // Signing trade agreement with Taiwan (TWN) and binding Auto-Import resolves microchip deficit!
  assert.equal(econTech.signTradeAgreement('TWN').ok, true);
  assert.equal(econTech.bindExtendedAutoImport('microchips', 'TWN').ok, true);
  const chipResolved = econTech.getManagementSnapshot().extendedBalances.find((b) => b.def.id === 'microchips')!;
  assert.equal(chipResolved.netBalance, 0);
  assert.equal(econTech.getManagementSnapshot().supplyCrises.defenseBottleneckActive, false);

  // Unlocking domestic microchip fab via tech/projects opens domestic output (14/g)
  econTech.unlockDomesticMicrochips();
  const chipUnlocked = econTech.getManagementSnapshot().extendedBalances.find((b) => b.def.id === 'microchips')!;
  assert.equal(chipUnlocked.domesticUnlocked, true);
  assert.equal(chipUnlocked.domesticOutput, 14);

  // Precision Machinery (CNC) shortage slows factory construction by -40%
  econTech.drainExtendedStockpile('precision_machinery');
  assert.equal(econTech.getManagementSnapshot().supplyCrises.constructionSpeedPenaltyPct, -40);

  // Medical Biotech shortage drops health quality & population growth
  const healthBefore = econTech.getManagementSnapshot().healthQualityPct;
  const popGrowthBefore = econTech.getManagementSnapshot().populationGrowthRatePct;
  econTech.drainExtendedStockpile('medical_biotech');
  assert.ok(econTech.getManagementSnapshot().healthQualityPct < healthBefore);
  assert.ok(econTech.getManagementSnapshot().populationGrowthRatePct < popGrowthBefore);

  // 4. Basic Consumer Needs (Food, Textiles, Medicine) -> Presidential Crisis (Inflation, Pop Drop, Stability, Ruling Party Erosion)
  const econNeeds = new EconomyStore(tur);
  const ideoNeeds = new IdeologyStore(tur);
  econNeeds.setPresidentialCrisisListener((deltaPct) => {
    ideoNeeds.applyPresidentialCrisisShock(deltaPct);
  });

  const inflationBefore = econNeeds.getManagementSnapshot().macro.inflationPct;
  const stabBefore = econNeeds.getSnapshot().stability;
  const initIdeoSnap = ideoNeeds.getSnapshot();
  const rulingBefore = initIdeoSnap.support[initIdeoSnap.rulingBlocId];

  // Trigger severe food supply shock & empty stockpile
  econNeeds.setSupplyShock('food', 0.25);
  econNeeds.drainExtendedStockpile('food');
  const foodCrisisMgmt = econNeeds.getManagementSnapshot();
  assert.ok(foodCrisisMgmt.macro.inflationPct >= inflationBefore + 14, 'Food crisis must spike inflation');
  assert.ok(foodCrisisMgmt.populationGrowthRatePct < 0, 'Food crisis must turn population growth negative');
  assert.ok(foodCrisisMgmt.supplyCrises.dailyStabilityDrain <= -0.5);

  // Advance 5 days -> Stability drops AND ruling party support erodes directly in IdeologyStore!
  for (let d = 0; d < 5; d++) {
    econNeeds.tickDay();
  }
  assert.ok(econNeeds.getSnapshot().stability < stabBefore, 'Food crisis must erode daily stability');
  const afterIdeoSnap = ideoNeeds.getSnapshot();
  assert.ok(
    afterIdeoSnap.support[afterIdeoSnap.rulingBlocId] < rulingBefore,
    'Food crisis must erode the President ruling party public support'
  );

  // Textiles & Medicine shortages drop worker productivity and activate strike risk
  econNeeds.setSupplyShock('textiles', 0.25);
  econNeeds.drainExtendedStockpile('textiles');
  const textileCrisis = econNeeds.getManagementSnapshot();
  assert.equal(textileCrisis.supplyCrises.strikeRiskActive, true);
  assert.ok(textileCrisis.workerProductivityPct < 90);

  // Building a Food Processing Plant increases domestic food output upon completion
  const foodOutBefore = econNeeds.getManagementSnapshot().extendedBalances.find((b) => b.def.id === 'food')!.domesticOutput;
  assert.equal(econNeeds.queueConsumerFactory('factory_food').ok, true);
  for (let d = 0; d < 25; d++) {
    econNeeds.tickDay();
  }
  const foodOutAfter = econNeeds.getManagementSnapshot().extendedBalances.find((b) => b.def.id === 'food')!.domesticOutput;
  assert.ok(foodOutAfter > foodOutBefore, 'Completed food factory must increase domestic food output');
});



