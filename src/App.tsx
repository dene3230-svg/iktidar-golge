import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Play, Swords, X } from 'lucide-react';
import { AboutModal } from './components/AboutModal';
import { ArmyCommandPanel } from './components/ArmyCommandPanel';
import { BootOverlay } from './components/BootOverlay';
import { EventModal } from './components/EventModal';
import { ForeignCountryPanel } from './components/ForeignCountryPanel';
import { GameHUD } from './components/GameHUD';
import { GeneralStaffPanel } from './components/GeneralStaffPanel';
import { IntelligenceAgencyPanel } from './components/IntelligenceAgencyPanel';
import { MainMenu } from './components/MainMenu';
import { MinistriesCommandPanel } from './components/MinistriesCommandPanel';
import { MinistryPanel } from './components/MinistryPanel';
import { NewGameModal } from './components/NewGameModal';
import { ProvinceCard } from './components/ProvinceCard';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SettingsModal } from './components/SettingsModal';
import { StateGovernancePanel } from './components/StateGovernancePanel';
import { StatusModal } from './components/StatusModal';
import {
  WorldMapCanvas,
  type BattlePlanDrawMode,
  type WorldMapHandle,
} from './components/WorldMapCanvas';
import {
  resolveAdmin1BaseColor,
  type Admin1ProvinceShape,
} from './game/admin1Loader';
import {
  createInitialCommanders,
  createInitialDivisionTemplates,
} from './game/militaryData';
import { createInitialIntelligenceState } from './game/intelligenceData';
import {
  advanceSimulationStep,
  applyDiplomaticAction,
  applyEventChoice,
  applyLobbyDeal,
  assignCommanderToUnit,
  boostInfiltrationNetwork,
  constructBuildingInProvince,
  createCovertProxyParty,
  createInitialCampaign,
  deleteBattlePlan,
  deployIntelAgent,
  dismissActiveEvent,
  enactGovernanceLaw,
  executeBattlePlan,
  executeCovertOperation,
  executeMinistryAction,
  fundCovertProxyParty,
  isEnemyArmyRevealedByRadar,
  launchSpyOperation,
  materializeAdmin1Province,
  mergeArmyUnits,
  openPendingEvent,
  orderArmyMove,
  promoteCommander,
  reassignArmyParent,
  recruitArmyUnit,
  recruitFromTemplate,
  resolveForeignSpyThreat,
  runCounterIntelSweep,
  saveDivisionTemplate,
  setArmyOrder,
  setNationalFocus,
  splitArmyUnit,
  toggleLaw,
  toggleResearchSlot,
  updateArmyComposition,
  updateCabinetMember,
  updateEconomyPolicy,
  updateIntelDirectorateBudget,
  updateMinistryBudget,
  updatePoliticalPolicy,
  upgradeIntelDirectorate,
  upsertBattlePlan,
} from './game/simulation';
import {
  deleteSaveSlot,
  listSaveSlots,
  loadCampaignFromSlot,
  loadSettings,
  saveCampaignToSlot,
  saveSettings,
} from './services/SaveManager';
import { soundEngine } from './services/SoundEngine';
import { updateManager, type UpdateProgress } from './services/UpdateManager';
import type {
  AppScreenState,
  ArmyOrderType,
  AssassinationTargetRole,
  BuildingDef,
  CabinetState,
  CampaignState,
  CovertOperationDef,
  DiplomaticActionType,
  DivisionTemplate,
  EconomyPolicy,
  EventChoice,
  GameSettings,
  GovernanceLawDef,
  IntelDirectorateId,
  LiveDataBundle,
  LobbyDealType,
  MapLayerMode,
  MapPulse,
  MinistryActionDef,
  MinistryId,
  MinistryTab,
  ParliamentVoteResult,
  PoliticalPolicies,
  ProxyPartyIdeology,
  SaveSlotMeta,
  SelectionTarget,
  SpyOperationType,
  UnitComposition,
  UnitTypeDef,
} from './types/game';

import { getIntelligenceEmblem, getStateCoatOfArms } from './game/emblemRegistry';
import { warmImageBatch } from './services/imageCache';
import type { BattlePlan } from './types/game';

type ActiveOverlay =
  | null
  | 'new-game'
  | 'saves-load'
  | 'saves-manage'
  | 'settings'
  | 'about'
  | 'exit';

const LAYER_ORDER: MapLayerMode[] = ['political', 'stability', 'shadow', 'economy'];
const EMPTY_BATTLE_PLANS: BattlePlan[] = [];

