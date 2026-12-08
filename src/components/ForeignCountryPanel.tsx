import React, { useMemo, useState } from 'react';
import {
  Ban,
  Bomb,
  Coins,
  Crown,
  Eye,
  Flame,
  Handshake,
  MapPin,
  Radar,
  Radiation,
  Send,
  Shield,
  ShieldCheck,
  Swords,
  UserX,
  X,
} from 'lucide-react';
import { getPartyEmblem, getStateCoatOfArms } from '../game/emblemRegistry';
import { getAgencyProfile } from '../game/intelligenceData';
import { formatStrengthCompact } from '../game/warfareEngine';
import { AgencyEmblem } from './AgencyEmblem';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';
import { OfficialEmblem } from './OfficialEmblem';
import type {
  CityData,
  CountryData,
  CovertOperationDef,
  DiplomaticActionType,
  DiplomaticRelation,
  DiplomaticStatus,
} from '../types/game';

interface ForeignCountryPanelProps {
  country: CountryData;
  clickedProvince: CityData | null;
  relation: DiplomaticRelation;
  playerCountry: CountryData;
  foreignSoldiersEstimate?: number;
  covertOperations: CovertOperationDef[];
  onAttackCountry: (targetCountryId: string, targetProvinceId: string | null) => void;
  onSabotageCountry: (targetCountryId: string) => void;
  onNuclearStrike: (targetCountryId: string) => void;
  onCoupCountry: (targetCountryId: string) => void;
  onAnnexDemand: (targetCountryId: string) => void;
  onDiplomaticAction: (targetCountryId: string, action: DiplomaticActionType) => void;
  onExecuteCovertOp: (op: CovertOperationDef, targetCountryId: string) => void;
  onOpenIntelHQ?: (targetCountryId: string) => void;
  onClose: () => void;
}

const STATUS_META: Record<DiplomaticStatus, { label: string; cls: string }> = {
  neutral: { label: 'Tarafsız', cls: 'border-slate-500/40 bg-slate-900 text-slate-300' },
  trade: { label: 'Ticaret & Enerji Ortağı', cls: 'border-[#38BDF8]/50 bg-sky-950/75 text-sky-200' },
  non_aggression: {
    label: 'Saldırmazlık Paktı',
    cls: 'border-emerald-400/45 bg-emerald-950/65 text-emerald-200',
  },
  alliance: {
    label: 'Askeri İttifak',
    cls: 'border-emerald-400/65 bg-emerald-950/85 text-emerald-300',
  },
  embargo: {
    label: 'Ekonomik Ambargo',
    cls: 'border-[#EAB308]/55 bg-amber-950/75 text-amber-200',
  },
  war: { label: 'SAVAŞ HALİNDE', cls: 'border-rose-500/75 bg-rose-950/85 text-rose-200' },
};

