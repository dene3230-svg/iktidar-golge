import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Coins,
  Cpu,
  Flame,
  Globe2,
  GraduationCap,
  HeartPulse,
  Scale,
  Shield,
  ShieldAlert,
  Swords,
  Train,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  getInitialMinistryBudgets,
  getInitialMinistryLevels,
  getMinisterDisplayName,
  MINISTRY_DEPARTMENTS,
} from '../game/governanceData';
import type {
  CampaignState,
  MinistryActionDef,
  MinistryId,
} from '../types/game';

interface MinistriesCommandPanelProps {
  campaign: CampaignState;
  onExecuteAction: (action: MinistryActionDef) => void;
  onUpdateBudget: (ministryId: MinistryId, budget: number) => void;
  onClose: () => void;
}

const MINISTRY_ICONS: Record<MinistryId, React.ElementType> = {
  interior: ShieldAlert,
  defense: Swords,
  treasury: Coins,
  foreign: Globe2,
  justice: Scale,
  education: GraduationCap,
  health: HeartPulse,
  industry: Cpu,
  energy: Zap,
  transport: Train,
};

const TAG_STYLES: Record<MinistryActionDef['tag'], string> = {
  Operasyon: 'border-rose-500/45 bg-rose-950/70 text-rose-200',
  'Alım & Tedarik': 'border-[#38BDF8]/45 bg-sky-950/70 text-sky-200',
  Personel: 'border-emerald-500/45 bg-emerald-950/70 text-emerald-200',
  Proje: 'border-[#EAB308]/45 bg-amber-950/70 text-amber-200',
  Tedbir: 'border-indigo-400/45 bg-indigo-950/70 text-indigo-200',
};

function getActionEffectBadges(action: MinistryActionDef): string[] {
  const e = action.effects;
  const out: string[] = [];
  if (e.securityDelta) out.push(`İç Güvenlik +${e.securityDelta}`);
  if (e.stabilityDelta) out.push(`İstikrar +${e.stabilityDelta}`);
  if (e.supportDelta) out.push(`Halk ${e.supportDelta > 0 ? '+' : ''}${e.supportDelta}%`);
  if (e.militaryDelta) out.push(`Ordu +${e.militaryDelta}`);
  if (e.techDelta) out.push(`Teknoloji +${e.techDelta}`);
  if (e.diplomacyDelta) out.push(`Diplomasi +${e.diplomacyDelta}`);
  if (e.intelDelta) out.push(`İstihbarat +${e.intelDelta}%`);
  if (e.treasuryDelta) out.push(`Gelir +${e.treasuryDelta}`);
  if (e.gdpDelta) out.push(`GSYİH +$${e.gdpDelta}B`);
  if (e.inflationDelta) out.push(`Enflasyon ${e.inflationDelta}%`);
  if (e.unemploymentDelta) out.push(`İşsizlik ${e.unemploymentDelta}%`);
  if (e.polarizationDelta) out.push(`Kutuplaşma ${e.polarizationDelta}`);
  if (e.manpowerDelta) out.push(`Nüfus +${e.manpowerDelta}`);
  return out.slice(0, 4);
}

