import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  Check,
  Globe2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import { formatTurkishDate, type GameClockStore } from '../game/gameClock';
import {
  addHudSlot,
  DEFAULT_HUD_SLOTS,
  formatHudMetricReadout,
  getHudMetricMeta,
  HUD_CATEGORY_LABELS,
  HUD_METRIC_CATALOG,
  loadSavedHudSlots,
  MAX_HUD_SLOTS,
  MIN_HUD_SLOTS,
  removeHudSlot,
  replaceHudSlot,
  saveHudSlots,
} from '../game/hudSlots';
import type { CountryData, HudMetricId, SimSpeed } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { HudMetricIcon } from './HudMetricIcon';

interface TopHUDProps {
  playerCountry: CountryData;
  clockStore: GameClockStore;
  economyStore: EconomyStore;
  onFocusPlayer: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onOpenCountrySelect: () => void;
}

type PopoverState =
  | { mode: 'replace'; slotIndex: number; anchorLeft: number }
  | { mode: 'add'; anchorLeft: number };

const SPEED_OPTIONS: { speed: SimSpeed; label: string; title: string }[] = [
  { speed: 0, label: 'Durdur', title: 'Zamanı Durdur (Boşluk)' },
  { speed: 1, label: '1x', title: 'Normal Hız (1x)' },
  { speed: 2, label: '2x', title: 'Hızlı Akış (2x)' },
  { speed: 3, label: '3x', title: 'En Hızlı Akış (3x)' },
];

function deltaToneClass(tone: 'positive' | 'negative' | 'neutral' | 'accent'): string {
  switch (tone) {
    case 'positive':
      return 'text-emerald-400';
    case 'negative':
      return 'text-rose-400';
    case 'accent':
      return 'text-amber-300';
    default:
      return 'text-slate-400';
  }
}

function clampPopoverLeft(rawLeft: number): number {
  if (typeof window === 'undefined') return rawLeft;
  const popoverWidth = 356;
  const maxLeft = Math.max(12, window.innerWidth - popoverWidth - 12);
  return Math.max(12, Math.min(rawLeft, maxLeft));
}

/**
 * Isolated Customizable Telemetry Strip subscribing to EconomyStore via useSyncExternalStore.
 * Only this compact bar + its open popover re-render as daily stats tick forward —
 * keeping WorldMapCanvas at 0 React re-renders per game day.
 */
