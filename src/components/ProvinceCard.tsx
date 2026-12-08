import React, { useState } from 'react';
import {
  Anchor,
  Building2,
  Coins,
  Cpu,
  Eye,
  Factory,
  Flame,
  Hammer,
  Package,
  Plane,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Swords,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { formatShortSoldiers } from '../game/militaryStore';
import { CountryFlag } from './CountryFlag';
import { TerrainBanner } from './TerrainBanner';
import type { BuildingDef, CityData, CountryData, FrontlineArmy } from '../types/game';

export interface ProvinceBorderGarrisonEntry {
  army: FrontlineArmy;
  soldiers: number;
  tanks: number;
  artillery: number;
  airUav: number;
}

interface ProvinceCardProps {
  province: CityData;
  ownerCountry: CountryData;
  isPlayerOwned: boolean;
  playerTreasury: number;
  buildingsCatalog: BuildingDef[];
  borderGarrisons: ProvinceBorderGarrisonEntry[];
  selectedCommanderArmyId: string | null;
  onConstructBuilding: (provinceId: string, building: BuildingDef) => void;
  onSelectCommanderArmy: (armyId: string) => void;
  onOpenShadowOp: () => void;
  onClose: () => void;
}

function getBuildingIcon(bld: BuildingDef): React.ElementType {
  switch (bld.iconKey) {
    case 'radar':
      return Radar;
    case 'supply':
      return Truck;
    case 'barracks':
      return ShieldCheck;
    case 'airbase':
      return Plane;
    case 'fortress':
      return ShieldAlert;
    case 'tech':
      return Cpu;
    case 'intel':
      return Eye;
    case 'port':
      return Anchor;
    default:
      return Factory;
  }
}

function getBuildingEffectTag(bld: BuildingDef): string {
  switch (bld.id) {
    case 'b_radar_tower':
      return 'Radar · Sis Kaldırır';
    case 'b_supply_hub':
      return 'Lojistik İkmal';
    case 'b_barracks_training':
      return '-%15 Sevk · +Tecrübe';
    case 'b_airbase_uav':
      return '+%18 SİHA CAS';
    case 'b_aa_fortress':
      return '+15 Hava Sav.';
    default:
      if (bld.taxBonus > 0) return `+${bld.taxBonus.toFixed(2)} Vergi`;
      if (bld.techBonus > 0) return `+${bld.techBonus} Teknoloji`;
      return `+${bld.defenseBonus} Savunma`;
  }
}

export const ProvinceCard: React.FC<ProvinceCardProps> = ({
  province,
  ownerCountry,
  isPlayerOwned,
  playerTreasury,
  buildingsCatalog,
  borderGarrisons,
  selectedCommanderArmyId,
  onConstructBuilding,
  onSelectCommanderArmy,
  onOpenShadowOp,
  onClose,
}) => {
  const [showBuildMenu, setShowBuildMenu] = useState(false);
  const [buildFilter, setBuildFilter] = useState<'military' | 'civilian'>('military');
  const builtIds = province.buildings ?? [];
  const primaryGarrison =
    borderGarrisons.find((g) => g.army.id === selectedCommanderArmyId) ?? borderGarrisons[0] ?? null;

  const militaryBuildings = buildingsCatalog.filter((b) => b.category === 'military');
  const civilianBuildings = buildingsCatalog.filter((b) => b.category !== 'military');
  const visibleCatalog = buildFilter === 'military' ? militaryBuildings : civilianBuildings;

  return (
    <div
      data-testid="province-card"
      className="pointer-events-none fixed bottom-3 left-[56px] z-30 flex items-end gap-2 max-w-[calc(100vw-66px)]"
    >
      {/* MAIN BOTTOM-LEFT PROVINCE CARD (Modern War Room Slate & Cyber Blue) */}
      <section
        aria-label={`${province.name} Eyalet Detayı`}
        className="pointer-events-auto hoi-panel w-[290px] sm:w-[318px] overflow-hidden rounded-[8px] text-slate-100"
      >
        {/* Top Flag + Province & Country Title */}
        <div className="warroom-topbar flex items-center justify-between gap-2 px-2.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <CountryFlag
              iso2={ownerCountry.iso2}
              title={ownerCountry.name}
              className="h-[26px] w-[40px] shrink-0 rounded-[3px] border border-slate-400/35 shadow-sm"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-sm font-bold text-white">
                  {province.name}
                </h2>
                {province.isCapital && (
                  <span className="shrink-0 rounded-[3px] border border-[#EAB308]/50 bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#EAB308]">
                    Başkent
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-400">{ownerCountry.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Eyalet kartını kapat"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scenic Terrain Illustration Banner */}
        <div className="px-2 pt-2">
          <div className="overflow-hidden rounded-[5px] border border-slate-500/25">
            <TerrainBanner terrain={province.terrain} />
          </div>
        </div>

        {/* 4-Metric Compact Grid: Vergi, Ekonomi, Gelişim, İsyan */}
        <div className="grid grid-cols-4 gap-1 px-2 pt-2">
          <div
            className="aoh-metric-well rounded-[4px] px-1.5 py-1 text-center"
            title="Eyalet Vergi Oranı"
          >
            <Coins className="mx-auto h-3.5 w-3.5 text-[#EAB308]" />
            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-white">
              {province.taxRate.toFixed(2)}
            </div>
            <div className="text-[9px] text-slate-400">Vergi</div>
          </div>

          <div
            className="aoh-metric-well rounded-[4px] px-1.5 py-1 text-center"
            title="Ekonomi Payı"
          >
            <TrendingUp className="mx-auto h-3.5 w-3.5 text-emerald-400" />
            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-white">
              %{province.economyShare.toFixed(1)}
            </div>
            <div className="text-[9px] text-slate-400">Ekonomi</div>
          </div>

          <div
            className="aoh-metric-well rounded-[4px] px-1.5 py-1 text-center"
            title="Gelişmişlik Seviyesi"
          >
            <Shield className="mx-auto h-3.5 w-3.5 text-[#38BDF8]" />
            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-white">
              {province.development}
            </div>
            <div className="text-[9px] text-slate-400">Gelişim</div>
          </div>

          <div
            className="aoh-metric-well rounded-[4px] px-1.5 py-1 text-center"
            title="İsyan Riski"
          >
            <Flame
              className={`mx-auto h-3.5 w-3.5 ${
                province.revoltRisk >= 15 ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-white">
              %{province.revoltRisk}
            </div>
            <div className="text-[9px] text-slate-400">İsyan</div>
          </div>
        </div>

        {/* Demographics, Religion & Trade Good Strip */}
        <div className="hoi-section-bar mt-2 grid grid-cols-3 gap-1.5 px-2.5 py-1.5 text-[11px]">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Users className="h-3 w-3" />
              <span>Nüfus</span>
            </div>
            <div className="truncate font-mono-num font-semibold text-slate-100">
              {province.population.toFixed(2)}M
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[10px] text-slate-400">Demografi</div>
            <div className="truncate font-medium text-slate-200">
              {province.religion} %{province.religionShare}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Package className="h-3 w-3" />
              <span>Ticaret Malı</span>
            </div>
            <div className="truncate font-medium text-sky-300">{province.tradeGood}</div>
          </div>
        </div>

        {/* Building Slots & Construct Drawer */}
        <div className="p-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <Building2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span className="font-medium text-slate-200">Tesisler</span>
              <span className="font-mono-num rounded-[3px] border border-slate-500/30 bg-[#0B111E] px-1.5 py-0.5 text-[11px] font-semibold text-[#EAB308]">
                {builtIds.length}/{province.maxSlots}
              </span>
            </div>

            {isPlayerOwned ? (
              <button
                type="button"
                data-testid="province-build-toggle"
                onClick={() => setShowBuildMenu((prev) => !prev)}
                className="hoi-slot flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-[11px] font-semibold text-sky-200 cursor-pointer"
              >
                <Hammer className="h-3 w-3 text-[#38BDF8]" />
                <span>{showBuildMenu ? 'Kapat' : 'İnşa Et'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenShadowOp}
                className="flex items-center gap-1 rounded-[4px] border border-rose-500/50 bg-rose-950/75 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:border-rose-400 cursor-pointer"
              >
                <Eye className="h-3 w-3" />
                <span>Gölge Op.</span>
              </button>
            )}
          </div>

          {/* Built Buildings Chips */}
          {builtIds.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {builtIds.map((bId, idx) => {
                const def = buildingsCatalog.find((b) => b.id === bId);
                const isMil = def?.category === 'military';
                const Icon = def ? getBuildingIcon(def) : Building2;
                return (
                  <span
                    key={`${bId}-${idx}`}
                    className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] ${
                      isMil
                        ? 'border-[#38BDF8]/45 bg-sky-950/75 text-sky-100'
                        : 'border-slate-500/25 bg-[#0B111E] text-slate-200'
                    }`}
                  >
                    <Icon className={`h-2.5 w-2.5 ${isMil ? 'text-[#38BDF8]' : 'text-[#EAB308]'}`} />
                    <span>{def?.name ?? bId}</span>
                  </span>
                );
              })}
            </div>
          )}

          {/* Inline Construction Selector (Military vs Civilian Tabs) */}
          {showBuildMenu && isPlayerOwned && (
            <div
              data-testid="province-build-menu"
              className="mt-2 border-t border-slate-500/20 pt-2 space-y-1.5"
            >
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="build-cat-military"
                  onClick={() => setBuildFilter('military')}
                  className={`rounded-[4px] border py-1 text-[10px] font-bold cursor-pointer ${
                    buildFilter === 'military'
                      ? 'border-[#38BDF8] bg-sky-950/85 text-white'
                      : 'border-slate-700 bg-[#0B111E] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Askeri Tesisler ({militaryBuildings.length})
                </button>
                <button
                  type="button"
                  data-testid="build-cat-civilian"
                  onClick={() => setBuildFilter('civilian')}
                  className={`rounded-[4px] border py-1 text-[10px] font-bold cursor-pointer ${
                    buildFilter === 'civilian'
                      ? 'border-[#EAB308] bg-amber-950/75 text-[#FDE047]'
                      : 'border-slate-700 bg-[#0B111E] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sivil Altyapı ({civilianBuildings.length})
                </button>
              </div>

              <div className="max-h-[192px] space-y-1 overflow-y-auto custom-scroll pr-0.5">
                {visibleCatalog.map((bld) => {
                  const full = builtIds.length >= province.maxSlots;
                  const canAfford = playerTreasury >= bld.cost && !full;
                  const Icon = getBuildingIcon(bld);
                  return (
                    <button
                      key={bld.id}
                      type="button"
                      data-testid={`build-item-${bld.id}`}
                      disabled={!canAfford}
                      onClick={() => onConstructBuilding(province.id, bld)}
                      className={`flex w-full items-center justify-between gap-2 rounded-[4px] border px-2 py-1.5 text-left transition-colors ${
                        canAfford
                          ? 'hoi-slot cursor-pointer'
                          : 'border-slate-800 bg-[#0B111E]/70 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <div
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border ${
                            bld.category === 'military'
                              ? 'border-[#38BDF8]/40 bg-sky-950/70 text-[#38BDF8]'
                              : 'border-[#EAB308]/35 bg-amber-950/60 text-[#EAB308]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-semibold text-slate-100">
                            {bld.name}
                          </div>
                          <div className="truncate text-[9.5px] text-sky-300">
                            {getBuildingEffectTag(bld)}
                          </div>
                          <div className="truncate text-[9.5px] text-slate-400">
                            {bld.description}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-num text-[11px] font-bold text-[#EAB308]">
                        {bld.cost}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </section>

      {/* ADJACENT FRONTLINE BORDER GARRISON MINI-CARD */}
      {primaryGarrison && (
        <aside
          aria-label="Sınır Nöbet Garnizonu"
          className="pointer-events-auto hoi-panel hidden sm:flex w-[172px] flex-col overflow-hidden rounded-[8px] text-slate-100"
        >
          <div className="warroom-topbar flex items-center justify-between gap-1 px-2 py-1.5">
            <span
              className="flex items-center gap-1 truncate text-[10px] font-semibold"
              style={{ color: primaryGarrison.army.color }}
            >
              <Swords className="h-3 w-3 shrink-0" />
              Sınır Nöbeti
            </span>
            {borderGarrisons.length > 1 && (
              <span className="rounded bg-slate-800 px-1 text-[9px] font-mono-num text-sky-300">
                +{borderGarrisons.length - 1}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center p-2 text-center">
            <div className="truncate w-full text-[11px] font-bold text-white">
              {primaryGarrison.army.armyName}
            </div>
            <div className="truncate w-full text-[9.5px] text-slate-400">
              {primaryGarrison.army.commanderName}
            </div>

            <div className="mt-1.5 flex items-center gap-1 rounded-[4px] border border-sky-400/40 bg-sky-900/75 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white shadow-sm">
              <span>{formatShortSoldiers(primaryGarrison.soldiers)} Asker</span>
            </div>

            <div className="mt-1 font-mono-num text-[9px] text-slate-300">
              {primaryGarrison.tanks} Tank · {primaryGarrison.artillery} Top
            </div>

            {isPlayerOwned && (
              <div className="mt-2 w-full space-y-1">
                <button
                  type="button"
                  data-testid="province-command-army-btn"
                  onClick={() => onSelectCommanderArmy(primaryGarrison.army.id)}
                  className={`hoi-slot w-full rounded-[4px] py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                    selectedCommanderArmyId === primaryGarrison.army.id
                      ? 'hoi-slot-active text-sky-100'
                      : 'text-slate-200'
                  }`}
                >
                  {selectedCommanderArmyId === primaryGarrison.army.id
                    ? 'Komutan Seçili'
                    : 'Komutanı Seç'}
                </button>
                {borderGarrisons.length > 1 && (
                  <div className="flex flex-wrap justify-center gap-1 pt-0.5">
                    {borderGarrisons.slice(0, 3).map((g) => (
                      <button
                        key={g.army.id}
                        type="button"
                        onClick={() => onSelectCommanderArmy(g.army.id)}
                        className={`rounded-[3px] border px-1.5 py-0.5 text-[9px] font-mono-num cursor-pointer ${
                          selectedCommanderArmyId === g.army.id
                            ? 'border-[#38BDF8] bg-sky-900 text-white'
                            : 'border-slate-700 bg-[#0B111E] text-slate-300'
                        }`}
                      >
                        {g.army.armyName.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};