export const ForeignCountryPanel: React.FC<ForeignCountryPanelProps> = React.memo(
  ({
    country,
    clickedProvince,
    relation,
    playerCountry,
    foreignSoldiersEstimate,
    covertOperations,
    onAttackCountry,
    onSabotageCountry,
    onNuclearStrike,
    onCoupCountry,
    onAnnexDemand,
    onDiplomaticAction,
    onExecuteCovertOp,
    onOpenIntelHQ,
    onClose,
  }) => {
    const [showCovertMenu, setShowCovertMenu] = useState(false);

    const statusMeta = STATUS_META[relation.status];
    const targetAgency = useMemo(() => getAgencyProfile(country), [country]);
    const coatOfArms = useMemo(() => getStateCoatOfArms(country), [country]);
    const rulingPartyEmblem = useMemo(
      () => getPartyEmblem(country.rulingParty, country.color),
      [country.rulingParty, country.color]
    );
    const intelCoverage = relation.intelNetworkLevel ?? 0;
    const estSoldiers =
      foreignSoldiersEstimate ?? Math.max(25000, Math.round(country.militaryPower * 2400));

    const relationPct = Math.max(0, Math.min(100, Math.round((relation.score + 100) / 2)));

    return (
      <aside
        aria-label={`${country.name} Dış Ülke Diplomasi ve Savaş Penceresi`}
        data-testid="foreign-country-panel"
        className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[412px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
      >
        {/* TOP BAR */}
        <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <OfficialEmblem spec={coatOfArms} size={32} shape="circle" />
            <CountryFlag
              iso2={country.iso2}
              title={country.name}
              className="h-[26px] w-[40px] shrink-0 rounded-[3px] border border-slate-400/40 shadow-sm"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-sm font-bold text-white uppercase tracking-wide">
                  {country.name}
                </h2>
                <span
                  className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[9px] font-bold ${statusMeta.cls}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-400">
                {country.regimeType} · {country.ideology}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Dış ülke penceresini kapat"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
          {/* PRIMARY MODERN AGE 2 WAR & STRATEGIC ACTION COMMAND BLOCK */}
          <div className="rounded-[6px] border border-rose-500/40 bg-[#0B111E]/95 p-2.5 space-y-2">
            {clickedProvince && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 pb-1 border-b border-slate-700/60">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                  <span className="truncate">
                    Seçili Bölge: <strong className="text-white">{clickedProvince.name}</strong>
                  </span>
                </div>
                <span className="shrink-0 font-mono-num text-[10px] text-slate-400">
                  {clickedProvince.population.toFixed(2)}M Nüfus
                </span>
              </div>
            )}

            {/* 1. PRIMARY CTA: ÜLKEYE SALDIR -> OPENS FORCE SELECTION SCREEN */}
            <button
              type="button"
              data-testid="foreign-attack-country-btn"
              onClick={() => onAttackCountry(country.id, clickedProvince?.id ?? null)}
              className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-[6px] border border-rose-400/80 bg-rose-700 px-3 py-2.5 text-sm font-extrabold tracking-wide text-white shadow-md hover:bg-rose-600 active:scale-[0.99] transition-all cursor-pointer"
            >
              <Swords className="h-4.5 w-4.5" />
              <span>ÜLKEYE SALDIR</span>
            </button>

            {/* 2. FIVE STRATEGIC SPECIAL ACTIONS: Casusluk, Sabotaj, Nükleer Savaş, Darbe Yap, İlhak Talep Et */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="foreign-act-espionage"
                onClick={() => {
                  if (onOpenIntelHQ) {
                    onOpenIntelHQ(country.id);
                  } else {
                    onDiplomaticAction(country.id, 'establish_intel');
                  }
                }}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] border border-[#38BDF8]/50 bg-sky-950/75 px-2 py-1.5 text-[11px] font-bold text-sky-100 hover:bg-sky-900/85 cursor-pointer transition-colors"
              >
                <Eye className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Casusluk</span>
              </button>

              <button
                type="button"
                data-testid="foreign-act-sabotage"
                onClick={() => onSabotageCountry(country.id)}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] border border-amber-500/50 bg-amber-950/65 px-2 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-900/80 cursor-pointer transition-colors"
              >
                <Bomb className="h-3.5 w-3.5 text-[#EAB308]" />
                <span>Sabotaj</span>
              </button>

              <button
                type="button"
                data-testid="foreign-act-nuclear"
                onClick={() => onNuclearStrike(country.id)}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] border border-rose-500/60 bg-rose-950/75 px-2 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-900/85 cursor-pointer transition-colors"
                title="Stratejik Nükleer Saldırı (420 Altın · Ağır Uluslararası Tepki)"
              >
                <Radiation className="h-3.5 w-3.5 text-rose-400" />
                <span>Nükleer Savaş</span>
              </button>

              <button
                type="button"
                data-testid="foreign-act-coup"
                onClick={() => onCoupCountry(country.id)}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] border border-purple-400/50 bg-purple-950/70 px-2 py-1.5 text-[11px] font-bold text-purple-200 hover:bg-purple-900/80 cursor-pointer transition-colors"
              >
                <UserX className="h-3.5 w-3.5 text-purple-300" />
                <span>Darbe Yap</span>
              </button>

              <button
                type="button"
                data-testid="foreign-act-annex"
                onClick={() => onAnnexDemand(country.id)}
                className="col-span-2 flex min-h-[38px] items-center justify-center gap-1.5 rounded-[5px] border border-[#EAB308]/60 bg-amber-950/75 px-2.5 py-1.5 text-[11px] font-bold text-[#FDE047] hover:bg-amber-900/85 cursor-pointer transition-colors"
                title="Diplomatik Ültimatomla İlhak Talep Et (15 Dip · Ezici Askeri Üstünlük Gerekir)"
              >
                <Crown className="h-3.5 w-3.5 text-[#EAB308]" />
                <span>İlhak Talep Et</span>
              </button>
            </div>
          </div>

          {/* LEADER PORTRAIT + STATE PROFILE */}
          <div className="grid grid-cols-[106px_1fr] gap-2.5 rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-2.5">
            <div className="flex flex-col overflow-hidden rounded-[5px] border border-[#38BDF8]/40 bg-[#0B111E]">
              <div className="h-[118px] w-full">
                <LeaderPortrait
                  name={country.leaderName}
                  imageUrl={country.leaderImageUrl}
                  accentColor={country.color}
                  countryCode={country.code}
                  className="h-full w-full"
                />
              </div>
              <div className="border-t border-slate-500/25 bg-[#111827] px-1 py-1 text-center">
                <div className="truncate font-display text-[10px] font-bold text-white">
                  {country.leaderName}
                </div>
                <div className="truncate text-[8.5px] text-[#38BDF8]">{country.leaderTitle}</div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <OfficialEmblem
                  spec={rulingPartyEmblem}
                  size={26}
                  shape="circle"
                  showShortCode={false}
                />
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-wider text-slate-400">
                    İktidar Partisi
                  </div>
                  <div className="truncate text-xs font-bold text-slate-50">
                    {country.rulingParty}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="aoh-metric-well rounded-[4px] px-2 py-1.5">
                  <div className="text-[9px] text-slate-400">Askeri Güç</div>
                  <div className="font-mono-num text-xs font-bold text-rose-300">
                    {country.militaryPower}/100
                  </div>
                  <div className="font-mono-num text-[8.5px] text-slate-400">
                    ~{formatStrengthCompact(estSoldiers)} Kuvvet
                  </div>
                </div>

                <div className="aoh-metric-well rounded-[4px] px-2 py-1.5">
                  <div className="text-[9px] text-slate-400">Ekonomi (GSYİH)</div>
                  <div className="font-mono-num text-xs font-bold text-[#EAB308]">
                    ${country.gdp >= 1000 ? `${(country.gdp / 1000).toFixed(2)}T` : `${country.gdp}B`}
                  </div>
                  <div className="font-mono-num text-[8.5px] text-slate-400">
                    İstikrar %{country.stability}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-[4px] border border-slate-700/50 bg-slate-900/75 px-2 py-1.5">
                <AgencyEmblem profile={targetAgency} size={30} />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between text-[9.5px]">
                    <span className="flex items-center gap-1 text-slate-300 truncate">
                      <Radar className="h-3 w-3 shrink-0 text-[#38BDF8]" />
                      {targetAgency.agencyShort}
                    </span>
                    <span className="font-mono-num font-bold text-[#38BDF8]">%{intelCoverage}</span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8] transition-all"
                      style={{ width: `${intelCoverage}%` }}
                    />
                  </div>
                  <div className="truncate text-[8.5px] text-amber-300/90">
                    Şef: {targetAgency.chiefName}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* DIPLOMATIC RELATION METER (-100 to +100) */}
          <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-semibold">
                {playerCountry.name} — {country.name} İlişkisi
              </span>
              <span
                data-testid="foreign-relation-score"
                className={`font-mono-num font-bold ${
                  relation.score >= 25
                    ? 'text-emerald-400'
                    : relation.score <= -25
                      ? 'text-rose-400'
                      : 'text-[#EAB308]'
                }`}
              >
                {relation.score > 0 ? '+' : ''}
                {relation.score} / 100
              </span>
            </div>

            <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  relation.score >= 25
                    ? 'bg-emerald-500'
                    : relation.score <= -25
                      ? 'bg-rose-500'
                      : 'bg-[#EAB308]'
                }`}
                style={{ width: `${relationPct}%` }}
              />
              <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/50" />
            </div>
            <div className="mt-1 flex justify-between font-mono-num text-[9px] text-slate-500">
              <span>-100 Düşman</span>
              <span>0 Tarafsız</span>
              <span>+100 Müttefik</span>
            </div>

            {relation.casusBelli && relation.status !== 'war' && (
              <div className="mt-2 flex items-center gap-1.5 rounded-[4px] border border-emerald-500/55 bg-emerald-950/60 px-2 py-1 text-[10.5px] font-semibold text-emerald-200">
                <Flame className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>
                  BM / Casus Belli Onayı Hazır: {relation.casusBelliReason ?? 'Meşru Müdafaa'}
                </span>
              </div>
            )}
          </div>

          {/* DIPLOMATIC ACTIONS */}
          <div className="rounded-[6px] border border-slate-500/22 bg-[#0B111E]/90 overflow-hidden">
            <div className="hoi-section-bar flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Handshake className="h-3.5 w-3.5 text-[#38BDF8]" />
                Diplomatik İlişkiler
              </span>
              <span className="font-mono-num text-[10px] text-[#38BDF8]">
                Dip: {playerCountry.diplomacyPoints.toFixed(1)}
              </span>
            </div>

            <div className="p-2.5 space-y-1.5">
              {relation.status !== 'war' ? (
                <>
                  <button
                    type="button"
                    data-testid="foreign-act-improve"
                    onClick={() => onDiplomaticAction(country.id, 'improve_relations')}
                    className="hoi-slot flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-semibold text-sky-100">
                      <Send className="h-3.5 w-3.5 text-[#38BDF8]" />
                      İlişkileri Geliştir / Elçi Gönder
                    </span>
                    <span className="font-mono-num text-[10px] text-emerald-400">+14 · 3 Dip</span>
                  </button>

                  <button
                    type="button"
                    data-testid="foreign-act-trade"
                    onClick={() => onDiplomaticAction(country.id, 'trade')}
                    className="hoi-slot flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-semibold text-sky-100">
                      <Coins className="h-3.5 w-3.5 text-[#EAB308]" />
                      Ticaret ve Enerji Anlaşması
                    </span>
                    <span className="font-mono-num text-[10px] text-sky-300">8 Dip</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="foreign-act-non-aggression"
                      onClick={() => onDiplomaticAction(country.id, 'non_aggression')}
                      className="hoi-slot flex items-center justify-center gap-1.5 rounded-[5px] px-2 py-2 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                    >
                      <Shield className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Saldırmazlık</span>
                    </button>
                    <button
                      type="button"
                      data-testid="foreign-act-alliance"
                      onClick={() => onDiplomaticAction(country.id, 'alliance')}
                      className="hoi-slot flex items-center justify-center gap-1.5 rounded-[5px] px-2 py-2 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Askeri İttifak</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="foreign-act-embargo"
                      onClick={() => onDiplomaticAction(country.id, 'embargo')}
                      className="flex items-center justify-center gap-1.5 rounded-[5px] border border-amber-500/45 bg-amber-950/55 px-2 py-2 text-[11px] font-semibold text-amber-200 hover:bg-amber-900/70 cursor-pointer transition-colors"
                    >
                      <Ban className="h-3.5 w-3.5 text-[#EAB308]" />
                      <span>Ambargo</span>
                    </button>
                    <button
                      type="button"
                      data-testid="foreign-act-cb"
                      disabled={Boolean(relation.casusBelli)}
                      onClick={() => onDiplomaticAction(country.id, 'fabricate_cb')}
                      className="flex items-center justify-center gap-1.5 rounded-[5px] border border-[#EAB308]/60 bg-amber-950/75 px-2 py-2 text-[11px] font-semibold text-[#FDE047] hover:bg-amber-900/85 disabled:opacity-45 cursor-pointer transition-colors"
                    >
                      <Flame className="h-3.5 w-3.5 text-[#EAB308]" />
                      <span>{relation.casusBelli ? 'BM Onayı Hazır' : 'BM Kararı / CB Al'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  data-testid="foreign-act-peace"
                  onClick={() => onDiplomaticAction(country.id, 'peace')}
                  className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-emerald-400/60 bg-emerald-900/80 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-800 cursor-pointer"
                >
                  <Handshake className="h-4 w-4" />
                  <span>Barış Antlaşması Teklif Et</span>
                </button>
              )}

              {/* Covert Operations quick drawer */}
              <div className="pt-1.5 border-t border-slate-700/50 space-y-1.5">
                <button
                  type="button"
                  data-testid="foreign-act-covert-toggle"
                  onClick={() => setShowCovertMenu((prev) => !prev)}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-[5px] border px-2 py-2 text-[11px] font-semibold cursor-pointer transition-colors ${
                    showCovertMenu
                      ? 'border-rose-400 bg-rose-950/80 text-rose-100'
                      : 'border-slate-600/60 bg-slate-900/80 text-slate-200 hover:border-[#38BDF8]'
                  }`}
                >
                  <Radar className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{showCovertMenu ? 'Hızlı Operasyonları Gizle' : 'Diğer Gizli Operasyonlar'}</span>
                </button>

                {showCovertMenu && (
                  <div className="space-y-1.5 rounded-[5px] border border-rose-500/30 bg-slate-950/85 p-2">
                    {covertOperations.map((op) => {
                      const canAfford =
                        playerCountry.treasury >= op.costTreasury &&
                        playerCountry.intelNetwork >= op.costIntel;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onExecuteCovertOp(op, country.id)}
                          className="hoi-slot flex w-full items-center justify-between gap-2 rounded-[4px] px-2 py-1.5 text-left disabled:opacity-40 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-bold text-white">
                              {op.name}
                            </div>
                            <div className="truncate text-[9.5px] text-slate-400">
                              {op.description}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono-num text-[9.5px] font-bold text-[#EAB308]">
                            {op.costTreasury}A · %{op.costIntel}İ
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>
    );
  }
);

ForeignCountryPanel.displayName = 'ForeignCountryPanel';
