import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, X } from 'lucide-react';
import type { AiWorldEconomySnapshot, AiWorldEconomyStore } from '../game/aiWorldEconomyStore';
import {
  computeTaxImpact,
  DEFAULT_TAX_RATES,
  getTradeSuppliersForResource,
  INDUSTRIAL_BUILD_SPECS,
  TAX_SLIDER_DEFS,
  type FacilityBuildType,
  type MapBuildToolId,
  type SupplyResourceId,
  type TaxRates,
  type TaxSliderKey,
} from '../game/economyData';
import type {
  EconomyActionResult,
  EconomyManagementSnapshot,
  EconomyStore,
  ExtendedSupplyBalance,
  SupplyResourceBalance,
} from '../game/economyStore';
import {
  CONSUMER_FACTORY_ORDER,
  CONSUMER_FACTORY_SPECS,
  formatPowerGW,
  getExtendedSuppliersForItem,
  POWER_PLANT_ORDER,
  POWER_PLANT_SPECS,
  type ConsumerFactoryId,
  type ExtendedSupplyId,
  type PowerPlantId,
} from '../game/powerAndNeedsData';
import { isLandlockedCountry } from '../game/worldCountryCatalog';
import type { CountryData, EconomySnapshot } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { FacilityImageCard } from './FacilityImageCard';

export type EconomyModalKind = 'tax' | 'facilities' | 'resources' | 'trade';
export type FacilityModalTab = 'industry' | 'power' | 'consumer';
export type SupplyFilterId = 'all' | 'power' | 'hightech' | 'basic_needs' | 'raw';

interface EconomyModalsProps {
  activeModal: EconomyModalKind;
  initialFacilityTab?: FacilityModalTab;
  initialSupplyFilter?: SupplyFilterId;
  initialExpandedRes?: SupplyResourceId | null;
  initialExpandedExt?: ExtendedSupplyId | null;
  playerCountry: CountryData;
  economyStore: EconomyStore;
  econSnap: EconomySnapshot;
  mgmt: EconomyManagementSnapshot;
  aiWorldStore?: AiWorldEconomyStore;
  aiSnap: AiWorldEconomySnapshot;
  feedback: { kind: 'ok' | 'err'; text: string } | null;
  onFeedback: (fb: { kind: 'ok' | 'err'; text: string } | null) => void;
  onSwitchModal: (next: EconomyModalKind, opts?: {
    facilityTab?: FacilityModalTab;
    supplyFilter?: SupplyFilterId;
    expandedRes?: SupplyResourceId | null;
    expandedExt?: ExtendedSupplyId | null;
  }) => void;
  onLaunchMapBuild: (tool: MapBuildToolId) => void;
  onClose: () => void;
}

function formatTreasuryDelta(val: number): string {
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toFixed(1).replace('.', ',')}M/g`;
}

function formatSignedPct(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}%${val.toFixed(1).replace('.', ',')}`;
}

function getRichnessLabel(tier: SupplyResourceBalance['endowment']['richnessTier']): {
  label: string;
  cls: string;
} {
  switch (tier) {
    case 'abundant':
      return { label: 'Bol Rezerv', cls: 'text-emerald-300' };
    case 'strong':
      return { label: 'Güçlü Rezerv', cls: 'text-sky-300' };
    case 'limited':
      return { label: 'Sınırlı Rezerv', cls: 'text-amber-300' };
    case 'none':
      return { label: 'Ülke Topraklarında Yok', cls: 'text-rose-300' };
  }
}

const MODAL_META: Record<EconomyModalKind, { title: string; subtitle: string; maxWidth: string }> = {
  tax: {
    title: 'Makroekonomi & Vergi Tarifeleri',
    subtitle: 'Beş vergi kalemini %0 ile %50 arasında manuel ayarlayın ve canlı mali etkiyi yönetin.',
    maxWidth: 'max-w-[920px]',
  },
  facilities: {
    title: 'Tesis & Fabrika Kur',
    subtitle: 'Fotoğraflı ulusal tesis kataloğundan seçim yapıp haritada uygun ile doğrudan kurun.',
    maxWidth: 'max-w-[1040px]',
  },
  resources: {
    title: 'Maden & Enerji Sahaları',
    subtitle: 'Ülkenizin jeolojik rezervlerine göre maden, petrol, doğalgaz ve bor rafinerileri kurun.',
    maxWidth: 'max-w-[1040px]',
  },
  trade: {
    title: 'Ticaret & Tedarik Zinciri',
    subtitle: 'Küresel AI pazarında ticaret anlaşmaları imzalayın, otomatik ithalat ve ihracatı yönetin.',
    maxWidth: 'max-w-[1060px]',
  },
};

