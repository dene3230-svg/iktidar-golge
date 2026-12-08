import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  Crosshair,
  Eye,
  FileText,
  Flame,
  Lock,
  Megaphone,
  Minus,
  Plus,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Sparkles,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { getPartyEmblem } from '../game/emblemRegistry';
import { AgencyEmblem } from './AgencyEmblem';
import { CountryFlag } from './CountryFlag';
import { OfficialEmblem } from './OfficialEmblem';
import {
  ASSASSINATION_ROLES,
  INTEL_DIRECTORATES,
  PROXY_IDEOLOGY_META,
  SPY_OPERATIONS_CATALOG,
  computeOperationOdds,
  generateGraduatedIntelDossier,
  getAgencyProfile,
  getAssignedAgentsCount,
  getDirectorateUpgradeCost,
  getMaxFieldAgents,
} from '../game/intelligenceData';
import type {
  AssassinationTargetRole,
  CampaignState,
  IntelDirectorateId,
  ProxyPartyIdeology,
  SpyOperationType,
} from '../types/game';

export type IntelSubTab = 'agency' | 'infiltration' | 'politics' | 'ops' | 'counter';

interface IntelligenceAgencyPanelProps {
  campaign: CampaignState;
  initialTargetCountryId?: string | null;
  initialSubTab?: IntelSubTab;
  onUpgradeDirectorate: (dirId: IntelDirectorateId) => void;
  onUpdateDirectorateBudget: (dirId: IntelDirectorateId, budget: number) => void;
  onDeployAgent: (targetCountryId: string, delta: 1 | -1) => void;
  onBoostInfiltration: (targetCountryId: string) => void;
  onCreateProxyParty: (
    targetCountryId: string,
    name: string,
    ideology: ProxyPartyIdeology
  ) => void;
  onFundProxyParty: (
    targetCountryId: string,
    mode: 'burst' | 'monthly',
    monthlyAmount?: 0 | 25 | 55 | 95
  ) => void;
  onLaunchSpyOperation: (
    targetCountryId: string,
    opType: SpyOperationType,
    assassinationRole?: AssassinationTargetRole
  ) => void;
  onRunCounterSweep: () => void;
  onResolveSpyThreat: (
    threatId: string,
    action: 'interrogate' | 'turn_double' | 'expel'
  ) => void;
  onClose: () => void;
}

