import React from 'react';
import {
  Building2,
  Coins,
  Eye,
  Handshake,
  Landmark,
  Swords,
  X,
} from 'lucide-react';
import type { AiWorldEconomyStore } from '../game/aiWorldEconomyStore';
import type { MapBuildToolId } from '../game/economyData';
import type { EconomyStore } from '../game/economyStore';
import { SIDEBAR_MODULES } from '../game/gameClock';
import type { IdeologyStore } from '../game/ideologyStore';
import type { LegislationStore } from '../game/legislationStore';
import type { MilitaryStore } from '../game/militaryStore';
import type { MinistryStore } from '../game/ministryStore';
import type { CountryData, SidebarModuleId } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { EconomyPanel } from './EconomyPanel';
import { GovernancePanel } from './GovernancePanel';
import { MilitaryPanel } from './MilitaryPanel';
import { MinistriesPanel } from './MinistriesPanel';

interface LeftSidebarProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  aiWorldStore?: AiWorldEconomyStore;
  ministryStore: MinistryStore;
  legislationStore: LegislationStore;
  ideologyStore: IdeologyStore;
  militaryStore: MilitaryStore;
  selectedBrigadeId: string | null;
  onSelectBrigade: (id: string | null) => void;
  onFocusCoords: (lon: number, lat: number, zoom?: number) => void;
  activeModule: SidebarModuleId | null;
  onToggleModule: (id: SidebarModuleId) => void;
  onCloseModule: () => void;
  onEnterMapConstruction: (tool: MapBuildToolId) => void;
}

function renderModuleIcon(id: SidebarModuleId, className: string) {
  switch (id) {
    case 'governance':
      return <Landmark className={className} aria-hidden="true" />;
    case 'ministries':
      return <Building2 className={className} aria-hidden="true" />;
    case 'economy':
      return <Coins className={className} aria-hidden="true" />;
    case 'military':
      return <Swords className={className} aria-hidden="true" />;
    case 'diplomacy':
      return <Handshake className={className} aria-hidden="true" />;
    case 'intelligence':
      return <Eye className={className} aria-hidden="true" />;
  }
}

export const LeftSidebar: React.FC<LeftSidebarProps> = React.memo(
  ({
    playerCountry,
    economyStore,
    aiWorldStore,
    ministryStore,
    legislationStore,
    ideologyStore,
    militaryStore,
    selectedBrigadeId,
    onSelectBrigade,
    onFocusCoords,
    activeModule,
    onToggleModule,
    onCloseModule,
    onEnterMapConstruction,
  }) => {
    const activeMeta = activeModule
      ? SIDEBAR_MODULES.find((m) => m.id === activeModule) ?? null
      : null;

    return (
      <div className="pointer-events-none fixed top-16 bottom-3 left-3 z-20 flex items-start gap-2.5">
        {/* Clean 6-Slot Vertical Navigation Rail */}
        <nav
          aria-label="Ana Yönetim Modülleri"
          className="hoi-panel pointer-events-auto flex flex-col gap-1.5 rounded-xl p-1.5"
        >
          {SIDEBAR_MODULES.map((mod) => {
            const isActive = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                data-module={mod.id}
                aria-pressed={isActive}
                title={mod.title}
                onClick={() => onToggleModule(mod.id)}
                className={`group flex w-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                  isActive
                    ? 'hoi-slot-active text-sky-100'
                    : 'border-transparent text-slate-300 hover:border-slate-400/25 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                {renderModuleIcon(
                  mod.id,
                  `h-4 w-4 transition-colors ${isActive ? 'text-sky-300' : 'text-slate-300 group-hover:text-sky-300'}`
                )}
                <span className="max-w-full truncate text-[10px] leading-tight font-medium">
                  {mod.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Full State, Constitution, Laws, Ideology, Parliament & Cabinet Panel for 'governance' */}
        {activeModule === 'governance' && (
          <GovernancePanel
            playerCountry={playerCountry}
            economyStore={economyStore}
            ministryStore={ministryStore}
            legislationStore={legislationStore}
            ideologyStore={ideologyStore}
            onClose={onCloseModule}
          />
        )}

        {/* Full Ministries & State Institutions Management Center for 'ministries' */}
        {activeModule === 'ministries' && (
          <MinistriesPanel
            playerCountry={playerCountry}
            economyStore={economyStore}
            ministryStore={ministryStore}
            onClose={onCloseModule}
          />
        )}

        {/* Full Economy, Industry, Geographic Resources & Global Trade Center for 'economy' */}
        {activeModule === 'economy' && (
          <EconomyPanel
            playerCountry={playerCountry}
            economyStore={economyStore}
            aiWorldStore={aiWorldStore}
            onClose={onCloseModule}
            onEnterMapConstruction={onEnterMapConstruction}
          />
        )}

        {/* Full Genelkurmay & Military Operations Command Center for 'military' */}
        {activeModule === 'military' && (
          <MilitaryPanel
            playerCountry={playerCountry}
            economyStore={economyStore}
            militaryStore={militaryStore}
            selectedBrigadeId={selectedBrigadeId}
            onSelectBrigade={onSelectBrigade}
            onFocusCoords={onFocusCoords}
            onClose={onCloseModule}
          />
        )}

        {/* Lightweight Modular Drawer Shell for remaining sidebar slots */}
        {activeMeta &&
          activeModule !== 'governance' &&
          activeModule !== 'ministries' &&
          activeModule !== 'economy' &&
          activeModule !== 'military' && (
          <section
            aria-label={activeMeta.title}
            data-testid="module-drawer"
            className="hoi-panel pointer-events-auto flex w-[332px] max-w-[calc(100vw-88px)] flex-col overflow-hidden rounded-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-400/15 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-400/20 bg-slate-900/90"
                  style={{ color: activeMeta.accentHex }}
                >
                  {renderModuleIcon(activeMeta.id, 'h-4 w-4')}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold tracking-wide text-slate-100">
                    {activeMeta.title}
                  </h2>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {activeMeta.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseModule}
                aria-label="Modülü Kapat"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 p-4">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-400/15 bg-slate-950/60 px-3 py-2.5">
                <CountryFlag
                  iso2={playerCountry.iso2}
                  title={playerCountry.name}
                  className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-100">
                    {playerCountry.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {playerCountry.leaderTitle}: {playerCountry.leaderName}
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">{activeMeta.description}</p>

              <div className="border-t border-slate-400/15 pt-3 text-[11px] text-slate-400">
                Bu modül temiz ve bağımsız bir yuva olarak hazırdır. Yeni özellikler harita
                performansını etkilemeden doğrudan bu katmana eklenecektir.
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }
);

LeftSidebar.displayName = 'LeftSidebar';
