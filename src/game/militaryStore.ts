import type { CountryData } from '../types/game';
import type {
  DiplomacyStore,
  OccupiedProvinceRecord,
  PeaceTreatyTerms,
} from './diplomacyStore';
import type { EconomyStore } from './economyStore';
import {
  computeBrigadeStats,
  computeNeighborFlashpoints,
  computeTransitDays,
  createInitialBrigadesForCountry,
  FORCE_BRANCH_BY_ID,
  getCountryDeploymentBases,
  getTerrainDefenseBonusPct,
  MILITARY_UNIT_BY_ID,
  type ActiveBattle,
  type AirMissionOrder,
  type BrigadeEntity,
  type CombatReport,
  type DeploymentBase,
  type EnemyNavalFleet,
  type ForceBranchId,
  type MilitaryUnitId,
  type NeighborFlashpoint,
  type TrainingJob,
  type UnitStackItem,
  type WarState,
} from './militaryData';
import {
  findNearestSeaZone,
  isWaterLonLat,
  resolveOffshoreSeaAnchor,
  routeCrossesOpenSea,
} from './seaZones';
import { isLandlockedCountry } from './worldCountryCatalog';

export interface MilitaryActionResult {
  ok: boolean;
  reason?: string;
  brigadeId?: string;
  battleId?: string;
}

export interface MilitarySnapshot {
  countryId: string;
  countryName: string;
  isLandlocked: boolean;
  shipyardCount: number;
  currentDay: number;
  bases: DeploymentBase[];
  brigades: BrigadeEntity[];
  enemyFleets: EnemyNavalFleet[];
  occupiedProvinces: OccupiedProvinceRecord[];
  trainingQueue: TrainingJob[];
  wars: WarState[];
  battles: ActiveBattle[];
  reports: CombatReport[];
  flashpoints: NeighborFlashpoint[];
  totalBattalions: number;
  totalCombatPower: number;
  totalAirSupportPower: number;
  totalAirDefensePower: number;
  ballisticMissileBatteries: number;
  readyMissileBatteries: number;
}

const DEFAULT_FALLBACK_TURKEY: CountryData = {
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
  treasury: 1439,
  techPoints: 14.5,
  stability: 72,
  color: '#a8331c',
  labelPoint: [35.1, 39.1],
};

function mergeUnitStacks(a: UnitStackItem[], b: UnitStackItem[]): UnitStackItem[] {
  const map = new Map<MilitaryUnitId, number>();
  for (const item of a) {
    map.set(item.unitId, (map.get(item.unitId) ?? 0) + item.count);
  }
  for (const item of b) {
    map.set(item.unitId, (map.get(item.unitId) ?? 0) + item.count);
  }
  return Array.from(map.entries())
    .filter(([, count]) => count > 0)
    .map(([unitId, count]) => ({ unitId, count }));
}

export class MilitaryStore {
  private country: CountryData;
  private allCountries: CountryData[] = [];
  private economyStore: EconomyStore | null;
  private diplomacyStore: DiplomacyStore | null = null;
  private currentDay = 1;
  private bases: DeploymentBase[] = [];
  private brigades: BrigadeEntity[] = [];
  private enemyFleets: EnemyNavalFleet[] = [];
  private occupiedProvinces: OccupiedProvinceRecord[] = [];
  private trainingQueue: TrainingJob[] = [];
  private wars: WarState[] = [];
  private battles: ActiveBattle[] = [];
  private reports: CombatReport[] = [];
  private seq = 100;
  private snapshot!: MilitarySnapshot;
  private listeners = new Set<() => void>();

  constructor(
    initialCountry?: CountryData,
    economyStore?: EconomyStore,
    diplomacyStore?: DiplomacyStore
  ) {
    this.country = initialCountry ?? DEFAULT_FALLBACK_TURKEY;
    this.economyStore = economyStore ?? null;
    this.diplomacyStore = diplomacyStore ?? null;
    this.initForCountry(this.country, []);
  }

  setDiplomacyStore(store: DiplomacyStore | null) {
    this.diplomacyStore = store;
  }

  private initForCountry(country: CountryData, allCountries: CountryData[]) {
    this.country = country;
    this.allCountries = allCountries;
    this.currentDay = 1;
    this.bases = getCountryDeploymentBases(country);
    this.brigades = createInitialBrigadesForCountry(country);
    this.enemyFleets = [];
    this.occupiedProvinces = [];
    this.trainingQueue = [];
    this.wars = [];
    this.battles = [];
    this.reports = [
      {
        id: `rep_${this.seq++}`,
        day: 1,
        severity: 'info',
        title: `${country.name} Genelkurmay Hazırlık Raporu`,
        detail: `${this.brigades.length} aktif tugay, hava filosu ve donanma 2026 düzeninde konuşlandırıldı.`,
      },
    ];
    this.rebuildSnapshot();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): MilitarySnapshot => this.snapshot;

