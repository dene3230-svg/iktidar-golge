import React, { useEffect, useState, useSyncExternalStore } from 'react';
import {
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Cpu,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Lock,
  Scale,
  Shield,
  ShieldAlert,
  Sprout,
  TrainFront,
  X,
  Zap,
} from 'lucide-react';
import type { EconomyStore } from '../game/economyStore';
import { formatTreasury } from '../game/gameClock';
import {
  getUpgradeTierForLevel,
  MAX_INSTITUTION_LEVEL,
  POLICY_COOLDOWN_DAYS,
  type MinistryKey,
} from '../game/ministryData';
import type { MinistryStore } from '../game/ministryStore';
import type { CountryData } from '../types/game';
import { LeaderPortrait } from './LeaderPortrait';

interface MinistriesPanelProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  ministryStore: MinistryStore;
  onClose: () => void;
}

function renderMinistryIcon(key: MinistryKey, className: string) {
  switch (key) {
    case 'defense':
      return <Shield className={className} aria-hidden="true" />;
    case 'treasury':
      return <Landmark className={className} aria-hidden="true" />;
    case 'interior':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'foreign':
      return <Globe className={className} aria-hidden="true" />;
    case 'industry':
      return <Cpu className={className} aria-hidden="true" />;
    case 'energy':
      return <Zap className={className} aria-hidden="true" />;
    case 'justice':
      return <Scale className={className} aria-hidden="true" />;
    case 'transport':
      return <TrainFront className={className} aria-hidden="true" />;
    case 'agriculture':
      return <Sprout className={className} aria-hidden="true" />;
    case 'health':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'education':
      return <GraduationCap className={className} aria-hidden="true" />;
  }
}

