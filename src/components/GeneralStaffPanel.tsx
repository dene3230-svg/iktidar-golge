import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  ChevronDown,
  ChevronRight,
  Compass,
  Cpu,
  Crosshair,
  GitBranch,
  Layers,
  MapPin,
  Merge,
  Minus,
  Play,
  Plus,
  Shield,
  Sliders,
  Split,
  Star,
  Swords,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ARMY_ORDER_META,
  BATTALION_CATALOG,
  BRIGADE_SUBTYPE_META,
  COMMANDER_RANK_META,
  ECHELON_META,
  ECHELON_ORDER,
  computeCompositionStats,
  formatPersonnel,
} from '../game/militaryData';
import { getDefenseEmblem, getStateCoatOfArms } from '../game/emblemRegistry';
import { CommanderPortrait } from './CommanderPortrait';
import { OfficialEmblem } from './OfficialEmblem';
import type {
  ArmyEchelon,
  ArmyOrderType,
  ArmyUnit,
  BattalionType,
  BrigadeSubtype,
  CampaignState,
  CommanderRank,
  DivisionTemplate,
  UnitComposition,
} from '../types/game';

interface GeneralStaffPanelProps {
  campaign: CampaignState;
  selectedProvinceId: string | null;
  selectedArmyId: string | null;
  initialSubTab?: 'hierarchy' | 'commanders' | 'designer' | 'plans';
  editingUnitId?: string | null;
  onFocusArmy: (armyId: string, provinceId: string) => void;
  onSetArmyOrder: (armyId: string, order: ArmyOrderType) => void;
  onAssignCommander: (commanderId: string, unitId: string | null) => void;
  onPromoteCommander: (commanderId: string) => void;
  onUpdateUnitComposition: (armyId: string, composition: UnitComposition) => void;
  onSaveTemplate: (template: DivisionTemplate) => void;
  onRecruitFromTemplate: (
    provinceId: string,
    templateId: string,
    parentId: string | null
  ) => void;
  onSplitUnit: (armyId: string) => void;
  onMergeUnits: (primaryId: string, secondaryId: string) => void;
  onReassignParent: (armyId: string, newParentId: string | null) => void;
  onStartDrawBattlePlan: (armyId: string, step: 'frontline' | 'target') => void;
  onExecuteBattlePlan: (planId: string) => void;
  onDeleteBattlePlan: (planId: string) => void;
  onUpgradeMilitaryTech: () => void;
  onClose: () => void;
}

const RANK_FILTER_OPTIONS: { id: 'all' | CommanderRank; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'general', label: 'Orgeneral' },
  { id: 'lieutenant_general', label: 'Korgeneral' },
  { id: 'major_general', label: 'Tümgeneral' },
  { id: 'brigadier', label: 'Tuğgeneral' },
];

