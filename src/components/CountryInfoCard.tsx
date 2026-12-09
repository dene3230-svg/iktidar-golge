import React from 'react';
import { Crosshair, MapPin, Repeat2, X } from 'lucide-react';
import { formatGdp, formatPopulation, formatTreasury } from '../game/gameClock';
import type { CountryData, SelectedMapEntity } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';

interface CountryInfoCardProps {
  entity: SelectedMapEntity;
  isPlayerCountry: boolean;
  canSwitchToCountry: boolean;
  onFocusEntity: () => void;
  onSwitchCountry: (country: CountryData) => void;
  onClose: () => void;
}

export const CountryInfoCard: React.FC<CountryInfoCardProps> = React.memo(
  ({
    entity,
    isPlayerCountry,
    canSwitchToCountry,
    onFocusEntity,
    onSwitchCountry,
    onClose,
  }) => {
    const { country, province } = entity;

    return (
      <aside
        data-testid="country-info-card"
        aria-label={`${country.name} Bilgi Kartı`}
        className="hoi-panel fixed top-16 right-3 z-20 w-[328px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl"
      >
        {/* Top Identity Bar */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-400/15 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <CountryFlag
              iso2={country.iso2}
              title={country.name}
              className="h-5 w-8 shrink-0 rounded-[2px] border border-white/20"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display truncate text-sm font-bold tracking-wide text-slate-100">
                  {country.name}
                </h3>
                {isPlayerCountry && (
                  <span className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                    Yönetilen
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {province ? (
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{province.name}</span>
                  </span>
                ) : (
                  country.region
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bilgi Kartını Kapat"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2026 Leader & Core Stats */}
        <div className="space-y-3.5 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <LeaderPortrait
              name={country.leaderName}
              imageUrl={country.leaderImageUrl}
              accentColor={country.color}
              countryCode={country.code}
              className="h-[68px] w-[54px] shrink-0 rounded-md border border-slate-400/25"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                2026 Lideri
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold text-slate-100">
                {country.leaderName}
              </div>
              <div className="truncate text-xs text-sky-300">{country.leaderTitle}</div>
              {country.regimeType && (
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  {country.regimeType}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-400/15 pt-3">
            <div>
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Nüfus
              </div>
              <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-100">
                {formatPopulation(country.population)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                GSYİH
              </div>
              <div className="font-mono-num mt-0.5 text-xs font-semibold text-amber-200">
                {formatGdp(country.gdp)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Hazine
              </div>
              <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-100">
                {formatTreasury(country.treasury)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                İstikrar · Teknoloji
              </div>
              <div className="font-mono-num mt-0.5 text-xs font-semibold text-emerald-300">
                %{country.stability}
                <span className="mx-1.5 text-slate-500">·</span>
                <span className="text-sky-300">
                  {country.techPoints.toFixed(1).replace('.', ',')}
                </span>
              </div>
            </div>
          </div>

          {country.description && (
            <p className="line-clamp-2 border-t border-slate-400/10 pt-2.5 text-[11px] leading-relaxed text-slate-400">
              {country.description}
            </p>
          )}

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onFocusEntity}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
            >
              <Crosshair className="h-3.5 w-3.5 text-sky-400" />
              <span>Odakla</span>
            </button>
            {!isPlayerCountry && canSwitchToCountry && (
              <button
                type="button"
                onClick={() => onSwitchCountry(country)}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-sky-400/60 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-500/30"
              >
                <Repeat2 className="h-3.5 w-3.5" />
                <span>Bu Ülkeyi Yönet</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  }
);

CountryInfoCard.displayName = 'CountryInfoCard';
