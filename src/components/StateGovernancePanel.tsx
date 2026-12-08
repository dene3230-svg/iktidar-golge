import React, { useMemo, useState } from 'react';
import {
  Activity,
  Anchor,
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Cpu,
  Eye,
  FileText,
  Flame,
  Gavel,
  Handshake,
  Landmark,
  ScrollText,
  Shield,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  GOVERNANCE_LAW_CATEGORIES,
  GOVERNANCE_LAWS,
  getInitialNationalIndices,
  getInitialParliamentSeats,
  getParliamentTitle,
} from '../game/governanceData';
import {
  CABINET_CANDIDATES,
  NATIONAL_FOCUSES,
  RESEARCH_PRODUCTION_SLOTS,
  simulateParliamentVote,
} from '../game/simulation';
import {
  getParliamentEmblem,
  getPartyEmblem,
  getStateCoatOfArms,
} from '../game/emblemRegistry';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';
import { OfficialEmblem } from './OfficialEmblem';
import type {
  CabinetState,
  CampaignState,
  GovernanceLawCategory,
  GovernanceLawDef,
  LobbyDealType,
  NationalSpirit,
  ParliamentPartySeat,
  ParliamentVoteResult,
  PoliticalPolicies,
} from '../types/game';

interface StateGovernancePanelProps {
  campaign: CampaignState;
  onSelectFocus: (focusId: string) => void;
  onUpdatePolicy: <K extends keyof PoliticalPolicies>(key: K, value: PoliticalPolicies[K]) => void;
  onToggleResearchSlot: (slotId: string) => void;
  onUpdateCabinet: (role: keyof CabinetState, memberName: string) => void;
  onEnactGovernanceLaw: (law: GovernanceLawDef, voteResult?: ParliamentVoteResult) => boolean;
  onApplyLobbyDeal: (deal: LobbyDealType) => boolean;
  onClose: () => void;
}

type GovernanceSubTab = 'overview' | 'legislation' | 'strategy';

const POLICY_OPTIONS: {
  key: keyof PoliticalPolicies;
  label: string;
  options: { value: string; short: string; label: string }[];
}[] = [
  {
    key: 'conscription',
    label: 'Askerlik Yasası',
    options: [
      { value: 'volunteer', short: 'Gönüllü', label: 'Yalnızca Gönüllü' },
      { value: 'limited', short: 'Sınırlı', label: 'Sınırlı Seferberlik' },
      { value: 'extensive', short: 'Geniş', label: 'Geniş Seferberlik' },
      { value: 'service_by_requirement', short: 'Zorunlu', label: 'Tam Zorunlu Hizmet' },
    ],
  },
  {
    key: 'tradeLaw',
    label: 'Ticaret Yasası',
    options: [
      { value: 'free_trade', short: 'Serbest', label: 'Serbest Ticaret' },
      { value: 'export_focus', short: 'İhracat', label: 'İhracat Odaklı' },
      { value: 'limited_exports', short: 'Sınırlı', label: 'Sınırlı İhracat' },
      { value: 'closed_economy', short: 'Kapalı', label: 'Kapalı Ekonomi' },
    ],
  },
  {
    key: 'economyLaw',
    label: 'Ekonomi Yasası',
    options: [
      { value: 'civilian', short: 'Sivil', label: 'Sivil Ekonomi' },
      { value: 'early_mobilization', short: 'Erken Sef.', label: 'Erken Seferberlik' },
      { value: 'partial_mobilization', short: 'Kısmi Sef.', label: 'Kısmi Seferberlik' },
      { value: 'war_economy', short: 'Savaş Ek.', label: 'Savaş Ekonomisi' },
    ],
  },
  {
    key: 'pressLaw',
    label: 'Basın & İletişim',
    options: [
      { value: 'free_press', short: 'Serbest', label: 'Özgür Basın' },
      { value: 'regulated_media', short: 'Düzenli', label: 'Düzenli Medya' },
      { value: 'state_guidance', short: 'Güdümlü', label: 'Devlet Yönlendirmesi' },
    ],
  },
];

function renderSpiritIcon(icon: NationalSpirit['icon']) {
  const cls = 'h-3.5 w-3.5';
  switch (icon) {
    case 'anchor':
      return <Anchor className={`${cls} text-[#38BDF8]`} />;
    case 'shield':
      return <Shield className={`${cls} text-emerald-400`} />;
    case 'users':
      return <Users className={`${cls} text-amber-300`} />;
    case 'flame':
      return <Flame className={`${cls} text-rose-400`} />;
    case 'coins':
      return <Coins className={`${cls} text-[#EAB308]`} />;
    case 'cpu':
      return <Cpu className={`${cls} text-sky-300`} />;
    default:
      return <Eye className={`${cls} text-indigo-300`} />;
  }
}

/**
 * Parliament Hemicycle Arc SVG visualizing party seat arithmetic (e.g. 600-seat TBMM).
 */
