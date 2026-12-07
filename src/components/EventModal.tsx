import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { CrisisEvent, EventChoice } from '../types/game';

interface EventModalProps {
  event: CrisisEvent;
  onSelectChoice: (choice: EventChoice) => void;
  onDismiss?: () => void;
}

function formatDelta(label: string, val: number, suffix = ''): string | null {
  if (val === 0) return null;
  return `${label} ${val > 0 ? '+' : ''}${val}${suffix}`;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onSelectChoice, onDismiss }) => {
  const severityAccent =
    event.severity === 'Kritik'
      ? 'text-rose-400'
      : event.severity === 'Yüksek'
        ? 'text-[#EAB308]'
        : 'text-[#38BDF8]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-event-title"
      data-testid="event-modal"
    >
      <div className="hoi-panel flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-[8px] text-slate-100">
        <div className="warroom-topbar flex items-start justify-between gap-3 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <AlertTriangle className={`h-4 w-4 ${severityAccent}`} />
              <span className={`font-semibold ${severityAccent}`}>{event.severity} Öncelik</span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300">{event.category}</span>
            </div>
            <h2 id="crisis-event-title" className="mt-1 font-display text-lg font-bold text-white">
              {event.title}
            </h2>
          </div>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Bildirimi kapat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="space-y-4 overflow-y-auto custom-scroll p-5">
          <p className="text-sm leading-relaxed text-slate-300">{event.description}</p>

          <div className="space-y-2 pt-1">
            {event.choices.map((choice) => {
              const ef = choice.effects;
              const deltas = [
                formatDelta('Hazine', ef.treasuryDelta, 'B'),
                formatDelta('İstikrar', ef.stabilityDelta),
                formatDelta('Gölge', ef.shadowInfluenceDelta),
                formatDelta('İstihbarat', ef.intelDelta),
                formatDelta('Halk', ef.publicSupportDelta),
                formatDelta('Ordu', ef.militaryDelta),
              ].filter(Boolean);

              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onSelectChoice(choice)}
                  className="hoi-slot w-full rounded-[6px] p-3.5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-sm font-semibold text-white">{choice.label}</p>
                  <p className="mt-1 text-xs text-slate-400">{choice.summary}</p>
                  {deltas.length > 0 && (
                    <p className="mt-2 font-mono-num text-[11px] text-emerald-400">
                      {deltas.join(' · ')}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
