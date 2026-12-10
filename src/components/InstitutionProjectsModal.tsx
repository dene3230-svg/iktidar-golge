import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Lock, Play, X } from 'lucide-react';
import { formatTreasury } from '../game/gameClock';
import type { InstitutionDef } from '../game/ministryData';
import type { ProjectRuntimeState } from '../game/ministryStore';
import type { OfficialEmblemSpec } from '../game/officialEmblems';
import { OfficialEmblem } from './OfficialEmblem';
import { ProjectPhoto } from './ProjectPhoto';

interface InstitutionProjectsModalProps {
  institution: InstitutionDef;
  institutionEmblem: OfficialEmblemSpec;
  ministryTitle: string;
  projectStates: Record<string, ProjectRuntimeState>;
  politicalPower: number;
  dailyPoliticalPowerDelta: number;
  treasury: number;
  feedbackMsg: string | null;
  onStartProject: (projectId: string, projectName: string) => void;
  onClose: () => void;
}

export const InstitutionProjectsModal: React.FC<InstitutionProjectsModalProps> = React.memo(
  ({
    institution,
    institutionEmblem,
    ministryTitle,
    projectStates,
    politicalPower,
    dailyPoliticalPowerDelta,
    treasury,
    feedbackMsg,
    onStartProject,
    onClose,
  }) => {
    // Close modal cleanly on Escape key
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const currentPP = Math.floor(politicalPower);
    const currentTreasury = Math.floor(treasury);

    let activeCount = 0;
    let completedCount = 0;
    for (const proj of institution.projects) {
      const st = projectStates[proj.id]?.status;
      if (st === 'active') activeCount += 1;
      else if (st === 'completed') completedCount += 1;
    }

    const modalContent = (
      <div
        role="presentation"
        data-testid="institution-modal-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-4 backdrop-blur-[16px]"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="institution-modal-title"
          data-testid="institution-projects-modal"
          data-modal-institution-id={institution.id}
          className="flex max-h-[88vh] w-full max-w-[960px] flex-col overflow-hidden rounded-2xl border border-slate-400/25 bg-[#071021]/95 shadow-[0_24px_80px_rgba(2,6,23,0.9)]"
        >
          {/* Sticky Glassmorphic Modal Header */}
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/18 bg-[#09152b]/95 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3.5">
              <OfficialEmblem spec={institutionEmblem} size="lg" />
              <div className="min-w-0">
                <div className="truncate text-[11px] font-semibold tracking-wide text-sky-300">
                  {ministryTitle}
                </div>
                <h2
                  id="institution-modal-title"
                  className="font-display truncate text-base font-bold text-slate-50"
                >
                  {institution.name} — Stratejik Projeler
                </h2>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {institution.role} ·{' '}
                  <span className="font-mono-num text-slate-300">
                    {institution.projects.length} Proje
                  </span>
                  {activeCount > 0 && (
                    <span className="font-mono-num ml-1.5 text-amber-300">
                      · {activeCount} Aktif
                    </span>
                  )}
                  {completedCount > 0 && (
                    <span className="font-mono-num ml-1.5 text-emerald-300">
                      · {completedCount} Tamamlandı
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3.5">
              <div className="flex items-center gap-3 rounded-lg border border-slate-400/15 bg-slate-950/60 px-3 py-1.5 text-xs">
                <div className="text-right">
                  <div className="text-[9.5px] font-medium text-slate-400">Politik Puan</div>
                  <div
                    data-testid="modal-live-pp"
                    className="font-mono-num text-xs font-bold text-purple-300"
                  >
                    {currentPP.toLocaleString('tr-TR')} PP
                    <span className="ml-1 text-[10px] font-medium text-slate-400">
                      (+{dailyPoliticalPowerDelta.toFixed(1).replace('.', ',')}/g)
                    </span>
                  </div>
                </div>
                <div className="h-6 w-px bg-slate-400/15" />
                <div className="text-right">
                  <div className="text-[9.5px] font-medium text-slate-400">Hazine</div>
                  <div
                    data-testid="modal-live-treasury"
                    className="font-mono-num text-xs font-bold text-amber-300"
                  >
                    {formatTreasury(treasury)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="close-project-modal"
                onClick={onClose}
                aria-label="Proje Penceresini Kapat"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-400/18 bg-slate-900/70 text-slate-300 transition-colors hover:border-slate-300/35 hover:bg-slate-800 hover:text-white focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Transient Feedback Strip Inside Modal */}
          {feedbackMsg && (
            <div
              role="status"
              data-testid="modal-feedback"
              className="shrink-0 border-b border-sky-400/20 bg-sky-500/14 px-5 py-2 text-[11.5px] font-medium text-sky-200"
            >
              {feedbackMsg}
            </div>
          )}

          {/* Spacious Scrollable Photo-Illustrated Project Grid */}
          <div className="flex-1 overflow-y-auto p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {institution.projects.map((proj) => {
                const pState = projectStates[proj.id] ?? {
                  status: 'idle' as const,
                  remainingDays: 0,
                  totalDays: proj.durationDays,
                };
                const isIdle = pState.status === 'idle';
                const isActive = pState.status === 'active';
                const isCompleted = pState.status === 'completed';

                const missingPP = Math.max(0, Math.ceil(proj.ppCost - politicalPower));
                const missingTreasury = Math.max(0, Math.ceil(proj.treasuryCost - currentTreasury));
                const canStart = isIdle && missingPP === 0 && missingTreasury === 0;

                const elapsedDays = isActive
                  ? Math.max(0, pState.totalDays - pState.remainingDays)
                  : 0;
                const progressPct =
                  isActive && pState.totalDays > 0
                    ? Math.min(100, Math.round((elapsedDays / pState.totalDays) * 100))
                    : 0;

                return (
                  <article
                    key={proj.id}
                    data-project-id={proj.id}
                    data-project-status={pState.status}
                    className={`flex flex-col overflow-hidden rounded-xl border transition-colors ${
                      isCompleted
                        ? 'border-emerald-400/40 bg-emerald-950/20'
                        : isActive
                          ? 'border-amber-400/45 bg-amber-950/18'
                          : 'border-slate-400/18 bg-[#0a1529]/90 hover:border-slate-300/30'
                    }`}
                  >
                    {/* Real Project Photo Banner */}
                    <div className="relative h-36 w-full shrink-0">
                      <ProjectPhoto
                        projectId={proj.id}
                        title={proj.name}
                        imageUrl={proj.imageUrl}
                        theme={proj.fallbackTheme}
                        className="h-full w-full"
                      />

                      {/* Status Overlay */}
                      {isCompleted && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-950/90 px-2 py-0.5 text-[10px] font-bold text-emerald-300 shadow">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Tamamlandı
                        </span>
                      )}
                      {isActive && (
                        <span className="font-mono-num absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-amber-400/55 bg-amber-950/90 px-2 py-0.5 text-[10px] font-bold text-amber-300 shadow">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {pState.remainingDays} gün kaldı
                        </span>
                      )}

                      {/* Bottom Agency & Duration Scrim Labels */}
                      <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono-num rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-xs">
                          {institution.shortName}
                        </span>
                        <span className="font-mono-num rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 backdrop-blur-xs">
                          {proj.durationDays} gün
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <h3 className="font-display text-[13.5px] leading-snug font-bold text-slate-50">
                          {proj.name}
                        </h3>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-300/90">
                          {proj.description}
                        </p>

                        {/* Permanent Positive (+) & Negative (-) Effect Badges */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {proj.effects.map((eff, idx) => (
                            <span
                              key={`${proj.id}-eff-${idx}`}
                              data-effect-kind={eff.kind}
                              className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] leading-tight font-semibold whitespace-nowrap ${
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

                      {/* Footer: Cost + Start Button OR Active Progress Bar OR Completed */}
                      <div className="mt-3.5 border-t border-slate-400/15 pt-3">
                        {isActive ? (
                          <div data-testid={`proj-progress-${proj.id}`} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-amber-300">
                                Proje Yürütülüyor (%{progressPct})
                              </span>
                              <span className="font-mono-num font-semibold text-slate-300">
                                {pState.remainingDays} / {pState.totalDays} gün
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-amber-400 transition-all"
                                style={{ width: `${Math.max(5, progressPct)}%` }}
                              />
                            </div>
                          </div>
                        ) : isCompleted ? (
                          <div
                            data-testid={`proj-completed-${proj.id}`}
                            className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-300"
                          >
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Kalıcı Ulusal Kazanım Aktif</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-mono-num flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                              <span
                                className={
                                  missingPP > 0
                                    ? 'font-bold text-rose-300'
                                    : 'font-semibold text-purple-300'
                                }
                              >
                                {proj.ppCost} PP
                              </span>
                              <span className="text-slate-600">·</span>
                              <span
                                className={
                                  missingTreasury > 0
                                    ? 'font-bold text-rose-300'
                                    : 'font-semibold text-amber-300'
                                }
                              >
                                ${proj.treasuryCost}M
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">{proj.durationDays}g</span>
                            </div>

                            <button
                              type="button"
                              data-start-project={proj.id}
                              disabled={!canStart}
                              onClick={() => onStartProject(proj.id, proj.name)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                                canStart
                                  ? 'cursor-pointer border-sky-400/55 bg-sky-500/22 text-sky-100 hover:bg-sky-500/32'
                                  : 'cursor-not-allowed border-slate-600/35 bg-slate-900/75 text-slate-500'
                              }`}
                            >
                              {canStart ? (
                                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                              ) : (
                                <Lock className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>
                                {canStart
                                  ? 'Projeyi Başlat'
                                  : missingPP > 0
                                    ? `${missingPP} PP Eksik`
                                    : `$${missingTreasury}M Eksik`}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );

    if (typeof document === 'undefined') return modalContent;
    return createPortal(modalContent, document.body);
  }
);

InstitutionProjectsModal.displayName = 'InstitutionProjectsModal';
