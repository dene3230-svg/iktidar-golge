import React, { useState } from 'react';
import {
  Check,
  Coins,
  Cpu,
  Eye,
  Handshake,
  Landmark,
  Scale,
  Shield,
  Swords,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CABINET_CANDIDATES,
  calculateMonthlyProjection,
} from '../game/simulation';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';
import type {
  CabinetState,
  CampaignState,
  CovertOperationDef,
  DiplomaticActionType,
  DiplomaticStatus,
  EconomyPolicy,
  GameBalanceConfig,
  MinistryTab,
  UnitTypeDef,
} from '../types/game';

interface MinistryPanelProps {
  activeTab: Exclude<MinistryTab, null | 'ministries'>;
  campaign: CampaignState;
  config: GameBalanceConfig;
  selectedProvinceId: string | null;
  onUpdateCabinet: (role: keyof CabinetState, memberName: string) => void;
  onUpdateEconomy: (patch: Partial<EconomyPolicy>) => void;
  onImfLoan: () => void;
  onRepayDebt: () => void;
  onToggleLaw: (lawId: string) => void;
  onDiplomaticAction: (targetCountryId: string, action: DiplomaticActionType) => void;
  onRecruitUnit: (provinceId: string, unitType: UnitTypeDef) => void;
  onUpgradeMilitaryTech: () => void;
  onFocusArmy: (armyId: string, provinceId: string) => void;
  onExecuteCovertOp: (op: CovertOperationDef, targetCountryId: string) => void;
  onClose: () => void;
}

const TAB_META: Record<
  Exclude<MinistryTab, null | 'ministries'>,
  { title: string; subtitle: string; Icon: React.ElementType }
> = {
  government: {
    title: 'Hükümet ve Liderlik',
    subtitle: '2026 Gerçek Devlet Verileri · Kabine Yönetimi',
    Icon: Landmark,
  },
  economy: {
    title: 'Ekonomi ve Bütçe',
    subtitle: 'Vergi Oranları · Merkez Bankası · Kamu Harcamaları',
    Icon: Coins,
  },
  laws: {
    title: 'Yasalar ve İç Politika',
    subtitle: 'KHK & Kanunlar · Toplumsal Destek Dengesi',
    Icon: Scale,
  },
  diplomacy: {
    title: 'Diplomasi ve Dış İlişkiler',
    subtitle: 'İttifaklar · Ticaret · Ambargo · Savaş İlanı',
    Icon: Handshake,
  },
  military: {
    title: 'Ordu ve Savunma Sanayii',
    subtitle: 'Birlik Üretimi · Askeri Teknoloji · Komuta Zinciri',
    Icon: Swords,
  },
  shadow: {
    title: 'Gölge Operasyonlar',
    subtitle: 'Derin Devlet İstihbaratı · Gizli Müdahaleler',
    Icon: Eye,
  },
};

const CABINET_LABELS: Record<keyof CabinetState, string> = {
  interior: 'İçişleri Bakanı',
  foreign: 'Dışişleri Bakanı',
  treasury: 'Hazine ve Maliye Bakanı',
  defense: 'Milli Savunma Bakanı',
  intelligence: 'İstihbarat Başkanı',
};

const DIPLO_STATUS_LABELS: Record<DiplomaticStatus, { label: string; color: string }> = {
  neutral: { label: 'Tarafsız', color: 'text-slate-400' },
  trade: { label: 'Ticaret Ortağı', color: 'text-[#38BDF8]' },
  non_aggression: { label: 'Saldırmazlık', color: 'text-emerald-300' },
  alliance: { label: 'Askeri İttifak', color: 'text-emerald-400' },
  embargo: { label: 'Ambargo', color: 'text-[#EAB308]' },
  war: { label: 'SAVAŞTA', color: 'text-rose-400' },
};

