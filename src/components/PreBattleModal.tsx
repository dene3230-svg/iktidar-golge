import React from 'react';
import { FastForward, RotateCcw, Swords, X } from 'lucide-react';
import {
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  computeArmyDisplayStrength,
  computeArmyPower,
  formatExactNumber,
  formatStrengthCompact,
} from '../game/warfareEngine';
import { CountryFlag } from './CountryFlag';
import type { CountryData, MilitaryExpedition, WarArmyCounts } from '../types/game';

interface PreBattleModalProps {
  expedition: MilitaryExpedition;
  playerCountry: CountryData;
  targetCountry: CountryData;
  enemyArsenal: WarArmyCounts;
  onStartManualBattle: () => void;
  onAutoResolve: () => void;
  onRetreat: () => void;
  onClose: () => void;
}

export const PreBattleModal: React.FC<PreBattleModalProps> = ({
  expedition,
  playerCountry,
  targetCountry,
  enemyArsenal,
  onStartManualBattle,
  onAutoResolve,
  onRetreat,
  onClose,
}) => {
  const playerStrength = computeArmyDisplayStrength(expedition.forces);
  const enemyStrength = computeArmyDisplayStrength(enemyArsenal);
  const playerPower = computeArmyPower(expedition.forces);
  const enemyPower = computeArmyPower(enemyArsenal);
  const totalPower = Math.max(1, playerPower + enemyPower);
  const playerPct = Math.max(5, Math.min(95, Math.round((playerPower / totalPower) * 100)));

  return (
    <div
      data-testid="pre-battle-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${playerCountry.name} VS ${targetCountry.name} Savaş Öncesi Karşılaşma`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-xs"
    >
      <div className="hoi-panel flex max-h-[92vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[8px] border border-amber-500/45 bg-[#0D1526] text-slate-100 shadow-2xl">
        {/* TOP HEADER */}
        <div className="warroom-topbar flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-[#EAB308]" />
            <div>
              <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
                SAVAŞ ÖNCESİ KARŞILAŞMA
              </h2>
              <p className="text-[11px] text-slate-400">
                Birlikleriniz hedef bölgeye ulaştı — muharebe düzenini seçin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Karşılaşma penceresini gizle"
            className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-slate-500/35 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* VS BANNER */}
        <div className="border-b border-slate-700/70 bg-[#09111E] px-5 py-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Player Side */}
            <div className="flex items-center gap-3 min-w-0">
              <CountryFlag
                iso2={playerCountry.iso2}
                title={playerCountry.name}
                className="h-[44px] w-[68px] shrink-0 rounded-[4px] border border-[#38BDF8]/60 shadow"
              />
              <div className="min-w-0">
                <div className="truncate font-display text-base sm:text-lg font-extrabold text-white">
                  {playerCountry.name}
                </div>
                <div className="font-mono-num text-sm font-extrabold text-[#38BDF8]">
                  {formatStrengthCompact(playerStrength)} Kuvvet
                </div>
              </div>
            </div>

            {/* Center VS */}
            <div className="flex h-11 w-11 items-center justify-center rounded-[6px] border border-amber-500/60 bg-amber-950/75 font-display text-base font-black text-[#FDE047]">
              VS
            </div>

            {/* Enemy Side */}
            <div className="flex items-center justify-end gap-3 min-w-0 text-right">
              <div className="min-w-0">
                <div className="truncate font-display text-base sm:text-lg font-extrabold text-white">
                  {targetCountry.name}
                </div>
                <div className="font-mono-num text-sm font-extrabold text-rose-400">
                  {formatStrengthCompact(enemyStrength)} Kuvvet
                </div>
              </div>
              <CountryFlag
                iso2={targetCountry.iso2}
                title={targetCountry.name}
                className="h-[44px] w-[68px] shrink-0 rounded-[4px] border border-rose-500/60 shadow"
              />
            </div>
          </div>

          {/* Power Balance Strip */}
          <div className="mt-3.5 space-y-1">
            <div className="relative h-2.5 w-full overflow-hidden rounded-[3px] bg-rose-600/85">
              <div
                className="h-full bg-[#38BDF8] transition-all"
                style={{ width: `${playerPct}%` }}
              />
              <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/75" />
            </div>
            <div className="flex justify-between font-mono-num text-[10px] text-slate-400">
              <span className="text-sky-300 font-bold">Saldırı Gücü: {formatExactNumber(playerPower)} (%{playerPct})</span>
              <span className="text-rose-300 font-bold">Savunma Gücü: {formatExactNumber(enemyPower)} (%{100 - playerPct})</span>
            </div>
          </div>
        </div>

        {/* 8-UNIT SIDE-BY-SIDE BREAKDOWN TABLE */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4">
          <div className="overflow-hidden rounded-[6px] border border-slate-700/70 bg-[#0B111E]">
            <div className="grid grid-cols-[1fr_1.4fr_1fr] border-b border-slate-700/70 bg-slate-900/90 px-3 py-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              <div className="text-left text-sky-300">{playerCountry.name}</div>
              <div className="text-center">Birim Sınıfı</div>
              <div className="text-right text-rose-300">{targetCountry.name}</div>
            </div>

            <div className="divide-y divide-slate-800/80">
              {WAR_UNIT_ORDER.map((uid) => {
                const def = WAR_UNIT_CATALOG[uid];
                const ours = expedition.forces[uid] ?? 0;
                const theirs = enemyArsenal[uid] ?? 0;
                return (
                  <div
                    key={uid}
                    className="grid grid-cols-[1fr_1.4fr_1fr] items-center px-3 py-2 text-xs"
                  >
                    <div
                      className={`font-mono-num font-bold ${
                        ours >= theirs && ours > 0 ? 'text-sky-300' : 'text-slate-200'
                      }`}
                    >
                      {formatExactNumber(ours)}
                    </div>
                    <div className="text-center font-semibold text-slate-300">{def.name}</div>
                    <div
                      className={`text-right font-mono-num font-bold ${
                        theirs > ours ? 'text-rose-300' : 'text-slate-200'
                      }`}
                    >
                      {formatExactNumber(theirs)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 PRIMARY MODERN AGE 2 ACTION BUTTONS */}
        <div className="grid grid-cols-1 gap-2 border-t border-slate-700/70 bg-[#09111E] p-4 sm:grid-cols-3">
          <button
            type="button"
            data-testid="prebattle-start-btn"
            onClick={onStartManualBattle}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[6px] border border-rose-400/80 bg-rose-700 px-3 text-sm font-extrabold text-white shadow hover:bg-rose-600 cursor-pointer transition-colors"
          >
            <Swords className="h-4.5 w-4.5" />
            <span>Savaş Başlat</span>
          </button>

          <button
            type="button"
            data-testid="prebattle-auto-btn"
            onClick={onAutoResolve}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[6px] border border-[#38BDF8]/65 bg-sky-900/80 px-3 text-sm font-extrabold text-sky-100 hover:bg-sky-800 cursor-pointer transition-colors"
          >
            <FastForward className="h-4.5 w-4.5 text-[#38BDF8]" />
            <span>Otomatik Sonuç</span>
          </button>

          <button
            type="button"
            data-testid="prebattle-retreat-btn"
            onClick={onRetreat}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[6px] border border-slate-600/70 bg-slate-900 px-3 text-sm font-bold text-slate-300 hover:border-amber-400 hover:text-amber-200 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Geri Çekil</span>
          </button>
        </div>
      </div>
    </div>
  );
};
