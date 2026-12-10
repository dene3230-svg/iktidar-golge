import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Anchor, Crosshair, Rocket, ShieldAlert, Swords, Trash2, X } from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import {
  computeBrigadeStats,
  FORCE_BRANCHES,
  FORCE_BRANCH_BY_ID,
  getTerrainLabel,
  getUnitsByBranch,
  type ForceBranchId,
  type MilitaryUnitId,
} from '../game/militaryData';
import type { MilitaryStore } from '../game/militaryStore';
import type { CountryData } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { MilitaryUnitCard } from './MilitaryUnitCard';

interface MilitaryPanelProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  militaryStore: MilitaryStore;
  selectedBrigadeId: string | null;
  onSelectBrigade: (id: string | null) => void;
  onFocusCoords: (lon: number, lat: number, zoom?: number) => void;
  onClose: () => void;
}

type MainTabId = 'recruitment' | 'operations';

export const MilitaryPanel: React.FC<MilitaryPanelProps> = ({
  playerCountry,
  economyStore,
  militaryStore,
  selectedBrigadeId,
  onSelectBrigade,
  onFocusCoords,
  onClose,
}) => {
  const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);
  const milSnap = useSyncExternalStore(militaryStore.subscribe, militaryStore.getSnapshot);

  const [mainTab, setMainTab] = useState<MainTabId>('recruitment');
  const [branchTab, setBranchTab] = useState<ForceBranchId>('land');
  const [deployMode, setDeployMode] = useState<'new' | 'attach'>('new');
  const [selectedBaseId, setSelectedBaseId] = useState<string>(milSnap.bases[0]?.id ?? '');
  const [targetBrigadeId, setTargetBrigadeId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const branchBrigades = useMemo(
    () => milSnap.brigades.filter((b) => b.branch === branchTab),
    [milSnap.brigades, branchTab]
  );

  // Sync valid base & brigade selections when country or branch switches
  useEffect(() => {
    const validBase =
      branchTab === 'navy'
        ? milSnap.bases.find((b) => b.coastal) ?? milSnap.bases[0]
        : milSnap.bases.find((b) => b.id === selectedBaseId) ?? milSnap.bases[0];
    if (validBase && validBase.id !== selectedBaseId) {
      setSelectedBaseId(validBase.id);
    }
  }, [branchTab, milSnap.bases, selectedBaseId]);

  useEffect(() => {
    if (branchBrigades.length === 0) {
      setTargetBrigadeId('');
      if (deployMode === 'attach') setDeployMode('new');
    } else if (!branchBrigades.some((b) => b.id === targetBrigadeId)) {
      setTargetBrigadeId(branchBrigades[0].id);
    }
  }, [branchBrigades, targetBrigadeId, deployMode]);

  const oilStock = econSnap.resources.find((r) => r.id === 'oil')?.stockpile ?? 0;
  const steelStock = econSnap.resources.find((r) => r.id === 'steel')?.stockpile ?? 0;
  const branchUnits = useMemo(() => getUnitsByBranch(branchTab), [branchTab]);
  const branchMeta = FORCE_BRANCH_BY_ID[branchTab];

  const handleTrainUnit = (unitId: MilitaryUnitId) => {
    const res = militaryStore.queueUnitTraining({
      unitId,
      provinceId: selectedBaseId || milSnap.bases[0]?.id || '',
      mode: deployMode,
      targetBrigadeId: deployMode === 'attach' ? targetBrigadeId : undefined,
    });
    if (res.ok) {
      setStatusMessage({
        kind: 'ok',
        text:
          deployMode === 'attach'
            ? 'Birlik eğitimi başlatıldı — tamamlanınca seçili tugaya eklenecek.'
            : 'Yeni bağımsız tugay/filo üretimi kuyruğa alındı.',
      });
    } else {
      setStatusMessage({ kind: 'err', text: res.reason ?? 'Üretim başlatılamadı.' });
    }
  };

  const handleDeclareWar = (enemyId: string) => {
    const res = militaryStore.declareWar(enemyId);
    setStatusMessage({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? 'Savaş ilan edildi! Artık tugaylara taarruz emri ve balistik füze atışı verebilirsiniz.'
        : (res.reason ?? 'Savaş ilan edilemedi.'),
    });
  };

  const handleDispatchAssault = (brigadeId: string, enemyId: string) => {
    const res = militaryStore.orderAssault(brigadeId, enemyId);
    setStatusMessage({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? 'Taarruz emri verildi — birlik haritada cepheye intikal ediyor.'
        : (res.reason ?? 'Taarruz emri verilemedi.'),
    });
  };

  const handleMissileStrike = (enemyId: string, battleId?: string) => {
    const res = militaryStore.launchBallisticMissileStrike(enemyId, battleId);
    setStatusMessage({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? 'TAYFUN / BORA balistik füze atışı hedefleri vurdu!'
        : (res.reason ?? 'Balistik füze atışı yapılamadı.'),
    });
  };

  const readyNavalFleet = useMemo(
    () =>
      milSnap.brigades.find(
        (b) => b.branch === 'navy' && b.bombardCooldownDays === 0 && !b.battleId
      ) ?? null,
    [milSnap.brigades]
  );

  const activeEnemyFleets = useMemo(
    () => milSnap.enemyFleets.filter((f) => !f.destroyed),
    [milSnap.enemyFleets]
  );

  const handleCoastalBombardment = (enemyId: string) => {
    if (!readyNavalFleet) {
      setStatusMessage({
        kind: 'err',
        text: 'Kıyı bombardımanı için hazır durumda bir Deniz Kuvvetleri filosu gerekli.',
      });
      return;
    }
    const res = militaryStore.orderNavalBombardment(readyNavalFleet.id, enemyId);
    setStatusMessage({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? `${readyNavalFleet.name} kıyı bombardımanı ve deniz ablukası başlattı!`
        : (res.reason ?? 'Kıyı bombardımanı yapılamadı.'),
    });
  };

  const combatBrigades = useMemo(
    () => milSnap.brigades.filter((b) => b.branch !== 'air_defense'),
    [milSnap.brigades]
  );

  return (
    <section
      aria-label="Genelkurmay ve Askeri Harekat Merkezi"
      data-testid="military-panel"
      className="hoi-panel pointer-events-auto flex h-full max-h-[calc(100vh-80px)] w-[740px] max-w-[calc(100vw-96px)] flex-col overflow-hidden rounded-xl"
    >
      {/* Clean Single-Row Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-400/18 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <CountryFlag
            iso2={playerCountry.iso2}
            title={playerCountry.name}
            className="h-5 w-7 shrink-0 rounded-[2px] border border-white/20"
          />
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold tracking-wide text-white">
              Genelkurmay ve Askeri Harekat Merkezi — {playerCountry.name}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Ordu Panelini Kapat"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* Live Resource & Force Readiness Strip */}
      <div className="grid shrink-0 grid-cols-5 divide-x divide-slate-400/12 border-b border-slate-400/15 bg-slate-950/65 px-2 py-2 text-center font-mono tabular-nums">
        <div>
          <div className="text-[9.5px] text-slate-400 uppercase">İnsan Gücü</div>
          <div className="text-xs font-bold text-slate-100">
            {econSnap.manpower.toLocaleString('tr-TR')}
          </div>
        </div>
        <div>
          <div className="text-[9.5px] text-slate-400 uppercase">Hazine</div>
          <div className="text-xs font-bold text-amber-300">
            ${Math.round(econSnap.treasury).toLocaleString('tr-TR')}M
          </div>
        </div>
        <div>
          <div className="text-[9.5px] text-slate-400 uppercase">Petrol / Çelik</div>
          <div className="text-xs font-bold text-sky-300">
            {oilStock} / {steelStock}
          </div>
        </div>
        <div>
          <div className="text-[9.5px] text-slate-400 uppercase">Toplam Güç</div>
          <div className="text-xs font-bold text-emerald-300">
            {milSnap.totalCombatPower} ({milSnap.brigades.length} Birlik)
          </div>
        </div>
        <div>
          <div className="text-[9.5px] text-slate-400 uppercase">Hava Savunma</div>
          <div className="text-xs font-bold text-amber-200">
            {milSnap.totalAirDefensePower} · {milSnap.readyMissileBatteries} Füze
          </div>
        </div>
      </div>

      {/* 2 MAIN TABS: [1. Ordu & Tugay Oluşturma] & [2. Savaş & Cephe Harekatı] */}
      <div className="grid shrink-0 grid-cols-2 border-b border-slate-400/18 bg-slate-950/50">
        <button
          type="button"
          data-testid="military-tab-recruitment"
          onClick={() => {
            setMainTab('recruitment');
            setStatusMessage(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold tracking-wide transition-colors ${
            mainTab === 'recruitment'
              ? 'border-sky-400 bg-sky-500/12 text-white'
              : 'border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
          }`}
        >
          <Swords className="h-3.5 w-3.5 text-sky-300" />
          1. Ordu & Tugay Oluşturma
        </button>
        <button
          type="button"
          data-testid="military-tab-operations"
          onClick={() => {
            setMainTab('operations');
            setStatusMessage(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold tracking-wide transition-colors ${
            mainTab === 'operations'
              ? 'border-rose-400 bg-rose-500/12 text-white'
              : 'border-transparent text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5 text-rose-400" />
          2. Savaş & Cephe Harekatı
          {milSnap.wars.length > 0 && (
            <span className="font-mono text-[10px] font-bold text-rose-300">
              ({milSnap.wars.length})
            </span>
          )}
        </button>
      </div>

      {statusMessage && (
        <div
          className={`mx-4 mt-3 shrink-0 rounded-lg border px-3 py-2 text-xs ${
            statusMessage.kind === 'ok'
              ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
              : 'border-rose-400/35 bg-rose-500/12 text-rose-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* TAB 1: ORDU & TUGAY OLUŞTURMA */}
      {mainTab === 'recruitment' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* 4 Force Command Sub-Tabs */}
          <div className="grid shrink-0 grid-cols-4 gap-1.5 border-b border-slate-400/15 bg-slate-950/40 px-4 py-2.5">
            {FORCE_BRANCHES.map((branch) => {
              const active = branchTab === branch.id;
              const unitCount = getUnitsByBranch(branch.id).length;
              return (
                <button
                  key={branch.id}
                  type="button"
                  data-testid={`branch-tab-${branch.id}`}
                  onClick={() => {
                    setBranchTab(branch.id);
                    setStatusMessage(null);
                  }}
                  className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-sky-400/55 bg-sky-500/16 text-white'
                      : 'border-slate-400/15 bg-slate-900/55 text-slate-400 hover:border-slate-400/35 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-bold">{branch.shortName}</span>
                    <span className="font-mono text-[10px] text-slate-400">{unitCount}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
            {/* Deployment Mode & Base Selector Bar */}
            <div className="rounded-xl border border-slate-400/16 bg-slate-950/75 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div
                    className="text-[11px] font-bold tracking-wide uppercase"
                    style={{ color: branchMeta.accentHex }}
                  >
                    {branchMeta.name}
                  </div>
                  <p className="text-[11px] text-slate-400">{branchMeta.description}</p>
                </div>

                <div className="flex rounded-lg border border-slate-400/20 bg-slate-900/90 p-0.5 text-[11px]">
                  <button
                    type="button"
                    data-testid="deploy-mode-new"
                    onClick={() => setDeployMode('new')}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      deployMode === 'new'
                        ? 'bg-sky-500/25 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Yeni Bağımsız Tugay
                  </button>
                  <button
                    type="button"
                    data-testid="deploy-mode-attach"
                    disabled={branchBrigades.length === 0}
                    onClick={() => setDeployMode('attach')}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      deployMode === 'attach'
                        ? 'bg-emerald-500/25 text-emerald-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Mevcut Tugaya Ekle
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {deployMode === 'new' ? (
                  <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                    Konuşlanma Üssü / İl
                    <select
                      value={selectedBaseId}
                      onChange={(e) => setSelectedBaseId(e.target.value)}
                      className="rounded-lg border border-slate-400/25 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      {milSnap.bases
                        .filter((b) => (branchTab === 'navy' ? b.coastal : true))
                        .map((base) => (
                          <option key={base.id} value={base.id}>
                            {base.name} {base.coastal ? '(Kıyı / Tersane)' : ''}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : (
                  <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                    Takviye Eklenecek Tugay / Filo
                    <select
                      value={targetBrigadeId}
                      onChange={(e) => setTargetBrigadeId(e.target.value)}
                      className="rounded-lg border border-slate-400/25 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      {branchBrigades.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.provinceName} (Güç: {computeBrigadeStats(b).powerRating})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div className="flex items-end justify-between rounded-lg border border-slate-400/12 bg-slate-900/55 px-3 py-1.5 text-[11px]">
                  <span className="text-slate-400">Aktif Tersane / Kıyı Durumu</span>
                  <span className="font-mono font-semibold text-slate-200 tabular-nums">
                    {milSnap.isLandlocked
                      ? 'Kara Ülkesi (Deniz Kilitli)'
                      : `${milSnap.shipyardCount} Tersane Hazır`}
                  </span>
                </div>
              </div>
            </div>

            {/* Landlocked Warning for Navy Tab */}
            {branchTab === 'navy' && milSnap.isLandlocked && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  {playerCountry.name} denize kıyısı olmayan bir ülkedir. Deniz Kuvvetleri birimleri
                  yalnızca kıyı illeri ve tersanesi bulunan ülkelerde üretilebilir.
                </span>
              </div>
            )}

            {/* Real-Photograph Unit Cards Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {branchUnits.map((unit) => {
                const canAfford =
                  econSnap.treasury >= unit.treasuryCost &&
                  econSnap.manpower >= unit.manpowerCost &&
                  oilStock >= unit.oilCost &&
                  steelStock >= unit.steelCost;

                let lockedReason: string | null = null;
                if (unit.navalOnly && milSnap.isLandlocked) {
                  lockedReason = 'Kıyı & Tersane Gerekli (Kilitli)';
                } else if (unit.navalOnly && milSnap.shipyardCount <= 0) {
                  lockedReason = 'Aktif Tersane Yok';
                }

                const actionLabel =
                  deployMode === 'attach'
                    ? 'Seçili Tugaya Takviye Eğit'
                    : 'Yeni Tugay / Filo Oluştur';

                return (
                  <MilitaryUnitCard
                    key={unit.id}
                    unit={unit}
                    canAfford={canAfford}
                    lockedReason={lockedReason}
                    actionLabel={actionLabel}
                    onTrain={handleTrainUnit}
                  />
                );
              })}
            </div>

            {/* Active Training Queue */}
            {milSnap.trainingQueue.length > 0 && (
              <div className="rounded-xl border border-slate-400/18 bg-slate-950/75 p-3">
                <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-200 uppercase">
                  Aktif Üretim & Eğitim Kuyruğu ({milSnap.trainingQueue.length})
                </h3>
                <div className="space-y-2">
                  {milSnap.trainingQueue.map((job) => {
                    const pct = Math.min(100, Math.round((job.progressDays / job.totalDays) * 100));
                    return (
                      <div
                        key={job.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-400/12 bg-slate-900/70 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-white">
                              {job.unitName}
                            </span>
                            <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                              {job.progressDays}/{job.totalDays}g (%{pct})
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-400">
                            {job.mode === 'attach' && job.targetBrigadeName
                              ? `Takviye → ${job.targetBrigadeName}`
                              : `Yeni Birlik → ${job.provinceName}`}
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full bg-sky-400 transition-all"
                              style={{ width: `${Math.max(5, pct)}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => militaryStore.cancelTrainingJob(job.id)}
                          title="Üretimi İptal Et (%70 İade)"
                          className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Deployed Brigades Quick Roster */}
            <div className="rounded-xl border border-slate-400/18 bg-slate-950/75 p-3">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                  Haritada Konuşlu Birlikler ({milSnap.brigades.length})
                </h3>
                <span className="text-[10.5px] text-slate-400">
                  Komuta etmek için tıklayın veya haritadaki tugay rozetine basın
                </span>
              </div>
              <div className="divide-y divide-slate-400/12">
                {milSnap.brigades.map((brg) => {
                  const st = computeBrigadeStats(brg);
                  const bm = FORCE_BRANCH_BY_ID[brg.branch];
                  const isSel = selectedBrigadeId === brg.id;
                  return (
                    <button
                      key={brg.id}
                      type="button"
                      onClick={() => {
                        onSelectBrigade(brg.id);
                        onFocusCoords(brg.lon, brg.lat, 2.35);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-2 py-2 text-left transition-colors ${
                        isSel ? 'bg-sky-500/15' : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono text-[10px] font-bold"
                            style={{ color: bm.accentHex }}
                          >
                            {bm.badgeCode}
                          </span>
                          <span className="truncate text-xs font-semibold text-white">
                            {brg.name}
                          </span>
                        </div>
                        <div className="truncate text-[10.5px] text-slate-400">
                          {brg.provinceName} · {st.totalBattalions} Tabur/Filo
                          {brg.fortified ? ' · Tahkimatlı' : ''}
                          {brg.movement ? ` · İntikal → ${brg.movement.targetProvinceName}` : ''}
                          {brg.airMission
                            ? ` · ${brg.airMission.kind === 'airstrike' ? 'Hava Taarruzu' : 'Hava Devriyesi'} → ${brg.airMission.targetName}`
                            : ''}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                        <div className="font-bold text-amber-300">{st.powerRating}</div>
                        <div className="text-[10px] text-emerald-300">HP %{brg.hpPct}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SAVAŞ & CEPHE HAREKATI */}
      {mainTab === 'operations' && (
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          {/* Active Battles Live Command Cards */}
          {milSnap.battles.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold tracking-wide text-rose-300 uppercase">
                Aktif Cephe Muharebeleri ({milSnap.battles.length})
              </h3>
              {milSnap.battles.map((battle) => (
                <div
                  key={battle.id}
                  data-testid={`active-battle-${battle.enemyCountryId}`}
                  className={`rounded-xl border bg-slate-950/90 p-3.5 ${
                    battle.domain === 'naval' ? 'border-sky-400/45' : 'border-rose-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CountryFlag
                        iso2={battle.enemyIso2}
                        title={battle.enemyName}
                        className="h-4 w-6 rounded-[2px] border border-white/20"
                      />
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-white">
                          <span>
                            {battle.provinceName} — {battle.enemyName} Cephesi
                          </span>
                          {battle.domain === 'naval' && (
                            <span className="font-mono text-[10px] font-bold text-sky-300 uppercase">
                              · DENİZ MUHAREBESİ
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          {getTerrainLabel(battle.terrain)} · Gün {battle.daysElapsed}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold uppercase ${
                        battle.status === 'victory'
                          ? 'text-emerald-300'
                          : battle.status === 'defeat'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {battle.status === 'victory'
                        ? 'ZAFER'
                        : battle.status === 'defeat'
                          ? 'PÜSKÜRTÜLDÜ'
                          : `CANLI %${Math.round(battle.progressPct)}`}
                    </span>
                  </div>

                  {/* Attacking vs Defending Live Power Bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="font-bold text-emerald-300">
                        Saldıran Güç: {battle.attackerPower}
                      </span>
                      <span className="font-bold text-rose-300">
                        Savunan Güç: {battle.defenderPower}
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="bg-emerald-500 transition-all"
                        style={{ width: `${Math.max(4, Math.min(96, battle.progressPct))}%` }}
                      />
                      <div className="flex-1 bg-rose-500" />
                    </div>
                  </div>

                  {/* Tactical Modifiers Breakdown */}
                  <div className="mt-3 grid grid-cols-4 gap-2 border-t border-slate-400/12 pt-2.5 text-center font-mono text-[10.5px] tabular-nums">
                    <div>
                      <div className="text-slate-400">Hava Desteği</div>
                      <div className="font-bold text-sky-300">+%{battle.airSupportBonusPct}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Hava Sav. Kaybı</div>
                      <div className="font-bold text-rose-300">-%{battle.attackerAirLossPct}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Arazi + Tahkimat</div>
                      <div className="font-bold text-amber-300">
                        +%{battle.terrainDefenseBonusPct + battle.fortificationBonusPct}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Zayiat (Biz/Düşman)</div>
                      <div className="font-bold text-slate-200">
                        {battle.attackerCasualties}/{battle.defenderCasualties}
                      </div>
                    </div>
                  </div>

                  {battle.status === 'active' && (
                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onFocusCoords(battle.lon, battle.lat, 3.0)}
                        className="cursor-pointer rounded-lg border border-slate-400/20 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        Cepheye Odakla
                      </button>
                      <button
                        type="button"
                        data-testid={`battle-missile-${battle.enemyCountryId}`}
                        disabled={milSnap.readyMissileBatteries <= 0}
                        onClick={() => handleMissileStrike(battle.enemyCountryId, battle.id)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-500/35 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Rocket className="h-3.5 w-3.5 text-amber-300" />
                        Balistik Füze Atışı (TAYFUN)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Active Wars & Frontline Dispatch */}
          <div className="rounded-xl border border-slate-400/18 bg-slate-950/75 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                Aktif Savaş Cepheleri ({milSnap.wars.length})
              </h3>
              <span className="font-mono text-[10.5px] text-slate-400">
                Hazır TAYFUN/BORA: {milSnap.readyMissileBatteries}
              </span>
            </div>

            {milSnap.wars.length === 0 ? (
              <p className="text-xs text-slate-400">
                Şu anda aktif bir savaş bulunmuyor. Aşağıdaki sınır ve bölge ülkelerinden birine
                savaş ilan ederek cephe harekatı başlatabilirsiniz.
              </p>
            ) : (
              <div className="space-y-3">
                {milSnap.wars.map((war) => (
                  <div
                    key={war.enemyCountryId}
                    className="rounded-lg border border-rose-500/30 bg-slate-900/80 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CountryFlag
                          iso2={war.enemyIso2}
                          title={war.enemyName}
                          className="h-4 w-6 rounded-[2px] border border-white/20"
                        />
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-white">
                            <span>{war.enemyName}</span>
                            {war.blockaded && (
                              <span className="font-mono text-[10px] font-bold text-sky-300 uppercase">
                                · ABLUKA ALTINDA
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                            Garnizon: {war.enemyGarrisonPower} · Hava Sav.:{' '}
                            {war.enemyAirDefensePower}{' '}
                            {war.enemyFortified ? '· Tahkimatlı' : '· Tahkimat Kırıldı'}
                            {war.enemySeaZoneName ? ` · Deniz: ${war.enemySeaZoneName}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {war.enemyCoastal && (
                          <button
                            type="button"
                            data-testid={`war-bombard-${war.enemyCountryId}`}
                            disabled={!readyNavalFleet}
                            onClick={() => handleCoastalBombardment(war.enemyCountryId)}
                            className="flex cursor-pointer items-center gap-1 rounded-md border border-sky-400/45 bg-sky-500/20 px-2.5 py-1 text-[11px] font-bold text-sky-100 hover:bg-sky-500/35 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Anchor className="h-3 w-3 text-sky-300" />
                            Kıyı Bombardımanı
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`war-missile-${war.enemyCountryId}`}
                          disabled={milSnap.readyMissileBatteries <= 0}
                          onClick={() => handleMissileStrike(war.enemyCountryId)}
                          className="flex cursor-pointer items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-500/35 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Rocket className="h-3 w-3 text-amber-300" />
                          Füze Atışı
                        </button>
                        <button
                          type="button"
                          onClick={() => militaryStore.makePeace(war.enemyCountryId)}
                          className="cursor-pointer rounded-md border border-slate-400/25 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                        >
                          Ateşkes
                        </button>
                      </div>
                    </div>

                    {/* 1-Click Brigade Assault Dispatch */}
                    <div className="mt-2.5 border-t border-slate-400/12 pt-2">
                      <div className="mb-1.5 text-[10.5px] font-semibold text-slate-400">
                        Cepheye Tugay / Filo Sevk Et:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {combatBrigades.map((brg) => {
                          const busy = Boolean(brg.battleId || brg.movement?.orderKind === 'assault');
                          return (
                            <button
                              key={brg.id}
                              type="button"
                              disabled={busy}
                              data-testid={`dispatch-${brg.id}-${war.enemyCountryId}`}
                              onClick={() => handleDispatchAssault(brg.id, war.enemyCountryId)}
                              className="cursor-pointer rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {brg.name} ({computeBrigadeStats(brg).powerRating})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detected Enemy Naval Fleets */}
          {activeEnemyFleets.length > 0 && (
            <div className="rounded-xl border border-sky-400/30 bg-slate-950/80 p-3.5">
              <h3 className="mb-2 text-xs font-bold tracking-wide text-sky-300 uppercase">
                Tespit Edilen Düşman Donanmaları ({activeEnemyFleets.length})
              </h3>
              <div className="divide-y divide-slate-400/12">
                {activeEnemyFleets.map((fleet) => (
                  <div
                    key={fleet.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CountryFlag
                        iso2={fleet.ownerIso2}
                        title={fleet.ownerName}
                        className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-white">
                          {fleet.name}
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                          {fleet.seaZoneName} · {fleet.shipCount} Gemi · Güç {fleet.powerRating} ·
                          HP %{fleet.hpPct}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onFocusCoords(fleet.lon, fleet.lat, 2.8)}
                      className="cursor-pointer rounded-md border border-sky-400/30 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20"
                    >
                      Denizde Gör
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Neighboring Flashpoints & War Declaration */}
          <div className="rounded-xl border border-slate-400/18 bg-slate-950/75 p-3.5">
            <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-200 uppercase">
              Sınır & Bölgesel Harekat Hedefleri
            </h3>
            <div className="divide-y divide-slate-400/12">
              {milSnap.flashpoints.slice(0, 8).map((fp) => (
                <div
                  key={fp.countryId}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CountryFlag
                      iso2={fp.iso2}
                      title={fp.name}
                      className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{fp.name}</div>
                      <div className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                        {fp.distanceKm} km · Savunma ~{fp.estimatedDefensePower} · Hava Sav. ~
                        {fp.estimatedAirDefense}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onFocusCoords(fp.lon, fp.lat, 2.7)}
                      className="cursor-pointer rounded-md border border-slate-400/20 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      Haritada Gör
                    </button>
                    {fp.atWar ? (
                      <span className="font-mono text-[11px] font-bold text-rose-400">
                        SAVAŞTA
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`declare-war-${fp.countryId}`}
                        onClick={() => handleDeclareWar(fp.countryId)}
                        className="cursor-pointer rounded-md border border-rose-500/45 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/35"
                      >
                        Savaş İlan Et
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chronological Combat & Operations Log */}
          <div className="rounded-xl border border-slate-400/18 bg-slate-950/75 p-3.5">
            <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-200 uppercase">
              Genelkurmay Muharebe Raporları
            </h3>
            <div className="space-y-1.5">
              {milSnap.reports.slice(0, 10).map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-start justify-between gap-3 border-l-2 border-slate-600 py-1 pl-2.5 text-xs"
                  style={{
                    borderLeftColor:
                      rep.severity === 'victory'
                        ? '#34d399'
                        : rep.severity === 'strike'
                          ? '#fbbf24'
                          : rep.severity === 'warning'
                            ? '#fb7185'
                            : '#38bdf8',
                  }}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100">{rep.title}</div>
                    <div className="text-[11px] text-slate-400">{rep.detail}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                    G{rep.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
