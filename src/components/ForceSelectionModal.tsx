import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Coins,
  Compass,
  Flame,
  Navigation,
  Package,
  Plane,
  Shield,
  Ship,
  Swords,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  computeArmyDisplayStrength,
  createEmptyArmyCounts,
  estimateExpeditionPlan,
  formatExactNumber,
  formatStrengthCompact,
  getEnemyArsenal,
} from '../game/warfareEngine';
import { CountryFlag } from './CountryFlag';
import type { CampaignState, CountryData, WarArmyCounts, WarUnitClassId } from '../types/game';

interface ForceSelectionModalProps {
  campaign: CampaignState;
  playerCountry: CountryData;
  targetCountry: CountryData;
  targetProvinceId: string | null;
  onLaunchExpedition: (forces: WarArmyCounts, ignoreUnPenalty: boolean) => void;
  onClose: () => void;
}

function getUnitIcon(id: WarUnitClassId): React.ElementType {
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

function buildPresetForces(arsenal: WarArmyCounts, ratio: number): WarArmyCounts {
  const out = createEmptyArmyCounts();
  for (const id of WAR_UNIT_ORDER) {
    out[id] = Math.round((arsenal[id] ?? 0) * ratio);
  }
  return out;
}

export const ForceSelectionModal: React.FC<ForceSelectionModalProps> = ({
  campaign,
  playerCountry,
  targetCountry,
  targetProvinceId,
  onLaunchExpedition,
  onClose,
}) => {
  const arsenal = campaign.warfare.playerArsenal;

  // Start pre-filled at 60% of player's ready arsenal so player sees an immediate balanced battle forecast
  const [selected, setSelected] = useState<WarArmyCounts>(() => buildPresetForces(arsenal, 0.6));
  const [showUnConfirm, setShowUnConfirm] = useState(false);

  const enemyArsenal = useMemo(
    () => getEnemyArsenal(campaign, targetCountry.id),
    [campaign, targetCountry.id]
  );

  const plan = useMemo(
    () => estimateExpeditionPlan(campaign, targetCountry.id, selected),
    [campaign, targetCountry.id, selected]
  );

  const ourDisplayStrength = useMemo(() => computeArmyDisplayStrength(selected), [selected]);
  const enemyDisplayStrength = useMemo(
    () => computeArmyDisplayStrength(enemyArsenal),
    [enemyArsenal]
  );
  const ourPower = plan.playerPower;
  const enemyPower = plan.enemyPower;
  const totalPower = Math.max(1, ourPower + enemyPower);
  const ourBarPct = Math.max(4, Math.min(96, Math.round((ourPower / totalPower) * 100)));

  const hasEnoughGold = playerCountry.treasury >= plan.costGold;
  const hasSelectedUnits = ourPower > 0;
  const canSubmit = hasSelectedUnits && hasEnoughGold;

  const targetProvinceName = targetProvinceId
    ? campaign.cities[targetProvinceId]?.name ?? null
    : null;

  const updateUnitValue = (unitId: WarUnitClassId, rawVal: number) => {
    const maxVal = arsenal[unitId] ?? 0;
    const clamped = Math.max(0, Math.min(maxVal, Math.floor(Number.isFinite(rawVal) ? rawVal : 0)));
    setSelected((prev) => ({ ...prev, [unitId]: clamped }));
  };

  const handlePrimaryAttackClick = () => {
    if (!canSubmit) return;
    if (!plan.hasUnResolution && !showUnConfirm) {
      setShowUnConfirm(true);
      return;
    }
    onLaunchExpedition(selected, true);
  };

  return (
    <div
      data-testid="force-selection-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${targetCountry.name} Sefer ve Kuvvet Seçim Ekranı`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs"
    >
      <div className="hoi-panel flex max-h-[92vh] w-full max-w-[960px] flex-col overflow-hidden rounded-[8px] border border-slate-500/40 bg-[#0D1526] text-slate-100 shadow-2xl">
        {/* TOP HEADER */}
        <div className="warroom-topbar flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Swords className="h-5 w-5 shrink-0 text-rose-400" />
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
                SEFER VE KUVVET SEÇİM EKRANI
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                {playerCountry.name} → {targetCountry.name}
                {targetProvinceName ? ` (${targetProvinceName} Cephesi)` : ' Genel Harekatı'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kuvvet seçim ekranını kapat"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/35 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* MAIN TWO-COLUMN BODY */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto custom-scroll p-4 lg:grid-cols-[1.25fr_0.95fr]">
          {/* LEFT COLUMN: 8 UNIT CLASS SLIDERS & NUMERIC INPUTS */}
          <section className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Seferber Edilecek Kuvvetler (8 Sınıf)
              </h3>
              <div className="flex items-center gap-1">
                {[
                  { label: '%25', ratio: 0.25 },
                  { label: '%50', ratio: 0.5 },
                  { label: '%100', ratio: 1.0 },
                  { label: 'Sıfırla', ratio: 0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    data-testid={`force-preset-${preset.label.replace('%', '')}`}
                    onClick={() => setSelected(buildPresetForces(arsenal, preset.ratio))}
                    className="rounded-[4px] border border-slate-600/50 bg-[#0B111E] px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-[#38BDF8] hover:text-white cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {WAR_UNIT_ORDER.map((unitId) => {
                const def = WAR_UNIT_CATALOG[unitId];
                const Icon = getUnitIcon(unitId);
                const maxAvail = arsenal[unitId] ?? 0;
                const currentVal = selected[unitId] ?? 0;
                const pct = maxAvail > 0 ? Math.round((currentVal / maxAvail) * 100) : 0;

                return (
                  <div
                    key={unitId}
                    data-testid={`force-slider-row-${unitId}`}
                    className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border"
                          style={{
                            borderColor: `${def.accentColor}66`,
                            backgroundColor: `${def.accentColor}16`,
                            color: def.accentColor,
                          }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-white">{def.name}</div>
                          <div className="font-mono-num text-[9.5px] text-slate-400">
                            Hazır Envanter: {formatExactNumber(maxAvail)} ({pct}%)
                          </div>
                        </div>
                      </div>

                      <input
                        type="number"
                        min={0}
                        max={maxAvail}
                        value={currentVal}
                        data-testid={`force-input-${unitId}`}
                        aria-label={`${def.name} adedi`}
                        onChange={(e) => updateUnitValue(unitId, parseInt(e.target.value, 10))}
                        className="w-[96px] rounded-[4px] border border-slate-600/70 bg-slate-950 px-2 py-1 text-right font-mono-num text-xs font-bold text-[#38BDF8] focus:border-[#38BDF8] focus:outline-none"
                      />
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={maxAvail}
                      step={unitId === 'infantry' ? 250 : 1}
                      value={currentVal}
                      disabled={maxAvail === 0}
                      data-testid={`force-range-${unitId}`}
                      aria-label={`${def.name} kaydırıcısı`}
                      onChange={(e) => updateUnitValue(unitId, parseInt(e.target.value, 10))}
                      className="h-2 w-full cursor-pointer accent-[#38BDF8] disabled:opacity-40"
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT COLUMN: TARGET INTEL, FORCE BALANCE BAR, COST & TRANSIT DURATION */}
          <section className="flex flex-col justify-between gap-3 rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-3.5">
            <div className="space-y-3.5">
              {/* Target Nation Header */}
              <div className="flex items-center gap-3 rounded-[6px] border border-slate-700/70 bg-slate-900/70 p-2.5">
                <CountryFlag
                  iso2={targetCountry.iso2}
                  title={targetCountry.name}
                  className="h-[38px] w-[58px] shrink-0 rounded-[4px] border border-slate-400/40 shadow"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-rose-300 font-semibold">
                    Hedef Ülke
                  </div>
                  <div className="truncate font-display text-base font-extrabold text-white">
                    {targetCountry.name}
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-300">
                    Tahmini Savunma Kuvveti:{' '}
                    <strong className="text-rose-300">
                      {formatStrengthCompact(enemyDisplayStrength)}
                    </strong>{' '}
                    ({formatExactNumber(enemyDisplayStrength)})
                  </div>
                </div>
              </div>

              {/* Kuvvetler Dengesi (Balance of Forces) */}
              <div className="rounded-[6px] border border-slate-700/70 bg-slate-950/80 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#38BDF8]">Bizim Gücümüz</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Kuvvetler Dengesi
                  </span>
                  <span className="text-rose-400">Düşman Gücü</span>
                </div>

                <div className="flex items-center justify-between font-mono-num text-sm font-extrabold">
                  <span data-testid="force-our-strength" className="text-white">
                    {formatStrengthCompact(ourDisplayStrength)}{' '}
                    <span className="text-[10px] font-semibold text-sky-300">
                      (Güç {formatExactNumber(ourPower)})
                    </span>
                  </span>
                  <span data-testid="force-enemy-strength" className="text-rose-200">
                    {formatStrengthCompact(enemyDisplayStrength)}{' '}
                    <span className="text-[10px] font-semibold text-rose-400">
                      (Güç {formatExactNumber(enemyPower)})
                    </span>
                  </span>
                </div>

                {/* Comparison Progress Bar */}
                <div className="relative h-3.5 w-full overflow-hidden rounded-[4px] bg-rose-600/85 border border-slate-700">
                  <div
                    className="h-full bg-[#38BDF8] transition-all duration-200"
                    style={{ width: `${ourBarPct}%` }}
                  />
                  <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/75" />
                </div>

                <div className="flex items-center justify-between font-mono-num text-[10.5px]">
                  <span className="text-sky-300 font-bold">%{ourBarPct}</span>
                  <span
                    className={`font-bold ${
                      ourBarPct >= 58
                        ? 'text-emerald-400'
                        : ourBarPct >= 44
                          ? 'text-[#EAB308]'
                          : 'text-rose-400'
                    }`}
                  >
                    {ourBarPct >= 58
                      ? 'Üstünlük Bizde'
                      : ourBarPct >= 44
                        ? 'Dengeli Çarpışma'
                        : 'Düşman Üstün — Riskli'}
                  </span>
                  <span className="text-rose-300 font-bold">%{100 - ourBarPct}</span>
                </div>
              </div>

              {/* Operation Cost & Transit Duration */}
              <div className="grid grid-cols-3 gap-2">
                <div className="aoh-metric-well rounded-[5px] p-2.5">
                  <div className="flex items-center gap-1 text-[9.5px] uppercase tracking-wider text-slate-400">
                    <Coins className="h-3 w-3 text-[#EAB308]" />
                    <span>Maliyet (Altın)</span>
                  </div>
                  <div
                    data-testid="force-cost-gold"
                    className={`mt-1 font-mono-num text-sm font-extrabold ${
                      hasEnoughGold ? 'text-[#EAB308]' : 'text-rose-400'
                    }`}
                  >
                    {formatExactNumber(plan.costGold)}
                  </div>
                  <div className="font-mono-num text-[9.5px] text-slate-400">
                    Hazine: {formatExactNumber(Math.round(playerCountry.treasury))}
                  </div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2.5">
                  <div className="flex items-center gap-1 text-[9.5px] uppercase tracking-wider text-slate-400">
                    <Package className="h-3 w-3 text-emerald-400" />
                    <span>İkmal / Lojistik</span>
                  </div>
                  <div className="mt-1 font-mono-num text-sm font-extrabold text-emerald-300">
                    {formatExactNumber(plan.costSupply)} Ton
                  </div>
                  <div className="text-[9.5px] text-slate-400">Cephe İkmali</div>
                </div>

                <div className="aoh-metric-well rounded-[5px] p-2.5">
                  <div className="flex items-center gap-1 text-[9.5px] uppercase tracking-wider text-slate-400">
                    <CalendarClock className="h-3 w-3 text-[#38BDF8]" />
                    <span>Sefer Süresi</span>
                  </div>
                  <div
                    data-testid="force-transit-days"
                    className="mt-1 font-mono-num text-sm font-extrabold text-white"
                  >
                    {plan.travelDays} gün
                  </div>
                  <div className="text-[9.5px] text-slate-400">İntikal Mesafesi</div>
                </div>
              </div>

              {/* Enemy Intelligence Breakdown (Mini) */}
              <div className="rounded-[6px] border border-slate-700/60 bg-slate-900/50 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Tahmini Düşman Envanteri ({targetCountry.name})
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono-num text-[10.5px]">
                  {WAR_UNIT_ORDER.map((uid) => (
                    <div key={uid} className="flex items-center justify-between text-slate-300">
                      <span className="truncate text-slate-400">{WAR_UNIT_CATALOG[uid].shortName}</span>
                      <span className="font-bold text-slate-100">
                        {formatExactNumber(enemyArsenal[uid])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* UN Resolution / Diplomatic Penalty Warning */}
              {!plan.hasUnResolution && (
                <div
                  data-testid="un-penalty-warning"
                  className={`rounded-[6px] border p-2.5 text-[11px] leading-relaxed ${
                    showUnConfirm
                      ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                      : 'border-amber-500/45 bg-amber-950/35 text-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#EAB308] mt-0.5" />
                    <div>
                      <div className="font-bold text-[#FDE047]">
                        BM Kararı / Casus Belli Yok — Diplomatik Ceza Uyarısı
                      </div>
                      <p className="mt-0.5 text-[10.5px]">
                        {plan.diplomaticPenaltyWarning ??
                          'BM onayı olmadan saldırı uluslararası ilişkilerde diplomatik ceza doğurur.'}
                      </p>
                      {showUnConfirm && (
                        <p className="mt-1 font-bold text-white">
                          Onaylamak için aşağıdan &quot;BM Kararı Olmadan Saldır&quot; butonuna
                          tekrar basın.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* FOOTER ACTIONS */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-700/60">
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-center rounded-[6px] border border-slate-600/60 bg-slate-900 px-4 text-xs font-bold text-slate-300 hover:border-slate-400 hover:text-white cursor-pointer"
              >
                İptal
              </button>

              <button
                type="button"
                data-testid="launch-expedition-btn"
                disabled={!canSubmit}
                onClick={handlePrimaryAttackClick}
                className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-[6px] border border-rose-400/80 bg-rose-700 px-4 text-sm font-extrabold tracking-wide text-white shadow-lg hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <Swords className="h-4.5 w-4.5" />
                <span>
                  {!hasSelectedUnits
                    ? 'Önce Kuvvet Seçin'
                    : !hasEnoughGold
                      ? 'Yetersiz Hazine'
                      : showUnConfirm
                        ? 'BM Kararı Olmadan Saldır'
                        : `Saldırı (${plan.travelDays} gün)`}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
