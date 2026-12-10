import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import type { AiWorldEconomySnapshot, AiWorldEconomyStore } from '../game/aiWorldEconomyStore';
import type { MapBuildToolId, SupplyResourceId } from '../game/economyData';
import type { EconomyStore } from '../game/economyStore';
import { formatPowerGW, type ExtendedSupplyId } from '../game/powerAndNeedsData';
import { isLandlockedCountry } from '../game/worldCountryCatalog';
import type { CountryData } from '../types/game';
import { CountryFlag } from './CountryFlag';
import {
  EconomyModals,
  type EconomyModalKind,
  type FacilityModalTab,
  type SupplyFilterId,
} from './EconomyModals';
import { ECONOMY_CATEGORY_THUMBS } from './facilityPhotos';

const NOOP_AI_SUB = () => () => {};
const EMPTY_AI_SNAP: AiWorldEconomySnapshot = {
  simulatedCountriesCount: 0,
  simDay: 0,
  globalTradeIndexPct: 100,
  totalDailySurplusUnits: 0,
  topExporters: [],
};

interface EconomyPanelProps {
  playerCountry: CountryData;
  economyStore: EconomyStore;
  aiWorldStore?: AiWorldEconomyStore;
  onClose: () => void;
  onEnterMapConstruction: (tool: MapBuildToolId) => void;
}

function formatGdpTrillions(billions: number): string {
  if (billions >= 1000) {
    return `$${(billions / 1000).toFixed(2).replace('.', ',')} Trilyon`;
  }
  return `$${Math.round(billions).toLocaleString('tr-TR')} Milyar`;
}

