import React, { useEffect, useState } from 'react';
import type { MilitaryUnitDef } from '../game/militaryData';
import { MILITARY_UNIT_PHOTOS } from './militaryPhotos';

interface MilitaryUnitCardProps {
  unit: MilitaryUnitDef;
  canAfford: boolean;
  lockedReason?: string | null;
  actionLabel: string;
  onTrain: (unitId: MilitaryUnitDef['id']) => void;
}

export const MilitaryUnitCard: React.FC<MilitaryUnitCardProps> = ({
  unit,
  canAfford,
  lockedReason,
  actionLabel,
  onTrain,
}) => {
  const photo = MILITARY_UNIT_PHOTOS[unit.id];
  const [imgSrc, setImgSrc] = useState(photo.src);

  useEffect(() => {
    setImgSrc(photo.src);
  }, [photo.src]);

  const disabled = Boolean(lockedReason) || !canAfford;

  return (
    <article
      data-testid={`unit-card-${unit.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-400/18 bg-slate-950/85 transition-colors hover:border-sky-400/40"
    >
      {/* Full-bleed real military photograph */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
        <img
          src={imgSrc}
          alt={photo.alt}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (imgSrc !== photo.fallbackSrc) {
              setImgSrc(photo.fallbackSrc);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent" />
        <div className="absolute right-2.5 bottom-2 left-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
              {unit.designation}
            </div>
            <h4 className="truncate text-[13px] leading-tight font-bold text-white">
              {unit.name}
            </h4>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-200 tabular-nums">
            {unit.buildDays}g
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
        <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-400">
          {unit.roleSummary}
        </p>

        {/* 4 Combat Stats (clean unboxed tabular grid) */}
        <div className="grid grid-cols-4 gap-1 border-y border-slate-400/12 py-2 text-center">
          <div>
            <div className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">
              Saldırı
            </div>
            <div className="font-mono text-xs font-bold text-rose-300 tabular-nums">
              {unit.attack}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">
              Savunma
            </div>
            <div className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
              {unit.defense}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">
              Hız
            </div>
            <div className="font-mono text-xs font-bold text-sky-300 tabular-nums">
              {unit.speed}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">
              Delicilik
            </div>
            <div className="font-mono text-xs font-bold text-amber-300 tabular-nums">
              {unit.piercing}
            </div>
          </div>
        </div>

        {/* Production Costs + Train Button */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[10.5px] text-slate-300 tabular-nums">
            <span className="text-amber-300">${unit.treasuryCost}M</span>
            <span>{unit.manpowerCost.toLocaleString('tr-TR')} İG</span>
            <span>{unit.oilCost} Petrol</span>
            <span>{unit.steelCost} Çelik</span>
          </div>

          <button
            type="button"
            disabled={disabled}
            data-testid={`train-unit-${unit.id}`}
            onClick={() => onTrain(unit.id)}
            className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              lockedReason
                ? 'cursor-not-allowed border-slate-700/60 bg-slate-900/70 text-slate-500'
                : !canAfford
                  ? 'cursor-not-allowed border-rose-500/25 bg-rose-950/30 text-rose-300/70'
                  : 'border-sky-400/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/35'
            }`}
          >
            {lockedReason ? lockedReason : actionLabel}
          </button>
        </div>
      </div>
    </article>
  );
};