export const EconomyModals: React.FC<EconomyModalsProps> = ({
  activeModal,
  initialFacilityTab = 'industry',
  initialSupplyFilter = 'all',
  initialExpandedRes = 'oil',
  initialExpandedExt = 'microchips',
  playerCountry,
  economyStore,
  econSnap,
  mgmt,
  aiWorldStore,
  aiSnap,
  feedback,
  onFeedback,
  onSwitchModal,
  onLaunchMapBuild,
  onClose,
}) => {
  const isLandlocked = isLandlockedCountry(playerCountry.id);

  // Tax modal draft state
  const [draftTaxRates, setDraftTaxRates] = useState<TaxRates>(() => ({ ...mgmt.taxRates }));
  // Facilities modal 3-tab state
  const [facilityTab, setFacilityTab] = useState<FacilityModalTab>(initialFacilityTab);
  // Trade modal filters & drawers
  const [supplyFilter, setSupplyFilter] = useState<SupplyFilterId>(initialSupplyFilter);
  const [expandedImportRes, setExpandedImportRes] = useState<SupplyResourceId | null>(
    initialExpandedRes
  );
  const [expandedExtId, setExpandedExtId] = useState<ExtendedSupplyId | null>(initialExpandedExt);

  useEffect(() => {
    setDraftTaxRates({ ...mgmt.taxRates });
  }, [mgmt.countryId, activeModal]);

  useEffect(() => {
    setFacilityTab(initialFacilityTab);
  }, [initialFacilityTab]);

  useEffect(() => {
    setSupplyFilter(initialSupplyFilter);
  }, [initialSupplyFilter]);

  useEffect(() => {
    if (initialExpandedRes !== undefined) setExpandedImportRes(initialExpandedRes);
  }, [initialExpandedRes]);

  useEffect(() => {
    if (initialExpandedExt !== undefined) setExpandedExtId(initialExpandedExt);
  }, [initialExpandedExt]);

  // Escape closes modal cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const draftTaxPreview = useMemo(
    () => computeTaxImpact(draftTaxRates, mgmt.baseDailyFiscalRevenue),
    [draftTaxRates, mgmt.baseDailyFiscalRevenue]
  );

  const taxHasChanges =
    draftTaxRates.income !== mgmt.taxRates.income ||
    draftTaxRates.corporate !== mgmt.taxRates.corporate ||
    draftTaxRates.vat !== mgmt.taxRates.vat ||
    draftTaxRates.tariffs !== mgmt.taxRates.tariffs ||
    draftTaxRates.wealth !== mgmt.taxRates.wealth;

  const stockpilesById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of econSnap.resources) {
      map[r.id] = r.stockpile;
    }
    return map;
  }, [econSnap.resources]);

  const activeAgreementSet = useMemo(
    () => new Set(mgmt.activeAgreementIds),
    [mgmt.activeAgreementIds]
  );
  const disruptedPartnerSet = useMemo(
    () => new Set(mgmt.disruptedPartnerIds),
    [mgmt.disruptedPartnerIds]
  );

  const handleActionResult = (res: EconomyActionResult, successText: string) => {
    if (res.ok) {
      onFeedback({ kind: 'ok', text: successText });
    } else {
      onFeedback({
        kind: 'err',
        text: res.detail ?? 'Bu işlem mevcut kaynaklar veya kurallar nedeniyle gerçekleştirilemedi.',
      });
    }
  };

  const updateDraftTax = (key: TaxSliderKey, value: number) => {
    const clamped = Math.max(0, Math.min(50, Math.round(value)));
    setDraftTaxRates((prev) => ({ ...prev, [key]: clamped }));
  };

  const handleApplyTaxRates = () => {
    economyStore.applyTaxRates(draftTaxRates);
    onFeedback({
      kind: 'ok',
      text: `Yeni vergi tarifesi yürürlüğe girdi (${formatTreasuryDelta(draftTaxPreview.netDailyTaxDelta)} etki).`,
    });
  };

  const handleResetTaxDraft = () => {
    setDraftTaxRates({ ...DEFAULT_TAX_RATES });
    economyStore.applyTaxRates(DEFAULT_TAX_RATES);
    onFeedback({ kind: 'ok', text: 'Tüm vergi oranları 2026 dengeli taban tarifeye sıfırlandı.' });
  };

  const handleQuickIndustrial = (type: FacilityBuildType) => {
    const targetProv =
      type === 'shipyard'
        ? mgmt.provinces.find((p) => p.coastal) ?? mgmt.provinces[0]
        : mgmt.provinces[0];
    if (!targetProv) return;
    const spec = INDUSTRIAL_BUILD_SPECS[type];
    const res = economyStore.queueIndustrialConstruction(type, targetProv.id);
    handleActionResult(res, `${spec.label} (${targetProv.name}) inşaat kuyruğuna eklendi.`);
  };

  const handleQuickPowerPlant = (plantId: PowerPlantId) => {
    const spec = POWER_PLANT_SPECS[plantId];
    const res = economyStore.queuePowerPlant(plantId);
    handleActionResult(
      res,
      `${spec.label} (+${(spec.capacityMW / 1000).toFixed(1).replace('.', ',')} GW) inşaat kuyruğuna eklendi.`
    );
  };

  const handleQuickConsumerFactory = (factoryId: ConsumerFactoryId) => {
    const spec = CONSUMER_FACTORY_SPECS[factoryId];
    const res = economyStore.queueConsumerFactory(factoryId);
    handleActionResult(res, `${spec.label} (+${spec.dailyOutputUnits}/g) inşaat kuyruğuna eklendi.`);
  };

  const handleQuickResourceFacility = (bal: SupplyResourceBalance) => {
    const res = economyStore.queueResourceFacility(bal.endowment.id);
    handleActionResult(
      res,
      `${bal.endowment.facilityName} (Faz ${bal.facilityLevel + bal.queuedFacilities + 1}) inşası başlatıldı.`
    );
  };

  const handleSignAgreement = (partnerId: string, partnerName: string) => {
    const aiEval = aiWorldStore?.evaluateTradeProposal(playerCountry, partnerId);
    const res = economyStore.signTradeAgreement(partnerId);
    handleActionResult(
      res,
      aiEval?.accepted
        ? `${aiEval.reason} (+12 İlişki, %12 indirim ve Oto İthalat açıldı).`
        : `${partnerName} ile Ticaret Anlaşması imzalandı (+12 İlişki, %12 gümrük indirimi ve Otomatik İthalat erişimi).`
    );
  };

  const handleBindAutoImport = (
    resourceId: SupplyResourceId,
    partnerId: string,
    partnerName: string,
    resShortName: string
  ) => {
    const res = economyStore.bindAutoImport(resourceId, partnerId);
    handleActionResult(
      res,
      `${resShortName} için ${partnerName} Otomatik İthalat hattına bağlandı.`
    );
  };

  const handleImportClick = (
    resourceId: SupplyResourceId,
    partnerId: string,
    partnerName: string
  ) => {
    const res = economyStore.addImportContract(resourceId, partnerId, 15);
    handleActionResult(res, `${partnerName} ile günlük +15 birim sabit ithalat eklendi.`);
  };

  const handleBindExtendedAutoImport = (
    itemId: ExtendedSupplyId,
    partnerId: string,
    partnerName: string,
    shortName: string
  ) => {
    const res = economyStore.bindExtendedAutoImport(itemId, partnerId);
    handleActionResult(
      res,
      `${shortName} için ${partnerName} Otomatik İthalat hattına bağlandı.`
    );
  };

  const meta = MODAL_META[activeModal];
  const concreteStock = stockpilesById.concrete ?? 0;
  const steelStock = stockpilesById.steel ?? 0;
  const timberStock = stockpilesById.timber ?? 0;
  const grid = mgmt.powerGrid;
  const queueFull = mgmt.constructionQueue.length >= mgmt.maxConcurrentConstructions;

  const modalNode = (
    <div
      role="presentation"
      data-testid="economy-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[16px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="economy-modal-title"
        data-testid={`economy-modal-${activeModal}`}
        className={`flex max-h-[88vh] w-full ${meta.maxWidth} flex-col overflow-hidden rounded-2xl border border-slate-400/25 bg-[#071021]/96 shadow-[0_24px_80px_rgba(2,6,23,0.92)]`}
      >
        {/* Sticky Glass Modal Header (Single-row, X anchored top-right) */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-400/18 bg-[#09152b]/95 px-6 py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <CountryFlag
              iso2={playerCountry.iso2}
              title={playerCountry.name}
              className="h-7 w-10 shrink-0 rounded-[3px] border border-white/20 shadow-sm"
            />
            <div className="min-w-0">
              <div className="truncate text-[11px] font-medium text-sky-300">
                {playerCountry.name} · Ekonomi &amp; Sanayi Yönetim Merkezi
              </div>
              <h2
                id="economy-modal-title"
                className="font-display truncate text-base font-bold text-slate-50"
              >
                {meta.title}
              </h2>
              <p className="mt-0.5 truncate text-xs text-slate-400">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Compact Fiscal & Grid Strip (Always fits single-row on desktop) */}
            <div className="hidden items-center gap-3.5 rounded-xl border border-slate-400/15 bg-slate-950/65 px-3.5 py-2 text-xs md:flex">
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Hazine</div>
                <div className="font-mono-num whitespace-nowrap font-bold text-amber-300">
                  ${Math.round(econSnap.treasury).toLocaleString('tr-TR')}M{' '}
                  <span
                    className={
                      econSnap.dailyTreasuryDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }
                  >
                    ({formatTreasuryDelta(econSnap.dailyTreasuryDelta)})
                  </span>
                </div>
              </div>
              <div className="h-6 w-px bg-slate-400/15" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Elektrik Şebekesi</div>
                <div
                  className={`font-mono-num whitespace-nowrap font-bold ${
                    grid.blackoutActive
                      ? 'text-rose-300'
                      : grid.loadPct >= 90
                        ? 'text-amber-200'
                        : 'text-emerald-300'
                  }`}
                >
                  {formatPowerGW(grid.totalCapacityMW)} / {formatPowerGW(grid.totalDemandMW)}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="close-economy-modal"
              onClick={onClose}
              aria-label="Pencereyi Kapat"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-400/20 bg-slate-900/75 text-slate-300 transition-colors hover:border-slate-300/40 hover:bg-slate-800 hover:text-white focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Modal Action Feedback Banner */}
        {feedback && (
          <div
            role="status"
            data-testid="economy-modal-feedback"
            className={`flex shrink-0 items-center justify-between gap-3 border-b px-6 py-2.5 text-xs font-medium ${
              feedback.kind === 'ok'
                ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400/30 bg-rose-500/15 text-rose-100'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => onFeedback(null)}
              className="cursor-pointer text-[11px] font-semibold opacity-80 hover:opacity-100"
            >
              Kapat
            </button>
          </div>
        )}

        {/* ==================== MODAL 2 & 3 SUB-HEADER: TABS / STOCKPILES ==================== */}
        {activeModal === 'facilities' && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 bg-[#081326] px-6 py-3">
            <div
              role="tablist"
              aria-label="Tesis Kategorileri"
              className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-950/80 p-1"
            >
              {(
                [
                  { id: 'industry', label: 'Sanayi & Tersane (3)' },
                  { id: 'power', label: 'Enerji Santralleri (5)' },
                  { id: 'consumer', label: 'Gıda, Kıyafet & İlaç Fabrikaları (3)' },
                ] as Array<{ id: FacilityModalTab; label: string }>
              ).map((tab) => {
                const active = facilityTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-facility-tab={tab.id}
                    aria-selected={active}
                    onClick={() => setFacilityTab(tab.id)}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none ${
                      active
                        ? 'bg-sky-500/25 text-white shadow-sm ring-1 ring-sky-400/45'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="font-mono-num text-xs text-slate-400">
              Stok:{' '}
              <strong className="text-slate-200">
                {concreteStock}B · {steelStock}Ç · {timberStock}K
              </strong>{' '}
              · Kuyruk:{' '}
              <strong className={queueFull ? 'text-amber-300' : 'text-slate-100'}>
                {mgmt.constructionQueue.length}/{mgmt.maxConcurrentConstructions}
              </strong>{' '}
              · Hız: <strong className="text-sky-300">%{econSnap.constructionSpeedPct}</strong>
            </div>
          </div>
        )}

        {activeModal === 'resources' && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 bg-[#081326] px-6 py-2.5 text-xs text-slate-400">
            <span>
              Haritada uygun maden havzasını seçmek için karttaki{' '}
              <strong className="text-emerald-300">Haritada İl Seç &amp; Kur</strong> butonunu
              kullanın.
            </span>
            <span className="font-mono-num">
              İnşaat Stokları:{' '}
              <strong className="text-slate-200">
                {concreteStock} Beton · {steelStock} Çelik · {timberStock} Kereste
              </strong>
            </span>
          </div>
        )}

        {/* ==================== SCROLLABLE MODAL BODY ==================== */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {/* ---------- 1. VERGİLERİ YÖNET MODAL ---------- */}
          {activeModal === 'tax' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  Mevcut Günlük Vergi Geliri:{' '}
                  <strong className="font-mono-num text-emerald-300">
                    +${mgmt.dailyTaxRevenue.toFixed(1).replace('.', ',')}M/g
                  </strong>{' '}
                  · Kamu Borcu/GSYİH:{' '}
                  <strong className="font-mono-num text-slate-100">
                    %{mgmt.macro.publicDebtToGdpPct.toFixed(1).replace('.', ',')}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={handleResetTaxDraft}
                  className="cursor-pointer rounded-lg border border-slate-500/35 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
                >
                  Varsayılan Tarifeye Sıfırla
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
                {/* Left: 5 Individual Tax Sliders */}
                <div className="space-y-3">
                  {TAX_SLIDER_DEFS.map((def) => {
                    const val = draftTaxRates[def.key];
                    const appliedVal = mgmt.taxRates[def.key];
                    const changed = val !== appliedVal;
                    return (
                      <div
                        key={def.key}
                        className="rounded-xl border border-slate-400/18 bg-slate-900/65 px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`modal-tax-slider-${def.key}`}
                            className="text-xs font-bold text-slate-100"
                          >
                            {def.label}
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`${def.shortLabel} azalt`}
                              onClick={() => updateDraftTax(def.key, val - 2)}
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-slate-600/50 bg-slate-950 text-slate-300 hover:border-sky-400/50 hover:text-white"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span
                              data-tax-value={def.key}
                              className={`font-mono-num min-w-[44px] text-center text-sm font-bold ${
                                changed ? 'text-amber-300' : 'text-sky-200'
                              }`}
                            >
                              %{val}
                            </span>
                            <button
                              type="button"
                              aria-label={`${def.shortLabel} artır`}
                              onClick={() => updateDraftTax(def.key, val + 2)}
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-slate-600/50 bg-slate-950 text-slate-300 hover:border-sky-400/50 hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <input
                          id={`modal-tax-slider-${def.key}`}
                          data-tax-slider={def.key}
                          type="range"
                          min={0}
                          max={50}
                          step={1}
                          value={val}
                          onChange={(e) => updateDraftTax(def.key, Number(e.target.value))}
                          className="mt-2.5 h-1.5 w-full cursor-pointer accent-sky-400"
                        />

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-emerald-300/90">{def.positiveEffect}</span>
                          <span className="text-rose-300/90">{def.negativeEffect}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right: Live Tariff Impact Summary */}
                <div className="flex flex-col justify-between rounded-xl border border-sky-400/25 bg-[#09152b]/90 p-5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Canlı Tarife Etkisi
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Değişiklikler yürürlüğe konduğunda hazine, istikrar ve sanayi hızı anında
                      güncellenir.
                    </p>

                    <div className="mt-4 divide-y divide-slate-400/12 border-y border-slate-400/12 text-xs">
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">Net Günlük Vergi Geliri</span>
                        <span
                          data-testid="tax-preview-revenue"
                          className="font-mono-num font-bold text-emerald-300"
                        >
                          +${draftTaxPreview.estimatedDailyTaxTotal.toFixed(1).replace('.', ',')}M/g (
                          {formatTreasuryDelta(draftTaxPreview.netDailyTaxDelta)})
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">Halk Memnuniyeti &amp; İstikrar</span>
                        <span
                          className={`font-mono-num font-bold ${
                            draftTaxPreview.stabilityDelta >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {draftTaxPreview.stabilityDelta > 0 ? '+' : ''}
                          {draftTaxPreview.stabilityDelta}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">Sanayi İnşaat Hızı</span>
                        <span
                          className={`font-mono-num font-bold ${
                            draftTaxPreview.constructionSpeedPctDelta >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {draftTaxPreview.constructionSpeedPctDelta > 0 ? '+' : ''}
                          {draftTaxPreview.constructionSpeedPctDelta}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">Enflasyon (TÜFE) Etkisi</span>
                        <span
                          className={`font-mono-num font-bold ${
                            draftTaxPreview.inflationDelta <= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSignedPct(draftTaxPreview.inflationDelta)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">GSYİH Büyüme Etkisi</span>
                        <span
                          className={`font-mono-num font-bold ${
                            draftTaxPreview.growthPctDelta >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSignedPct(draftTaxPreview.growthPctDelta)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-slate-300">Ticaret Ortakları İlişkisi</span>
                        <span
                          className={`font-mono-num font-bold ${
                            draftTaxPreview.tradeRelationDelta >= 0
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }`}
                        >
                          {draftTaxPreview.tradeRelationDelta > 0 ? '+' : ''}
                          {draftTaxPreview.tradeRelationDelta}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="apply-tax-rates"
                    disabled={!taxHasChanges}
                    onClick={handleApplyTaxRates}
                    className={`mt-5 w-full rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
                      taxHasChanges
                        ? 'cursor-pointer border-emerald-400/55 bg-emerald-500/22 text-emerald-50 hover:bg-emerald-500/32'
                        : 'cursor-not-allowed border-slate-700 bg-slate-900/75 text-slate-500'
                    }`}
                  >
                    {taxHasChanges
                      ? 'Vergi Tarifesini Yürürlüğe Koy'
                      : 'Aktif Tarife Yürürlükte'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- 2. TESİS & FABRİKA KUR MODAL (3 KATEGORİ SEKMESİ + GERÇEK FOTOĞRAFLAR) ---------- */}
          {activeModal === 'facilities' && (
            <>
              {/* Tab A: Sanayi & Tersane (3) */}
              {facilityTab === 'industry' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(['civilian', 'military', 'shipyard'] as FacilityBuildType[]).map((type) => {
                    const spec = INDUSTRIAL_BUILD_SPECS[type];
                    const owned =
                      type === 'civilian'
                        ? econSnap.civilianFactories
                        : type === 'military'
                          ? econSnap.militaryFactories
                          : econSnap.shipyards;
                    const lockedShipyard = type === 'shipyard' && isLandlocked;
                    const titleMap: Record<FacilityBuildType, string> = {
                      civilian: 'Sivil Fabrika (Organize Sanayi Bölgesi)',
                      military: 'Askeri Fabrika (Savunma Sanayii Tesisi)',
                      shipyard: 'Tersane (Denizcilik & Gemi İnşa)',
                    };
                    const regionMap: Record<FacilityBuildType, string> = {
                      civilian: 'Ülkenin tüm uygun sanayi illerine kurulabilir · +1,2 GW tüketim',
                      military: 'Savunma ve sanayi altyapısı güçlü illerde hız bonusu sağlar',
                      shipyard: lockedShipyard
                        ? 'Denize kıyısı olmayan ülkelerde tersane inşa edilemez'
                        : 'Yalnızca denize kıyısı olan sahil illerine kurulabilir (İstanbul, İzmir, Kocaeli, Mersin vb.)',
                    };

                    return (
                      <FacilityImageCard
                        key={type}
                        toolId={type}
                        cardTestId={`industrial-card-${type}`}
                        title={titleMap[type]}
                        subtitle={
                          type === 'civilian'
                            ? 'Sivil Üretim & Vergi Tabanı'
                            : type === 'military'
                              ? 'Zırhlı, Mühimmat & Savunma Hattı'
                              : 'Kuru Havuz & Donanma Tersanesi'
                        }
                        description={spec.effectsSummary}
                        countLabel={`${owned} Mevcut`}
                        outputLabel={
                          type === 'civilian'
                            ? '+%6 İnşaat & Vergi'
                            : type === 'military'
                              ? '+1 Askeri Üretim Hattı'
                              : '+1 Deniz İnşa Kızağı'
                        }
                        durationLabel={`${spec.buildDays} gün`}
                        costSummary={`$${spec.treasuryCost}M · ${spec.concreteCost} Beton · ${spec.steelCost} Çelik${spec.timberCost > 0 ? ` · ${spec.timberCost} Kereste` : ''}`}
                        regionNote={regionMap[type]}
                        locked={lockedShipyard}
                        lockReason={
                          lockedShipyard
                            ? 'Denize kıyısı olmayan ülkelerde tersane inşa edilemez.'
                            : undefined
                        }
                        lockNoticeTestId={
                          lockedShipyard ? 'shipyard-blocked-notice' : undefined
                        }
                        primaryLabel={
                          lockedShipyard ? 'Denize Kıyısız Ülke' : 'Haritada İl Seç & Kur'
                        }
                        primaryTestId={`launch-map-build-${type}`}
                        onLaunchMapBuild={() => onLaunchMapBuild(type)}
                        secondaryLabel={lockedShipyard ? undefined : 'Hızlı Kur'}
                        secondaryDisabled={queueFull}
                        secondaryTestId={`quick-build-${type}`}
                        onSecondaryAction={
                          lockedShipyard ? undefined : () => handleQuickIndustrial(type)
                        }
                      />
                    );
                  })}
                </div>
              )}

              {/* Tab B: Enerji Santralleri (5) */}
              {facilityTab === 'power' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {POWER_PLANT_ORDER.map((plantId) => {
                    const spec = POWER_PLANT_SPECS[plantId];
                    const owned = grid.plantCounts[plantId] ?? 0;
                    const gw = (spec.capacityMW / 1000).toFixed(1).replace('.', ',');
                    const regionNote =
                      plantId === 'power_hydro'
                        ? 'Yalnızca nehir ve dağlık havzalara kurulabilir (Fırat, Dicle, Çoruh vb.)'
                        : plantId === 'power_nuclear'
                          ? isLandlocked
                            ? 'Yüksek soğutma kapasiteli nehir/göl havzalarına kurulabilir · 6/g Uranyum'
                            : 'Soğutma suyu için kıyı illerine kurulabilir (Mersin, Sinop, Kırklareli vb.) · 6/g Uranyum'
                          : plantId === 'power_coal'
                            ? 'Linyit havzalarında (+%16 hız: Kütahya, Muğla, K.Maraş, Manisa, Zonguldak) veya uygun illerde kurulabilir'
                            : plantId === 'power_solar_wind'
                              ? 'Yakıt gerektirmez · Yüksek güneş/rüzgâr illerinde +%18 hız bonusu'
                              : 'Tüm sanayi ve kent illerine hızlıca kurulabilir · 8/g Doğalgaz tüketir';

                    return (
                      <FacilityImageCard
                        key={plantId}
                        toolId={plantId}
                        cardTestId={`power-plant-card-${plantId}`}
                        title={spec.label}
                        subtitle={
                          spec.fuelResourceId
                            ? `Yakıt: ${spec.fuelUnitsPerDay}/g ${spec.fuelResourceId === 'natural_gas' ? 'Doğalgaz' : 'Uranyum'} · Bakım $${spec.dailyUpkeepM.toFixed(1).replace('.', ',')}M/g`
                            : `Sıfır İthal Yakıt · Bakım $${spec.dailyUpkeepM.toFixed(1).replace('.', ',')}M/g`
                        }
                        description={spec.hint}
                        countLabel={`${owned} Santral`}
                        outputLabel={`+${gw} GW Kapasite`}
                        durationLabel={`${spec.buildDays} gün`}
                        costSummary={`$${spec.treasuryCost}M · ${spec.concreteCost} Beton · ${spec.steelCost} Çelik${spec.timberCost > 0 ? ` · ${spec.timberCost} Kereste` : ''}`}
                        regionNote={regionNote}
                        primaryLabel="Haritada İl Seç & Kur"
                        primaryTestId={`launch-map-build-${plantId}`}
                        onLaunchMapBuild={() => onLaunchMapBuild(plantId)}
                        secondaryLabel="Hızlı Kur"
                        secondaryDisabled={queueFull}
                        secondaryTestId={`quick-build-${plantId}`}
                        onSecondaryAction={() => handleQuickPowerPlant(plantId)}
                      />
                    );
                  })}
                </div>
              )}

              {/* Tab C: Gıda, Kıyafet & İlaç Fabrikaları (3) */}
              {facilityTab === 'consumer' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {CONSUMER_FACTORY_ORDER.map((factoryId) => {
                    const spec = CONSUMER_FACTORY_SPECS[factoryId];
                    const owned = mgmt.consumerFactoryCounts[factoryId] ?? 0;
                    const needBal = mgmt.extendedBalances.find(
                      (b) => b.def.id === spec.producesId
                    );
                    const needStatus = needBal
                      ? needBal.crisisActive
                        ? `KRİZ · Açık ${Math.round(needBal.rawDeficit)}/g`
                        : needBal.netBalance < 0
                          ? `Açık ${Math.round(Math.abs(needBal.netBalance))}/g`
                          : `Dengeli (+${Math.round(needBal.netBalance)}/g)`
                      : '';
                    const regionNote =
                      factoryId === 'factory_food'
                        ? 'Tarım ve hayvancılık havzalarında +%16 hız bonusu (Konya, Balıkesir, Erzurum, Adana vb.)'
                        : factoryId === 'factory_textile'
                          ? 'Tekstil ve organize sanayi şehirlerinde hızlı kurulum (Bursa, Denizli, Gaziantep, İstanbul vb.)'
                          : 'Biyoteknoloji ve kimya sanayisi güçlü illerde steril üretim hattı kurar';

                    return (
                      <FacilityImageCard
                        key={factoryId}
                        toolId={factoryId}
                        cardTestId={`consumer-factory-card-${factoryId}`}
                        title={
                          factoryId === 'factory_food'
                            ? 'Et & Gıda İşleme Fabrikası (Yiyecek Üretimi)'
                            : factoryId === 'factory_textile'
                              ? 'Tekstil & Konfeksiyon Fabrikası (Kıyafet Üretimi)'
                              : 'İlaç & Kimya Fabrikası'
                        }
                        subtitle={
                          needStatus
                            ? `Ulusal Denge: ${needStatus} · Elektrik ${spec.powerDemandMW} MW`
                            : `Elektrik Tüketimi: ${spec.powerDemandMW} MW`
                        }
                        description={spec.hint}
                        countLabel={`${owned} Tesis`}
                        outputLabel={`+${spec.dailyOutputUnits}/g ${spec.producesId === 'food' ? 'Gıda' : spec.producesId === 'textiles' ? 'Kıyafet' : 'İlaç'}`}
                        durationLabel={`${spec.buildDays} gün`}
                        costSummary={`$${spec.treasuryCost}M · ${spec.concreteCost} Beton · ${spec.steelCost} Çelik${spec.timberCost > 0 ? ` · ${spec.timberCost} Kereste` : ''}`}
                        regionNote={regionNote}
                        primaryLabel="Haritada İl Seç & Kur"
                        primaryTestId={`launch-map-build-${factoryId}`}
                        onLaunchMapBuild={() => onLaunchMapBuild(factoryId)}
                        secondaryLabel="Hızlı Kur"
                        secondaryDisabled={queueFull}
                        secondaryTestId={`quick-build-${factoryId}`}
                        onSecondaryAction={() => handleQuickConsumerFactory(factoryId)}
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ---------- 3. MADEN & ENERJİ SAHALARI MODAL (8 STRATEJİK DOĞAL KAYNAK) ---------- */}
          {activeModal === 'resources' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {mgmt.supplyBalances.map((bal) => {
                const { endowment } = bal;
                const richness = getRichnessLabel(endowment.richnessTier);
                const atMax = bal.facilityLevel + bal.queuedFacilities >= bal.maxFacilityLevel;
                const netSupply = bal.domesticOutput + bal.importedUnits - bal.domesticConsumption;

                return (
                  <FacilityImageCard
                    key={endowment.id}
                    toolId={endowment.id}
                    cardTestId={`resource-card-${endowment.id}`}
                    title={endowment.facilityName}
                    subtitle={`${endowment.name} · ${richness.label}`}
                    description={`Yerli Üretim ${bal.domesticOutput}/g · Tüketim ${bal.domesticConsumption}/g · Net ${netSupply >= 0 ? `+${netSupply}` : netSupply}/g · Stok ${bal.stockpile.toLocaleString('tr-TR')}`}
                    countLabel={
                      endowment.available
                        ? `Faz ${bal.facilityLevel}/${bal.maxFacilityLevel}${bal.queuedFacilities > 0 ? ` (+${bal.queuedFacilities})` : ''}`
                        : 'Rezerv Yok'
                    }
                    outputLabel={
                      endowment.available
                        ? `+${endowment.facilityOutputPerLevel}/g Faz Başına`
                        : 'İthalat Gerekli'
                    }
                    durationLabel={`${endowment.facilityBuildDays} gün`}
                    costSummary={
                      endowment.available
                        ? `$${endowment.facilityCostTreasury}M · ${endowment.facilityCostConcrete} Beton · ${endowment.facilityCostSteel} Çelik`
                        : `Küresel İthalat Fiyatı: $${endowment.importPricePerUnit.toFixed(2).replace('.', ',')}M / birim`
                    }
                    regionNote={endowment.regionNote}
                    locked={!endowment.available}
                    lockReason={
                      !endowment.available
                        ? `${endowment.shortName} rezervi ülke topraklarında bulunmuyor. Dış Ticaret penceresinden Otomatik İthalat bağlayabilirsiniz.`
                        : undefined
                    }
                    primaryLabel={
                      !endowment.available
                        ? 'Rezerv Bulunmuyor'
                        : atMax
                          ? 'Azami Kapasite (5/5)'
                          : 'Haritada İl Seç & Kur'
                    }
                    primaryDisabled={!endowment.available || atMax}
                    primaryTestId={`launch-map-build-${endowment.id}`}
                    onLaunchMapBuild={() => onLaunchMapBuild(endowment.id)}
                    secondaryLabel={
                      !endowment.available
                        ? 'Otomatik İthalat Bağla'
                        : atMax
                          ? undefined
                          : 'Hızlı Kur'
                    }
                    secondaryTone={!endowment.available ? 'sky' : 'neutral'}
                    secondaryDisabled={endowment.available && (queueFull || atMax)}
                    secondaryTestId={
                      !endowment.available
                        ? `jump-import-${endowment.id}`
                        : `quick-build-${endowment.id}`
                    }
                    onSecondaryAction={() => {
                      if (!endowment.available) {
                        onSwitchModal('trade', {
                          supplyFilter: 'raw',
                          expandedRes: endowment.id,
                        });
                      } else {
                        handleQuickResourceFacility(bal);
                      }
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* ---------- 4. TİCARET & TEDARİK ZİNCİRİ MODAL ---------- */}
          {activeModal === 'trade' && (
            <div className="space-y-5">
              {/* Red Disruption Alerts */}
              {mgmt.tradeAlerts.length > 0 && (
                <div className="space-y-2.5" data-testid="trade-disruption-alerts">
                  {mgmt.tradeAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      role="alert"
                      className="rounded-xl border border-rose-500/50 bg-rose-950/55 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-rose-100">
                            Otomatik İthalat Durduruldu — {alert.resourceName} ({alert.brokenPartnerName})
                          </div>
                          <p className="mt-0.5 text-xs text-rose-200/90">
                            {alert.reason}. Fabrikaların durmaması için alternatif tedarikçi bağlayın:
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => economyStore.dismissTradeAlert(alert.id)}
                          className="cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-900/60"
                        >
                          Kapat
                        </button>
                      </div>
                      {alert.alternatives.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {alert.alternatives.map((alt) => (
                            <button
                              key={alt.countryId}
                              type="button"
                              onClick={() => {
                                if (!alt.hasAgreement) {
                                  economyStore.signTradeAgreement(alt.countryId);
                                }
                                if (alert.isExtended) {
                                  handleBindExtendedAutoImport(
                                    alert.resourceId as ExtendedSupplyId,
                                    alt.countryId,
                                    alt.name,
                                    alert.resourceName
                                  );
                                } else {
                                  handleBindAutoImport(
                                    alert.resourceId as SupplyResourceId,
                                    alt.countryId,
                                    alt.name,
                                    alert.resourceName
                                  );
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
                            >
                              <CountryFlag
                                iso2={alt.iso2}
                                title={alt.name}
                                className="h-3.5 w-5 rounded-[2px] border border-white/20"
                              />
                              <span>
                                {alt.name} ile Yeniden Bağla{' '}
                                {alt.hasAgreement ? '(Anlaşmalı)' : '(+Anlaşma)'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Trade Balance Summary + Global Auto-Export Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-400/18 bg-slate-900/65 px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
                  <div>
                    <div className="text-[11px] text-slate-400">Günlük İhracat</div>
                    <div className="font-mono-num mt-0.5 text-sm font-bold text-emerald-300">
                      +${mgmt.dailyExportRevenue.toFixed(1).replace('.', ',')}M/g
                    </div>
                  </div>
                  <div className="h-7 w-px bg-slate-700/80" />
                  <div>
                    <div className="text-[11px] text-slate-400">Günlük İthalat</div>
                    <div className="font-mono-num mt-0.5 text-sm font-bold text-rose-300">
                      -${mgmt.dailyImportCost.toFixed(1).replace('.', ',')}M/g
                    </div>
                  </div>
                  <div className="h-7 w-px bg-slate-700/80" />
                  <div>
                    <div className="text-[11px] text-slate-400">Net Dış Ticaret</div>
                    <div
                      data-testid="trade-net-readout"
                      className={`font-mono-num mt-0.5 text-sm font-bold ${
                        mgmt.dailyTradeNet >= 0 ? 'text-sky-200' : 'text-rose-300'
                      }`}
                    >
                      {formatTreasuryDelta(mgmt.dailyTradeNet)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="toggle-auto-export"
                  onClick={() => economyStore.toggleAutoExport()}
                  className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                    mgmt.autoExportSurplus
                      ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                      : 'border-slate-500/35 bg-slate-950 text-slate-300 hover:border-sky-400/40 hover:text-white'
                  }`}
                >
                  Tüm Fazlalıkları Otomatik İhraç Et: {mgmt.autoExportSurplus ? 'AÇIK' : 'KAPALI'}
                </button>
              </div>

              {/* Live AI Global Economy Market */}
              {aiSnap.simulatedCountriesCount > 0 && (
                <div
                  data-testid="ai-world-economy-bar"
                  className="rounded-xl border border-sky-400/25 bg-[#09162d]/90 px-4 py-3.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Canlı Küresel AI Ekonomi &amp; Ticaret Pazarı
                    </h3>
                    <div className="font-mono-num text-xs text-slate-300">
                      <strong className="text-sky-200">
                        {aiSnap.simulatedCountriesCount} AI ülke
                      </strong>{' '}
                      · Arz Endeksi:{' '}
                      <strong className="text-emerald-300">%{aiSnap.globalTradeIndexPct}</strong> ·
                      İhracat Fazlası:{' '}
                      <strong className="text-amber-200">
                        {aiSnap.totalDailySurplusUnits.toLocaleString('tr-TR')} br/g
                      </strong>
                    </div>
                  </div>

                  {aiSnap.topExporters.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-300">
                      {aiSnap.topExporters.slice(0, 6).map((exp) => (
                        <span key={exp.countryId} className="inline-flex items-center gap-1.5">
                          <CountryFlag
                            iso2={exp.iso2}
                            title={exp.name}
                            className="h-3.5 w-5 rounded-[2px] border border-white/20"
                          />
                          <strong className="text-slate-100">{exp.name}</strong>
                          <span className="text-slate-400">
                            {exp.primaryExports.slice(0, 2).join(', ')}
                          </span>
                          <span className="font-mono-num font-bold text-emerald-300">
                            %{exp.readinessPct}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Trade Agreements Hub */}
              <div className="rounded-xl border border-slate-400/18 bg-slate-900/55 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Ticaret Anlaşmaları ({mgmt.activeAgreementIds.length} Aktif)
                  </h3>
                  <span className="text-xs text-slate-400">
                    +12 İlişki · %12 İthalat İndirimi · Otomatik İthalat Yetkisi
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {mgmt.tradePartners.map((partner) => (
                    <div
                      key={partner.countryId}
                      data-agreement-card={partner.countryId}
                      data-has-agreement={partner.hasAgreement ? 'true' : 'false'}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                        partner.hasAgreement
                          ? 'border-emerald-400/35 bg-emerald-950/25'
                          : partner.blocked
                            ? 'border-rose-500/30 bg-rose-950/25'
                            : 'border-slate-500/20 bg-slate-950/75'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag
                          iso2={partner.iso2}
                          title={partner.name}
                          className="h-4.5 w-6.5 shrink-0 rounded-[2px] border border-white/20"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-bold text-slate-100">
                              {partner.name}
                            </span>
                            {partner.hasAgreement && (
                              <span className="text-[10.5px] font-semibold text-emerald-300">
                                Anlaşmalı
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {partner.blocked
                              ? partner.blockReason
                              : `${partner.statusLabel} (${partner.relationScore > 0 ? '+' : ''}${partner.relationScore}) · ${partner.exports
                                  .slice(0, 3)
                                  .map((e) =>
                                    e === 'natural_gas'
                                      ? 'Gaz'
                                      : e === 'oil'
                                        ? 'Petrol'
                                        : e === 'uranium'
                                          ? 'Uranyum'
                                          : e === 'steel'
                                            ? 'Çelik'
                                            : e === 'rare_earth'
                                              ? 'Bor/NTE'
                                              : e === 'chrome'
                                                ? 'Krom'
                                                : e === 'timber'
                                                  ? 'Kereste'
                                                  : 'Beton'
                                  )
                                  .join(', ')}`}
                          </div>
                        </div>
                      </div>

                      {partner.blocked ? (
                        <span className="shrink-0 text-[11px] font-bold text-rose-300">
                          Yasaklı
                        </span>
                      ) : partner.hasAgreement ? (
                        <button
                          type="button"
                          data-break-agreement={partner.countryId}
                          onClick={() => {
                            economyStore.breakTradeAgreement(partner.countryId);
                            onFeedback({
                              kind: 'err',
                              text: `${partner.name} ile ticaret anlaşması feshedildi; bağlı otomatik ithalatlar durduruldu.`,
                            });
                          }}
                          className="shrink-0 cursor-pointer rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                        >
                          Feshet
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-sign-agreement={partner.countryId}
                          onClick={() => handleSignAgreement(partner.countryId, partner.name)}
                          className="shrink-0 cursor-pointer rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/25"
                        >
                          Anlaşma İmzala
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Unified Production & Auto-Import / Auto-Export Supply Table */}
              <div className="space-y-3" data-testid="unified-supply-table">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Ulusal Üretim &amp; Otomatik İthalat / İhracat Tablosu
                    </h3>
                    <p className="text-xs text-slate-400">
                      Elektrik, ileri teknoloji, temel halk ihtiyaçları ve stratejik hammaddeler
                    </p>
                  </div>

                  <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-400/15 bg-slate-950/80 p-1">
                    {(
                      [
                        { id: 'all', label: 'Tümü' },
                        { id: 'power', label: 'Elektrik' },
                        { id: 'hightech', label: 'İleri Teknoloji' },
                        { id: 'basic_needs', label: 'Halk İhtiyaçları' },
                        { id: 'raw', label: 'Hammaddeler (8)' },
                      ] as Array<{ id: SupplyFilterId; label: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-supply-filter={f.id}
                        onClick={() => setSupplyFilter(f.id)}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          supplyFilter === f.id
                            ? 'bg-sky-500/25 text-white'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Extended Supply Rows (Power, High-Tech, Basic Needs) */}
                {supplyFilter !== 'raw' &&
                  mgmt.extendedBalances
                    .filter((bal) => supplyFilter === 'all' || bal.def.category === supplyFilter)
                    .map((bal: ExtendedSupplyBalance) => {
                      const isExpanded = expandedExtId === bal.def.id;
                      const isPower = bal.def.id === 'electricity';
                      const isHighTech = bal.def.category === 'hightech';
                      const extSuppliers = isExpanded
                        ? getExtendedSuppliersForItem(playerCountry, bal.def.id, {
                            tariffRelationDelta: mgmt.taxImpact.tradeRelationDelta,
                            tariffCostPct: mgmt.taxImpact.tariffImportCostPct,
                            activeAgreements: activeAgreementSet,
                            disruptedPartners: disruptedPartnerSet,
                          })
                        : [];

                      const formatQty = (v: number) =>
                        isPower ? `${v.toFixed(1).replace('.', ',')} GW` : `${Math.round(v)}/g`;

                      return (
                        <div
                          key={bal.def.id}
                          data-ext-supply-row={bal.def.id}
                          className={`overflow-hidden rounded-xl border ${
                            bal.crisisActive
                              ? 'border-rose-500/55 bg-rose-950/30'
                              : bal.shortageWarning
                                ? 'border-amber-400/40 bg-slate-900/75'
                                : 'border-slate-400/18 bg-slate-900/65'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-[200px]">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-slate-100">
                                  {bal.def.shortName}
                                </span>
                                {bal.def.id === 'microchips' && !bal.domesticUnlocked && (
                                  <span
                                    data-testid="microchips-no-domestic-badge"
                                    className="text-[10.5px] font-semibold text-amber-300"
                                  >
                                    · Yerli Üretim Yok
                                  </span>
                                )}
                                {bal.crisisActive && (
                                  <span className="text-[10.5px] font-bold text-rose-300 uppercase">
                                    · KRİZ
                                  </span>
                                )}
                                {!bal.crisisActive && bal.shortageWarning && (
                                  <span className="font-mono-num text-[10.5px] font-semibold text-amber-300">
                                    · Stok {bal.bufferDays}g
                                  </span>
                                )}
                                {bal.autoImportBinding?.active && (
                                  <span className="text-[10.5px] font-semibold text-sky-300">
                                    · Oto: {bal.autoImportBinding.partnerName}
                                  </span>
                                )}
                              </div>
                              <div className="font-mono-num mt-0.5 text-[11px] text-slate-400">
                                Yerli <span className="text-slate-200">{formatQty(bal.domesticOutput)}</span>
                                {bal.importedUnits > 0 && (
                                  <span className="text-sky-300">
                                    {' '}
                                    +{formatQty(bal.importedUnits)} İth
                                  </span>
                                )}{' '}
                                · Talep{' '}
                                <span className="text-slate-200">
                                  {formatQty(bal.domesticConsumption)}
                                </span>
                                {!isPower && (
                                  <span> · Stok {bal.stockpile.toLocaleString('tr-TR')}</span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                data-ext-net={bal.def.id}
                                className={`font-mono-num text-xs font-bold ${
                                  bal.netBalance > 0
                                    ? 'text-emerald-300'
                                    : bal.netBalance < 0
                                      ? 'text-rose-300'
                                      : 'text-sky-300'
                                }`}
                              >
                                {bal.netBalance > 0
                                  ? `+${formatQty(bal.netBalance)}`
                                  : bal.netBalance < 0
                                    ? formatQty(bal.netBalance)
                                    : isPower
                                      ? '0,0 GW Dengeli'
                                      : '0/g Dengeli'}
                              </span>

                              {bal.def.domesticBuildTool && (
                                <button
                                  type="button"
                                  data-ext-build={bal.def.id}
                                  onClick={() => onLaunchMapBuild(bal.def.domesticBuildTool!)}
                                  className="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap text-emerald-100 hover:bg-emerald-500/25"
                                >
                                  Haritada Kur
                                </button>
                              )}

                              {!isHighTech && bal.availableSurplus > 0 && (
                                <button
                                  type="button"
                                  data-ext-export={bal.def.id}
                                  onClick={() => economyStore.toggleExtendedAutoExport(bal.def.id)}
                                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors ${
                                    bal.autoExportEnabled
                                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                                      : 'border-slate-500/35 bg-slate-950 text-slate-300 hover:border-emerald-400/40'
                                  }`}
                                >
                                  Oto İhr:{' '}
                                  {bal.autoExportEnabled
                                    ? `+$${bal.dailyExportRevenue.toFixed(1)}M`
                                    : 'KAPALI'}
                                </button>
                              )}

                              {bal.autoImportBinding && (
                                <button
                                  type="button"
                                  data-toggle-ext-import={bal.def.id}
                                  onClick={() =>
                                    economyStore.toggleExtendedAutoImport(
                                      bal.def.id,
                                      !bal.autoImportBinding?.active
                                    )
                                  }
                                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                                    bal.autoImportBinding.active
                                      ? 'border-sky-400/55 bg-sky-500/25 text-sky-100'
                                      : 'border-slate-600 bg-slate-950 text-slate-400 hover:text-white'
                                  }`}
                                >
                                  Oto İth: {bal.autoImportBinding.active ? 'AÇIK' : 'KAPALI'}
                                </button>
                              )}

                              <button
                                type="button"
                                data-ext-suppliers={bal.def.id}
                                onClick={() => setExpandedExtId(isExpanded ? null : bal.def.id)}
                                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                                  isExpanded
                                    ? 'border-sky-400/50 bg-sky-500/25 text-sky-100'
                                    : bal.netBalance < 0
                                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                                      : 'border-slate-500/30 bg-slate-950 text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                Tedarikçiler
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="border-t border-slate-400/15 bg-slate-950/75 px-4 py-3">
                              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span className="text-slate-300">
                                  {bal.def.name} — {bal.def.shortageSummary}
                                </span>
                                <span className="font-mono-num font-bold text-amber-200">
                                  Açık: {formatQty(bal.rawDeficit)}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {extSuppliers.map((sup) => {
                                  const isBound =
                                    bal.autoImportBinding?.active &&
                                    bal.autoImportBinding.partnerCountryId === sup.partner.countryId;
                                  return (
                                    <div
                                      key={sup.partner.countryId}
                                      data-ext-supplier-row={`${bal.def.id}_${sup.partner.countryId}`}
                                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                                        isBound
                                          ? 'border-sky-400/55 bg-sky-950/40'
                                          : sup.blocked
                                            ? 'border-rose-500/35 bg-rose-950/30'
                                            : 'border-slate-500/20 bg-slate-900/75'
                                      }`}
                                    >
                                      <div className="flex min-w-0 items-center gap-2">
                                        <CountryFlag
                                          iso2={sup.partner.iso2}
                                          title={sup.partner.name}
                                          className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                                        />
                                        <div className="min-w-0">
                                          <div className="truncate text-xs font-bold text-slate-100">
                                            {sup.partner.name}
                                          </div>
                                          <div
                                            className={`truncate text-[10.5px] font-medium ${
                                              sup.blocked
                                                ? 'text-rose-300'
                                                : sup.hasAgreement
                                                  ? 'text-emerald-300'
                                                  : 'text-slate-400'
                                            }`}
                                          >
                                            {sup.blocked ? sup.blockReason : sup.statusLabel}
                                          </div>
                                        </div>
                                      </div>

                                      {sup.blocked ? (
                                        <span className="shrink-0 text-[11px] font-bold text-rose-300">
                                          Yasaklı
                                        </span>
                                      ) : sup.hasAgreement ? (
                                        <button
                                          type="button"
                                          data-bind-ext-import={`${bal.def.id}_${sup.partner.countryId}`}
                                          onClick={() =>
                                            handleBindExtendedAutoImport(
                                              bal.def.id,
                                              sup.partner.countryId,
                                              sup.partner.name,
                                              bal.def.shortName
                                            )
                                          }
                                          className={`shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            isBound
                                              ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                                              : 'border-sky-400/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                                          }`}
                                        >
                                          {isBound ? 'Oto Bağlı' : 'Oto İthalat Bağla'}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          data-sign-ext-partner={`${bal.def.id}_${sup.partner.countryId}`}
                                          onClick={() =>
                                            handleSignAgreement(
                                              sup.partner.countryId,
                                              sup.partner.name
                                            )
                                          }
                                          className="shrink-0 cursor-pointer rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/25"
                                        >
                                          +Anlaşma İmzala
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                {/* 8 Strategic Raw Materials */}
                {(supplyFilter === 'all' || supplyFilter === 'raw') &&
                  mgmt.supplyBalances.map((bal) => {
                    const { endowment } = bal;
                    const isExpanded = expandedImportRes === endowment.id;
                    const supplyBalance =
                      bal.domesticOutput + bal.importedUnits - bal.domesticConsumption;
                    const suppliers = isExpanded
                      ? getTradeSuppliersForResource(playerCountry, endowment.id, {
                          tariffRelationDelta: mgmt.taxImpact.tradeRelationDelta,
                          tariffCostPct: mgmt.taxImpact.tariffImportCostPct,
                          activeAgreements: activeAgreementSet,
                          disruptedPartners: disruptedPartnerSet,
                        })
                      : [];

                    return (
                      <div
                        key={endowment.id}
                        data-supply-row={endowment.id}
                        className="overflow-hidden rounded-xl border border-slate-400/18 bg-slate-900/65"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-[180px]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-100">
                                {endowment.shortName}
                              </span>
                              {bal.autoImportBinding?.active && (
                                <span className="text-[10.5px] font-semibold text-sky-300">
                                  · Oto: {bal.autoImportBinding.partnerName}
                                </span>
                              )}
                            </div>
                            <div className="font-mono-num mt-0.5 text-[11px] text-slate-400">
                              Üretim <span className="text-slate-200">{bal.domesticOutput}</span>
                              {bal.importedUnits > 0 && (
                                <span className="text-sky-300"> +{bal.importedUnits} İth</span>
                              )}{' '}
                              · Tüketim{' '}
                              <span className="text-slate-200">{bal.domesticConsumption}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              data-supply-net={endowment.id}
                              className={`font-mono-num text-xs font-bold ${
                                supplyBalance > 0
                                  ? 'text-emerald-300'
                                  : supplyBalance < 0
                                    ? 'text-rose-300'
                                    : 'text-sky-300'
                              }`}
                            >
                              {supplyBalance > 0
                                ? `+${supplyBalance}/g`
                                : supplyBalance < 0
                                  ? `${supplyBalance}/g`
                                  : '0/g Dengeli'}
                            </span>

                            {bal.availableSurplus > 0 && (
                              <button
                                type="button"
                                data-auto-export-res={endowment.id}
                                onClick={() => economyStore.toggleResourceAutoExport(endowment.id)}
                                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors ${
                                  bal.autoExportEnabled
                                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                                    : 'border-slate-500/35 bg-slate-950 text-slate-300 hover:border-emerald-400/40'
                                }`}
                              >
                                Oto İhracat:{' '}
                                {bal.autoExportEnabled
                                  ? `AÇIK (+$${bal.dailyExportRevenue.toFixed(1)}M)`
                                  : 'KAPALI'}
                              </button>
                            )}

                            {bal.autoImportBinding && (
                              <button
                                type="button"
                                data-toggle-auto-import={endowment.id}
                                onClick={() =>
                                  economyStore.toggleAutoImport(
                                    endowment.id,
                                    !bal.autoImportBinding?.active
                                  )
                                }
                                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                                  bal.autoImportBinding.active
                                    ? 'border-sky-400/55 bg-sky-500/25 text-sky-100'
                                    : 'border-slate-600 bg-slate-950 text-slate-400 hover:text-white'
                                }`}
                              >
                                Oto İthalat: {bal.autoImportBinding.active ? 'AÇIK' : 'KAPALI'}
                              </button>
                            )}

                            <button
                              type="button"
                              data-toggle-suppliers={endowment.id}
                              onClick={() =>
                                setExpandedImportRes(isExpanded ? null : endowment.id)
                              }
                              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                                isExpanded
                                  ? 'border-sky-400/50 bg-sky-500/25 text-sky-100'
                                  : supplyBalance < 0
                                    ? 'border-amber-400/45 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                                    : 'border-slate-500/30 bg-slate-950 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              Tedarikçiler
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-400/15 bg-slate-950/75 px-4 py-3">
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                              <span>
                                {endowment.name} — Otomatik İthalat için Ticaret Anlaşması gerekir
                              </span>
                              <span className="font-mono-num font-bold text-amber-200">
                                Güncel Açık: {bal.rawDeficit}/gün
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {suppliers.map((sup) => {
                                const isBound =
                                  bal.autoImportBinding?.active &&
                                  bal.autoImportBinding.partnerCountryId === sup.partner.countryId;
                                const batchCost = (
                                  15 *
                                  endowment.importPricePerUnit *
                                  sup.effectiveUnitPriceMultiplier
                                ).toFixed(1);

                                return (
                                  <div
                                    key={sup.partner.countryId}
                                    data-supplier-row={`${endowment.id}_${sup.partner.countryId}`}
                                    data-supplier-blocked={sup.blocked ? 'true' : 'false'}
                                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                                      isBound
                                        ? 'border-sky-400/50 bg-sky-950/40'
                                        : sup.blocked
                                          ? 'border-rose-500/35 bg-rose-950/30'
                                          : 'border-slate-500/20 bg-slate-900/75'
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <CountryFlag
                                        iso2={sup.partner.iso2}
                                        title={sup.partner.name}
                                        className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                                      />
                                      <div className="min-w-0">
                                        <div className="truncate text-xs font-bold text-slate-100">
                                          {sup.partner.name}
                                        </div>
                                        <div
                                          className={`truncate text-[10.5px] font-medium ${
                                            sup.blocked
                                              ? 'text-rose-300'
                                              : sup.hasAgreement
                                                ? 'text-emerald-300'
                                                : 'text-slate-400'
                                          }`}
                                        >
                                          {sup.blocked ? sup.blockReason : sup.statusLabel}
                                        </div>
                                      </div>
                                    </div>

                                    {sup.blocked ? (
                                      <span className="shrink-0 text-[11px] font-bold text-rose-300">
                                        Yasaklı
                                      </span>
                                    ) : (
                                      <div className="flex shrink-0 items-center gap-1.5">
                                        {sup.hasAgreement ? (
                                          <button
                                            type="button"
                                            data-bind-auto-import={`${endowment.id}_${sup.partner.countryId}`}
                                            onClick={() =>
                                              handleBindAutoImport(
                                                endowment.id,
                                                sup.partner.countryId,
                                                sup.partner.name,
                                                endowment.shortName
                                              )
                                            }
                                            className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                              isBound
                                                ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                                                : 'border-sky-400/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                                            }`}
                                          >
                                            {isBound ? 'Oto Bağlı' : 'Oto İthalat Bağla'}
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSignAgreement(
                                                sup.partner.countryId,
                                                sup.partner.name
                                              )
                                            }
                                            className="cursor-pointer rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/25"
                                          >
                                            +Anlaşma
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          data-import-btn={`${endowment.id}_${sup.partner.countryId}`}
                                          onClick={() =>
                                            handleImportClick(
                                              endowment.id,
                                              sup.partner.countryId,
                                              sup.partner.name
                                            )
                                          }
                                          title="Sabit +15 birim günlük sözleşme"
                                          className="font-mono-num cursor-pointer rounded-md border border-slate-500/35 bg-slate-800/80 px-2 py-1 text-[10.5px] font-semibold text-slate-200 hover:bg-slate-700"
                                        >
                                          +15 (-${batchCost.replace('.', ',')})
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Active Fixed Import Contracts */}
              {mgmt.importContracts.length > 0 && (
                <div className="rounded-xl border border-sky-400/25 bg-slate-900/65 p-4">
                  <h3 className="font-display text-xs font-bold text-slate-100">
                    Sabit İthalat Sözleşmeleri ({mgmt.importContracts.length})
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {mgmt.importContracts.map((c) => {
                      const resLabel =
                        mgmt.supplyBalances.find((b) => b.endowment.id === c.resourceId)?.endowment
                          .shortName ?? c.resourceId;
                      return (
                        <div
                          key={c.id}
                          data-testid="active-import-contract"
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-500/20 bg-slate-950/80 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <CountryFlag
                              iso2={c.partnerIso2}
                              title={c.partnerName}
                              className="h-3.5 w-5 rounded-[2px] border border-white/20"
                            />
                            <span className="font-bold text-slate-100">{c.partnerName}</span>
                            <span className="text-slate-500">·</span>
                            <span className="font-semibold text-sky-200">
                              +{c.unitsPerDay}/g {resLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-num font-semibold text-rose-300">
                              -${c.dailyCost.toFixed(1).replace('.', ',')}M/g
                            </span>
                            <button
                              type="button"
                              onClick={() => economyStore.removeImportContract(c.id)}
                              className="cursor-pointer rounded-md border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                            >
                              Feshet
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
};
