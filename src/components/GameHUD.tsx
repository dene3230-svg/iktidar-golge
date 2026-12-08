import React from 'react';
import {
  Briefcase,
  Coins,
  Cpu,
  Eye,
  FastForward,
  Handshake,
  Landmark,
  Layers,
  Mail,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Shield,
  Star,
  Swords,
  Users,
} from 'lucide-react';
import { calculateMonthlyProjection, formatTurnDate } from '../game/simulation';
import { computeArmyDisplayStrength, formatStrengthCompact } from '../game/warfareEngine';
import { CountryFlag } from './CountryFlag';
import type {
  CampaignState,
  GameBalanceConfig,
  MapLayerMode,
  MilitaryExpedition,
  MinistryTab,
} from '../types/game';

interface GameHUDProps {
  campaign: CampaignState;
  config: GameBalanceConfig;
  layerMode: MapLayerMode;
  activeMinistry: MinistryTab;
  isPoliticalOpen: boolean;
  pendingEventsCount: number;
  isRunning: boolean;
  simSpeed: 1 | 2 | 3;
  expeditions: MilitaryExpedition[];
  actionFeedback: string | null;
  onTogglePolitical: () => void;
  onOpenNotificationInbox: () => void;
  onSelectMinistry: (tab: MinistryTab) => void;
  onOpenExpedition: (expeditionId: string) => void;
  onFastForwardExpedition: (expeditionId: string) => void;
  onCycleLayer: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onOpenPause: () => void;
}

const LAYER_LABELS: Record<MapLayerMode, string> = {
  political: 'Siyasi Harita',
  stability: 'İstikrar Haritası',
  shadow: 'Gölge Ağı',
  economy: 'Ekonomi Haritası',
};

const MINISTRY_ITEMS: { id: Exclude<MinistryTab, null>; label: string; Icon: React.ElementType }[] = [
  { id: 'government', label: 'Devlet Yönetimi ve TBMM Yasama', Icon: Landmark },
  { id: 'ministries', label: 'Bakanlıklar Yönetimi', Icon: Briefcase },
  { id: 'economy', label: 'Ekonomi ve Bütçe', Icon: Coins },
  { id: 'laws', label: 'Yasalar ve İç Politika', Icon: Scale },
  { id: 'diplomacy', label: 'Diplomasi ve Dış İlişkiler', Icon: Handshake },
  { id: 'military', label: 'Ordu ve Savunma Sanayii', Icon: Swords },
  { id: 'shadow', label: 'Gölge Operasyonlar ve İstihbarat', Icon: Eye },
];

function formatManpower(val: number): string {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
  return String(val);
}

function formatDelta(val: number, decimals = 1): string {
  const fixed = decimals === 0 ? String(Math.round(val)) : val.toFixed(decimals);
  return val >= 0 ? `+${fixed}` : fixed;
}

