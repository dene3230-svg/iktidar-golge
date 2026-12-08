import React, { useState } from 'react';
import {
  Anchor,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  Lock,
  Minus,
  Package,
  Plane,
  Plus,
  RotateCcw,
  Shield,
  Swords,
  X,
} from 'lucide-react';
import { COMMANDER_RANK_META } from '../game/militaryData';
import {
  FORCE_CLASS_CATALOG,
  FORCE_CLASS_ORDER,
  computeInventoryCombatPower,
  formatArmyBriefSummary,
  formatShortSoldiers,
} from '../game/militaryStore';
import { CommanderPortrait } from './CommanderPortrait';
import { CountryFlag } from './CountryFlag';
import type {
  CombatSimulationReport,
  CountryData,
  DiplomaticRelation,
  ForceClassId,
  MilitaryStoreState,
  RemoteStrikeType,
} from '../types/game';

interface CommanderBottomBarProps {
  store: MilitaryStoreState;
  countries: Record<string, CountryData>;
  relations: Record<string, DiplomaticRelation>;
  neighborCountries: CountryData[];
  selectedArmyId: string | null;
  borderDeployArmyId: string | null;
  leftClearance: 'none' | 'card' | 'wide';
  onSelectArmy: (armyId: string | null) => void;
  onRecruitNewArmy: () => void;
  onTransferForce: (armyId: string, forceId: ForceClassId, deltaBatches: number) => void;
  onStartBorderDeployMode: (armyId: string) => void;
  onCancelBorderDeployMode: () => void;
  onQuickDeployToNeighbor: (armyId: string, targetCountryId: string) => void;
  onRecallArmy: (armyId: string) => void;
  onLaunchFrontlineOffensive: (armyId: string) => void;
  onLaunchFrontlineStrike: (armyId: string, strikeType: RemoteStrikeType) => void;
  onOpenDiplomacyForCountry: (countryId: string) => void;
  onOpenDefensePanel: () => void;
  onDismissCombatReport: () => void;
}