function ParliamentHemicycle({ seats }: { seats: ParliamentPartySeat[] }) {
  const total = seats.reduce((sum, s) => sum + s.seats, 0) || 600;
  let currentAngle = Math.PI; // Left (180 deg) to Right (0 deg)

  const segments = seats.map((party) => {
    const sweep = (party.seats / total) * Math.PI;
    const start = currentAngle;
    const end = currentAngle - sweep;
    currentAngle = end;

    const rOuter = 82;
    const rInner = 48;
    const x1o = 100 + rOuter * Math.cos(start);
    const y1o = 92 - rOuter * Math.sin(start);
    const x2o = 100 + rOuter * Math.cos(end);
    const y2o = 92 - rOuter * Math.sin(end);

    const x1i = 100 + rInner * Math.cos(end);
    const y1i = 92 - rInner * Math.sin(end);
    const x2i = 100 + rInner * Math.cos(start);
    const y2i = 92 - rInner * Math.sin(start);

    const largeArc = sweep > Math.PI ? 1 : 0;
    const d = [
      `M ${x1o.toFixed(2)} ${y1o.toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2o.toFixed(2)} ${y2o.toFixed(2)}`,
      `L ${x1i.toFixed(2)} ${y1i.toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${x2i.toFixed(2)} ${y2i.toFixed(2)}`,
      'Z',
    ].join(' ');

    return { ...party, d };
  });

  const majority = Math.floor(total / 2) + 1;

  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 200 100" className="h-[92px] w-[196px]" aria-label="Meclis sandalye dağılımı">
        {segments.map((seg) => (
          <path
            key={seg.id}
            d={seg.d}
            fill={seg.color}
            stroke="#0B111E"
            strokeWidth="1.2"
          />
        ))}
        {/* 301 Majority Center Tick */}
        <line
          x1="100"
          y1="6"
          x2="100"
          y2="47"
          stroke="#38BDF8"
          strokeWidth="1.4"
          strokeDasharray="2 2"
        />
        <text
          x="100"
          y="78"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="15"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {total}
        </text>
        <text
          x="100"
          y="91"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="7.5"
          fontWeight="600"
        >
          Çoğunluk: {majority}
        </text>
      </svg>
    </div>
  );
}

function formatLawEffectTags(law: GovernanceLawDef): { label: string; positive: boolean }[] {
  const tags: { label: string; positive: boolean }[] = [];
  const e = law.effects;
  if (e.treasuryDelta) tags.push({ label: `Hazine ${e.treasuryDelta > 0 ? '+' : ''}${e.treasuryDelta}`, positive: e.treasuryDelta > 0 });
  if (e.stabilityDelta) tags.push({ label: `İstikrar ${e.stabilityDelta > 0 ? '+' : ''}${e.stabilityDelta}`, positive: e.stabilityDelta > 0 });
  if (e.supportDelta) tags.push({ label: `Halk ${e.supportDelta > 0 ? '+' : ''}${e.supportDelta}%`, positive: e.supportDelta > 0 });
  if (e.securityDelta) tags.push({ label: `Güvenlik ${e.securityDelta > 0 ? '+' : ''}${e.securityDelta}`, positive: e.securityDelta > 0 });
  if (e.polarizationDelta) tags.push({ label: `Kutuplaşma ${e.polarizationDelta > 0 ? '+' : ''}${e.polarizationDelta}`, positive: e.polarizationDelta < 0 });
  if (e.inflationDelta) tags.push({ label: `Enflasyon ${e.inflationDelta > 0 ? '+' : ''}${e.inflationDelta}%`, positive: e.inflationDelta < 0 });
  if (e.unemploymentDelta) tags.push({ label: `İşsizlik ${e.unemploymentDelta > 0 ? '+' : ''}${e.unemploymentDelta}%`, positive: e.unemploymentDelta < 0 });
  if (e.militaryDelta) tags.push({ label: `Ordu ${e.militaryDelta > 0 ? '+' : ''}${e.militaryDelta}`, positive: e.militaryDelta > 0 });
  if (e.techDelta) tags.push({ label: `Teknoloji +${e.techDelta}`, positive: true });
  if (e.shadowDelta) tags.push({ label: `Gölge ${e.shadowDelta > 0 ? '+' : ''}${e.shadowDelta}`, positive: e.shadowDelta > 0 });
  if (e.diplomacyDelta) tags.push({ label: `Dip ${e.diplomacyDelta > 0 ? '+' : ''}${e.diplomacyDelta}`, positive: e.diplomacyDelta > 0 });
  return tags.slice(0, 4);
}

