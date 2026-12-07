import React from 'react';
import {
  AlertTriangle,
  Award,
  Crosshair,
  HeartPulse,
  MapPin,
  Play,
  Shield,
  Sliders,
  Split,
  Swords,
  X,
} from 'lucide-react';
import {
  ARMY_ORDER_META,
  COMMANDER_RANK_META,
  ECHELON_META,
  formatPersonnel,
} from '../game/militaryData';
import { CommanderPortrait } from './CommanderPortrait';
import type {
  ArmyOrderType,
  ArmyUnit,
  BattlePlan,
  MilitaryCommander,
} from '../types/game';

interface ArmyCommandPanelProps {
  army: ArmyUnit;
  provinceName: string;
  targetProvinceName: string | null;
  commander: MilitaryCommander | null;
  battlePlan: BattlePlan | null;
  isDrawingPlan: boolean;
  onSetOrder: (armyId: string, order: ArmyOrderType) => void;
  onStartDrawBattlePlan: (armyId: string, step: 'frontline' | 'target') => void;
  onExecuteBattlePlan: (planId: string) => void;
  onOpenDesignerForUnit: (armyId: string) => void;
  onOpenCommandersTab: () => void;
  onSplitUnit: (armyId: string) => void;
  onClose: () => void;
}

const TACTICAL_ORDER_BUTTONS: {
  id: ArmyOrderType;
  label: string;
  sub: string;
  Icon: React.ElementType;
  accent: string;
}[] = [
  {
    id: 'border_patrol',
    label: 'Sınır Devriyesi',
    sub: '+Güvenlik · -İsyan',
    Icon: Shield,
    accent: '#38bdf8',
  },
  {
    id: 'entrench',
    label: 'Mevzilen',
    sub: '+%40 Tahkimat',
    Icon: MapPin,
    accent: '#eab308',
  },
  {
    id: 'high_alert',
    label: 'Teyakkuz',
    sub: '+%15 Refleks',
    Icon: AlertTriangle,
    accent: '#f97316',
  },
  {
    id: 'rest_resupply',
    label: 'Dinlen & İkmal',
    sub: '+Moral · +Personel',
    Icon: HeartPulse,
    accent: '#34d399',
  },
];