export const MinistryPanel: React.FC<MinistryPanelProps> = ({
  activeTab,
  campaign,
  config,
  selectedProvinceId,
  onUpdateCabinet,
  onUpdateEconomy,
  onImfLoan,
  onRepayDebt,
  onToggleLaw,
  onDiplomaticAction,
  onRecruitUnit,
  onUpgradeMilitaryTech,
  onFocusArmy,
  onExecuteCovertOp,
  onClose,
}) => {
  const player = campaign.countries[campaign.playerCountryId];
  const otherCountries = Object.values(campaign.countries).filter(
    (c) => c.id !== campaign.playerCountryId
  );
  const ownedProvinces = Object.values(campaign.cities).filter(
    (c) => c.countryId === campaign.playerCountryId
  );

  const defaultDeployProvince =
    selectedProvinceId &&
    campaign.cities[selectedProvinceId]?.countryId === campaign.playerCountryId
      ? selectedProvinceId
      : player?.capitalId ?? ownedProvinces[0]?.id ?? '';

  const [deployProvinceId, setDeployProvinceId] = useState<string>(defaultDeployProvince);
  const [shadowTargetId, setShadowTargetId] = useState<string>(otherCountries[0]?.id ?? '');

  if (!player) return null;

  const { title, subtitle, Icon } = TAB_META[activeTab];
  const proj = calculateMonthlyProjection(campaign, config);
  const playerArmies = campaign.armies.filter((a) => a.countryId === campaign.playerCountryId);

  const activeDeployId =
    campaign.cities[deployProvinceId]?.countryId === campaign.playerCountryId
      ? deployProvinceId
      : defaultDeployProvince;

  return (
    <aside
      aria-label={title}
      data-testid="ministry-panel"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[382px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* Header */}
      <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] border border-[#38BDF8]/40 bg-slate-900/90 text-[#38BDF8] shadow-inner">
            <Icon className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-slate-50">{title}</h2>
            <p className="truncate text-[10px] text-slate-400">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bakanlık panelini kapat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-slate-900/90 text-slate-300 hover:border-[#38BDF8]/65 hover:text-white cursor-pointer transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
        {/* 1. HÜKÜMET VE LİDERLİK (2026) */}
        {activeTab === 'government' && (
          <>
            <div className="rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-3">
              <div className="flex items-center gap-3">
                <div className="h-[68px] w-[56px] shrink-0 overflow-hidden rounded-[5px] border border-[#38BDF8]/45 bg-[#0B111E] shadow-md">
                  <LeaderPortrait
                    name={player.leaderName}
                    imageUrl={player.leaderImageUrl}
                    accentColor={player.color}
                    countryCode={player.code}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <CountryFlag
                      iso2={player.iso2}
                      title={player.name}
                      className="h-4 w-6 shrink-0 rounded-[2px] border border-slate-500/40"
                    />
                    <span className="text-[10px] uppercase tracking-wider text-[#38BDF8]">
                      {player.leaderTitle}
                    </span>
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold leading-tight text-slate-50">
                    {player.leaderName}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">{player.rulingParty}</div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-500/20 pt-2.5 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">Yönetim Sistemi</div>
                  <div className="font-medium text-slate-100">{player.regimeType}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">İdeolojik Hat</div>
                  <div className="font-medium text-slate-100">{player.ideology}</div>
                </div>
              </div>

              {player.oppositionParties.length > 0 && (
                <div className="mt-2.5 border-t border-slate-500/20 pt-2">
                  <div className="text-[10px] text-slate-400">Ana Muhalefet Partileri</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {player.oppositionParties.map((party) => (
                      <span
                        key={party}
                        className="rounded-[4px] border border-slate-600/35 bg-slate-900/90 px-2 py-0.5 text-[10px] text-slate-300"
                      >
                        {party}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Cabinet Appointments */}
            <div className="space-y-2">
              <div className="hoi-section-bar flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-semibold text-slate-200">
                <UserCheck className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Kabine Atamaları</span>
              </div>

              {(Object.keys(CABINET_CANDIDATES) as (keyof CabinetState)[]).map((role) => {
                const candidates = CABINET_CANDIDATES[role];
                const currentName = campaign.cabinet[role];
                const currentObj = candidates.find((c) => c.name === currentName) ?? candidates[0];

                return (
                  <div
                    key={role}
                    className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/88 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-200">
                        {CABINET_LABELS[role]}
                      </span>
                      <span className="text-[10px] text-emerald-400">{currentObj.bonusLabel}</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 gap-1">
                      {candidates.map((cand) => {
                        const active = cand.name === currentName;
                        return (
                          <button
                            key={cand.name}
                            type="button"
                            onClick={() => onUpdateCabinet(role, cand.name)}
                            className={`hoi-slot flex items-center justify-between rounded-[4px] px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                              active ? 'hoi-slot-active text-white' : 'text-slate-300'
                            }`}
                          >
                            <span className="font-medium">{cand.name}</span>
                            {active && <Check className="h-3.5 w-3.5 text-[#38BDF8]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* 2. EKONOMİ VE BÜTÇE */}
        {activeTab === 'economy' && (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <div className="aoh-metric-well rounded-[6px] p-2 text-center">
                <div className="text-[10px] text-slate-400">Aylık Bakiye</div>
                <div
                  className={`mt-0.5 font-mono-num text-sm font-bold ${
                    proj.treasuryDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {proj.treasuryDelta >= 0 ? '+' : ''}
                  {proj.treasuryDelta}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[6px] p-2 text-center">
                <div className="text-[10px] text-slate-400">Enflasyon</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#EAB308]">
                  %{campaign.economyPolicy.inflation.toFixed(1)}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[6px] p-2 text-center">
                <div className="text-[10px] text-slate-400">Dış Borç</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-rose-300">
                  ${campaign.economyPolicy.externalDebt}B
                </div>
              </div>
            </div>

            {/* IMF Loan & Debt Repayment */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onImfLoan}
                className="hoi-slot rounded-[5px] px-2.5 py-2 text-xs font-semibold text-[#EAB308] cursor-pointer"
              >
                IMF Kredisi Çek (+400)
              </button>
              <button
                type="button"
                disabled={player.treasury < 250 || campaign.economyPolicy.externalDebt <= 0}
                onClick={onRepayDebt}
                className="rounded-[5px] border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Dış Borç Öde (-250)
              </button>
            </div>

            {/* Tax & Central Bank Interest Sliders */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar px-3 py-1.5 text-xs font-semibold text-slate-200">
                Vergi & Para Politikası
              </div>
              <div className="p-3 space-y-2.5">
                {(
                  [
                    { key: 'incomeTax', label: 'Gelir Vergisi', min: 5, max: 45 },
                    { key: 'corporateTax', label: 'Kurumlar Vergisi', min: 5, max: 45 },
                    { key: 'vatTax', label: 'KDV Oranı', min: 5, max: 30 },
                    { key: 'interestRate', label: 'Merkez Bankası Faizi', min: 2, max: 60 },
                  ] as const
                ).map(({ key, label, min, max }) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">{label}</span>
                      <span className="font-mono-num font-bold text-[#EAB308]">
                        %{campaign.economyPolicy[key]}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={campaign.economyPolicy[key]}
                      onChange={(e) => onUpdateEconomy({ [key]: Number(e.target.value) })}
                      className="mt-1 h-1.5 w-full accent-[#EAB308] cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* 5 Budget Allocation Sliders */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar px-3 py-1.5 text-xs font-semibold text-slate-200">
                Kamu Bütçe Dağılımı
              </div>
              <div className="p-3 space-y-2.5">
                {(
                  [
                    { key: 'budgetEducation', label: 'Eğitim Bütçesi' },
                    { key: 'budgetHealth', label: 'Sağlık Bütçesi' },
                    { key: 'budgetDefense', label: 'Savunma Bütçesi' },
                    { key: 'budgetInfrastructure', label: 'Altyapı Yatırımları' },
                    { key: 'budgetRnd', label: 'Ar-Ge ve Teknoloji' },
                  ] as const
                ).map(({ key, label }) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">{label}</span>
                      <span className="font-mono-num font-semibold text-[#38BDF8]">
                        {campaign.economyPolicy[key]} Puan
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={campaign.economyPolicy[key]}
                      onChange={(e) => onUpdateEconomy({ [key]: Number(e.target.value) })}
                      className="mt-1 h-1.5 w-full accent-[#38BDF8] cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 3. YASALAR VE İÇ POLİTİKA */}
        {activeTab === 'laws' && (
          <>
            {/* 5 Social Groups Support */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 overflow-hidden">
              <div className="hoi-section-bar px-3 py-1.5 text-xs font-semibold text-slate-200">
                Toplumsal Kesimlerin Desteği
              </div>
              <div className="p-3 space-y-2">
                {(
                  [
                    { key: 'youth', label: 'Gençler' },
                    { key: 'workers', label: 'İşçiler ve Memurlar' },
                    { key: 'capital', label: 'Sermaye ve İş Dünyası' },
                    { key: 'conservatives', label: 'Muhafazakarlar' },
                    { key: 'seculars', label: 'Sekülerler' },
                  ] as const
                ).map(({ key, label }) => {
                  const val = campaign.socialGroups[key];
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300">{label}</span>
                        <span className="font-mono-num font-bold text-white">%{val}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full transition-all ${
                            val >= 60 ? 'bg-emerald-400' : val >= 42 ? 'bg-[#EAB308]' : 'bg-rose-500'
                          }`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Laws Toggle List */}
            <div className="space-y-2">
              <div className="hoi-section-bar rounded-[5px] px-2.5 py-1.5 text-xs font-semibold text-slate-200">
                Yürürlükteki Yasalar & KHK
              </div>
              {config.laws.map((law) => {
                const active = campaign.activeLawIds.includes(law.id);
                return (
                  <button
                    key={law.id}
                    type="button"
                    onClick={() => onToggleLaw(law.id)}
                    className={`hoi-slot w-full rounded-[5px] p-2.5 text-left transition-colors cursor-pointer ${
                      active ? 'hoi-slot-active' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{law.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {active ? 'Yürürlükte' : 'Pasif'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{law.description}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2 font-mono-num text-[10px] text-slate-300">
                      {law.monthlyTreasury !== 0 && (
                        <span>
                          Hazine {law.monthlyTreasury > 0 ? '+' : ''}
                          {law.monthlyTreasury}
                        </span>
                      )}
                      {law.monthlyStability !== 0 && (
                        <span>
                          İstikrar {law.monthlyStability > 0 ? '+' : ''}
                          {law.monthlyStability}
                        </span>
                      )}
                      {law.monthlyShadow !== 0 && (
                        <span>
                          Gölge {law.monthlyShadow > 0 ? '+' : ''}
                          {law.monthlyShadow}
                        </span>
                      )}
                      {law.monthlySupport !== 0 && (
                        <span>
                          Halk {law.monthlySupport > 0 ? '+' : ''}
                          {law.monthlySupport}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* 4. DİPLOMASİ VE DIŞ İLİŞKİLER */}
        {activeTab === 'diplomacy' && (
          <div className="space-y-2">
            <div className="hoi-section-bar flex items-center justify-between rounded-[5px] px-3 py-2 text-xs">
              <span className="text-slate-300">Mevcut Diplomasi Puanı</span>
              <span className="font-mono-num font-bold text-[#38BDF8]">
                {player.diplomacyPoints.toFixed(1)}
              </span>
            </div>

            {otherCountries.map((country) => {
              const rel = campaign.relations[country.id] ?? {
                countryId: country.id,
                score: 0,
                status: 'neutral' as DiplomaticStatus,
              };
              const statusMeta = DIPLO_STATUS_LABELS[rel.status];

              return (
                <div
                  key={country.id}
                  data-testid={`diplo-card-${country.id}`}
                  className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-9 w-7 shrink-0 overflow-hidden rounded-[3px] border border-slate-500/40 bg-[#0B111E]">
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
                        className="h-5 w-8 shrink-0 rounded-[2px] border border-slate-500/40"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-white">
                            {country.name}
                          </span>
                          {rel.casusBelli && rel.status !== 'war' && (
                            <span className="shrink-0 rounded-[3px] border border-rose-500/60 bg-rose-950/75 px-1 py-0.5 text-[8.5px] font-bold uppercase text-rose-200">
                              Casus Belli
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {country.leaderName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-[10px] font-bold ${statusMeta.color}`}>
                        {statusMeta.label}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-300">
                        İlişki: {rel.score > 0 ? '+' : ''}
                        {rel.score}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {rel.status !== 'war' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onDiplomaticAction(country.id, 'trade')}
                          className="rounded border border-[#38BDF8]/40 bg-sky-950/60 px-2 py-1 text-[10px] font-medium text-sky-200 hover:bg-sky-900/70 cursor-pointer"
                        >
                          Ticaret
                        </button>
                        <button
                          type="button"
                          onClick={() => onDiplomaticAction(country.id, 'non_aggression')}
                          className="rounded border border-emerald-500/35 bg-emerald-950/50 px-2 py-1 text-[10px] font-medium text-emerald-200 hover:bg-emerald-900/60 cursor-pointer"
                        >
                          Saldırmazlık
                        </button>
                        <button
                          type="button"
                          onClick={() => onDiplomaticAction(country.id, 'alliance')}
                          className="rounded border border-emerald-400/50 bg-emerald-950/70 px-2 py-1 text-[10px] font-medium text-emerald-300 hover:bg-emerald-900/80 cursor-pointer"
                        >
                          İttifak
                        </button>
                        <button
                          type="button"
                          onClick={() => onDiplomaticAction(country.id, 'embargo')}
                          className="rounded border border-[#EAB308]/45 bg-amber-950/55 px-2 py-1 text-[10px] font-medium text-amber-200 hover:bg-amber-900/65 cursor-pointer"
                        >
                          Ambargo
                        </button>
                        {!rel.casusBelli && (
                          <button
                            type="button"
                            onClick={() => onDiplomaticAction(country.id, 'fabricate_cb')}
                            data-testid={`fabricate-cb-${country.id}`}
                            className="rounded border border-[#EAB308]/60 bg-amber-950/75 px-2 py-1 text-[10px] font-semibold text-[#FDE047] hover:bg-amber-900/80 cursor-pointer"
                          >
                            Casus Belli Üret
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDiplomaticAction(country.id, 'war')}
                          data-testid={`declare-war-${country.id}`}
                          className="rounded border border-rose-500/60 bg-rose-950/75 px-2 py-1 text-[10px] font-semibold text-rose-200 hover:bg-rose-900/85 cursor-pointer"
                        >
                          {rel.casusBelli ? 'Savaş İlan Et (CB)' : 'Savaş İlanı'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDiplomaticAction(country.id, 'peace')}
                        className="rounded border border-emerald-500/50 bg-emerald-950/70 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-900/80 cursor-pointer"
                      >
                        Barış Antlaşması Teklif Et
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. ORDU VE SAVUNMA SANAYİİ */}
        {activeTab === 'military' && (
          <>
            {/* Military Tech Upgrade */}
            <div className="flex items-center justify-between gap-2 rounded-[6px] border border-slate-500/25 bg-[#0B111E]/90 p-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Cpu className="h-4 w-4 text-[#38BDF8]" />
                  <span>Askeri Teknoloji · Sv. {campaign.militaryTechLevel}</span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Her seviye tüm birliklerin taarruz gücünü +%12 artırır.
                </p>
              </div>
              <button
                type="button"
                disabled={player.techPoints < 20 || player.treasury < 180}
                onClick={onUpgradeMilitaryTech}
                className="shrink-0 rounded-[5px] border border-[#38BDF8]/50 bg-sky-950/75 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:border-[#38BDF8] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Geliştir (20 Tek · 180)
              </button>
            </div>

            {/* Deployment Province Selector */}
            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 p-2.5">
              <label className="block text-[11px] font-semibold text-slate-200">
                Konuşlandırma Eyaleti
                <select
                  value={activeDeployId}
                  onChange={(e) => setDeployProvinceId(e.target.value)}
                  className="mt-1.5 w-full rounded-[4px] border border-slate-500/30 bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                >
                  {ownedProvinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.isCapital ? '(Başkent)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Unit Recruitment List */}
            <div className="space-y-1.5">
              <div className="hoi-section-bar rounded-[5px] px-2.5 py-1.5 text-xs font-semibold text-slate-200">
                Yeni Birlik Eğitimi
              </div>
              {config.unitTypes.map((unit) => {
                const canAfford =
                  player.treasury >= unit.costGold && player.manpower >= unit.costManpower;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    disabled={!canAfford || !activeDeployId}
                    onClick={() => onRecruitUnit(activeDeployId, unit)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[5px] border p-2.5 text-left transition-colors ${
                      canAfford
                        ? 'hoi-slot cursor-pointer'
                        : 'border-slate-800 bg-[#0B111E]/60 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{unit.name}</span>
                        <span className="rounded bg-emerald-500/20 border border-emerald-400/30 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-300">
                          +{unit.power} Güç
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-400">{unit.description}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono-num text-[10px]">
                      <div className="font-bold text-[#EAB308]">{unit.costGold} Altın</div>
                      <div className="text-slate-400">{unit.costManpower} Nüfus</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Player Armies */}
            <div className="space-y-1.5">
              <div className="hoi-section-bar rounded-[5px] px-2.5 py-1.5 text-xs font-semibold text-slate-200">
                Aktif Ordular ({playerArmies.length})
              </div>
              {playerArmies.map((army) => {
                const prov = campaign.cities[army.provinceId];
                return (
                  <button
                    key={army.id}
                    type="button"
                    onClick={() => onFocusArmy(army.id, army.provinceId)}
                    className="hoi-slot flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{army.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {prov?.name ?? army.provinceId} · {army.commanderName}
                      </div>
                    </div>
                    <span className="rounded border border-emerald-400/50 bg-emerald-600/80 px-2 py-0.5 font-mono-num text-xs font-bold text-white">
                      {army.strength}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* 6. GÖLGE OPERASYONLAR VE İSTİHBARAT */}
        {activeTab === 'shadow' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="aoh-metric-well rounded-[6px] p-2 text-center">
                <div className="text-[10px] text-slate-400">Gölge Etkisi</div>
                <div className="font-mono-num text-sm font-bold text-rose-400">
                  %{player.shadowInfluence}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[6px] p-2 text-center">
                <div className="text-[10px] text-slate-400">İstihbarat Ağı</div>
                <div className="font-mono-num text-sm font-bold text-[#EAB308]">
                  %{player.intelNetwork}
                </div>
              </div>
            </div>

            <div className="rounded-[6px] border border-slate-500/20 bg-[#0B111E]/90 p-2.5">
              <label className="block text-[11px] font-semibold text-slate-200">
                Hedef Devlet
                <select
                  value={shadowTargetId}
                  onChange={(e) => setShadowTargetId(e.target.value)}
                  className="mt-1.5 w-full rounded-[4px] border border-slate-500/30 bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                >
                  {otherCountries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — İstikrar %{c.stability} · Gölge %{c.shadowInfluence}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-1.5">
              {config.covertOperations.map((op) => {
                const canAfford =
                  player.treasury >= op.costTreasury && player.intelNetwork >= op.costIntel;
                return (
                  <button
                    key={op.id}
                    type="button"
                    disabled={!canAfford || !shadowTargetId}
                    onClick={() => onExecuteCovertOp(op, shadowTargetId)}
                    className={`w-full rounded-[5px] border p-2.5 text-left transition-colors ${
                      canAfford
                        ? 'hoi-slot cursor-pointer'
                        : 'border-slate-800 bg-[#0B111E]/60 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Shield className="h-3.5 w-3.5 text-rose-400" />
                        {op.name}
                      </span>
                      <span className="font-mono-num text-[10px] text-[#EAB308]">
                        {op.costTreasury} Altın · %{op.costIntel} İst.
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">{op.description}</p>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