export const StateGovernancePanel: React.FC<StateGovernancePanelProps> = React.memo(({
  campaign,
  onSelectFocus,
  onUpdatePolicy,
  onToggleResearchSlot,
  onUpdateCabinet,
  onEnactGovernanceLaw,
  onApplyLobbyDeal,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<GovernanceSubTab>('overview');
  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | GovernanceLawCategory>('Tümü');
  const [votingLaw, setVotingLaw] = useState<GovernanceLawDef | null>(null);
  const [appliedLobbyDeals, setAppliedLobbyDeals] = useState<LobbyDealType[]>([]);
  const [focusPickerOpen, setFocusPickerOpen] = useState(false);
  const [openPolicyKey, setOpenPolicyKey] = useState<keyof PoliticalPolicies | null>(null);
  const [openCabinetRole, setOpenCabinetRole] = useState<keyof CabinetState | null>(null);

  const player = campaign.countries[campaign.playerCountryId];

  const parliamentSeats = useMemo(
    () =>
      campaign.parliamentSeats && campaign.parliamentSeats.length > 0
        ? campaign.parliamentSeats
        : player
          ? getInitialParliamentSeats(player)
          : [],
    [campaign.parliamentSeats, player]
  );

  const liveVoteResult = useMemo<ParliamentVoteResult | null>(() => {
    if (!votingLaw) return null;
    return simulateParliamentVote(campaign, votingLaw, appliedLobbyDeals);
  }, [campaign, votingLaw, appliedLobbyDeals]);

  if (!player) return null;

  const stateCoatOfArms = getStateCoatOfArms(player);
  const parliamentEmblem = getParliamentEmblem(player);
  const rulingPartyEmblem = getPartyEmblem(player.rulingParty, player.color);
  const indices = campaign.nationalIndices ?? getInitialNationalIndices(player);
  const enactedIds = campaign.enactedGovernanceLaws ?? [];
  const totalSeats = parliamentSeats.reduce((acc, s) => acc + s.seats, 0) || 600;
  const rulingBlocSeats = parliamentSeats
    .filter((s) => s.bloc === 'ruling' || s.bloc === 'coalition')
    .reduce((acc, s) => acc + s.seats, 0);
  const oppositionSeats = totalSeats - rulingBlocSeats;

  const spirits: NationalSpirit[] =
    player.nationalSpirits && player.nationalSpirits.length > 0
      ? player.nationalSpirits
      : [
          { id: 'sp-1', name: 'Ulusal Egemenlik', effect: 'İstikrar +5%', icon: 'shield' },
          { id: 'sp-2', name: 'Stratejik Konum', effect: 'Ticaret +10%', icon: 'anchor' },
        ];

  const activeFocus = NATIONAL_FOCUSES.find((f) => f.id === campaign.activeFocusId) ?? null;

  const filteredLaws =
    selectedCategory === 'Tümü'
      ? GOVERNANCE_LAWS
      : GOVERNANCE_LAWS.filter((l) => l.category === selectedCategory);

  const handleOpenVote = (law: GovernanceLawDef) => {
    setVotingLaw(law);
    setAppliedLobbyDeals([]);
  };

  const handleLobbyClick = (deal: LobbyDealType) => {
    if (appliedLobbyDeals.includes(deal)) return;
    const ok = onApplyLobbyDeal(deal);
    if (ok) {
      setAppliedLobbyDeals((prev) => [...prev, deal]);
    }
  };

  const handleConfirmVoteEnact = () => {
    if (!votingLaw || !liveVoteResult || !liveVoteResult.passed) return;
    const ok = onEnactGovernanceLaw(votingLaw, liveVoteResult);
    if (ok) {
      setVotingLaw(null);
      setAppliedLobbyDeals([]);
    }
  };

  return (
    <aside
      aria-label="Devlet Yönetimi ve TBMM Yasama Paneli"
      data-testid="political-panel"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[476px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* HEADER BAR */}
      <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <OfficialEmblem spec={stateCoatOfArms} size={32} shape="circle" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xs font-bold tracking-[0.12em] uppercase text-slate-50 truncate">
                DEVLET YÖNETİMİ & YASAMA
              </h2>
              <span className="rounded-[3px] border border-[#38BDF8]/35 bg-sky-950/75 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                {player.name}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Devlet yönetimi panelini kapat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 3 SUB-TABS: GENEL DURUM & TBMM | YASALAR & OYLAMA (40) | STRATEJİ & ODAK */}
      <div className="grid grid-cols-3 border-b border-slate-500/20 bg-[#0B111E]/95 p-1 gap-1">
        <button
          type="button"
          data-testid="gov-tab-overview"
          onClick={() => {
            setSubTab('overview');
            setVotingLaw(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            subTab === 'overview'
              ? 'bg-sky-500/20 text-[#38BDF8] border border-[#38BDF8]/55'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span>Genel & Meclis</span>
        </button>
        <button
          type="button"
          data-testid="gov-tab-legislation"
          onClick={() => setSubTab('legislation')}
          className={`flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            subTab === 'legislation'
              ? 'bg-sky-500/20 text-[#38BDF8] border border-[#38BDF8]/55'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Gavel className="h-3.5 w-3.5" />
          <span>Yasalar ({GOVERNANCE_LAWS.length})</span>
        </button>
        <button
          type="button"
          data-testid="gov-tab-strategy"
          onClick={() => {
            setSubTab('strategy');
            setVotingLaw(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            subTab === 'strategy'
              ? 'bg-sky-500/20 text-[#38BDF8] border border-[#38BDF8]/55'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Odak & Politika</span>
        </button>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
        {/* ==================== TAB 1: GENEL DURUM & TBMM ARİTMETİĞİ ==================== */}
        {subTab === 'overview' && (
          <>
            {/* LEADER PORTRAIT + NATIONAL STATUS HEADER */}
            <div className="grid grid-cols-[112px_1fr] gap-2.5 rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-2.5">
              <div className="flex flex-col overflow-hidden rounded-[5px] border border-[#38BDF8]/40 bg-[#0B111E]">
                <div className="h-[126px] w-full">
                  <LeaderPortrait
                    name={player.leaderName}
                    imageUrl={player.leaderImageUrl}
                    accentColor={player.color}
                    countryCode={player.code}
                    className="h-full w-full"
                  />
                </div>
                <div className="border-t border-slate-500/25 bg-[#111827] px-1.5 py-1 text-center">
                  <div className="font-display text-[10px] font-bold leading-tight text-slate-50">
                    {player.leaderName}
                  </div>
                  <div className="text-[8.5px] text-[#38BDF8]">{player.leaderTitle}</div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 min-w-0">
                <div>
                  <div className="flex items-center gap-2">
                    <CountryFlag
                      iso2={player.iso2}
                      className="h-4 w-6 rounded-[2px] border border-slate-500/40 shrink-0"
                    />
                    <OfficialEmblem
                      spec={rulingPartyEmblem}
                      size={22}
                      shape="circle"
                      showShortCode={false}
                    />
                    <span className="truncate text-xs font-bold text-white">{player.rulingParty}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-400">
                    <span>Rejim: <strong className="text-slate-200">{player.regimeType}</strong></span>
                    <span>Seçim: <strong className="text-[#EAB308]">{player.nextElectionDate ?? 'Mayıs 2028'}</strong></span>
                  </div>
                </div>

                {/* National Spirits compact row */}
                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Ulusal Ruhlar
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {spirits.slice(0, 4).map((sp) => (
                      <div
                        key={sp.id}
                        title={`${sp.name}: ${sp.effect}`}
                        className="flex items-center gap-1.5 rounded-[4px] border border-slate-600/30 bg-slate-900/90 px-1.5 py-1"
                      >
                        <span className="shrink-0">{renderSpiritIcon(sp.icon)}</span>
                        <div className="min-w-0 leading-tight">
                          <div className="truncate text-[9.5px] font-semibold text-slate-100">{sp.name}</div>
                          <div className="truncate text-[8.5px] text-emerald-400">{sp.effect}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubTab('legislation')}
                  className="flex items-center justify-center gap-1.5 rounded-[5px] border border-[#38BDF8]/50 bg-sky-950/75 py-1.5 text-[11px] font-semibold text-sky-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
                >
                  <Gavel className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>Meclise Yasa Sun ({enactedIds.length}/{GOVERNANCE_LAWS.length})</span>
                </button>
              </div>
            </div>

            {/* DETAILED NATIONAL MACRO & SECURITY INDICES */}
            <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar flex items-center justify-between px-3 py-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                  <Activity className="h-3.5 w-3.5 text-[#38BDF8]" />
                  Ulusal Makro Ekonomi & Güvenlik Endeksleri
                </span>
                <span className="font-mono-num text-[10px] text-[#EAB308]">2026 Güncel</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 p-2.5">
                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="text-[9.5px] text-slate-400">GSYİH</div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-400">
                    ${player.gdp >= 1000 ? `${(player.gdp / 1000).toFixed(2)}T` : `${player.gdp}B`}
                  </div>
                  <div className="text-[9px] text-slate-400">Büyüme Dengeli</div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="text-[9.5px] text-slate-400">Enflasyon</div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-[#EAB308]">
                    %{campaign.economyPolicy.inflation.toFixed(1)}
                  </div>
                  <div className="text-[9px] text-slate-400">Faiz %{campaign.economyPolicy.interestRate}</div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="text-[9.5px] text-slate-400">İşsizlik</div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-sky-300">
                    %{indices.unemployment.toFixed(1)}
                  </div>
                  <div className="text-[9px] text-slate-400">İşgücü Piyasası</div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                    <span>Halk Desteği</span>
                    <TrendingUp className="h-3 w-3 text-emerald-400" />
                  </div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                    %{player.publicSupport}
                  </div>
                  <div className="mt-1 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${player.publicSupport}%` }}
                    />
                  </div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                    <span>Kutuplaşma</span>
                    <TrendingDown className="h-3 w-3 text-amber-400" />
                  </div>
                  <div
                    className={`mt-0.5 font-mono-num text-sm font-bold ${
                      indices.polarization >= 65 ? 'text-rose-400' : 'text-amber-300'
                    }`}
                  >
                    %{indices.polarization}
                  </div>
                  <div className="mt-1 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${indices.polarization >= 65 ? 'bg-rose-500' : 'bg-amber-400'}`}
                      style={{ width: `${indices.polarization}%` }}
                    />
                  </div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2">
                  <div className="flex items-center justify-between text-[9.5px] text-slate-400">
                    <span>İç Güvenlik</span>
                    <Shield className="h-3 w-3 text-[#38BDF8]" />
                  </div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-[#38BDF8]">
                    %{indices.internalSecurity}
                  </div>
                  <div className="mt-1 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8]"
                      style={{ width: `${indices.internalSecurity}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* TBMM / PARLIAMENT SEAT ARITHMETIC */}
            <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar flex items-center justify-between px-3 py-1.5">
                <span className="flex items-center gap-2 text-[11px] font-semibold text-slate-200">
                  <OfficialEmblem
                    spec={parliamentEmblem}
                    size={22}
                    shape="circle"
                    showShortCode={false}
                  />
                  {getParliamentTitle(player.id)}
                </span>
                <span className="font-mono-num text-[10px] text-slate-300">
                  İktidar <strong className="text-emerald-400">{rulingBlocSeats}</strong> · Muhalefet{' '}
                  <strong className="text-rose-300">{oppositionSeats}</strong>
                </span>
              </div>

              <div className="p-2.5 flex flex-col sm:flex-row items-center gap-3">
                <ParliamentHemicycle seats={parliamentSeats} />

                <div className="flex-1 w-full grid grid-cols-1 gap-1">
                  {parliamentSeats.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-[4px] bg-slate-900/75 px-2 py-1 text-[10.5px]"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <OfficialEmblem
                          spec={getPartyEmblem(p.name, p.color)}
                          size={20}
                          shape="circle"
                          showShortCode={false}
                        />
                        <span className="truncate text-slate-200">{p.name}</span>
                      </span>
                      <span className="font-mono-num font-bold text-white shrink-0">
                        {p.seats} <span className="text-[9px] text-slate-400">Sandalye</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ==================== TAB 2: 40 GERÇEKÇİ YASA & TBMM OYLAMA SİMÜLASYONU ==================== */}
        {subTab === 'legislation' && !votingLaw && (
          <>
            {/* Category Filter Strip */}
            <div className="flex flex-wrap gap-1">
              {(['Tümü', ...GOVERNANCE_LAW_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                const count =
                  cat === 'Tümü'
                    ? GOVERNANCE_LAWS.length
                    : GOVERNANCE_LAWS.filter((l) => l.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-[4px] border px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#38BDF8] bg-sky-950/85 text-[#38BDF8]'
                        : 'border-slate-600/30 bg-[#0B111E]/90 text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            {/* Laws List */}
            <div className="space-y-2">
              {filteredLaws.map((law) => {
                const isEnacted = enactedIds.includes(law.id);
                const canAfford = player.treasury >= law.costTreasury;
                const tags = formatLawEffectTags(law);
                const methodBadge =
                  law.method === 'decree'
                    ? { text: 'Kararname', cls: 'border-emerald-500/40 bg-emerald-950/65 text-emerald-300' }
                    : law.method === 'constitutional'
                      ? { text: 'Anayasa (360/400)', cls: 'border-amber-400/55 bg-amber-950/75 text-[#FDE047]' }
                      : { text: 'TBMM (301+)', cls: 'border-[#38BDF8]/45 bg-sky-950/75 text-sky-200' };

                return (
                  <div
                    key={law.id}
                    data-testid={`gov-law-${law.id}`}
                    className={`rounded-[6px] border p-2.5 transition-colors ${
                      isEnacted
                        ? 'border-emerald-500/45 bg-emerald-950/25'
                        : 'border-slate-500/22 bg-[#0B111E]/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-white">{law.name}</span>
                          <span
                            className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-semibold ${methodBadge.cls}`}
                          >
                            {methodBadge.text}
                          </span>
                        </div>
                        <p className="mt-1 text-[10.5px] leading-snug text-slate-400">
                          {law.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {tags.map((t) => (
                        <span
                          key={t.label}
                          className={`rounded-[3px] px-1.5 py-0.5 font-mono-num text-[9.5px] font-medium ${
                            t.positive
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/25'
                              : 'bg-rose-950/60 text-rose-300 border border-rose-500/25'
                          }`}
                        >
                          {t.label}
                        </span>
                      ))}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-500/15 pt-2">
                      <span className="font-mono-num text-[10px] text-[#EAB308]">
                        Maliyet: {law.costTreasury} Altın
                      </span>

                      {isEnacted ? (
                        <span className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Yürürlükte
                        </span>
                      ) : law.method === 'decree' ? (
                        <button
                          type="button"
                          disabled={!canAfford}
                          data-testid={`enact-decree-${law.id}`}
                          onClick={() => onEnactGovernanceLaw(law)}
                          className="flex items-center gap-1.5 rounded-[4px] border border-emerald-400/50 bg-emerald-950/75 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-900/80 disabled:opacity-40 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Kararname İmzala
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`submit-tbmm-${law.id}`}
                          onClick={() => handleOpenVote(law)}
                          className="flex items-center gap-1.5 rounded-[4px] border border-[#38BDF8]/55 bg-sky-950/80 px-2.5 py-1 text-[10.5px] font-semibold text-sky-100 hover:border-[#38BDF8] hover:bg-sky-900/85 cursor-pointer"
                        >
                          <Gavel className="h-3.5 w-3.5 text-[#38BDF8]" />
                          TBMM&apos;ye Sun
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== INTERACTIVE TBMM ROLL-CALL VOTE SCREEN ==================== */}
        {subTab === 'legislation' && votingLaw && liveVoteResult && (
          <div data-testid="tbmm-vote-screen" className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setVotingLaw(null);
                setAppliedLobbyDeals([]);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#38BDF8] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Yasa Listesine Dön</span>
            </button>

            <div className="rounded-[6px] border border-[#38BDF8]/40 bg-[#0B111E]/95 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                  <OfficialEmblem
                    spec={parliamentEmblem}
                    size={20}
                    shape="circle"
                    showShortCode={false}
                  />
                  {getParliamentTitle(player.id)} · Genel Kurul Oylaması
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[#EAB308]">
                  Gerekli Çoğunluk: {liveVoteResult.requiredYes}
                </span>
              </div>
              <h3 className="mt-1 font-display text-sm font-bold text-white">{votingLaw.name}</h3>
              <p className="mt-1 text-[11px] text-slate-400">{votingLaw.description}</p>

              {/* Vote Result Progress Bar */}
              <div className="mt-3">
                <div className="flex justify-between font-mono-num text-xs font-bold mb-1">
                  <span className="text-emerald-400">Kabul: {liveVoteResult.yesTotal}</span>
                  <span className="text-slate-400">Çekimser: {liveVoteResult.abstainTotal}</span>
                  <span className="text-rose-400">Ret: {liveVoteResult.noTotal}</span>
                </div>
                <div className="relative h-4 w-full overflow-hidden rounded-[4px] bg-slate-800 flex">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${(liveVoteResult.yesTotal / liveVoteResult.totalSeats) * 100}%` }}
                  />
                  <div
                    className="h-full bg-slate-500 transition-all duration-300"
                    style={{ width: `${(liveVoteResult.abstainTotal / liveVoteResult.totalSeats) * 100}%` }}
                  />
                  <div
                    className="h-full bg-rose-600 transition-all duration-300"
                    style={{ width: `${(liveVoteResult.noTotal / liveVoteResult.totalSeats) * 100}%` }}
                  />
                  {/* Majority Threshold Marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FDE047] shadow-[0_0_8px_#FDE047]"
                    style={{ left: `${(liveVoteResult.requiredYes / liveVoteResult.totalSeats) * 100}%` }}
                  />
                </div>
              </div>

              {/* Verdict Banner */}
              <div
                data-testid="tbmm-vote-verdict"
                className={`mt-3 flex items-center justify-between gap-2 rounded-[5px] border px-3 py-2 text-xs font-bold ${
                  liveVoteResult.passed
                    ? 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
                    : 'border-rose-500/55 bg-rose-950/60 text-rose-200'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {liveVoteResult.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400" />
                  )}
                  {liveVoteResult.passed
                    ? liveVoteResult.referendumEligible
                      ? `Referandum Çoğunluğu Sağlandı (${liveVoteResult.yesTotal} Kabul)`
                      : `Salt Çoğunluk Sağlandı! (${liveVoteResult.yesTotal}/${liveVoteResult.totalSeats})`
                    : `Çoğunluk Yetersiz (${liveVoteResult.requiredYes - liveVoteResult.yesTotal} Oy Eksik)`}
                </span>
                {liveVoteResult.lobbyBonusYes > 0 && (
                  <span className="font-mono-num text-[10px] text-[#38BDF8]">
                    +{liveVoteResult.lobbyBonusYes} Kulis
                  </span>
                )}
              </div>

              {/* Confirm Enactment Button */}
              {liveVoteResult.passed && (
                <button
                  type="button"
                  data-testid="tbmm-confirm-enact-btn"
                  disabled={player.treasury < votingLaw.costTreasury}
                  onClick={handleConfirmVoteEnact}
                  className="mt-2.5 w-full rounded-[5px] border border-emerald-400 bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-45 cursor-pointer transition-colors"
                >
                  Yasayı Onayla ve Resmi Gazete&apos;de Yayımla ({votingLaw.costTreasury} Altın)
                </button>
              )}
            </div>

            {/* Opposition Lobbying / Negotiation Options (Always shown when failed or wants higher margin) */}
            {!liveVoteResult.passed && (
              <div className="rounded-[6px] border border-amber-400/35 bg-[#0B111E]/95 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#EAB308]">
                  <Handshake className="h-4 w-4" />
                  <span>Muhalefetle Kulis ve Pazarlık Yap</span>
                </div>
                <p className="text-[10.5px] text-slate-400">
                  Meclis çoğunluğu sağlanamadı. Muhalefet partilerine taviz vererek veya kulis
                  yürüterek kararsız vekillerin oyunu çevirebilirsiniz:
                </p>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    data-testid="lobby-deal-budget"
                    disabled={appliedLobbyDeals.includes('budget_concession') || player.treasury < 120}
                    onClick={() => handleLobbyClick('budget_concession')}
                    className="hoi-slot flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[11px] disabled:opacity-45 cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-white">Bölgesel Yatırım & Bütçe Tavizi</div>
                      <div className="text-[10px] text-slate-400">Muhalefet illerine ek ödenek sözü</div>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold text-[#EAB308]">
                      {appliedLobbyDeals.includes('budget_concession') ? 'Uygulandı' : '-120 Altın'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="lobby-deal-compromise"
                    disabled={appliedLobbyDeals.includes('amendment_compromise') || player.diplomacyPoints < 4}
                    onClick={() => handleLobbyClick('amendment_compromise')}
                    className="hoi-slot flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[11px] disabled:opacity-45 cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-white">Komisyon Uzlaşısı & Madde Yumuşatma</div>
                      <div className="text-[10px] text-slate-400">Geniş muhalefet desteği · Kutuplaşma -3</div>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold text-[#38BDF8]">
                      {appliedLobbyDeals.includes('amendment_compromise') ? 'Uygulandı' : '-4 Dip'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="lobby-deal-shadow"
                    disabled={appliedLobbyDeals.includes('shadow_pressure') || player.intelNetwork < 6}
                    onClick={() => handleLobbyClick('shadow_pressure')}
                    className="hoi-slot flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[11px] disabled:opacity-45 cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-white">Derin Kulis & Vekil İkna Operasyonu</div>
                      <div className="text-[10px] text-slate-400">Gizli dosyalarla grup kararı kırdırma (+3 Gölge)</div>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold text-rose-300">
                      {appliedLobbyDeals.includes('shadow_pressure') ? 'Uygulandı' : '-%6 İst.'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Party-by-Party Roll-Call Breakdown */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar px-3 py-1.5 text-[11px] font-semibold text-slate-200">
                Parti Bazlı Genel Kurul Oy Dağılımı
              </div>
              <div className="divide-y divide-slate-800">
                {liveVoteResult.breakdown.map((row) => (
                  <div
                    key={row.partyId}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <OfficialEmblem
                        spec={getPartyEmblem(row.partyName, row.color)}
                        size={20}
                        shape="circle"
                        showShortCode={false}
                      />
                      <span className="truncate font-medium text-slate-200">{row.partyName}</span>
                    </span>
                    <div className="flex items-center gap-2.5 font-mono-num text-[10.5px] shrink-0">
                      <span className="text-emerald-400 font-bold">{row.yes} K</span>
                      <span className="text-slate-400">{row.abstain} Ç</span>
                      <span className="text-rose-400 font-bold">{row.no} R</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ULUSAL ODAK, ARAŞTIRMA & DEVLET POLİTİKALARI ==================== */}
        {subTab === 'strategy' && (
          <>
            {/* National Focus Selector */}
            <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-2.5">
              <button
                type="button"
                onClick={() => setFocusPickerOpen((prev) => !prev)}
                className="hoi-slot flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left cursor-pointer"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#38BDF8]/40 bg-[#0B111E] text-[#38BDF8]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[9.5px] uppercase tracking-wider text-slate-400">
                    Ulusal Odak Programı
                  </div>
                  <div className="truncate text-xs font-bold text-slate-50">
                    {activeFocus ? activeFocus.name : 'Ulusal Odak Seç'}
                  </div>
                  {activeFocus && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-[#0284c7] to-[#38BDF8]"
                        style={{ width: `${campaign.focusProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>

              {focusPickerOpen && (
                <div className="mt-2 space-y-1">
                  {NATIONAL_FOCUSES.map((focus) => {
                    const isActive = campaign.activeFocusId === focus.id;
                    return (
                      <button
                        key={focus.id}
                        type="button"
                        onClick={() => {
                          onSelectFocus(focus.id);
                          setFocusPickerOpen(false);
                        }}
                        className={`hoi-slot flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left cursor-pointer ${
                          isActive ? 'hoi-slot-active' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-white">{focus.name}</div>
                          <div className="text-[9.5px] text-slate-400">{focus.description}</div>
                        </div>
                        <span className="shrink-0 font-mono-num text-[9.5px] font-semibold text-emerald-400">
                          {focus.rewardLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Governance Policy Slots */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-200">
                <ScrollText className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Temel Devlet Politikaları</span>
              </div>
              <div className="p-2.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {POLICY_OPTIONS.map((pol) => {
                    const currentVal = campaign.politicalPolicies[pol.key];
                    const currentOpt =
                      pol.options.find((o) => o.value === currentVal) ?? pol.options[0];
                    const isOpen = openPolicyKey === pol.key;
                    return (
                      <button
                        key={pol.key}
                        type="button"
                        onClick={() => setOpenPolicyKey(isOpen ? null : pol.key)}
                        className={`hoi-slot flex flex-col items-center justify-center gap-1 rounded-[5px] px-1 py-2 text-center cursor-pointer ${
                          isOpen ? 'hoi-slot-active' : ''
                        }`}
                      >
                        <span className="text-[9px] uppercase text-slate-400">{pol.label.split(' ')[0]}</span>
                        <span className="text-[10.5px] font-bold text-white">{currentOpt.short}</span>
                      </button>
                    );
                  })}
                </div>

                {openPolicyKey && (
                  <div className="mt-2 grid grid-cols-2 gap-1 rounded-[4px] border border-slate-600/30 bg-slate-950/80 p-1.5">
                    {POLICY_OPTIONS.find((p) => p.key === openPolicyKey)?.options.map((opt) => {
                      const active = campaign.politicalPolicies[openPolicyKey] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            onUpdatePolicy(
                              openPolicyKey,
                              opt.value as PoliticalPolicies[typeof openPolicyKey]
                            );
                            setOpenPolicyKey(null);
                          }}
                          className={`flex items-center justify-between rounded-[3px] px-2 py-1 text-[10.5px] cursor-pointer ${
                            active
                              ? 'bg-[#0284c7] font-bold text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Research & Production Slots */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" />
                  Araştırma ve Üretim
                </span>
                <span className="font-mono-num text-[10px] text-[#38BDF8]">
                  {campaign.activeResearchSlots.length}/{RESEARCH_PRODUCTION_SLOTS.length} Aktif
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 p-2.5">
                {RESEARCH_PRODUCTION_SLOTS.map((slot) => {
                  const active = campaign.activeResearchSlots.includes(slot.id);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onToggleResearchSlot(slot.id)}
                      title={`${slot.name} — ${slot.effect}`}
                      className={`hoi-slot flex flex-col items-center justify-center gap-1 rounded-[5px] px-1 py-2 text-center cursor-pointer ${
                        active ? 'hoi-slot-active' : 'opacity-75'
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-100">{slot.shortName}</span>
                      <span className="font-mono-num text-[8.5px] text-emerald-400">
                        {active ? 'Aktif' : `${slot.costGold}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cabinet Quick Switch */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar px-3 py-1.5 text-[11px] font-semibold text-slate-200">
                Üst Düzey Kabine & Güvenlik Kadrosu
              </div>
              <div className="p-2.5">
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { role: 'interior', label: 'İçişleri' },
                      { role: 'foreign', label: 'Dışişleri' },
                      { role: 'treasury', label: 'Hazine' },
                      { role: 'defense', label: 'Savunma' },
                      { role: 'intelligence', label: 'MİT' },
                    ] as const
                  ).map(({ role, label }) => {
                    const current = campaign.cabinet[role];
                    const isOpen = openCabinetRole === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setOpenCabinetRole(isOpen ? null : role)}
                        className={`hoi-slot flex flex-col items-center justify-center rounded-[5px] px-1 py-1.5 text-center cursor-pointer ${
                          isOpen ? 'hoi-slot-active' : ''
                        }`}
                      >
                        <span className="text-[9px] text-slate-400">{label}</span>
                        <span className="mt-0.5 truncate max-w-full text-[9.5px] font-bold text-white">
                          {current.split(' ').slice(-1)[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {openCabinetRole && (
                  <div className="mt-2 space-y-1">
                    {CABINET_CANDIDATES[openCabinetRole].map((cand) => {
                      const active = campaign.cabinet[openCabinetRole] === cand.name;
                      return (
                        <button
                          key={cand.name}
                          type="button"
                          onClick={() => {
                            onUpdateCabinet(openCabinetRole, cand.name);
                            setOpenCabinetRole(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-[4px] px-2.5 py-1.5 text-[10.5px] cursor-pointer ${
                            active
                              ? 'bg-[#0284c7] font-bold text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span>{cand.name}</span>
                          <span className="text-[9.5px] text-emerald-300">{cand.bonusLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
});

StateGovernancePanel.displayName = 'StateGovernancePanel';

