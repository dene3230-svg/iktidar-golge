import React, { useState } from 'react';
import {
  Anchor,
  Briefcase,
  Check,
  Coins,
  Compass,
  Cpu,
  Eye,
  Flame,
  Landmark,
  Newspaper,
  Scale,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  CABINET_CANDIDATES,
  NATIONAL_FOCUSES,
  POLITICAL_POLICY_OPTIONS,
  RESEARCH_PRODUCTION_SLOTS,
} from '../game/simulation';
import { LeaderPortrait } from './LeaderPortrait';
import type {
  CabinetState,
  CampaignState,
  NationalSpirit,
  PartyShare,
  PoliticalPolicies,
} from '../types/game';

interface PoliticalPanelProps {
  campaign: CampaignState;
  onSelectFocus: (focusId: string) => void;
  onUpdatePolicy: <K extends keyof PoliticalPolicies>(key: K, value: PoliticalPolicies[K]) => void;
  onToggleResearchSlot: (slotId: string) => void;
  onUpdateCabinet: (role: keyof CabinetState, memberName: string) => void;
  onClose: () => void;
}

const SPIRIT_ICONS: Record<NationalSpirit['icon'], React.ElementType> = {
  anchor: Anchor,
  shield: Shield,
  users: Users,
  flame: Flame,
  coins: Coins,
  cpu: Cpu,
  eye: Eye,
};

const POLICY_SLOTS: {
  key: keyof PoliticalPolicies;
  label: string;
  Icon: React.ElementType;
}[] = [
  { key: 'conscription', label: 'Askerlik', Icon: Users },
  { key: 'tradeLaw', label: 'Ticaret', Icon: Anchor },
  { key: 'economyLaw', label: 'Ekonomi', Icon: Coins },
  { key: 'pressLaw', label: 'Basın', Icon: Newspaper },
];

const CABINET_SLOT_META: {
  role: keyof CabinetState;
  shortRole: string;
  Icon: React.ElementType;
}[] = [
  { role: 'interior', shortRole: 'İçişleri', Icon: Shield },
  { role: 'foreign', shortRole: 'Dışişleri', Icon: Compass },
  { role: 'treasury', shortRole: 'Hazine', Icon: Coins },
  { role: 'defense', shortRole: 'Genelkurmay', Icon: Swords },
  { role: 'intelligence', shortRole: 'İstihbarat', Icon: Eye },
];

const RESEARCH_ICONS: Record<string, React.ElementType> = {
  res_defense: Swords,
  res_industry: Briefcase,
  res_tech: Cpu,
  res_energy: Flame,
  res_cyber: Eye,
};