export const MinistriesPanel: React.FC<MinistriesPanelProps> = React.memo(
  ({ playerCountry, economyStore, ministryStore, onClose }) => {
    const minSnap = useSyncExternalStore(ministryStore.subscribe, ministryStore.getSnapshot);
    const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);

    const [selectedKey, setSelectedKey] = useState<MinistryKey>('defense');
    const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

    // Ensure selected ministry exists when country changes
    useEffect(() => {
      setFeedbackMsg(null);
      if (!minSnap.definitions.some((d) => d.key === selectedKey)) {
        setSelectedKey(minSnap.definitions[0]?.key ?? 'defense');
      }
    }, [playerCountry.id, minSnap.definitions, selectedKey]);

    // Auto-clear transient feedback after 3.5s
    useEffect(() => {
      if (!feedbackMsg) return;
      const timer = window.setTimeout(() => setFeedbackMsg(null), 3500);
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
    const currentTreasury = Math.floor(econSnap.treasury);

    const handleSelectPolicy = (policyId: string, policyName: string) => {
      const res = ministryStore.changePolicy(activeDef.key, policyId);
      if (res.ok) {
        setFeedbackMsg(`${activeDef.shortTitle}: "${policyName}" yürürlüğe girdi (30 gün bekleme).`);
      } else if (res.reason === 'insufficient-pp' && res.missingPP) {
        setFeedbackMsg(`Yetersiz Politik Puan — ${res.missingPP} PP eksik.`);
      } else if (res.reason === 'cooldown') {
        setFeedbackMsg(`Bu bakanlık bürokratik beklemede (${cooldownDays} gün kaldı).`);
      }
    };

    const handleUpgradeInstitution = (instId: string, instName: string) => {
      const res = ministryStore.upgradeInstitution(activeDef.key, instId);
      if (res.ok) {
        setFeedbackMsg(`${instName} kurumsal kapasite reformu başlatıldı.`);
      } else if (res.reason === 'insufficient-pp' && res.missingPP) {
        setFeedbackMsg(`Yetersiz Politik Puan — ${res.missingPP} PP eksik.`);
      } else if (res.reason === 'insufficient-treasury' && res.missingTreasury) {
        setFeedbackMsg(`Yetersiz Hazine Bütçesi — $${res.missingTreasury}M eksik.`);
      }
    };

    return (
      <section
        aria-label="Bakanlıklar ve Devlet Kurumları Yönetim Merkezi"
        data-testid="ministries-panel"
        className="hoi-panel pointer-events-auto flex max-h-[calc(100vh-80px)] w-[790px] max-w-[calc(100vw-92px)] flex-col overflow-hidden rounded-xl"
      >
        {/* Top Sticky Header with Live PP & Treasury Power Readout */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 bg-[#08101f]/95 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-slate-900/90 text-amber-300">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm font-bold tracking-wide text-slate-100">
                Bakanlıklar &amp; Devlet Kurumları
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                {playerCountry.name} · Stratejik Politika &amp; Kurumsal Kapasite Yönetimi
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Compact Live Resource Readout (unboxed typographic hierarchy) */}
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
        {feedbackMsg && (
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
          {/* Left Column: Scrollable Active Ministries Selector */}
          <aside
            aria-label="Aktif Bakanlıklar Listesi"
            className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-400/15 bg-[#060d1b]/80 p-2.5 md:w-[224px] md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0"
          >
            {minSnap.definitions.map((def) => {
              const isSelected = def.key === activeDef.key;
              const runtime = minSnap.states[def.key];
              const cd = runtime?.cooldownDays ?? 0;
              const upgradingCount = def.institutions.filter(
                (i) => (runtime?.institutions[i.id]?.upgradeRemainingDays ?? 0) > 0
              ).length;
              const avgLevel =
                def.institutions.reduce(
                  (sum, i) => sum + (runtime?.institutions[i.id]?.level ?? 1),
                  0
                ) / Math.max(1, def.institutions.length);
              const totalBonusLevels = def.institutions.reduce(
                (sum, i) => sum + Math.max(0, (runtime?.institutions[i.id]?.level ?? 1) - 1),
                0
              );

              return (
                <button
                  key={def.key}
                  type="button"
                  data-ministry-key={def.key}
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => setSelectedKey(def.key)}
                  className={`group flex min-w-[164px] shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none md:min-w-0 md:w-full ${
                    isSelected
                      ? 'border-sky-400/55 bg-sky-500/15 text-slate-50'
                      : 'border-slate-400/12 bg-slate-950/50 text-slate-300 hover:border-slate-400/30 hover:bg-slate-900/75'
                  }`}
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-400/15 bg-slate-900/90"
                    style={{ color: def.accentColor }}
                  >
                    {renderMinistryIcon(def.key, 'h-3.5 w-3.5')}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-bold text-slate-100">
                      {def.shortTitle}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">{def.ministerName}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-medium">
                      {cd > 0 ? (
                        <span className="font-mono-num text-amber-300">Bekleme: {cd}g</span>
                      ) : upgradingCount > 0 ? (
                        <span className="text-sky-300">Reform aktif</span>
                      ) : totalBonusLevels > 0 ? (
                        <span className="font-mono-num text-emerald-300">
                          Ort. Sv.{avgLevel.toFixed(1).replace('.', ',')}
                        </span>
                      ) : (
                        <span className="text-slate-500">Hazır · Sv.1</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Column: Minister Header + 3 Strategic Policies + Linked State Institutions */}
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {/* 1. Selected Ministry & Minister Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#060d1b]/80 p-3">
              <div className="flex min-w-0 items-center gap-3">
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

            {/* 2. Strategic Policy Stances (3 Radio Cards with +/- Balance) */}
            <section aria-labelledby="policy-section-heading" className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h4
                  id="policy-section-heading"
                  className="font-display text-[13px] font-bold tracking-wide text-slate-100"
                >
                  Yönetim Politikası (Artı / Eksi Dengesi)
                </h4>
                <span className="text-[10.5px] text-slate-400">
                  3 Stratejik Duruş · Politik Puan harcar
                </span>
              </div>

              <div role="radiogroup" aria-label={`${activeDef.title} Politikaları`} className="space-y-2">
                {activeDef.policies.map((policy) => {
                  const isActive = policy.id === activePolicy.id;
                  const missingPP = Math.max(0, Math.ceil(policy.ppCost - econSnap.politicalPower));
                  const canAfford = missingPP === 0;
                  const lockedByCooldown = !isActive && cooldownDays > 0;
                  const lockedByPP = !isActive && !lockedByCooldown && !canAfford;
                  const isDisabled = isActive || lockedByCooldown || lockedByPP;

                  return (
                    <button
                      key={policy.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      data-policy-id={policy.id}
                      disabled={isDisabled}
                      onClick={() => handleSelectPolicy(policy.id, policy.name)}
                      className={`block w-full rounded-lg border p-3 text-left transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                        isActive
                          ? 'cursor-default border-sky-400/65 bg-sky-500/14'
                          : isDisabled
                            ? 'cursor-not-allowed border-slate-400/12 bg-[#060d1b]/55 opacity-70'
                            : 'cursor-pointer border-slate-400/18 bg-[#060d1b]/80 hover:border-sky-400/45 hover:bg-[#0a162c]/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          {/* Radio Circle Indicator */}
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              isActive
                                ? 'border-sky-300 bg-sky-400 text-slate-950'
                                : 'border-slate-500 bg-slate-950'
                            }`}
                          >
                            {isActive && <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-xs font-bold text-slate-100">{policy.name}</span>
                              <span className="text-[10px] font-medium text-slate-400">
                                · {policy.stanceLabel}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                              {policy.description}
                            </p>
                          </div>
                        </div>

                        {/* Right Cost / Active / Locked Status */}
                        <div className="shrink-0 text-right">
                          {isActive ? (
                            <span className="text-[10.5px] font-bold whitespace-nowrap text-sky-300">
                              Yürürlükte
                            </span>
                          ) : lockedByCooldown ? (
                            <span className="font-mono-num inline-flex items-center gap-1 text-[10.5px] font-semibold whitespace-nowrap text-amber-300">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {cooldownDays}g bekle
                            </span>
                          ) : lockedByPP ? (
                            <div className="text-right">
                              <div className="font-mono-num inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap text-slate-300">
                                <Lock className="h-3 w-3 text-rose-400" aria-hidden="true" />
                                {policy.ppCost} PP
                              </div>
                              <div className="font-mono-num text-[9.5px] font-semibold whitespace-nowrap text-rose-400">
                                Eksik: {missingPP} PP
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

                      {/* Concrete Positive (+) & Negative (-) Effect Badges */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-6">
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

            {/* 3. Linked State Institutions & Capacity Upgrades (Level 1 -> 5) */}
            <section aria-labelledby="institutions-section-heading" className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h4
                  id="institutions-section-heading"
                  className="font-display text-[13px] font-bold tracking-wide text-slate-100"
                >
                  Bağlı Kurum ve Kuruluşlar
                </h4>
                <span className="text-[10.5px] text-slate-400">
                  Seviye 1–5 · Politik Puan + Bütçe Desteği
                </span>
              </div>

              <div className="space-y-2.5">
                {activeDef.institutions.map((inst) => {
                  const prog = activeRuntime?.institutions[inst.id] ?? {
                    level: 1,
                    upgradeRemainingDays: 0,
                    upgradeTotalDays: 0,
                  };
                  const tier = getUpgradeTierForLevel(prog.level);
                  const isUpgrading = prog.upgradeRemainingDays > 0;
                  const isMax = prog.level >= MAX_INSTITUTION_LEVEL;

                  const missingPP = tier
                    ? Math.max(0, Math.ceil(tier.ppCost - econSnap.politicalPower))
                    : 0;
                  const missingTreasury = tier
                    ? Math.max(0, Math.ceil(tier.treasuryCost - econSnap.treasury))
                    : 0;
                  const canUpgrade = !isUpgrading && !!tier && missingPP === 0 && missingTreasury === 0;

                  const progressPct =
                    isUpgrading && prog.upgradeTotalDays > 0
                      ? Math.round(
                          ((prog.upgradeTotalDays - prog.upgradeRemainingDays) /
                            prog.upgradeTotalDays) *
                            100
                        )
                      : 0;

                  return (
                    <div
                      key={inst.id}
                      data-institution-id={inst.id}
                      data-institution-level={prog.level}
                      className="rounded-lg border border-slate-400/15 bg-[#060d1b]/80 p-3"
                    >
                      {/* Top Row: Institution Identity + 5-Level Pips */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-slate-100">
                            {inst.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{inst.role}</div>
                        </div>

                        {/* Discrete 5-Tier Level Pips */}
                        <div className="shrink-0 text-right">
                          <div className="font-mono-num text-[10.5px] font-bold text-slate-200">
                            Seviye {prog.level}/{MAX_INSTITUTION_LEVEL}
                          </div>
                          <div
                            className="mt-1 flex items-center justify-end gap-1"
                            aria-label={`Kurum Seviyesi ${prog.level} / ${MAX_INSTITUTION_LEVEL}`}
                          >
                            {Array.from({ length: MAX_INSTITUTION_LEVEL }).map((_, idx) => {
                              const step = idx + 1;
                              const filled = step <= prog.level;
                              const inProgressStep = isUpgrading && step === prog.level + 1;
                              return (
                                <span
                                  key={step}
                                  className={`h-1.5 w-4 rounded-[2px] ${
                                    filled
                                      ? 'bg-emerald-400'
                                      : inProgressStep
                                        ? 'bg-amber-400'
                                        : 'bg-slate-800'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Middle Row: Current vs Next-Level Concrete Effects */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num inline-flex items-center rounded border border-emerald-400/30 bg-emerald-500/14 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Mevcut: {inst.perLevelPositiveLabel(prog.level)}
                        </span>
                        {prog.level > 1 && (
                          <span className="font-mono-num inline-flex items-center rounded border border-rose-400/30 bg-rose-500/14 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                            {inst.perLevelCostLabel(prog.level)}
                          </span>
                        )}
                        {tier && !isUpgrading && (
                          <span className="font-mono-num text-[10px] text-slate-400">
                            · Sv.{tier.toLevel}:{' '}
                            <span className="text-sky-300">
                              {inst.perLevelPositiveLabel(tier.toLevel)}
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Bottom Action / Reform Progress Area */}
                      <div className="mt-3 border-t border-slate-400/12 pt-2.5">
                        {isUpgrading ? (
                          <div data-testid={`inst-progress-${inst.id}`} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[10.5px]">
                              <span className="font-semibold text-amber-300">
                                Kurumsal Reform Sürüyor (Sv.{prog.level} → Sv.{prog.level + 1})
                              </span>
                              <span className="font-mono-num font-semibold text-slate-300">
                                {prog.upgradeRemainingDays} / {prog.upgradeTotalDays} gün kaldı
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-amber-400 transition-all"
                                style={{ width: `${Math.max(4, progressPct)}%` }}
                              />
                            </div>
                          </div>
                        ) : isMax ? (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Azami Kurumsal Kapasiteye Ulaşıldı (Seviye 5)</span>
                          </div>
                        ) : tier ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px]">
                              <span
                                className={
                                  missingPP > 0 ? 'font-bold text-rose-300' : 'font-semibold text-purple-300'
                                }
                              >
                                {tier.ppCost} PP
                              </span>
                              <span className="text-slate-600">·</span>
                              <span
                                className={
                                  missingTreasury > 0
                                    ? 'font-bold text-rose-300'
                                    : 'font-semibold text-amber-300'
                                }
                              >
                                ${tier.treasuryCost}M Bütçe
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">{tier.durationDays} gün reform</span>
                            </div>

                            <div className="flex items-center gap-2">
                              {(missingPP > 0 || missingTreasury > 0) && (
                                <span
                                  data-testid={`inst-shortfall-${inst.id}`}
                                  className="font-mono-num text-[10px] font-semibold text-rose-400"
                                >
                                  Eksik:{' '}
                                  {[
                                    missingPP > 0 ? `${missingPP} PP` : null,
                                    missingTreasury > 0 ? `$${missingTreasury}M` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' & ')}
                                </span>
                              )}

                              <button
                                type="button"
                                data-upgrade-inst={inst.id}
                                disabled={!canUpgrade}
                                onClick={() => handleUpgradeInstitution(inst.id, inst.name)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                                  canUpgrade
                                    ? 'cursor-pointer border-sky-400/55 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                                    : 'cursor-not-allowed border-slate-600/35 bg-slate-900/70 text-slate-500'
                                }`}
                              >
                                {canUpgrade ? (
                                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>Sv.{tier.toLevel} Yükselt</span>
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </section>
    );
  }
);

MinistriesPanel.displayName = 'MinistriesPanel';
