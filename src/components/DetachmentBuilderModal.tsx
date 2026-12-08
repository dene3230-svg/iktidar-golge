import React, { useMemo, useState } from 'react';
import { Minus, Plus, RefreshCw, Swords, X } from 'lucide-react';
import {
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  adjustDetachmentUnitCount,
  computeArmyDisplayStrength,
  computeArmyPower,
  formatExactNumber,
  formatStrengthCompact,
  splitForcesIntoDetachments,
} from '../game/warfareEngine';
import { CountryFlag } from './CountryFlag';
import type { CountryData, WarArmyCounts, WarUnitClassId } from '../types/game';

interface DetachmentBuilderModalProps {
  playerCountry: CountryData;
  targetCountry: CountryData;
  totalForces: WarArmyCounts;
  onStartTacticalBattle: (detachments: [WarArmyCounts, WarArmyCounts, WarArmyCounts]) => void;
  onBack: () => void;
}

const DETACHMENT_TITLES: [string, string, string] = [
  '1. Müfreze',
  '2. Müfreze',
  '3. Müfreze',
];

const DETACHMENT_ROLES: [string, string, string] = [
  'Kuzey Kanadı / Taarruz',
  'Merkez Ana Hat',
  'Güney / Kıyı & Destek',
];

export const DetachmentBuilderModal: React.FC<DetachmentBuilderModalProps> = ({
  playerCountry,
  targetCountry,
  totalForces,
  onStartTacticalBattle,
  onBack,
}) => {
  const [detachments, setDetachments] = useState<[WarArmyCounts, WarArmyCounts, WarArmyCounts]>(
    () => splitForcesIntoDetachments(totalForces)
  );

  const detSummaries = useMemo(
    () =>
      detachments.map((d) => ({
        strength: computeArmyDisplayStrength(d),
        power: computeArmyPower(d),
      })),
    [detachments]
  );

  const activeDetachmentCount = detSummaries.filter((s) => s.power > 0).length;

  const handleSetCount = (detIndex: 0 | 1 | 2, unitId: WarUnitClassId, nextVal: number) => {
    setDetachments((prev) => adjustDetachmentUnitCount(prev, totalForces, detIndex, unitId, nextVal));
  };

  const handleNudge = (detIndex: 0 | 1 | 2, unitId: WarUnitClassId, direction: 1 | -1) => {
    const step = unitId === 'infantry' ? 500 : Math.max(1, Math.round((totalForces[unitId] ?? 0) / 12));
    const current = detachments[detIndex][unitId] ?? 0;
    handleSetCount(detIndex, unitId, current + direction * step);
  };

  return (
    <div
      data-testid="detachment-builder-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Müfreze Oluşturma Ekranı"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/84 p-3 backdrop-blur-xs"
    >
      <div className="hoi-panel flex max-h-[94vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[8px] border border-[#38BDF8]/45 bg-[#0D1526] text-slate-100 shadow-2xl">
        {/* TOP HEADER */}
        <div className="warroom-topbar flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <CountryFlag
              iso2={playerCountry.iso2}
              title={playerCountry.name}
              className="h-[28px] w-[42px] shrink-0 rounded-[3px] border border-slate-400/40"
            />
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
                MÜFREZE OLUŞTURMA (1. / 2. / 3. MÜFREZE)
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                Kuvvetleriniz 3 taktik müfrezeye otomatik bölündü · {targetCountry.name} cephesi
                öncesi dağılımı düzenleyebilirsiniz.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="detachment-reset-even-btn"
              onClick={() => setDetachments(splitForcesIntoDetachments(totalForces))}
              className="flex h-8 items-center gap-1.5 rounded-[4px] border border-slate-600/60 bg-[#0B111E] px-2.5 text-[11px] font-bold text-sky-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Eşit Dağıt</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              aria-label="Geri dön"
              className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-slate-500/35 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3 DETACHMENT COLUMNS */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto custom-scroll p-4 md:grid-cols-3">
          {([0, 1, 2] as const).map((detIdx) => {
            const detForces = detachments[detIdx];
            const summary = detSummaries[detIdx];
            return (
              <section
                key={detIdx}
                data-testid={`detachment-column-${detIdx + 1}`}
                className="flex flex-col overflow-hidden rounded-[6px] border border-slate-600/45 bg-[#0B111E]"
              >
                <div className="border-b border-slate-700/70 bg-slate-900/85 px-3 py-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-extrabold text-white">
                      {DETACHMENT_TITLES[detIdx]}
                    </h3>
                    <span className="font-mono-num text-xs font-extrabold text-[#38BDF8]">
                      {formatStrengthCompact(summary.strength)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5 text-[10px] text-slate-400">
                    <span>{DETACHMENT_ROLES[detIdx]}</span>
                    <span className="font-mono-num text-emerald-300">
                      Güç {formatExactNumber(summary.power)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-800/80 p-2">
                  {WAR_UNIT_ORDER.map((uid) => {
                    const def = WAR_UNIT_CATALOG[uid];
                    const totalAvail = totalForces[uid] ?? 0;
                    const count = detForces[uid] ?? 0;
                    return (
                      <div
                        key={uid}
                        className="flex items-center justify-between gap-2 py-1.5 text-[11px]"
                      >
                        <span className="truncate font-semibold text-slate-300">
                          {def.shortName}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={count <= 0}
                            onClick={() => handleNudge(detIdx, uid, -1)}
                            aria-label={`${DETACHMENT_TITLES[detIdx]} ${def.shortName} azalt`}
                            className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#38BDF8] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>

                          <input
                            type="number"
                            min={0}
                            max={totalAvail}
                            value={count}
                            disabled={totalAvail === 0}
                            data-testid={`det-${detIdx + 1}-input-${uid}`}
                            aria-label={`${DETACHMENT_TITLES[detIdx]} ${def.shortName} adedi`}
                            onChange={(e) =>
                              handleSetCount(detIdx, uid, parseInt(e.target.value, 10) || 0)
                            }
                            className="w-[68px] rounded-[3px] border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-right font-mono-num text-[11px] font-bold text-white focus:border-[#38BDF8] focus:outline-none disabled:opacity-40"
                          />

                          <button
                            type="button"
                            disabled={totalAvail === 0 || count >= totalAvail}
                            onClick={() => handleNudge(detIdx, uid, 1)}
                            aria-label={`${DETACHMENT_TITLES[detIdx]} ${def.shortName} artır`}
                            className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#38BDF8] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* BOTTOM-CENTER PRIMARY LAUNCH BUTTON */}
        <div className="flex items-center justify-center gap-3 border-t border-slate-700/70 bg-[#09111E] px-4 py-3.5">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[46px] items-center justify-center rounded-[6px] border border-slate-600/70 bg-slate-900 px-5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            Geri
          </button>

          <button
            type="button"
            data-testid="detachment-launch-battle-btn"
            disabled={activeDetachmentCount === 0}
            onClick={() => onStartTacticalBattle(detachments)}
            className="flex min-h-[46px] min-w-[260px] items-center justify-center gap-2 rounded-[6px] border border-rose-400/85 bg-rose-700 px-8 text-sm font-extrabold tracking-wide text-white shadow-lg hover:bg-rose-600 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Swords className="h-4.5 w-4.5" />
            <span>Savaş Başlat ({activeDetachmentCount} Müfreze)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