function PartyPieChart({ shares }: { shares: PartyShare[] }) {
  const total = shares.reduce((sum, s) => sum + s.share, 0) || 100;
  let cumulative = 0;

  const slices = shares.map((item) => {
    const startAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2;
    cumulative += item.share;
    const endAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2;
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

    const x1 = Math.cos(startAngle);
    const y1 = Math.sin(startAngle);
    const x2 = Math.cos(endAngle);
    const y2 = Math.sin(endAngle);

    const d = `M 0 0 L ${x1.toFixed(4)} ${y1.toFixed(4)} A 1 1 0 ${largeArc} 1 ${x2.toFixed(4)} ${y2.toFixed(4)} Z`;
    return { ...item, d };
  });

  return (
    <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full border border-[#38BDF8]/45 bg-[#0B111E] p-1 shadow-[0_4px_12px_rgba(0,0,0,0.75)]">
      <svg viewBox="-1.06 -1.06 2.12 2.12" className="h-full w-full" aria-label="Parti oy dağılımı grafiği">
        {slices.map((sl) => (
          <path
            key={sl.name}
            d={sl.d}
            fill={sl.color}
            stroke="#0B111E"
            strokeWidth="0.05"
          />
        ))}
        <circle cx="0" cy="0" r="0.18" fill="#111827" stroke="#38BDF8" strokeWidth="0.06" />
      </svg>
    </div>
  );
}

export const PoliticalPanel: React.FC<PoliticalPanelProps> = ({
  campaign,
  onSelectFocus,
  onUpdatePolicy,
  onToggleResearchSlot,
  onUpdateCabinet,
  onClose,
}) => {
  const [showFocusPicker, setShowFocusPicker] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<keyof PoliticalPolicies | null>(null);
  const [editingCabinet, setEditingCabinet] = useState<keyof CabinetState | null>(null);

  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return null;

  const activeFocus = NATIONAL_FOCUSES.find((f) => f.id === campaign.activeFocusId) ?? null;
  const spirits: NationalSpirit[] = player.nationalSpirits ?? [
    { id: 'sp_default', name: 'Egemen Devlet Geleneği', effect: 'İstikrar +2', icon: 'shield' },
  ];
  const partyShares: PartyShare[] = player.partyShares ?? [
    { name: player.rulingParty, share: 58, color: '#d48b28' },
    { name: player.oppositionParties[0] ?? 'Muhalefet', share: 42, color: '#b5372a' },
  ];

  const policies = campaign.politicalPolicies ?? {
    conscription: 'limited',
    tradeLaw: 'export_focus',
    economyLaw: 'early_mobilization',
    pressLaw: 'regulated_media',
  };
  const activeResearch = campaign.activeResearchSlots ?? [];

  return (
    <aside
      aria-label="Siyasi Yönetim Paneli"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[404px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* TOP BAR: MODERN WAR ROOM "SİYASİ" HEADER */}
      <div className="warroom-topbar flex items-center justify-between px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-[#38BDF8]" />
          <h2 className="font-display text-sm font-bold tracking-[0.14em] text-white">
            SİYASİ
          </h2>
          <span className="rounded-[3px] border border-slate-500/30 bg-[#0B111E]/90 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
            {player.name}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Siyasi paneli kapat"
          className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto custom-scroll">
        {/* UPPER SECTION: LEADER PORTRAIT + NATIONAL FOCUS + NATIONAL SPIRITS */}
        <div className="grid grid-cols-[118px_1fr] gap-3 p-3">
          {/* Framed 2026 Leader Portrait */}
          <div className="flex flex-col overflow-hidden rounded-[6px] border border-slate-400/35 bg-[#0B111E] shadow-[0_8px_20px_rgba(2,6,18,0.75)]">
            <LeaderPortrait
              name={player.leaderName}
              imageUrl={player.leaderImageUrl}
              accentColor={player.color}
              countryCode={player.code}
              className="h-[132px] w-full"
            />
            <div className="border-t border-slate-500/25 bg-gradient-to-b from-[#111827] to-[#0B111E] px-1.5 py-1.5 text-center">
              <div className="font-display text-[10px] font-bold leading-tight text-white line-clamp-2">
                {player.leaderName}
              </div>
              <div className="mt-0.5 truncate text-[9px] text-slate-400">{player.leaderTitle}</div>
            </div>
          </div>

          {/* Right side: Ulusal Odak Seç + Ulusal Ruh */}
          <div className="flex flex-col justify-between gap-2 min-w-0">
            {/* Ulusal Odak Seç Box */}
            <div>
              <button
                type="button"
                onClick={() => setShowFocusPicker((prev) => !prev)}
                className="hoi-slot flex w-full items-center gap-2.5 rounded-[5px] p-2 text-left cursor-pointer"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#38BDF8]/40 bg-[#0B111E] text-[#38BDF8]">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {activeFocus ? 'Aktif Ulusal Odak' : 'Ulusal Odak'}
                  </div>
                  <div className="truncate text-xs font-bold text-white">
                    {activeFocus ? activeFocus.name : 'Ulusal Odak Seç'}
                  </div>
                  {activeFocus && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0B111E]">
                      <div
                        className="h-full bg-gradient-to-r from-[#0284c7] to-[#38BDF8]"
                        style={{ width: `${campaign.focusProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>

              {showFocusPicker && (
                <div className="mt-1.5 space-y-1 rounded-[5px] border border-slate-500/30 bg-[#0B111E] p-1.5">
                  {NATIONAL_FOCUSES.map((focus) => {
                    const isSelected = campaign.activeFocusId === focus.id;
                    return (
                      <button
                        key={focus.id}
                        type="button"
                        onClick={() => {
                          onSelectFocus(focus.id);
                          setShowFocusPicker(false);
                        }}
                        className={`w-full rounded-[4px] border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#38BDF8] bg-sky-950/70 text-white'
                            : 'border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-[#38BDF8]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                          <span>{focus.name}</span>
                          {isSelected && <Check className="h-3 w-3 text-[#38BDF8]" />}
                        </div>
                        <div className="text-[9.5px] text-emerald-400">{focus.rewardLabel}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ulusal Ruh (National Spirits) */}
            <div className="rounded-[5px] border border-slate-500/20 bg-[#0B111E]/85 p-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Ulusal Ruh
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {spirits.map((spirit) => {
                  const SpIcon = SPIRIT_ICONS[spirit.icon] ?? Shield;
                  return (
                    <div
                      key={spirit.id}
                      title={`${spirit.name} — ${spirit.effect}`}
                      className="group flex items-center gap-1.5 rounded-[4px] border border-slate-500/25 bg-slate-900/90 px-2 py-1 shadow-sm"
                    >
                      <SpIcon className="h-3.5 w-3.5 shrink-0 text-[#EAB308]" />
                      <div className="leading-tight">
                        <div className="text-[10px] font-semibold text-slate-100">
                          {spirit.name}
                        </div>
                        <div className="text-[9px] text-emerald-400">{spirit.effect}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* MIDDLE SECTION: RULING PARTY + NEXT ELECTION + PIE CHART + PARTY VOTE SHARES */}
        <div className="hoi-section-bar mx-3 mb-2.5 flex items-center justify-between gap-2.5 rounded-[5px] px-2.5 py-2">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span className="truncate text-[11px] font-bold text-white">
                {player.rulingParty}
              </span>
            </div>
            <div className="truncate text-[10px] text-slate-400">{player.ideology}</div>
            <div className="text-[10px] text-slate-300">
              Sonraki Seçim:{' '}
              <span className="font-mono-num font-semibold text-[#EAB308]">
                {player.nextElectionDate ?? 'Mayıs 2028'}
              </span>
            </div>
          </div>

          <PartyPieChart shares={partyShares} />

          <div className="w-[118px] shrink-0 space-y-0.5">
            {partyShares.map((party) => (
              <div
                key={party.name}
                className="flex items-center justify-between gap-1 text-[10px]"
              >
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className="h-2 w-2 shrink-0 rounded-[1px]"
                    style={{ backgroundColor: party.color }}
                  />
                  <span className="truncate text-slate-300">{party.name}</span>
                </div>
                <span className="font-mono-num font-bold text-white">%{party.share}</span>
              </div>
            ))}
          </div>
        </div>

        {/* LOWER 3-ROW GOVERNANCE ICON SLOTS */}
        <div className="space-y-2.5 px-3 pb-3">
          {/* ROW 1: YASALAR VE HÜKÜMET */}
          <div className="rounded-[5px] border border-slate-500/20 bg-[#0B111E]/80 overflow-hidden">
            <div className="hoi-section-bar flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-100">
              <Landmark className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Yasalar ve Hükümet</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 p-2">
              {POLICY_SLOTS.map(({ key, label, Icon }) => {
                const currentVal = policies[key];
                const currentOpt =
                  POLITICAL_POLICY_OPTIONS[key].find((o) => o.id === currentVal) ??
                  POLITICAL_POLICY_OPTIONS[key][0];
                const isEditing = editingPolicy === key;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setEditingPolicy(isEditing ? null : key)}
                    title={`${label}: ${currentOpt.label} (${currentOpt.effect})`}
                    className={`hoi-slot flex flex-col items-center rounded-[5px] px-1 py-2 text-center cursor-pointer ${
                      isEditing ? 'hoi-slot-active' : ''
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 text-[#38BDF8]" />
                    <span className="mt-1 text-[9px] uppercase tracking-wide text-slate-400">
                      {label}
                    </span>
                    <span className="mt-0.5 truncate w-full text-[10px] font-bold text-white">
                      {currentOpt.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {editingPolicy && (
              <div className="border-t border-slate-500/20 bg-[#0B111E] p-2 space-y-1">
                {POLITICAL_POLICY_OPTIONS[editingPolicy].map((opt) => {
                  const active = policies[editingPolicy] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdatePolicy(
                          editingPolicy,
                          opt.id as PoliticalPolicies[typeof editingPolicy]
                        );
                        setEditingPolicy(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[4px] border px-2 py-1.5 text-left text-[11px] cursor-pointer ${
                        active
                          ? 'border-[#38BDF8] bg-sky-950/70 text-white'
                          : 'border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-[#38BDF8]/60'
                      }`}
                    >
                      <span className="font-semibold">{opt.label}</span>
                      <span className="text-[10px] text-emerald-400">{opt.effect}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ROW 2: ARAŞTIRMA VE ÜRETİM */}
          <div className="rounded-[5px] border border-slate-500/20 bg-[#0B111E]/80 overflow-hidden">
            <div className="hoi-section-bar flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-slate-100">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Araştırma ve Üretim</span>
              </span>
              <span className="font-mono-num text-[10px] text-sky-300">
                {activeResearch.length}/{RESEARCH_PRODUCTION_SLOTS.length} Aktif
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 p-2">
              {RESEARCH_PRODUCTION_SLOTS.map((slot) => {
                const active = activeResearch.includes(slot.id);
                const SlIcon = RESEARCH_ICONS[slot.id] ?? Cpu;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onToggleResearchSlot(slot.id)}
                    title={`${slot.name} — ${slot.effect} (Maliyet: ${slot.costGold})`}
                    className={`hoi-slot flex flex-col items-center rounded-[5px] px-1 py-2 text-center cursor-pointer ${
                      active ? 'hoi-slot-active' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SlIcon
                      className={`h-4.5 w-4.5 ${active ? 'text-[#38BDF8]' : 'text-slate-400'}`}
                    />
                    <span className="mt-1 truncate w-full text-[9.5px] font-bold text-slate-100">
                      {slot.shortName}
                    </span>
                    <span
                      className={`mt-0.5 text-[8.5px] font-mono-num ${
                        active ? 'text-emerald-400' : 'text-[#EAB308]'
                      }`}
                    >
                      {active ? 'Aktif' : `${slot.costGold}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ROW 3: KABİNE VE ASKERİ KADRO */}
          <div className="rounded-[5px] border border-slate-500/20 bg-[#0B111E]/80 overflow-hidden">
            <div className="hoi-section-bar flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-100">
              <Swords className="h-3.5 w-3.5 text-[#EAB308]" />
              <span>Kabine ve Askeri Kadro</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 p-2">
              {CABINET_SLOT_META.map(({ role, shortRole, Icon }) => {
                const assigned = campaign.cabinet[role];
                const lastWord = assigned.split(' ').slice(-1)[0] ?? assigned;
                const isEditing = editingCabinet === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setEditingCabinet(isEditing ? null : role)}
                    title={`${shortRole}: ${assigned}`}
                    className={`hoi-slot flex flex-col items-center rounded-[5px] px-1 py-2 text-center cursor-pointer ${
                      isEditing ? 'hoi-slot-active' : ''
                    }`}
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-400/35 bg-[#0B111E]">
                      <Icon className="h-3.5 w-3.5 text-[#38BDF8]" />
                    </div>
                    <span className="mt-1 truncate w-full text-[8.5px] text-slate-400">
                      {shortRole}
                    </span>
                    <span className="truncate w-full text-[9.5px] font-bold text-white">
                      {lastWord}
                    </span>
                  </button>
                );
              })}
            </div>

            {editingCabinet && (
              <div className="border-t border-slate-500/20 bg-[#0B111E] p-2 space-y-1">
                {CABINET_CANDIDATES[editingCabinet].map((cand) => {
                  const active = campaign.cabinet[editingCabinet] === cand.name;
                  return (
                    <button
                      key={cand.name}
                      type="button"
                      onClick={() => {
                        onUpdateCabinet(editingCabinet, cand.name);
                        setEditingCabinet(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[4px] border px-2 py-1.5 text-left text-[11px] cursor-pointer ${
                        active
                          ? 'border-[#38BDF8] bg-sky-950/70 text-white'
                          : 'border-slate-700/60 bg-slate-900/80 text-slate-200 hover:border-[#38BDF8]/60'
                      }`}
                    >
                      <span className="font-semibold">{cand.name}</span>
                      <span className="text-[10px] text-emerald-400">{cand.bonusLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
