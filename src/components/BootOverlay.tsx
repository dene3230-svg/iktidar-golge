import React from 'react';
import type { UpdateProgress } from '../services/UpdateManager';

interface BootOverlayProps {
  progress: UpdateProgress;
  error?: string | null;
  onRetry?: () => void;
}

export const BootOverlay: React.FC<BootOverlayProps> = ({ progress, error, onRetry }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080a0e] px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-6 w-64 sm:w-80">
        <img
          src="/assets/aistudio/1796668661809_77125129.jpg"
          alt="İktidar Gölge"
          referrerPolicy="no-referrer"
          className="w-full h-auto rounded-lg object-contain select-none"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 80% at 50% 50%, #000 58%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 84% 80% at 50% 50%, #000 58%, transparent 100%)',
          }}
        />
      </div>

      <div className="w-full max-w-md space-y-3">
        <p className="text-sm font-medium tracking-wide text-[#cfdbe8]">
          {error ? 'Canlı veri bağlantısı kurulamadı' : progress.message}
        </p>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#171e29]">
          <div
            className="h-full rounded-full bg-[#cf3d26] transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${Math.max(0.08, progress.progress / 100)})` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-[#7c8c9f] font-mono-num">
          <span>com.iktidargolge.app</span>
          <span>%{Math.round(progress.progress)}</span>
        </div>

        {error && onRetry && (
          <div className="pt-3">
            <p className="mb-3 text-xs text-[#e06a55]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-[#8cc4df]/50 bg-[#182230] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#8cc4df] transition-colors"
            >
              Tekrar Dene
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