export const ArmyCommandPanel: React.FC<ArmyCommandPanelProps> = ({
  army,
  provinceName,
  targetProvinceName,
  commander,
  battlePlan,
  isDrawingPlan,
  onSetOrder,
  onStartDrawBattlePlan,
  onExecuteBattlePlan,
  onOpenDesignerForUnit,
  onOpenCommandersTab,
  onSplitUnit,
  onClose,
}) => {
  const eMeta = ECHELON_META[army.echelon];
  const orderMeta = ARMY_ORDER_META[army.order ?? 'idle'];
  const persPct =
    army.maxPersonnel > 0 ? Math.min(100, Math.round((army.personnel / army.maxPersonnel) * 100)) : 100;

  return (
    <section
      aria-label={`${army.name} Taktik Komuta Paneli`}
      data-testid="army-command-panel"
      className="pointer-events-auto hoi-panel fixed bottom-3 right-3 z-30 w-[442px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* Top Bar: Unit Echelon, Name, Location & Close */}
      <div className="warroom-topbar flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold tracking-wider ${
              army.echelon === 'army'
                ? 'border-[#EAB308]/65 bg-amber-950/80 text-[#EAB308]'
                : army.echelon === 'corps'
                  ? 'border-[#38BDF8]/65 bg-sky-950/80 text-[#38BDF8]'
                  : army.echelon === 'division'
                    ? 'border-emerald-500/55 bg-emerald-950/75 text-emerald-300'
                    : 'border-slate-500/50 bg-slate-800/85 text-slate-200'
            }`}
          >
            {eMeta.symbol} {eMeta.shortCode}
          </span>
          <div className="min-w-0 leading-tight">
            <h3 className="truncate font-display text-xs font-bold text-white">{army.name}</h3>
            <p className="truncate text-[10px] text-slate-400">
              {provinceName}
              {targetProvinceName ? ` → ${targetProvinceName} (Sevkiyat)` : ''} ·{' '}
              <span style={{ color: orderMeta.accentColor }}>{orderMeta.shortLabel}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Birlik komuta panelini kapat"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Content */}
      <div className="p-2.5 space-y-2.5">
        {/* Row 1: Commander Portrait + Combat Metrics + Readiness Bars */}
        <div className="flex gap-2.5">
          {commander ? (
            <CommanderPortrait
              name={commander.name}
              rank={commander.rank}
              accentColor={commander.accentColor}
              className="h-[72px] w-[58px] shrink-0"
            />
          ) : (
            <button
              type="button"
              onClick={onOpenCommandersTab}
              className="flex h-[72px] w-[58px] shrink-0 flex-col items-center justify-center rounded-[5px] border border-dashed border-amber-500/50 bg-[#0B111E] px-1 text-center text-[9px] font-semibold text-amber-300 hover:border-amber-400 cursor-pointer"
            >
              <Award className="h-4 w-4 mb-1" />
              <span>Komutan Ata</span>
            </button>
          )}

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[11px] font-bold text-white">
                  {commander
                    ? `${COMMANDER_RANK_META[commander.rank].shortTitle} ${commander.name}`
                    : 'Komutan Atanmamış'}
                </div>
                <div className="truncate text-[9.5px] text-[#38BDF8]">
                  {commander
                    ? `${commander.traitName} (${commander.traitBonusLabel})`
                    : `${COMMANDER_RANK_META[eMeta.requiredRank].label} rütbesi gerekir`}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCommandersTab}
                className="shrink-0 rounded-[4px] border border-slate-600/50 bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
              >
                Değiştir
              </button>
            </div>

            {/* 4 Combat Stats */}
            <div className="grid grid-cols-4 gap-1 text-center">
              <div className="aoh-metric-well rounded-[4px] py-1 px-1">
                <div className="text-[8.5px] text-slate-400">Ateş Gücü</div>
                <div className="font-mono-num text-[11px] font-bold text-rose-400">
                  {army.firepower}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] py-1 px-1">
                <div className="text-[8.5px] text-slate-400">Zırh</div>
                <div className="font-mono-num text-[11px] font-bold text-[#38BDF8]">
                  {army.armor}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] py-1 px-1">
                <div className="text-[8.5px] text-slate-400">Hız</div>
                <div className="font-mono-num text-[11px] font-bold text-emerald-400">
                  {army.speed}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] py-1 px-1">
                <div className="text-[8.5px] text-slate-400">Tahkimat</div>
                <div className="font-mono-num text-[11px] font-bold text-[#EAB308]">
                  +%{army.entrenchment}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Personnel / Morale / Supply Progress Strip */}
        <div className="grid grid-cols-3 gap-2 rounded-[5px] border border-slate-600/25 bg-[#0B111E]/90 px-2.5 py-1.5 text-[10px]">
          <div>
            <div className="flex justify-between text-slate-400">
              <span>Personel</span>
              <span className="font-mono-num font-bold text-slate-100">
                {formatPersonnel(army.personnel)}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-[#38BDF8]" style={{ width: `${persPct}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-400">
              <span>Moral</span>
              <span className="font-mono-num font-bold text-emerald-300">%{army.morale}</span>
            </div>
            <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-400" style={{ width: `${army.morale}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-400">
              <span>İkmal</span>
              <span
                className={`font-mono-num font-bold ${
                  army.supply < 40 ? 'text-rose-400' : 'text-[#EAB308]'
                }`}
              >
                %{army.supply}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${army.supply < 40 ? 'bg-rose-500' : 'bg-[#EAB308]'}`}
                style={{ width: `${army.supply}%` }}
              />
            </div>
          </div>
        </div>

        {/* Row 3: 4 Peace/War Tactical Order Buttons */}
        <div className="grid grid-cols-4 gap-1.5">
          {TACTICAL_ORDER_BUTTONS.map(({ id, label, sub, Icon, accent }) => {
            const active = army.order === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`order-btn-${id}`}
                onClick={() => onSetOrder(army.id, id)}
                className={`flex flex-col items-center rounded-[5px] border px-1.5 py-1.5 text-center transition-colors cursor-pointer ${
                  active
                    ? 'border-[#38BDF8] bg-sky-950/85 text-white'
                    : 'border-slate-700/65 bg-[#0B111E]/90 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <Icon
                  className="h-3.5 w-3.5"
                  style={{ color: active ? '#ffffff' : accent }}
                />
                <span className="mt-1 text-[10px] font-bold leading-tight">{label}</span>
                <span className="mt-0.5 text-[8.5px] text-slate-400 leading-tight">{sub}</span>
              </button>
            );
          })}
        </div>

        {/* Row 4: HOI4 Battle Plan Drawing & Execution + Quick Actions */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-600/25 pt-2">
          <button
            type="button"
            data-testid="army-draw-frontline"
            onClick={() => onStartDrawBattlePlan(army.id, 'frontline')}
            className={`flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[10px] font-bold cursor-pointer ${
              isDrawingPlan
                ? 'border-[#38BDF8] bg-sky-900 text-white'
                : 'border-[#38BDF8]/55 bg-sky-950/75 text-sky-200 hover:border-[#38BDF8]'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            <span>Cephe Hattı Çiz</span>
          </button>

          <button
            type="button"
            data-testid="army-draw-target"
            onClick={() => onStartDrawBattlePlan(army.id, 'target')}
            className="flex items-center gap-1 rounded-[4px] border border-rose-500/55 bg-rose-950/70 px-2 py-1 text-[10px] font-bold text-rose-200 hover:border-rose-400 cursor-pointer"
          >
            <Swords className="h-3 w-3" />
            <span>Taarruz Oku Çiz</span>
          </button>

          {battlePlan && battlePlan.targetProvinceIds.length > 0 && (
            <button
              type="button"
              data-testid="army-exec-plan"
              onClick={() => onExecuteBattlePlan(battlePlan.id)}
              className="flex items-center gap-1 rounded-[4px] border border-emerald-400 bg-emerald-900/85 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
            >
              <Play className="h-3 w-3 fill-white" />
              <span>Planı Başlat (+%{battlePlan.planningBonus})</span>
            </button>
          )}

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenDesignerForUnit(army.id)}
              title="Tabur Yapısını Düzenle"
              className="hoi-slot flex items-center gap-1 rounded-[4px] px-2 py-1 text-[10px] font-semibold text-slate-200 cursor-pointer"
            >
              <Sliders className="h-3 w-3 text-[#38BDF8]" />
              <span>Tabur</span>
            </button>
            {eMeta.prevEchelon && (
              <button
                type="button"
                onClick={() => onSplitUnit(army.id)}
                title={`2 ${ECHELON_META[eMeta.prevEchelon].label} olarak böl`}
                className="hoi-slot flex items-center gap-1 rounded-[4px] px-2 py-1 text-[10px] font-semibold text-amber-200 cursor-pointer"
              >
                <Split className="h-3 w-3 text-[#EAB308]" />
                <span>Böl</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