export const IntelligenceAgencyPanel: React.FC<IntelligenceAgencyPanelProps> = React.memo(({
  campaign,
  initialTargetCountryId,
  initialSubTab = 'agency',
  onUpgradeDirectorate,
  onUpdateDirectorateBudget,
  onDeployAgent,
  onBoostInfiltration,
  onCreateProxyParty,
  onFundProxyParty,
  onLaunchSpyOperation,
  onRunCounterSweep,
  onResolveSpyThreat,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<IntelSubTab>(initialSubTab);

  const foreignCountries = useMemo(() => {
    const nets = campaign.intelligence?.networks ?? {};
    return Object.values(campaign.countries)
      .filter((c) => c.id !== campaign.playerCountryId)
      .sort((a, b) => {
        const infA = nets[a.id]?.infiltration ?? campaign.relations[a.id]?.intelNetworkLevel ?? 0;
        const infB = nets[b.id]?.infiltration ?? campaign.relations[b.id]?.intelNetworkLevel ?? 0;
        if (infB !== infA) return infB - infA;
        return a.name.localeCompare(b.name, 'tr');
      });
  }, [campaign.countries, campaign.playerCountryId, campaign.intelligence?.networks, campaign.relations]);

  const [targetId, setTargetId] = useState<string>(() => {
    if (initialTargetCountryId && campaign.countries[initialTargetCountryId]) {
      return initialTargetCountryId;
    }
    return foreignCountries[0]?.id ?? 'GRC';
  });

  useEffect(() => {
    if (
      initialTargetCountryId &&
      initialTargetCountryId !== campaign.playerCountryId &&
      campaign.countries[initialTargetCountryId]
    ) {
      setTargetId(initialTargetCountryId);
      setSubTab('infiltration');
    }
  }, [initialTargetCountryId, campaign.playerCountryId, campaign.countries]);

  const [proxyIdeology, setProxyIdeology] = useState<ProxyPartyIdeology>('reformist');
  const [proxyName, setProxyName] = useState<string>(PROXY_IDEOLOGY_META.reformist.presetName);
  const [assassinationRole, setAssassinationRole] =
    useState<AssassinationTargetRole>('chief_of_staff');

  const player = campaign.countries[campaign.playerCountryId];
  const intel = campaign.intelligence;
  if (!player || !intel) return null;

  const playerAgency = getAgencyProfile(player);
  const maxAgents = getMaxFieldAgents(intel);
  const usedAgents = getAssignedAgentsCount(intel);
  const activeDetectedThreats = intel.foreignThreats.filter(
    (t) => t.status === 'active' && t.detected
  );
  const undetectedThreatsCount = intel.foreignThreats.filter(
    (t) => t.status === 'active' && !t.detected
  ).length;

  const selectedTarget = campaign.countries[targetId] ?? foreignCountries[0] ?? null;
  const targetAgency = selectedTarget ? getAgencyProfile(selectedTarget) : null;
  const targetNet = selectedTarget
    ? intel.networks[selectedTarget.id] ?? {
        countryId: selectedTarget.id,
        infiltration: campaign.relations[selectedTarget.id]?.intelNetworkLevel ?? 0,
        assignedAgents: 0,
        activeMediaCampaign: false,
        doubleAgentBonus: 0,
      }
    : null;
  const targetProxy = selectedTarget ? intel.proxyParties[selectedTarget.id] ?? null : null;
  const targetRel = selectedTarget ? campaign.relations[selectedTarget.id] : null;
  const dossierTiers = selectedTarget
    ? generateGraduatedIntelDossier(campaign, selectedTarget.id)
    : [];

  const totalMonthlyDirBudget = Math.round(
    Object.values(intel.directorates).reduce((s, d) => s + d.budget, 0) * 0.055
  );

  const handleSelectIdeology = (ideo: ProxyPartyIdeology) => {
    setProxyIdeology(ideo);
    const isPreset = Object.values(PROXY_IDEOLOGY_META).some((m) => m.presetName === proxyName);
    if (!proxyName.trim() || isPreset) {
      setProxyName(PROXY_IDEOLOGY_META[ideo].presetName);
    }
  };

  const renderTargetPicker = () => (
    <div className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {selectedTarget && (
            <CountryFlag
              iso2={selectedTarget.iso2}
              title={selectedTarget.name}
              className="h-5 w-8 shrink-0 rounded-[2px] border border-slate-500/40"
            />
          )}
          <div className="min-w-0">
            <label
              htmlFor="intel-target-select"
              className="block text-[9.5px] uppercase tracking-wider text-slate-400"
            >
              Hedef Ülke & Karşı İstihbarat
            </label>
            <select
              id="intel-target-select"
              data-testid="intel-target-select"
              value={selectedTarget?.id ?? ''}
              onChange={(e) => setTargetId(e.target.value)}
              className="mt-0.5 rounded-[4px] border border-[#38BDF8]/40 bg-[#111827] px-2 py-1 text-xs font-bold text-white focus:border-[#38BDF8] focus:outline-none cursor-pointer"
            >
              {foreignCountries.map((c) => {
                const inf =
                  intel.networks[c.id]?.infiltration ??
                  campaign.relations[c.id]?.intelNetworkLevel ??
                  0;
                const ag = getAgencyProfile(c);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} ({ag.agencyShort}) — Sızma %{inf}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {selectedTarget && targetAgency && targetNet && (
          <div className="flex items-center gap-2 text-right">
            <div className="flex items-center gap-2 rounded-[4px] border border-slate-700 bg-slate-900/90 px-2 py-1">
              <AgencyEmblem profile={targetAgency} size={30} className="shrink-0" />
              <div className="text-left">
                <div className="text-[9px] text-slate-400">Karşı Teşkilat</div>
                <div className="text-[10.5px] font-bold text-amber-300">
                  {targetAgency.agencyShort} · {targetAgency.chiefName}
                </div>
              </div>
            </div>
            <div className="rounded-[4px] border border-[#38BDF8]/40 bg-sky-950/60 px-2 py-1">
              <div className="text-[9px] text-sky-300">Sızma</div>
              <div
                data-testid="intel-current-infiltration"
                className="font-mono-num text-xs font-extrabold text-white"
              >
                %{targetNet.infiltration}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <aside
      aria-label={`${playerAgency.agencyFull} İstihbarat ve Gölge Operasyonlar Karargahı`}
      data-testid="intelligence-agency-panel"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[610px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* TOP BAR: COUNTRY-SPECIFIC REAL INTELLIGENCE AGENCY & 2026 CHIEF */}
      <div className="warroom-topbar flex items-center justify-between gap-2.5 px-3.5 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <AgencyEmblem profile={playerAgency} size={46} className="shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2
                data-testid="intel-agency-title"
                className="truncate font-display text-[15px] font-extrabold tracking-wide text-white uppercase"
              >
                {playerAgency.agencyFull.replace(
                  new RegExp(`\\s*\\(${playerAgency.agencyShort.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)$`, 'i'),
                  ''
                )}
              </h2>
              <span className="rounded-[3px] border border-[#EAB308]/60 bg-amber-950/80 px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-[#FDE047]">
                {playerAgency.agencyShort}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px]">
              <span data-testid="intel-agency-chief" className="font-semibold text-[#38BDF8]">
                {playerAgency.chiefTitle}: {playerAgency.chiefName}
              </span>
              <span className="text-slate-500">·</span>
              <span className="italic text-slate-400 truncate">"{playerAgency.motto}"</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="İstihbarat Karargahını kapat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/35 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* KPI STRIP */}
      <div className="grid grid-cols-4 gap-1.5 border-b border-slate-700/60 bg-[#0B111E] px-3 py-2 text-[10.5px]">
        <div className="aoh-metric-well rounded-[4px] px-2 py-1">
          <div className="text-[9px] text-slate-400">Aktif Saha Ajanı</div>
          <div className="font-mono-num font-bold text-[#EAB308]">
            {usedAgents} / {maxAgents} Ajan
          </div>
        </div>
        <div className="aoh-metric-well rounded-[4px] px-2 py-1">
          <div className="text-[9px] text-slate-400">İstihbarat Kapasitesi</div>
          <div className="font-mono-num font-bold text-[#38BDF8]">%{player.intelNetwork}</div>
        </div>
        <div className="aoh-metric-well rounded-[4px] px-2 py-1">
          <div className="text-[9px] text-slate-400">Tespitli Köstebek</div>
          <div
            className={`font-mono-num font-bold ${
              activeDetectedThreats.length > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {activeDetectedThreats.length} Aktif Tehdit
          </div>
        </div>
        <div className="aoh-metric-well rounded-[4px] px-2 py-1">
          <div className="text-[9px] text-slate-400">Diplomatik Skandal</div>
          <div
            className={`font-mono-num font-bold ${
              intel.scandals.length > 0 ? 'text-rose-400' : 'text-slate-300'
            }`}
          >
            {intel.scandals.length} Kayıt
          </div>
        </div>
      </div>

      {/* 5 SUB-TABS */}
      <div
        role="tablist"
        aria-label="İstihbarat alt modülleri"
        className="grid grid-cols-5 gap-1 border-b border-slate-700/65 bg-[#111827] px-2.5 py-1.5"
      >
        {(
          [
            { id: 'agency', label: 'Teşkilat', icon: Building2 },
            { id: 'infiltration', label: 'Sızma & Dosya', icon: Radar },
            { id: 'politics', label: 'Gizli Parti', icon: Megaphone },
            { id: 'ops', label: 'Operasyonlar', icon: Crosshair },
            {
              id: 'counter',
              label:
                activeDetectedThreats.length > 0
                  ? `Karşı Casus (${activeDetectedThreats.length})`
                  : 'Karşı Casus',
              icon: ShieldAlert,
            },
          ] as { id: IntelSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`intel-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center justify-center gap-1 rounded-[5px] border px-1.5 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-[#38BDF8] bg-sky-950/85 text-white'
                  : 'border-slate-700/60 bg-[#0B111E] text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-slate-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SCROLLABLE MODULE BODY */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
        {/* ==================== TAB 1: AGENCY & 4 DIRECTORATES ==================== */}
        {subTab === 'agency' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-[6px] border border-slate-600/35 bg-[#0B111E]/90 px-3 py-2 text-[11px]">
              <span className="text-slate-300">
                <strong className="text-white">{playerAgency.agencyShort}</strong> 4 Ana Operasyon Dairesi — Seviye ve Bütçe Tahsisi
              </span>
              <span className="font-mono-num font-bold text-[#EAB308]">
                Aylık Gider: ~{totalMonthlyDirBudget} Altın
              </span>
            </div>

            {INTEL_DIRECTORATES.map((def) => {
              const state = intel.directorates[def.id] ?? { id: def.id, level: 1, budget: 50 };
              const upgradeCost = getDirectorateUpgradeCost(def.id, state.level);
              const isMax = state.level >= 5;
              const canAfford = player.treasury >= upgradeCost;

              return (
                <div
                  key={def.id}
                  data-testid={`intel-dir-${def.id}`}
                  className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/92 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: def.accentColor }}
                        />
                        <h3 className="text-xs font-extrabold text-white">{def.name}</h3>
                        <span className="rounded-[3px] border border-slate-600 bg-slate-900 px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-[#38BDF8]">
                          Sv. {state.level} / 5
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
                        {def.description}
                      </p>
                      <div className="mt-1 text-[10px] font-semibold text-emerald-300">
                        {def.bonusPerLevelLabel}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`intel-upgrade-${def.id}`}
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgradeDirectorate(def.id)}
                      className="shrink-0 rounded-[5px] border border-[#EAB308]/60 bg-amber-950/75 px-2.5 py-1.5 text-[10.5px] font-bold text-[#FDE047] hover:bg-amber-900/90 disabled:opacity-40 cursor-pointer"
                    >
                      {isMax ? 'Azami Sv.' : `Yükselt (${upgradeCost}A)`}
                    </button>
                  </div>

                  {/* Directorate Budget Slider */}
                  <div className="flex items-center gap-3 rounded-[4px] border border-slate-800 bg-[#111827]/90 px-2.5 py-1.5">
                    <label
                      htmlFor={`dir-budget-${def.id}`}
                      className="text-[10px] font-semibold text-slate-300 shrink-0"
                    >
                      Daire Bütçesi
                    </label>
                    <input
                      id={`dir-budget-${def.id}`}
                      data-testid={`intel-budget-${def.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={state.budget}
                      onChange={(e) => onUpdateDirectorateBudget(def.id, Number(e.target.value))}
                      className="flex-1 accent-[#38BDF8] cursor-pointer"
                    />
                    <span className="w-10 text-right font-mono-num text-[10.5px] font-bold text-white">
                      %{state.budget}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== TAB 2: INFILTRATION & GRADUATED DOSSIER ==================== */}
        {subTab === 'infiltration' && selectedTarget && targetNet && (
          <div className="space-y-3">
            {renderTargetPicker()}

            {/* Infiltration Control Card */}
            <div className="rounded-[6px] border border-[#38BDF8]/35 bg-[#0B111E]/95 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">
                    {selectedTarget.name} Gizli Sızma Ağı
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Saha ajanları her ay pasif sızma üretir; acil sızma için hazineden kaynak aktarabilirsiniz.
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="intel-assign-agent-minus"
                    disabled={targetNet.assignedAgents <= 0}
                    onClick={() => onDeployAgent(selectedTarget.id, -1)}
                    aria-label="Saha ajanı geri çek"
                    className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-slate-600 bg-slate-900 text-slate-200 hover:border-white disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span
                    data-testid="intel-assigned-agents"
                    className="rounded-[4px] border border-slate-700 bg-slate-950 px-2 py-1 font-mono-num text-[10.5px] font-bold text-[#EAB308]"
                  >
                    {targetNet.assignedAgents} / 4 Ajan
                  </span>
                  <button
                    type="button"
                    data-testid="intel-assign-agent-plus"
                    disabled={targetNet.assignedAgents >= 4 || usedAgents >= maxAgents}
                    onClick={() => onDeployAgent(selectedTarget.id, 1)}
                    aria-label="Saha ajanı konuşlandır"
                    className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#38BDF8]/60 bg-sky-950 text-sky-200 hover:bg-sky-900 disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress Bar with 25/50/75/100 Milestones */}
              <div>
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] via-emerald-400 to-[#EAB308] transition-all duration-300"
                    style={{ width: `${targetNet.infiltration}%` }}
                  />
                  {[25, 50, 75].map((mark) => (
                    <div
                      key={mark}
                      className="absolute top-0 bottom-0 w-px bg-slate-950/80"
                      style={{ left: `${mark}%` }}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between font-mono-num text-[9px] text-slate-400">
                  <span className={targetNet.infiltration >= 25 ? 'text-[#38BDF8] font-bold' : ''}>
                    %25 Ekonomi
                  </span>
                  <span className={targetNet.infiltration >= 50 ? 'text-emerald-400 font-bold' : ''}>
                    %50 Ordu & Sis
                  </span>
                  <span className={targetNet.infiltration >= 75 ? 'text-[#EAB308] font-bold' : ''}>
                    %75 Gizli Pakt
                  </span>
                  <span className={targetNet.infiltration >= 100 ? 'text-rose-400 font-bold' : ''}>
                    %100 Kozmik Oda
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] text-slate-400">
                  {targetNet.doubleAgentBonus > 0
                    ? `Çifte Ajan Avantajı: İfşa Riski -%${targetNet.doubleAgentBonus}`
                    : targetNet.puppetAligned
                      ? 'Bu ülkede müttefik kukla hükümet aktif!'
                      : 'Aylık büyüme: +4%/ajan + Siber Daire bonusu'}
                </span>
                <button
                  type="button"
                  data-testid="intel-boost-network"
                  disabled={targetNet.infiltration >= 100 || player.treasury < 65}
                  onClick={() => onBoostInfiltration(selectedTarget.id)}
                  className="flex items-center gap-1.5 rounded-[5px] border border-[#38BDF8]/70 bg-sky-900/80 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-800 disabled:opacity-40 cursor-pointer"
                >
                  <Radar className="h-3.5 w-3.5" />
                  <span>
                    {targetNet.infiltration >= 100
                      ? 'Tam Sızma (%100)'
                      : 'Sızma Ağı Genişlet (+25% · 65A)'}
                  </span>
                </button>
              </div>
            </div>

            {/* 4 GRADUATED INTELLIGENCE DOSSIER TIERS */}
            <div className="space-y-2">
              {dossierTiers.map((tier) => (
                <div
                  key={tier.threshold}
                  data-testid={`dossier-tier-${tier.threshold}`}
                  className={`rounded-[6px] border p-2.5 transition-colors ${
                    tier.unlocked
                      ? tier.threshold === 100
                        ? 'border-rose-500/55 bg-rose-950/20'
                        : 'border-[#38BDF8]/35 bg-[#0B111E]/95'
                      : 'border-slate-700/50 bg-[#0B111E]/60 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {tier.unlocked ? (
                        <Unlock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      )}
                      <span className="text-[11.5px] font-bold text-white">
                        %{tier.threshold} — {tier.title}
                      </span>
                    </div>
                    <span
                      className={`rounded-[3px] border px-1.5 py-0.5 font-mono-num text-[9px] font-bold ${
                        tier.unlocked
                          ? 'border-emerald-500/50 bg-emerald-950/75 text-emerald-300'
                          : 'border-slate-600 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {tier.unlocked ? tier.classification : 'KİLİTLİ'}
                    </span>
                  </div>

                  {tier.unlocked ? (
                    <div className="mt-2 space-y-1.5 border-t border-slate-700/50 pt-2">
                      {tier.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-3 text-[10.5px]"
                        >
                          <span className="text-slate-400 shrink-0">{item.label}:</span>
                          <span
                            className={`text-right font-semibold ${
                              item.tone === 'critical'
                                ? 'text-rose-300'
                                : item.tone === 'warn'
                                  ? 'text-[#FDE047]'
                                  : item.tone === 'good'
                                    ? 'text-emerald-300'
                                    : 'text-slate-100'
                            }`}
                          >
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[10px] text-slate-500">
                      Bu gizli dosya katmanını açmak için {selectedTarget.name} içinde sızma oranını en az{' '}
                      <strong className="text-slate-300">%{tier.threshold}</strong> seviyesine çıkarın.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: COVERT POLITICAL MANIPULATION ==================== */}
        {subTab === 'politics' && selectedTarget && targetNet && (
          <div className="space-y-3">
            {renderTargetPicker()}

            {/* Target Political Landscape Bar */}
            <div className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                  {selectedTarget.name} Siyasi Parti Oy Dağılımı
                </span>
                <span className="text-[10px] text-slate-400">
                  İktidar: <strong className="text-slate-200">{selectedTarget.rulingParty}</strong>
                </span>
              </div>

              {(() => {
                const shares =
                  selectedTarget.partyShares && selectedTarget.partyShares.length > 0
                    ? selectedTarget.partyShares
                    : [
                        { name: selectedTarget.rulingParty, share: 52, color: '#eab308' },
                        {
                          name: selectedTarget.oppositionParties?.[0] ?? 'Muhalefet',
                          share: 32,
                          color: '#38bdf8',
                        },
                        { name: 'Diğerleri', share: 16, color: '#64748b' },
                      ];
                return (
                  <>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
                      {shares.map((p, i) => (
                        <div
                          key={`${p.name}-${i}`}
                          style={{ width: `${p.share}%`, backgroundColor: p.color }}
                          title={`${p.name}: %${p.share}`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {shares.map((p, i) => (
                        <span
                          key={`${p.name}-lbl-${i}`}
                          className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[10px] font-semibold ${
                            targetProxy && p.name === targetProxy.name
                              ? 'border-[#EAB308] bg-amber-950/60 text-[#FDE047]'
                              : 'border-slate-700/70 bg-slate-900/80 text-slate-200'
                          }`}
                        >
                          <OfficialEmblem
                            spec={getPartyEmblem(p.name, p.color)}
                            size={18}
                            shape="circle"
                            showShortCode={false}
                          />
                          {p.name}: <strong>%{p.share}</strong>
                          {targetProxy && p.name === targetProxy.name && ' (Paravan)'}
                        </span>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Proxy Party Creation OR Active Proxy Party Funding */}
            {!targetProxy ? (
              <div className="rounded-[6px] border border-[#EAB308]/40 bg-[#0B111E]/95 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#FDE047] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Paravan Siyasi Parti / Hareket Kur
                  </h3>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    Gerekli: %25 Sızma · 120 Altın
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="proxy-party-name-input"
                    className="block text-[10px] font-semibold text-slate-300"
                  >
                    Özel Parti / Hareket Adı
                  </label>
                  <input
                    id="proxy-party-name-input"
                    data-testid="proxy-party-name-input"
                    type="text"
                    value={proxyName}
                    onChange={(e) => setProxyName(e.target.value)}
                    placeholder="Örn: Yeni Ufuklar Reform Hareketi"
                    className="mt-1 w-full rounded-[5px] border border-slate-600 bg-[#111827] px-2.5 py-1.5 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="text-[10px] font-semibold text-slate-300 mb-1">
                    İdeolojik Çizgi Seçimi
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(PROXY_IDEOLOGY_META) as ProxyPartyIdeology[]).map((ideo) => {
                      const m = PROXY_IDEOLOGY_META[ideo];
                      const active = proxyIdeology === ideo;
                      return (
                        <button
                          key={ideo}
                          type="button"
                          onClick={() => handleSelectIdeology(ideo)}
                          className={`rounded-[5px] border p-2 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#38BDF8] bg-sky-950/75 text-white'
                              : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-bold">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: m.color }}
                            />
                            {m.label}
                          </div>
                          <div className="mt-0.5 text-[9.5px] text-slate-400">{m.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="proxy-party-create-btn"
                  disabled={
                    targetNet.infiltration < 25 ||
                    player.treasury < 120 ||
                    proxyName.trim().length < 3
                  }
                  onClick={() => onCreateProxyParty(selectedTarget.id, proxyName, proxyIdeology)}
                  className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-[#EAB308]/75 bg-amber-900/80 py-2 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40 cursor-pointer"
                >
                  <Banknote className="h-4 w-4" />
                  <span>
                    {targetNet.infiltration < 25
                      ? 'Önce En Az %25 Sızma Ağı Kurun'
                      : `"${proxyName.trim() || 'Paravan Parti'}" Kur (120 Altın)`}
                  </span>
                </button>
              </div>
            ) : (
              <div
                data-testid="active-proxy-party-card"
                className="rounded-[6px] border border-emerald-500/45 bg-emerald-950/20 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <h3 className="text-xs font-extrabold text-white">{targetProxy.name}</h3>
                    </div>
                    <div className="text-[10px] text-emerald-300">
                      {PROXY_IDEOLOGY_META[targetProxy.ideology].label} · Aktif Paravan Parti
                      {targetProxy.voteShare >= 20 && ' · Darbe Eşiği %75e İndi!'}
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-emerald-500/50 bg-[#0B111E] px-2.5 py-1 text-center">
                    <div className="text-[9px] text-slate-400">Oy Oranı</div>
                    <div
                      data-testid="proxy-party-vote-share"
                      className="font-mono-num text-sm font-extrabold text-emerald-300"
                    >
                      %{targetProxy.voteShare}
                    </div>
                  </div>
                </div>

                {/* One-shot Black Money / Crypto Burst */}
                <button
                  type="button"
                  data-testid="proxy-party-burst-btn"
                  disabled={player.treasury < 110}
                  onClick={() => onFundProxyParty(selectedTarget.id, 'burst')}
                  className="flex w-full items-center justify-between rounded-[5px] border border-[#EAB308]/65 bg-amber-950/80 px-3 py-2 text-xs font-bold text-[#FDE047] hover:bg-amber-900/90 disabled:opacity-40 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Banknote className="h-4 w-4" />
                    Gizli Kara Para & Kripto Fon Aktar (+%7 Oy · İktidar -%4)
                  </span>
                  <span className="font-mono-num text-[11px]">110 Altın</span>
                </button>

                {/* Monthly Offshore Funding Level */}
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold text-slate-300">
                    Aylık Düzenli Offshore Fonlama
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 25, 55, 95] as const).map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => onFundProxyParty(selectedTarget.id, 'monthly', amt)}
                        className={`rounded-[4px] border py-1.5 font-mono-num text-[10.5px] font-bold cursor-pointer ${
                          targetProxy.monthlyFunding === amt
                            ? 'border-[#38BDF8] bg-sky-900 text-white'
                            : 'border-slate-700 bg-[#0B111E] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {amt === 0 ? 'Kapalı' : `${amt}A / ay`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Media Purchase & Disinformation Campaign */}
            {(() => {
              const mediaMeta = SPY_OPERATIONS_CATALOG.find((o) => o.id === 'media_disinfo')!;
              const odds = computeOperationOdds(campaign, selectedTarget.id, 'media_disinfo');
              return (
                <div className="rounded-[6px] border border-slate-600/40 bg-[#0B111E]/95 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Megaphone className="h-4 w-4 text-[#38BDF8]" />
                      <h3 className="text-xs font-extrabold text-white">{mediaMeta.name}</h3>
                    </div>
                    {targetNet.activeMediaCampaign && (
                      <span className="rounded-[3px] border border-emerald-500/50 bg-emerald-950/80 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                        Kampanya Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[10.5px] text-slate-400">{mediaMeta.summary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                    <div className="flex items-center gap-2 font-mono-num">
                      <span className="rounded bg-emerald-950/80 border border-emerald-500/40 px-1.5 py-0.5 font-bold text-emerald-300">
                        Başarı %{odds.successChance}
                      </span>
                      <span className="rounded bg-rose-950/80 border border-rose-500/40 px-1.5 py-0.5 font-bold text-rose-300">
                        İfşa Riski %{odds.exposureRisk}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="spy-op-media_disinfo"
                      disabled={!odds.unlocked}
                      onClick={() => onLaunchSpyOperation(selectedTarget.id, 'media_disinfo')}
                      className="rounded-[5px] border border-[#38BDF8]/70 bg-sky-900/85 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-800 disabled:opacity-40 cursor-pointer"
                    >
                      Başlat ({odds.costTreasury}A · %{odds.costIntel}İ)
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ==================== TAB 4: HIGH-RISK COVERT OPERATIONS & SCANDALS ==================== */}
        {subTab === 'ops' && selectedTarget && targetNet && (
          <div className="space-y-3">
            {renderTargetPicker()}

            {targetRel?.enemyCasusBelliAgainstPlayer && (
              <div className="flex items-start gap-2 rounded-[6px] border border-rose-500/70 bg-rose-950/60 p-2.5 text-[11px] text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <div>
                  <strong>Diplomatik Tehlike:</strong> {selectedTarget.name}, ifşa olan operasyon nedeniyle
                  ülkemize karşı savaş gerekçesi (Casus Belli) kazandı ({targetRel.enemyCasusBelliReason}).
                </div>
              </div>
            )}

            {/* 4 High-Risk Operations: Sabotage, Blackmail, Assassination, Coup */}
            {SPY_OPERATIONS_CATALOG.filter((o) => o.id !== 'media_disinfo').map((op) => {
              const odds = computeOperationOdds(
                campaign,
                selectedTarget.id,
                op.id,
                op.id === 'assassination' ? assassinationRole : undefined
              );
              const Icon =
                op.id === 'coup'
                  ? Flame
                  : op.id === 'assassination'
                    ? Skull
                    : op.id === 'blackmail'
                      ? FileText
                      : Crosshair;

              return (
                <div
                  key={op.id}
                  data-testid={`spy-op-card-${op.id}`}
                  className={`rounded-[6px] border p-3 space-y-2 ${
                    op.id === 'coup' || op.id === 'assassination'
                      ? 'border-rose-500/40 bg-[#0B111E]/95'
                      : 'border-slate-600/40 bg-[#0B111E]/95'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            op.id === 'coup' || op.id === 'assassination'
                              ? 'text-rose-400'
                              : 'text-[#EAB308]'
                          }`}
                        />
                        <h3 className="text-xs font-extrabold text-white">{op.name}</h3>
                        <span
                          className={`rounded-[3px] border px-1.5 py-0.5 font-mono-num text-[9px] font-bold ${
                            targetNet.infiltration >= odds.requiredInfiltration
                              ? 'border-emerald-500/50 bg-emerald-950/70 text-emerald-300'
                              : 'border-slate-600 bg-slate-900 text-slate-400'
                          }`}
                        >
                          Min. Sızma %{odds.requiredInfiltration}
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
                        {op.summary}
                      </p>
                      <div className="mt-1 text-[10px] font-semibold text-sky-300">
                        Etki: {op.successEffectLabel}
                      </div>
                    </div>
                  </div>

                  {/* Assassination Target Role Selector */}
                  {op.id === 'assassination' && (
                    <div className="rounded-[5px] border border-slate-700/70 bg-[#111827] p-2 space-y-1.5">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                        Suikast Hedefini Seçin
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {ASSASSINATION_ROLES.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            data-testid={`assassination-role-${r.id}`}
                            onClick={() => setAssassinationRole(r.id)}
                            className={`rounded-[4px] border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                              assassinationRole === r.id
                                ? 'border-rose-400 bg-rose-950/80 text-white'
                                : 'border-slate-700 bg-[#0B111E] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <div className="text-[10.5px] font-bold">{r.label}</div>
                            <div className="text-[9px] text-slate-400">{r.impactLabel}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Odds & Execute Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10.5px]">
                      <span
                        data-testid={`spy-op-success-${op.id}`}
                        className="rounded-[4px] border border-emerald-500/45 bg-emerald-950/75 px-2 py-0.5 font-bold text-emerald-300"
                      >
                        Başarı İhtimali: %{odds.successChance}
                      </span>
                      <span
                        data-testid={`spy-op-exposure-${op.id}`}
                        className="rounded-[4px] border border-rose-500/45 bg-rose-950/75 px-2 py-0.5 font-bold text-rose-300"
                      >
                        İfşa Riski: %{odds.exposureRisk}
                      </span>
                    </div>

                    <button
                      type="button"
                      data-testid={`spy-op-${op.id}`}
                      disabled={!odds.unlocked}
                      title={odds.lockReason ?? op.scandalWarning}
                      onClick={() =>
                        onLaunchSpyOperation(
                          selectedTarget.id,
                          op.id,
                          op.id === 'assassination' ? assassinationRole : undefined
                        )
                      }
                      className={`rounded-[5px] border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                        odds.unlocked
                          ? 'border-rose-500 bg-rose-800/90 text-white hover:bg-rose-700 cursor-pointer'
                          : 'border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {odds.unlocked
                        ? `Operasyonu Başlat (${odds.costTreasury}A · %${odds.costIntel}İ)`
                        : odds.lockReason ?? 'Kilitli'}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Diplomatic Scandals Log */}
            {intel.scandals.length > 0 && (
              <div
                data-testid="intel-scandals-log"
                className="rounded-[6px] border border-rose-500/45 bg-rose-950/20 p-3 space-y-2"
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                  İfşa Olan Operasyonlar & Diplomatik Skandallar
                </div>
                {intel.scandals.map((sc) => (
                  <div
                    key={sc.id}
                    className="rounded-[4px] border border-rose-500/30 bg-[#0B111E]/90 p-2 text-[10.5px]"
                  >
                    <div className="flex items-center justify-between font-bold text-rose-200">
                      <span>
                        {sc.agencyShort} · {sc.operationLabel} ({sc.targetCountryName})
                      </span>
                      <span className="font-mono-num text-[9.5px] text-slate-400">
                        {sc.dateLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-300">{sc.consequences}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 5: COUNTERINTELLIGENCE (KONTRESPİYONAJ) ==================== */}
        {subTab === 'counter' && (
          <div className="space-y-3">
            {/* Domestic Counterintel Command Banner */}
            <div className="rounded-[6px] border border-emerald-500/40 bg-[#0B111E]/95 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    {playerAgency.agencyShort} Kontrespiyonaj & İç Güvenlik Kalkanı
                  </h3>
                  <p className="mt-0.5 text-[10.5px] text-slate-400">
                    Yabancı istihbarat teşkilatlarının (CIA, MOSSAD, SVR/FSB, MI6 vb.) ülke içi sızma hücrelerini tespit edin ve çifte ajana dönüştürün.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="counterintel-sweep-btn"
                  disabled={player.treasury < 70}
                  onClick={onRunCounterSweep}
                  className="flex items-center gap-1.5 rounded-[5px] border border-emerald-400/75 bg-emerald-900/80 px-3 py-2 text-[11px] font-extrabold text-white hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Karşı Casusluk Süpürmesi (70A)</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[10.5px]">
                <div className="rounded-[4px] border border-slate-700/70 bg-[#111827] px-2.5 py-1.5">
                  <div className="text-[9px] text-slate-400">Kontrespiyonaj Dairesi</div>
                  <div className="font-mono-num font-bold text-emerald-300">
                    Sv. {intel.directorates.counterintel?.level ?? 1} · Bütçe %
                    {intel.directorates.counterintel?.budget ?? 50}
                  </div>
                </div>
                <div className="rounded-[4px] border border-slate-700/70 bg-[#111827] px-2.5 py-1.5">
                  <div className="text-[9px] text-slate-400">Deşifre Edilen Hücre</div>
                  <div className="font-mono-num font-bold text-rose-300">
                    {activeDetectedThreats.length} Aktif Ajan
                  </div>
                </div>
                <div className="rounded-[4px] border border-slate-700/70 bg-[#111827] px-2.5 py-1.5">
                  <div className="text-[9px] text-slate-400">Şüpheli Sinyal (Gizli)</div>
                  <div className="font-mono-num font-bold text-[#EAB308]">
                    {undetectedThreatsCount > 0
                      ? `${undetectedThreatsCount} Tespit Edilmedi`
                      : 'Temiz'}
                  </div>
                </div>
              </div>
            </div>

            {/* Active Detected Foreign Spy Cells */}
            <div className="space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Tespit Edilen Yabancı İstihbarat Hücreleri
              </div>

              {activeDetectedThreats.length === 0 ? (
                <div className="rounded-[6px] border border-slate-700/60 bg-[#0B111E]/85 p-4 text-center text-xs text-slate-400">
                  Şu an deşifre edilmiş aktif yabancı ajan hücresi yok.
                  {undetectedThreatsCount > 0 && (
                    <span className="block mt-1 text-[#EAB308] font-semibold">
                      Uyarı: Şüpheli kripto trafiği algılandı — Süpürme başlatarak uyuyan hücreleri ortaya çıkarın!
                    </span>
                  )}
                </div>
              ) : (
                activeDetectedThreats.map((threat) => (
                  <div
                    key={threat.id}
                    data-testid={`spy-threat-${threat.id}`}
                    className="rounded-[6px] border border-rose-500/45 bg-[#0B111E]/95 p-3 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-[3px] border border-rose-500/65 bg-rose-950/85 px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-rose-200">
                            {threat.agencyShort}
                          </span>
                          <h4 className="text-xs font-extrabold text-white">
                            Kod Adı: "{threat.codename}"
                          </h4>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-400">
                          {threat.agencyFull} · Hedef Sektör:{' '}
                          <strong className="text-slate-200">{threat.targetSector}</strong>
                        </div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-[9px] text-slate-400">Sızma İlerlemesi</div>
                        <div className="text-xs font-extrabold text-rose-400">
                          %{threat.infiltrationProgress}
                        </div>
                      </div>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-rose-500"
                        style={{ width: `${threat.infiltrationProgress}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        data-testid={`threat-interrogate-${threat.id}`}
                        onClick={() => onResolveSpyThreat(threat.id, 'interrogate')}
                        className="flex flex-col items-center justify-center rounded-[5px] border border-[#38BDF8]/55 bg-sky-950/75 px-2 py-1.5 text-[10.5px] font-bold text-sky-100 hover:bg-sky-900 cursor-pointer"
                      >
                        <span>Yakala & Sorgula</span>
                        <span className="text-[9px] font-normal text-sky-300">
                          +8 İstihbarat · +14% Sızma
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid={`threat-double-${threat.id}`}
                        onClick={() => onResolveSpyThreat(threat.id, 'turn_double')}
                        className="flex flex-col items-center justify-center rounded-[5px] border border-emerald-500/60 bg-emerald-950/75 px-2 py-1.5 text-[10.5px] font-bold text-emerald-100 hover:bg-emerald-900 cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          <UserCheck className="h-3 w-3" />
                          Çifte Ajan Yap
                        </span>
                        <span className="text-[9px] font-normal text-emerald-300">
                          +20% Sızma · -%10 İfşa
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid={`threat-expel-${threat.id}`}
                        onClick={() => onResolveSpyThreat(threat.id, 'expel')}
                        className="flex flex-col items-center justify-center rounded-[5px] border border-[#EAB308]/60 bg-amber-950/75 px-2 py-1.5 text-[10.5px] font-bold text-amber-100 hover:bg-amber-900 cursor-pointer"
                      >
                        <span>Sınır Dışı & İfşa Et</span>
                        <span className="text-[9px] font-normal text-amber-300">
                          +3 Prestij · +5 Dip
                        </span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Neutralized / Double Agents Archive */}
            {intel.foreignThreats.some((t) => t.status !== 'active') && (
              <div className="rounded-[6px] border border-slate-700/60 bg-[#0B111E]/90 p-2.5 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Etkisizleştirilen & Çifte Ajan Kayıtları
                </div>
                {intel.foreignThreats
                  .filter((t) => t.status !== 'active')
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-[4px] border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-[10.5px]"
                    >
                      <span>
                        <strong className="text-white">{t.agencyShort}</strong> — "{t.codename}" ({t.targetSector})
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                          t.status === 'double_agent'
                            ? 'bg-emerald-950 text-emerald-300'
                            : t.status === 'captured'
                              ? 'bg-sky-950 text-sky-300'
                              : 'bg-amber-950 text-amber-300'
                        }`}
                      >
                        {t.status === 'double_agent'
                          ? 'Çifte Ajan Aktif'
                          : t.status === 'captured'
                            ? 'Sorgulandı'
                            : 'Sınır Dışı Edildi'}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
});

IntelligenceAgencyPanel.displayName = 'IntelligenceAgencyPanel';

