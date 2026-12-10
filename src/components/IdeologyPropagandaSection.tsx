import React, { useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  Megaphone,
  Target,
  Vote,
} from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import {
  POWER_SHIFT_PP_COST,
  POWER_SHIFT_SUPPORT_THRESHOLD,
  PROPAGANDA_OPERATIONS,
  TRANSITION_TURBULENCE_DAYS,
  type IdeologyBlocDef,
} from '../game/ideologyData';
import type { IdeologyStore } from '../game/ideologyStore';
import { PartyLogoBadge } from './PartyLogoBadge';

interface IdeologyPropagandaSectionProps {
  economyStore: EconomyStore;
  ideologyStore: IdeologyStore;
  onFeedback: (message: string, tone?: 'success' | 'warning') => void;
}

export const IdeologyPropagandaSection: React.FC<IdeologyPropagandaSectionProps> = React.memo(
  ({ economyStore, ideologyStore, onFeedback }) => {
    const ideoSnap = useSyncExternalStore(ideologyStore.subscribe, ideologyStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    const availablePP = Math.floor(econSnap.politicalPower);
    const availableTreasury = Math.floor(econSnap.treasury);
    const { rulingBloc, targetBloc, blocs, support, activeOperations, turbulenceDaysRemaining } =
      ideoSnap;

    const targetSupport = targetBloc ? (support[targetBloc.id] ?? 0) : 0;
    const meetsSupportThreshold = targetSupport >= POWER_SHIFT_SUPPORT_THRESHOLD;
    const missingSupport = Math.max(
      0,
      Math.round((POWER_SHIFT_SUPPORT_THRESHOLD - targetSupport) * 10) / 10
    );
    const missingShiftPP = Math.max(0, POWER_SHIFT_PP_COST - availablePP);
    const canExecuteShift =
      Boolean(targetBloc) && meetsSupportThreshold && missingShiftPP === 0;

    const handleSelectTarget = (bloc: IdeologyBlocDef) => {
      const res = ideologyStore.selectTargetBloc(bloc.id);
      if (res.ok) {
        onFeedback(
          `"${bloc.partyName}" hedef ideoloji seçildi. İktidar değişimi için desteği %${POWER_SHIFT_SUPPORT_THRESHOLD} barajına çıkarın.`,
          'success'
        );
      }
    };

    const handleRunOperation = (opId: string) => {
      const op = PROPAGANDA_OPERATIONS.find((o) => o.id === opId);
      const res = ideologyStore.runPropagandaOperation(opId);
      if (res.ok && op && targetBloc) {
        onFeedback(
          `${op.name} başlatıldı: ${targetBloc.partyName} desteği %${res.newSupportPct?.toFixed(1).replace('.', ',')} oldu (${op.sideEffectLabel}).`,
          'success'
        );
      } else if (res.reason === 'no-target') {
        onFeedback('Önce aşağıdan iktidara getirmek istediğiniz hedef partiyi seçin.', 'warning');
      } else if (res.reason === 'op-active') {
        onFeedback('Bu propaganda operasyonu şu anda sahada devam ediyor.', 'warning');
      } else if (res.reason === 'insufficient-pp') {
        onFeedback(`Yetersiz Politik Puan: ${res.missingPP} PP daha gerekiyor.`, 'warning');
      } else if (res.reason === 'insufficient-treasury') {
        onFeedback(`Yetersiz Hazine: $${res.missingTreasury}M daha gerekiyor.`, 'warning');
      }
    };

    const handlePowerShift = () => {
      const res = ideologyStore.executePowerShift();
      if (res.ok) {
        onFeedback(
          `İktidar değişti! "${res.newRulingPartyName}" hükümeti kurdu, parlamento yenilendi ve özel yasaları açıldı (-%18 İstikrar · ${TRANSITION_TURBULENCE_DAYS} gün Geçiş Dönemi Türbülansı).`,
          'success'
        );
      } else if (res.reason === 'insufficient-support') {
        onFeedback(
          `Halk desteği yetersiz: %${POWER_SHIFT_SUPPORT_THRESHOLD} barajı için +%${res.missingSupport} destek daha gerekiyor.`,
          'warning'
        );
      } else if (res.reason === 'insufficient-pp') {
        onFeedback(`Hükümet devri için ${res.missingPP} Politik Puan daha gerekiyor.`, 'warning');
      }
    };

    return (
      <section data-testid="ideology-propaganda-section" className="space-y-4">
        {/* Active Transition Turbulence Crisis Banner */}
        {turbulenceDaysRemaining > 0 && (
          <div
            data-testid="transition-turbulence-banner"
            className="flex items-start gap-2.5 rounded-lg border border-rose-400/40 bg-rose-500/14 p-3"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-200">
                  Geçiş Dönemi Türbülansı Aktif (-18% İstikrar)
                </span>
                <span className="font-mono-num rounded border border-rose-400/35 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-100">
                  {turbulenceDaysRemaining} Gün Kaldı
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-rose-200/85">
                Yeni iktidarın bürokrasiyi devralma ve koalisyon uyum süreci tamamlanana kadar
                ülke istikrarı baskı altında kalır.
              </p>
            </div>
          </div>
        )}

        {/* Current Ruling Party Banner with Official Logo */}
        <div
          data-testid="ruling-ideology-card"
          className="rounded-lg border border-amber-400/30 bg-gradient-to-br from-[#0e192f] to-[#070f1e] p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <PartyLogoBadge
                partyId={rulingBloc.logoId}
                secondaryPartyId={rulingBloc.secondaryLogoId}
                customName={rulingBloc.partyName}
                customColor={rulingBloc.color}
                size="lg"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/35">
                    <Crown className="h-3 w-3" aria-hidden="true" />
                    Mevcut İktidar
                  </span>
                  <span className="text-[11px] font-semibold text-sky-300">
                    {rulingBloc.ideologyLabel}
                  </span>
                </div>
                <h3 className="font-display mt-1 text-sm font-bold text-slate-100">
                  {rulingBloc.partyName} — {rulingBloc.leaderName}
                </h3>
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono-num text-sm font-bold text-amber-300">
                %{(support[rulingBloc.id] ?? 0).toFixed(1).replace('.', ',')}
              </div>
              <div className="text-[10px] text-slate-400">Halk Desteği</div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {rulingBloc.effects.map((eff, idx) => (
              <span
                key={`ruling-eff-${idx}`}
                className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                  eff.kind === 'positive'
                    ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                    : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                }`}
              >
                {eff.label}
              </span>
            ))}
          </div>
        </div>

        {/* 5 IDEOLOGICAL ORIENTATIONS & PARTY BLOCS */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h4 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
                İdeolojik Yönelimler &amp; Siyasi Parti Blokları
              </h4>
              <p className="text-[11px] text-slate-400">
                Her parti kalıcı avantajlar (+) ve ağır dezavantajlar (-) ile iktidara gelir.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {blocs.map((bloc) => {
              const isRuling = bloc.id === rulingBloc.id;
              const isTarget = bloc.id === targetBloc?.id;
              const pct = support[bloc.id] ?? 0;
              const barPct = Math.min(100, (pct / 60) * 100);
              const thresholdMarkPct = (POWER_SHIFT_SUPPORT_THRESHOLD / 60) * 100;

              return (
                <article
                  key={bloc.id}
                  data-ideology-bloc={bloc.id}
                  data-is-ruling={String(isRuling)}
                  data-is-target={String(isTarget)}
                  className={`rounded-lg border p-3 transition-colors ${
                    isRuling
                      ? 'border-amber-400/35 bg-[#0a1529]/90'
                      : isTarget
                        ? 'border-sky-400/50 bg-[#0b1830]/95'
                        : 'border-slate-400/16 bg-[#060d1b]/80'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    {/* Left: Real Party Official Logo + Party & Ideology Name */}
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <PartyLogoBadge
                        partyId={bloc.logoId}
                        secondaryPartyId={bloc.secondaryLogoId}
                        customName={bloc.partyName}
                        customColor={bloc.color}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h5 className="text-xs font-bold text-slate-100">{bloc.partyName}</h5>
                          <span className="text-[10.5px] font-semibold text-sky-300">
                            · {bloc.ideologyLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-400">
                          Lider: <span className="text-slate-200">{bloc.leaderName}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-400">
                          {bloc.description}
                        </p>
                      </div>
                    </div>

                    {/* Right: Status or Select Target Button */}
                    <div className="shrink-0">
                      {isRuling ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[10.5px] font-bold text-amber-200">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          İktidarda
                        </span>
                      ) : isTarget ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-500/22 px-2.5 py-1 text-[10.5px] font-bold text-sky-100">
                          <Target className="h-3 w-3" aria-hidden="true" />
                          Hedef Seçili
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-select-target={bloc.id}
                          onClick={() => handleSelectTarget(bloc)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-400/30 bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-sky-400/50 hover:bg-sky-500/18 hover:text-sky-100"
                        >
                          <Target className="h-3 w-3" aria-hidden="true" />
                          <span>Hedef İdeoloji Olarak Seç</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Permanent Advantages (+) and Heavy Disadvantages (-) */}
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {bloc.effects.map((eff, i) => (
                      <span
                        key={`${bloc.id}-eff-${i}`}
                        data-effect-kind={eff.kind}
                        className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          eff.kind === 'positive'
                            ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                            : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                        }`}
                      >
                        {eff.label}
                      </span>
                    ))}
                  </div>

                  {/* Public Support Bar with 45% Power Shift Threshold Marker */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-400">Halk Desteği</span>
                      <span
                        data-support-value={bloc.id}
                        className={`font-mono-num font-bold ${
                          pct >= POWER_SHIFT_SUPPORT_THRESHOLD
                            ? 'text-emerald-300'
                            : isTarget
                              ? 'text-sky-300'
                              : 'text-slate-200'
                        }`}
                      >
                        %{pct.toFixed(1).replace('.', ',')}
                        {!isRuling && (
                          <span className="font-normal text-slate-500">
                            {' '}
                            / %{POWER_SHIFT_SUPPORT_THRESHOLD} Barajı
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="relative mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: bloc.color,
                        }}
                      />
                      {!isRuling && (
                        <div
                          title={`İktidar Değişimi Barajı: %${POWER_SHIFT_SUPPORT_THRESHOLD}`}
                          className="absolute inset-y-0 w-0.5 bg-amber-300"
                          style={{ left: `${thresholdMarkPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* TARGET CAMPAIGN & POWER TRANSITION CONTROL CENTER */}
        <div
          data-testid="propaganda-operations-panel"
          className="space-y-3 rounded-lg border border-sky-400/25 bg-[#071123]/90 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {targetBloc ? (
                <PartyLogoBadge
                  partyId={targetBloc.logoId}
                  secondaryPartyId={targetBloc.secondaryLogoId}
                  size="sm"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/15 text-sky-300">
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <h4 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
                  {targetBloc
                    ? `${targetBloc.partyName} — Propaganda & İktidar Kampanyası`
                    : 'Propaganda, Basın & Kampanya Operasyonları'}
                </h4>
                <p className="text-[11px] text-slate-400">
                  {targetBloc
                    ? `Mevcut Destek: %${targetSupport.toFixed(1).replace('.', ',')} · Baraj: %${POWER_SHIFT_SUPPORT_THRESHOLD} + ${POWER_SHIFT_PP_COST} PP`
                    : 'Operasyon başlatmak için yukarıdan bir muhalefet partisini hedef seçin.'}
                </p>
              </div>
            </div>

            {/* Power Shift CTA Button */}
            {targetBloc && (
              <button
                type="button"
                data-testid="execute-power-shift-btn"
                disabled={!canExecuteShift}
                onClick={handlePowerShift}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${
                  canExecuteShift
                    ? 'cursor-pointer border-emerald-400/60 bg-emerald-500/25 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.2)] hover:bg-emerald-500/35'
                    : 'cursor-not-allowed border-slate-600/45 bg-slate-900/80 text-slate-400'
                }`}
              >
                <Vote className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {!meetsSupportThreshold
                    ? `İktidar Değişimi (%${missingSupport.toFixed(1).replace('.', ',')} Eksik)`
                    : missingShiftPP > 0
                      ? `${missingShiftPP} PP Eksik (${POWER_SHIFT_PP_COST} PP)`
                      : `İktidar Değişimini Gerçekleştir (${POWER_SHIFT_PP_COST} PP)`}
                </span>
              </button>
            )}
          </div>

          {targetBloc && (
            <div className="rounded-md border border-amber-400/20 bg-amber-500/8 px-2.5 py-1.5 text-[10.5px] text-amber-200/90">
              <strong>Uyarı:</strong> Erken Seçim / Hükümet Devri gerçekleştiğinde İstikrar anında{' '}
              <span className="font-mono-num font-bold text-rose-300">-18%</span> düşer (
              {TRANSITION_TURBULENCE_DAYS} gün <em>Geçiş Dönemi Türbülansı</em>), TBMM sandalye
              dağılımı yenilenir ve {targetBloc.partyName} özel yasaları açılır.
            </div>
          )}

          {/* 5 Propaganda & Press Operations */}
          <div className="space-y-2">
            {PROPAGANDA_OPERATIONS.map((op) => {
              const activeOp = activeOperations.find((a) => a.opId === op.id);
              const missingPP = Math.max(0, op.ppCost - availablePP);
              const missingCash = Math.max(0, op.treasuryCost - availableTreasury);
              const canRun =
                Boolean(targetBloc) && !activeOp && missingPP === 0 && missingCash === 0;

              return (
                <div
                  key={op.id}
                  data-propaganda-op={op.id}
                  className={`rounded-lg border p-2.5 transition-colors ${
                    activeOp
                      ? 'border-sky-400/40 bg-sky-500/10'
                      : op.severeWarning
                        ? 'border-rose-400/25 bg-[#120a14]/85'
                        : 'border-slate-400/16 bg-[#060d1b]/85'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h5 className="text-xs font-bold text-slate-100">{op.name}</h5>
                        {activeOp && (
                          <span className="font-mono-num inline-flex items-center gap-1 rounded bg-sky-500/22 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-200">
                            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                            Sahada · {activeOp.remainingDays}g kaldı
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                        {op.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-run-propaganda={op.id}
                      disabled={!canRun}
                      onClick={() => handleRunOperation(op.id)}
                      className={`shrink-0 rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        canRun
                          ? op.severeWarning
                            ? 'cursor-pointer border-rose-400/50 bg-rose-500/22 text-rose-100 hover:bg-rose-500/35'
                            : 'cursor-pointer border-sky-400/50 bg-sky-500/22 text-sky-100 hover:bg-sky-500/35'
                          : 'cursor-not-allowed border-slate-600/40 bg-slate-900/75 text-slate-500'
                      }`}
                    >
                      {!targetBloc
                        ? 'Hedef Seçin'
                        : activeOp
                          ? `Aktif (${activeOp.remainingDays}g)`
                          : missingPP > 0
                            ? `${missingPP} PP Eksik`
                            : missingCash > 0
                              ? `$${missingCash}M Eksik`
                              : 'Operasyonu Başlat'}
                    </button>
                  </div>

                  {/* Cost, Gain & Side-Effect Badges */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num rounded border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      +%{op.supportGainPct.toFixed(1).replace('.', ',')} Hedef Parti Desteği
                    </span>
                    <span className="font-mono-num rounded border border-purple-400/30 bg-purple-500/14 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                      {op.ppCost} PP
                    </span>
                    {op.treasuryCost > 0 && (
                      <span className="font-mono-num rounded border border-amber-400/30 bg-amber-500/14 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                        ${op.treasuryCost}M
                      </span>
                    )}
                    <span className="font-mono-num rounded border border-rose-400/35 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                      Yan Etki: {op.sideEffectLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }
);

IdeologyPropagandaSection.displayName = 'IdeologyPropagandaSection';