function formatTreasuryDelta(val: number): string {
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toFixed(1).replace('.', ',')}M/g`;
}

function formatPct(val: number): string {
  return `%${val.toFixed(1).replace('.', ',')}`;
}

/** Resilient real-photo thumbnail used on each of the 4 compact Economy category rows */
const CategoryThumb: React.FC<{
  primaryUrl: string;
  fallbackUrl: string;
  alt: string;
}> = React.memo(({ primaryUrl, fallbackUrl, alt }) => {
  const [src, setSrc] = useState(primaryUrl);
  useEffect(() => {
    setSrc(primaryUrl);
  }, [primaryUrl]);

  return (
    <div className="h-12 w-[72px] shrink-0 overflow-hidden rounded-lg border border-slate-400/20 bg-slate-950">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => {
          if (src !== fallbackUrl) setSrc(fallbackUrl);
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
});
CategoryThumb.displayName = 'CategoryThumb';

export const EconomyPanel: React.FC<EconomyPanelProps> = ({
  playerCountry,
  economyStore,
  aiWorldStore,
  onClose,
  onEnterMapConstruction,
}) => {
  const econSnap = useSyncExternalStore(economyStore.subscribe, economyStore.getSnapshot);
  const mgmt = useSyncExternalStore(economyStore.subscribe, economyStore.getManagementSnapshot);
  const aiSnap = useSyncExternalStore(
    aiWorldStore ? aiWorldStore.subscribe : NOOP_AI_SUB,
    aiWorldStore ? aiWorldStore.getSnapshot : () => EMPTY_AI_SNAP
  );

  const [activeModal, setActiveModal] = useState<EconomyModalKind | null>(null);
  const [modalFacilityTab, setModalFacilityTab] = useState<FacilityModalTab>('industry');
  const [modalSupplyFilter, setModalSupplyFilter] = useState<SupplyFilterId>('all');
  const [modalExpandedRes, setModalExpandedRes] = useState<SupplyResourceId | null>('oil');
  const [modalExpandedExt, setModalExpandedExt] = useState<ExtendedSupplyId | null>('microchips');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  // Close open modal smoothly when player switches country
  useEffect(() => {
    setActiveModal(null);
  }, [playerCountry.id]);

  const openModal = (
    kind: EconomyModalKind,
    opts?: {
      facilityTab?: FacilityModalTab;
      supplyFilter?: SupplyFilterId;
      expandedRes?: SupplyResourceId | null;
      expandedExt?: ExtendedSupplyId | null;
    }
  ) => {
    if (opts?.facilityTab) setModalFacilityTab(opts.facilityTab);
    if (opts?.supplyFilter) setModalSupplyFilter(opts.supplyFilter);
    if (opts?.expandedRes !== undefined) setModalExpandedRes(opts.expandedRes);
    if (opts?.expandedExt !== undefined) setModalExpandedExt(opts.expandedExt);
    setActiveModal(kind);
  };

  const handleLaunchMapBuild = (tool: MapBuildToolId) => {
    setActiveModal(null);
    onEnterMapConstruction(tool);
  };

  const grid = mgmt.powerGrid;
  const isLandlocked = isLandlockedCountry(playerCountry.id);
  const availableResourceCount = mgmt.supplyBalances.filter((b) => b.endowment.available).length;
  const activeAutoImportCount =
    mgmt.supplyBalances.filter((b) => b.autoImportBinding?.active).length +
    mgmt.extendedBalances.filter((b) => b.autoImportBinding?.active).length;

  // Watchlist for the 4 headline basic needs & microchip indicators
  const needWatchlist: Array<{
    id: ExtendedSupplyId;
    label: string;
    crisis: boolean;
    warning: boolean;
    deficit: boolean;
    noDomestic: boolean;
  }> = (['food', 'textiles', 'medicine', 'microchips'] as ExtendedSupplyId[]).map((id) => {
    const bal = mgmt.extendedBalances.find((b) => b.def.id === id);
    const labelMap: Record<string, string> = {
      food: 'Gıda',
      textiles: 'Kıyafet',
      medicine: 'İlaç',
      microchips: 'Mikroçip',
    };
    return {
      id,
      label: labelMap[id] ?? id,
      crisis: bal?.crisisActive ?? false,
      warning: bal?.shortageWarning ?? false,
      deficit: (bal?.netBalance ?? 0) < 0,
      noDomestic: id === 'microchips' && !(bal?.domesticUnlocked ?? false),
    };
  });

  const totalPowerPlants =
    grid.plantCounts.power_gas +
    grid.plantCounts.power_coal +
    grid.plantCounts.power_hydro +
    grid.plantCounts.power_solar_wind +
    grid.plantCounts.power_nuclear;

  const totalConsumerFactories =
    mgmt.consumerFactoryCounts.factory_food +
    mgmt.consumerFactoryCounts.factory_textile +
    mgmt.consumerFactoryCounts.factory_pharma;

  const categories: Array<{
    id: EconomyModalKind;
    title: string;
    summary: string;
    statusText?: string;
    statusTone?: 'ok' | 'warn' | 'err';
    buttonLabel: string;
    thumb: (typeof ECONOMY_CATEGORY_THUMBS)[EconomyModalKind];
  }> = [
    {
      id: 'tax',
      title: 'Makroekonomi & Vergi Tarifeleri',
      summary: `Gelir %${mgmt.taxRates.income} · Kurumlar %${mgmt.taxRates.corporate} · KDV %${mgmt.taxRates.vat} · Gümrük %${mgmt.taxRates.tariffs} · Servet %${mgmt.taxRates.wealth}`,
      statusText: `+$${mgmt.dailyTaxRevenue.toFixed(1).replace('.', ',')}M/g Vergi`,
      statusTone: 'ok',
      buttonLabel: 'Vergileri Yönet',
      thumb: ECONOMY_CATEGORY_THUMBS.tax,
    },
    {
      id: 'facilities',
      title: 'Sanayi, Enerji & Halk Fabrikaları İnşaatı',
      summary: `${econSnap.civilianFactories} Sivil · ${econSnap.militaryFactories} Askeri · ${isLandlocked ? 'Kıyısız' : `${econSnap.shipyards} Tersane`} · ${totalPowerPlants} Santral · ${totalConsumerFactories} Halk Fab.`,
      statusText:
        mgmt.constructionQueue.length > 0
          ? `${mgmt.constructionQueue.length}/${mgmt.maxConcurrentConstructions} Aktif İnşaat`
          : '11 Fotoğraflı Tesis',
      statusTone: mgmt.constructionQueue.length > 0 ? 'warn' : 'ok',
      buttonLabel: 'Tesis & Fabrika Kur',
      thumb: ECONOMY_CATEGORY_THUMBS.facilities,
    },
    {
      id: 'resources',
      title: 'Doğal Kaynaklar & Maden Sahaları',
      summary: `${availableResourceCount}/8 Yerli Rezerv · Petrol, Doğalgaz, Bor/NTE, Krom, Çelik, Uranyum`,
      statusText: `${formatTreasuryDelta(mgmt.dailyResourceIncome)} Kaynak Geliri`,
      statusTone: 'ok',
      buttonLabel: 'Maden & Enerji Sahaları',
      thumb: ECONOMY_CATEGORY_THUMBS.resources,
    },
    {
      id: 'trade',
      title: 'Dış Ticaret & Otomatik İthalat/İhracat',
      summary: `${mgmt.activeAgreementIds.length} Anlaşma · ${activeAutoImportCount} Oto İthalat · ${aiSnap.simulatedCountriesCount > 0 ? `${aiSnap.simulatedCountriesCount} AI Ülke Pazarı` : 'Küresel Pazar'}`,
      statusText:
        mgmt.tradeAlerts.length > 0
          ? `${mgmt.tradeAlerts.length} Kesinti Uyarısı`
          : `${formatTreasuryDelta(mgmt.dailyTradeNet)} Net`,
      statusTone:
        mgmt.tradeAlerts.length > 0 ? 'err' : mgmt.dailyTradeNet >= 0 ? 'ok' : 'warn',
      buttonLabel: 'Ticaret & Tedarik Zinciri',
      thumb: ECONOMY_CATEGORY_THUMBS.trade,
    },
  ];

  return (
    <>
      <section
        aria-label="Ekonomi ve Sanayi Yönetim Merkezi"
        data-testid="economy-panel"
        className="hoi-panel pointer-events-auto flex max-h-full w-[660px] max-w-[calc(100vw-92px)] flex-col overflow-hidden rounded-xl"
      >
        {/* Clean Compact Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-400/15 bg-slate-950/75 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <CountryFlag
              iso2={playerCountry.iso2}
              title={playerCountry.name}
              className="h-6 w-9 shrink-0 rounded-[3px] border border-white/20 shadow-sm"
            />
            <div className="min-w-0">
              <h2 className="font-display truncate text-[15px] font-bold tracking-wide text-slate-100">
                Ekonomi &amp; Sanayi Yönetim Merkezi
              </h2>
              <p className="truncate text-[11.5px] text-slate-400">
                {playerCountry.name} · 2026 Ulusal Maliye, Üretim &amp; Tedarik Özeti
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <div className="font-mono-num text-xs font-bold text-amber-300">
                ${Math.round(econSnap.treasury).toLocaleString('tr-TR')}M
              </div>
              <div
                className={`font-mono-num text-[11px] font-semibold ${
                  econSnap.dailyTreasuryDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {formatTreasuryDelta(econSnap.dailyTreasuryDelta)}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Ekonomi Panelini Kapat"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Compact Body (Zero Card Overload — Fits Cleanly on One Screen) */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* 1. Live Macroeconomic Summary Strip (Clean Tabular Metrics) */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 border-b border-slate-400/15 pb-3.5 sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-slate-400">Nominal GSYİH</div>
              <div
                data-testid="macro-gdp"
                className="font-mono-num mt-0.5 text-sm font-bold text-white"
              >
                {formatGdpTrillions(mgmt.macro.nominalGdpBillions)}
              </div>
              <div className="text-[10.5px] text-amber-300/90">
                Dünya #{mgmt.macro.worldGdpRank}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Kişi Başı GSYİH</div>
              <div
                data-testid="macro-gdp-per-capita"
                className="font-mono-num mt-0.5 text-sm font-bold text-white"
              >
                ${mgmt.macro.gdpPerCapitaUsd.toLocaleString('tr-TR')}
              </div>
              <div className="font-mono-num text-[10.5px] text-slate-400">
                Nüfus {econSnap.population.toFixed(1).replace('.', ',')} Mn
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Büyüme / TÜFE</div>
              <div className="font-mono-num mt-0.5 text-sm font-bold text-slate-100">
                <span className="text-emerald-300">{formatPct(mgmt.macro.growthRatePct)}</span>
                <span className="mx-1 text-slate-500">/</span>
                <span className="text-rose-300">{formatPct(mgmt.macro.inflationPct)}</span>
              </div>
              <div className="font-mono-num text-[10.5px] text-slate-400">
                İşsizlik {formatPct(mgmt.macro.unemploymentPct)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">İhracat / İthalat</div>
              <div className="font-mono-num mt-0.5 text-sm font-bold text-slate-100">
                <span className="text-emerald-300">
                  ${Math.round(mgmt.macro.exportsBillions)}Mr
                </span>
                <span className="mx-1 text-slate-500">/</span>
                <span className="text-rose-300">
                  ${Math.round(mgmt.macro.importsBillions)}Mr
                </span>
              </div>
              <div className="font-mono-num text-[10.5px] text-sky-300">
                Rezerv ${Math.round(mgmt.macro.centralBankReservesBillions)}Mr
              </div>
            </div>
          </div>

          {/* 2. Live Electricity Grid Balance + Active Construction Progress + Needs Watchlist */}
          <div className="space-y-3 rounded-xl border border-slate-400/18 bg-slate-950/65 p-3.5">
            {/* Power Grid Balance Line */}
            <div data-testid="power-grid-card">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200">
                  Elektrik:{' '}
                  <strong className="font-mono-num text-amber-200">
                    {formatPowerGW(grid.totalCapacityMW)} / {formatPowerGW(grid.totalDemandMW)}
                  </strong>
                </span>
                <span
                  data-testid="power-grid-status"
                  className={`font-mono-num text-[11px] font-bold ${
                    grid.blackoutActive
                      ? 'text-rose-300'
                      : grid.loadPct >= 90
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {grid.blackoutActive
                    ? `BLACKOUT (${formatPowerGW(grid.netMW)})`
                    : `Yük %${grid.loadPct} · +${formatPowerGW(grid.netMW)} Yedek`}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    grid.blackoutActive
                      ? 'bg-rose-500'
                      : grid.loadPct >= 90
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(4, grid.loadPct))}%` }}
                />
              </div>
            </div>

            {/* Active Construction Queue Compact Bar */}
            <div
              data-testid="economy-active-queue"
              className="border-t border-slate-400/12 pt-2.5"
            >
              {mgmt.constructionQueue.length === 0 ? (
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-400">
                  <span>Aktif İnşaat Kuyruğu: Boş (0/{mgmt.maxConcurrentConstructions})</span>
                  <button
                    type="button"
                    onClick={() => openModal('facilities', { facilityTab: 'industry' })}
                    className="cursor-pointer font-semibold text-sky-300 hover:text-sky-200"
                  >
                    Tesis Seç →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {mgmt.constructionQueue.map((job) => {
                    const pct = Math.min(100, Math.round((job.progressDays / job.totalDays) * 100));
                    return (
                      <div key={job.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="truncate font-semibold text-slate-100">
                            İnşaat: {job.label}
                          </span>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-mono-num font-bold text-amber-300">%{pct}</span>
                            <button
                              type="button"
                              onClick={() => economyStore.cancelConstructionJob(job.id)}
                              className="cursor-pointer text-[10.5px] font-semibold text-rose-300 hover:text-rose-200"
                            >
                              İptal
                            </button>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Basic Needs & Microchip Status Strip (Gıda, Kıyafet, İlaç, Mikroçip) */}
            <div
              data-testid="needs-status-strip"
              className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/12 pt-2.5 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                {needWatchlist.map((item) => {
                  const statusLabel = item.crisis
                    ? 'KRİZ'
                    : item.warning || item.deficit
                      ? 'Açık'
                      : item.noDomestic
                        ? 'İthal'
                        : 'Dengeli';
                  const toneCls = item.crisis
                    ? 'text-rose-300 font-bold'
                    : item.warning || item.deficit
                      ? 'text-amber-300 font-semibold'
                      : item.noDomestic
                        ? 'text-sky-300 font-medium'
                        : 'text-emerald-300 font-medium';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-need-alert={item.id}
                      onClick={() =>
                        openModal('trade', {
                          supplyFilter: item.id === 'microchips' ? 'hightech' : 'basic_needs',
                          expandedExt: item.id,
                        })
                      }
                      className="cursor-pointer transition-opacity hover:opacity-85"
                    >
                      <span className="text-slate-300">{item.label}: </span>
                      <span className={toneCls}>{statusLabel}</span>
                    </button>
                  );
                })}
              </div>

              {mgmt.supplyCrises.crises.length > 0 && (
                <button
                  type="button"
                  data-testid="supply-crisis-banner"
                  onClick={() => openModal('trade', { supplyFilter: 'all' })}
                  className="cursor-pointer font-bold text-rose-300 underline decoration-rose-400/50 underline-offset-2 hover:text-rose-200"
                >
                  {mgmt.supplyCrises.crises.length} Başkanlık Krizi →
                </button>
              )}
            </div>
          </div>

          {/* 3. Four Clean Management Category Rows (Modal Launchers) */}
          <div className="space-y-2.5" data-testid="economy-category-list">
            {categories.map((cat) => (
              <div
                key={cat.id}
                data-economy-category={cat.id}
                className="flex items-center justify-between gap-3.5 rounded-xl border border-slate-400/18 bg-[#09152a]/90 p-3 transition-colors hover:border-sky-400/35"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <CategoryThumb
                    primaryUrl={cat.thumb.primaryUrl}
                    fallbackUrl={cat.thumb.fallbackUrl}
                    alt={cat.thumb.alt}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-[13.5px] font-bold text-slate-50">
                      {cat.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{cat.summary}</p>
                    {cat.statusText && (
                      <div
                        className={`font-mono-num mt-0.5 text-[11px] font-semibold ${
                          cat.statusTone === 'err'
                            ? 'text-rose-300'
                            : cat.statusTone === 'warn'
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                        }`}
                      >
                        {cat.statusText}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  data-econ-modal-open={cat.id}
                  onClick={() => openModal(cat.id)}
                  className="shrink-0 cursor-pointer rounded-lg border border-sky-400/45 bg-sky-500/18 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-sky-100 transition-colors hover:border-sky-300/70 hover:bg-sky-500/28 focus-visible:ring-1 focus-visible:ring-sky-400 focus-visible:outline-none"
                >
                  {cat.buttonLabel}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Spacious Portal Modals for the 4 Categories */}
      {activeModal && (
        <EconomyModals
          activeModal={activeModal}
          initialFacilityTab={modalFacilityTab}
          initialSupplyFilter={modalSupplyFilter}
          initialExpandedRes={modalExpandedRes}
          initialExpandedExt={modalExpandedExt}
          playerCountry={playerCountry}
          economyStore={economyStore}
          econSnap={econSnap}
          mgmt={mgmt}
          aiWorldStore={aiWorldStore}
          aiSnap={aiSnap}
          feedback={feedback}
          onFeedback={setFeedback}
          onSwitchModal={openModal}
          onLaunchMapBuild={handleLaunchMapBuild}
          onClose={() => setActiveModal(null)}
        />
      )}
    </>
  );
};
