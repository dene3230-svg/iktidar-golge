import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Landmark, X } from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import { getGovernanceProfile, type CabinetMinisterData } from '../game/governanceData';
import type { IdeologyStore } from '../game/ideologyStore';
import type { LegislationStore } from '../game/legislationStore';
import type { MinistryStore } from '../game/ministryStore';
import { getCabinetMinisterEmblem } from '../game/officialEmblems';
import type { CountryData } from '../types/game';
import { ConstitutionLawsSection } from './ConstitutionLawsSection';
import { CountryFlag } from './CountryFlag';
import { IdeologyPropagandaSection } from './IdeologyPropagandaSection';
import { LeaderPortrait } from './LeaderPortrait';
import { OfficialEmblem } from './OfficialEmblem';
import { ParliamentHemicycle } from './ParliamentHemicycle';
import { PartyLogoBadge } from './PartyLogoBadge';

interface GovernancePanelProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  ministryStore: MinistryStore;
  legislationStore: LegislationStore;
  ideologyStore: IdeologyStore;
  onClose: () => void;
}

type GovernanceTab = 'all' | 'constitution' | 'laws' | 'ideology' | 'parliament' | 'cabinet';
type CabinetFilter = 'all' | 'security' | 'economy' | 'social';

function matchesCabinetFilter(
  category: CabinetMinisterData['category'],
  filter: CabinetFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'security') {
    return (
      category === 'executive' ||
      category === 'foreign' ||
      category === 'defense' ||
      category === 'interior' ||
      category === 'justice'
    );
  }
  if (filter === 'economy') {
    return category === 'economy' || category === 'industry';
  }
  return category === 'social';
}

