import React, { useMemo, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Anchor,
  Atom,
  Building2,
  CheckCircle2,
  Droplets,
  Factory,
  Flame,
  Hammer,
  Layers,
  Lock,
  Pickaxe,
  Pill,
  Radiation,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
  Trees,
  Wheat,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { getMapBuildTools, type MapBuildToolId } from '../game/economyData';
import type { EconomyStore } from '../game/economyStore';
import { formatPowerGW } from '../game/powerAndNeedsData';
import { isLandlockedCountry } from '../game/worldCountryCatalog';
import type { CountryData } from '../types/game';
import { FACILITY_PHOTOS } from './facilityPhotos';

interface MapConstructionDockProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  selectedTool: MapBuildToolId;
  onSelectTool: (tool: MapBuildToolId) => void;
  feedback: { kind: 'ok' | 'err'; text: string } | null;
  onDismissFeedback: () => void;
  onExit: () => void;
}

function renderToolIcon(id: MapBuildToolId, cls: string) {
  switch (id) {
    case 'civilian':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'military':
      return <Factory className={cls} aria-hidden="true" />;
    case 'shipyard':
      return <Anchor className={cls} aria-hidden="true" />;
    case 'power_gas':
      return <Flame className={cls} aria-hidden="true" />;
    case 'power_coal':
      return <Zap className={cls} aria-hidden="true" />;
    case 'power_hydro':
      return <Droplets className={cls} aria-hidden="true" />;
    case 'power_solar_wind':
      return <Sun className={cls} aria-hidden="true" />;
    case 'power_nuclear':
      return <Atom className={cls} aria-hidden="true" />;
    case 'factory_food':
      return <Wheat className={cls} aria-hidden="true" />;
    case 'factory_textile':
      return <Shirt className={cls} aria-hidden="true" />;
    case 'factory_pharma':
      return <Pill className={cls} aria-hidden="true" />;
    case 'rare_earth':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'chrome':
      return <Pickaxe className={cls} aria-hidden="true" />;
    case 'steel':
      return <Hammer className={cls} aria-hidden="true" />;
    case 'timber':
      return <Trees className={cls} aria-hidden="true" />;
    case 'concrete':
      return <Layers className={cls} aria-hidden="true" />;
    case 'oil':
      return <Flame className={cls} aria-hidden="true" />;
    case 'natural_gas':
      return <Wind className={cls} aria-hidden="true" />;
    case 'uranium':
      return <Radiation className={cls} aria-hidden="true" />;
  }
}

