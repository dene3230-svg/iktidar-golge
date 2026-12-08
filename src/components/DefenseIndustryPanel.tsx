import React from 'react';
import {
  Anchor,
  ArrowUpCircle,
  Crosshair,
  Flame,
  Package,
  Plane,
  Radar,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { getDefenseEmblem, getStateCoatOfArms } from '../game/emblemRegistry';
import {
  FORCE_CLASS_CATALOG,
  FORCE_CLASS_ORDER,
  MAX_TECH_LEVEL,
  computeInventoryCombatPower,
  formatShortSoldiers,
  getTechUpgradeCost,
  getTotalPlayerInventory,
} from '../game/militaryStore';
import { OfficialEmblem } from './OfficialEmblem';
import type { CountryData, ForceClassId, MilitaryStoreState } from '../types/game';

interface DefenseIndustryPanelProps {
  player: CountryData;
  store: MilitaryStoreState;
  onProduce: (forceId: ForceClassId, batches: number) => void;
  onUpgradeTech: (forceId: ForceClassId) => void;
  onSelectCommander: (armyId: string) => void;
  onClose: () => void;
}

function getForceIcon(id: ForceClassId) {
  switch (id) {
    case 'infantry':
      return Users;
    case 'armor':
      return Shield;
    case 'artillery':
      return Flame;
    case 'air_uav':
      return Plane;
    case 'air_defense':
      return Radar;
    case 'navy':
      return Anchor;
  }
}

export const DefenseIndustryPanel: React.FC<DefenseIndustryPanelProps> = React.memo(
  ({ player, store, onProduce, onUpgradeTech, onSelectCommander, onClose }) => {
    const totalInv = getTotalPlayerInventory(store);
    const totalPower = computeInventoryCombatPower(totalInv, store.techLevels);
    const reservePower = computeInventoryCombatPower(store.reservePool, store.techLevels);

    return (
      <aside
        aria-label="Genelkurmay ve Savunma Sanayii Paneli"
        data-testid="defense-industry-panel"
        className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[560px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
      >
        {/* TOP HEADER WITH OFFICIAL DEFENSE & STATE EMBLEMS */}
        <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <OfficialEmblem spec={getDefenseEmblem(player)} size={38} shape="circle" />
              <OfficialEmblem
                spec={getStateCoatOfArms(player)}
                size={26}
                shape="circle"
                showShortCode={false}
              />
            </div>
            <div className="min-w-0 leading-tight">
              <h2 className="truncate font-display text-xs font-bold tracking-[0.12em] uppercase text-white">
                GENELKURMAY &amp; SAVUNMA SANAYİİ
              </h2>
              <p className="truncate text-[10px] text-slate-400">
                {player.name} · {store.armies.length} Aktif Ordu · Toplam Muharebe Gücü{' '}
                <span className="font-mono-num font-bold text-[#38BDF8]">
                  {totalPower.toLocaleString('tr-TR')}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Savunma sanayii panelini kapat"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* READY RESERVE POOL SUMMARY STRIP */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-slate-600/30 bg-[#0B111E]/95 px-3 py-2">
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">Hazine</div>
            <div className="font-mono-num text-xs font-bold text-[#EAB308]">
              {Math.round(player.treasury).toLocaleString('tr-TR')} Altın
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">İnsan Gücü</div>
            <div className="font-mono-num text-xs font-bold text-sky-300">
              {formatShortSoldiers(player.manpower)}
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">Teknoloji</div>
            <div className="font-mono-num text-xs font-bold text-emerald-300">
              {player.techPoints.toFixed(1)} Puan
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-slate-400">
              <Package className="h-2.5 w-2.5 text-[#38BDF8]" />
              <span>Yedek Güç</span>
            </div>
            <div
              data-testid="reserve-pool-power"
              className="font-mono-num text-xs font-bold text-white"
            >
              {reservePower.toLocaleString('tr-TR')}
            </div>
          </div>
        </div>

        {/* SCROLLABLE 6 FORCE CLASSES PRODUCTION & TECH UPGRADE LIST */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[10.5px] text-slate-400">
            <span>
              Üretilen tüm kuvvetler <strong className="text-sky-300">Hazır Yedek Havuzunda</strong>{' '}
              toplanır ve alttaki komutanlara dağıtılır.
            </span>
          </div>

          {FORCE_CLASS_ORDER.map((forceId) => {
            const def = FORCE_CLASS_CATALOG[forceId];
            const Icon = getForceIcon(forceId);
            const reserveQty = store.reservePool[forceId] ?? 0;
            const deployedQty = Math.max(0, (totalInv[forceId] ?? 0) - reserveQty);
            const techLv = store.techLevels[forceId] ?? 1;
            const isMaxTech = techLv >= MAX_TECH_LEVEL;
            const techCost = getTechUpgradeCost(forceId, techLv);

            const canProduce1 =
              player.treasury >= def.costGold && player.manpower >= def.costManpower;
            const canProduce5 =
              player.treasury >= def.costGold * 5 && player.manpower >= def.costManpower * 5;
            const canUpgradeTech =
              !isMaxTech &&
              player.treasury >= techCost.gold &&
              player.techPoints >= techCost.techPoints;

            return (
              <div
                key={forceId}
                data-testid={`force-card-${forceId}`}
                className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-2.5 space-y-2"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border"
                      style={{
                        borderColor: `${def.accentColor}66`,
                        backgroundColor: `${def.accentColor}16`,
                        color: def.accentColor,
                      }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-white">{def.name}</h3>
                        <span
                          className="rounded-[3px] border px-1.5 py-0.5 font-mono-num text-[9px] font-bold"
                          style={{
                            borderColor: `${def.accentColor}55`,
                            color: def.accentColor,
                            backgroundColor: `${def.accentColor}14`,
                          }}
                        >
                          Sv. {techLv} / {MAX_TECH_LEVEL}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                        {def.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Inventory + Tech Bar */}
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  <div className="rounded-[4px] border border-slate-700/60 bg-slate-900/85 px-2 py-1">
                    <span className="block text-[9px] text-slate-400">Hazır Yedek</span>
                    <strong
                      data-testid={`reserve-count-${forceId}`}
                      className="font-mono-num text-xs text-[#38BDF8]"
                    >
                      {reserveQty.toLocaleString('tr-TR')} {def.unitLabel}
                    </strong>
                  </div>
                  <div className="rounded-[4px] border border-slate-700/60 bg-slate-900/85 px-2 py-1">
                    <span className="block text-[9px] text-slate-400">Cephede / Görevde</span>
                    <strong className="font-mono-num text-xs text-slate-200">
                      {deployedQty.toLocaleString('tr-TR')} {def.unitLabel}
                    </strong>
                  </div>
                  <div className="rounded-[4px] border border-slate-700/60 bg-slate-900/85 px-2 py-1">
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span>Teknoloji Bonusu</span>
                      <span className="font-mono-num font-bold text-emerald-300">
                        +%{(techLv - 1) * 14}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${(techLv / MAX_TECH_LEVEL) * 100}%`,
                          backgroundColor: def.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* One-Tap Action Row: Produce x1, Produce x5, Upgrade Tech */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    data-testid={`produce-1-${forceId}`}
                    disabled={!canProduce1}
                    onClick={() => onProduce(forceId, 1)}
                    className="flex flex-1 min-w-[140px] items-center justify-between gap-1 rounded-[4px] border border-[#38BDF8]/65 bg-sky-950/80 px-2.5 py-1.5 text-[10.5px] font-bold text-white hover:bg-sky-900 disabled:opacity-40 cursor-pointer"
                  >
                    <span>
                      +{def.batchAmount.toLocaleString('tr-TR')} {def.unitLabel}
                    </span>
                    <span className="font-mono-num text-[9.5px] text-[#EAB308]">
                      {def.costGold}A · {formatShortSoldiers(def.costManpower)} İG
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid={`produce-5-${forceId}`}
                    disabled={!canProduce5}
                    onClick={() => onProduce(forceId, 5)}
                    className="flex items-center justify-center gap-1 rounded-[4px] border border-emerald-500/55 bg-emerald-950/75 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-900 disabled:opacity-40 cursor-pointer"
                  >
                    <span>x5</span>
                    <span className="font-mono-num text-[9.5px] text-[#EAB308]">
                      {def.costGold * 5}A
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid={`upgrade-tech-${forceId}`}
                    disabled={!canUpgradeTech}
                    onClick={() => onUpgradeTech(forceId)}
                    className="flex items-center gap-1 rounded-[4px] border border-[#EAB308]/60 bg-amber-950/75 px-2.5 py-1.5 text-[10.5px] font-bold text-[#FDE047] hover:bg-amber-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    <span>
                      {isMaxTech
                        ? 'Sv.10 Azami'
                        : `Sv.${techLv + 1} (${techCost.gold}A · ${techCost.techPoints}T)`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* QUICK COMMANDER JUMP STRIP */}
          {store.armies.length > 0 && (
            <div className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/90 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-200">
                <Crosshair className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Aktif Komutan Karargahlarına Hızlı Geçiş</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {store.armies.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      onSelectCommander(a.id);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 rounded-[4px] border border-slate-600/50 bg-slate-900/90 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: a.color }}
                    />
                    <span>{a.armyName}</span>
                    <span className="font-mono-num text-[9.5px] text-[#38BDF8]">
                      {formatShortSoldiers(a.forces.infantry)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  }
);

DefenseIndustryPanel.displayName = 'DefenseIndustryPanel';