export const GovernancePanel: React.FC<GovernancePanelProps> = React.memo(
  ({ playerCountry, economyStore, ministryStore, legislationStore, ideologyStore, onClose }) => {
    const minSnap = useSyncExternalStore(ministryStore.subscribe, ministryStore.getSnapshot);
    const legSnap = useSyncExternalStore(legislationStore.subscribe, legislationStore.getSnapshot);
    const ideoSnap = useSyncExternalStore(ideologyStore.subscribe, ideologyStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    const [activeTab, setActiveTab] = useState<GovernanceTab>('all');
    const [cabinetFilter, setCabinetFilter] = useState<CabinetFilter>('all');
    const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{
      message: string;
      tone: 'success' | 'warning';
    } | null>(null);
    const feedbackTimerRef = useRef<number | null>(null);
    const scrollBodyRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      scrollBodyRef.current?.scrollTo({ top: 0 });
    }, [activeTab]);

    const showFeedback = useCallback((message: string, tone: 'success' | 'warning' = 'success') => {
      setFeedback({ message, tone });
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        feedbackTimerRef.current = null;
      }, 4800);
    }, []);

    useEffect(() => {
      return () => {
        if (feedbackTimerRef.current !== null) {
          window.clearTimeout(feedbackTimerRef.current);
        }
      };
    }, []);

    // Reset view filters when player switches countries
    useEffect(() => {
      setExpandedSummaryId(null);
      setCabinetFilter('all');
      setFeedback(null);
    }, [playerCountry.id]);

    const profile = useMemo(() => getGovernanceProfile(playerCountry), [playerCountry]);
    const { constitutional, cabinet } = profile;

    const { rulingBloc } = ideoSnap;
    const isInitialRuling = ideoSnap.rulingBlocId === 'akp' && ideoSnap.powerShiftsCount === 0;
    const activeLeaderName = isInitialRuling ? playerCountry.leaderName : rulingBloc.leaderName;
    const activeLeaderTitle = isInitialRuling
      ? `${playerCountry.leaderTitle} · ${rulingBloc.partyName}`
      : rulingBloc.leaderTitle;
    const activeLeaderImageUrl = isInitialRuling
      ? playerCountry.leaderImageUrl
      : (rulingBloc.leaderImageUrl ?? playerCountry.leaderImageUrl);

    // Apply live constitutional, legal, and ideological overrides
    const liveGovernmentType =
      legSnap.constitutionalOverlay.governmentTypeOverride ?? constitutional.governmentType;
    const liveIdeologyLabel = isInitialRuling
      ? constitutional.rulingIdeology
      : `${rulingBloc.partyName} — ${rulingBloc.ideologyLabel}`;
    const liveElectoralSystem =
      legSnap.constitutionalOverlay.electoralSystemOverride ?? constitutional.electoralSystem;
    const livePublicSupport = Math.max(
      5,
      Math.min(
        99,
        Math.round(
          (constitutional.publicSupportPct +
            legSnap.constitutionalOverlay.publicSupportDelta +
            ideoSnap.publicSupportDelta) *
            10
        ) / 10
      )
    );
    const liveBureaucracy = Math.max(
      15,
      Math.min(
        100,
        Math.round(
          constitutional.bureaucracyEfficiencyPct +
            legSnap.constitutionalOverlay.bureaucracyEfficiencyDelta +
            ideoSnap.bureaucracyDelta
        )
      )
    );

    const visibleCabinet = useMemo(
      () => cabinet.filter((m) => matchesCabinetFilter(m.category, cabinetFilter)),
      [cabinet, cabinetFilter]
    );

    return (
      <section
        aria-label="Devlet Yönetimi, Anayasa, Yasalar, İdeoloji, Parlamento ve Kabine"
        data-testid="governance-panel"
        className="hoi-panel pointer-events-auto flex max-h-[calc(100vh-80px)] w-[716px] max-w-[calc(100vw-92px)] flex-col overflow-hidden rounded-xl"
      >
        {/* Sticky Panel Header */}
        <div className="shrink-0 border-b border-slate-400/15 bg-[#08101f]/95 px-4 pt-3 pb-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-slate-900/90 text-sky-300">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display truncate text-sm font-bold tracking-wide text-slate-100">
                  Devlet Yönetimi &amp; Anayasa
                </h2>
                <p className="truncate text-[11px] text-slate-400">
                  {constitutional.officialName} · {rulingBloc.partyName} İktidarı
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div
                data-testid="header-ruling-party-chip"
                className="hidden items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-500/10 py-0.5 pr-2 pl-1 text-[11px] font-bold text-amber-200 sm:flex"
              >
                <PartyLogoBadge
                  partyId={rulingBloc.logoId}
                  customName={rulingBloc.partyName}
                  customColor={rulingBloc.color}
                  size="xs"
                />
                <span>{rulingBloc.shortName}</span>
              </div>
              <div className="font-mono-num hidden items-center gap-1 rounded-md border border-purple-400/25 bg-purple-500/12 px-2 py-1 text-[11px] font-bold text-purple-200 sm:flex">
                <span>{Math.floor(econSnap.politicalPower)} PP</span>
              </div>
              <div className="font-mono-num hidden items-center gap-1 rounded-md border border-sky-400/25 bg-sky-500/12 px-2 py-1 text-[11px] font-bold text-sky-200 md:flex">
                <span>
                  {legSnap.effectiveRulingSeats}/{legSnap.totalSeats} Oy
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Modülü Kapat"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 6-Tab Segmented Section Navigation */}
          <div
            role="tablist"
            aria-label="Devlet Paneli Bölümleri"
            className="mt-2.5 grid grid-cols-6 gap-1 rounded-lg bg-slate-950/75 p-1"
          >
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'constitution', label: 'Anayasa' },
                { id: 'laws', label: `Yasalar (${legSnap.activeLawsCount})` },
                { id: 'ideology', label: 'İdeoloji & Prop.' },
                { id: 'parliament', label: 'Parlamento' },
                { id: 'cabinet', label: `Kabine (${cabinet.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-gov-tab={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer truncate rounded-md px-1.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-sky-500/22 text-sky-100 ring-1 ring-sky-400/50'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Live Legislative & Ideological Action Feedback Banner */}
          {feedback && (
            <div
              data-testid="governance-feedback"
              role="status"
              className={`mt-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium ${
                feedback.tone === 'success'
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div ref={scrollBodyRef} className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {/* SECTION 1: COUNTRY IDENTITY, LEADER, OFFICIAL RULING PARTY LOGO & 1982 CONSTITUTION */}
          {(activeTab === 'all' || activeTab === 'constitution') && (
            <section data-testid="constitutional-section" className="space-y-3.5">
              {/* Official State Header & Live Head of State + Official Ruling Party Logo */}
              <div
                data-testid="leader-ruling-card"
                className="flex items-start gap-3.5 rounded-lg border border-slate-400/15 bg-[#060d1b]/80 p-3"
              >
                <LeaderPortrait
                  name={activeLeaderName}
                  imageUrl={activeLeaderImageUrl}
                  accentColor={rulingBloc.color}
                  countryCode={playerCountry.code}
                  className="h-[92px] w-[74px] shrink-0 rounded-md border border-slate-400/25"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <CountryFlag
                        iso2={playerCountry.iso2}
                        title={constitutional.officialName}
                        className="h-4 w-6 shrink-0 rounded-[2px] border border-white/25"
                      />
                      <span className="truncate text-[11px] font-semibold tracking-wide text-amber-300">
                        {constitutional.officialName}
                      </span>
                    </div>
                    <PartyLogoBadge
                      partyId={rulingBloc.logoId}
                      secondaryPartyId={rulingBloc.secondaryLogoId}
                      customName={rulingBloc.partyName}
                      customColor={rulingBloc.color}
                      size="sm"
                    />
                  </div>

                  <h3 className="font-display mt-1 truncate text-base font-bold text-slate-100">
                    {activeLeaderName}
                  </h3>
                  <div className="text-xs font-medium text-sky-300">{activeLeaderTitle}</div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                    {isInitialRuling ? playerCountry.description : rulingBloc.description}
                  </p>
                </div>
              </div>

              {/* 2-Column Constitutional & Administrative Data Grid (Live Synced with Amendments & Ideology) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  data-testid="gov-system-card"
                  className="rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5"
                >
                  <div className="text-[10px] font-semibold tracking-wide text-slate-400">
                    Yönetim Biçimi
                  </div>
                  <div className="mt-1 text-xs leading-snug font-semibold text-slate-100">
                    {liveGovernmentType}
                  </div>
                </div>

                <div
                  data-testid="ruling-ideology-overview"
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold tracking-wide text-slate-400">
                      İktidar İdeolojisi / Yönelim
                    </div>
                    <div className="mt-1 text-xs leading-snug font-semibold text-slate-100">
                      {liveIdeologyLabel}
                    </div>
                  </div>
                  <PartyLogoBadge
                    partyId={rulingBloc.logoId}
                    customName={rulingBloc.partyName}
                    customColor={rulingBloc.color}
                    size="sm"
                  />
                </div>

                <div className="rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5">
                  <div className="text-[10px] font-semibold tracking-wide text-slate-400">
                    Başkent &amp; İdari Yapı
                  </div>
                  <div className="mt-1 text-xs leading-snug font-semibold text-slate-100">
                    {constitutional.capitalAndAdmin}
                  </div>
                </div>

                <div
                  data-testid="electoral-system-card"
                  className="rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5"
                >
                  <div className="text-[10px] font-semibold tracking-wide text-slate-400">
                    Seçim Sistemi &amp; Sonraki Seçim
                  </div>
                  <div className="mt-1 text-xs leading-snug font-semibold text-slate-100">
                    {liveElectoralSystem}
                    <span className="text-slate-400"> · </span>
                    <span className="text-sky-300">{constitutional.nextElection}</span>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-wide text-slate-400">
                      Halk Desteği / Meşruiyet
                    </span>
                    <span className="font-mono-num text-xs font-bold text-emerald-300">
                      %{livePublicSupport.toFixed(1).replace('.', ',')}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${Math.min(100, livePublicSupport)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-400/15 bg-[#060d1b]/70 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-wide text-slate-400">
                      Bürokrasi Verimliliği
                    </span>
                    <span className="font-mono-num text-xs font-bold text-sky-300">
                      %{liveBureaucracy}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-400 transition-all"
                      style={{ width: `${Math.min(100, liveBureaucracy)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Interactive 1982 Constitution Articles & Amendment Mechanics */}
              <ConstitutionLawsSection
                mode="constitution"
                economyStore={economyStore}
                legislationStore={legislationStore}
                ideologyStore={ideologyStore}
                onFeedback={showFeedback}
              />
            </section>
          )}

          {/* Divider when viewing all */}
          {activeTab === 'all' && <hr className="border-slate-400/15" />}

          {/* SECTION 2: GENERAL NATIONAL LAWS & PARTY-EXCLUSIVE LAWS */}
          {(activeTab === 'all' || activeTab === 'laws') && (
            <ConstitutionLawsSection
              mode="laws"
              economyStore={economyStore}
              legislationStore={legislationStore}
              ideologyStore={ideologyStore}
              onFeedback={showFeedback}
            />
          )}

          {/* Divider when viewing all */}
          {activeTab === 'all' && <hr className="border-slate-400/15" />}

          {/* SECTION 3: IDEOLOGY, PROPAGANDA & POWER TRANSITION */}
          {(activeTab === 'all' || activeTab === 'ideology') && (
            <IdeologyPropagandaSection
              economyStore={economyStore}
              ideologyStore={ideologyStore}
              onFeedback={showFeedback}
            />
          )}

          {/* Divider when viewing all */}
          {activeTab === 'all' && <hr className="border-slate-400/15" />}

          {/* SECTION 4: LIVE PARLIAMENT & POLITICAL PARTIES (WITH REAL OFFICIAL LOGOS) */}
          {(activeTab === 'all' || activeTab === 'parliament') && (
            <ParliamentHemicycle parliament={ideoSnap.liveParliament} />
          )}

          {/* Divider when viewing all */}
          {activeTab === 'all' && <hr className="border-slate-400/15" />}

          {/* SECTION 5: READ-ONLY CABINET STATUS LIST (+ / - IMPACT BADGES) */}
          {(activeTab === 'all' || activeTab === 'cabinet') && (
            <section data-testid="cabinet-section" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
                    Bakanlar Kurulu / Kabine Durumu
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {cabinet.length} Bakan Görevde · Anlık etki özeti
                  </p>
                </div>

                {/* Compact Cabinet Category Filter */}
                <div className="flex items-center gap-1 rounded-md bg-slate-950/75 p-0.5">
                  {(
                    [
                      { id: 'all', label: 'Tümü' },
                      { id: 'security', label: 'Güvenlik' },
                      { id: 'economy', label: 'Ekonomi' },
                      { id: 'social', label: 'Sosyal' },
                    ] as const
                  ).map((f) => {
                    const isAct = cabinetFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setCabinetFilter(f.id)}
                        className={`cursor-pointer rounded px-2 py-1 text-[10px] font-semibold whitespace-nowrap transition-colors ${
                          isAct
                            ? 'bg-sky-500/25 text-sky-100'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Read-Only Minister Status Cards */}
              <div className="space-y-2">
                {visibleCabinet.map((minister) => {
                  const isSummaryOpen = expandedSummaryId === minister.id;
                  const liveOverlay = minSnap.cabinetOverlays[minister.id];
                  const activeEffects = liveOverlay ? liveOverlay.effects : minister.effects;
                  const activeSummary = liveOverlay ? liveOverlay.summary : minister.summary;

                  return (
                    <button
                      key={minister.id}
                      type="button"
                      data-minister-id={minister.id}
                      aria-expanded={isSummaryOpen}
                      onClick={() =>
                        setExpandedSummaryId((prev) => (prev === minister.id ? null : minister.id))
                      }
                      className={`block w-full cursor-pointer rounded-lg border text-left transition-colors ${
                        isSummaryOpen
                          ? 'border-sky-400/35 bg-[#0a162c]/90'
                          : 'border-slate-400/15 bg-[#060d1b]/75 hover:border-slate-400/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                        {/* Left: Official Ministry Emblem + Minister Portrait + Title & Name */}
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <OfficialEmblem
                            spec={getCabinetMinisterEmblem(
                              playerCountry.id,
                              minister.id,
                              minister.category,
                              minister.shortMinistry
                            )}
                            size="sm"
                          />
                          <LeaderPortrait
                            name={minister.name}
                            imageUrl={minister.portraitUrl}
                            accentColor={playerCountry.color}
                            countryCode={playerCountry.code}
                            loading="lazy"
                            className="h-11 w-9 shrink-0 rounded-md border border-slate-400/25"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[10.5px] font-semibold text-sky-300">
                              {minister.ministry}
                            </div>
                            <div className="mt-0.5 truncate text-xs font-bold text-slate-100">
                              {minister.name}
                            </div>
                            {liveOverlay && (
                              <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                {liveOverlay.activePolicyName}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Crisp Green (+) Bonus & Red (-) Cost Badges (Live Synced) */}
                        <div className="flex max-w-[46%] shrink-0 flex-wrap items-end justify-end gap-1">
                          {activeEffects.map((eff, idx) => (
                            <span
                              key={`${minister.id}-eff-${idx}`}
                              data-effect-kind={eff.kind}
                              className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] leading-tight font-semibold whitespace-nowrap ${
                                eff.kind === 'positive'
                                  ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                  : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                              }`}
                            >
                              {eff.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {isSummaryOpen && (
                        <div
                          data-testid={`minister-summary-${minister.id}`}
                          className="border-t border-slate-400/12 px-3 py-2 text-[11px] leading-relaxed text-slate-300"
                        >
                          {activeSummary}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </section>
    );
  }
);

GovernancePanel.displayName = 'GovernancePanel';
