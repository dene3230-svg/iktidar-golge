import React from 'react';
import { Award, MapPin, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  computeArmyDisplayStrength,
  formatExactNumber,
  formatStrengthCompact,
} from '../game/warfareEngine';
import { CountryFlag } from './CountryFlag';
import type { BattleResultReport, CountryData } from '../types/game';

interface BattleResultModalProps {
  report: BattleResultReport;
  attackerCountry: CountryData;
  defenderCountry: CountryData;
  onClose: () => void;
}

export const BattleResultModal: React.FC<BattleResultModalProps> = ({
  report,
  attackerCountry,
  defenderCountry,
  onClose,
}) => {
  const isVictory = report.victory;
  const survivingStrength = computeArmyDisplayStrength(report.attackerSurvivors);

  return (
    <div
      data-testid="battle-result-modal"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Savaşta Zafer Raporu' : 'Savaşta Yenilgi Raporu'}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/86 p-3 backdrop-blur-xs"
    >
      <div
        className={`hoi-panel flex max-h-[94vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[8px] border bg-[#0D1526] text-slate-100 shadow-2xl ${
          isVictory ? 'border-emerald-400/70' : 'border-rose-500/70'
        }`}
      >
        {/* TOP OUTCOME BANNER */}
        <div
          className={`flex flex-col items-center gap-2 border-b px-5 py-5 text-center ${
            isVictory
              ? 'border-emerald-500/40 bg-gradient-to-b from-emerald-950/85 to-[#0D1526]'
              : 'border-rose-500/40 bg-gradient-to-b from-rose-950/85 to-[#0D1526]'
          }`}
        >
          <div className="flex items-center gap-4">
            <CountryFlag
              iso2={attackerCountry.iso2}
              title={attackerCountry.name}
              className="h-[36px] w-[56px] rounded-[4px] border border-slate-300/40 shadow"
            />
            {isVictory ? (
              <Award className="h-9 w-9 text-[#EAB308]" />
            ) : (
              <ShieldAlert className="h-9 w-9 text-rose-400" />
            )}
            <CountryFlag
              iso2={defenderCountry.iso2}
              title={defenderCountry.name}
              className="h-[36px] w-[56px] rounded-[4px] border border-slate-300/40 shadow"
            />
          </div>

          <h2
            data-testid="battle-result-heading"
            className={`font-display text-2xl sm:text-3xl font-black tracking-wider uppercase ${
              isVictory ? 'text-emerald-300' : 'text-rose-400'
            }`}
          >
            {isVictory ? 'SAVAŞTA ZAFER' : 'SAVAŞTA YENİLGİ'}
          </h2>

          <p className="max-w-xl text-xs sm:text-sm text-slate-300">{report.summary}</p>

          {/* Annexation & Returning Troops Info Strip */}
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
            {isVictory && report.conqueredCount > 0 && (
              <span className="flex items-center gap-1.5 rounded-[4px] border border-emerald-400/50 bg-emerald-950/80 px-2.5 py-1 text-emerald-200">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                {report.conqueredCount} Bölge Haritada Sınırlarınıza Katıldı
              </span>
            )}
            {survivingStrength > 0 && (
              <span
                data-testid="battle-result-returning-info"
                className="flex items-center gap-1.5 rounded-[4px] border border-[#38BDF8]/50 bg-sky-950/80 px-2.5 py-1 text-sky-200"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#38BDF8]" />
                Geri Dönen Birlikler: {formatStrengthCompact(survivingStrength)} ·{' '}
                {report.returnDays} gün içinde ana orduya katılacak
              </span>
            )}
          </div>
        </div>

        {/* 8-UNIT LOSSES COMPARISON TABLE */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4">
          <div className="overflow-hidden rounded-[6px] border border-slate-700/75 bg-[#0B111E]">
            <div className="grid grid-cols-[1.1fr_1.3fr_1.1fr] border-b border-slate-700/70 bg-slate-900/90 px-3.5 py-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              <div className="text-left text-sky-300">{attackerCountry.name} (Başlangıç / Kayıp)</div>
              <div className="text-center">Birim Sınıfı</div>
              <div className="text-right text-rose-300">
                {defenderCountry.name} (Başlangıç / Kayıp)
              </div>
            </div>

            <div className="divide-y divide-slate-800/80">
              {WAR_UNIT_ORDER.map((uid) => {
                const def = WAR_UNIT_CATALOG[uid];
                const atkInit = report.attackerInitial[uid] ?? 0;
                const atkLoss = report.attackerLosses[uid] ?? 0;
                const defInit = report.defenderInitial[uid] ?? 0;
                const defLoss = report.defenderLosses[uid] ?? 0;

                return (
                  <div
                    key={uid}
                    data-testid={`result-row-${uid}`}
                    className="grid grid-cols-[1.1fr_1.3fr_1.1fr] items-center px-3.5 py-2 text-xs"
                  >
                    <div className="font-mono-num">
                      <span className="font-bold text-slate-100">{formatExactNumber(atkInit)}</span>
                      {atkLoss > 0 && (
                        <span className="ml-2 font-bold text-rose-400">
                          -{formatExactNumber(atkLoss)}
                        </span>
                      )}
                    </div>

                    <div className="text-center font-semibold text-slate-300">{def.name}</div>

                    <div className="text-right font-mono-num">
                      <span className="font-bold text-slate-100">{formatExactNumber(defInit)}</span>
                      {defLoss > 0 && (
                        <span className="ml-2 font-bold text-rose-400">
                          -{formatExactNumber(defLoss)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* FOOTER CTA */}
        <div className="flex items-center justify-center border-t border-slate-700/70 bg-[#09111E] px-4 py-3.5">
          <button
            type="button"
            data-testid="battle-result-close-btn"
            onClick={onClose}
            className="flex min-h-[46px] min-w-[240px] items-center justify-center gap-2 rounded-[6px] border border-[#38BDF8]/75 bg-sky-700 px-8 text-sm font-extrabold text-white shadow-lg hover:bg-sky-600 cursor-pointer transition-colors"
          >
            <span>Haritaya Dön</span>
          </button>
        </div>
      </div>
    </div>
  );
};