export const CommanderBottomBar: React.FC<CommanderBottomBarProps> = React.memo(
  ({
    store,
    countries,
    relations,
    neighborCountries,
    selectedArmyId,
    borderDeployArmyId,
    leftClearance,
    onSelectArmy,
    onRecruitNewArmy,
    onTransferForce,
    onStartBorderDeployMode,
    onCancelBorderDeployMode,
    onQuickDeployToNeighbor,
    onRecallArmy,
    onLaunchFrontlineOffensive,
    onLaunchFrontlineStrike,
    onOpenDiplomacyForCountry,
    onOpenDefensePanel,
    onDismissCombatReport,
  }) => {
    const [showReinforceDrawer, setShowReinforceDrawer] = useState(false);

    const selectedArmy = store.armies.find((a) => a.id === selectedArmyId) ?? null;
    const isDeployingThis = Boolean(selectedArmy && borderDeployArmyId === selectedArmy.id);
    const targetCountry =
      selectedArmy?.targetCountryId ? countries[selectedArmy.targetCountryId] ?? null : null;
    const isAtWarWithTarget = Boolean(
      selectedArmy?.targetCountryId &&
        relations[selectedArmy.targetCountryId]?.status === 'war'
    );
    const combatReport: CombatSimulationReport | null = store.lastCombatReport;

    // Keep completely clear of left ProvinceCard or wider Ministry panels so there is zero overlap
    const containerPosClass =
      leftClearance === 'wide'
        ? 'left-[626px] right-3 items-end'
        : leftClearance === 'card'
          ? 'left-[386px] right-3 items-center'
          : 'left-[60px] right-3 items-center';

    return (
      <div
        className={`pointer-events-none fixed bottom-2.5 z-30 flex flex-col gap-1.5 ${containerPosClass}`}
      >
        {/* INSTANT COMBAT RESULT REPORT CARD */}
        {combatReport && (
          <div
            data-testid="combat-report-card"
            className={`pointer-events-auto hoi-panel w-full max-w-[540px] rounded-[8px] border p-2.5 text-slate-100 shadow-2xl ${
              combatReport.captured
                ? 'border-emerald-400/70'
                : 'border-rose-500/70'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-[3px] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider ${
                      combatReport.captured
                        ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/50'
                        : 'bg-rose-950/90 text-rose-300 border border-rose-500/50'
                    }`}
                  >
                    {combatReport.captured ? 'ZAFER · ŞEHİR FETHEDİLDİ' : 'TAARRUZ PÜSKÜRTÜLDÜ'}
                  </span>
                  <span className="truncate text-xs font-bold text-white">
                    {combatReport.targetProvinceName} ({combatReport.defenderCountryName})
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] text-slate-300">{combatReport.summary}</p>
              </div>
              <button
                type="button"
                onClick={onDismissCombatReport}
                aria-label="Muharebe raporunu kapat"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-slate-600 bg-[#0B111E] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-[5px] border border-sky-500/30 bg-[#0B111E]/95 p-2">
                <div className="flex justify-between font-bold text-[#38BDF8]">
                  <span>{combatReport.attackerArmyName}</span>
                  <span className="font-mono-num">Güç: {combatReport.attackerScore}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 font-mono-num text-[9.5px] text-slate-300">
                  <span>Kara: {combatReport.breakdown.attackerGround}</span>
                  <span>Füze: {combatReport.breakdown.attackerMissile}</span>
                  <span>SİHA: {combatReport.breakdown.attackerAirUav}</span>
                  <span>Komutan: +%{combatReport.breakdown.attackerCommanderBonusPct}</span>
                </div>
                <div className="mt-1 text-[9.5px] text-rose-300 font-mono-num">
                  Kayıp: -{combatReport.attackerLosses.infantry.toLocaleString('tr-TR')} Asker · -
                  {combatReport.attackerLosses.armor} Tank
                </div>
              </div>

              <div className="rounded-[5px] border border-rose-500/30 bg-[#0B111E]/95 p-2">
                <div className="flex justify-between font-bold text-rose-300">
                  <span>{combatReport.defenderCountryName} Savunması</span>
                  <span className="font-mono-num">Güç: {combatReport.defenderScore}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 font-mono-num text-[9.5px] text-slate-300">
                  <span>Garnizon: {combatReport.breakdown.defenderGround}</span>
                  <span>H.Sav: {combatReport.breakdown.defenderAirDefense}</span>
                  <span>Tahkimat: +%{combatReport.breakdown.defenderFortificationPct}</span>
                  {combatReport.breakdown.strikeDebuffPct > 0 && (
                    <span className="text-[#EAB308]">
                      Bombardıman: -%{combatReport.breakdown.strikeDebuffPct}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[9.5px] text-emerald-300 font-mono-num">
                  Düşman Kayıp: -{combatReport.defenderLosses.infantry.toLocaleString('tr-TR')} Asker · -
                  {combatReport.defenderLosses.armor} Tank
                </div>
              </div>
            </div>
          </div>
        )}

        {/* COMMANDER REINFORCEMENT DRAWER (Reserve Pool <-> Selected Commander) */}
        {selectedArmy && showReinforceDrawer && (
          <div
            data-testid="commander-reinforce-drawer"
            className="pointer-events-auto hoi-panel w-full max-w-[660px] rounded-[8px] border border-[#38BDF8]/45 p-2.5 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-600/30 pb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: selectedArmy.color }}
                />
                <span className="truncate text-xs font-extrabold text-white">
                  {selectedArmy.armyName} · {COMMANDER_RANK_META[selectedArmy.rank].shortTitle}{' '}
                  {selectedArmy.commanderName}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-300">
                  {selectedArmy.traitName} ({selectedArmy.traitBonusLabel})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenDefensePanel}
                  className="rounded-[4px] border border-[#EAB308]/50 bg-amber-950/70 px-2 py-0.5 text-[10px] font-bold text-[#FDE047] hover:bg-amber-900 cursor-pointer"
                >
                  + Yeni Kuvvet Üret
                </button>
                <button
                  type="button"
                  onClick={() => setShowReinforceDrawer(false)}
                  aria-label="Takviye çekmecesini kapat"
                  className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-600 bg-[#0B111E] text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {FORCE_CLASS_ORDER.map((forceId) => {
                const def = FORCE_CLASS_CATALOG[forceId];
                const armyQty = selectedArmy.forces[forceId] ?? 0;
                const reserveQty = store.reservePool[forceId] ?? 0;
                return (
                  <div
                    key={forceId}
                    className="rounded-[5px] border border-slate-700/60 bg-[#0B111E]/95 p-2 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="truncate text-[10.5px] font-bold"
                        style={{ color: def.accentColor }}
                      >
                        {def.shortName}
                      </span>
                      <span className="font-mono-num text-[9.5px] text-slate-400">
                        Yedek: <strong className="text-sky-300">{reserveQty.toLocaleString('tr-TR')}</strong>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span
                        data-testid={`army-force-${forceId}`}
                        className="font-mono-num text-xs font-extrabold text-white"
                      >
                        {armyQty.toLocaleString('tr-TR')}{' '}
                        <span className="text-[9px] font-normal text-slate-400">
                          {def.unitLabel}
                        </span>
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`army-remove-${forceId}`}
                          disabled={armyQty <= 0}
                          onClick={() => onTransferForce(selectedArmy.id, forceId, -1)}
                          title="Yedeğe çek"
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-slate-600 bg-slate-900 text-slate-200 hover:border-rose-400 disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`army-reinforce-${forceId}`}
                          disabled={reserveQty <= 0}
                          onClick={() => onTransferForce(selectedArmy.id, forceId, 1)}
                          title={`+${def.batchAmount} ${def.unitLabel} takviye et`}
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-[#38BDF8]/65 bg-sky-950 text-sky-200 hover:bg-sky-900 disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* FLOATING TACTICAL ORDER BAR ABOVE SELECTED COMMANDER */}
        {selectedArmy && (
          <div
            data-testid="tactical-order-bar"
            className="pointer-events-auto hoi-panel flex flex-col gap-1.5 rounded-[7px] border border-[#38BDF8]/50 px-2.5 py-2 text-slate-100 shadow-xl max-w-full"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Commander Color & Order Status Pill */}
              <div className="flex items-center gap-1.5 pr-1 border-r border-slate-700/70">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: selectedArmy.color }}
                />
                <span className="text-[11px] font-bold text-white">{selectedArmy.armyName}</span>
                {targetCountry ? (
                  <span className="flex items-center gap-1 rounded-[3px] border border-slate-600 bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-semibold text-sky-200">
                    <CountryFlag iso2={targetCountry.iso2} className="h-2.5 w-4 rounded-[1px]" />
                    <span>
                      {targetCountry.name} ({selectedArmy.assignedProvinceIds.length} İl · Tahkimat +%
                      {selectedArmy.fortification})
                    </span>
                  </span>
                ) : (
                  <span className="rounded-[3px] border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[9.5px] text-slate-400">
                    Merkez İhtiyat
                  </span>
                )}
              </div>

              {/* 1. DEPLOY TO BORDER (NÖBET & SAVUNMA HATTI) */}
              <button
                type="button"
                data-testid="order-deploy-border-btn"
                onClick={() =>
                  isDeployingThis
                    ? onCancelBorderDeployMode()
                    : onStartBorderDeployMode(selectedArmy.id)
                }
                className={`flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer ${
                  isDeployingThis
                    ? 'border-[#EAB308] bg-amber-900/85 text-white'
                    : 'border-[#38BDF8]/65 bg-sky-950/85 text-sky-100 hover:bg-sky-900'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>
                  {isDeployingThis ? 'Haritadan Komşu Ülke Seçin (İptal)' : 'Sınıra Konuşlan (Nöbet)'}
                </span>
              </button>

              {/* 2. LAUNCH OFFENSIVE (TAARRUZU BAŞLAT — WAR ONLY) */}
              {targetCountry && (
                isAtWarWithTarget ? (
                  <button
                    type="button"
                    data-testid="order-launch-offensive-btn"
                    onClick={() => onLaunchFrontlineOffensive(selectedArmy.id)}
                    className="flex items-center gap-1.5 rounded-[4px] border border-rose-400 bg-rose-700/90 px-2.5 py-1 text-[10.5px] font-extrabold text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Taarruzu Başlat ({targetCountry.name})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="order-peace-locked-btn"
                    onClick={() => onOpenDiplomacyForCountry(targetCountry.id)}
                    title="Barış halindeki ülkeye işgal yapılamaz. Savaş ilanı için diplomatik menüyü açın."
                    className="flex items-center gap-1.5 rounded-[4px] border border-amber-500/50 bg-amber-950/65 px-2.5 py-1 text-[10.5px] font-semibold text-amber-200 hover:bg-amber-900/80 cursor-pointer"
                  >
                    <Lock className="h-3 w-3" />
                    <span>Savaş İlanı Gerekli ({targetCountry.name})</span>
                  </button>
                )
              )}

              {/* 3. REMOTE WAR STRIKES (ACTIVE ONLY WHEN AT WAR WITH DEPLOYED TARGET) */}
              {targetCountry && isAtWarWithTarget && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="order-strike-air"
                    onClick={() => onLaunchFrontlineStrike(selectedArmy.id, 'airstrike')}
                    title="Hava Bombardımanı (SİHA/Jet · 55 Altın)"
                    className="flex items-center gap-1 rounded-[4px] border border-sky-400/55 bg-sky-950/80 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-900 cursor-pointer"
                  >
                    <Plane className="h-3 w-3" />
                    <span>Hava</span>
                  </button>
                  <button
                    type="button"
                    data-testid="order-strike-missile"
                    onClick={() => onLaunchFrontlineStrike(selectedArmy.id, 'ballistic_missile')}
                    title="Balistik Füze Saldırısı (75 Altın)"
                    className="flex items-center gap-1 rounded-[4px] border border-orange-400/55 bg-orange-950/80 px-2 py-1 text-[10px] font-bold text-orange-200 hover:bg-orange-900 cursor-pointer"
                  >
                    <Flame className="h-3 w-3" />
                    <span>Füze</span>
                  </button>
                  <button
                    type="button"
                    data-testid="order-strike-naval"
                    onClick={() => onLaunchFrontlineStrike(selectedArmy.id, 'naval_blockade')}
                    title="Deniz Ablukası (60 Altın)"
                    className="flex items-center gap-1 rounded-[4px] border border-cyan-400/55 bg-cyan-950/80 px-2 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-900 cursor-pointer"
                  >
                    <Anchor className="h-3 w-3" />
                    <span>Abluka</span>
                  </button>
                </div>
              )}

              {/* 4. REINFORCE FROM RESERVE POOL */}
              <button
                type="button"
                data-testid="order-reinforce-btn"
                onClick={() => setShowReinforceDrawer((prev) => !prev)}
                className={`flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold cursor-pointer ${
                  showReinforceDrawer
                    ? 'border-[#38BDF8] bg-sky-900/80 text-white'
                    : 'border-slate-600/60 bg-slate-900/90 text-slate-200 hover:border-[#38BDF8]'
                }`}
              >
                <Package className="h-3.5 w-3.5 text-[#EAB308]" />
                <span>Takviye</span>
                {showReinforceDrawer ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronUp className="h-3 w-3" />
                )}
              </button>

              {/* 5. RECALL TO RESERVE */}
              {targetCountry && (
                <button
                  type="button"
                  onClick={() => onRecallArmy(selectedArmy.id)}
                  title="Sınırdan merkeze çek"
                  className="flex items-center gap-1 rounded-[4px] border border-slate-600/60 bg-slate-900/90 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Geri Çek</span>
                </button>
              )}
            </div>

            {/* QUICK 1-TAP NEIGHBOR FRONTIER PICKER WHEN BORDER DEPLOY MODE IS ACTIVE */}
            {isDeployingThis && neighborCountries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 border-t border-slate-700/60 pt-1.5">
                <span className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-[#EAB308] mr-1">
                  <Crosshair className="h-3 w-3" />
                  Hızlı Sınır Seç veya Haritaya Tıkla:
                </span>
                {neighborCountries.map((nc) => (
                  <button
                    key={nc.id}
                    type="button"
                    data-testid={`quick-border-${nc.id}`}
                    onClick={() => onQuickDeployToNeighbor(selectedArmy.id, nc.id)}
                    className="flex items-center gap-1 rounded-[4px] border border-slate-600/60 bg-[#0B111E] px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
                  >
                    <CountryFlag iso2={nc.iso2} className="h-2.5 w-4 rounded-[1px]" />
                    <span>{nc.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* HOI4 HORIZONTAL BOTTOM COMMANDER PORTRAIT STRIP */}
        <div
          aria-label="HOI4 Komutan Portre Şeridi"
          data-testid="commander-bottom-bar"
          className="pointer-events-auto flex items-stretch gap-1.5 overflow-x-auto max-w-full px-1 py-0.5"
        >
          {store.armies.map((army) => {
            const isSelected = selectedArmyId === army.id;
            const rankMeta = COMMANDER_RANK_META[army.rank];
            const assignedCountry = army.targetCountryId ? countries[army.targetCountryId] : null;
            const isWar = Boolean(
              army.targetCountryId && relations[army.targetCountryId]?.status === 'war'
            );
            const power = computeInventoryCombatPower(army.forces, store.techLevels);

            return (
              <button
                key={army.id}
                type="button"
                data-testid={`commander-card-${army.id}`}
                onClick={() => {
                  if (isSelected) {
                    onSelectArmy(null);
                    setShowReinforceDrawer(false);
                  } else {
                    onSelectArmy(army.id);
                  }
                }}
                className={`group relative flex items-center gap-2 rounded-[7px] border bg-[#0B111E]/95 px-2 py-1.5 text-left transition-all cursor-pointer shrink-0 shadow-lg ${
                  isSelected
                    ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/60 -translate-y-0.5 bg-[#111C33]/98'
                    : 'border-slate-600/45 hover:border-slate-400/75'
                }`}
              >
                {/* Top Army Accent Stripe */}
                <span
                  className="absolute left-1.5 right-1.5 top-0 h-[2.5px] rounded-b-full"
                  style={{ backgroundColor: army.color }}
                />

                {/* Officer Portrait */}
                <CommanderPortrait
                  name={army.commanderName}
                  rank={army.rank}
                  accentColor={army.color}
                  className="h-[58px] w-[48px]"
                />

                {/* Army & Force Telemetry */}
                <div className="min-w-[138px] max-w-[168px] leading-tight space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-display text-[11px] font-bold text-white">
                      {army.armyName}
                    </span>
                    <span className="font-mono-num text-[9px] font-bold text-[#EAB308]">
                      G:{power}
                    </span>
                  </div>

                  <div className="truncate text-[9.5px] text-slate-300">
                    <span className="font-semibold text-[#38BDF8]">{rankMeta.shortTitle}</span>{' '}
                    {army.commanderName}
                  </div>

                  <div className="truncate font-mono-num text-[10px] font-bold text-slate-100">
                    {formatArmyBriefSummary(army.forces)}
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span className="truncate text-[9px] text-emerald-300">
                      {army.traitBonusLabel}
                    </span>
                    {assignedCountry ? (
                      <span
                        className={`shrink-0 rounded-[3px] px-1 py-0.5 text-[8.5px] font-bold ${
                          isWar
                            ? 'bg-rose-950/90 text-rose-300 border border-rose-500/40'
                            : 'bg-sky-950/90 text-sky-200 border border-sky-500/35'
                        }`}
                      >
                        {isWar ? 'SAVAŞ' : 'NÖBET'}: {assignedCountry.code}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-[3px] bg-slate-800/90 px-1 py-0.5 text-[8.5px] font-semibold text-slate-400">
                        YEDEK
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {/* RIGHT SIDE: "YENİ ORDU KUR (+)" BUTTON */}
          <button
            type="button"
            data-testid="recruit-new-army-btn"
            onClick={onRecruitNewArmy}
            disabled={store.armies.length >= 6}
            className="flex flex-col items-center justify-center gap-1 rounded-[7px] border border-dashed border-[#EAB308]/60 bg-[#0B111E]/92 px-3 py-1.5 text-center text-[#FDE047] hover:border-[#EAB308] hover:bg-amber-950/50 disabled:opacity-35 cursor-pointer shrink-0 min-w-[96px]"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#EAB308]/55 bg-amber-950/75">
              <Plus className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold leading-tight">Yeni Ordu Kur</span>
            <span className="font-mono-num text-[8.5px] text-slate-400">90 Altın</span>
          </button>
        </div>
      </div>
    );
  }
);

CommanderBottomBar.displayName = 'CommanderBottomBar';
