import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Anchor,
  Ban,
  CheckCircle2,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Handshake,
  MapPin,
  Repeat2,
  Scale,
  ScrollText,
  Shield,
  ShieldCheck,
  Swords,
  X,
} from 'lucide-react';
import {
  CASUS_BELLI_OPTIONS,
  computeDiplomaticStatus,
  type CasusBelliTypeId,
  type DiplomacyStore,
} from '../game/diplomacyStore';
import type { EconomyStore } from '../game/economyStore';
import { formatGdp, formatPopulation } from '../game/gameClock';
import { computeBrigadeStats } from '../game/militaryData';
import type { MilitaryStore } from '../game/militaryStore';
import type { CountryData, SelectedMapEntity } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';

type ForeignSubTab = 'diplomacy' | 'trade' | 'war';

interface CountryInfoCardProps {
  entity: SelectedMapEntity;
  isPlayerCountry: boolean;
  canSwitchToCountry: boolean;
  diplomacyStore: DiplomacyStore;
  militaryStore: MilitaryStore;
  economyStore: EconomyStore;
  onFocusEntity: () => void;
  onSwitchCountry: (country: CountryData) => void;
  onOpenPeaceModal: (enemyCountry: CountryData) => void;
  onClose: () => void;
}

export const CountryInfoCard: React.FC<CountryInfoCardProps> = React.memo(
  ({
    entity,
    isPlayerCountry,
    canSwitchToCountry,
    diplomacyStore,
    militaryStore,
    economyStore,
    onFocusEntity,
    onSwitchCountry,
    onOpenPeaceModal,
    onClose,
  }) => {
    const { country, province } = entity;
    const dipSnap = useSyncExternalStore(diplomacyStore.subscribe, diplomacyStore.getSnapshot);
    const milSnap = useSyncExternalStore(militaryStore.subscribe, militaryStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    const [activeTab, setActiveTab] = useState<ForeignSubTab>('diplomacy');
    const [selectedCbId, setSelectedCbId] = useState<CasusBelliTypeId>('border_security');
    const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

    const rec = useMemo(
      () => dipSnap.records[country.id] ?? diplomacyStore.getRecord(country),
      [dipSnap.records, diplomacyStore, country]
    );

    const activeWar = useMemo(
      () => milSnap.wars.find((w) => w.enemyCountryId === country.id) ?? null,
      [milSnap.wars, country.id]
    );
    const isAtWar = Boolean(activeWar);

    const playerTotalCombatPower = useMemo(
      () => milSnap.brigades.reduce((sum, b) => sum + computeBrigadeStats(b).powerRating, 0),
      [milSnap.brigades]
    );

    const status = computeDiplomaticStatus(rec, isAtWar);
    const relationScore = isAtWar ? -100 : rec.relationScore;
    const relationPct = Math.max(0, Math.min(100, ((relationScore + 100) / 200) * 100));

    const runDiplomaticAction = (res: { ok: boolean; message: string }) => {
      setFeedback({ kind: res.ok ? 'ok' : 'err', text: res.message });
    };

    const handleDeclareWar = (allowNoCb: boolean) => {
      const res = militaryStore.declareWar(country.id, allowNoCb);
      if (res.ok) {
        setFeedback({
          kind: 'ok',
          text: allowNoCb && !rec.casusBelli?.ready
            ? `${country.name} ülkesine gerekçesiz ani savaş ilan edildi! (-%25 İstikrar)`
            : `${country.name} ülkesine savaş ilan edildi — Cephe hattı haritada kırmızıya döndü.`,
        });
      } else {
        setFeedback({
          kind: 'err',
          text: res.reason ?? 'Savaş ilanı gerçekleştirilemedi.',
        });
      }
    };

    const statusTextColor =
      status.key === 'war'
        ? 'text-rose-400'
        : status.key === 'vassal'
          ? 'text-violet-300'
          : status.key === 'ally'
            ? 'text-emerald-300'
            : status.key === 'trade_partner'
              ? 'text-sky-300'
              : 'text-slate-300';

    const relationBarColor =
      isAtWar || relationScore <= -40
        ? 'bg-rose-500'
        : relationScore < 10
          ? 'bg-amber-400'
          : relationScore < 60
            ? 'bg-sky-400'
            : 'bg-emerald-400';

    return (
      <aside
        data-testid="country-info-card"
        aria-label={`${country.name} Bilgi Kartı`}
        className={`hoi-panel fixed top-16 right-3 z-20 flex max-h-[calc(100vh-372px)] w-[348px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl border ${
          isAtWar ? 'border-rose-500/55 shadow-[0_0_24px_rgba(225,29,72,0.22)]' : 'border-slate-400/20'
        }`}
      >
        {/* Top Identity Bar */}
        <div
          className={`flex items-start justify-between gap-2 border-b px-3.5 py-2.5 ${
            isAtWar
              ? 'border-rose-500/30 bg-rose-950/45'
              : 'border-slate-400/15 bg-slate-900/45'
          }`}
        >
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

        {/* Scrollable Body */}
        <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
          {/* Leader + Core Metrics Row */}
          <div className="flex items-center gap-3">
            <LeaderPortrait
              name={country.leaderName}
              imageUrl={country.leaderImageUrl}
              accentColor={country.color}
              countryCode={country.code}
              className="h-[58px] w-[46px] shrink-0 rounded-md border border-slate-400/25"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-100">
                {country.leaderName}
              </div>
              <div className="truncate text-[11px] text-sky-300">{country.leaderTitle}</div>
              {country.regimeType && (
                <div className="truncate text-[10px] text-slate-400">{country.regimeType}</div>
              )}
              <div className="font-mono-num mt-1 flex items-center gap-2 text-[10.5px] text-slate-300">
                <span>{formatPopulation(country.population)}</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-200">{formatGdp(country.gdp)}</span>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-300">%{country.stability}</span>
              </div>
            </div>
          </div>

          {/* Live Diplomatic Relation Indicator (Foreign Nations Only) */}
          {!isPlayerCountry && (
            <div
              data-testid="diplomatic-relation-bar"
              className="border-t border-slate-400/15 pt-2.5"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-400">Diplomatik İlişki</span>
                <div className="flex items-center gap-2">
                  <span
                    data-testid="diplomatic-status-label"
                    className={`font-bold tracking-wide uppercase ${statusTextColor} ${
                      isAtWar ? 'animate-pulse' : ''
                    }`}
                  >
                    {status.label}
                  </span>
                  <span className="font-mono-num font-bold text-slate-100">
                    {relationScore >= 0 ? `+${relationScore}` : relationScore}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-200 ${relationBarColor}`}
                  style={{ width: `${relationPct}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[9.5px] text-slate-500">
                <span>-100 Düşman</span>
                <span>0 Nötr</span>
                <span>+100 Müttefik</span>
              </div>
            </div>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              data-testid="diplomacy-feedback"
              className={`rounded-md border px-2.5 py-1.5 text-[11px] leading-snug ${
                feedback.kind === 'ok'
                  ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* WARTIME MODE: Crimson War Operations & Peace Negotiation Panel */}
          {!isPlayerCountry && isAtWar && activeWar && (
            <div
              data-testid="wartime-panel"
              className="space-y-3 rounded-lg border border-rose-500/35 bg-rose-950/30 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-rose-200">
                  <Swords className="h-3.5 w-3.5 text-rose-400" />
                  Savaş Harekat &amp; Cephe Durumu
                </span>
                {activeWar.blockaded && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300">
                    <Anchor className="h-3 w-3" />
                    Abluka
                  </span>
                )}
              </div>

              {/* War Score Meter (-100% .. +100%) */}
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Savaş Skoru</span>
                  <span
                    data-testid="wartime-warscore"
                    className={`font-mono-num font-bold ${
                      activeWar.warScorePct >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {activeWar.warScorePct >= 0 ? '+' : ''}
                    {Math.round(activeWar.warScorePct)}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className={`h-full transition-all ${
                      activeWar.warScorePct >= 0 ? 'bg-emerald-400' : 'bg-rose-500'
                    }`}
                    style={{
                      width: `${Math.max(4, Math.min(100, ((activeWar.warScorePct + 100) / 200) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Combat Comparison Stats */}
              <div className="grid grid-cols-2 gap-2 border-t border-rose-500/20 pt-2.5 text-[11px]">
                <div>
                  <div className="text-[10px] text-slate-400">Aktif Güç (Siz / Düşman)</div>
                  <div className="font-mono-num mt-0.5 font-semibold text-slate-100">
                    <span className="text-emerald-300">{playerTotalCombatPower}</span>
                    <span className="mx-1 text-slate-500">/</span>
                    <span className="text-rose-300">{Math.round(activeWar.enemyGarrisonPower)}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Kayıplar (Siz / Düşman)</div>
                  <div className="font-mono-num mt-0.5 font-semibold text-slate-100">
                    <span className="text-amber-300">
                      {activeWar.playerCasualties.toLocaleString('tr-TR')}
                    </span>
                    <span className="mx-1 text-slate-500">/</span>
                    <span className="text-rose-300">
                      {activeWar.enemyCasualties.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </div>
                <div className="col-span-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">İşgal Edilen Düşman İli</span>
                  <span className="font-mono-num font-bold text-emerald-300">
                    {activeWar.occupiedProvincesCount} il
                  </span>
                </div>
              </div>

              {/* Primary Peace Negotiation Modal Trigger */}
              <button
                type="button"
                data-testid="open-peace-modal-btn"
                onClick={() => onOpenPeaceModal(country)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-100 transition-colors hover:bg-amber-500/30"
              >
                <Scale className="h-4 w-4 text-amber-300" />
                <span>Barış Antlaşması &amp; Müzakere Penceresi</span>
              </button>
            </div>
          )}

          {/* PEACETIME MODE: 3 Clean Sub-Tabs */}
          {!isPlayerCountry && !isAtWar && (
            <div className="space-y-2.5">
              {/* Single-line 3-Tab Header */}
              <div className="grid grid-cols-3 border-b border-slate-400/20">
                <button
                  type="button"
                  data-testid="foreign-tab-diplomacy"
                  onClick={() => {
                    setActiveTab('diplomacy');
                    setFeedback(null);
                  }}
                  className={`cursor-pointer border-b-2 pb-2 text-center text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeTab === 'diplomacy'
                      ? 'border-sky-400 text-sky-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Diplomasi
                </button>
                <button
                  type="button"
                  data-testid="foreign-tab-trade"
                  onClick={() => {
                    setActiveTab('trade');
                    setFeedback(null);
                  }}
                  className={`cursor-pointer border-b-2 pb-2 text-center text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeTab === 'trade'
                      ? 'border-emerald-400 text-emerald-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Ticaret &amp; Vasal
                </button>
                <button
                  type="button"
                  data-testid="foreign-tab-war"
                  onClick={() => {
                    setActiveTab('war');
                    setFeedback(null);
                  }}
                  className={`cursor-pointer border-b-2 pb-2 text-center text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeTab === 'war'
                      ? 'border-rose-400 text-rose-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Savaş Sebebi
                </button>
              </div>

              {/* TAB A: DIPLOMACY & ALLIANCE */}
              {activeTab === 'diplomacy' && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="dip-improve-btn"
                      onClick={() => runDiplomaticAction(diplomacyStore.improveRelations(country))}
                      className="flex cursor-pointer items-center justify-between rounded-md border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-2 text-left text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/22"
                    >
                      <span>Elçi Gönder (+15)</span>
                      <span className="font-mono-num text-[10px] text-emerald-300">25 PP</span>
                    </button>
                    <button
                      type="button"
                      data-testid="dip-note-btn"
                      onClick={() => runDiplomaticAction(diplomacyStore.sendDiplomaticNote(country))}
                      className="flex cursor-pointer items-center justify-between rounded-md border border-rose-400/30 bg-rose-500/12 px-2.5 py-2 text-left text-[11px] font-semibold text-rose-100 hover:bg-rose-500/22"
                    >
                      <span>Nota Ver (-20)</span>
                      <span className="font-mono-num text-[10px] text-rose-300">15 PP</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="dip-nap-btn"
                    disabled={rec.nonAggressionPact}
                    onClick={() =>
                      runDiplomaticAction(diplomacyStore.signNonAggressionPact(country))
                    }
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-slate-400/20 bg-slate-900/75 px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-sky-400/45 disabled:cursor-default disabled:border-emerald-400/35 disabled:bg-emerald-500/10 disabled:text-emerald-200"
                  >
                    <span className="flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5 text-sky-400" />
                      Saldırmazlık Paktı
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400">
                      {rec.nonAggressionPact ? 'Aktif' : '+50 İlişki · 20 PP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="dip-alliance-btn"
                    disabled={rec.militaryAlliance}
                    onClick={() =>
                      runDiplomaticAction(diplomacyStore.proposeMilitaryAlliance(country))
                    }
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-slate-400/20 bg-slate-900/75 px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-emerald-400/45 disabled:cursor-default disabled:border-emerald-400/35 disabled:bg-emerald-500/10 disabled:text-emerald-200"
                  >
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Askeri İttifak Teklif Et
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400">
                      {rec.militaryAlliance ? 'Müttefik' : '+75 İlişki · 35 PP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="dip-access-btn"
                    disabled={rec.militaryAccess}
                    onClick={() =>
                      runDiplomaticAction(diplomacyStore.requestMilitaryAccess(country))
                    }
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-slate-400/20 bg-slate-900/75 px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-sky-400/45 disabled:cursor-default disabled:border-sky-400/35 disabled:bg-sky-500/10 disabled:text-sky-200"
                  >
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" />
                      Askeri Geçiş İzni İste
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400">
                      {rec.militaryAccess ? 'Açık' : '+25 İlişki · 15 PP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="dip-aid-btn"
                    onClick={() => runDiplomaticAction(diplomacyStore.sendAid(country, 120))}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-[11px] font-medium text-amber-100 hover:bg-amber-500/20"
                  >
                    <span className="flex items-center gap-1.5">
                      <Coins className="h-3.5 w-3.5 text-amber-300" />
                      Ekonomik &amp; Askeri Yardım (+18)
                    </span>
                    <span className="font-mono-num text-[10px] text-amber-200">$120M · 10 PP</span>
                  </button>
                </div>
              )}

              {/* TAB B: TRADE & VASSALAGE */}
              {activeTab === 'trade' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    data-testid="dip-trade-btn"
                    onClick={() =>
                      runDiplomaticAction(diplomacyStore.toggleTradeAgreement(country))
                    }
                    className={`flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                      rec.tradeAgreement
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100 hover:bg-rose-500/15'
                        : 'border-slate-400/20 bg-slate-900/75 text-slate-200 hover:border-emerald-400/45'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Handshake className="h-3.5 w-3.5 text-emerald-400" />
                      {rec.tradeAgreement ? 'Ticaret Anlaşmasını İptal Et' : 'Ticaret Anlaşması İmzala'}
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400">
                      {rec.tradeAgreement ? 'Aktif' : 'İthalat/İhracat'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="dip-sanction-btn"
                    onClick={() =>
                      runDiplomaticAction(diplomacyStore.toggleEconomicSanctions(country))
                    }
                    className={`flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                      rec.sanctioned
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                        : 'border-rose-400/30 bg-rose-950/35 text-rose-200 hover:bg-rose-500/20'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Ban className="h-3.5 w-3.5 text-rose-400" />
                      {rec.sanctioned ? 'Ekonomik Yaptırımı Kaldır' : 'Ekonomik Yaptırım Uygula'}
                    </span>
                    <span className="font-mono-num text-[10px] text-rose-300">
                      {rec.sanctioned ? 'Yürürlükte' : '-28 İlişki · 20 PP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="dip-vassal-btn"
                    disabled={rec.isVassal}
                    onClick={() =>
                      runDiplomaticAction(
                        diplomacyStore.proposeDiplomaticVassalage(country, playerTotalCombatPower)
                      )
                    }
                    className="flex w-full cursor-pointer items-center justify-between rounded-md border border-violet-400/35 bg-violet-500/12 px-2.5 py-2 text-[11px] font-semibold text-violet-100 hover:bg-violet-500/22 disabled:cursor-default disabled:opacity-75"
                  >
                    <span className="flex items-center gap-1.5">
                      <Crown className="h-3.5 w-3.5 text-violet-300" />
                      {rec.isVassal ? 'Vasal / Himaye Aktif' : 'Diplomatik Vasallık Teklif Et'}
                    </span>
                    <span className="font-mono-num text-[10px] text-violet-200">
                      {rec.isVassal ? `+$${rec.vassalDailyTreasury}M/g` : '+80 İlişki · 60 PP'}
                    </span>
                  </button>

                  {rec.reparationsDaysLeft > 0 && (
                    <div className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      Savaş Tazminatı Aktif: +${rec.reparationsDailyTreasury}M/gün (
                      {rec.reparationsDaysLeft} gün kaldı)
                    </div>
                  )}
                </div>
              )}

              {/* TAB C: CASUS BELLI & WAR DECLARATION */}
              {activeTab === 'war' && (
                <div className="space-y-2">
                  {/* Active Casus Belli Status */}
                  {rec.casusBelli ? (
                    <div className="rounded-lg border border-amber-400/40 bg-amber-500/12 p-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 font-bold text-amber-200">
                          <ScrollText className="h-3.5 w-3.5 text-amber-300" />
                          {rec.casusBelli.title}
                        </span>
                        <span className="font-mono-num font-bold text-amber-100">
                          {rec.casusBelli.ready
                            ? 'HAZIR'
                            : `${rec.casusBelli.progressDays}/${rec.casusBelli.totalDays}g`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className={`h-full ${
                            rec.casusBelli.ready ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{
                            width: `${Math.min(
                              100,
                              (rec.casusBelli.progressDays / rec.casusBelli.totalDays) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        {CASUS_BELLI_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedCbId(opt.id)}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                              selectedCbId === opt.id
                                ? 'border-amber-400/60 bg-amber-500/16 text-amber-100'
                                : 'border-slate-400/20 bg-slate-900/70 text-slate-300 hover:border-slate-300/35'
                            }`}
                          >
                            <span className="truncate font-medium">{opt.title}</span>
                            <span className="font-mono-num ml-2 shrink-0 text-[10px] text-amber-300">
                              {opt.ppCost} PP · 20g
                            </span>
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        data-testid="start-casus-belli-btn"
                        disabled={rec.isVassal}
                        onClick={() =>
                          runDiplomaticAction(diplomacyStore.startCasusBelli(country, selectedCbId))
                        }
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <ScrollText className="h-3.5 w-3.5" />
                        Savaş Sebebi Oluştur (20 Gün)
                      </button>
                    </>
                  )}

                  {/* Red Declare War Actions */}
                  {rec.casusBelli?.ready ? (
                    <button
                      type="button"
                      data-testid="declare-war-btn"
                      onClick={() => handleDeclareWar(false)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-400/75 bg-rose-600/85 px-3 py-2 text-xs font-bold text-white shadow-lg transition-colors hover:bg-rose-500"
                    >
                      <Flame className="h-4 w-4" />
                      Meşru Gerekçeyle Savaş İlan Et
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="declare-war-btn"
                      onClick={() => handleDeclareWar(true)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-500/65 bg-rose-700/75 px-3 py-2 text-xs font-bold text-rose-50 transition-colors hover:bg-rose-600"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                      <span>Savaş İlan Et (Gerekçesiz: -%25 İstikrar)</span>
                    </button>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Mevcut PP: {Math.round(econSnap.politicalPower)}</span>
                    <span>İstikrar: %{Math.round(econSnap.stability)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {isPlayerCountry && country.description && (
            <p className="border-t border-slate-400/10 pt-2.5 text-[11px] leading-relaxed text-slate-400">
              {country.description}
            </p>
          )}
        </div>

        {/* Compact Footer Actions */}
        <div className="flex items-center gap-2 border-t border-slate-400/15 bg-slate-900/65 px-3.5 py-2.5">
          <button
            type="button"
            onClick={onFocusEntity}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-slate-400/20 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
          >
            <Crosshair className="h-3.5 w-3.5 text-sky-400" />
            <span>Odakla</span>
          </button>
          {!isPlayerCountry && canSwitchToCountry && (
            <button
              type="button"
              onClick={() => onSwitchCountry(country)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-sky-400/55 bg-sky-500/18 px-2.5 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-500/28"
            >
              <Repeat2 className="h-3.5 w-3.5" />
              <span>Bu Ülkeyi Yönet</span>
            </button>
          )}
        </div>
      </aside>
    );
  }
);

CountryInfoCard.displayName = 'CountryInfoCard';
