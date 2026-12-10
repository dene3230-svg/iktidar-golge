import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Anchor,
  Crosshair,
  GitMerge,
  Navigation,
  Plane,
  Radar,
  Rocket,
  Scissors,
  Shield,
  X,
} from 'lucide-react';
import {
  computeBrigadeStats,
  FORCE_BRANCH_BY_ID,
  MILITARY_UNIT_BY_ID,
} from '../game/militaryData';
import type { MilitaryStore } from '../game/militaryStore';
import { CountryFlag } from './CountryFlag';

export type BrigadeOrderMode = 'smart_move' | 'move' | 'attack' | 'air_patrol' | 'air_strike' | null;

interface BrigadeCommandBarProps {
  militaryStore: MilitaryStore;
  selectedBrigadeId: string;
  orderMode: BrigadeOrderMode;
  feedback: { kind: 'ok' | 'err'; text: string } | null;
  onSetOrderMode: (mode: BrigadeOrderMode) => void;
  onSelectBrigade: (id: string | null) => void;
  onFocusCoords: (lon: number, lat: number) => void;
  onFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
}

export const BrigadeCommandBar: React.FC<BrigadeCommandBarProps> = ({
  militaryStore,
  selectedBrigadeId,
  orderMode,
  feedback,
  onSetOrderMode,
  onSelectBrigade,
  onFocusCoords,
  onFeedback,
}) => {
  const milSnap = useSyncExternalStore(militaryStore.subscribe, militaryStore.getSnapshot);
  const [mergeOpen, setMergeOpen] = useState(false);

  const brigade = milSnap.brigades.find((b) => b.id === selectedBrigadeId) ?? null;

  const mergeCandidates = useMemo(() => {
    if (!brigade) return [];
    return milSnap.brigades.filter(
      (b) => b.id !== brigade.id && b.branch === brigade.branch && !b.battleId
    );
  }, [milSnap.brigades, brigade]);

  if (!brigade) return null;

  const stats = computeBrigadeStats(brigade);
  const branchMeta = FORCE_BRANCH_BY_ID[brigade.branch];
  const activeWar = milSnap.wars[0] ?? null;
  const coastalWar = milSnap.wars.find((w) => w.enemyCoastal) ?? null;

  const handleToggleFortify = () => {
    const res = militaryStore.toggleFortifyBrigade(brigade.id);
    onFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? brigade.fortified
          ? `${brigade.name} hareketli düzene geçti.`
          : `${brigade.name} tahkimat aldı (+%35 Savunma).`
        : (res.reason ?? 'İşlem başarısız.'),
    });
  };

  const handleSplit = () => {
    const res = militaryStore.splitBrigade(brigade.id);
    onFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? `${brigade.name} iki bağımsız birliğe bölündü.`
        : (res.reason ?? 'Bölme başarısız.'),
    });
  };

  const handleMergeWith = (targetId: string) => {
    const res = militaryStore.mergeBrigades(brigade.id, targetId);
    setMergeOpen(false);
    if (res.ok && res.brigadeId) {
      onSelectBrigade(res.brigadeId);
      onFeedback({ kind: 'ok', text: 'Birlikler tek komuta altında birleştirildi.' });
    } else {
      onFeedback({ kind: 'err', text: res.reason ?? 'Birleştirme başarısız.' });
    }
  };

  const handleLaunchMissile = () => {
    if (!activeWar) {
      onFeedback({
        kind: 'err',
        text: 'Balistik füze atışı için önce Savaş & Cephe sekmesinden bir cephe açın.',
      });
      return;
    }
    const res = militaryStore.launchBallisticMissileStrike(activeWar.enemyCountryId);
    onFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? `${activeWar.enemyName} hedeflerine TAYFUN / BORA balistik füze atışı icra edildi!`
        : (res.reason ?? 'Füze atışı gerçekleştirilemedi.'),
    });
  };

  const handleNavalBombardment = () => {
    if (!coastalWar) {
      onFeedback({
        kind: 'err',
        text: 'Kıyı bombardımanı ve deniz ablukası için denize kıyısı olan bir ülkeyle savaş halinde olmalısınız.',
      });
      return;
    }
    const res = militaryStore.orderNavalBombardment(brigade.id, coastalWar.enemyCountryId);
    onFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? `${brigade.name}, ${coastalWar.enemyName} kıyı tahkimatlarını ateş altına aldı ve deniz ablukası kurdu!`
        : (res.reason ?? 'Kıyı bombardımanı gerçekleştirilemedi.'),
    });
  };

  const orderPromptText = (() => {
    if (orderMode === 'smart_move') {
      if (brigade.branch === 'navy') {
        return 'Çift Tıklama Harekat Modu: Yeşil açık deniz sektörüne intikal edin veya kırmızı düşman filosuna taarruz başlatın (İptal: ESC)';
      }
      if (brigade.branch === 'air') {
        return 'Çift Tıklama Harekat Modu: Yeşil kendi hava üslerinize transfer olun veya kırmızı düşman hedeflerine hava saldırısı yapın (İptal: ESC)';
      }
      return 'Çift Tıklama Harekat Modu: Yeşil dost/müttefik illere intikal edin, kırmızı savaş halindeki düşman illerine taarruz başlatın (İptal: ESC)';
    }
    if (orderMode === 'move') {
      if (brigade.branch === 'navy') {
        return 'Haritada deniz filosunun intikal edeceği deniz bölgesini (açık su sektörünü) tıklayın...';
      }
      if (brigade.branch === 'air') {
        return 'Haritada hava filosunun konuşlanacağı yeni hava üssü şehrini tıklayın...';
      }
      return 'Haritada kara birliğinin intikal edeceği hedef kara ilini tıklayın...';
    }
    if (orderMode === 'attack') {
      if (brigade.branch === 'navy') {
        return 'Haritada düşman donanmasını veya savaş halindeki kıyı deniz sektörünü tıklayın...';
      }
      return 'Haritada taarruz edilecek düşman ülkeyi veya sınır ilini tıklayın...';
    }
    if (orderMode === 'air_patrol') {
      return 'Haritada hava devriyesi icra edilecek herhangi bir KARA ilini veya DENİZ bölgesini tıklayın...';
    }
    if (orderMode === 'air_strike') {
      return 'Haritada hava saldırısı düzenlenecek düşman KARA hedefini veya DENİZ filosunu tıklayın...';
    }
    return '';
  })();

  const moveButtonLabel =
    brigade.branch === 'navy'
      ? 'Deniz İntikali'
      : brigade.branch === 'air'
        ? 'Üs Transferi'
        : 'İntikal Ettir';

  return (
    <aside
      data-testid="brigade-command-bar"
      aria-label="Tugay Komuta Çubuğu"
      className="hoi-panel pointer-events-auto fixed bottom-4 left-1/2 z-30 w-[720px] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-xl border border-slate-400/25 p-3 shadow-2xl"
    >
      {/* Top Identity Row */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-400/15 pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <CountryFlag
            iso2={brigade.ownerIso2}
            title={brigade.ownerName}
            className="h-5 w-7 shrink-0 rounded-[2px] border border-white/20"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-display text-sm font-bold text-white">
                {brigade.name}
              </h3>
              <span
                className="font-mono text-[10px] font-bold uppercase"
                style={{ color: branchMeta.accentHex }}
              >
                {branchMeta.shortName}
              </span>
            </div>
            <div className="truncate text-[11px] text-slate-400">
              Konum: <span className="text-slate-200">{brigade.provinceName}</span>
              {brigade.movement && (
                <span className="ml-2 text-sky-300">
                  → {brigade.movement.targetProvinceName} (
                  {Math.max(1, brigade.movement.totalDays - brigade.movement.elapsedDays)}g
                  {brigade.movement.embarkedSeaTransit ? ' · Deniz Aşırı' : ''})
                </span>
              )}
              {brigade.airMission && (
                <span
                  className={`ml-2 ${
                    brigade.airMission.kind === 'airstrike' ? 'text-amber-300' : 'text-sky-300'
                  }`}
                >
                  · {brigade.airMission.kind === 'airstrike' ? 'Hava Taarruzu' : 'Hava Devriyesi'} →{' '}
                  {brigade.airMission.targetName} ({brigade.airMission.remainingDays}g)
                </span>
              )}
              {brigade.fortified && (
                <span className="ml-2 text-sky-300">· Tahkimatlı (+%35 Savunma)</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right font-mono tabular-nums">
            <div className="text-[10px] text-slate-400 uppercase">Güç / HP</div>
            <div className="text-xs font-bold text-amber-300">
              {stats.powerRating}{' '}
              <span className="text-emerald-300">· %{brigade.hpPct}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onSetOrderMode(null);
              onSelectBrigade(null);
            }}
            aria-label="Komuta Çubuğunu Kapat"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Battalion Composition Line */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
        {brigade.units.map((u) => (
          <span key={u.unitId} className="font-mono text-[11px] tabular-nums">
            <strong className="text-white">{u.count}x</strong>{' '}
            {MILITARY_UNIT_BY_ID[u.unitId]?.shortName ?? u.unitId}
          </span>
        ))}
        <span className="ml-auto font-mono text-[10.5px] text-slate-400 tabular-nums">
          Saldırı {stats.attack} · Savunma {stats.defense} · Hız {stats.speed}
        </span>
      </div>

      {/* Interactive Order Banner */}
      {orderMode && (
        <div
          data-testid="brigade-order-banner"
          className="mt-2 flex items-center justify-between rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs text-sky-100"
        >
          <span>{orderPromptText}</span>
          <button
            type="button"
            onClick={() => onSetOrderMode(null)}
            className="cursor-pointer text-[11px] font-semibold text-sky-300 underline"
          >
            İptal
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`mt-2 rounded-lg border px-3 py-1.5 text-xs ${
            feedback.kind === 'ok'
              ? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-200'
              : 'border-rose-400/35 bg-rose-500/12 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Merge selector dropdown */}
      {mergeOpen && (
        <div className="mt-2 rounded-lg border border-slate-400/20 bg-slate-950/90 p-2">
          <div className="mb-1.5 text-[11px] font-semibold text-slate-300">
            Birleştirilecek {branchMeta.shortName} Birliğini Seçin:
          </div>
          {mergeCandidates.length === 0 ? (
            <div className="text-[11px] text-slate-500">
              Aynı kuvvet komutanlığında birleştirilebilecek başka uygun birlik yok.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {mergeCandidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => handleMergeWith(cand.id)}
                  className="cursor-pointer rounded-md border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-100 hover:bg-sky-500/30"
                >
                  {cand.name} ({cand.provinceName})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="brigade-btn-move"
          onClick={() => onSetOrderMode(orderMode === 'move' ? null : 'move')}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            orderMode === 'move'
              ? 'border-sky-300 bg-sky-500/35 text-white'
              : 'border-slate-400/20 bg-slate-900/80 text-slate-200 hover:border-sky-400/45 hover:text-white'
          }`}
        >
          <Navigation className="h-3.5 w-3.5 text-sky-300" />
          {moveButtonLabel}
        </button>

        {/* Land & Navy direct Assault */}
        {(brigade.branch === 'land' || brigade.branch === 'navy') && (
          <button
            type="button"
            data-testid="brigade-btn-attack"
            onClick={() => onSetOrderMode(orderMode === 'attack' ? null : 'attack')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              orderMode === 'attack'
                ? 'border-rose-300 bg-rose-500/35 text-white'
                : 'border-rose-500/35 bg-rose-950/45 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5 text-rose-300" />
            {brigade.branch === 'navy' ? 'Deniz Taarruzu' : 'Saldırı Emri'}
          </button>
        )}

        {/* Navy Coastal Bombardment & Sea Blockade */}
        {brigade.branch === 'navy' && (
          <button
            type="button"
            data-testid="brigade-btn-bombard"
            disabled={brigade.bombardCooldownDays > 0}
            onClick={handleNavalBombardment}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/20 px-2.5 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-500/35 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Anchor className="h-3.5 w-3.5 text-sky-300" />
            {brigade.bombardCooldownDays > 0
              ? `İkmal (${brigade.bombardCooldownDays}g)`
              : 'Kıyı Bombardımanı'}
          </button>
        )}

        {/* Air Force Land & Sea Air Patrol + Air Strike */}
        {brigade.branch === 'air' && (
          <>
            <button
              type="button"
              data-testid="brigade-btn-air-patrol"
              onClick={() => onSetOrderMode(orderMode === 'air_patrol' ? null : 'air_patrol')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                orderMode === 'air_patrol'
                  ? 'border-sky-300 bg-sky-500/35 text-white'
                  : 'border-sky-400/35 bg-sky-950/50 text-sky-100 hover:bg-sky-500/25'
              }`}
            >
              <Radar className="h-3.5 w-3.5 text-sky-300" />
              Hava Devriyesi
            </button>
            <button
              type="button"
              data-testid="brigade-btn-air-strike"
              onClick={() => onSetOrderMode(orderMode === 'air_strike' ? null : 'air_strike')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                orderMode === 'air_strike'
                  ? 'border-amber-300 bg-amber-500/35 text-white'
                  : 'border-amber-400/45 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
              }`}
            >
              <Plane className="h-3.5 w-3.5 text-amber-300" />
              Hava Saldırısı
            </button>
          </>
        )}

        {/* Fortify only for Land & Air Defense */}
        {(brigade.branch === 'land' || brigade.branch === 'air_defense') && (
          <button
            type="button"
            data-testid="brigade-btn-fortify"
            onClick={handleToggleFortify}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              brigade.fortified
                ? 'border-sky-400/60 bg-sky-500/25 text-sky-100'
                : 'border-slate-400/20 bg-slate-900/80 text-slate-200 hover:border-slate-300/40'
            }`}
          >
            <Shield className="h-3.5 w-3.5 text-sky-300" />
            {brigade.fortified ? 'Tahkimatı Kaldır' : 'Tahkimat (+%35)'}
          </button>
        )}

        <button
          type="button"
          data-testid="brigade-btn-merge"
          onClick={() => setMergeOpen((prev) => !prev)}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400/20 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-300/40"
        >
          <GitMerge className="h-3.5 w-3.5 text-emerald-300" />
          Birleştir
        </button>

        <button
          type="button"
          data-testid="brigade-btn-split"
          disabled={stats.totalBattalions < 2}
          onClick={handleSplit}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400/20 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-300/40 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Scissors className="h-3.5 w-3.5 text-amber-300" />
          Böl
        </button>

        {stats.hasBallisticMissiles && (
          <button
            type="button"
            data-testid="brigade-btn-missile"
            onClick={handleLaunchMissile}
            disabled={brigade.missileCooldownDays > 0}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/35 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Rocket className="h-3.5 w-3.5 text-amber-300" />
            {brigade.missileCooldownDays > 0
              ? `Füze Doluyor (${brigade.missileCooldownDays}g)`
              : 'Balistik Füze Atışı'}
          </button>
        )}

        <button
          type="button"
          onClick={() => onFocusCoords(brigade.lon, brigade.lat)}
          className="ml-auto cursor-pointer rounded-lg border border-slate-400/15 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          Haritada Odakla
        </button>
      </div>
    </aside>
  );
};