export const GeneralStaffPanel: React.FC<GeneralStaffPanelProps> = React.memo(({
  campaign,
  selectedProvinceId,
  selectedArmyId,
  initialSubTab = 'hierarchy',
  editingUnitId = null,
  onFocusArmy,
  onSetArmyOrder,
  onAssignCommander,
  onPromoteCommander,
  onUpdateUnitComposition,
  onSaveTemplate,
  onRecruitFromTemplate,
  onSplitUnit,
  onMergeUnits,
  onReassignParent,
  onStartDrawBattlePlan,
  onExecuteBattlePlan,
  onDeleteBattlePlan,
  onUpgradeMilitaryTech,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'hierarchy' | 'commanders' | 'designer' | 'plans'>(
    editingUnitId ? 'designer' : initialSubTab
  );
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [rankFilter, setRankFilter] = useState<'all' | CommanderRank>('all');
  const [mergeSourceId, setMergeSourceId] = useState<string | null>(null);

  // Division Designer state (either editing an active unit OR editing/creating a template)
  const playerArmies = useMemo(
    () => campaign.armies.filter((a) => a.countryId === campaign.playerCountryId),
    [campaign.armies, campaign.playerCountryId]
  );
  const playerCities = useMemo(
    () => Object.values(campaign.cities).filter((c) => c.countryId === campaign.playerCountryId),
    [campaign.cities, campaign.playerCountryId]
  );
  const templates = campaign.divisionTemplates ?? [];
  const commanders = campaign.commanders ?? [];
  const battlePlans = campaign.battlePlans ?? [];
  const player = campaign.countries[campaign.playerCountryId];

  const [designerMode, setDesignerMode] = useState<'template' | 'unit'>(
    editingUnitId ? 'unit' : 'template'
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    templates[0]?.id ?? 'tpl_commando_bde'
  );
  const [activeEditUnitId, setActiveEditUnitId] = useState<string>(
    editingUnitId ?? selectedArmyId ?? playerArmies[0]?.id ?? ''
  );

  const initialDraftComp: UnitComposition = useMemo(() => {
    if (editingUnitId) {
      const u = playerArmies.find((a) => a.id === editingUnitId);
      if (u) return { ...u.composition };
    }
    const t = templates.find((x) => x.id === selectedTemplateId) ?? templates[0];
    return t
      ? { ...t.composition }
      : { infantry_bn: 3, tank_bn: 1, artillery_bn: 1, uav_co: 1, aa_bn: 1, logistics_co: 1 };
  }, [editingUnitId, playerArmies, templates, selectedTemplateId]);

  const [draftName, setDraftName] = useState<string>(
    templates.find((x) => x.id === selectedTemplateId)?.name ?? 'Özel Muharebe Tugayı'
  );
  const [draftEchelon, setDraftEchelon] = useState<ArmyEchelon>(
    templates.find((x) => x.id === selectedTemplateId)?.echelon ?? 'brigade'
  );
  const [draftSubtype, setDraftSubtype] = useState<BrigadeSubtype>(
    templates.find((x) => x.id === selectedTemplateId)?.brigadeSubtype ?? 'commando'
  );
  const [draftComp, setDraftComp] = useState<UnitComposition>(initialDraftComp);

  const defaultRecruitCity =
    selectedProvinceId && campaign.cities[selectedProvinceId]?.countryId === campaign.playerCountryId
      ? selectedProvinceId
      : playerCities.find((c) => c.buildings?.includes('b_barracks_training'))?.id ??
        playerCities[0]?.id ??
        '';
  const [recruitProvinceId, setRecruitProvinceId] = useState<string>(defaultRecruitCity);
  const [recruitParentId, setRecruitParentId] = useState<string>('');

  const totalPersonnel = playerArmies.reduce((sum, a) => sum + (a.personnel ?? 0), 0);
  const totalFirepower = playerArmies.reduce((sum, a) => sum + (a.firepower ?? a.strength), 0);

  // Build hierarchy tree: root nodes have parentId === null or missing parent
  const armyIdsSet = useMemo(() => new Set(playerArmies.map((a) => a.id)), [playerArmies]);
  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, ArmyUnit[]>();
    for (const unit of playerArmies) {
      const key = unit.parentId && armyIdsSet.has(unit.parentId) ? unit.parentId : null;
      const list = map.get(key) ?? [];
      list.push(unit);
      map.set(key, list);
    }
    // Sort each level from highest echelon down
    for (const [k, list] of map.entries()) {
      list.sort(
        (a, b) =>
          ECHELON_ORDER.indexOf(b.echelon) - ECHELON_ORDER.indexOf(a.echelon) ||
          a.name.localeCompare(b.name, 'tr')
      );
      map.set(k, list);
    }
    return map;
  }, [playerArmies, armyIdsSet]);

  const selectTemplateForEdit = (tpl: DivisionTemplate) => {
    setDesignerMode('template');
    setSelectedTemplateId(tpl.id);
    setDraftName(tpl.name);
    setDraftEchelon(tpl.echelon);
    setDraftSubtype(tpl.brigadeSubtype);
    setDraftComp({ ...tpl.composition });
  };

  const openUnitInDesigner = (unit: ArmyUnit) => {
    setDesignerMode('unit');
    setActiveEditUnitId(unit.id);
    setDraftName(unit.name);
    setDraftEchelon(unit.echelon);
    setDraftSubtype(unit.brigadeSubtype ?? 'mechanized');
    setDraftComp({ ...unit.composition });
    setSubTab('designer');
  };

  const adjustBattalion = (bnId: BattalionType, delta: number) => {
    const def = BATTALION_CATALOG.find((b) => b.id === bnId);
    if (!def) return;
    setDraftComp((prev) => ({
      ...prev,
      [bnId]: Math.max(0, Math.min(def.maxSlots, (prev[bnId] ?? 0) + delta)),
    }));
  };

  const editingUnitObj =
    designerMode === 'unit' ? playerArmies.find((a) => a.id === activeEditUnitId) ?? null : null;
  const previewEchelon = editingUnitObj ? editingUnitObj.echelon : draftEchelon;
  const previewCmd = editingUnitObj?.commanderId
    ? commanders.find((c) => c.id === editingUnitObj.commanderId)
    : null;
  const previewStats = computeCompositionStats(previewEchelon, draftComp, previewCmd);

  const renderHierarchyNode = (unit: ArmyUnit, depth: number): React.ReactNode => {
    const children = childrenByParent.get(unit.id) ?? [];
    const hasChildren = children.length > 0;
    const isCollapsed = Boolean(collapsedIds[unit.id]);
    const eMeta = ECHELON_META[unit.echelon];
    const orderMeta = ARMY_ORDER_META[unit.order ?? 'idle'];
    const cityName = campaign.cities[unit.provinceId]?.name ?? unit.provinceId;
    const cmd = unit.commanderId ? commanders.find((c) => c.id === unit.commanderId) : null;
    const isSelected = selectedArmyId === unit.id;
    const isMergeSource = mergeSourceId === unit.id;
    const mergeCandidate =
      mergeSourceId &&
      mergeSourceId !== unit.id &&
      playerArmies.find((x) => x.id === mergeSourceId)?.echelon === unit.echelon &&
      eMeta.nextEchelon !== null;

    // Higher-echelon units eligible as parent
    const eligibleParents = playerArmies.filter(
      (p) =>
        p.id !== unit.id &&
        ECHELON_ORDER.indexOf(p.echelon) > ECHELON_ORDER.indexOf(unit.echelon)
    );

    return (
      <div key={unit.id} className="space-y-1">
        <div
          data-testid={`hq-unit-${unit.id}`}
          style={{ marginLeft: `${depth * 14}px` }}
          className={`rounded-[6px] border p-2 transition-colors ${
            isSelected
              ? 'border-[#38BDF8] bg-sky-950/55'
              : isMergeSource
                ? 'border-[#EAB308] bg-amber-950/45'
                : 'border-slate-600/30 bg-[#0B111E]/90 hover:border-slate-500/50'
          }`}
        >
          {/* Top Row: Expand toggle, Echelon Badge, Name, Personnel & Focus */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedIds((prev) => ({ ...prev, [unit.id]: !prev[unit.id] }))
                  }
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] bg-slate-800/80 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Alt birlikleri aç/kapat"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <span className="inline-block w-3 shrink-0 border-b border-l border-slate-600/60 h-2.5 -mt-1.5 rounded-bl-[2px]" />
              )}

              <span
                className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono-num text-[9px] font-bold tracking-wider ${
                  unit.echelon === 'army'
                    ? 'border-[#EAB308]/60 bg-amber-950/75 text-[#EAB308]'
                    : unit.echelon === 'corps'
                      ? 'border-[#38BDF8]/60 bg-sky-950/75 text-[#38BDF8]'
                      : unit.echelon === 'division'
                        ? 'border-emerald-500/50 bg-emerald-950/70 text-emerald-300'
                        : 'border-slate-500/45 bg-slate-800/80 text-slate-200'
                }`}
              >
                {eMeta.symbol} {eMeta.shortCode}
              </span>

              <button
                type="button"
                onClick={() => onFocusArmy(unit.id, unit.provinceId)}
                className="truncate text-left text-xs font-bold text-white hover:text-[#38BDF8] cursor-pointer"
              >
                {unit.name}
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono-num text-[10px] font-semibold text-slate-200">
                {formatPersonnel(unit.personnel)}/{formatPersonnel(unit.maxPersonnel)}
              </span>
              <button
                type="button"
                onClick={() => onFocusArmy(unit.id, unit.provinceId)}
                title="Haritada Odaklan ve Seç"
                className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-600/40 bg-slate-900 text-[#38BDF8] hover:border-[#38BDF8] cursor-pointer"
              >
                <MapPin className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Middle Info Row: Location, Commander, Active Order & Bars */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Compass className="h-3 w-3 text-slate-500" />
              <strong className="text-slate-200">{cityName}</strong>
              {unit.targetProvinceId && (
                <span className="text-[#38BDF8]">
                  → {campaign.cities[unit.targetProvinceId]?.name ?? unit.targetProvinceId}
                </span>
              )}
            </span>

            <span className="truncate text-slate-300">
              {cmd ? (
                <>
                  <strong className="text-[#EAB308]">
                    {COMMANDER_RANK_META[cmd.rank].shortTitle}
                  </strong>{' '}
                  {cmd.name}
                </>
              ) : (
                <span className="text-amber-400/90">Komutan Atanmamış</span>
              )}
            </span>

            <span
              className="rounded-[3px] border px-1.5 py-0.5 text-[9px] font-semibold"
              style={{
                borderColor: `${orderMeta.accentColor}66`,
                color: orderMeta.accentColor,
                backgroundColor: `${orderMeta.accentColor}18`,
              }}
            >
              {orderMeta.shortLabel}
              {unit.entrenchment > 0 ? ` · +%${unit.entrenchment} Tahkimat` : ''}
            </span>
          </div>

          {/* Mini Combat/Morale/Supply strip */}
          <div className="mt-1.5 grid grid-cols-4 gap-1.5 text-[9.5px]">
            <div className="rounded-[3px] bg-slate-900/90 px-1.5 py-0.5 flex items-center justify-between">
              <span className="text-slate-400">Ateş</span>
              <span className="font-mono-num font-bold text-rose-300">{unit.firepower}</span>
            </div>
            <div className="rounded-[3px] bg-slate-900/90 px-1.5 py-0.5 flex items-center justify-between">
              <span className="text-slate-400">Zırh</span>
              <span className="font-mono-num font-bold text-sky-300">{unit.armor}</span>
            </div>
            <div className="rounded-[3px] bg-slate-900/90 px-1.5 py-0.5 flex items-center justify-between">
              <span className="text-slate-400">Moral</span>
              <span className="font-mono-num font-bold text-emerald-300">%{unit.morale}</span>
            </div>
            <div className="rounded-[3px] bg-slate-900/90 px-1.5 py-0.5 flex items-center justify-between">
              <span className="text-slate-400">İkmal</span>
              <span
                className={`font-mono-num font-bold ${
                  unit.supply < 40 ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                %{unit.supply}
              </span>
            </div>
          </div>

          {/* Action Row: Edit Template, Split, Merge, Battle Plan, Parent Selector */}
          <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-700/40 pt-1.5">
            <button
              type="button"
              data-testid={`hq-edit-comp-${unit.id}`}
              onClick={() => openUnitInDesigner(unit)}
              className="hoi-slot flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 cursor-pointer"
            >
              <Sliders className="h-2.5 w-2.5 text-[#38BDF8]" />
              <span>Tabur Düzenle</span>
            </button>

            {eMeta.prevEchelon && (
              <button
                type="button"
                data-testid={`hq-split-${unit.id}`}
                onClick={() => onSplitUnit(unit.id)}
                className="hoi-slot flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 cursor-pointer"
              >
                <Split className="h-2.5 w-2.5 text-[#EAB308]" />
                <span>Böl (2 {ECHELON_META[eMeta.prevEchelon].label})</span>
              </button>
            )}

            {eMeta.nextEchelon && !mergeCandidate && (
              <button
                type="button"
                data-testid={`hq-merge-start-${unit.id}`}
                onClick={() => setMergeSourceId(isMergeSource ? null : unit.id)}
                className={`flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  isMergeSource
                    ? 'border-[#EAB308] bg-amber-900/70 text-white'
                    : 'border-slate-600/45 bg-slate-900 text-slate-200 hover:border-[#EAB308]'
                }`}
              >
                <Merge className="h-2.5 w-2.5 text-[#EAB308]" />
                <span>{isMergeSource ? 'İptal' : 'Birleştir'}</span>
              </button>
            )}

            {mergeCandidate && mergeSourceId && (
              <button
                type="button"
                data-testid={`hq-merge-confirm-${unit.id}`}
                onClick={() => {
                  onMergeUnits(mergeSourceId, unit.id);
                  setMergeSourceId(null);
                }}
                className="flex items-center gap-1 rounded-[3px] border border-emerald-400 bg-emerald-900/80 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Merge className="h-2.5 w-2.5" />
                <span>Burada Birleştir ({ECHELON_META[eMeta.nextEchelon!].label})</span>
              </button>
            )}

            {(unit.echelon === 'army' || unit.echelon === 'corps') && (
              <button
                type="button"
                data-testid={`hq-draw-plan-${unit.id}`}
                onClick={() => onStartDrawBattlePlan(unit.id, 'frontline')}
                className="flex items-center gap-1 rounded-[3px] border border-rose-500/45 bg-rose-950/55 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200 hover:border-rose-400 cursor-pointer"
              >
                <Crosshair className="h-2.5 w-2.5" />
                <span>Savaş Planı Çiz</span>
              </button>
            )}

            {eligibleParents.length > 0 && (
              <select
                aria-label={`${unit.name} üst komutanlığı`}
                value={unit.parentId ?? ''}
                onChange={(e) => onReassignParent(unit.id, e.target.value || null)}
                className="ml-auto rounded-[3px] border border-slate-600/45 bg-slate-950 px-1.5 py-0.5 text-[9.5px] text-slate-300 outline-none focus:border-[#38BDF8]"
              >
                <option value="">Bağımsız Karargah</option>
                {eligibleParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    Bağlı: {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div className="space-y-1">
            {children.map((child) => renderHierarchyNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const filteredCommanders = commanders.filter(
    (c) => rankFilter === 'all' || c.rank === rankFilter
  );

  const selectedRecruitTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0];
  const recruitProvObj = campaign.cities[recruitProvinceId];
  const hasBarracksBonus = Boolean(recruitProvObj?.buildings?.includes('b_barracks_training'));
  const recruitTplStats = selectedRecruitTemplate
    ? computeCompositionStats(selectedRecruitTemplate.echelon, selectedRecruitTemplate.composition, null)
    : null;
  const recruitGoldFinal = recruitTplStats
    ? hasBarracksBonus
      ? Math.round(recruitTplStats.costGold * 0.85)
      : recruitTplStats.costGold
    : 0;

  return (
    <aside
      aria-label="Genelkurmay Başkanlığı ve Ordu Yönetim Karargahı"
      data-testid="general-staff-panel"
      className="pointer-events-auto hoi-panel fixed left-[56px] top-[72px] bottom-3 z-40 flex w-[564px] max-w-[calc(100vw-66px)] flex-col overflow-hidden rounded-[8px] text-slate-100"
    >
      {/* HEADER BAR */}
      <div className="warroom-topbar flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {player ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <OfficialEmblem spec={getDefenseEmblem(player)} size={38} shape="circle" />
              <OfficialEmblem
                spec={getStateCoatOfArms(player)}
                size={26}
                shape="circle"
                showShortCode={false}
              />
            </div>
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] border border-[#EAB308]/55 bg-amber-950/60 text-[#EAB308]">
              <Swords className="h-4.5 w-4.5" />
            </div>
          )}
          <div className="min-w-0 leading-tight">
            <h2 className="truncate font-display text-xs font-bold tracking-[0.12em] uppercase text-white">
              GENELKURMAY BAŞKANLIĞI · ORDU KARARGAHI
            </h2>
            <p className="truncate text-[10px] text-slate-400">
              {playerArmies.length} Birlik · {totalPersonnel.toLocaleString('tr-TR')} Personel · Toplam Ateş Gücü{' '}
              <span className="font-mono-num text-[#38BDF8] font-bold">{totalFirepower}</span> · Doktrin Sv.
              {campaign.militaryTechLevel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Genelkurmay panelini kapat"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-slate-500/30 bg-[#0B111E] text-slate-300 hover:border-[#38BDF8] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 4 SUB-TABS */}
      <div className="grid grid-cols-4 gap-1 border-b border-slate-500/20 bg-[#0B111E]/95 p-1.5">
        {(
          [
            { id: 'hierarchy', label: 'Emir-Komuta', Icon: GitBranch },
            { id: 'commanders', label: `Komutanlar (${commanders.length})`, Icon: Award },
            { id: 'designer', label: 'Şablon & Sevk', Icon: Layers },
            { id: 'plans', label: `Savaş Planı (${battlePlans.length})`, Icon: Crosshair },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`hq-tab-${id}`}
              onClick={() => setSubTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-[5px] border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[#38BDF8]/70 bg-sky-950/80 text-white'
                  : 'border-slate-700/50 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-slate-400'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
        {/* ==================== TAB 1: 4-TIER HIERARCHY TREE ==================== */}
        {subTab === 'hierarchy' && (
          <div data-testid="hq-hierarchy-view" className="space-y-2.5">
            {/* Summary Echelon Strip */}
            <div className="grid grid-cols-4 gap-1.5">
              {(['army', 'corps', 'division', 'brigade'] as ArmyEchelon[]).map((ec) => {
                const count = playerArmies.filter((a) => a.echelon === ec).length;
                const meta = ECHELON_META[ec];
                return (
                  <div
                    key={ec}
                    className="aoh-metric-well rounded-[5px] px-2 py-1.5 text-center"
                  >
                    <div className="font-mono-num text-[9px] text-[#38BDF8] font-bold">
                      {meta.symbol} · {meta.maxPersonnelHint}
                    </div>
                    <div className="text-sm font-bold text-white font-mono-num">{count}</div>
                    <div className="text-[10px] text-slate-400">{meta.label}</div>
                  </div>
                );
              })}
            </div>

            {mergeSourceId && (
              <div className="flex items-center justify-between rounded-[5px] border border-[#EAB308]/60 bg-amber-950/60 px-3 py-1.5 text-[11px] text-amber-100">
                <span>
                  Birleştirme modu aktif: Aynı kademedeki ikinci birliği seçin.
                </span>
                <button
                  type="button"
                  onClick={() => setMergeSourceId(null)}
                  className="rounded-[3px] border border-amber-400/50 px-2 py-0.5 text-[10px] font-bold hover:bg-amber-900 cursor-pointer"
                >
                  Vazgeç
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              {(childrenByParent.get(null) ?? []).map((root) => renderHierarchyNode(root, 0))}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: RANKED COMMANDERS & PROMOTION ==================== */}
        {subTab === 'commanders' && (
          <div data-testid="hq-commanders-view" className="space-y-2.5">
            {/* Rank filter buttons */}
            <div className="flex flex-wrap gap-1">
              {RANK_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRankFilter(opt.id)}
                  className={`rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold cursor-pointer ${
                    rankFilter === opt.id
                      ? 'border-[#38BDF8] bg-sky-950/80 text-white'
                      : 'border-slate-700/60 bg-slate-900/75 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredCommanders.map((cmd) => {
                const rMeta = COMMANDER_RANK_META[cmd.rank];
                const assignedUnit = cmd.assignedUnitId
                  ? playerArmies.find((a) => a.id === cmd.assignedUnitId)
                  : null;
                const canPromote = Boolean(rMeta.nextRank) && cmd.xp >= rMeta.promoteXp;
                const xpPct = rMeta.nextRank
                  ? Math.min(100, Math.round((cmd.xp / rMeta.promoteXp) * 100))
                  : 100;

                // Units eligible for this commander's rank
                const rankOrder: Record<CommanderRank, number> = {
                  brigadier: 1,
                  major_general: 2,
                  lieutenant_general: 3,
                  general: 4,
                };
                const eligibleUnits = playerArmies.filter(
                  (u) => rankOrder[cmd.rank] >= rankOrder[ECHELON_META[u.echelon].requiredRank]
                );

                return (
                  <div
                    key={cmd.id}
                    data-testid={`hq-commander-${cmd.id}`}
                    className="flex gap-2.5 rounded-[6px] border border-slate-600/30 bg-[#0B111E]/95 p-2.5"
                  >
                    <CommanderPortrait
                      name={cmd.name}
                      rank={cmd.rank}
                      accentColor={cmd.accentColor}
                      className="h-[74px] w-[62px]"
                    />

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-[3px] border border-[#EAB308]/50 bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-bold text-[#EAB308]">
                              {rMeta.label}
                            </span>
                            <h3 className="truncate text-xs font-bold text-white">{cmd.name}</h3>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px]">
                            <span className="text-[#38BDF8] font-semibold">{cmd.traitName}</span>
                            <span className="text-emerald-400 font-mono-num">
                              ({cmd.traitBonusLabel})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 text-[#EAB308] shrink-0" title={`Komuta Yeteneği Sv.${cmd.skill}`}>
                          <Star className="h-3 w-3 fill-[#EAB308]" />
                          <span className="font-mono-num text-[11px] font-bold">{cmd.skill}</span>
                        </div>
                      </div>

                      {/* XP & Promotion Bar */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <div className="flex justify-between text-[9.5px] text-slate-400">
                            <span>
                              Tecrübe: <strong className="font-mono-num text-slate-200">{cmd.xp} XP</strong>
                            </span>
                            <span>
                              {rMeta.nextRank
                                ? `Terfi (${COMMANDER_RANK_META[rMeta.nextRank].label}): ${rMeta.promoteXp} XP`
                                : 'En Üst Rütbe'}
                            </span>
                          </div>
                          <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                canPromote ? 'bg-emerald-400' : 'bg-[#38BDF8]'
                              }`}
                              style={{ width: `${xpPct}%` }}
                            />
                          </div>
                        </div>

                        {rMeta.nextRank && (
                          <button
                            type="button"
                            data-testid={`hq-promote-${cmd.id}`}
                            disabled={!canPromote}
                            onClick={() => onPromoteCommander(cmd.id)}
                            className={`flex shrink-0 items-center gap-1 rounded-[4px] border px-2 py-1 text-[10px] font-bold transition-colors ${
                              canPromote
                                ? 'border-emerald-400 bg-emerald-900/80 text-white hover:bg-emerald-800 cursor-pointer'
                                : 'border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <ArrowUpCircle className="h-3 w-3" />
                            <span>Terfi Et</span>
                          </button>
                        )}
                      </div>

                      {/* Assignment Dropdown */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <select
                          aria-label={`${cmd.name} birlik ataması`}
                          data-testid={`hq-assign-select-${cmd.id}`}
                          value={cmd.assignedUnitId ?? ''}
                          onChange={(e) => onAssignCommander(cmd.id, e.target.value || null)}
                          className="flex-1 rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[10.5px] text-slate-100 outline-none focus:border-[#38BDF8]"
                        >
                          <option value="">Karargah Rezervinde (Boşta)</option>
                          {eligibleUnits.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({ECHELON_META[u.echelon].label} ·{' '}
                              {campaign.cities[u.provinceId]?.name ?? u.provinceId})
                            </option>
                          ))}
                        </select>
                        {assignedUnit && (
                          <button
                            type="button"
                            onClick={() => onFocusArmy(assignedUnit.id, assignedUnit.provinceId)}
                            className="hoi-slot rounded-[4px] px-2 py-1 text-[10px] font-semibold text-sky-200 cursor-pointer"
                          >
                            Göster
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: DIVISION DESIGNER & RECRUITMENT ==================== */}
        {subTab === 'designer' && (
          <div data-testid="hq-designer-view" className="space-y-3">
            {/* Mode switcher: Template Designer vs Live Active Unit Editor */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setDesignerMode('template')}
                className={`rounded-[5px] border py-1.5 text-[11px] font-bold cursor-pointer ${
                  designerMode === 'template'
                    ? 'border-[#38BDF8] bg-sky-950/80 text-white'
                    : 'border-slate-700 bg-slate-900/75 text-slate-400'
                }`}
              >
                Şablon Tasarımı & Yeni Birlik Sevk
              </button>
              <button
                type="button"
                onClick={() => {
                  setDesignerMode('unit');
                  const target =
                    playerArmies.find((a) => a.id === activeEditUnitId) ?? playerArmies[0];
                  if (target) openUnitInDesigner(target);
                }}
                className={`rounded-[5px] border py-1.5 text-[11px] font-bold cursor-pointer ${
                  designerMode === 'unit'
                    ? 'border-[#EAB308] bg-amber-950/70 text-[#EAB308]'
                    : 'border-slate-700 bg-slate-900/75 text-slate-400'
                }`}
              >
                Aktif Birlik Tabur Düzenleme
              </button>
            </div>

            {/* Selector Row */}
            {designerMode === 'template' ? (
              <div className="flex flex-wrap gap-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    data-testid={`hq-tpl-${tpl.id}`}
                    onClick={() => selectTemplateForEdit(tpl)}
                    className={`rounded-[4px] border px-2 py-1 text-[10.5px] font-semibold cursor-pointer ${
                      selectedTemplateId === tpl.id
                        ? 'border-[#38BDF8] bg-sky-950/80 text-white'
                        : 'border-slate-700/70 bg-slate-900/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    [{ECHELON_META[tpl.echelon].shortCode}] {tpl.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 shrink-0">Düzenlenen Birlik:</span>
                <select
                  value={activeEditUnitId}
                  onChange={(e) => {
                    const u = playerArmies.find((x) => x.id === e.target.value);
                    if (u) openUnitInDesigner(u);
                  }}
                  className="flex-1 rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-xs text-white"
                >
                  {playerArmies.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({ECHELON_META[u.echelon].label} ·{' '}
                      {campaign.cities[u.provinceId]?.name ?? u.provinceId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Template Name / Echelon / Subtype Controls (when in template mode) */}
            {designerMode === 'template' && (
              <div className="grid grid-cols-3 gap-2 rounded-[6px] border border-slate-600/30 bg-[#0B111E]/90 p-2">
                <div>
                  <label className="block text-[9.5px] text-slate-400 mb-0.5">Şablon Adı</label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="block text-[9.5px] text-slate-400 mb-0.5">Kademe</label>
                  <select
                    value={draftEchelon}
                    onChange={(e) => setDraftEchelon(e.target.value as ArmyEchelon)}
                    className="w-full rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none focus:border-[#38BDF8]"
                  >
                    <option value="brigade">Tugay (3k-5k)</option>
                    <option value="division">Tümen (10k-15k)</option>
                    <option value="corps">Kolordu (30k-50k)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9.5px] text-slate-400 mb-0.5">Sınıf / Doktrin</label>
                  <select
                    value={draftSubtype}
                    onChange={(e) => setDraftSubtype(e.target.value as BrigadeSubtype)}
                    className="w-full rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none focus:border-[#38BDF8]"
                  >
                    {(Object.keys(BRIGADE_SUBTYPE_META) as BrigadeSubtype[]).map((st) => (
                      <option key={st} value={st}>
                        {BRIGADE_SUBTYPE_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Live Derived Combat Stats Preview */}
            <div className="grid grid-cols-6 gap-1.5">
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">Personel</div>
                <div className="font-mono-num text-[11px] font-bold text-white">
                  {formatPersonnel(previewStats.maxPersonnel)}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">Ateş Gücü</div>
                <div
                  data-testid="designer-firepower"
                  className="font-mono-num text-[11px] font-bold text-rose-400"
                >
                  {previewStats.firepower}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">Zırh</div>
                <div
                  data-testid="designer-armor"
                  className="font-mono-num text-[11px] font-bold text-[#38BDF8]"
                >
                  {previewStats.armor}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">Hız</div>
                <div className="font-mono-num text-[11px] font-bold text-emerald-400">
                  {previewStats.speed}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">İkmal Tük.</div>
                <div className="font-mono-num text-[11px] font-bold text-[#EAB308]">
                  {previewStats.supplyUse}
                </div>
              </div>
              <div className="aoh-metric-well rounded-[4px] p-1.5 text-center">
                <div className="text-[9px] text-slate-400">Moral</div>
                <div className="font-mono-num text-[11px] font-bold text-sky-200">
                  %{previewStats.moraleCap}
                </div>
              </div>
            </div>

            {/* 6 Battalion Slots (+/-) */}
            <div className="space-y-1.5">
              {BATTALION_CATALOG.map((bn) => {
                const count = draftComp[bn.id] ?? 0;
                return (
                  <div
                    key={bn.id}
                    className="flex items-center justify-between gap-2 rounded-[5px] border border-slate-600/30 bg-[#0B111E]/95 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{bn.name}</span>
                        <span className="font-mono-num text-[9.5px] text-slate-400">
                          Ateş +{bn.firepower} · Zırh +{bn.armor} · İkmal{' '}
                          {bn.supplyUse >= 0 ? `+${bn.supplyUse}` : bn.supplyUse}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-slate-400">{bn.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`bn-minus-${bn.id}`}
                        disabled={count <= 0}
                        onClick={() => adjustBattalion(bn.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-600/50 bg-slate-900 text-slate-200 hover:border-rose-400 disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span
                        data-testid={`bn-count-${bn.id}`}
                        className="w-7 text-center font-mono-num text-xs font-bold text-white"
                      >
                        {count}
                      </span>
                      <button
                        type="button"
                        data-testid={`bn-plus-${bn.id}`}
                        disabled={count >= bn.maxSlots}
                        onClick={() => adjustBattalion(bn.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-600/50 bg-slate-900 text-slate-200 hover:border-[#38BDF8] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Save / Apply & Recruit Bar */}
            {designerMode === 'unit' && editingUnitObj ? (
              <button
                type="button"
                data-testid="designer-apply-unit-btn"
                onClick={() => onUpdateUnitComposition(editingUnitObj.id, draftComp)}
                className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-[#EAB308] bg-amber-950/80 py-2 text-xs font-bold text-[#FDE047] hover:bg-amber-900 cursor-pointer"
              >
                <Shield className="h-4 w-4" />
                <span>{editingUnitObj.name} Tabur Yapısını Güncelle</span>
              </button>
            ) : (
              <div className="space-y-2 rounded-[6px] border border-[#38BDF8]/35 bg-sky-950/25 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid="designer-save-tpl-btn"
                    onClick={() =>
                      onSaveTemplate({
                        id: selectedTemplateId,
                        name: draftName.trim() || 'Özel Birlik Şablonu',
                        echelon: draftEchelon,
                        brigadeSubtype: draftSubtype,
                        composition: { ...draftComp },
                      })
                    }
                    className="hoi-slot rounded-[4px] px-3 py-1.5 text-[11px] font-bold text-sky-200 cursor-pointer"
                  >
                    Şablonu Kaydet
                  </button>
                  <span className="font-mono-num text-[10.5px] text-slate-300">
                    Maliyet:{' '}
                    <strong className="text-[#EAB308]">{recruitGoldFinal} Altın</strong> ·{' '}
                    <strong className="text-sky-300">
                      {(recruitTplStats?.costManpower ?? 0).toLocaleString('tr-TR')} İnsan Gücü
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9.5px] text-slate-400 mb-0.5">
                      Konuşlandırılacak Şehir
                    </label>
                    <select
                      value={recruitProvinceId}
                      onChange={(e) => setRecruitProvinceId(e.target.value)}
                      className="w-full rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[11px] text-white"
                    >
                      {playerCities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.buildings?.includes('b_barracks_training') ? ' ★ Kışla (-%15)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9.5px] text-slate-400 mb-0.5">
                      Bağlanacağı Üst Karargah
                    </label>
                    <select
                      value={recruitParentId}
                      onChange={(e) => setRecruitParentId(e.target.value)}
                      className="w-full rounded-[4px] border border-slate-600/50 bg-slate-950 px-2 py-1 text-[11px] text-white"
                    >
                      <option value="">Bağımsız Birlik</option>
                      {playerArmies
                        .filter(
                          (u) =>
                            ECHELON_ORDER.indexOf(u.echelon) > ECHELON_ORDER.indexOf(draftEchelon)
                        )
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="designer-recruit-btn"
                  disabled={
                    !recruitProvinceId ||
                    !player ||
                    player.treasury < recruitGoldFinal ||
                    player.manpower < (recruitTplStats?.costManpower ?? 0)
                  }
                  onClick={() => {
                    if (!selectedRecruitTemplate) return;
                    onSaveTemplate({
                      id: selectedTemplateId,
                      name: draftName.trim() || selectedRecruitTemplate.name,
                      echelon: draftEchelon,
                      brigadeSubtype: draftSubtype,
                      composition: { ...draftComp },
                    });
                    onRecruitFromTemplate(
                      recruitProvinceId,
                      selectedTemplateId,
                      recruitParentId || null
                    );
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-[5px] border border-emerald-400/70 bg-emerald-800/85 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                >
                  <Users className="h-4 w-4" />
                  <span>
                    Seçili Şablondan Yeni {ECHELON_META[draftEchelon].label} Teşkil Et
                    {hasBarracksBonus ? ' (Kışla +Tecrübe)' : ''}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 4: HOI4 BATTLE PLANS & DOCTRINE ==================== */}
        {subTab === 'plans' && (
          <div data-testid="hq-plans-view" className="space-y-3">
            {/* Military Doctrine / Tech Upgrade */}
            <div className="flex items-center justify-between gap-3 rounded-[6px] border border-[#38BDF8]/35 bg-[#0B111E]/95 p-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Cpu className="h-4 w-4 text-[#38BDF8]" />
                  <span>TSK Müşterek Harp Doktrini · Seviye {campaign.militaryTechLevel}</span>
                </div>
                <p className="mt-0.5 text-[10.5px] text-slate-400">
                  Tüm ordulara +%{((campaign.militaryTechLevel - 1) * 12).toFixed(0)} taarruz ve ateş gücü bonusu sağlar.
                </p>
              </div>
              <button
                type="button"
                onClick={onUpgradeMilitaryTech}
                className="hoi-slot shrink-0 rounded-[5px] px-3 py-1.5 text-[11px] font-bold text-sky-200 cursor-pointer"
              >
                Doktrin Yükselt
              </button>
            </div>

            {/* Quick Plan Creator for Armies / Corps */}
            <div className="rounded-[6px] border border-slate-600/30 bg-[#0B111E]/95 p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-200">
                Haritada Yeni Cephe Hattı ve Taarruz Planı Çiz
              </div>
              <p className="text-[10px] text-slate-400">
                Bir Ordu veya Kolordu seçerek haritada dost sınır eyaletlerini Cephe Hattı, düşman şehirlerini Taarruz Hedefi olarak işaretleyin. Plan bekledikçe +%30&apos;a kadar Planlama Bonusu biriktirir.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {playerArmies
                  .filter((a) => a.echelon === 'army' || a.echelon === 'corps')
                  .map((hq) => (
                    <button
                      key={hq.id}
                      type="button"
                      data-testid={`hq-new-plan-${hq.id}`}
                      onClick={() => onStartDrawBattlePlan(hq.id, 'frontline')}
                      className="hoi-slot flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[10.5px] font-semibold text-sky-200 cursor-pointer"
                    >
                      <Crosshair className="h-3 w-3 text-[#EAB308]" />
                      <span>{hq.name} · Plan Çiz</span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Active Prepared Battle Plans */}
            {battlePlans.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-slate-600/50 bg-[#0B111E]/60 p-5 text-center text-xs text-slate-400">
                Henüz çizilmiş bir savaş planı yok. Yukarıdan bir Ordu veya Kolordu seçip haritada cephe hattı ve taarruz oku çizin.
              </div>
            ) : (
              <div className="space-y-2">
                {battlePlans.map((plan) => {
                  const hq = playerArmies.find((a) => a.id === plan.armyId);
                  return (
                    <div
                      key={plan.id}
                      data-testid={`hq-plan-card-${plan.id}`}
                      className="rounded-[6px] border border-slate-600/35 bg-[#0B111E]/95 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: plan.color }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-white">{plan.name}</div>
                            <div className="text-[10px] text-slate-400">
                              Karargah: {hq?.name ?? plan.armyId} · Cephe:{' '}
                              {plan.frontlineProvinceIds.length} il · Hedef:{' '}
                              {plan.targetProvinceIds.length} il
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="rounded-[4px] border border-emerald-500/50 bg-emerald-950/75 px-2 py-0.5 font-mono-num text-[10.5px] font-bold text-emerald-300">
                            +%{plan.planningBonus} Bonus
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteBattlePlan(plan.id)}
                            aria-label="Planı sil"
                            className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-700 bg-slate-900 text-slate-400 hover:border-rose-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onStartDrawBattlePlan(plan.armyId, 'frontline')}
                          className="hoi-slot rounded-[4px] px-2 py-1 text-[10px] font-semibold text-sky-200 cursor-pointer"
                        >
                          Cephe Hattını Düzenle
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartDrawBattlePlan(plan.armyId, 'target')}
                          className="hoi-slot rounded-[4px] px-2 py-1 text-[10px] font-semibold text-amber-200 cursor-pointer"
                        >
                          Taarruz Oku Ekle
                        </button>
                        <button
                          type="button"
                          data-testid={`hq-exec-plan-${plan.id}`}
                          onClick={() => onExecuteBattlePlan(plan.id)}
                          className="ml-auto flex items-center gap-1 rounded-[4px] border border-rose-500 bg-rose-700/90 px-3 py-1 text-[10.5px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                        >
                          <Play className="h-3 w-3 fill-white" />
                          <span>Planı Başlat</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
});

GeneralStaffPanel.displayName = 'GeneralStaffPanel';