const CustomizableHudStrip: React.FC<{ economyStore: EconomyStore }> = React.memo(
  ({ economyStore }) => {
    const snap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);
    const [slots, setSlots] = useState<HudMetricId[]>(loadSavedHudSlots);
    const [popover, setPopover] = useState<PopoverState | null>(null);

    const commitSlots = useCallback((next: HudMetricId[]) => {
      setSlots(next);
      saveHudSlots(next);
    }, []);

    // Close popover on outside click or Escape key
    useEffect(() => {
      if (!popover) return;
      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        if (target.closest('[data-hud-popover="true"], [data-hud-slot-trigger="true"]')) {
          return;
        }
        setPopover(null);
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setPopover(null);
        }
      };
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('keydown', onKeyDown);
      };
    }, [popover]);

    const handleSlotClick = (slotIndex: number, e: React.MouseEvent<HTMLButtonElement>) => {
      if (popover?.mode === 'replace' && popover.slotIndex === slotIndex) {
        setPopover(null);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      setPopover({
        mode: 'replace',
        slotIndex,
        anchorLeft: clampPopoverLeft(rect.left),
      });
    };

    const handleCustomizeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (popover?.mode === 'add') {
        setPopover(null);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      setPopover({
        mode: 'add',
        anchorLeft: clampPopoverLeft(rect.left - 180),
      });
    };

    const handlePickMetric = (metricId: HudMetricId) => {
      if (!popover) return;
      if (popover.mode === 'replace') {
        const next = replaceHudSlot(slots, popover.slotIndex, metricId);
        commitSlots(next);
        setPopover(null);
      } else {
        if (slots.includes(metricId)) return;
        const next = addHudSlot(slots, metricId);
        commitSlots(next);
        if (next.length >= MAX_HUD_SLOTS) {
          setPopover(null);
        }
      }
    };

    const handleRemoveActiveSlot = () => {
      if (!popover || popover.mode !== 'replace') return;
      const next = removeHudSlot(slots, popover.slotIndex);
      commitSlots(next);
      setPopover(null);
    };

    const handleSwitchToAddMode = () => {
      if (!popover || slots.length >= MAX_HUD_SLOTS) return;
      setPopover({ mode: 'add', anchorLeft: popover.anchorLeft });
    };

    const handleResetDefaults = () => {
      commitSlots([...DEFAULT_HUD_SLOTS]);
      setPopover(null);
    };

    const editingMetricId =
      popover?.mode === 'replace' ? (slots[popover.slotIndex] ?? null) : null;
    const editingMeta = editingMetricId ? getHudMetricMeta(editingMetricId) : null;

    return (
      <>
        <div
          aria-label="Özelleştirilebilir Üst Bilgi Şeridi"
          className="flex items-center gap-1.5 overflow-x-auto py-1 sm:gap-2"
        >
          {slots.map((metricId, idx) => {
            const meta = getHudMetricMeta(metricId);
            const readout = formatHudMetricReadout(metricId, snap);
            const isEditing = popover?.mode === 'replace' && popover.slotIndex === idx;

            return (
              <button
                key={`${metricId}-${idx}`}
                type="button"
                data-hud-slot-trigger="true"
                data-slot-index={idx}
                data-metric-id={metricId}
                aria-expanded={isEditing}
                title={`${meta.label} — Değiştirmek için tıklayın`}
                onClick={(e) => handleSlotClick(idx, e)}
                className={`group flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-left transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                  isEditing
                    ? 'border-sky-400/80 bg-sky-500/15 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                    : 'border-slate-400/20 bg-slate-950/65 hover:border-sky-400/50 hover:bg-slate-900/85'
                }`}
              >
                <HudMetricIcon id={metricId} className="h-[22px] w-[22px] shrink-0" />
                <div className="leading-tight">
                  <div className="text-[9px] leading-none font-medium tracking-wider text-slate-400 uppercase">
                    {meta.shortLabel}
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span
                      data-testid={`slot-value-${idx}`}
                      className={`font-mono-num text-xs font-semibold sm:text-[13px] ${meta.accentClass}`}
                    >
                      {readout.value}
                    </span>
                    <span
                      data-testid={`slot-delta-${idx}`}
                      className={`font-mono-num text-[10px] font-medium ${deltaToneClass(readout.deltaTone)}`}
                    >
                      {readout.delta}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Compact Customize / Add Slot Icon Button */}
          <button
            type="button"
            data-hud-slot-trigger="true"
            data-testid="hud-customize-btn"
            aria-expanded={popover?.mode === 'add'}
            title="Üst Barı Özelleştir / Gösterge Ekle"
            onClick={handleCustomizeClick}
            className={`flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
              popover?.mode === 'add'
                ? 'border-sky-400/80 bg-sky-500/20 text-sky-100'
                : 'border-slate-400/20 bg-slate-950/65 text-slate-300 hover:border-sky-400/55 hover:text-sky-100'
            }`}
          >
            {slots.length < MAX_HUD_SLOTS ? (
              <Plus className="h-4 w-4 text-sky-400" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="h-4 w-4 text-sky-400" aria-hidden="true" />
            )}
            {slots.length <= 4 && <span className="hidden xl:inline">Özelleştir</span>}
          </button>
        </div>

        {/* Compact Anchored Popover Directly Beneath the Clicked Slot */}
        {popover && (
          <div
            data-hud-popover="true"
            data-testid="hud-slot-popover"
            role="dialog"
            aria-label="Üst Bar Gösterge Seçimi"
            style={{ left: `${popover.anchorLeft}px` }}
            className="hoi-panel fixed top-14 z-50 flex w-[356px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl"
          >
            {/* Popover Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-400/15 bg-slate-950/75 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                  {popover.mode === 'replace'
                    ? `Slot #${popover.slotIndex + 1} Değiştir`
                    : `Yeni Gösterge Ekle (${slots.length}/${MAX_HUD_SLOTS})`}
                </div>
                <div className="truncate text-xs font-semibold text-slate-100">
                  {popover.mode === 'replace' && editingMeta
                    ? `${editingMeta.label} yerine gösterge seç`
                    : 'Üst barda takip etmek istediğiniz veriyi seçin'}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {popover.mode === 'replace' && slots.length > MIN_HUD_SLOTS && (
                  <button
                    type="button"
                    data-testid="hud-remove-slot-btn"
                    onClick={handleRemoveActiveSlot}
                    title="Bu Slotu Kaldır"
                    aria-label="Bu Slotu Kaldır"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPopover(null)}
                  aria-label="Menüyü Kapat"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Categorized Metric Catalog */}
            <div className="custom-scroll max-h-[min(62vh,420px)] space-y-3 overflow-y-auto p-3">
              {HUD_CATEGORY_LABELS.map((cat) => {
                const items = HUD_METRIC_CATALOG.filter((m) => m.category === cat.id);
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      {cat.title}
                    </div>
                    <div className="space-y-1">
                      {items.map((item) => {
                        const readout = formatHudMetricReadout(item.id, snap);
                        const existingSlotIdx = slots.indexOf(item.id);
                        const isAlreadyShown = existingSlotIdx !== -1;
                        const isCurrentEditing =
                          popover.mode === 'replace' && existingSlotIdx === popover.slotIndex;
                        const disabledInAdd = popover.mode === 'add' && isAlreadyShown;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-pick-metric={item.id}
                            disabled={disabledInAdd}
                            onClick={() => handlePickMetric(item.id)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                              isCurrentEditing
                                ? 'border-sky-400/75 bg-sky-500/18 text-slate-50'
                                : disabledInAdd
                                  ? 'cursor-default border-slate-500/15 bg-slate-900/35 opacity-55'
                                  : 'border-slate-500/15 bg-slate-950/55 text-slate-200 hover:border-sky-400/50 hover:bg-slate-800/70'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <HudMetricIcon id={item.id} className="h-[22px] w-[22px] shrink-0" />
                              <span className="truncate text-xs font-medium">{item.label}</span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <div className="text-right">
                                <span
                                  className={`font-mono-num text-[11px] font-semibold ${item.accentClass}`}
                                >
                                  {readout.value}
                                </span>
                                <span
                                  className={`font-mono-num ml-1.5 text-[10px] ${deltaToneClass(readout.deltaTone)}`}
                                >
                                  {readout.delta}
                                </span>
                              </div>
                              {isAlreadyShown && (
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-500/20 text-sky-300">
                                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Popover Footer: Add New Slot (Max 6) + Reset to Default */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-400/15 bg-slate-950/75 px-3 py-2.5">
              <button
                type="button"
                data-testid="hud-add-slot-btn"
                disabled={slots.length >= MAX_HUD_SLOTS || popover.mode === 'add'}
                onClick={handleSwitchToAddMode}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-sky-400/45 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-100 transition-colors hover:border-sky-300/75 hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {slots.length >= MAX_HUD_SLOTS
                    ? `Maks. ${MAX_HUD_SLOTS} Gösterge`
                    : `Yeni Gösterge Ekle (${slots.length}/${MAX_HUD_SLOTS})`}
                </span>
              </button>

              <button
                type="button"
                data-testid="hud-reset-default-btn"
                onClick={handleResetDefaults}
                title="Varsayılan Görünüme Sıfırla"
                className="flex cursor-pointer items-center gap-1 rounded-md border border-slate-400/25 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-amber-400/50 hover:text-amber-200"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Sıfırla</span>
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
);

CustomizableHudStrip.displayName = 'CustomizableHudStrip';

/**
 * Isolated clock & speed control subscriber.
 * Only this compact subtree re-renders as dates advance at 1x/2x/3x.
 */
const ClockWidget: React.FC<{ clockStore: GameClockStore }> = React.memo(({ clockStore }) => {
  const snap = useSyncExternalStore(clockStore.subscribe, clockStore.getSnapshot);

  return (
    <div className="flex items-center gap-2">
      <div
        data-testid="hud-date"
        className="font-mono-num min-w-[112px] text-right text-xs font-semibold tracking-tight text-slate-100 sm:min-w-[124px] sm:text-[13px]"
      >
        {formatTurkishDate(snap.date)}
      </div>
      <div
        role="group"
        aria-label="Oyun Hızı Kontrolleri"
        className="flex items-center overflow-hidden rounded-md border border-slate-400/20 bg-slate-950/75"
      >
        {SPEED_OPTIONS.map((opt) => {
          const active = snap.speed === opt.speed;
          return (
            <button
              key={opt.speed}
              type="button"
              data-speed={opt.speed}
              aria-pressed={active}
              title={opt.title}
              onClick={() => clockStore.setSpeed(opt.speed)}
              className={`flex h-7 cursor-pointer items-center justify-center px-2 text-[11px] font-semibold transition-colors ${
                active
                  ? opt.speed === 0
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'bg-sky-500/30 text-sky-100'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              {opt.speed === 0 ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : opt.speed === 1 ? (
                <span className="flex items-center gap-0.5">
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span>1x</span>
                </span>
              ) : (
                opt.label
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
});

ClockWidget.displayName = 'ClockWidget';

export const TopHUD: React.FC<TopHUDProps> = React.memo(
  ({
    playerCountry,
    clockStore,
    economyStore,
    onFocusPlayer,
    onZoomIn,
    onZoomOut,
    onOpenCountrySelect,
  }) => {
    return (
      <header
        data-hud-shell="true"
        className="warroom-topbar fixed inset-x-0 top-0 z-40 flex h-13 items-center justify-between gap-2.5 px-3 sm:px-4"
      >
        {/* Left: Player Nation Identity */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onFocusPlayer}
            title="Başkente Odakla"
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md py-1 pr-2 text-left transition-colors hover:bg-slate-800/50 focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            <CountryFlag
              iso2={playerCountry.iso2}
              title={playerCountry.name}
              className="h-5 w-8 shrink-0 rounded-[2px] border border-white/25"
            />
            <div className="min-w-0">
              <div className="font-display truncate text-sm font-bold tracking-wide text-slate-100">
                {playerCountry.name}
              </div>
              <div className="hidden truncate text-[10px] text-slate-400 xl:block">
                {playerCountry.leaderName}
              </div>
            </div>
          </button>
        </div>

        {/* Center: Customizable Live Data Slots + Anchored Picker */}
        <CustomizableHudStrip economyStore={economyStore} />

        {/* Right: Isolated Date + Speed Controls + Compact Map/Country Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <ClockWidget clockStore={clockStore} />

          <div className="hidden h-6 w-px bg-slate-400/15 md:block" />

          <div className="hidden items-center overflow-hidden rounded-md border border-slate-400/20 bg-slate-950/75 md:flex">
            <button
              type="button"
              onClick={onZoomOut}
              title="Uzaklaştır"
              aria-label="Haritayı Uzaklaştır"
              className="flex h-7 w-7 cursor-pointer items-center justify-center text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              title="Yakınlaştır"
              aria-label="Haritayı Yakınlaştır"
              className="flex h-7 w-7 cursor-pointer items-center justify-center border-l border-slate-400/15 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCountrySelect}
            title="Ülke Seçimine Dön"
            className="flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-slate-400/20 bg-slate-900/75 px-2.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-sky-400/50 hover:text-slate-100"
          >
            <Globe2 className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden 2xl:inline">Ülke Seç</span>
          </button>
        </div>
      </header>
    );
  }
);

TopHUD.displayName = 'TopHUD';