export const MinistriesCommandPanel: React.FC<MinistriesCommandPanelProps> = ({
  campaign,
  onExecuteAction,
  onUpdateBudget,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<MinistryId>('interior');
  const player = campaign.countries[campaign.playerCountryId];
  if (!player) return null;

  const budgets = campaign.ministryBudgets ?? getInitialMinistryBudgets();
  const levels = campaign.ministryLevels ?? getInitialMinistryLevels();
  const completed = campaign.completedMinistryActions ?? {};

  const activeDept =
    MINISTRY_DEPARTMENTS.find((d) => d.id === selectedId) ?? MINISTRY_DEPARTMENTS[0];
  const ActiveIcon = MINISTRY_ICONS[activeDept.id];
  const ministerName = getMinisterDisplayName(activeDept, player.id);
  const currentBudget = budgets[activeDept.id] ?? 60;
  const currentLevel = levels[activeDept.id] ?? 1;

  return (
    <aside
      aria-label="Bakanlıklar Yönetim Merkezi"
      data-testid="ministries-command-panel"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[564px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* HEADER */}
      <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] border border-[#38BDF8]/45 bg-slate-900/90 text-[#38BDF8]">
            <Briefcase className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-slate-50">
              Bakanlıklar Yönetim Merkezi
            </h2>
            <p className="truncate text-[10px] text-slate-400">
              10 Kabine Bakanlığı · Operasyonlar, Alımlar, Personel ve Projeler
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bakanlıklar merkezini kapat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* TWO-COLUMN WORKSPACE: 10 MINISTRIES LIST + ACTIVE MINISTRY COMMAND DECK */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Directory Rail */}
        <nav
          aria-label="Kabine Bakanlıkları"
          className="w-[154px] sm:w-[172px] shrink-0 overflow-y-auto custom-scroll border-r border-slate-500/20 bg-[#0B111E]/90 p-1.5 space-y-1"
        >
          {MINISTRY_DEPARTMENTS.map((dept) => {
            const Icon = MINISTRY_ICONS[dept.id];
            const isSelected = dept.id === activeDept.id;
            const lvl = levels[dept.id] ?? 1;
            return (
              <button
                key={dept.id}
                type="button"
                data-testid={`ministry-dept-${dept.id}`}
                onClick={() => setSelectedId(dept.id)}
                className={`w-full flex items-center justify-between gap-1.5 rounded-[5px] border px-2 py-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#38BDF8] bg-sky-950/80 text-white shadow-[0_0_12px_rgba(56,189,248,0.18)]'
                    : 'border-slate-700/40 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: isSelected ? '#38BDF8' : dept.accentColor }}
                  />
                  <span className="truncate text-[11px] font-semibold">{dept.shortName}</span>
                </span>
                <span className="shrink-0 rounded bg-slate-950/80 px-1 py-0.5 font-mono-num text-[9px] font-bold text-slate-300">
                  Sv.{lvl}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Detail Workspace */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
          {/* Ministry Identity Card */}
          <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-slate-500/35 bg-slate-900"
                  style={{ color: activeDept.accentColor }}
                >
                  <ActiveIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-bold text-white">
                    {activeDept.name}
                  </h3>
                  <div className="text-[11px] text-[#38BDF8] font-semibold">
                    Bakan: <span className="text-slate-100">{ministerName}</span>
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-[4px] border border-[#EAB308]/45 bg-amber-950/60 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#EAB308]">
                Kapasite Sv.{currentLevel}
              </span>
            </div>

            <p className="mt-2 text-[11px] leading-snug text-slate-400">{activeDept.mission}</p>

            {/* Budget Allocation Slider */}
            <div className="mt-2.5 border-t border-slate-500/20 pt-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-slate-300 font-medium">Bakanlık Ödenek & Operasyon Bütçesi</span>
                <span className="font-mono-num font-bold text-[#38BDF8]">%{currentBudget}</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={currentBudget}
                onChange={(e) => onUpdateBudget(activeDept.id, Number(e.target.value))}
                className="mt-1 h-1.5 w-full accent-[#38BDF8] cursor-pointer"
              />
            </div>
          </div>

          {/* Connected Agencies / Sub-Units (e.g. EGM, Jandarma, Sahil Güvenlik for İçişleri) */}
          <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/88 overflow-hidden">
            <div className="hoi-section-bar flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200">
              <Building2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Bağlı Teşkilat ve Birimler</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 p-2">
              {activeDept.subUnits.map((unit) => {
                const readiness = Math.min(
                  100,
                  Math.round(unit.baseReadiness + (currentLevel - 1) * 4 + (currentBudget - 60) * 0.2)
                );
                return (
                  <div
                    key={unit.id}
                    className="flex items-center justify-between gap-2 rounded-[4px] border border-slate-700/45 bg-slate-900/75 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-bold text-slate-100">{unit.name}</div>
                      <div className="truncate text-[9.5px] text-slate-400">{unit.role}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-num text-[10.5px] font-bold text-emerald-400">
                        %{readiness}
                      </div>
                      <div className="text-[8.5px] text-slate-400">Hazırlık</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Concrete Interactive Ministry Actions: Operations, Procurement, Recruitment, Projects */}
          <div className="space-y-2">
            <div className="hoi-section-bar flex items-center justify-between rounded-[5px] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#EAB308]" />
                <span>İcraatlar, Operasyonlar ve Tedarik</span>
              </span>
              <span className="font-mono-num text-[10px] text-[#EAB308]">
                Hazine: {player.treasury}
              </span>
            </div>

            {activeDept.actions.map((action) => {
              const count = completed[action.id] ?? 0;
              const maxed = Boolean(action.maxExecutions && count >= action.maxExecutions);
              const canAfford =
                !maxed &&
                player.treasury >= action.costTreasury &&
                (!action.costIntel || player.intelNetwork >= action.costIntel) &&
                (!action.costManpower || player.manpower >= action.costManpower);
              const badges = getActionEffectBadges(action);

              return (
                <div
                  key={action.id}
                  data-testid={`ministry-action-${action.id}`}
                  className="rounded-[6px] border border-slate-500/22 bg-[#0B111E]/90 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{action.name}</span>
                        <span
                          className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-semibold ${TAG_STYLES[action.tag]}`}
                        >
                          {action.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-snug text-slate-400">
                        {action.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {badges.map((b) => (
                      <span
                        key={b}
                        className="rounded-[3px] border border-emerald-500/25 bg-emerald-950/60 px-1.5 py-0.5 font-mono-num text-[9.5px] font-medium text-emerald-300"
                      >
                        {b}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-500/15 pt-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10px]">
                      <span className="font-bold text-[#EAB308]">{action.costTreasury} Altın</span>
                      {action.costIntel && (
                        <span className="text-sky-300">%{action.costIntel} İst.</span>
                      )}
                      {action.costManpower && (
                        <span className="flex items-center gap-0.5 text-slate-300">
                          <Users className="h-3 w-3" />
                          {action.costManpower}
                        </span>
                      )}
                      {action.maxExecutions && (
                        <span className="text-slate-400">
                          ({count}/{action.maxExecutions})
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      data-testid={`exec-ministry-action-${action.id}`}
                      onClick={() => onExecuteAction(action)}
                      className="flex items-center gap-1 rounded-[4px] border border-[#38BDF8]/55 bg-sky-950/80 px-2.5 py-1 text-[10.5px] font-semibold text-sky-100 hover:border-[#38BDF8] hover:bg-sky-900/90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <Shield className="h-3 w-3 text-[#38BDF8]" />
                      <span>{maxed ? 'Tamamlandı' : 'İcra Et'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
