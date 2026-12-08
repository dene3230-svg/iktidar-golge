import React, { useMemo, useState } from 'react';
import { Activity, Coins, Eye, Globe2, Landmark, Shield, Swords, X } from 'lucide-react';
import {
  getIntelligenceEmblem,
  getPartyEmblem,
  getStateCoatOfArms,
} from '../game/emblemRegistry';
import { getAgencyProfile } from '../game/intelligenceData';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';
import { OfficialEmblem } from './OfficialEmblem';
import type { CountryData } from '../types/game';

interface NewGameModalProps {
  countries: CountryData[];
  defaultCountryId: string;
  onStart: (countryId: string) => void;
  onClose: () => void;
}

export const NewGameModal: React.FC<NewGameModalProps> = React.memo(({
  countries,
  defaultCountryId,
  onStart,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(defaultCountryId);
  const selected = countries.find((c) => c.id === selectedId) ?? countries[0];
  const primaryPartyColor = selected?.partyShares?.[0]?.color ?? selected?.color ?? '#38BDF8';
  const selectedCoatOfArms = useMemo(
    () => (selected ? getStateCoatOfArms(selected) : null),
    [selected]
  );
  const selectedPartyEmblem = useMemo(
    () => (selected ? getPartyEmblem(selected.rulingParty, primaryPartyColor) : null),
    [selected, primaryPartyColor]
  );
  const selectedAgencyProfile = useMemo(
    () => (selected ? getAgencyProfile(selected) : null),
    [selected]
  );
  const selectedAgencyEmblem = useMemo(
    () => (selected ? getIntelligenceEmblem(selected) : null),
    [selected]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-game-title"
      data-testid="new-game-modal"
    >
      <div className="hoi-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[10px] text-slate-100">
        {/* TOP HEADER */}
        <div className="warroom-topbar flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#38BDF8]/40 bg-[#0B111E] text-[#38BDF8]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="new-game-title"
                className="font-display text-lg sm:text-xl font-bold text-white"
              >
                Yeni Operasyon — 2026 Ülke Seçimi
              </h2>
              <p className="text-xs text-slate-400">
                Yöneteceğiniz devleti seçin. 2026 gerçek lider portreleri ve küresel Admin-1 eyalet
                sınırları canlı paketten yüklenir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-9 w-9 items-center justify-center rounded-[5px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* LEFT: COUNTRY LIST WITH LEADER THUMBNAILS + FLAGS */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-500/20 overflow-y-auto custom-scroll bg-[#0B111E]/90 p-3 max-h-[34vh] md:max-h-none">
            <div className="space-y-1.5">
              {countries.map((country) => {
                const active = country.id === selected?.id;
                return (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => setSelectedId(country.id)}
                    className={`hoi-slot flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      active ? 'hoi-slot-active text-white' : 'text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-10 w-8 shrink-0 overflow-hidden rounded-[4px] border border-slate-400/35 bg-[#0B111E]">
                        <LeaderPortrait
                          name={country.leaderName}
                          imageUrl={country.leaderImageUrl}
                          accentColor={country.color}
                          countryCode={country.code}
                          loading="lazy"
                          className="h-full w-full"
                        />
                      </div>
                      <CountryFlag
                        iso2={country.iso2}
                        title={country.name}
                        className="h-5 w-8 shrink-0 rounded-[2px] border border-slate-500/30"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{country.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{country.leaderName}</p>
                      </div>
                    </div>
                    <div className="text-right font-mono-num text-[11px] shrink-0 pl-1">
                      <p className="font-bold text-[#EAB308]">${country.treasury}B</p>
                      <p className="text-[10px] text-sky-300">Gölge %{country.shadowInfluence}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: SELECTED COUNTRY EXECUTIVE DOSSIER */}
          {selected && (
            <div className="md:col-span-7 flex flex-col justify-between p-5 overflow-y-auto custom-scroll bg-gradient-to-b from-[#111827] to-[#0B111E]">
              <div className="space-y-4">
                {/* Top Executive Identity Card */}
                <div className="flex flex-col sm:flex-row items-start gap-4 rounded-[8px] border border-slate-500/25 bg-slate-900/75 p-3.5 shadow-inner">
                  <div className="flex w-[112px] shrink-0 flex-col overflow-hidden rounded-[6px] border border-[#38BDF8]/45 bg-[#0B111E] shadow-[0_8px_18px_rgba(2,6,18,0.7)]">
                    <LeaderPortrait
                      name={selected.leaderName}
                      imageUrl={selected.leaderImageUrl}
                      accentColor={selected.color}
                      countryCode={selected.code}
                      className="h-[132px] w-full"
                    />
                    <div className="border-t border-slate-500/25 bg-[#111827] px-1.5 py-1 text-center">
                      <div className="font-display text-[9.5px] font-bold leading-tight text-white line-clamp-2">
                        {selected.leaderName}
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          {selected.region} · {selected.regimeType}
                        </p>
                        <h3 className="mt-0.5 font-display text-2xl font-bold text-white">
                          {selected.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#38BDF8]">
                          {selected.leaderTitle}: {selected.leaderName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {selectedCoatOfArms && (
                          <OfficialEmblem
                            spec={selectedCoatOfArms}
                            size={44}
                            shape="circle"
                          />
                        )}
                        <CountryFlag
                          iso2={selected.iso2}
                          title={selected.name}
                          className="h-[44px] w-[66px] shrink-0 rounded-[4px] border border-slate-400/35 shadow-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="hoi-section-bar flex items-center gap-2 rounded-[5px] px-2.5 py-2">
                        {selectedPartyEmblem && (
                          <OfficialEmblem
                            spec={selectedPartyEmblem}
                            size={34}
                            shape="circle"
                          />
                        )}
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-[9px] uppercase tracking-wider text-slate-400">
                            İktidar Partisi
                          </div>
                          <div className="truncate text-[11.5px] font-bold text-white">
                            {selected.rulingParty}
                          </div>
                          <div className="truncate text-[9.5px] text-slate-300">
                            {selected.ideology} · {selected.nextElectionDate ?? '2028'}
                          </div>
                        </div>
                      </div>

                      {selectedAgencyProfile && selectedAgencyEmblem && (
                        <div className="hoi-section-bar flex items-center gap-2 rounded-[5px] px-2.5 py-2">
                          <OfficialEmblem
                            spec={selectedAgencyEmblem}
                            size={34}
                            shape="circle"
                          />
                          <div className="min-w-0 flex-1 leading-tight">
                            <div className="text-[9px] uppercase tracking-wider text-slate-400">
                              İstihbarat Teşkilatı
                            </div>
                            <div className="truncate text-[11.5px] font-bold text-[#FDE047]">
                              {selectedAgencyProfile.agencyShort}
                            </div>
                            <div className="truncate text-[9.5px] text-slate-300">
                              {selectedAgencyProfile.chiefName}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">{selected.description}</p>

                {/* 4 Illustrated Visual Stat Cards with Progress Gauges */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="aoh-metric-well rounded-[6px] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#EAB308]/40 bg-amber-950/60 text-[#EAB308]">
                          <Coins className="h-4 w-4" />
                        </span>
                        <span>Hazine</span>
                      </div>
                      <span className="font-mono-num text-base font-bold text-[#EAB308]">
                        ${selected.treasury}B
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B111E]">
                      <div
                        className="h-full bg-gradient-to-r from-amber-600 to-[#EAB308]"
                        style={{
                          width: `${Math.min(100, Math.round((selected.treasury / 5000) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-400 font-mono-num">
                      GSYİH ${selected.gdp}B · Prestij {selected.prestige}
                    </p>
                  </div>

                  <div className="aoh-metric-well rounded-[6px] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-emerald-500/40 bg-emerald-950/60 text-emerald-400">
                          <Activity className="h-4 w-4" />
                        </span>
                        <span>İstikrar</span>
                      </div>
                      <span className="font-mono-num text-base font-bold text-emerald-400">
                        %{selected.stability}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B111E]">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-700 to-emerald-400"
                        style={{ width: `${selected.stability}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-400 font-mono-num">
                      Halk Desteği %{selected.publicSupport}
                    </p>
                  </div>

                  <div className="aoh-metric-well rounded-[6px] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-rose-500/45 bg-rose-950/60 text-rose-400">
                          <Eye className="h-4 w-4" />
                        </span>
                        <span>Gölge Gücü</span>
                      </div>
                      <span className="font-mono-num text-base font-bold text-rose-400">
                        %{selected.shadowInfluence}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B111E]">
                      <div
                        className="h-full bg-gradient-to-r from-rose-700 to-rose-400"
                        style={{ width: `${selected.shadowInfluence}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-400 font-mono-num">
                      İstihbarat Ağı %{selected.intelNetwork}
                    </p>
                  </div>

                  <div className="aoh-metric-well rounded-[6px] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#38BDF8]/45 bg-sky-950/60 text-[#38BDF8]">
                          <Swords className="h-4 w-4" />
                        </span>
                        <span>Askeri Güç</span>
                      </div>
                      <span className="font-mono-num text-base font-bold text-[#38BDF8]">
                        %{selected.militaryPower}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B111E]">
                      <div
                        className="h-full bg-gradient-to-r from-sky-700 to-[#38BDF8]"
                        style={{ width: `${selected.militaryPower}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-400 font-mono-num flex items-center gap-1">
                      <Globe2 className="h-3 w-3" />
                      <span>Nüfus {selected.population.toFixed(1)}M</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-500/20 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="hoi-slot min-h-[42px] rounded-[6px] px-5 py-2 text-sm font-medium text-slate-200 cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={() => onStart(selected.id)}
                  data-testid="start-operation-btn"
                  className="flex min-h-[42px] items-center gap-2 rounded-[6px] border border-[#38BDF8]/80 bg-gradient-to-b from-sky-600 to-sky-700 px-6 py-2 text-sm font-bold text-white shadow-[0_4px_18px_rgba(56,189,248,0.32)] hover:brightness-110 transition-all cursor-pointer"
                >
                  <Shield className="h-4 w-4" />
                  <span>Operasyonu Başlat</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

NewGameModal.displayName = 'NewGameModal';
