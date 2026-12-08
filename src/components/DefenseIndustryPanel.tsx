import React from 'react';
import {
  Anchor,
  Compass,
  Flame,
  Navigation,
  Plane,
  Shield,
  Ship,
  Swords,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { getDefenseEmblem, getStateCoatOfArms } from '../game/emblemRegistry';
import {
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  computeArmyDisplayStrength,
  computeArmyPower,
  formatExactNumber,
  formatStrengthCompact,
} from '../game/warfareEngine';
import { OfficialEmblem } from './OfficialEmblem';
import type { CountryData, MilitaryExpedition, WarUnitClassId, WarfareState } from '../types/game';

interface DefenseIndustryPanelProps {
  player: CountryData;
  warfare: WarfareState;
  countries: Record<string, CountryData>;
  onProduceUnit: (unitClass: WarUnitClassId, batches: number) => void;
  onOpenExpedition: (expeditionId: string) => void;
  onClose: () => void;
}

function getWarUnitIcon(id: WarUnitClassId): React.ElementType {
  switch (id) {
    case 'infantry':
      return Users;
    case 'artillery':
      return Flame;
    case 'apc':
      return Truck;
    case 'tanks':
      return Shield;
    case 'helicopters':
      return Navigation;
    case 'bombers':
      return Plane;
    case 'submarines':
      return Compass;
    case 'warships':
      return Ship;
  }
}

export const DefenseIndustryPanel: React.FC<DefenseIndustryPanelProps> = React.memo(
  ({ player, warfare, countries, onProduceUnit, onOpenExpedition, onClose }) => {
    const readyStrength = computeArmyDisplayStrength(warfare.playerArsenal);
    const readyPower = computeArmyPower(warfare.playerArsenal);

    const activeExpeditions: MilitaryExpedition[] = warfare.expeditions;

    return (
      <aside
        aria-label="Ordu Envanteri ve Savunma Sanayii Paneli"
        data-testid="defense-industry-panel"
        className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[560px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
      >
        {/* TOP HEADER */}
        <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <OfficialEmblem spec={getDefenseEmblem(player)} size={38} shape="circle" />
              <OfficialEmblem
                spec={getStateCoatOfArms(player)}
                size={26}
                shape="circle"
                showShortCode={false}
              />
            </div>
            <div className="min-w-0 leading-tight">
              <h2 className="truncate font-display text-xs font-bold tracking-[0.12em] uppercase text-white">
                ORDU ENVANTERİ &amp; SAVUNMA SANAYİİ
              </h2>
              <p className="truncate text-[10px] text-slate-400">
                {player.name} · 8 Kuvvet Sınıfı · Hazır Kuvvet:{' '}
                <span className="font-mono-num font-bold text-[#38BDF8]">
                  {formatStrengthCompact(readyStrength)}
                </span>{' '}
                (Güç {formatExactNumber(readyPower)})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Savunma sanayii panelini kapat"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* RESOURCE SUMMARY STRIP */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-slate-600/30 bg-[#0B111E]/95 px-3 py-2">
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">Hazine</div>
            <div className="font-mono-num text-xs font-bold text-[#EAB308]">
              {formatExactNumber(Math.round(player.treasury))} Altın
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">İnsan Gücü</div>
            <div className="font-mono-num text-xs font-bold text-sky-300">
              {formatStrengthCompact(player.manpower)}
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">Hazır Ordu</div>
            <div
              data-testid="arsenal-total-strength"
              className="font-mono-num text-xs font-bold text-white"
            >
              {formatStrengthCompact(readyStrength)}
            </div>
          </div>
          <div className="aoh-metric-well rounded-[4px] px-2 py-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-400">Aktif Sefer</div>
            <div className="font-mono-num text-xs font-bold text-emerald-300">
              {activeExpeditions.length} Harekat
            </div>
          </div>
        </div>

        {/* 8 MODERN AGE 2 UNIT CLASSES */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-2">
          <div className="rounded-[5px] border border-[#38BDF8]/30 bg-sky-950/30 px-2.5 py-1.5 text-[10.5px] text-sky-200">
            Üretilen 8 sınıf birlik doğrudan ulusal envantere eklenir. Haritada herhangi bir ülkeye
            tıklayıp <strong className="text-white">&quot;Ülkeye Saldır&quot;</strong> dediğinizde bu
            envanterden dilediğiniz kadar kuvveti sefere çıkarabilirsiniz.
          </div>

          {/* ACTIVE EXPEDITIONS QUICK SUMMARY */}
          {activeExpeditions.length > 0 && (
            <div className="rounded-[6px] border border-amber-500/40 bg-amber-950/25 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-amber-200">
                <Swords className="h-3.5 w-3.5 text-amber-400" />
                <span>Aktif Seferler &amp; Geri Dönen Birlikler</span>
              </div>
              <div className="space-y-1">
                {activeExpeditions.map((exp) => {
                  const targetName = countries[exp.targetCountryId]?.name ?? exp.targetCountryId;
                  const str = computeArmyDisplayStrength(exp.forces);
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        onOpenExpedition(exp.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-[4px] border border-slate-700/80 bg-[#0B111E] px-2.5 py-1.5 text-left text-[11px] hover:border-[#38BDF8] cursor-pointer"
                    >
                      <span className="font-semibold text-white">
                        {exp.status === 'returning'
                          ? `Geri Dönen Birlikler (${targetName})`
                          : exp.status === 'awaiting_battle'
                            ? `Savaş Hazır — ${targetName}`
                            : `Askeri İşgal — ${targetName}`}
                      </span>
                      <span className="font-mono-num text-[10.5px] font-bold text-sky-300">
                        {formatStrengthCompact(str)} ·{' '}
                        {exp.status === 'awaiting_battle' ? 'Şimdi Gir!' : `${exp.daysRemaining} gün`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {WAR_UNIT_ORDER.map((unitId) => {
            const def = WAR_UNIT_CATALOG[unitId];
            const Icon = getWarUnitIcon(unitId);
            const count = warfare.playerArsenal[unitId] ?? 0;

            const canProduce1 =
              player.treasury >= def.costGold && player.manpower >= def.costManpower;
            const canProduce5 =
              player.treasury >= def.costGold * 5 && player.manpower >= def.costManpower * 5;

            return (
              <div
                key={unitId}
                data-testid={`war-unit-card-${unitId}`}
                className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border"
                      style={{
                        borderColor: `${def.accentColor}66`,
                        backgroundColor: `${def.accentColor}16`,
                        color: def.accentColor,
                      }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-extrabold text-white">{def.name}</h3>
                        <span className="font-mono-num text-[10px] text-slate-400">
                          Menzil {def.attackRange} · Hız {def.moveRange}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-slate-400">
                        Güç Katsayısı x{def.powerPerUnit} ·{' '}
                        {def.category === 'naval'
                          ? 'Deniz Kuvveti'
                          : def.category === 'air'
                            ? 'Hava Kuvveti'
                            : 'Kara Kuvveti'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">
                      Envanter
                    </div>
                    <div
                      data-testid={`war-unit-count-${unitId}`}
                      className="font-mono-num text-sm font-extrabold text-[#38BDF8]"
                    >
                      {formatExactNumber(count)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`produce-1-${unitId}`}
                    disabled={!canProduce1}
                    onClick={() => onProduceUnit(unitId, 1)}
                    className="flex flex-1 min-h-[36px] items-center justify-between gap-1 rounded-[4px] border border-[#38BDF8]/65 bg-sky-950/80 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-900 disabled:opacity-40 cursor-pointer"
                  >
                    <span>
                      +{formatExactNumber(def.batchSize)} {def.shortName}
                    </span>
                    <span className="font-mono-num text-[10px] text-[#EAB308]">
                      {def.costGold}A · {formatStrengthCompact(def.costManpower)} İG
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid={`produce-5-${unitId}`}
                    disabled={!canProduce5}
                    onClick={() => onProduceUnit(unitId, 5)}
                    className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[4px] border border-emerald-500/55 bg-emerald-950/75 px-3 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900 disabled:opacity-40 cursor-pointer"
                  >
                    <span>x5</span>
                    <span className="font-mono-num text-[10px] text-[#EAB308]">
                      {def.costGold * 5}A
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400">
            <Anchor className="h-3.5 w-3.5 text-slate-500" />
            <span>
              Denizaltılar ve Savaş Gemileri taktik muharebede kıyı şeridinden uzun menzilli ateş
              desteği sağlar.
            </span>
          </div>
        </div>
      </aside>
    );
  }
);

DefenseIndustryPanel.displayName = 'DefenseIndustryPanel';