  private emit() {
    this.rebuildSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  private pushReport(
    severity: CombatReport['severity'],
    title: string,
    detail: string
  ) {
    this.reports = [
      {
        id: `rep_${this.seq++}`,
        day: this.currentDay,
        severity,
        title,
        detail,
      },
      ...this.reports,
    ].slice(0, 32);
  }

  private rebuildSnapshot() {
    let totalBattalions = 0;
    let totalCombatPower = 0;
    let totalAirSupportPower = 0;
    let totalAirDefensePower = 0;
    let ballisticMissileBatteries = 0;
    let readyMissileBatteries = 0;

    for (const b of this.brigades) {
      const stats = computeBrigadeStats(b);
      totalBattalions += stats.totalBattalions;
      totalCombatPower += stats.powerRating;
      totalAirSupportPower += stats.airSupportPower;
      totalAirDefensePower += stats.airDefensePower;
      if (stats.hasBallisticMissiles) {
        const count = b.units
          .filter((u) => MILITARY_UNIT_BY_ID[u.unitId]?.isBallisticMissile)
          .reduce((s, u) => s + u.count, 0);
        ballisticMissileBatteries += count;
        if (b.missileCooldownDays <= 0) {
          readyMissileBatteries += count;
        }
      }
    }

    const activeWarIds = new Set(this.wars.map((w) => w.enemyCountryId));
    const flashpoints = computeNeighborFlashpoints(
      this.country,
      this.allCountries,
      activeWarIds
    );
    const shipyardCount = this.economyStore
      ? this.economyStore.getSnapshot().shipyards
      : isLandlockedCountry(this.country.id)
        ? 0
        : 3;

    this.snapshot = {
      countryId: this.country.id,
      countryName: this.country.name,
      isLandlocked: isLandlockedCountry(this.country.id),
      shipyardCount,
      currentDay: this.currentDay,
      bases: this.bases.map((b) => ({ ...b })),
      brigades: this.brigades.map((b) => ({
        ...b,
        units: b.units.map((u) => ({ ...u })),
        movement: b.movement ? { ...b.movement } : null,
        airMission: b.airMission ? { ...b.airMission } : null,
      })),
      enemyFleets: this.enemyFleets.map((f) => ({ ...f })),
      occupiedProvinces: this.occupiedProvinces.map((p) => ({ ...p })),
      trainingQueue: this.trainingQueue.map((j) => ({ ...j, cost: { ...j.cost } })),
      wars: this.wars.map((w) => ({ ...w })),
      battles: this.battles.map((bt) => ({
        ...bt,
        attackerBrigadeIds: [...bt.attackerBrigadeIds],
      })),
      reports: this.reports.map((r) => ({ ...r })),
      flashpoints,
      totalBattalions,
      totalCombatPower,
      totalAirSupportPower,
      totalAirDefensePower,
      ballisticMissileBatteries,
      readyMissileBatteries,
    };
  }

  resetForCountry(country: CountryData, allCountries: CountryData[] = []) {
    this.initForCountry(country, allCountries);
    this.emit();
  }

  updateWorldCountries(allCountries: CountryData[]) {
    this.allCountries = allCountries;
    this.emit();
  }

  private nextBrigadeName(branch: ForceBranchId): string {
    const meta = FORCE_BRANCH_BY_ID[branch];
    const sameCount = this.brigades.filter((b) => b.branch === branch).length;
    return `${sameCount + 1}. ${meta.brigadePrefix}`;
  }

  queueUnitTraining(params: {
    unitId: MilitaryUnitId;
    provinceId: string;
    mode: 'attach' | 'new';
    targetBrigadeId?: string;
  }): MilitaryActionResult {
    const def = MILITARY_UNIT_BY_ID[params.unitId];
    if (!def) {
      return { ok: false, reason: 'Geçersiz askeri birim.' };
    }

    const landlocked = isLandlockedCountry(this.country.id);
    const shipyards = this.economyStore
      ? this.economyStore.getSnapshot().shipyards
      : landlocked
        ? 0
        : 2;

    if (def.navalOnly) {
      if (landlocked) {
        return {
          ok: false,
          reason: `${this.country.name} denize kıyısı olmayan bir ülkedir — Deniz Kuvvetleri üretimi kilitlidir.`,
        };
      }
      if (shipyards <= 0) {
        return {
          ok: false,
          reason: 'Deniz birimi üretmek için en az 1 aktif Tersane gereklidir.',
        };
      }
    }

    let base = this.bases.find((b) => b.id === params.provinceId) ?? this.bases[0];
    if (def.navalOnly && base && !base.coastal) {
      const coastalFallback = this.bases.find((b) => b.coastal);
      if (!coastalFallback) {
        return {
          ok: false,
          reason: 'Deniz kuvvetleri birimleri yalnızca kıyı illerindeki tersanelerde üretilebilir.',
        };
      }
      base = coastalFallback;
    }

    let targetBrigade: BrigadeEntity | undefined;
    if (params.mode === 'attach') {
      targetBrigade = this.brigades.find(
        (b) => b.id === params.targetBrigadeId && b.branch === def.branch
      );
      if (!targetBrigade) {
        return {
          ok: false,
          reason: 'Takviye eklenecek aynı kuvvet komutanlığına bağlı tugay seçilmedi.',
        };
      }
      base =
        this.bases.find((b) => b.id === targetBrigade!.provinceId) ?? {
          id: targetBrigade.provinceId,
          name: targetBrigade.provinceName,
          countryIso3: this.country.id,
          lon: targetBrigade.lon,
          lat: targetBrigade.lat,
          coastal: !landlocked,
          terrain: 'urban',
        };
    }

    const cost = {
      treasury: def.treasuryCost,
      manpower: def.manpowerCost,
      oil: def.oilCost,
      steel: def.steelCost,
    };

    if (this.economyStore) {
      const spendRes = this.economyStore.spendMilitaryProduction(cost);
      if (!spendRes.ok) {
        return { ok: false, reason: spendRes.reason };
      }
    }

    // Naval units deploy offshore on water adjacent to the coastal shipyard!
    const offshoreAnchor = def.navalOnly
      ? resolveOffshoreSeaAnchor(base.lon, base.lat, base.id)
      : null;

    const job: TrainingJob = {
      id: `trn_${this.seq++}`,
      unitId: def.id,
      unitName: def.shortName,
      branch: def.branch,
      provinceId: offshoreAnchor ? offshoreAnchor.seaZoneId : base.id,
      provinceName: offshoreAnchor ? offshoreAnchor.seaZoneName : base.name,
      lon: offshoreAnchor ? offshoreAnchor.lon : base.lon,
      lat: offshoreAnchor ? offshoreAnchor.lat : base.lat,
      mode: params.mode,
      targetBrigadeId: targetBrigade?.id,
      targetBrigadeName: targetBrigade?.name,
      totalDays: def.buildDays,
      progressDays: 0,
      cost,
    };

    this.trainingQueue = [...this.trainingQueue, job];
    this.pushReport(
      'info',
      `Üretim Başlatıldı: ${def.shortName}`,
      params.mode === 'attach' && targetBrigade
        ? `${targetBrigade.name} birliğine takviye (${def.buildDays} gün).`
        : offshoreAnchor
          ? `${base.name} tersanesinde kızağa kondu — ${offshoreAnchor.seaZoneName} sularına indirilecek (${def.buildDays} gün).`
          : `${base.name} üssünde yeni bağımsız birlik kuruluyor (${def.buildDays} gün).`
    );
    this.emit();
    return { ok: true };
  }

  cancelTrainingJob(jobId: string): boolean {
    const idx = this.trainingQueue.findIndex((j) => j.id === jobId);
    if (idx < 0) return false;
    const job = this.trainingQueue[idx];
    this.trainingQueue = this.trainingQueue.filter((j) => j.id !== jobId);

    if (this.economyStore) {
      this.economyStore.refundMilitaryProduction({
        treasury: Math.round(job.cost.treasury * 0.7),
        manpower: Math.round(job.cost.manpower * 0.8),
        oil: Math.round(job.cost.oil * 0.7),
        steel: Math.round(job.cost.steel * 0.7),
      });
    }
    this.emit();
    return true;
  }

  orderMoveBrigade(
    brigadeId: string,
    target: {
      provinceId?: string;
      provinceName: string;
      countryIso3: string;
      lon: number;
      lat: number;
      isWater?: boolean;
      seaZoneId?: string;
    }
  ): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade) return { ok: false, reason: 'Tugay bulunamadı.' };
    if (brigade.battleId) {
      return { ok: false, reason: 'Aktif muharebedeki birlik önce geri çekilmelidir.' };
    }

    const targetIsWater = target.isWater ?? isWaterLonLat(target.lon, target.lat);

    // STRICT DOMAIN ENFORCEMENT:
    // 1. Navy moves ONLY across sea/ocean zones and port approaches — NEVER inland!
    if (brigade.branch === 'navy') {
      if (!targetIsWater) {
        return {
          ok: false,
          reason:
            'Deniz Kuvvetleri yalnızca deniz/okyanus bölgelerine ve liman açıklarına hareket edebilir; kara içlerine giremez.',
        };
      }
      const seaZone = findNearestSeaZone(target.lon, target.lat);
      const stats = computeBrigadeStats(brigade);
      const totalDays = computeTransitDays(
        brigade.lon,
        brigade.lat,
        target.lon,
        target.lat,
        stats.speed
      );
      brigade.fortified = false;
      brigade.movement = {
        targetProvinceId: target.seaZoneId ?? seaZone.id,
        targetProvinceName: target.provinceName || seaZone.name,
        targetCountryIso3: 'SEA',
        startLon: brigade.lon,
        startLat: brigade.lat,
        targetLon: target.lon,
        targetLat: target.lat,
        totalDays,
        elapsedDays: 0,
        orderKind: 'naval_move',
      };
      this.pushReport(
        'info',
        `${brigade.name} Deniz İntikaline Çıktı`,
        `Hedef Deniz Sektörü: ${brigade.movement.targetProvinceName} (${totalDays} gün).`
      );
      this.emit();
      return { ok: true, brigadeId };
    }

    // Helper: check if a land target belongs to player, annexed territory, vassal, or military-access partner
    const effectiveLandOwner =
      this.diplomacyStore?.getProvinceOwner(target.provinceId ?? '', target.countryIso3) ??
      target.countryIso3;
    const isFriendlyOrAccessLand =
      effectiveLandOwner === this.country.id ||
      Boolean(this.diplomacyStore?.canTraverseCountry(effectiveLandOwner)) ||
      this.occupiedProvinces.some(
        (p) =>
          p.occupierIso3 === this.country.id &&
          ((target.provinceId && p.provinceId === target.provinceId) ||
            p.provinceName === target.provinceName)
      );
    const isAtWarWithTarget = this.wars.some((w) => w.enemyCountryId === effectiveLandOwner);

    // 2. Land & Air Defense move ONLY to land provinces (friendly/access in peace; enemy only if at war!)
    if (brigade.branch === 'land' || brigade.branch === 'air_defense') {
      if (targetIsWater) {
        return {
          ok: false,
          reason:
            'Kara birlikleri açık denizde konuşlanamaz — hedef olarak bir kara ilini seçin (deniz aşırı geçişte limandan otomatik gemiye binilir).',
        };
      }
      if (!isFriendlyOrAccessLand && !isAtWarWithTarget && this.diplomacyStore) {
        return {
          ok: false,
          reason: 'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin',
        };
      }
      if (isAtWarWithTarget && brigade.branch === 'land') {
        return this.orderAssault(brigadeId, effectiveLandOwner, {
          provinceId: target.provinceId,
          name: target.provinceName,
          lon: target.lon,
          lat: target.lat,
          isWater: false,
        });
      }
      const stats = computeBrigadeStats(brigade);
      const crossesSea = routeCrossesOpenSea(
        brigade.lon,
        brigade.lat,
        target.lon,
        target.lat
      );
      const totalDays =
        computeTransitDays(brigade.lon, brigade.lat, target.lon, target.lat, stats.speed) +
        (crossesSea ? 1 : 0);

      brigade.fortified = false;
      brigade.movement = {
        targetProvinceId: target.provinceId ?? `prov_${target.provinceName.toLowerCase()}`,
        targetProvinceName: target.provinceName,
        targetCountryIso3: effectiveLandOwner,
        startLon: brigade.lon,
        startLat: brigade.lat,
        targetLon: target.lon,
        targetLat: target.lat,
        totalDays,
        elapsedDays: 0,
        orderKind: 'move',
        embarkedSeaTransit: crossesSea,
      };
      this.pushReport(
        'info',
        crossesSea
          ? `${brigade.name} Limandan Deniz Aşırı İntikale Geçti`
          : `${brigade.name} İntikale Geçti`,
        crossesSea
          ? `Gemiye biniş tamamlandı → Hedef: ${target.provinceName} (${totalDays} gün).`
          : `Hedef: ${target.provinceName} — Tahmini intikal süresi ${totalDays} gün.`
      );
      this.emit();
      return { ok: true, brigadeId };
    }

