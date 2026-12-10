import React, { useEffect, useState } from 'react';
import { FACILITY_PHOTOS } from './facilityPhotos';
import type { MapBuildToolId } from '../game/economyData';

export interface FacilityImageCardProps {
  toolId: MapBuildToolId;
  title: string;
  subtitle: string;
  description: string;
  /** Top-right overlay readout on the photo, e.g. "68 Mevcut" or "Faz 3/5" */
  countLabel: string;
  /** Bottom-left overlay readout on the photo, e.g. "+3,2 GW" or "+24/g Gıda" */
  outputLabel: string;
  /** Bottom-right overlay readout on the photo, e.g. "16 gün" */
  durationLabel: string;
  /** Cost summary line, e.g. "$125M · 45 Beton · 40 Çelik" */
  costSummary: string;
  /** Geographic or operational requirement line */
  regionNote: string;
  /** Whether construction is locked (e.g. landlocked shipyard or absent resource) */
  locked?: boolean;
  lockReason?: string;
  /** Primary map-selection build button */
  primaryLabel?: string;
  primaryDisabled?: boolean;
  onLaunchMapBuild: () => void;
  /** Optional secondary action (e.g. quick panel build or jump to auto-import) */
  secondaryLabel?: string;
  secondaryDisabled?: boolean;
  secondaryTone?: 'neutral' | 'sky';
  onSecondaryAction?: () => void;
  /** Test identifiers preserved for automated QA */
  cardTestId?: string;
  primaryTestId?: string;
  secondaryTestId?: string;
  lockNoticeTestId?: string;
}

/**
 * High-contrast, photography-first facility construction card.
 * Zero decorative line icons — leads with a 16:9 real-world industrial photograph
 * (`<img>`, `object-cover`, `rounded-xl`) with guaranteed local photographic fallback on error.
 */
export const FacilityImageCard: React.FC<FacilityImageCardProps> = React.memo(
  ({
    toolId,
    title,
    subtitle,
    description,
    countLabel,
    outputLabel,
    durationLabel,
    costSummary,
    regionNote,
    locked = false,
    lockReason,
    primaryLabel = 'Haritada İl Seç & Kur',
    primaryDisabled = false,
    onLaunchMapBuild,
    secondaryLabel,
    secondaryDisabled = false,
    secondaryTone = 'neutral',
    onSecondaryAction,
    cardTestId,
    primaryTestId,
    secondaryTestId,
    lockNoticeTestId,
  }) => {
    const photo = FACILITY_PHOTOS[toolId];
    const [imgSrc, setImgSrc] = useState<string>(photo.primaryUrl);
    const [usedFallback, setUsedFallback] = useState(false);

    useEffect(() => {
      setImgSrc(photo.primaryUrl);
      setUsedFallback(false);
    }, [photo.primaryUrl]);

    const handleImgError = () => {
      if (!usedFallback && photo.fallbackUrl && imgSrc !== photo.fallbackUrl) {
        setUsedFallback(true);
        setImgSrc(photo.fallbackUrl);
      }
    };

    return (
      <article
        data-facility-card={toolId}
        data-testid={cardTestId}
        className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${
          locked
            ? 'border-slate-700/50 bg-[#081122]/80'
            : 'border-slate-400/20 bg-[#0a1529]/95 hover:border-sky-400/40'
        }`}
      >
        {/* Real-World Facility Photograph Banner (16:9, object-cover, rounded-xl top) */}
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-slate-950">
          <img
            src={imgSrc}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={handleImgError}
            className={`h-full w-full rounded-t-xl object-cover transition-transform duration-300 ${
              locked ? 'opacity-55 grayscale-[45%]' : 'group-hover:scale-[1.03]'
            }`}
          />

          {/* Measured dark scrim for crisp WCAG AA readability over any photo luminance */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060d1b]/95 via-[#060d1b]/30 to-[#060d1b]/35"
          />

          {/* Top Bar: Quiet Category Kicker + Owned Count / Phase */}
          <div className="absolute inset-x-3 top-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="truncate text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              {photo.categoryLabel}
            </span>
            <span className="font-mono-num shrink-0 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10.5px] font-bold text-amber-200 backdrop-blur-xs">
              {countLabel}
            </span>
          </div>

          {/* Bottom Scrim Metrics: Output & Build Time */}
          <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
            <span className="font-mono-num text-xs font-bold text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {outputLabel}
            </span>
            <span className="font-mono-num text-[11px] font-semibold text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {durationLabel}
            </span>
          </div>
        </div>

        {/* Clean Unboxed Typographic Body */}
        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="text-[11px] font-medium text-sky-300/90">{subtitle}</div>
            <h3 className="font-display mt-0.5 text-[15px] leading-snug font-bold text-slate-50">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300/90">{description}</p>

            {/* Unboxed Tabular Cost & Geographic Metadata */}
            <div className="mt-3 space-y-1 border-t border-slate-400/12 pt-2.5 text-[11.5px]">
              <div className="font-mono-num font-semibold text-amber-200/95">{costSummary}</div>
              <div className="text-[11px] text-slate-400">{regionNote}</div>
            </div>
          </div>

          {/* Lock Explanation OR Map-Build Action Row */}
          <div className="mt-3.5 pt-1">
            {locked ? (
              <div className="space-y-2">
                {lockReason && (
                  <p
                    data-testid={lockNoticeTestId}
                    className="rounded-lg border border-amber-400/30 bg-amber-950/35 px-3 py-2 text-[11px] font-medium text-amber-200"
                  >
                    {lockReason}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={primaryTestId}
                    disabled
                    className="flex-1 cursor-not-allowed rounded-lg border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-semibold whitespace-nowrap text-slate-500"
                  >
                    {primaryLabel}
                  </button>
                  {secondaryLabel && onSecondaryAction && (
                    <button
                      type="button"
                      data-testid={secondaryTestId}
                      onClick={onSecondaryAction}
                      className="cursor-pointer rounded-lg border border-sky-400/45 bg-sky-500/20 px-3 py-2 text-xs font-semibold whitespace-nowrap text-sky-100 transition-colors hover:bg-sky-500/30 focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
                    >
                      {secondaryLabel}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid={primaryTestId}
                  data-map-build-launch={toolId}
                  disabled={primaryDisabled}
                  onClick={onLaunchMapBuild}
                  className={`flex-1 rounded-lg border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                    primaryDisabled
                      ? 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500'
                      : 'cursor-pointer border-emerald-400/50 bg-emerald-500/20 text-emerald-50 hover:border-emerald-300/70 hover:bg-emerald-500/30'
                  }`}
                >
                  {primaryLabel}
                </button>
                {secondaryLabel && onSecondaryAction && (
                  <button
                    type="button"
                    data-testid={secondaryTestId}
                    disabled={secondaryDisabled}
                    onClick={onSecondaryAction}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                      secondaryDisabled
                        ? 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500'
                        : secondaryTone === 'sky'
                          ? 'cursor-pointer border-sky-400/45 bg-sky-500/18 text-sky-100 hover:bg-sky-500/28'
                          : 'cursor-pointer border-slate-500/35 bg-slate-900/90 text-slate-200 hover:border-slate-400/50 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {secondaryLabel}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }
);

FacilityImageCard.displayName = 'FacilityImageCard';
