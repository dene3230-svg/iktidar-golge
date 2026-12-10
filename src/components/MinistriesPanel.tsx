import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Check, ChevronRight, Clock, FolderKanban, Lock, X } from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import { formatTreasury } from '../game/gameClock';
import { POLICY_COOLDOWN_DAYS, type MinistryKey } from '../game/ministryData';
import type { MinistryStore } from '../game/ministryStore';
import { getInstitutionEmblem, getMinistryEmblem } from '../game/officialEmblems';
import type { CountryData } from '../types/game';
import { InstitutionProjectsModal } from './InstitutionProjectsModal';
import { LeaderPortrait } from './LeaderPortrait';
import { OfficialEmblem } from './OfficialEmblem';

interface MinistriesPanelProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  ministryStore: MinistryStore;
  onClose: () => void;
}

export const MinistriesPanel: React.FC<MinistriesPanelProps> = React.memo(
  ({ playerCountry, economyStore, ministryStore, onClose }) => {
    const minSnap = useSyncExternalStore(ministryStore.subscribe, ministryStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    const [selectedKey, setSelectedKey] = useState<MinistryKey>('defense');
    const [openInstitutionId, setOpenInstitutionId] = useState<string | null>(null);
    const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

    // Reset modal & ensure selected ministry exists when country changes
    useEffect(() => {
      setFeedbackMsg(null);
      setOpenInstitutionId(null);
      if (!minSnap.definitions.some((d) => d.key === selectedKey)) {
        setSelectedKey(minSnap.definitions[0]?.key ?? 'defense');
      }
    }, [playerCountry.id, minSnap.definitions, selectedKey]);

    // Auto-clear transient feedback after 3.8s
    useEffect(() => {
      if (!feedbackMsg) return;
      const timer = window.setTimeout(() => setFeedbackMsg(null), 3800);
      return () => window.clearTimeout(timer);
    }, [feedbackMsg]);

    const activeDef =
      minSnap.definitions.find((d) => d.key === selectedKey) ?? minSnap.definitions[0];
    const activeRuntime = minSnap.states[activeDef.key];
    const activePolicy =
      activeDef.policies.find((p) => p.id === activeRuntime?.selectedPolicyId) ??
      activeDef.policies[0];
    const cooldownDays = activeRuntime?.cooldownDays ?? 0;

    const currentPP = Math.floor(econSnap.politicalPower);

    const handleSelectMinistry = useCallback((key: MinistryKey) => {
      setSelectedKey(key);
      setOpenInstitutionId(null);
    }, []);

    const handleSelectPolicy = (policyId: string, policyName: string) => {
      const res = ministryStore.changePolicy(activeDef.key, policyId);
      if (res.ok) {
        setFeedbackMsg(
          `${activeDef.shortTitle}: "${policyName}" yürürlüğe girdi (30 gün bürokratik bekleme).`
        );
      } else if (res.reason === 'insufficient-pp' && res.missingPP) {
        setFeedbackMsg(`Yetersiz Politik Puan — ${res.missingPP} PP eksik.`);
      } else if (res.reason === 'cooldown') {
        setFeedbackMsg(`Bu bakanlık bürokratik beklemede (${cooldownDays} gün kaldı).`);
      }
    };

    const handleStartProject = useCallback(
      (projectId: string, projectName: string) => {
        const res = ministryStore.startProject(activeDef.key, projectId);
        if (res.ok) {
          setFeedbackMsg(`Ulusal proje başlatıldı: ${projectName}`);
        } else if (res.reason === 'insufficient-pp' && res.missingPP) {
          setFeedbackMsg(`Yetersiz Politik Puan — ${res.missingPP} PP eksik.`);
        } else if (res.reason === 'insufficient-treasury' && res.missingTreasury) {
          setFeedbackMsg(`Yetersiz Hazine Bütçesi — $${res.missingTreasury}M eksik.`);
        }
      },
      [activeDef.key, ministryStore]
    );

    const handleCloseModal = useCallback(() => {
      setOpenInstitutionId(null);
    }, []);

    const activeMinistryEmblem = getMinistryEmblem(
      playerCountry.id,
      activeDef.key,
      activeDef.shortTitle
    );

    const modalInstitution = openInstitutionId
      ? activeDef.institutions.find((i) => i.id === openInstitutionId) ?? null
      : null;

    return (
      <>
        <section
          aria-label="Bakanlıklar ve Stratejik Projeler Yönetim Merkezi"
          data-testid="ministries-panel"
          className="hoi-panel pointer-events-auto flex max-h-[calc(100vh-80px)] w-[880px] max-w-[calc(100vw-92px)] flex-col overflow-hidden rounded-xl"
        >
          {/* Top Sticky Header with Official Ministry Emblem & Live Resource Readout */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 bg-[#08101f]/95 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <OfficialEmblem spec={activeMinistryEmblem} size="sm" />
              <div className="min-w-0">
                <h2 className="font-display truncate text-sm font-bold tracking-wide text-slate-100">
                  Bakanlıklar &amp; Stratejik Projeler
                </h2>
                <p className="truncate text-[11px] text-slate-400">
                  {playerCountry.name} · {minSnap.definitions.length} Bakanlık ·{' '}
                  {minSnap.activeProjectsCount} Aktif · {minSnap.completedProjectsCount} Tamamlanan
                  Proje
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {/* Compact Live Resource Readout */}
              <div className="flex items-center gap-3 text-xs">
                <div className="text-right">
                  <div className="text-[9.5px] font-medium text-slate-400">Politik Puan</div>
                  <div
                    data-testid="ministries-live-pp"
                    className="font-mono-num text-xs font-bold text-purple-300"
                  >
                    {currentPP.toLocaleString('tr-TR')} PP
                    <span className="ml-1 text-[10px] font-medium text-slate-400">
                      (+{econSnap.dailyPoliticalPowerDelta.toFixed(1).replace('.', ',')}/g)
                    </span>
                  </div>
                </div>
                <div className="h-6 w-px bg-slate-400/15" />
                <div className="text-right">
                  <div className="text-[9.5px] font-medium text-slate-400">Hazine</div>
                  <div
                    data-testid="ministries-live-treasury"
                    className="font-mono-num text-xs font-bold text-amber-300"
                  >
                    {formatTreasury(econSnap.treasury)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Bakanlıklar Modülünü Kapat"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Transient Action Feedback Strip */}
          {feedbackMsg && !modalInstitution && (
            <div
              role="status"
              data-testid="ministries-feedback"
              className="shrink-0 border-b border-sky-400/20 bg-sky-500/12 px-4 py-1.5 text-[11px] font-medium text-sky-200"
            >
              {feedbackMsg}
            </div>
          )}

          {/* Main 2-Column Workspace */}
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            {/* Left Column: All 16 Ministries with Real Official Emblems */}
            <aside
              aria-label="Aktif Bakanlıklar Listesi"
              className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-400/15 bg-[#060d1b]/80 p-2.5 md:w-[236px] md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0"
            >
              {minSnap.definitions.map((def) => {
                const isSelected = def.key === activeDef.key;
                const runtime = minSnap.states[def.key];
                const cd = runtime?.cooldownDays ?? 0;

                let totalProjects = 0;
                let activeCount = 0;
                let completedCount = 0;
                for (const inst of def.institutions) {
                  for (const proj of inst.projects) {
                    totalProjects += 1;
                    const st = runtime?.projects[proj.id]?.status;
                    if (st === 'active') activeCount += 1;
                    else if (st === 'completed') completedCount += 1;
                  }
                }

                return (
                  <button
                    key={def.key}
                    type="button"
                    data-ministry-key={def.key}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => handleSelectMinistry(def.key)}
                    className={`group flex min-w-[178px] shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none md:min-w-0 md:w-full ${
                      isSelected
                        ? 'border-sky-400/55 bg-sky-500/15 text-slate-50'
                        : 'border-slate-400/12 bg-slate-950/50 text-slate-300 hover:border-slate-400/30 hover:bg-slate-900/75'
                    }`}
                  >
                    <OfficialEmblem
                      spec={getMinistryEmblem(playerCountry.id, def.key, def.shortTitle)}
                      size="md"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px] font-bold text-slate-100">
                        {def.shortTitle}
                      </div>
                      <div className="truncate text-[10px] text-slate-400">{def.ministerName}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-medium">
                        {cd > 0 ? (
                          <span className="font-mono-num text-amber-300">Bekleme: {cd}g</span>
                        ) : activeCount > 0 ? (
                          <span className="font-mono-num text-amber-300">
                            {activeCount} proje aktif
                          </span>
                        ) : completedCount > 0 ? (
                          <span className="font-mono-num text-emerald-300">
                            {completedCount}/{totalProjects} tamam
                          </span>
                        ) : (
                          <span className="font-mono-num text-slate-500">
                            {def.institutions.length} kurum · {totalProjects} proje
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Column: Minister Header + 3 Strategic Policies + Compact Institution Row Cards */}
            <div
              data-testid="ministries-detail-scroll"
              className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
            >
              {/* 1. Selected Ministry & Minister Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#060d1b]/80 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <OfficialEmblem spec={activeMinistryEmblem} size="lg" />
                  <LeaderPortrait
                    name={activeDef.ministerName}
                    imageUrl={activeDef.portraitUrl}
                    accentColor={playerCountry.color}
                    countryCode={playerCountry.code}
                    className="h-14 w-11 shrink-0 rounded-md border border-slate-400/25"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-sky-300">
                      {activeDef.title}
                    </div>
                    <h3 className="font-display truncate text-base font-bold text-slate-100">
                      {activeDef.ministerName}
                    </h3>
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">
                      Aktif Duruş:{' '}
                      <span className="font-semibold text-slate-200">{activePolicy.name}</span>
                    </div>
                  </div>
                </div>

                {/* Cooldown Indicator or Ready State */}
                <div className="shrink-0 text-right">
                  {cooldownDays > 0 ? (
                    <div
                      data-testid="policy-cooldown-indicator"
                      className="rounded-md border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-left"
                    >
                      <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-300">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-mono-num">
                          Bekleme: {cooldownDays} / {POLICY_COOLDOWN_DAYS} gün
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-32 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{
                            width: `${Math.round(((POLICY_COOLDOWN_DAYS - cooldownDays) / POLICY_COOLDOWN_DAYS) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      <span className="font-semibold text-emerald-300">Politika Değişimi Açık</span>
                      <div className="text-[10px] text-slate-500">Değişim sonrası 30 gün bekleme</div>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Strategic Policy Stances (3 Radio Cards with 60-95 PP + 30-day Cooldown) */}
              <section aria-labelledby="policy-section-heading" className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h4
                    id="policy-section-heading"
                    className="font-display text-[13px] font-bold tracking-wide text-slate-100"
                  >
                    Bakanlık Politika Duruşu
                  </h4>
                  <span className="text-[10.5px] text-slate-400">
                    3 Stratejik Seçenek · 60–95 PP · 30 Gün Bekleme
                  </span>
                </div>

                <div role="radiogroup" aria-label="Bakanlık Politika Duruşu" className="space-y-2">
                  {activeDef.policies.map((policy) => {
                    const isActive = policy.id === activePolicy.id;
                    const canAfford = econSnap.politicalPower >= policy.ppCost;
                    const isLockedByCooldown = !isActive && cooldownDays > 0;
                    const isLockedByPP = !isActive && !isLockedByCooldown && !canAfford;
                    const disabled = isActive || isLockedByCooldown || isLockedByPP;
                    const missingPP = Math.max(0, Math.ceil(policy.ppCost - econSnap.politicalPower));

                    return (
                      <button
                        key={policy.id}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        data-policy-id={policy.id}
                        disabled={disabled}
                        onClick={() => handleSelectPolicy(policy.id, policy.name)}
                        className={`block w-full rounded-lg border p-2.5 text-left transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                          isActive
                            ? 'border-sky-400/60 bg-sky-500/12'
                            : disabled
                              ? 'cursor-not-allowed border-slate-400/10 bg-[#050b17]/60 opacity-75'
                              : 'cursor-pointer border-slate-400/18 bg-[#060d1b]/80 hover:border-sky-400/40 hover:bg-[#0a1529]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isActive
                                  ? 'border-sky-400 bg-sky-400 text-slate-950'
                                  : 'border-slate-500 bg-transparent'
                              }`}
                            >
                              {isActive && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="text-xs font-bold text-slate-100">
                                  {policy.name}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400">
                                  · {policy.stanceLabel}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                                {policy.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            {isActive ? (
                              <span className="text-[10.5px] font-bold text-sky-300">Yürürlükte</span>
                            ) : isLockedByCooldown ? (
                              <span className="font-mono-num inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300/90">
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                {cooldownDays}g bekle
                              </span>
                            ) : isLockedByPP ? (
                              <div className="text-right">
                                <div className="font-mono-num text-[11px] font-bold text-rose-300">
                                  {policy.ppCost} PP
                                </div>
                                <div className="font-mono-num text-[9.5px] text-rose-400/90">
                                  {missingPP} PP eksik
                                </div>
                              </div>
                            ) : (
                              <div className="text-right">
                                <div className="font-mono-num text-[11px] font-bold whitespace-nowrap text-purple-300">
                                  {policy.ppCost} PP
                                </div>
                                <div className="text-[9.5px] text-slate-400">Uygula</div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-6">
                          {policy.effects.map((eff, idx) => (
                            <span
                              key={`${policy.id}-eff-${idx}`}
                              data-effect-kind={eff.kind}
                              className={`font-mono-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] leading-tight font-semibold whitespace-nowrap ${
                                eff.kind === 'positive'
                                  ? 'border-emerald-400/30 bg-emerald-500/14 text-emerald-300'
                                  : 'border-rose-400/30 bg-rose-500/14 text-rose-300'
                              }`}
                            >
                              {eff.label}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-slate-400/15" />

              {/* 3. Compact Institution & Company Row Cards (Projects open in dedicated glassmorphic modal) */}
              <section aria-labelledby="institutions-section-heading" className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h4
                    id="institutions-section-heading"
                    className="font-display text-[13px] font-bold tracking-wide text-slate-100"
                  >
                    Kurum ve Kuruluşlar
                  </h4>
                  <span className="text-[10.5px] text-slate-400">
                    Projeleri yönetmek için ilgili kurumu açın
                  </span>
                </div>

                <div className="space-y-2">
                  {activeDef.institutions.map((inst) => {
                    let instActiveCount = 0;
                    let instCompletedCount = 0;
                    let activeProgressSum = 0;

                    for (const proj of inst.projects) {
                      const st = activeRuntime?.projects[proj.id];
                      if (st?.status === 'active') {
                        instActiveCount += 1;
                        const elapsed = Math.max(0, st.totalDays - st.remainingDays);
                        const pct =
                          st.totalDays > 0
                            ? Math.min(100, Math.round((elapsed / st.totalDays) * 100))
                            : 0;
                        activeProgressSum += pct;
                      } else if (st?.status === 'completed') {
                        instCompletedCount += 1;
                      }
                    }

                    const avgActivePct =
                      instActiveCount > 0 ? Math.round(activeProgressSum / instActiveCount) : 0;

                    const instEmblem = getInstitutionEmblem(
                      playerCountry.id,
                      inst.id,
                      inst.shortName,
                      activeDef.key
                    );

                    return (
                      <div
                        key={inst.id}
                        data-institution-id={inst.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors sm:flex-nowrap ${
                          instActiveCount > 0
                            ? 'border-amber-400/35 bg-amber-950/12'
                            : instCompletedCount === inst.projects.length && inst.projects.length > 0
                              ? 'border-emerald-400/35 bg-emerald-950/12'
                              : 'border-slate-400/15 bg-[#060d1b]/80 hover:border-slate-400/30'
                        }`}
                      >
                        {/* Left Side: Official Logo, Institution Name, Role & Active Progress Indicator */}
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <OfficialEmblem spec={instEmblem} size="md" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <h5 className="font-display truncate text-[13px] font-bold text-slate-100">
                                {inst.name}
                              </h5>
                              {instActiveCount > 0 && (
                                <span
                                  data-testid={`inst-active-badge-${inst.id}`}
                                  className="font-mono-num inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
                                >
                                  <Clock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                  {instActiveCount} Aktif Proje • %{avgActivePct}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {inst.role}
                            </p>
                          </div>
                        </div>

                        {/* Right Side: Completed Counter + Dedicated "Projeler (N)" Modal Trigger */}
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="font-mono-num text-right text-[10.5px] font-semibold text-slate-400">
                            <span
                              className={
                                instCompletedCount > 0 ? 'text-emerald-300' : 'text-slate-300'
                              }
                            >
                              {instCompletedCount}/{inst.projects.length}
                            </span>{' '}
                            Tamamlandı
                          </div>

                          <button
                            type="button"
                            data-open-institution={inst.id}
                            onClick={() => setOpenInstitutionId(inst.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/16 px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap text-sky-100 transition-colors hover:border-sky-300/70 hover:bg-sky-500/28 focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
                          >
                            <FolderKanban className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                            <span>Projeler ({inst.projects.length})</span>
                            <ChevronRight className="h-3.5 w-3.5 text-sky-300/80" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </section>

        {/* Dedicated Glassmorphic Corporate Project Management Modal */}
        {modalInstitution && (
          <InstitutionProjectsModal
            institution={modalInstitution}
            institutionEmblem={getInstitutionEmblem(
              playerCountry.id,
              modalInstitution.id,
              modalInstitution.shortName,
              activeDef.key
            )}
            ministryTitle={activeDef.title}
            projectStates={activeRuntime?.projects ?? {}}
            politicalPower={econSnap.politicalPower}
            dailyPoliticalPowerDelta={econSnap.dailyPoliticalPowerDelta}
            treasury={econSnap.treasury}
            feedbackMsg={feedbackMsg}
            onStartProject={handleStartProject}
            onClose={handleCloseModal}
          />
        )}
      </>
    );
  }
);

MinistriesPanel.displayName = 'MinistriesPanel';