export const MapConstructionDock: React.FC<MapConstructionDockProps> = ({
  playerCountry,
  economyStore,
  selectedTool,
  onSelectTool,
  feedback,
  onDismissFeedback,
  onExit,
}) => {
  const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);
  const mgmt = useSyncExternalStore(economyStore.subscribe, economyStore.getManagementSnapshot);

  const tools = useMemo(() => getMapBuildTools(playerCountry), [playerCountry]);
  const activeTool = useMemo(
    () => tools.find((t) => t.id === selectedTool) ?? tools[0],
    [tools, selectedTool]
  );

  const industrialTools = tools.filter((t) => t.kind === 'industrial');
  const powerTools = tools.filter((t) => t.kind === 'power');
  const consumerTools = tools.filter((t) => t.kind === 'consumer');
  const resourceTools = tools.filter((t) => t.kind === 'resource');

  const concrete = econSnap.resources.find((r) => r.id === 'concrete')?.stockpile ?? 0;
  const steel = econSnap.resources.find((r) => r.id === 'steel')?.stockpile ?? 0;
  const timber = econSnap.resources.find((r) => r.id === 'timber')?.stockpile ?? 0;
  const grid = mgmt.powerGrid;

  return (
    <>
      {/* Top-Left Unobstructed Construction Command Bar */}
      <aside
        aria-label="Harita İnşaat Modu Kontrol Çubuğu"
        data-testid="map-construction-dock"
        className="hoi-panel pointer-events-auto fixed top-16 left-24 z-30 w-[688px] max-w-[calc(100vw-112px)] rounded-xl border border-emerald-400/35 p-3 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-emerald-400/45 bg-slate-950">
              <img
                src={FACILITY_PHOTOS[activeTool.id].primaryUrl}
                alt={FACILITY_PHOTOS[activeTool.id].alt}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== FACILITY_PHOTOS[activeTool.id].fallbackUrl) {
                    target.src = FACILITY_PHOTOS[activeTool.id].fallbackUrl;
                  }
                }}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xs font-bold tracking-wide text-emerald-100 uppercase">
                  Harita İnşaat Modu · {playerCountry.name}
                </h2>
                <span
                  data-testid="dock-power-readout"
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    grid.blackoutActive
                      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                      : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>
                    Şebeke: {formatPowerGW(grid.totalCapacityMW)} / {formatPowerGW(grid.totalDemandMW)}
                  </span>
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                <strong className="text-amber-200">{activeTool.label}</strong>: $
                {activeTool.treasuryCost}M, {activeTool.concreteCost} Beton, {activeTool.steelCost}{' '}
                Çelik{activeTool.timberCost > 0 ? `, ${activeTool.timberCost} Kereste` : ''} ·{' '}
                <span className="text-slate-400">{activeTool.hint}</span>
                <span className="ml-1.5 text-slate-400">
                  (Stok B:{concrete} Ç:{steel} K:{timber})
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="exit-map-construction"
            onClick={onExit}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-100 transition-colors hover:bg-rose-500/25"
          >
            <X className="h-3.5 w-3.5" />
            <span>Moddan Çık</span>
          </button>
        </div>

        {/* Row 1: Industrial & Consumer Factories */}
        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-semibold text-slate-400 uppercase">Sanayi:</span>
          {industrialTools.map((tool) => {
            const active = tool.id === selectedTool;
            const lockedLandlocked =
              tool.id === 'shipyard' && isLandlockedCountry(playerCountry.id);
            return (
              <button
                key={tool.id}
                type="button"
                data-map-tool={tool.id}
                disabled={lockedLandlocked}
                title={
                  lockedLandlocked
                    ? 'Denize kıyısı olmayan ülkelerde tersane inşa edilemez'
                    : tool.label
                }
                onClick={() => onSelectTool(tool.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-bold transition-colors ${
                  lockedLandlocked
                    ? 'cursor-not-allowed border-slate-700/70 bg-slate-950/60 text-slate-500 line-through'
                    : active
                      ? 'cursor-pointer border-emerald-400/70 bg-emerald-500/25 text-white'
                      : 'cursor-pointer border-slate-500/30 bg-slate-900/80 text-slate-300 hover:border-slate-400/50 hover:text-white'
                }`}
              >
                {lockedLandlocked ? (
                  <Lock className="h-3 w-3 text-amber-400/75" aria-hidden="true" />
                ) : (
                  renderToolIcon(tool.id, 'h-3 w-3')
                )}
                <span>{tool.label}</span>
              </button>
            );
          })}
          {consumerTools.map((tool) => {
            const active = tool.id === selectedTool;
            return (
              <button
                key={tool.id}
                type="button"
                data-map-tool={tool.id}
                onClick={() => onSelectTool(tool.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-bold transition-colors ${
                  active
                    ? 'border-sky-400/70 bg-sky-500/25 text-white'
                    : 'border-slate-500/30 bg-slate-900/80 text-slate-300 hover:border-slate-400/50 hover:text-white'
                }`}
              >
                {renderToolIcon(tool.id, 'h-3 w-3')}
                <span>{tool.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: 5 National Power Plants */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-semibold text-amber-300 uppercase">Santral:</span>
          {powerTools.map((tool) => {
            const active = tool.id === selectedTool;
            return (
              <button
                key={tool.id}
                type="button"
                data-map-tool={tool.id}
                onClick={() => onSelectTool(tool.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                  active
                    ? 'border-amber-400/75 bg-amber-500/25 text-amber-50'
                    : 'border-slate-600/40 bg-slate-900/75 text-slate-300 hover:border-amber-400/45 hover:text-white'
                }`}
              >
                {renderToolIcon(tool.id, 'h-3 w-3')}
                <span>{tool.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Row 3: Natural Resource Extraction Chips */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-semibold text-slate-400 uppercase">Kaynak:</span>
          {resourceTools.map((tool) => {
            const active = tool.id === selectedTool;
            return (
              <button
                key={tool.id}
                type="button"
                data-map-tool={tool.id}
                onClick={() => onSelectTool(tool.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/25 text-amber-100'
                    : 'border-slate-600/40 bg-slate-900/75 text-slate-300 hover:border-slate-400/50 hover:text-white'
                }`}
              >
                {renderToolIcon(tool.id, 'h-3 w-3')}
                <span>{tool.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Live Feedback Banner */}
        {feedback && (
          <div
            data-testid="map-construction-feedback"
            className={`mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
              feedback.kind === 'ok'
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400/45 bg-rose-500/20 text-rose-100'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {feedback.kind === 'ok' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={onDismissFeedback}
              className="cursor-pointer text-[10px] text-slate-300 hover:text-white"
            >
              Kapat
            </button>
          </div>
        )}
      </aside>

      {/* Bottom-Left Compact Live Construction Queue Dock */}
      <aside
        aria-label="Aktif Harita İnşaat Kuyruğu"
        data-testid="map-construction-queue"
        className="hoi-panel pointer-events-auto fixed bottom-4 left-24 z-30 w-[348px] max-w-[calc(100vw-112px)] rounded-xl border border-slate-500/30 p-3 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-[11px] font-bold tracking-wider text-slate-100 uppercase">
              İnşaat Kuyruğu ({mgmt.constructionQueue.length}/{mgmt.maxConcurrentConstructions})
            </span>
          </div>
          <span className="font-mono-num text-[10px] font-bold text-sky-300">
            Hız %{econSnap.constructionSpeedPct}
          </span>
        </div>

        {mgmt.constructionQueue.length === 0 ? (
          <p className="mt-1.5 text-[10.5px] leading-snug text-slate-400">
            Haritada yeşil ile işaretlenen illerden birine tıklayarak santral veya fabrika inşaatını
            hemen başlatın.
          </p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {mgmt.constructionQueue.map((job) => {
              const pct = Math.min(100, Math.round((job.progressDays / job.totalDays) * 100));
              const daysLeft = Math.max(
                1,
                Math.ceil((job.totalDays - job.progressDays) / Math.max(0.35, econSnap.constructionSpeedPct / 100))
              );
              return (
                <div
                  key={job.id}
                  data-testid="map-queue-job"
                  className="rounded-lg border border-slate-600/30 bg-slate-950/75 px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-bold text-slate-100">
                        {job.label}
                      </div>
                      <div className="font-mono-num text-[10px] text-slate-400">
                        %{pct} · ~{daysLeft} gün kaldı
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => economyStore.cancelConstructionJob(job.id)}
                      title="İnşaatı İptal Et (%70 iade)"
                      className="cursor-pointer rounded border border-rose-400/35 bg-rose-500/10 p-1 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </>
  );
};