    // 3. Air Force rapid airbase-to-airbase transfer (friendly/access airbases only!)
    if (targetIsWater) {
      return {
        ok: false,
        reason:
          'Hava filosu açık denize üs kuramaz — deniz üzerinde görev için "Hava Devriyesi / Saldırısı" emrini kullanın.',
      };
    }
    if (!isFriendlyOrAccessLand && this.diplomacyStore) {
      return {
        ok: false,
        reason: isAtWarWithTarget
          ? 'Hava filosu düşman toprağına üs kuramaz — düşman hedeflerini vurmak için Hava Saldırısı emrini kullanın.'
          : 'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin',
      };
    }

    brigade.fortified = false;
    brigade.airMission = null;
    brigade.movement = {
      targetProvinceId: target.provinceId ?? `airbase_${target.provinceName.toLowerCase()}`,
      targetProvinceName: `${target.provinceName} Hava Üssü`,
      targetCountryIso3: effectiveLandOwner,
      startLon: brigade.lon,
      startLat: brigade.lat,
      targetLon: target.lon,
      targetLat: target.lat,
      totalDays: 1,
      elapsedDays: 0,
      orderKind: 'air_transfer',
    };

    this.pushReport(
      'info',
      `${brigade.name} Hava Üssü Transferi`,
      `${target.provinceName} Hava Üssüne hızlı intikal (1 gün).`
    );
    this.emit();
    return { ok: true, brigadeId };
  }

  /**
   * Double-Click Smart Move / Attack Mode:
   * - Friendly / Vassal / Access territory -> free peacetime maneuver
   * - Warring enemy territory / fleet -> direct assault (or airstrike for Air Wings!)
   * - Peaceful foreign country -> blocked with exact warning ("Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin")
   */
  orderSmartMoveOrAttack(
    brigadeId: string,
    target: {
      provinceId?: string;
      provinceName: string;
      countryIso3: string;
      lon: number;
      lat: number;
      isWater?: boolean;
      seaZoneId?: string;
    }
  ): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade) return { ok: false, reason: 'Birlik bulunamadı.' };

    const targetIsWater = target.isWater ?? isWaterLonLat(target.lon, target.lat);

    if (brigade.branch === 'navy') {
      if (!targetIsWater) {
        const atWarCoast = this.wars.find(
          (w) => w.enemyCountryId === target.countryIso3 && w.enemyCoastal
        );
        if (atWarCoast) {
          return this.orderNavalBombardment(brigadeId, atWarCoast.enemyCountryId);
        }
        return {
          ok: false,
          reason:
            target.countryIso3 !== this.country.id &&
            !this.wars.some((w) => w.enemyCountryId === target.countryIso3)
              ? 'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin'
              : 'Deniz Kuvvetleri yalnızca açık deniz bölgelerinde hareket edebilir.',
        };
      }
      const enemyFleet = this.enemyFleets.find(
        (f) =>
          !f.destroyed &&
          (f.seaZoneId === target.seaZoneId ||
            Math.hypot(f.lon - target.lon, f.lat - target.lat) <= 4.8)
      );
      if (enemyFleet) {
        return this.orderAssault(brigadeId, enemyFleet.ownerCountryId, {
          name: enemyFleet.seaZoneName,
          lon: enemyFleet.lon,
          lat: enemyFleet.lat,
          isWater: true,
        });
      }
      return this.orderMoveBrigade(brigadeId, target);
    }

    if (brigade.branch === 'air') {
      if (targetIsWater) {
        const enemyFleet = this.enemyFleets.find(
          (f) =>
            !f.destroyed &&
            (f.seaZoneId === target.seaZoneId ||
              Math.hypot(f.lon - target.lon, f.lat - target.lat) <= 4.8)
        );
        return this.orderAirMission(brigadeId, enemyFleet ? 'airstrike' : 'patrol', {
          targetName: target.provinceName,
          targetCountryIso3: enemyFleet?.ownerCountryId,
          lon: target.lon,
          lat: target.lat,
          isWater: true,
        });
      }
      const effOwner =
        this.diplomacyStore?.getProvinceOwner(target.provinceId ?? '', target.countryIso3) ??
        target.countryIso3;
      if (this.wars.some((w) => w.enemyCountryId === effOwner)) {
        return this.orderAirMission(brigadeId, 'airstrike', {
          targetName: target.provinceName,
          targetCountryIso3: effOwner,
          lon: target.lon,
          lat: target.lat,
          isWater: false,
        });
      }
      return this.orderMoveBrigade(brigadeId, target);
    }

    // Land & Air Defense
    return this.orderMoveBrigade(brigadeId, target);
  }

  /**
   * Air Force Mission: Launch Air Patrol or Air Strike from the home airbase over ANY Land or Sea zone!
   */
  orderAirMission(
    brigadeId: string,
    kind: AirMissionOrder['kind'],
    target: {
      targetName: string;
      targetCountryIso3?: string;
      lon: number;
      lat: number;
      isWater?: boolean;
    }
  ): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade || brigade.branch !== 'air') {
      return { ok: false, reason: 'Bu emir yalnızca Hava Kuvvetleri filoları için geçerlidir.' };
    }

    const isSea = target.isWater ?? isWaterLonLat(target.lon, target.lat);
    const zoneLabel = isSea
      ? target.targetName || findNearestSeaZone(target.lon, target.lat).name
      : target.targetName;

    if (kind === 'airstrike') {
      // Strictly enforce wartime rule: Air Strikes ONLY against warring enemy targets or enemy naval fleets!
      const hitEnemyFleet = isSea
        ? this.enemyFleets.find(
            (f) =>
              !f.destroyed &&
              Math.hypot(f.lon - target.lon, f.lat - target.lat) <= 4.5
          )
        : undefined;

      const matchingWar = target.targetCountryIso3
        ? this.wars.find((w) => w.enemyCountryId === target.targetCountryIso3)
        : undefined;

      if (!hitEnemyFleet && !matchingWar) {
        return {
          ok: false,
          reason:
            target.targetCountryIso3 && target.targetCountryIso3 !== this.country.id
              ? 'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin'
              : 'Hava saldırıları yalnızca savaşta olunan ülkenin illerine ve birliklerine yapılabilir.',
        };
      }

      brigade.airMission = {
        kind,
        targetDomain: isSea ? 'sea' : 'land',
        targetName: zoneLabel,
        targetCountryIso3: hitEnemyFleet?.ownerCountryId ?? matchingWar?.enemyCountryId,
        targetLon: target.lon,
        targetLat: target.lat,
        remainingDays: 3,
      };

      const stats = computeBrigadeStats(brigade);

      if (hitEnemyFleet) {
        const dmg = Math.max(24, Math.round(stats.attack * 0.28));
        hitEnemyFleet.powerRating = Math.max(20, hitEnemyFleet.powerRating - dmg);
        hitEnemyFleet.hpPct = Math.max(0, hitEnemyFleet.hpPct - Math.round(dmg * 0.22));
        const fleetWar = this.wars.find((w) => w.enemyCountryId === hitEnemyFleet.ownerCountryId);
        if (fleetWar) {
          fleetWar.enemyCasualties += Math.round(dmg * 3);
          fleetWar.warScorePct = Math.min(100, fleetWar.warScorePct + 6);
        }
        if (hitEnemyFleet.hpPct <= 10) {
          hitEnemyFleet.destroyed = true;
          hitEnemyFleet.hpPct = 0;
          if (fleetWar) fleetWar.warScorePct = Math.min(100, fleetWar.warScorePct + 14);
          this.pushReport(
            'victory',
            `Hava Taarruzu: ${hitEnemyFleet.name} Batırıldı!`,
            `${brigade.name}, ${zoneLabel} üzerinde düşman donanmasını ağır hava saldırısıyla imha etti.`
          );
        } else {
          this.pushReport(
            'strike',
            `Deniz Hedefine Hava Taarruzu: ${hitEnemyFleet.name}`,
            `${brigade.name}, ${zoneLabel} sularında düşman filosuna -${dmg} güç hasarı verdi.`
          );
        }
        this.emit();
        return { ok: true, brigadeId };
      }

      if (matchingWar) {
        const adBlock = Math.min(0.45, matchingWar.enemyAirDefensePower / 320);
        const netDmg = Math.max(18, Math.round(stats.attack * 0.24 * (1 - adBlock)));
        matchingWar.enemyGarrisonPower = Math.max(25, matchingWar.enemyGarrisonPower - netDmg);
        matchingWar.enemyCasualties += Math.round(netDmg * 4);
        matchingWar.warScorePct = Math.min(100, matchingWar.warScorePct + 5);
        const activeBattle = this.battles.find(
          (b) => b.enemyCountryId === matchingWar.enemyCountryId && b.status === 'active'
        );
        if (activeBattle) {
          activeBattle.defenderPower = Math.max(25, activeBattle.defenderPower - netDmg);
          activeBattle.progressPct = Math.min(95, activeBattle.progressPct + 8);
        }
        this.pushReport(
          'strike',
          `Hava Saldırısı: ${brigade.name} → ${zoneLabel}`,
          `${brigade.name} hava üssünden kalkarak ${zoneLabel} hedeflerini vurdu (-${netDmg} düşman savunma gücü).`
        );
        this.emit();
        return { ok: true, brigadeId };
      }
    }

    brigade.airMission = {
      kind,
      targetDomain: isSea ? 'sea' : 'land',
      targetName: zoneLabel,
      targetCountryIso3: target.targetCountryIso3,
      targetLon: target.lon,
      targetLat: target.lat,
      remainingDays: 6,
    };

    this.pushReport(
      'info',
      `Hava Devriyesi: ${brigade.name} → ${zoneLabel}`,
      `${brigade.provinceName} üssünden ${isSea ? 'deniz' : 'kara'} sahası üzerinde aktif hava hakimiyeti kuruldu.`
    );
    this.emit();
    return { ok: true, brigadeId };
  }

  /**
   * Naval Blockade & Coastal Bombardment: Fleet shells warring coastal enemy fortifications & ports!
   */
  orderNavalBombardment(brigadeId: string, enemyCountryId: string): MilitaryActionResult {
    const fleet = this.brigades.find((b) => b.id === brigadeId);
    if (!fleet || fleet.branch !== 'navy') {
      return {
        ok: false,
        reason: 'Deniz ablukası ve kıyı bombardımanı yalnızca Deniz Kuvvetleri filolarıyla yapılır.',
      };
    }
    if (fleet.bombardCooldownDays > 0) {
      return {
        ok: false,
        reason: `Filo mühimmat ikmali sürüyor (${fleet.bombardCooldownDays} gün kaldı).`,
      };
    }
    const war = this.wars.find((w) => w.enemyCountryId === enemyCountryId);
    if (!war) {
      return { ok: false, reason: 'Kıyı bombardımanı için hedef ülkeyle aktif savaş olmalıdır.' };
    }
    if (!war.enemyCoastal) {
      return {
        ok: false,
        reason: `${war.enemyName} kara ülkesidir — deniz ablukası ve kıyı bombardımanı uygulanamaz.`,
      };
    }

    const stats = computeBrigadeStats(fleet);
    const dmg = Math.max(24, Math.round(stats.attack * 0.25));
    fleet.bombardCooldownDays = 5;
    war.blockaded = true;
    war.enemyFortified = false;
    war.enemyGarrisonPower = Math.max(25, war.enemyGarrisonPower - dmg);
    war.warScorePct = Math.min(100, war.warScorePct + 10);

    const activeBattle = this.battles.find(
      (b) => b.enemyCountryId === enemyCountryId && b.status === 'active'
    );
    if (activeBattle) {
      activeBattle.fortificationBonusPct = 0;
      activeBattle.defenderPower = Math.max(25, activeBattle.defenderPower - dmg);
      activeBattle.progressPct = Math.min(96, activeBattle.progressPct + 11);
    }

    this.pushReport(
      'strike',
      `Deniz Ablukası & Kıyı Bombardımanı → ${war.enemyName}`,
      `${fleet.name}, ${war.enemyName} kıyı tahkimatlarını ateş altına aldı (-${dmg} savunma gücü, deniz ablukası kuruldu).`
    );
    this.emit();
    return { ok: true, brigadeId };
  }

  mergeBrigades(sourceId: string, targetId: string): MilitaryActionResult {
    if (sourceId === targetId) {
      return { ok: false, reason: 'Aynı birlik kendisiyle birleştirilemez.' };
    }
    const source = this.brigades.find((b) => b.id === sourceId);
    const target = this.brigades.find((b) => b.id === targetId);
    if (!source || !target) return { ok: false, reason: 'Birleştirilecek birlik bulunamadı.' };
    if (source.branch !== target.branch) {
      return {
        ok: false,
        reason: 'Sadece aynı kuvvet komutanlığına bağlı birlikler birleştirilebilir.',
      };
    }
    if (source.battleId || target.battleId) {
      return { ok: false, reason: 'Aktif muharebedeki birlikler birleştirilemez.' };
    }

    const mergedUnits = mergeUnitStacks(target.units, source.units);
    const avgHp = Math.round((target.hpPct + source.hpPct) / 2);
    target.units = mergedUnits;
    target.hpPct = avgHp;
    target.organizationPct = Math.round((target.organizationPct + source.organizationPct) / 2);
    this.brigades = this.brigades.filter((b) => b.id !== source.id);

    this.pushReport(
      'info',
      `Birlikler Birleştirildi: ${target.name}`,
      `${source.name} unsurları ${target.name} bünyesine katıldı.`
    );
    this.emit();
    return { ok: true, brigadeId: target.id };
  }

  splitBrigade(brigadeId: string): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade) return { ok: false, reason: 'Birlik bulunamadı.' };
    if (brigade.battleId) {
      return { ok: false, reason: 'Muharebe sırasındaki birlik bölünemez.' };
    }
    const expanded: MilitaryUnitId[] = [];
    for (const item of brigade.units) {
      for (let i = 0; i < item.count; i++) {
        expanded.push(item.unitId);
      }
    }
    if (expanded.length < 2) {
      return { ok: false, reason: 'Bölünebilmesi için birlikte en az 2 tabur/gemi/filo olmalıdır.' };
    }

    const half = Math.ceil(expanded.length / 2);
    const leftList = expanded.slice(0, half);
    const rightList = expanded.slice(half);

    const toStacks = (arr: MilitaryUnitId[]): UnitStackItem[] => {
      const m = new Map<MilitaryUnitId, number>();
      for (const u of arr) m.set(u, (m.get(u) ?? 0) + 1);
      return Array.from(m.entries()).map(([unitId, count]) => ({ unitId, count }));
    };

    brigade.units = toStacks(leftList);
    const newId = `brg_${this.country.id.toLowerCase()}_${this.seq++}`;
    const newName = this.nextBrigadeName(brigade.branch);

    let newLon = brigade.lon + 0.35;
    let newLat = brigade.lat - 0.18;
    if (brigade.branch === 'navy' && !isWaterLonLat(newLon, newLat)) {
      const safeSea = resolveOffshoreSeaAnchor(brigade.lon, brigade.lat);
      newLon = safeSea.lon;
      newLat = safeSea.lat;
    }

    const newBrigade: BrigadeEntity = {
      ...brigade,
      id: newId,
      name: newName,
      lon: newLon,
      lat: newLat,
      units: toStacks(rightList),
      movement: null,
      airMission: null,
      battleId: null,
    };

    this.brigades = [...this.brigades, newBrigade];
    this.pushReport(
      'info',
      `Birlik Bölündü: ${newName}`,
      `${brigade.name} iki bağımsız komuta halinde yeniden düzenlendi.`
    );
    this.emit();
    return { ok: true, brigadeId: newId };
  }

  toggleFortifyBrigade(brigadeId: string): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade) return { ok: false, reason: 'Birlik bulunamadı.' };
    if (brigade.branch === 'navy') {
      return { ok: false, reason: 'Deniz filoları açık denizde sabit tahkimat kuramaz.' };
    }
    if (brigade.movement) {
      return { ok: false, reason: 'İntikal halindeki birlik tahkimat kuramaz.' };
    }
    brigade.fortified = !brigade.fortified;
    this.pushReport(
      'info',
      brigade.fortified
        ? `${brigade.name}: Savunma Tahkimatı (+%35)`
        : `${brigade.name}: Hareketli Düzene Geçti`,
      brigade.fortified
        ? `${brigade.provinceName} hattında tahkimat düzeni alındı.`
        : `${brigade.provinceName} mevzilerinden taarruz hazırlığına geçildi.`
    );
    this.emit();
    return { ok: true, brigadeId };
  }

  declareWar(targetCountryId: string, allowNoCasusBelli = true): MilitaryActionResult {
    if (targetCountryId === this.country.id) {
      return { ok: false, reason: 'Kendi ülkenize savaş ilan edemezsiniz.' };
    }
    const existing = this.wars.find((w) => w.enemyCountryId === targetCountryId);
    if (existing) {
      return { ok: true };
    }

    const target = this.allCountries.find((c) => c.id === targetCountryId);
    if (!target) {
      return { ok: false, reason: 'Hedef ülke harita verisinde bulunamadı.' };
    }

    let dipMessage = '';
    if (this.diplomacyStore) {
      const dipRes = this.diplomacyStore.onWarDeclared(target, allowNoCasusBelli);
      if (!dipRes.ok) {
        return { ok: false, reason: dipRes.message };
      }
      dipMessage = dipRes.message ? ` ${dipRes.message}` : '';
    }

    const gdpScale = Math.sqrt(Math.max(25, target.gdp) / 100);
    const enemyGarrisonPower = Math.max(120, Math.min(820, Math.round(98 + gdpScale * 74)));
    const enemyAirDefensePower = Math.max(26, Math.min(240, Math.round(24 + gdpScale * 24)));
    const enemyCoastal = !isLandlockedCountry(target.id);
    const hash = target.id.charCodeAt(0) + target.id.charCodeAt(1) * 5;
    const terrain: WarState['terrain'] =
      hash % 3 === 0 ? 'mountain' : hash % 3 === 1 ? 'urban' : 'coastal';

    let offshore: { seaZoneId: string; seaZoneName: string; lon: number; lat: number } | null = null;
    if (enemyCoastal) {
      offshore = resolveOffshoreSeaAnchor(target.labelPoint[0], target.labelPoint[1]);
      const shipCount = Math.max(2, Math.min(7, Math.round(2 + gdpScale * 1.1)));
      const navalPower = Math.max(115, Math.min(620, Math.round(90 + gdpScale * 62)));
      this.enemyFleets = [
        ...this.enemyFleets.filter((f) => f.ownerCountryId !== target.id),
        {
          id: `efleet_${target.id.toLowerCase()}_${this.seq++}`,
          ownerCountryId: target.id,
          ownerIso2: target.iso2,
          ownerName: target.name,
          ownerColor: target.color,
          name: `${target.name} Donanma Görev Grubu`,
          seaZoneId: offshore.seaZoneId,
          seaZoneName: offshore.seaZoneName,
          lon: offshore.lon,
          lat: offshore.lat,
          shipCount,
          powerRating: navalPower,
          hpPct: 100,
          destroyed: false,
        },
      ];
    }

    const war: WarState = {
      enemyCountryId: target.id,
      enemyIso2: target.iso2,
      enemyName: target.name,
      enemyColor: target.color,
      startedDay: this.currentDay,
      frontlineCity: `${target.name} Sınır Hattı`,
      frontlineLon: target.labelPoint[0],
      frontlineLat: target.labelPoint[1],
      terrain,
      enemyCoastal,
      enemySeaZoneId: offshore?.seaZoneId,
      enemySeaZoneName: offshore?.seaZoneName,
      enemyNavalLon: offshore?.lon,
      enemyNavalLat: offshore?.lat,
      enemyGarrisonPower,
      enemyMaxPower: enemyGarrisonPower,
      enemyAirDefensePower,
      enemyFortified: true,
      blockaded: false,
      playerCaptured: false,
      warScorePct: 0,
      playerCasualties: 0,
      enemyCasualties: 0,
      occupiedProvincesCount: 0,
    };

    this.wars = [war, ...this.wars];
    this.pushReport(
      'warning',
      `Savaş İlanı: ${target.name}`,
      (enemyCoastal && offshore
        ? `${target.name} cephesi açıldı! Kara Garnizonu ${enemyGarrisonPower}, Hava Sav. ${enemyAirDefensePower}. Düşman donanması ${offshore.seaZoneName} sularında tespit edildi.`
        : `${target.name} cephesi açıldı! Tahmini düşman savunma gücü ${enemyGarrisonPower}, Hava Savunma ağı ${enemyAirDefensePower}.`) +
        dipMessage
    );
    this.emit();
    return { ok: true };
  }

  concludePeaceTreaty(
    enemyCountryId: string,
    terms: PeaceTreatyTerms
  ): MilitaryActionResult {
    const war = this.wars.find((w) => w.enemyCountryId === enemyCountryId);
    if (!war) {
      return { ok: false, reason: 'Bu ülkeyle aktif savaş bulunmuyor.' };
    }
    const target = this.allCountries.find((c) => c.id === enemyCountryId);
    if (!target) {
      return { ok: false, reason: 'Hedef ülke bulunamadı.' };
    }

    const occupiedForEnemy = this.occupiedProvinces.filter(
      (p) => p.originalOwnerIso3 === enemyCountryId
    );

    if (this.diplomacyStore) {
      const treatyRes = this.diplomacyStore.applyPeaceTreaty(
        target,
        terms,
        war.warScorePct,
        occupiedForEnemy
      );
      if (!treatyRes.ok) {
        return { ok: false, reason: treatyRes.message };
      }
      this.makePeace(enemyCountryId, treatyRes.message);
      return { ok: true };
    }

    this.makePeace(enemyCountryId);
    return { ok: true };
  }

  makePeace(enemyCountryId: string, customSummary?: string): boolean {
    const exists = this.wars.some((w) => w.enemyCountryId === enemyCountryId);
    if (!exists) return false;
    const war = this.wars.find((w) => w.enemyCountryId === enemyCountryId)!;

    this.wars = this.wars.filter((w) => w.enemyCountryId !== enemyCountryId);
    this.enemyFleets = this.enemyFleets.filter((f) => f.ownerCountryId !== enemyCountryId);
    this.occupiedProvinces = this.occupiedProvinces.filter(
      (p) => p.originalOwnerIso3 !== enemyCountryId
    );
    const canceledBattleIds = new Set(
      this.battles.filter((b) => b.enemyCountryId === enemyCountryId).map((b) => b.id)
    );
    this.battles = this.battles.filter((b) => b.enemyCountryId !== enemyCountryId);

    const homeBase = getCountryDeploymentBases(this.country)[0];
    for (const brg of this.brigades) {
      if (brg.battleId && canceledBattleIds.has(brg.battleId)) {
        brg.battleId = null;
        brg.movement = null;
      }
      if (brg.movement?.targetCountryIso3 === enemyCountryId) {
        brg.movement = null;
      }
      if (brg.airMission?.targetCountryIso3 === enemyCountryId) {
        brg.airMission = null;
      }
      // Return units parked on former enemy soil if not annexed and not a vassal/access territory
      if (
        brg.branch !== 'navy' &&
        brg.provinceId.startsWith(`front_${enemyCountryId.toLowerCase()}`) &&
        homeBase
      ) {
        const canStay =
          this.diplomacyStore?.canTraverseCountry(enemyCountryId) ?? false;
        if (!canStay) {
          brg.provinceId = homeBase.id;
          brg.provinceName = homeBase.name;
          brg.lon = homeBase.lon;
          brg.lat = homeBase.lat;
        }
      }
    }

    this.pushReport(
      'info',
      `Barış Antlaşması: ${war.enemyName}`,
      customSummary ??
        `${war.enemyName} cephesinde kara, hava ve deniz çatışmaları sona erdi.`
    );
    this.emit();
    return true;
  }

  orderAssault(
    brigadeId: string,
    enemyCountryId: string,
    customTarget?: {
      provinceId?: string;
      name: string;
      lon: number;
      lat: number;
      isWater?: boolean;
    }
  ): MilitaryActionResult {
    const brigade = this.brigades.find((b) => b.id === brigadeId);
    if (!brigade) return { ok: false, reason: 'Taarruz için geçerli birlik bulunamadı.' };
    if (brigade.branch === 'air_defense') {
      return {
        ok: false,
        reason:
          'Hava savunma bataryaları cephe hücumuna gönderilmez — Balistik Füze atışını kullanın.',
      };
    }

    const war = this.wars.find((w) => w.enemyCountryId === enemyCountryId);
    if (!war) {
      return {
        ok: false,
        reason: 'Bu ülkeyle savaşta değilsiniz — Önce Savaş İlan Edin',
      };
    }

    // Air Force assaults directly from its airbase (never parks on enemy soil!)
    if (brigade.branch === 'air') {
      return this.orderAirMission(brigadeId, 'airstrike', {
        targetName: customTarget?.name ?? war.frontlineCity,
        targetCountryIso3: enemyCountryId,
        lon: customTarget?.lon ?? war.frontlineLon,
        lat: customTarget?.lat ?? war.frontlineLat,
        isWater: customTarget?.isWater,
      });
    }

    // Navy assaults enemy fleet in offshore sea zone — NEVER enters inland land!
    if (brigade.branch === 'navy') {
      if (!war.enemyCoastal || war.enemyNavalLon === undefined || war.enemyNavalLat === undefined) {
        return {
          ok: false,
          reason: `${war.enemyName} denize kıyısı olmayan bir ülkedir; donanma yalnızca deniz bölgelerinde savaşabilir.`,
        };
      }
      const targetLon = customTarget?.isWater ? customTarget.lon : war.enemyNavalLon;
      const targetLat = customTarget?.isWater ? customTarget.lat : war.enemyNavalLat;
      const targetName =
        (customTarget?.isWater ? customTarget.name : war.enemySeaZoneName) ?? 'Düşman Deniz Sektörü';
      const stats = computeBrigadeStats(brigade);
      const transitDays = computeTransitDays(
        brigade.lon,
        brigade.lat,
        targetLon,
        targetLat,
        stats.speed
      );
      brigade.battleId = null;
      brigade.movement = {
        targetProvinceId: war.enemySeaZoneId ?? `sea_${enemyCountryId.toLowerCase()}`,
        targetProvinceName: targetName,
        targetCountryIso3: enemyCountryId,
        startLon: brigade.lon,
        startLat: brigade.lat,
        targetLon,
        targetLat,
        totalDays: transitDays,
        elapsedDays: 0,
        orderKind: 'naval_assault',
      };
      this.pushReport(
        'warning',
        `Deniz Taarruzu: ${brigade.name} → ${targetName}`,
        `${brigade.name}, ${war.enemyName} donanmasıyla temas kurmak üzere deniz rotasına çıktı (${transitDays} gün).`
      );
      this.emit();
      return { ok: true, brigadeId };
    }

    // Land Brigade frontline assault (detecting overseas embarkation if crossing sea)
    const targetName = customTarget?.name ?? war.frontlineCity;
    const targetLon = customTarget?.lon ?? war.frontlineLon;
    const targetLat = customTarget?.lat ?? war.frontlineLat;
    const stats = computeBrigadeStats(brigade);
    const crossesSea = routeCrossesOpenSea(brigade.lon, brigade.lat, targetLon, targetLat);
    const transitDays =
      computeTransitDays(brigade.lon, brigade.lat, targetLon, targetLat, stats.speed) +
      (crossesSea ? 1 : 0);

    brigade.fortified = false;
    brigade.battleId = null;
    brigade.movement = {
      targetProvinceId:
        customTarget?.provinceId ??
        `front_${enemyCountryId.toLowerCase()}_${targetName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      targetProvinceName: targetName,
      targetCountryIso3: enemyCountryId,
      startLon: brigade.lon,
      startLat: brigade.lat,
      targetLon,
      targetLat,
      totalDays: transitDays,
      elapsedDays: 0,
      orderKind: 'assault',
      embarkedSeaTransit: crossesSea,
    };

    this.pushReport(
      'warning',
      crossesSea
        ? `Amfibi Taarruz Emri: ${brigade.name} → ${war.enemyName}`
        : `Taarruz Emri: ${brigade.name} → ${war.enemyName}`,
      crossesSea
        ? `${brigade.name} limandan gemilere binerek ${targetName} cephesine ilerliyor (${transitDays} gün).`
        : `${brigade.name}, ${targetName} cephesine intikal ediyor (${transitDays} gün sonra temas başlayacak).`
    );
    this.emit();
    return { ok: true, brigadeId };
  }

  launchBallisticMissileStrike(
    enemyCountryId: string,
    battleId?: string
  ): MilitaryActionResult {
    const war = this.wars.find((w) => w.enemyCountryId === enemyCountryId);
    if (!war) {
      return { ok: false, reason: 'Balistik füze atışı için hedef ülkeyle aktif savaş olmalıdır.' };
    }

    const readyBattery = this.brigades.find((b) => {
      const stats = computeBrigadeStats(b);
      return stats.hasBallisticMissiles && b.missileCooldownDays <= 0;
    });

    if (!readyBattery) {
      return {
        ok: false,
        reason:
          'Atışa hazır TAYFUN / BORA bataryası yok (dolum süresi sürüyor veya batarya kurulmamış).',
      };
    }

    const stats = computeBrigadeStats(readyBattery);
    const interceptionPct = Math.min(58, Math.round(war.enemyAirDefensePower * 0.24));
    const effectiveStrike = Math.max(
      28,
      Math.round(stats.missileStrikePower * (1 - interceptionPct / 100))
    );

    readyBattery.missileCooldownDays = 8;
    war.enemyFortified = false;
    war.enemyAirDefensePower = Math.max(8, Math.round(war.enemyAirDefensePower * 0.72));
    war.enemyGarrisonPower = Math.max(
      30,
      war.enemyGarrisonPower - Math.round(effectiveStrike * 0.65)
    );

    const targetBattle =
      (battleId
        ? this.battles.find((b) => b.id === battleId && b.status === 'active')
        : undefined) ??
      this.battles.find((b) => b.enemyCountryId === enemyCountryId && b.status === 'active');

    if (targetBattle) {
      targetBattle.missileStrikesHit += 1;
      targetBattle.fortificationBonusPct = 0;
      targetBattle.enemyAirDefensePower = war.enemyAirDefensePower;
      targetBattle.defenderPower = Math.max(
        25,
        Math.round(targetBattle.defenderPower - effectiveStrike * 0.7)
      );
      targetBattle.defenderCasualties += Math.round(effectiveStrike * 4.5);
      targetBattle.progressPct = Math.min(96, targetBattle.progressPct + 16);
    }

    this.pushReport(
      'strike',
      `TAYFUN / BORA Balistik Füze Atışı → ${war.enemyName}`,
      `Düşman hava savunması %${interceptionPct} önleme yaptı; ${effectiveStrike} net darbe ile tahkimatlar kırıldı ve savunma gücü sarsıldı.`
    );
    this.emit();
    return { ok: true, battleId: targetBattle?.id };
  }

  private getPlayerAirSupportForFront(): { airPower: number; sihaShare: number } {
    let airPower = 0;
    let sihaUnits = 0;
    let totalAirUnits = 0;
    for (const b of this.brigades) {
      if (b.branch !== 'air') continue;
      const stats = computeBrigadeStats(b);
      const missionBoost = b.airMission ? 1.25 : 1.0;
      airPower += Math.round(stats.airSupportPower * missionBoost);
      for (const u of b.units) {
        const def = MILITARY_UNIT_BY_ID[u.unitId];
        if (def?.isAirUnit) {
          totalAirUnits += u.count;
          if (def.isSiha) sihaUnits += u.count;
        }
      }
    }
    return {
      airPower,
      sihaShare: totalAirUnits > 0 ? sihaUnits / totalAirUnits : 0,
    };
  }

  private startOrJoinNavalBattle(fleet: BrigadeEntity, enemyFleet: EnemyNavalFleet) {
    let battle = this.battles.find(
      (b) =>
        b.domain === 'naval' &&
        b.enemyCountryId === enemyFleet.ownerCountryId &&
        b.status === 'active'
    );

    if (!battle) {
      battle = {
        id: `btl_sea_${this.seq++}`,
        domain: 'naval',
        enemyCountryId: enemyFleet.ownerCountryId,
        enemyIso2: enemyFleet.ownerIso2,
        enemyName: enemyFleet.ownerName,
        provinceName: `${enemyFleet.seaZoneName} Deniz Muharebesi`,
        lon: enemyFleet.lon,
        lat: enemyFleet.lat,
        terrain: 'sea',
        attackerBrigadeIds: [fleet.id],
        attackerPower: computeBrigadeStats(fleet).powerRating,
        defenderPower: enemyFleet.powerRating,
        airSupportBonusPct: 0,
        enemyAirDefensePower: Math.round(enemyFleet.shipCount * 14),
        attackerAirLossPct: 0,
        terrainDefenseBonusPct: 0,
        fortificationBonusPct: 0,
        progressPct: 50,
        daysElapsed: 0,
        attackerCasualties: 0,
        defenderCasualties: 0,
        missileStrikesHit: 0,
        status: 'active',
      };
      this.battles = [battle, ...this.battles];
      this.pushReport(
        'warning',
        `Deniz Muharebesi Başladı: ${enemyFleet.seaZoneName}`,
        `${fleet.name} ile ${enemyFleet.name} açık denizde çatışmaya girdi!`
      );
    } else if (!battle.attackerBrigadeIds.includes(fleet.id)) {
      battle.attackerBrigadeIds.push(fleet.id);
    }

    fleet.battleId = battle.id;
    const war = this.wars.find((w) => w.enemyCountryId === enemyFleet.ownerCountryId);
    if (war) this.recomputeBattleMetrics(battle, war);
  }

  private startOrJoinBattle(brigade: BrigadeEntity, war: WarState) {
    let battle = this.battles.find(
      (b) =>
        b.domain === 'land' &&
        b.enemyCountryId === war.enemyCountryId &&
        b.provinceName === brigade.provinceName &&
        b.status === 'active'
    );

    if (!battle) {
      const terrainBonus = getTerrainDefenseBonusPct(war.terrain);
      const fortBonus = war.enemyFortified ? 25 : 0;
      const provinceDefenseScale = Math.max(
        0.55,
        1 - Math.min(0.45, war.occupiedProvincesCount * 0.12)
      );
      battle = {
        id: `btl_${this.seq++}`,
        domain: 'land',
        enemyCountryId: war.enemyCountryId,
        enemyIso2: war.enemyIso2,
        enemyName: war.enemyName,
        provinceId: brigade.provinceId,
        provinceName: brigade.provinceName || war.frontlineCity,
        lon: brigade.lon,
        lat: brigade.lat,
        terrain: war.terrain,
        attackerBrigadeIds: [brigade.id],
        attackerPower: computeBrigadeStats(brigade).powerRating,
        defenderPower: Math.max(45, Math.round(war.enemyGarrisonPower * provinceDefenseScale)),
        airSupportBonusPct: 0,
        enemyAirDefensePower: war.enemyAirDefensePower,
        attackerAirLossPct: 0,
        terrainDefenseBonusPct: terrainBonus,
        fortificationBonusPct: fortBonus,
        progressPct: 48,
        daysElapsed: 0,
        attackerCasualties: 0,
        defenderCasualties: 0,
        missileStrikesHit: 0,
        status: 'active',
      };
      this.battles = [battle, ...this.battles];
      this.pushReport(
        'warning',
        `Muharebe Başladı: ${battle.provinceName}`,
        `${brigade.name} temas kurdu. Düşman tahkimatı ve hava savunma ağı devrede.`
      );
    } else if (!battle.attackerBrigadeIds.includes(brigade.id)) {
      battle.attackerBrigadeIds.push(brigade.id);
      this.pushReport(
        'info',
        `Takviye Cepheye Ulaştı: ${brigade.name}`,
        `${brigade.name}, ${battle.provinceName} muharebesine katıldı.`
      );
    }

    brigade.battleId = battle.id;
    this.recomputeBattleMetrics(battle, war);
  }

  private recomputeBattleMetrics(battle: ActiveBattle, war: WarState) {
    const attackers = this.brigades.filter((b) => battle.attackerBrigadeIds.includes(b.id));
    let rawAttackerPower = 0;

    for (const brg of attackers) {
      rawAttackerPower += computeBrigadeStats(brg).powerRating;
    }

    const { airPower, sihaShare } = this.getPlayerAirSupportForFront();

    if (battle.domain === 'naval') {
      const enemyFleet = this.enemyFleets.find(
        (f) => f.ownerCountryId === war.enemyCountryId && !f.destroyed
      );
      const effectiveEnemyAD = enemyFleet ? Math.round(enemyFleet.shipCount * 14) : 20;
      const adSuppression = Math.min(0.55, effectiveEnemyAD / 220);
      const rawAirBonus = Math.min(40, Math.round(airPower / 22));
      const netAirBonus = Math.max(0, Math.round(rawAirBonus * (1 - adSuppression * 0.6)));
      const airLoss = airPower > 0 ? Math.min(34, Math.round(effectiveEnemyAD * 0.14)) : 0;

      battle.attackerPower = Math.round(rawAttackerPower * (1 + netAirBonus / 100));
      battle.defenderPower = enemyFleet ? enemyFleet.powerRating : 30;
      battle.airSupportBonusPct = netAirBonus;
      battle.enemyAirDefensePower = effectiveEnemyAD;
      battle.attackerAirLossPct = airLoss;
      battle.terrainDefenseBonusPct = 0;
      battle.fortificationBonusPct = 0;
      return;
    }

    const effectiveEnemyAD = war.enemyAirDefensePower;
    const adSuppression = Math.min(0.65, effectiveEnemyAD / 240);
    const rawAirBonus = Math.min(48, Math.round(airPower / 18));
    const netAirSupportBonus = Math.max(0, Math.round(rawAirBonus * (1 - adSuppression * 0.72)));
    const airLossPct =
      airPower > 0
        ? Math.min(44, Math.round(effectiveEnemyAD * (0.12 + sihaShare * 0.08)))
        : 0;

    const terrainBonus = getTerrainDefenseBonusPct(battle.terrain);
    const fortBonus = war.enemyFortified ? 25 : 0;
    const blockadePenalty = war.blockaded ? 0.88 : 1.0;
    const allyBonus = this.diplomacyStore?.getAllySupportBonusPower() ?? 0;

    battle.attackerPower = Math.round(
      (rawAttackerPower + allyBonus) * (1 + netAirSupportBonus / 100)
    );
    battle.defenderPower = Math.round(
      war.enemyGarrisonPower * blockadePenalty * (1 + (terrainBonus + fortBonus) / 100)
    );
    battle.airSupportBonusPct = netAirSupportBonus;
    battle.enemyAirDefensePower = effectiveEnemyAD;
    battle.attackerAirLossPct = airLossPct;
    battle.terrainDefenseBonusPct = terrainBonus;
    battle.fortificationBonusPct = fortBonus;
  }

  tickDay(): void {
    this.currentDay += 1;
    let changed = false;

    // 1. Cooldown ticks for Ballistic Missiles, Naval Bombardment & Air Missions
    for (const brg of this.brigades) {
      if (brg.missileCooldownDays > 0) {
        brg.missileCooldownDays = Math.max(0, brg.missileCooldownDays - 1);
        changed = true;
      }
      if (brg.bombardCooldownDays > 0) {
        brg.bombardCooldownDays = Math.max(0, brg.bombardCooldownDays - 1);
        changed = true;
      }
      if (brg.airMission) {
        brg.airMission.remainingDays -= 1;
        if (brg.airMission.remainingDays <= 0) {
          brg.airMission = null;
        }
        changed = true;
      }
    }

    // 2. Advance training queue
    if (this.trainingQueue.length > 0) {
      const remaining: TrainingJob[] = [];
      for (const job of this.trainingQueue) {
        const nextDays = job.progressDays + 1;
        if (nextDays >= job.totalDays) {
          this.completeTrainingJob(job);
          changed = true;
        } else {
          remaining.push({ ...job, progressDays: nextDays });
          changed = true;
        }
      }
      this.trainingQueue = remaining;
    }

    // 3. Advance marching / sailing / flying brigades
    for (const brg of this.brigades) {
      if (!brg.movement) continue;
      changed = true;
      const m = brg.movement;
      m.elapsedDays += 1;
      const t = Math.min(1, m.elapsedDays / Math.max(1, m.totalDays));
      brg.lon = m.startLon + (m.targetLon - m.startLon) * t;
      brg.lat = m.startLat + (m.targetLat - m.startLat) * t;

      if (m.elapsedDays >= m.totalDays) {
        brg.provinceId = m.targetProvinceId;
        brg.provinceName = m.targetProvinceName;
        if (brg.branch === 'navy') {
          brg.seaZoneId = m.targetProvinceId;
        }
        brg.lon = m.targetLon;
        brg.lat = m.targetLat;
        const orderKind = m.orderKind;
        const targetIso = m.targetCountryIso3;
        brg.movement = null;

        if (orderKind === 'assault') {
          const war = this.wars.find((w) => w.enemyCountryId === targetIso);
          if (war) this.startOrJoinBattle(brg, war);
        } else if (orderKind === 'naval_assault' || orderKind === 'naval_move') {
          // Check if an active enemy naval fleet is in this sea sector -> start Naval Battle!
          const nearbyEnemy = this.enemyFleets.find(
            (f) =>
              !f.destroyed &&
              (f.seaZoneId === brg.seaZoneId ||
                Math.hypot(f.lon - brg.lon, f.lat - brg.lat) <= 3.6)
          );
          if (nearbyEnemy) {
            this.startOrJoinNavalBattle(brg, nearbyEnemy);
          } else {
            this.pushReport(
              'info',
              `${brg.name} Deniz Sektöründe Konuşlandı`,
              `${brg.provinceName} sularında devriye düzeni alındı.`
            );
          }
        } else {
          this.pushReport(
            'info',
            `${brg.name} Konuşlandı`,
            `${brg.provinceName} bölgesine intikal tamamlandı.`
          );
        }
      }
    }

    // 4. Resolve active land & naval battles
    for (const battle of this.battles) {
      if (battle.status !== 'active') continue;
      const war = this.wars.find((w) => w.enemyCountryId === battle.enemyCountryId);
      if (!war) continue;

      changed = true;
      battle.daysElapsed += 1;
      this.recomputeBattleMetrics(battle, war);

      const totalPower = Math.max(1, battle.attackerPower + battle.defenderPower);
      const attackerAdvantage = (battle.attackerPower - battle.defenderPower) / totalPower;
      const dailyShift = Math.round(
        attackerAdvantage * 24 + (battle.attackerPower >= battle.defenderPower ? 4 : -4)
      );
      battle.progressPct = Math.max(0, Math.min(100, battle.progressPct + dailyShift));

      const atkLoss = Math.max(10, Math.round(battle.defenderPower * 0.13));
      const defLoss = Math.max(12, Math.round(battle.attackerPower * 0.16));
      battle.attackerCasualties += atkLoss;
      battle.defenderCasualties += defLoss;
      war.playerCasualties += atkLoss;
      war.enemyCasualties += defLoss;

      if (battle.domain === 'naval') {
        const enemyFleet = this.enemyFleets.find(
          (f) => f.ownerCountryId === battle.enemyCountryId && !f.destroyed
        );
        if (enemyFleet) {
          enemyFleet.powerRating = Math.max(
            15,
            enemyFleet.powerRating - Math.round(battle.attackerPower * 0.08)
          );
          enemyFleet.hpPct = Math.max(0, enemyFleet.hpPct - 18);
        }

        for (const brgId of battle.attackerBrigadeIds) {
          const brg = this.brigades.find((b) => b.id === brgId);
          if (brg) brg.hpPct = Math.max(22, brg.hpPct - 4);
        }

        if (battle.progressPct >= 100 || !enemyFleet || enemyFleet.hpPct <= 10) {
          battle.status = 'victory';
          battle.progressPct = 100;
          if (enemyFleet) {
            enemyFleet.destroyed = true;
            enemyFleet.hpPct = 0;
          }
          war.blockaded = true;
          war.warScorePct = Math.min(100, war.warScorePct + 25);
          for (const brgId of battle.attackerBrigadeIds) {
            const brg = this.brigades.find((b) => b.id === brgId);
            if (brg) brg.battleId = null;
          }
          this.pushReport(
            'victory',
            `Deniz Zaferi: ${battle.provinceName}!`,
            `${war.enemyName} donanması batırıldı ve kıyılarına deniz ablukası kuruldu.`
          );
        } else if (battle.progressPct <= 0) {
          battle.status = 'defeat';
          battle.progressPct = 0;
          for (const brgId of battle.attackerBrigadeIds) {
            const brg = this.brigades.find((b) => b.id === brgId);
            if (brg) brg.battleId = null;
          }
          this.pushReport(
            'warning',
            `Deniz Çatışması Kaybedildi: ${battle.provinceName}`,
            `Donanma filosu ikmal için ana deniz üssü açığına çekildi.`
          );
        }
        continue;
      }

      // Land Battle resolution
      war.enemyGarrisonPower = Math.max(
        20,
        war.enemyGarrisonPower - Math.round(battle.attackerPower * 0.045)
      );
      for (const brgId of battle.attackerBrigadeIds) {
        const brg = this.brigades.find((b) => b.id === brgId);
        if (!brg) continue;
        brg.hpPct = Math.max(18, brg.hpPct - 3);
      }
      if (battle.attackerAirLossPct >= 18) {
        for (const airBrg of this.brigades) {
          if (airBrg.branch === 'air') {
            airBrg.hpPct = Math.max(
              35,
              airBrg.hpPct - Math.round(battle.attackerAirLossPct * 0.08)
            );
          }
        }
      }

      if (battle.progressPct >= 100 || war.enemyGarrisonPower <= 24) {
        battle.status = 'victory';
        battle.progressPct = 100;
        war.playerCaptured = true;
        const occProvId =
          battle.provinceId ??
          `occ_${war.enemyCountryId.toLowerCase()}_${battle.provinceName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
        if (!this.occupiedProvinces.some((p) => p.provinceId === occProvId)) {
          this.occupiedProvinces = [
            ...this.occupiedProvinces,
            {
              provinceId: occProvId,
              provinceName: battle.provinceName,
              originalOwnerIso3: war.enemyCountryId,
              occupierIso3: this.country.id,
              lon: battle.lon,
              lat: battle.lat,
              warScoreCost: 22,
            },
          ];
          war.occupiedProvincesCount = this.occupiedProvinces.filter(
            (p) => p.originalOwnerIso3 === war.enemyCountryId
          ).length;
        }
        war.warScorePct = Math.min(100, war.warScorePct + 38);
        for (const brgId of battle.attackerBrigadeIds) {
          const brg = this.brigades.find((b) => b.id === brgId);
          if (brg) brg.battleId = null;
        }
        this.pushReport(
          'victory',
          `Zafer: ${battle.provinceName} İşgal Edildi!`,
          `${battle.daysElapsed} günlük muharebe kazanıldı. Şehir işgal altına alındı — birlik sonraki düşman iline ilerleyebilir veya barış masasında ilhak talep edebilirsiniz.`
        );
      } else if (battle.progressPct <= 0) {
        battle.status = 'defeat';
        battle.progressPct = 0;
        war.warScorePct = Math.max(-100, war.warScorePct - 20);
        const hq = this.bases[0];
        for (const brgId of battle.attackerBrigadeIds) {
          const brg = this.brigades.find((b) => b.id === brgId);
          if (brg && hq) {
            brg.battleId = null;
            brg.provinceId = hq.id;
            brg.provinceName = hq.name;
            brg.lon = hq.lon;
            brg.lat = hq.lat;
          }
        }
        this.pushReport(
          'warning',
          `Taarruz Püskürtüldü: ${battle.provinceName}`,
          `Düşman tahkimatı ve hava savunması (Hava Kaybı %${battle.attackerAirLossPct}) nedeniyle tugaylar ana üsse çekildi.`
        );
      }
    }

    // 5. Passive peacetime recovery for idle brigades
    for (const brg of this.brigades) {
      if (!brg.battleId && !brg.movement && brg.hpPct < 100) {
        brg.hpPct = Math.min(100, brg.hpPct + 2);
        changed = true;
      }
    }

    if (changed) {
      this.emit();
    }
  }

  private completeTrainingJob(job: TrainingJob) {
    if (job.mode === 'attach' && job.targetBrigadeId) {
      const target = this.brigades.find((b) => b.id === job.targetBrigadeId);
      if (target) {
        target.units = mergeUnitStacks(target.units, [{ unitId: job.unitId, count: 1 }]);
        target.hpPct = Math.min(100, target.hpPct + 12);
        this.pushReport(
          'victory',
          `Takviye Katıldı: ${job.unitName}`,
          `${target.name} yeni bir ${job.unitName} birliği ile güçlendirildi.`
        );
        return;
      }
    }

    const newId = `brg_${this.country.id.toLowerCase()}_${this.seq++}`;
    const newName = this.nextBrigadeName(job.branch);

    let spawnLon = job.lon;
    let spawnLat = job.lat;
    let spawnProvId = job.provinceId;
    let spawnProvName = job.provinceName;
    let seaZoneId: string | undefined;

    if (job.branch === 'navy') {
      const seaAnchor = resolveOffshoreSeaAnchor(job.lon, job.lat, job.provinceId);
      spawnLon = seaAnchor.lon;
      spawnLat = seaAnchor.lat;
      spawnProvId = seaAnchor.seaZoneId;
      spawnProvName = seaAnchor.seaZoneName;
      seaZoneId = seaAnchor.seaZoneId;
    } else {
      const offset = (this.brigades.length % 5) * 0.2;
      spawnLon = job.lon + offset;
      spawnLat = job.lat - offset * 0.45;
    }

    const created: BrigadeEntity = {
      id: newId,
      ownerCountryId: this.country.id,
      ownerIso2: this.country.iso2,
      ownerName: this.country.name,
      ownerColor: this.country.color,
      name: newName,
      branch: job.branch,
      domain: job.branch === 'navy' ? 'sea' : job.branch === 'air' ? 'air' : 'land',
      provinceId: spawnProvId,
      provinceName: spawnProvName,
      seaZoneId,
      lon: spawnLon,
      lat: spawnLat,
      units: [{ unitId: job.unitId, count: 1 }],
      hpPct: 100,
      organizationPct: 100,
      fortified: job.branch === 'air_defense',
      movement: null,
      airMission: null,
      battleId: null,
      missileCooldownDays: 0,
      bombardCooldownDays: 0,
    };
    this.brigades = [...this.brigades, created];
    this.pushReport(
      'victory',
      `Yeni Birlik Kuruldu: ${newName}`,
      job.branch === 'navy'
        ? `${spawnProvName} sularına ${job.unitName} ile yeni donanma filosu indirildi.`
        : `${spawnProvName} üssünde ${job.unitName} ile yeni bağımsız birlik haritaya konuşlandırıldı.`
    );
  }
}