export default function App() {
  const [screen, setScreen] = useState<AppScreenState>('boot');
  const [bundle, setBundle] = useState<LiveDataBundle | null>(null);
  const [bootProgress, setBootProgress] = useState<UpdateProgress>({
    phase: 'checking',
    progress: 12,
    message: 'Güncellemeler denetleniyor...',
  });
  const [bootError, setBootError] = useState<string | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [saveSlots, setSaveSlots] = useState<(SaveSlotMeta | null)[]>(() => listSaveSlots());
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState<string | null>(null);

  const [campaign, setCampaign] = useState<CampaignState | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<SelectionTarget | null>(null);
  const [selectedArmyId, setSelectedArmyId] = useState<string | null>(null);
  const [activeMinistry, setActiveMinistry] = useState<MinistryTab>(null);
  const [hqInitialSubTab, setHqInitialSubTab] = useState<
    'hierarchy' | 'commanders' | 'designer' | 'plans'
  >('hierarchy');
  const [hqEditingUnitId, setHqEditingUnitId] = useState<string | null>(null);
  const [intelTargetCountryId, setIntelTargetCountryId] = useState<string | null>(null);
  const [battlePlanDrawMode, setBattlePlanDrawMode] = useState<BattlePlanDrawMode | null>(null);
  const [isPoliticalOpen, setIsPoliticalOpen] = useState(false);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('political');
  const [isRunning, setIsRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 3>(1);
  const [pulses, setPulses] = useState<MapPulse[]>([]);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [exitedSession, setExitedSession] = useState(false);

  const mapRef = useRef<WorldMapHandle | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const campaignRef = useRef<CampaignState | null>(campaign);
  campaignRef.current = campaign;
  const selectedArmyIdRef = useRef<string | null>(selectedArmyId);
  selectedArmyIdRef.current = selectedArmyId;
  const battlePlanDrawModeRef = useRef<BattlePlanDrawMode | null>(battlePlanDrawMode);
  battlePlanDrawModeRef.current = battlePlanDrawMode;
  const prevRevealedSetRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setActionFeedback(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setActionFeedback(null);
      feedbackTimerRef.current = null;
    }, 4200);
  }, []);

  // Synchronize body[data-state] for clean state inspection
  useEffect(() => {
    document.body.dataset.state = screen === 'boot' ? 'title' : screen;
  }, [screen]);

  // Configure audio and OTA endpoint
  useEffect(() => {
    soundEngine.configure({
      sfxEnabled: settings.sfxEnabled,
      sfxVolume: settings.sfxVolume,
      musicEnabled: settings.musicEnabled,
      musicVolume: settings.musicVolume,
    });
    updateManager.setRemoteBaseUrl(settings.remoteBaseUrl);
    saveSettings(settings);
  }, [settings]);

  const emitPulse = useCallback((lon: number, lat: number, color = '#e85b42') => {
    const pulseId = `pulse-${Date.now()}`;
    const durationMs = 1100;
    setPulses((prev) => [
      ...prev.filter((p) => performance.now() - p.createdAt < p.durationMs),
      {
        id: pulseId,
        lon,
        lat,
        color,
        createdAt: performance.now(),
        durationMs,
      },
    ]);
    window.setTimeout(() => {
      setPulses((prev) => prev.filter((p) => p.id !== pulseId));
    }, durationMs + 80);
  }, []);

  const startNewCampaign = useCallback(
    (dataBundle: LiveDataBundle, countryId?: string, initialZoom = 1.6) => {
      const nextCampaign = createInitialCampaign(dataBundle, countryId);
      setCampaign(nextCampaign);
      setSelectedTarget(null);
      setSelectedArmyId(null);
      setActiveMinistry(null);
      setHqInitialSubTab('hierarchy');
      setHqEditingUnitId(null);
      setIntelTargetCountryId(null);
      setBattlePlanDrawMode(null);
      setIsPoliticalOpen(false);
      setIsRunning(false);
      setSimSpeed(1);
      setActionFeedback(null);
      setActiveOverlay(null);
      setScreen('playing');

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      try {
        if ((window as unknown as { Capacitor?: unknown }).Capacitor) {
          const orientation = window.screen?.orientation as
            | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
            | undefined;
          orientation?.lock?.('landscape').catch(() => {});
        }
      } catch {
        // Ignore in standard browsers
      }

      const country = nextCampaign.countries[nextCampaign.playerCountryId];
      if (country) {
        setTimeout(() => {
          mapRef.current?.focusLonLat(
            country.labelPoint[0],
            country.labelPoint[1],
            initialZoom,
            true
          );
        }, 40);
      }
    },
    []
  );

  // Boot OTA sync
  const runInitialSync = useCallback(async () => {
    setBootError(null);
    setBootProgress({
      phase: 'checking',
      progress: 14,
      message: 'Güncellemeler denetleniyor...',
    });

    try {
      const result = await updateManager.syncLiveData({
        onProgress: (p) => setBootProgress(p),
      });
      setBundle(result.bundle);

      // Warm in-memory image cache for major countries' leader portraits, state arms, and agency logos
      const warmUrls: Array<string | undefined> = [];
      for (const c of result.bundle.countries.slice(0, 12)) {
        warmUrls.push(c.leaderImageUrl);
        warmUrls.push(getStateCoatOfArms(c).imageUrl);
        warmUrls.push(getIntelligenceEmblem(c).imageUrl);
      }
      warmImageBatch(warmUrls);

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const zParam = Number(params.get('zoom'));
        const startZoom = Number.isFinite(zParam) && zParam > 0.9 ? zParam : 1.6;
        startNewCampaign(result.bundle, result.bundle.config.defaultCountryId, startZoom);
        const selectCity = params.get('select');
        if (selectCity) {
          setTimeout(() => {
            setSelectedTarget({ type: 'city', id: selectCity });
          }, 80);
        }
      } else {
        setScreen('title');
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Veri senkronizasyonu başarısız.');
    }
  }, [startNewCampaign]);

  useEffect(() => {
    runInitialSync();
  }, [runInitialSync]);

  // Real-time simulation clock (runs endlessly without ever auto-ending or auto-popping modals)
  useEffect(() => {
    if (screen !== 'playing' || !isRunning || !bundle || !campaign) {
      return;
    }

    const intervalMs = simSpeed === 3 ? 420 : simSpeed === 2 ? 780 : 1250;
    const id = window.setInterval(() => {
      setCampaign((prev) => {
        if (!prev) return prev;
        const next = advanceSimulationStep(prev, bundle.events, bundle.config, 5);
        if (next.pendingEvents.length > prev.pendingEvents.length) {
          soundEngine.playCrisisAlert();
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [screen, isRunning, simSpeed, bundle, campaign !== null]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (screen === 'title' && !activeOverlay && bundle) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundEngine.playClick();
          setActiveOverlay('new-game');
        }
        return;
      }

      if (screen === 'playing') {
        if (e.key === ' ') {
          e.preventDefault();
          soundEngine.playClick();
          setIsRunning((prev) => !prev);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          if (campaign?.activeEvent) {
            setCampaign((prev) => (prev ? dismissActiveEvent(prev) : prev));
          } else if (battlePlanDrawMode) {
            setBattlePlanDrawMode(null);
          } else if (selectedArmyId) {
            setSelectedArmyId(null);
          } else if (isPoliticalOpen) {
            setIsPoliticalOpen(false);
          } else if (activeMinistry) {
            setActiveMinistry(null);
          } else if (selectedTarget) {
            setSelectedTarget(null);
          } else if (activeOverlay) {
            setActiveOverlay(null);
          } else {
            soundEngine.playClick();
            setIsRunning(false);
            setScreen('paused');
          }
        } else if (e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          soundEngine.playClick();
          setIsRunning(false);
          setScreen('paused');
        } else if (e.key === 'm' || e.key === 'M') {
          setSettings((prev) => ({ ...prev, sfxEnabled: !prev.sfxEnabled }));
        } else if (e.key === '+' || e.key === '=') {
          mapRef.current?.zoomBy(1.32);
        } else if (e.key === '-' || e.key === '_') {
          mapRef.current?.zoomBy(0.75);
        }
      } else if (screen === 'paused' && e.key === 'Escape') {
        if (activeOverlay) {
          setActiveOverlay(null);
        } else {
          setScreen('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    activeOverlay,
    bundle,
    activeMinistry,
    isPoliticalOpen,
    selectedTarget,
    selectedArmyId,
    battlePlanDrawMode,
    campaign?.activeEvent,
  ]);

  const handleManualUpdateCheck = async () => {
    if (isCheckingUpdate) return;
    soundEngine.playClick();
    setIsCheckingUpdate(true);
    setUpdateFeedback('Güncellemeler denetleniyor...');

    try {
      const result = await updateManager.syncLiveData();
      setBundle(result.bundle);
      setUpdateFeedback(result.message);
    } catch {
      setUpdateFeedback('Sunucuya bağlanılamadı. Yerel önbellek kullanılıyor.');
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleResetCache = async () => {
    await updateManager.clearCache();
    const result = await updateManager.syncLiveData({ forceDownload: true });
    setBundle(result.bundle);
    setUpdateFeedback(`Önbellek sıfırlandı · v${result.bundle.manifest.version} yüklendi.`);
  };

  const handleTogglePolitical = useCallback(() => {
    soundEngine.playClick();
    setIsPoliticalOpen((prev) => {
      const next = !prev;
      if (next) {
        setActiveMinistry(null);
        setSelectedTarget(null);
      }
      return next;
    });
  }, []);

  const handleSelectMinistry = useCallback((tab: MinistryTab) => {
    soundEngine.playClick();
    if (tab === 'military') {
      setHqInitialSubTab('hierarchy');
      setHqEditingUnitId(null);
    }
    setActiveMinistry(tab);
    if (tab !== null) {
      setIsPoliticalOpen(false);
      setSelectedTarget(null);
      setBattlePlanDrawMode(null);
    }
  }, []);

  const handleSelectTarget = useCallback((target: SelectionTarget | null) => {
    setSelectedTarget(target);
    if (target) {
      setActiveMinistry(null);
      setIsPoliticalOpen(false);
      soundEngine.playSelectRegion();
    }
  }, []);

  const handleSelectArmy = useCallback((armyId: string | null) => {
    setSelectedArmyId(armyId);
    if (armyId) {
      soundEngine.playSelectRegion();
    }
  }, []);

  const handleOrderArmyMove = useCallback(
    (armyId: string, targetProvinceId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const res = orderArmyMove(current, armyId, targetProvinceId);
      showToast(res.message);
      if (res.ok) {
        soundEngine.playTurnAdvance();
        setCampaign(res.next);
        setSelectedArmyId(null);
        const city = res.next.cities[targetProvinceId];
        if (city) emitPulse(city.lon, city.lat, '#EAB308');
      }
    },
    [emitPulse, showToast]
  );

  const handleSelectAdmin1Province = useCallback(
    (prov: Admin1ProvinceShape, hasSelectedArmy: boolean) => {
      const current = campaignRef.current;
      if (!current) return;
      const materialized = materializeAdmin1Province(current, {
        id: prov.id,
        name: prov.name,
        countryIso3: prov.countryIso3,
        countryIso2: prov.countryIso2,
        countryName: prov.countryName,
        lon: prov.lon,
        lat: prov.lat,
        area: prov.area,
        baseColor: resolveAdmin1BaseColor(prov.countryIso3),
      });

      const activeArmyId = selectedArmyIdRef.current;
      if (hasSelectedArmy && activeArmyId) {
        const moveRes = orderArmyMove(materialized.next, activeArmyId, materialized.cityId);
        showToast(moveRes.message);
        if (moveRes.ok) {
          soundEngine.playTurnAdvance();
          setCampaign(moveRes.next);
          setSelectedArmyId(null);
          const city = moveRes.next.cities[materialized.cityId];
          if (city) emitPulse(city.lon, city.lat, '#EAB308');
        } else {
          setCampaign(materialized.next);
        }
        return;
      }

      setCampaign(materialized.next);
      handleSelectTarget({ type: 'city', id: materialized.cityId });
    },
    [emitPulse, handleSelectTarget, showToast]
  );

  const handleConstructBuilding = (provinceId: string, building: BuildingDef) => {
    if (!campaign) return;
    const res = constructBuildingInProvince(campaign, provinceId, building);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
      const city = res.next.cities[provinceId];
      if (city) emitPulse(city.lon, city.lat, '#5cd67a');
    }
  };

  const handleRecruitUnit = (provinceId: string, unitType: UnitTypeDef) => {
    if (!campaign) return;
    const res = recruitArmyUnit(campaign, provinceId, unitType);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
      const city = res.next.cities[provinceId];
      if (city) emitPulse(city.lon, city.lat, '#78b7e8');
    }
  };

  const handleUpgradeMilitaryTech = () => {
    if (!campaign) return;
    const player = campaign.countries[campaign.playerCountryId];
    if (!player || player.techPoints < 20 || player.treasury < 180) return;
    soundEngine.playClick();
    setCampaign({
      ...campaign,
      militaryTechLevel: campaign.militaryTechLevel + 1,
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          techPoints: Number((player.techPoints - 20).toFixed(1)),
          treasury: player.treasury - 180,
          militaryPower: Math.min(100, player.militaryPower + 4),
        },
      },
    });
    showToast(`Askeri teknoloji Sv. ${campaign.militaryTechLevel + 1} seviyesine yükseltildi.`);
  };

  const handleUpdateCabinet = (role: keyof CabinetState, memberName: string) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(updateCabinetMember(campaign, role, memberName));
    showToast(`Kabine güncellendi: ${memberName} göreve atandı.`);
  };

  const handleUpdateEconomy = (patch: Partial<EconomyPolicy>) => {
    if (!campaign) return;
    setCampaign(updateEconomyPolicy(campaign, patch));
  };

  const handleImfLoan = () => {
    if (!campaign) return;
    const player = campaign.countries[campaign.playerCountryId];
    if (!player) return;
    soundEngine.playClick();
    setCampaign({
      ...campaign,
      economyPolicy: {
        ...campaign.economyPolicy,
        externalDebt: campaign.economyPolicy.externalDebt + 450,
      },
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: player.treasury + 400,
          publicSupport: Math.max(0, player.publicSupport - 3),
        },
      },
    });
    showToast('IMF acil kredi dilimi alındı (+400 Altın · +$450B Dış Borç).');
  };

  const handleRepayDebt = () => {
    if (!campaign) return;
    const player = campaign.countries[campaign.playerCountryId];
    if (!player || player.treasury < 250 || campaign.economyPolicy.externalDebt <= 0) return;
    soundEngine.playClick();
    setCampaign({
      ...campaign,
      economyPolicy: {
        ...campaign.economyPolicy,
        externalDebt: Math.max(0, campaign.economyPolicy.externalDebt - 250),
      },
      countries: {
        ...campaign.countries,
        [campaign.playerCountryId]: {
          ...player,
          treasury: player.treasury - 250,
          prestige: player.prestige + 1,
        },
      },
    });
    showToast('Dış borç ödemesi gerçekleştirildi (-$250B Dış Borç · +1 Prestij).');
  };

  const handleDiplomaticAction = (
    targetCountryId: string,
    action: DiplomaticActionType
  ) => {
    if (!campaign) return;
    const res = applyDiplomaticAction(campaign, targetCountryId, action);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
      const target = res.next.countries[targetCountryId];
      if (target) {
        emitPulse(
          target.labelPoint[0],
          target.labelPoint[1],
          action === 'war' || action === 'fabricate_cb' ? '#ef4444' : '#5cd67a'
        );
      }
    }
  };

  const handleExecuteCovertOp = (op: CovertOperationDef, targetCountryId: string) => {
    if (!campaign || !bundle) return;
    const res = executeCovertOperation(
      campaign,
      op,
      { type: 'country', id: targetCountryId },
      bundle.config
    );
    showToast(res.message);
    if (!res.ok) return;

    soundEngine.playCovertOp();
    setCampaign(res.next);
    const target = res.next.countries[targetCountryId];
    if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#e85b42');
  };

  const handleSelectEventChoice = (choice: EventChoice) => {
    if (!campaign || !bundle) return;
    soundEngine.playClick();
    const next = applyEventChoice(campaign, choice, bundle.config);
    setCampaign(next);
  };

  const handleOpenNotificationInbox = useCallback(() => {
    const current = campaignRef.current;
    if (!current) return;
    soundEngine.playClick();
    if (current.pendingEvents.length === 0) {
      showToast('Bekleyen diplomatik bildirim veya acil kriz bulunmuyor.');
      return;
    }
    setCampaign(openPendingEvent(current));
  }, [showToast]);

  const handleDismissEvent = () => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(dismissActiveEvent(campaign));
  };

  const handleSelectFocus = (focusId: string) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(setNationalFocus(campaign, focusId));
    showToast('Ulusal odak programı yürürlüğe alındı.');
  };

  const handleUpdatePoliticalPolicy = <K extends keyof PoliticalPolicies>(
    key: K,
    value: PoliticalPolicies[K]
  ) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(updatePoliticalPolicy(campaign, key, value));
    showToast('Devlet yasası ve hükümet politikası güncellendi.');
  };

  const handleToggleResearchSlot = (slotId: string) => {
    if (!campaign) return;
    const res = toggleResearchSlot(campaign, slotId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleToggleLaw = (lawId: string) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(toggleLaw(campaign, lawId));
  };

  const handleEnactGovernanceLaw = (
    law: GovernanceLawDef,
    voteResult?: ParliamentVoteResult
  ): boolean => {
    if (!campaign) return false;
    const res = enactGovernanceLaw(campaign, law, voteResult);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
    return res.ok;
  };

  const handleApplyLobbyDeal = (deal: LobbyDealType): boolean => {
    if (!campaign) return false;
    const res = applyLobbyDeal(campaign, deal);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
    return res.ok;
  };

  const handleExecuteMinistryAction = (action: MinistryActionDef) => {
    if (!campaign) return;
    const res = executeMinistryAction(campaign, action);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
  };

  const handleUpdateMinistryBudget = (ministryId: MinistryId, budget: number) => {
    if (!campaign) return;
    setCampaign(updateMinistryBudget(campaign, ministryId, budget));
  };

  const handleFocusArmy = (armyId: string, provinceId: string) => {
    if (!campaign) return;
    const city = campaign.cities[provinceId];
    setSelectedArmyId(armyId);
    setActiveMinistry(null);
    setIsPoliticalOpen(false);
    if (city) {
      setSelectedTarget({ type: 'city', id: provinceId });
      mapRef.current?.focusLonLat(city.lon, city.lat, 4.4);
    }
  };

  // ==================== GENERAL STAFF & TACTICAL MILITARY HANDLERS ====================

  const handleSetArmyOrder = (armyId: string, order: ArmyOrderType) => {
    if (!campaign) return;
    const res = setArmyOrder(campaign, armyId, order);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleAssignCommander = (commanderId: string, unitId: string | null) => {
    if (!campaign) return;
    const res = assignCommanderToUnit(campaign, commanderId, unitId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handlePromoteCommander = (commanderId: string) => {
    if (!campaign) return;
    const res = promoteCommander(campaign, commanderId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
  };

  const handleUpdateUnitComposition = (armyId: string, composition: UnitComposition) => {
    if (!campaign) return;
    const res = updateArmyComposition(campaign, armyId, composition);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleSaveTemplate = (template: DivisionTemplate) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(saveDivisionTemplate(campaign, template));
    showToast(`"${template.name}" birlik şablonu Genelkurmay kayıtlarına işlendi.`);
  };

  const handleRecruitFromTemplate = (
    provinceId: string,
    templateId: string,
    parentId: string | null
  ) => {
    if (!campaign) return;
    const res = recruitFromTemplate(campaign, provinceId, templateId, parentId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
      const city = res.next.cities[provinceId];
      if (city) emitPulse(city.lon, city.lat, '#38bdf8');
    }
  };

  const handleSplitUnit = (armyId: string) => {
    if (!campaign) return;
    const res = splitArmyUnit(campaign, armyId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
      if (selectedArmyId === armyId) setSelectedArmyId(null);
    }
  };

  const handleMergeUnits = (primaryId: string, secondaryId: string) => {
    if (!campaign) return;
    const res = mergeArmyUnits(campaign, primaryId, secondaryId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
  };

  const handleReassignParent = (armyId: string, newParentId: string | null) => {
    if (!campaign) return;
    const res = reassignArmyParent(campaign, armyId, newParentId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleStartDrawBattlePlan = (armyId: string, step: 'frontline' | 'target') => {
    if (!campaign) return;
    soundEngine.playClick();
    setActiveMinistry(null);
    setIsPoliticalOpen(false);
    setSelectedArmyId(armyId);
    setBattlePlanDrawMode({ armyId, step });
    const unit = campaign.armies.find((a) => a.id === armyId);
    const city = unit ? campaign.cities[unit.provinceId] : null;
    if (city) {
      mapRef.current?.focusLonLat(city.lon, city.lat, 3.6);
    }
    showToast(
      step === 'frontline'
        ? 'Cephe Hattı Çizimi: Haritada dost sınır illerine tıklayın.'
        : 'Taarruz Oku Çizimi: Haritada hedef düşman illerine tıklayın.'
    );
  };

  const applyBattlePlanProvincePick = useCallback(
    (workingCampaign: CampaignState, provinceId: string) => {
      const mode = battlePlanDrawModeRef.current;
      if (!mode) return;
      const city = workingCampaign.cities[provinceId];
      if (!city) return;

      if (mode.step === 'frontline') {
        if (city.countryId !== workingCampaign.playerCountryId) {
          showToast('Cephe hattı yalnızca kendi topraklarınız üzerine çizilebilir.');
          setCampaign(workingCampaign);
          return;
        }
        const next = upsertBattlePlan(workingCampaign, mode.armyId, {
          frontlineProvinceId: provinceId,
        });
        soundEngine.playSelectRegion();
        setCampaign(next);
        emitPulse(city.lon, city.lat, '#38bdf8');
        showToast(`${city.name} cephe hattına işlendi. Şimdi "Taarruz Oku" seçip hedef belirleyebilirsiniz.`);
      } else {
        if (city.countryId === workingCampaign.playerCountryId) {
          showToast('Taarruz hedefi olarak yabancı/düşman bir il seçin.');
          setCampaign(workingCampaign);
          return;
        }
        const next = upsertBattlePlan(workingCampaign, mode.armyId, {
          targetProvinceId: provinceId,
        });
        soundEngine.playTurnAdvance();
        setCampaign(next);
        emitPulse(city.lon, city.lat, '#f43f5e');
        showToast(`${city.name} taarruz hedefi olarak savaş planına eklendi!`);
      }
    },
    [emitPulse, showToast]
  );

  const handleBattlePlanAdmin1Click = useCallback(
    (prov: Admin1ProvinceShape) => {
      const current = campaignRef.current;
      if (!current || !battlePlanDrawModeRef.current) return;
      const materialized = materializeAdmin1Province(current, {
        id: prov.id,
        name: prov.name,
        countryIso3: prov.countryIso3,
        countryIso2: prov.countryIso2,
        countryName: prov.countryName,
        lon: prov.lon,
        lat: prov.lat,
        area: prov.area,
        baseColor: resolveAdmin1BaseColor(prov.countryIso3),
      });
      applyBattlePlanProvincePick(materialized.next, materialized.cityId);
    },
    [applyBattlePlanProvincePick]
  );

  const handleBattlePlanProvinceClick = useCallback(
    (provinceId: string) => {
      const current = campaignRef.current;
      if (!current || !battlePlanDrawModeRef.current) return;
      applyBattlePlanProvincePick(current, provinceId);
    },
    [applyBattlePlanProvincePick]
  );

  const handleExecuteBattlePlan = (planId: string) => {
    if (!campaign) return;
    const res = executeBattlePlan(campaign, planId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playCrisisAlert();
      setCampaign(res.next);
      setBattlePlanDrawMode(null);
    }
  };

  const handleDeleteBattlePlan = (planId: string) => {
    if (!campaign) return;
    soundEngine.playClick();
    setCampaign(deleteBattlePlan(campaign, planId));
    showToast('Savaş planı iptal edildi.');
  };

  // ==================== INTELLIGENCE & SHADOW OPERATIONS HANDLERS ====================

  const handleUpgradeIntelDirectorate = (dirId: IntelDirectorateId) => {
    if (!campaign) return;
    const res = upgradeIntelDirectorate(campaign, dirId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
  };

  const handleUpdateIntelDirectorateBudget = (dirId: IntelDirectorateId, budget: number) => {
    if (!campaign) return;
    setCampaign(updateIntelDirectorateBudget(campaign, dirId, budget));
  };

  const handleDeployIntelAgent = (targetCountryId: string, delta: 1 | -1) => {
    if (!campaign) return;
    const res = deployIntelAgent(campaign, targetCountryId, delta);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleBoostInfiltration = (targetCountryId: string) => {
    if (!campaign) return;
    const res = boostInfiltrationNetwork(campaign, targetCountryId);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playCovertOp();
      setCampaign(res.next);
      const target = res.next.countries[targetCountryId];
      if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#38bdf8');
    }
  };

  const handleCreateProxyParty = (
    targetCountryId: string,
    name: string,
    ideology: ProxyPartyIdeology
  ) => {
    if (!campaign) return;
    const res = createCovertProxyParty(campaign, targetCountryId, name, ideology);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playCovertOp();
      setCampaign(res.next);
      const target = res.next.countries[targetCountryId];
      if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#eab308');
    }
  };

  const handleFundProxyParty = (
    targetCountryId: string,
    mode: 'burst' | 'monthly',
    monthlyAmount?: 0 | 25 | 55 | 95
  ) => {
    if (!campaign) return;
    const res = fundCovertProxyParty(campaign, targetCountryId, mode, monthlyAmount);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleLaunchSpyOperation = (
    targetCountryId: string,
    opType: SpyOperationType,
    assassinationRole?: AssassinationTargetRole
  ) => {
    if (!campaign) return;
    const res = launchSpyOperation(campaign, targetCountryId, opType, { assassinationRole });
    showToast(res.message);
    if (res.ok) {
      if (res.exposed) {
        soundEngine.playCrisisAlert();
      } else {
        soundEngine.playCovertOp();
      }
      setCampaign(res.next);
      const target = res.next.countries[targetCountryId];
      if (target) {
        emitPulse(target.labelPoint[0], target.labelPoint[1], res.exposed ? '#ef4444' : '#eab308');
      }
    }
  };

  const handleRunCounterSweep = () => {
    if (!campaign) return;
    const res = runCounterIntelSweep(campaign);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playClick();
      setCampaign(res.next);
    }
  };

  const handleResolveSpyThreat = (
    threatId: string,
    action: 'interrogate' | 'turn_double' | 'expel'
  ) => {
    if (!campaign) return;
    const res = resolveForeignSpyThreat(campaign, threatId, action);
    showToast(res.message);
    if (res.ok) {
      soundEngine.playTurnAdvance();
      setCampaign(res.next);
    }
  };

  const handleSaveSlot = (slotId: number) => {
    if (!campaign) return;
    soundEngine.playClick();
    saveCampaignToSlot(slotId, campaign);
    setSaveSlots(listSaveSlots());
  };

  const handleLoadSlot = (slotId: number) => {
    const record = loadCampaignFromSlot(slotId);
    if (!record) return;
    soundEngine.playClick();
    const savedCountry = record.campaign.countries[record.campaign.playerCountryId];
    const hydrated: CampaignState = {
      ...record.campaign,
      commanders:
        record.campaign.commanders ??
        (savedCountry ? createInitialCommanders(savedCountry) : []),
      divisionTemplates:
        record.campaign.divisionTemplates ?? createInitialDivisionTemplates(),
      battlePlans: record.campaign.battlePlans ?? [],
      intelligence:
        record.campaign.intelligence ??
        createInitialIntelligenceState(
          record.campaign.playerCountryId,
          record.campaign.countries
        ),
      outcome: 'ongoing',
      outcomeReason: null,
    };
    setCampaign(hydrated);
    setSelectedTarget(null);
    setSelectedArmyId(null);
    setActiveMinistry(null);
    setBattlePlanDrawMode(null);
    setIsPoliticalOpen(false);
    setIsRunning(false);
    setActiveOverlay(null);
    setScreen('playing');

    const country = hydrated.countries[hydrated.playerCountryId];
    if (country) {
      setTimeout(() => {
        mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 1.65);
      }, 40);
    }
  };

  const handleDeleteSlot = (slotId: number) => {
    soundEngine.playClick();
    deleteSaveSlot(slotId);
    setSaveSlots(listSaveSlots());
  };

  const handleConfirmExit = () => {
    soundEngine.stopAmbient();
    const capApp = (
      window as unknown as {
        Capacitor?: { Plugins?: { App?: { exitApp?: () => void } } };
      }
    ).Capacitor?.Plugins?.App;

    if (capApp?.exitApp) {
      capApp.exitApp();
      return;
    }
    setActiveOverlay(null);
    setExitedSession(true);
  };

  // Memoize array props BEFORE early returns to preserve Rules of Hooks & prevent Canvas rAF churn
  const countriesList = useMemo(
    () => (campaign ? Object.values(campaign.countries) : []),
    [campaign?.countries]
  );
  const citiesList = useMemo(
    () => (campaign ? Object.values(campaign.cities) : []),
    [campaign?.cities]
  );
  const revealedEnemyArmyIds = useMemo(() => {
    const nextSet = new Set<string>();
    const current = campaignRef.current;
    if (current) {
      for (const army of current.armies) {
        if (army.countryId !== current.playerCountryId && isEnemyArmyRevealedByRadar(current, army)) {
          nextSet.add(army.id);
        }
      }
    }
    const prevSet = prevRevealedSetRef.current;
    if (prevSet.size === nextSet.size) {
      let identical = true;
      for (const id of nextSet) {
        if (!prevSet.has(id)) {
          identical = false;
          break;
        }
      }
      if (identical) return prevSet;
    }
    prevRevealedSetRef.current = nextSet;
    return nextSet;
  }, [
    campaign?.armies,
    campaign?.cities,
    campaign?.relations,
    campaign?.intelligence?.networks,
    campaign?.playerCountryId,
  ]);

  const handleCycleLayer = useCallback(() => {
    soundEngine.playClick();
    setLayerMode((prev) => LAYER_ORDER[(LAYER_ORDER.indexOf(prev) + 1) % LAYER_ORDER.length]);
  }, []);
  const handleZoomIn = useCallback(() => mapRef.current?.zoomBy(1.4), []);
  const handleZoomOut = useCallback(() => mapRef.current?.zoomBy(0.72), []);
  const handleTogglePlay = useCallback(() => {
    soundEngine.playClick();
    setIsRunning((prev) => !prev);
  }, []);
  const handleCycleSpeed = useCallback(() => {
    soundEngine.playClick();
    setSimSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
  }, []);
  const handleOpenPause = useCallback(() => {
    soundEngine.playClick();
    setIsRunning(false);
    setScreen('paused');
  }, []);
  const handleCancelArmyOrder = useCallback(() => setSelectedArmyId(null), []);

  if (exitedSession) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#080a0e] p-6 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Oturum Kapatıldı</h1>
        <p className="mt-2 max-w-md text-sm text-[#95a7bb]">
          İktidar Gölge komuta oturumu güvenli biçimde sonlandırıldı. İstediğiniz zaman yeniden
          bağlanabilirsiniz.
        </p>
        <button
          type="button"
          onClick={() => setExitedSession(false)}
          className="mt-6 min-h-[44px] rounded-xl border border-[#8cc4df]/55 bg-[#162334] px-6 text-sm font-semibold text-white hover:border-[#8cc4df] cursor-pointer"
        >
          Ana Menüye Dön
        </button>
      </div>
    );
  }

  if (screen === 'boot' || !bundle) {
    return <BootOverlay progress={bootProgress} error={bootError} onRetry={runInitialSync} />;
  }

  const playerCountry = campaign ? campaign.countries[campaign.playerCountryId] : null;
  const selectedArmy =
    campaign && selectedArmyId
      ? campaign.armies.find((a) => a.id === selectedArmyId) ?? null
      : null;

  const selectedProvince =
    campaign && selectedTarget?.type === 'city'
      ? campaign.cities[selectedTarget.id] ?? null
      : campaign && selectedTarget?.type === 'country'
        ? campaign.cities[campaign.countries[selectedTarget.id]?.capitalId ?? ''] ?? null
        : null;

  const selectedProvinceOwner =
    campaign && selectedProvince
      ? campaign.countries[selectedProvince.countryId] ?? null
      : null;

  const stationedArmiesInProvince =
    campaign && selectedProvince
      ? campaign.armies.filter((a) => a.provinceId === selectedProvince.id)
      : [];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#080a0e]">
      {/* TITLE / MAIN MENU SCREEN */}
      {screen === 'title' && (
        <MainMenu
          bundle={bundle}
          hasSavedGames={saveSlots.some(Boolean)}
          isCheckingUpdate={isCheckingUpdate}
          updateFeedback={updateFeedback}
          onNewGame={() => {
            soundEngine.playClick();
            setActiveOverlay('new-game');
          }}
          onOpenSaves={() => {
            soundEngine.playClick();
            setSaveSlots(listSaveSlots());
            setActiveOverlay('saves-load');
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setActiveOverlay('settings');
          }}
          onOpenAbout={() => {
            soundEngine.playClick();
            setActiveOverlay('about');
          }}
          onExit={() => {
            soundEngine.playClick();
            setActiveOverlay('exit');
          }}
          onCheckUpdates={handleManualUpdateCheck}
        />
      )}

      {/* ACTIVE 2D WORLD MAP & GRAND STRATEGY GAMEPLAY */}
      {screen !== 'title' && campaign && (
        <div className="relative h-full w-full">
          <WorldMapCanvas
            ref={mapRef}
            countries={countriesList}
            cities={citiesList}
            armies={campaign.armies}
            battlePlans={campaign.battlePlans ?? EMPTY_BATTLE_PLANS}
            battlePlanDrawMode={battlePlanDrawMode}
            revealedEnemyArmyIds={revealedEnemyArmyIds}
            relations={campaign.relations}
            playerCountryId={campaign.playerCountryId}
            selectedTarget={selectedTarget}
            selectedArmyId={selectedArmyId}
            layerMode={layerMode}
            pulses={pulses}
            onSelectTarget={handleSelectTarget}
            onSelectAdmin1Province={handleSelectAdmin1Province}
            onBattlePlanAdmin1Click={handleBattlePlanAdmin1Click}
            onBattlePlanProvinceClick={handleBattlePlanProvinceClick}
            onSelectArmy={handleSelectArmy}
            onOrderArmyMove={handleOrderArmyMove}
          />

          {/* ACTIVE HOI4 BATTLE PLAN DRAWING TOOLBAR BANNER */}
          {battlePlanDrawMode && (
            <div
              data-testid="battle-plan-draw-banner"
              className="pointer-events-auto hoi-panel fixed left-1/2 top-[76px] z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-[7px] border-[#38BDF8]/75 px-3 py-2 text-xs text-slate-100 shadow-2xl"
            >
              <div className="flex items-center gap-1.5 font-bold text-[#38BDF8]">
                <Crosshair className="h-4 w-4" />
                <span>
                  {campaign.armies.find((a) => a.id === battlePlanDrawMode.armyId)?.name ?? 'Ordu'} ·
                  Savaş Planı Çizimi
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="draw-step-frontline"
                  onClick={() =>
                    setBattlePlanDrawMode((prev) => (prev ? { ...prev, step: 'frontline' } : null))
                  }
                  className={`rounded-[4px] border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                    battlePlanDrawMode.step === 'frontline'
                      ? 'border-[#38BDF8] bg-sky-900 text-white'
                      : 'border-slate-600 bg-slate-900 text-slate-300'
                  }`}
                >
                  1. Cephe Hattı (Dost İl)
                </button>
                <button
                  type="button"
                  data-testid="draw-step-target"
                  onClick={() =>
                    setBattlePlanDrawMode((prev) => (prev ? { ...prev, step: 'target' } : null))
                  }
                  className={`rounded-[4px] border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                    battlePlanDrawMode.step === 'target'
                      ? 'border-rose-400 bg-rose-900 text-white'
                      : 'border-slate-600 bg-slate-900 text-slate-300'
                  }`}
                >
                  <Swords className="mr-1 inline h-3 w-3" />
                  2. Taarruz Oku (Hedef)
                </button>
              </div>

              {(() => {
                const activePlan = (campaign.battlePlans ?? []).find(
                  (p) => p.armyId === battlePlanDrawMode.armyId
                );
                return activePlan && activePlan.targetProvinceIds.length > 0 ? (
                  <button
                    type="button"
                    data-testid="draw-exec-plan"
                    onClick={() => handleExecuteBattlePlan(activePlan.id)}
                    className="flex items-center gap-1 rounded-[4px] border border-emerald-400 bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-white" />
                    <span>Planı Başlat (+%{activePlan.planningBonus})</span>
                  </button>
                ) : null;
              })()}

              <button
                type="button"
                data-testid="draw-close-btn"
                onClick={() => setBattlePlanDrawMode(null)}
                className="flex items-center gap-1 rounded-[4px] border border-slate-500/60 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Bitir</span>
              </button>
            </div>
          )}

          <GameHUD
            campaign={campaign}
            config={bundle.config}
            layerMode={layerMode}
            activeMinistry={activeMinistry}
            isPoliticalOpen={isPoliticalOpen}
            pendingEventsCount={campaign.pendingEvents?.length ?? 0}
            isRunning={isRunning}
            simSpeed={simSpeed}
            selectedArmy={selectedArmy}
            actionFeedback={actionFeedback}
            onTogglePolitical={handleTogglePolitical}
            onOpenNotificationInbox={handleOpenNotificationInbox}
            onSelectMinistry={handleSelectMinistry}
            onCycleLayer={handleCycleLayer}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onTogglePlay={handleTogglePlay}
            onCycleSpeed={handleCycleSpeed}
            onOpenPause={handleOpenPause}
            onCancelArmyOrder={handleCancelArmyOrder}
          />

          {/* 1ST ICON & TOP-LEFT FLAG: COMPREHENSIVE STATE GOVERNANCE & TBMM LEGISLATION PANEL */}
          {isPoliticalOpen && !activeMinistry && (
            <StateGovernancePanel
              campaign={campaign}
              onSelectFocus={handleSelectFocus}
              onUpdatePolicy={handleUpdatePoliticalPolicy}
              onToggleResearchSlot={handleToggleResearchSlot}
              onUpdateCabinet={handleUpdateCabinet}
              onEnactGovernanceLaw={handleEnactGovernanceLaw}
              onApplyLobbyDeal={handleApplyLobbyDeal}
              onClose={() => setIsPoliticalOpen(false)}
            />
          )}

          {/* 2ND ICON: DETAILED 10-MINISTRY COMMAND CENTER */}
          {activeMinistry === 'ministries' && (
            <MinistriesCommandPanel
              campaign={campaign}
              onExecuteAction={handleExecuteMinistryAction}
              onUpdateBudget={handleUpdateMinistryBudget}
              onClose={() => setActiveMinistry(null)}
            />
          )}

          {/* ORDU ICON: COMPREHENSIVE TSK / GENERAL STAFF HQ (4-TIER HIERARCHY, COMMANDERS, DESIGNER, BATTLE PLANS) */}
          {activeMinistry === 'military' && (
            <GeneralStaffPanel
              campaign={campaign}
              selectedProvinceId={selectedProvince?.id ?? null}
              selectedArmyId={selectedArmyId}
              initialSubTab={hqInitialSubTab}
              editingUnitId={hqEditingUnitId}
              onFocusArmy={handleFocusArmy}
              onSetArmyOrder={handleSetArmyOrder}
              onAssignCommander={handleAssignCommander}
              onPromoteCommander={handlePromoteCommander}
              onUpdateUnitComposition={handleUpdateUnitComposition}
              onSaveTemplate={handleSaveTemplate}
              onRecruitFromTemplate={handleRecruitFromTemplate}
              onSplitUnit={handleSplitUnit}
              onMergeUnits={handleMergeUnits}
              onReassignParent={handleReassignParent}
              onStartDrawBattlePlan={handleStartDrawBattlePlan}
              onExecuteBattlePlan={handleExecuteBattlePlan}
              onDeleteBattlePlan={handleDeleteBattlePlan}
              onUpgradeMilitaryTech={handleUpgradeMilitaryTech}
              onClose={() => {
                setActiveMinistry(null);
                setHqEditingUnitId(null);
              }}
            />
          )}

          {/* SHADOW / EYE ICON: COMPREHENSIVE INTELLIGENCE AGENCY & SHADOW OPERATIONS HQ */}
          {activeMinistry === 'shadow' && (
            <IntelligenceAgencyPanel
              campaign={campaign}
              initialTargetCountryId={intelTargetCountryId}
              onUpgradeDirectorate={handleUpgradeIntelDirectorate}
              onUpdateDirectorateBudget={handleUpdateIntelDirectorateBudget}
              onDeployAgent={handleDeployIntelAgent}
              onBoostInfiltration={handleBoostInfiltration}
              onCreateProxyParty={handleCreateProxyParty}
              onFundProxyParty={handleFundProxyParty}
              onLaunchSpyOperation={handleLaunchSpyOperation}
              onRunCounterSweep={handleRunCounterSweep}
              onResolveSpyThreat={handleResolveSpyThreat}
              onClose={() => {
                setActiveMinistry(null);
                setIntelTargetCountryId(null);
              }}
            />
          )}

          {/* EXISTING MINISTRY TABS (Economy, Laws, Diplomacy — fully preserved!) */}
          {activeMinistry &&
            activeMinistry !== 'ministries' &&
            activeMinistry !== 'government' &&
            activeMinistry !== 'military' &&
            activeMinistry !== 'shadow' && (
              <MinistryPanel
                activeTab={activeMinistry}
                campaign={campaign}
                config={bundle.config}
                selectedProvinceId={selectedProvince?.id ?? null}
                onUpdateCabinet={handleUpdateCabinet}
                onUpdateEconomy={handleUpdateEconomy}
                onImfLoan={handleImfLoan}
                onRepayDebt={handleRepayDebt}
                onToggleLaw={handleToggleLaw}
                onDiplomaticAction={handleDiplomaticAction}
                onRecruitUnit={handleRecruitUnit}
                onUpgradeMilitaryTech={handleUpgradeMilitaryTech}
                onFocusArmy={handleFocusArmy}
                onExecuteCovertOp={handleExecuteCovertOp}
                onClose={() => setActiveMinistry(null)}
              />
            )}

          {/* FOREIGN COUNTRY CLICK: HOI4-STYLE DIPLOMACY & INTELLIGENCE INTERACTION PANEL */}
          {selectedProvinceOwner &&
            playerCountry &&
            selectedProvinceOwner.id !== campaign.playerCountryId &&
            !activeMinistry &&
            !isPoliticalOpen && (
              <ForeignCountryPanel
                country={selectedProvinceOwner}
                clickedProvince={selectedProvince}
                relation={
                  campaign.relations[selectedProvinceOwner.id] ?? {
                    countryId: selectedProvinceOwner.id,
                    score: 0,
                    status: 'neutral',
                  }
                }
                playerCountry={playerCountry}
                foreignArmies={campaign.armies.filter(
                  (a) => a.countryId === selectedProvinceOwner.id
                )}
                selectedArmy={selectedArmy}
                covertOperations={bundle.config.covertOperations}
                onDiplomaticAction={handleDiplomaticAction}
                onExecuteCovertOp={handleExecuteCovertOp}
                onOpenIntelHQ={(targetCountryId) => {
                  soundEngine.playClick();
                  setIntelTargetCountryId(targetCountryId);
                  setActiveMinistry('shadow');
                  setSelectedTarget(null);
                }}
                onOrderMarchHere={
                  selectedArmyId &&
                  selectedProvince &&
                  selectedArmy?.provinceId !== selectedProvince.id
                    ? () => handleOrderArmyMove(selectedArmyId, selectedProvince.id)
                    : undefined
                }
                onClose={() => setSelectedTarget(null)}
              />
            )}

          {/* DOMESTIC PROVINCE CLICK: BOTTOM-LEFT PROVINCE MANAGEMENT CARD */}
          {selectedProvince &&
            selectedProvinceOwner &&
            selectedProvinceOwner.id === campaign.playerCountryId &&
            !activeMinistry &&
            !isPoliticalOpen && (
              <ProvinceCard
                province={selectedProvince}
                ownerCountry={selectedProvinceOwner}
                isPlayerOwned
                playerTreasury={playerCountry?.treasury ?? 0}
                buildingsCatalog={bundle.config.buildings}
                stationedArmies={stationedArmiesInProvince}
                selectedArmyId={selectedArmyId}
                onConstructBuilding={handleConstructBuilding}
                onSelectArmy={(id) => handleSelectArmy(selectedArmyId === id ? null : id)}
                onOrderMarchHere={
                  selectedArmyId && selectedArmy?.provinceId !== selectedProvince.id
                    ? () => handleOrderArmyMove(selectedArmyId, selectedProvince.id)
                    : undefined
                }
                onOpenShadowOp={() => handleSelectMinistry('shadow')}
                onClose={() => setSelectedTarget(null)}
              />
            )}

          {/* FRIENDLY ARMY SELECTED: BOTTOM-RIGHT TACTICAL ARMY COMMAND PANEL */}
          {selectedArmy &&
            selectedArmy.countryId === campaign.playerCountryId &&
            !activeMinistry &&
            !isPoliticalOpen && (
              <ArmyCommandPanel
                army={selectedArmy}
                provinceName={
                  campaign.cities[selectedArmy.provinceId]?.name ?? selectedArmy.provinceId
                }
                targetProvinceName={
                  selectedArmy.targetProvinceId
                    ? campaign.cities[selectedArmy.targetProvinceId]?.name ??
                      selectedArmy.targetProvinceId
                    : null
                }
                commander={
                  selectedArmy.commanderId
                    ? (campaign.commanders ?? []).find((c) => c.id === selectedArmy.commanderId) ??
                      null
                    : null
                }
                battlePlan={
                  (campaign.battlePlans ?? []).find(
                    (p) => p.armyId === selectedArmy.id || p.armyId === selectedArmy.parentId
                  ) ?? null
                }
                isDrawingPlan={battlePlanDrawMode?.armyId === selectedArmy.id}
                onSetOrder={handleSetArmyOrder}
                onStartDrawBattlePlan={handleStartDrawBattlePlan}
                onExecuteBattlePlan={handleExecuteBattlePlan}
                onOpenDesignerForUnit={(unitId) => {
                  setHqInitialSubTab('designer');
                  setHqEditingUnitId(unitId);
                  setActiveMinistry('military');
                  setBattlePlanDrawMode(null);
                }}
                onOpenCommandersTab={() => {
                  setHqInitialSubTab('commanders');
                  setHqEditingUnitId(null);
                  setActiveMinistry('military');
                  setBattlePlanDrawMode(null);
                }}
                onSplitUnit={handleSplitUnit}
                onClose={() => setSelectedArmyId(null)}
              />
            )}

          {/* Manual On-Demand Crisis Event Card Modal (Opened only from Top-Bar Inbox Badge) */}
          {screen === 'playing' && campaign.activeEvent && (
            <EventModal
              event={campaign.activeEvent}
              onSelectChoice={handleSelectEventChoice}
              onDismiss={handleDismissEvent}
            />
          )}

          {/* Pause Modal (User-triggered only via top-right menu / Esc) */}
          {screen === 'paused' && !activeOverlay && (
            <StatusModal
              variant="paused"
              campaign={campaign}
              onResume={() => {
                soundEngine.playClick();
                setScreen('playing');
              }}
              onOpenSaveManager={() => {
                soundEngine.playClick();
                setSaveSlots(listSaveSlots());
                setActiveOverlay('saves-manage');
              }}
              onRestart={() => {
                soundEngine.playClick();
                setActiveOverlay('new-game');
              }}
              onReturnToMenu={() => {
                soundEngine.playClick();
                setSaveSlots(listSaveSlots());
                setScreen('title');
              }}
            />
          )}
        </div>
      )}

      {/* SHARED MODALS */}
      {activeOverlay === 'new-game' && (
        <NewGameModal
          countries={bundle.countries}
          defaultCountryId={bundle.config.defaultCountryId}
          onStart={(countryId) => {
            soundEngine.playClick();
            startNewCampaign(bundle, countryId);
          }}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {(activeOverlay === 'saves-load' || activeOverlay === 'saves-manage') && (
        <SaveSlotsModal
          mode={activeOverlay === 'saves-manage' ? 'manage' : 'load'}
          slots={saveSlots}
          onLoadSlot={handleLoadSlot}
          onSaveSlot={activeOverlay === 'saves-manage' ? handleSaveSlot : undefined}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'settings' && (
        <SettingsModal
          settings={settings}
          dataVersion={bundle.manifest.version}
          onUpdateSettings={(next) => setSettings(next)}
          onResetCache={handleResetCache}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {activeOverlay === 'about' && (
        <AboutModal bundle={bundle} onClose={() => setActiveOverlay(null)} />
      )}

      {activeOverlay === 'exit' && (
        <StatusModal
          variant="exit"
          onResume={() => setActiveOverlay(null)}
          onConfirmExit={handleConfirmExit}
        />
      )}
    </div>
  );
}