export const GameHUD: React.FC<GameHUDProps> = React.memo(({
  campaign,
  config,
  layerMode,
  activeMinistry,
  isPoliticalOpen,
  pendingEventsCount,
  isRunning,
  simSpeed,
  expeditions,
  actionFeedback,
  onTogglePolitical,
  onOpenNotificationInbox,
  onSelectMinistry,
  onOpenExpedition,
  onFastForwardExpedition,
  onCycleLayer,
  onZoomIn,
  onZoomOut,
  onTogglePlay,
  onCycleSpeed,
  onOpenPause,
}) => {
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return null;

  const proj = calculateMonthlyProjection(campaign, config);
  const allCities = Object.values(campaign.cities);
  const totalCitiesCount = allCities.length;
  const ownedProvinceCount = allCities.filter(
    (c) => c.countryId === campaign.playerCountryId
  ).length;
  const hasWorldHegemony = totalCitiesCount > 0 && ownedProvinceCount === totalCitiesCount;
  const isGovernmentInExile = ownedProvinceCount === 0;
  const activeWars = Object.values(campaign.relations).filter((r) => r.status === 'war');
  const activeAllies = Object.values(campaign.relations).filter((r) => r.status === 'alliance');
  const dateText = formatTurnDate(campaign.year, campaign.month, campaign.day);

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* MODERN GEOPOLITICAL WAR ROOM HEADER BAR (#0B111E / #111827 / Steel Border) */}
      <header className="pointer-events-auto warroom-topbar relative flex w-full flex-col">
        <div className="flex w-full items-stretch justify-between gap-2 px-1.5 py-1">
          {/* TOP-LEFT: LARGE REAL SVG FLAG (OPENS POLITICAL PANEL) + 6 RESOURCES */}
          <div className="flex items-start gap-2 min-w-0">
            <button
              type="button"
              onClick={onTogglePolitical}
              aria-label="Siyasi Yönetim Panelini Aç"
              data-testid="flag-political-btn"
              title={`${player.name} — Siyasi Yönetim Paneli`}
              className={`group relative shrink-0 overflow-hidden rounded-[5px] border-2 bg-[#0B111E] shadow-[0_6px_18px_rgba(2,6,18,0.75)] transition-colors cursor-pointer ${
                isPoliticalOpen
                  ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/45'
                  : 'border-slate-400/30 hover:border-[#38BDF8]'
              }`}
            >
              <CountryFlag
                iso2={player.iso2}
                title={player.name}
                className="h-[46px] w-[72px] sm:h-[52px] sm:w-[82px]"
              />
              <div className="absolute inset-0 ring-1 ring-inset ring-black/35 pointer-events-none" />
            </button>

            {/* Stacked Resources Top Row + Status Metrics Bottom Row */}
            <div className="flex flex-col gap-1 min-w-0">
              {/* 6-Resource Dark Slate Glass Strip */}
              <div className="aoh-metric-well flex flex-wrap items-center divide-x divide-slate-400/15 rounded-[5px] px-1 py-0.5">
                {/* 1. Hazine / Altın */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('economy')}
                  title="Hazine ve Aylık Bütçe Dengesi"
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Coins className="h-4 w-4 shrink-0 text-[#EAB308]" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {player.treasury}
                    </div>
                    <div
                      className={`font-mono-num text-[10px] ${
                        proj.treasuryDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatDelta(proj.treasuryDelta, 1)}
                    </div>
                  </div>
                </button>

                {/* 2. İnsan Gücü / Nüfus */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('military')}
                  title="İnsan Gücü ve Seferberlik Rezervi"
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Users className="h-4 w-4 shrink-0 text-slate-300" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {formatManpower(player.manpower)}
                    </div>
                    <div className="font-mono-num text-[10px] text-emerald-400">
                      +{proj.manpowerDelta}
                    </div>
                  </div>
                </button>

                {/* 3. Teknoloji / Araştırma */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('military')}
                  title="Teknoloji ve Araştırma Puanı"
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Cpu className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {player.techPoints.toFixed(1)}
                    </div>
                    <div className="font-mono-num text-[10px] text-sky-300">
                      {formatDelta(proj.techDelta, 1)}
                    </div>
                  </div>
                </button>

                {/* 4. İstikrar / Bürokratik Güç */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('laws')}
                  title={`Bürokratik Güç · İstikrar %${player.stability}`}
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Shield className="h-4 w-4 shrink-0 text-indigo-300" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {player.bureaucracy}
                    </div>
                    <div className="font-mono-num text-[10px] text-emerald-300">
                      {formatDelta(proj.bureaucracyDelta, 1)}
                    </div>
                  </div>
                </button>

                {/* 5. Diplomasi Puanı */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('diplomacy')}
                  title="Diplomasi Puanı"
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Handshake className="h-4 w-4 shrink-0 text-sky-200" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {player.diplomacyPoints.toFixed(1)}
                    </div>
                    <div className="font-mono-num text-[10px] text-sky-300">
                      {formatDelta(proj.diplomacyDelta, 1)}
                    </div>
                  </div>
                </button>

                {/* 6. İstihbarat / Gölge Operasyon Puanı */}
                <button
                  type="button"
                  onClick={() => onSelectMinistry('shadow')}
                  title={`Gölge Operasyon Puanı · İstihbarat %${player.intelNetwork}`}
                  className="flex items-center gap-1.5 px-2 py-0.5 hover:bg-sky-400/10 cursor-pointer"
                >
                  <Eye className="h-4 w-4 shrink-0 text-[#EAB308]" />
                  <div className="leading-tight text-left">
                    <div className="font-mono-num text-[12px] font-bold text-slate-50">
                      {player.shadowPoints}
                    </div>
                    <div className="font-mono-num text-[10px] text-amber-300">
                      {formatDelta(proj.shadowPointsDelta, 1)}
                    </div>
                  </div>
                </button>
              </div>

              {/* Second Row directly under resources: Prestige, Provinces, Stability, Wars/Alliances */}
              <div className="flex items-center gap-2 text-[11px]">
                <div className="aoh-metric-well flex items-center gap-2.5 rounded-[4px] px-2.5 py-0.5">
                  <span
                    className="flex items-center gap-1 font-mono-num font-semibold text-slate-100"
                    title="Prestij Puanı"
                  >
                    <Star className="h-3 w-3 fill-[#EAB308] text-[#EAB308]" />
                    {player.prestige}
                  </span>
                  <span className="h-3 w-px bg-slate-500/30" />
                  <span
                    className="font-mono-num font-semibold text-slate-200"
                    title="Kontrol Edilen Eyalet Sayısı"
                  >
                    {ownedProvinceCount} Bölge
                  </span>
                  <span className="h-3 w-px bg-slate-500/30" />
                  <span className="font-mono-num text-slate-300" title="Ülke İstikrarı">
                    İstikrar %{player.stability}
                  </span>
                </div>

                {activeWars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectMinistry('diplomacy')}
                    className="flex items-center gap-1 rounded-[4px] border border-rose-500/60 bg-rose-950/80 px-2 py-0.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/80 cursor-pointer"
                    title="Aktif Savaş Durumu"
                  >
                    <Swords className="h-3 w-3 text-rose-400" />
                    <span>{activeWars.length} Savaş</span>
                  </button>
                )}

                {activeAllies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectMinistry('diplomacy')}
                    className="hidden sm:flex items-center gap-1 rounded-[4px] border border-emerald-500/45 bg-emerald-950/75 px-2 py-0.5 text-[11px] font-medium text-emerald-200 cursor-pointer"
                    title="Aktif Askeri İttifaklar"
                  >
                    <CountryFlag
                      iso2={campaign.countries[activeAllies[0].countryId]?.iso2 ?? player.iso2}
                      className="h-3 w-4 rounded-[1px]"
                    />
                    <span>{activeAllies.length} İttifak</span>
                  </button>
                )}
                {hasWorldHegemony && (
                  <span
                    data-testid="world-domination-badge"
                    className="flex items-center gap-1 rounded-[4px] border border-[#EAB308]/70 bg-amber-950/85 px-2 py-0.5 text-[11px] font-bold text-[#FDE047]"
                    title="Tüm bölgeler kontrol altında — serbest oyun sınırsız devam ediyor"
                  >
                    <Star className="h-3 w-3 fill-[#EAB308] text-[#EAB308]" />
                    <span>Küresel Hakimiyet (%100)</span>
                  </span>
                )}

                {isGovernmentInExile && (
                  <span
                    data-testid="exile-government-badge"
                    className="flex items-center gap-1 rounded-[4px] border border-amber-500/65 bg-amber-950/80 px-2 py-0.5 text-[11px] font-bold text-amber-200"
                    title="Tüm şehirler kaybedildi — Sürgün Hükümeti ve yeraltı direnişi olarak devam ediliyor"
                  >
                    <Eye className="h-3 w-3 text-[#EAB308]" />
                    <span>Sürgün Hükümeti · Yeraltı Direnişi</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* TOP-RIGHT: NOTIFICATION INBOX, MAP MODE, - / + ZOOM, DATE, PLAY/PAUSE/SPEED, MENU */}
          <div className="flex items-start gap-1.5 shrink-0">
            <div className="aoh-metric-well flex items-center rounded-[5px] overflow-hidden divide-x divide-slate-400/15">
              {/* Pending Diplomatic & Crisis Events Inbox Badge (No Auto-Popups!) */}
              <button
                type="button"
                onClick={onOpenNotificationInbox}
                aria-label="Diplomatik Bildirimler ve Olaylar"
                data-testid="notification-inbox-btn"
                title={
                  pendingEventsCount > 0
                    ? `${pendingEventsCount} bekleyen diplomatik bildirim — incelemek için tıklayın`
                    : 'Diplomatik bildirim kutusu'
                }
                className={`relative flex h-[36px] items-center gap-1.5 px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  pendingEventsCount > 0
                    ? 'bg-sky-950/85 text-sky-100 hover:bg-sky-900/90'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Mail
                  className={`h-3.5 w-3.5 ${
                    pendingEventsCount > 0 ? 'text-[#38BDF8]' : 'text-slate-400'
                  }`}
                />
                {pendingEventsCount > 0 && (
                  <span
                    data-testid="notification-count"
                    className="flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border border-amber-400/50 bg-rose-600 px-1 font-mono-num text-[10px] font-bold text-white shadow-sm"
                  >
                    {pendingEventsCount}
                  </span>
                )}
              </button>

              {/* Map Layer Mode Switcher */}
              <button
                type="button"
                onClick={onCycleLayer}
                title={`Harita Modu: ${LAYER_LABELS[layerMode]}`}
                className="flex h-[36px] items-center gap-1.5 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800/80 hover:text-white cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="hidden lg:inline">{LAYER_LABELS[layerMode]}</span>
              </button>

              {/* Zoom Out (-) */}
              <button
                type="button"
                onClick={onZoomOut}
                aria-label="Haritayı uzaklaştır"
                className="flex h-[36px] w-[34px] items-center justify-center text-slate-200 hover:bg-slate-800/80 hover:text-white cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>

              {/* Zoom In (+) */}
              <button
                type="button"
                onClick={onZoomIn}
                aria-label="Haritayı yakınlaştır"
                className="flex h-[36px] w-[34px] items-center justify-center text-slate-200 hover:bg-slate-800/80 hover:text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>

              {/* Date + Play / Pause / Speed */}
              <div className="flex h-[36px] items-center bg-[#0B111E]/95">
                <button
                  type="button"
                  onClick={onCycleSpeed}
                  title="Simülasyon hızını değiştir (1x / 2x / 3x)"
                  className="px-3 font-mono-num text-[12px] font-semibold text-slate-100 hover:text-[#38BDF8] cursor-pointer whitespace-nowrap"
                >
                  {dateText}
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  data-testid="play-pause-btn"
                  aria-label={isRunning ? 'Oyunu durdur' : 'Oyunu başlat'}
                  title={isRunning ? 'Durdur (Space)' : 'Başlat (Space)'}
                  className={`flex h-full items-center gap-1 px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isRunning
                      ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                      : 'bg-slate-800 text-slate-200 hover:bg-sky-600 hover:text-white'
                  }`}
                >
                  {isRunning ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  <span className="font-mono-num text-[10px]">{simSpeed}x</span>
                </button>
              </div>

              {/* Pause / Save Menu */}
              <button
                type="button"
                onClick={onOpenPause}
                aria-label="Oyun menüsü ve kayıt"
                title="Menü / Kayıt (Esc)"
                className="flex h-[36px] w-[36px] items-center justify-center text-slate-200 hover:bg-slate-800/80 hover:text-white cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* TOP-CENTER SYNCHRONIZED STATUS PLATE: "Aktif (1x)" WHEN RUNNING, "Durduruldu" ONLY WHEN PAUSED */}
        <div className="pointer-events-none absolute left-1/2 -bottom-[24px] -translate-x-1/2">
          <button
            type="button"
            onClick={onTogglePlay}
            data-testid="sim-status-banner"
            className={`pointer-events-auto flex items-center gap-1.5 rounded-b-[6px] border-x border-b px-4 py-0.5 text-[11px] font-semibold tracking-wide shadow-[0_6px_18px_rgba(2,6,18,0.72)] transition-colors cursor-pointer whitespace-nowrap ${
              isRunning
                ? 'border-[#38BDF8]/55 bg-[#0B111E]/95 text-[#38BDF8] hover:border-[#38BDF8] hover:text-sky-200'
                : 'border-amber-400/40 bg-[#0B111E]/95 text-amber-300 hover:border-amber-300 hover:text-amber-100'
            }`}
          >
            {isRunning ? (
              <>
                <Play className="h-2.5 w-2.5 fill-current text-emerald-400" />
                <span>Aktif ({simSpeed}x)</span>
              </>
            ) : (
              <>
                <Pause className="h-2.5 w-2.5 text-amber-400" />
                <span>Durduruldu</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* LEFT VERTICAL MINISTRY SIDEBAR (Fixed width 48px, z-50, never overlapped by panels) */}
      <aside
        aria-label="Bakanlık ve Yönetim Menüsü"
        className="pointer-events-auto hoi-panel fixed left-1 top-[72px] z-50 flex w-[48px] flex-col gap-1 rounded-[6px] p-1"
      >
        {MINISTRY_ITEMS.map(({ id, label, Icon }) => {
          const isActive =
            id === 'government' ? isPoliticalOpen || activeMinistry === 'government' : activeMinistry === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`ministry-tab-${id}`}
              onClick={() => {
                if (id === 'government') {
                  onTogglePolitical();
                } else {
                  onSelectMinistry(isActive ? null : id);
                }
              }}
              title={label}
              aria-label={label}
              className={`hoi-slot group relative flex h-[40px] w-full items-center justify-center rounded-[5px] transition-colors cursor-pointer ${
                isActive ? 'hoi-slot-active text-[#38BDF8]' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
            </button>
          );
        })}
      </aside>

      {/* ACTIVE EXPEDITIONS & RETURNING TROOPS COUNTDOWN TRACKER (Top-Right) */}
      {expeditions.length > 0 && (
        <aside
          aria-label="Aktif Askeri Seferler ve Geri Dönen Birlikler"
          data-testid="hud-expeditions-tracker"
          className="pointer-events-auto fixed right-3 top-[68px] z-30 flex w-[276px] max-w-[calc(100vw-72px)] flex-col gap-1.5"
        >
          {expeditions.map((exp) => {
            const target = campaign.countries[exp.targetCountryId];
            const targetName = target?.name ?? exp.targetCountryId;
            const totalStr = computeArmyDisplayStrength(exp.forces);
            const isReady = exp.status === 'awaiting_battle';
            const isReturning = exp.status === 'returning';
            const progressPct = isReady
              ? 100
              : Math.max(
                  6,
                  Math.min(100, Math.round(((exp.totalDays - exp.daysRemaining) / Math.max(1, exp.totalDays)) * 100))
                );

            return (
              <div
                key={exp.id}
                data-testid={`hud-expedition-${exp.id}`}
                className={`hoi-panel overflow-hidden rounded-[6px] border px-2.5 py-2 text-slate-100 ${
                  isReady
                    ? 'border-[#EAB308]/80 bg-[#17120a]/95'
                    : isReturning
                      ? 'border-emerald-500/55 bg-[#091815]/95'
                      : 'border-rose-500/60 bg-[#180c12]/95'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {target?.iso2 && (
                      <CountryFlag
                        iso2={target.iso2}
                        title={targetName}
                        className="h-[16px] w-[24px] shrink-0 rounded-[2px] border border-slate-400/35"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-bold text-white">
                        {isReturning
                          ? `Geri Dönen Birlikler - ${targetName}`
                          : `Askeri İşgal - ${targetName}`}
                      </div>
                      <div className="font-mono-num text-[10px] text-slate-300">
                        {formatStrengthCompact(totalStr)} Kuvvet ·{' '}
                        <span
                          className={
                            isReady
                              ? 'font-bold text-[#FDE047]'
                              : isReturning
                                ? 'font-bold text-emerald-300'
                                : 'font-bold text-rose-300'
                          }
                        >
                          {isReady ? 'Temas Kuruldu!' : `${exp.daysRemaining} gün`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isReady ? (
                    <button
                      type="button"
                      data-testid={`hud-expedition-battle-${exp.id}`}
                      onClick={() => onOpenExpedition(exp.id)}
                      className="flex shrink-0 items-center gap-1 rounded-[4px] border border-[#EAB308] bg-amber-600 px-2 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-amber-500 cursor-pointer"
                    >
                      <Swords className="h-3 w-3" />
                      <span>Savaşa Gir</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid={`hud-expedition-ff-${exp.id}`}
                      onClick={() => onFastForwardExpedition(exp.id)}
                      title="İntikal süresini hızla tamamla"
                      className="flex shrink-0 items-center gap-1 rounded-[4px] border border-slate-500/50 bg-slate-900/90 px-2 py-1 text-[10px] font-bold text-sky-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
                    >
                      {isReturning ? (
                        <RotateCcw className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <FastForward className="h-3 w-3 text-[#38BDF8]" />
                      )}
                      <span>İlerlet</span>
                    </button>
                  )}
                </div>

                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isReady ? 'bg-[#EAB308]' : isReturning ? 'bg-emerald-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </aside>
      )}

      {/* TOAST FEEDBACK (Compact & non-intrusive) */}
      {actionFeedback && (
        <div
          data-testid="hud-toast"
          className="pointer-events-none hoi-panel fixed bottom-4 right-3 z-40 max-w-sm rounded-[6px] border-[#38BDF8]/40 px-3.5 py-2 text-xs text-slate-100"
        >
          {actionFeedback}
        </div>
      )}
    </div>
  );
});

GameHUD.displayName = 'GameHUD';
