import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { BattleResultModal } from './components/BattleResultModal';
import { BootOverlay } from './components/BootOverlay';
import { DefenseIndustryPanel } from './components/DefenseIndustryPanel';
import { DetachmentBuilderModal } from './components/DetachmentBuilderModal';
import { EventModal } from './components/EventModal';
import { ForceSelectionModal } from './components/ForceSelectionModal';
import { ForeignCountryPanel } from './components/ForeignCountryPanel';
import { GameHUD } from './components/GameHUD';
import { IntelligenceAgencyPanel } from './components/IntelligenceAgencyPanel';
import { MainMenu } from './components/MainMenu';
import { MinistriesCommandPanel } from './components/MinistriesCommandPanel';
import { MinistryPanel } from './components/MinistryPanel';
import { NewGameModal } from './components/NewGameModal';
import { PreBattleModal } from './components/PreBattleModal';
import { ProvinceCard } from './components/ProvinceCard';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SettingsModal } from './components/SettingsModal';
import { StateGovernancePanel } from './components/StateGovernancePanel';
import { StatusModal } from './components/StatusModal';
import { TacticalBattlefieldModal } from './components/TacticalBattlefieldModal';
import {
  WorldMapCanvas,
  type WorldMapHandle,
} from './components/WorldMapCanvas';
import {
  resolveAdmin1BaseColor,
  type Admin1ProvinceShape,
} from './game/admin1Loader';
import { createInitialIntelligenceState } from './game/intelligenceData';
import {
  advanceWarfareExpeditions,
  applyBattleOutcomeToCampaign,
  computeArmyDisplayStrength,
  createInitialWarfareState,
  createTacticalBattleState,
  executeAnnexationDemand,
  executeNuclearStrikeOnCountry,
  getEnemyArsenal,
  launchExpedition,
  produceWarUnit,
  resolveAutoBattleInstant,
  retreatExpedition,
} from './game/warfareEngine';
import {
  advanceSimulationStep,
  applyDiplomaticAction,
  applyEventChoice,
  applyLobbyDeal,
  boostInfiltrationNetwork,
  constructBuildingInProvince,
  createCovertProxyParty,
  createInitialCampaign,
  deployIntelAgent,
  dismissActiveEvent,
  enactGovernanceLaw,
  executeCovertOperation,
  executeMinistryAction,
  fundCovertProxyParty,
  launchSpyOperation,
  materializeAdmin1Province,
  openPendingEvent,
  resolveForeignSpyThreat,
  runCounterIntelSweep,
  setNationalFocus,
  toggleLaw,
  toggleResearchSlot,
  updateCabinetMember,
  updateEconomyPolicy,
  updateIntelDirectorateBudget,
  updateMinistryBudget,
  updatePoliticalPolicy,
  upgradeIntelDirectorate,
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
  AssassinationTargetRole,
  BattleResultReport,
  BuildingDef,
  CabinetState,
  CampaignState,
  CovertOperationDef,
  DiplomaticActionType,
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
  TacticalBattleState,
  WarArmyCounts,
  WarUnitClassId,
} from './types/game';

import { getIntelligenceEmblem, getStateCoatOfArms } from './game/emblemRegistry';
import { warmImageBatch } from './services/imageCache';

type ActiveOverlay =
  | null
  | 'new-game'
  | 'saves-load'
  | 'saves-manage'
  | 'settings'
  | 'about'
  | 'exit';

const LAYER_ORDER: MapLayerMode[] = ['political', 'stability', 'shadow', 'economy'];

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
  const [activeMinistry, setActiveMinistry] = useState<MinistryTab>(null);
  const [intelTargetCountryId, setIntelTargetCountryId] = useState<string | null>(null);
  const [isPoliticalOpen, setIsPoliticalOpen] = useState(false);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('political');
  const [isRunning, setIsRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 3>(1);
  const [pulses, setPulses] = useState<MapPulse[]>([]);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [exitedSession, setExitedSession] = useState(false);

  // Modern Age 2 6-Step Warfare UI States
  const [forceSelectTarget, setForceSelectTarget] = useState<{
    countryId: string;
    provinceId: string | null;
  } | null>(null);
  const [preBattleExpeditionId, setPreBattleExpeditionId] = useState<string | null>(null);
  const [detachmentExpeditionId, setDetachmentExpeditionId] = useState<string | null>(null);
  const [activeBattle, setActiveBattle] = useState<TacticalBattleState | null>(null);
  const [battleResultReport, setBattleResultReport] = useState<BattleResultReport | null>(null);

  const mapRef = useRef<WorldMapHandle | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const campaignRef = useRef<CampaignState | null>(campaign);
  campaignRef.current = campaign;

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
      setForceSelectTarget(null);
      setPreBattleExpeditionId(null);
      setDetachmentExpeditionId(null);
      setActiveBattle(null);
      setBattleResultReport(null);
      setActiveMinistry(null);
      setIntelTargetCountryId(null);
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

  // Real-time simulation clock (pauses automatically when tactical battle or modal is active)
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !isRunning ||
      !bundle ||
      !campaign ||
      activeBattle ||
      preBattleExpeditionId ||
      detachmentExpeditionId
    ) {
      return;
    }

    const intervalMs = simSpeed === 3 ? 420 : simSpeed === 2 ? 780 : 1250;
    const id = window.setInterval(() => {
      setCampaign((prev) => {
        if (!prev) return prev;
        const prevReadyIds = new Set(
          prev.warfare.expeditions
            .filter((e) => e.status === 'awaiting_battle')
            .map((e) => e.id)
        );
        const next = advanceSimulationStep(prev, bundle.events, bundle.config, 5);
        const newlyArrived = next.warfare.expeditions.find(
          (e) => e.status === 'awaiting_battle' && !prevReadyIds.has(e.id)
        );
        if (newlyArrived) {
          soundEngine.playCrisisAlert();
          setIsRunning(false);
          setPreBattleExpeditionId(newlyArrived.id);
        }
        if (next.pendingEvents.length > prev.pendingEvents.length) {
          soundEngine.playCrisisAlert();
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [
    screen,
    isRunning,
    simSpeed,
    bundle,
    campaign !== null,
    activeBattle,
    preBattleExpeditionId,
    detachmentExpeditionId,
  ]);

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
          if (activeBattle) {
            return;
          } else if (battleResultReport) {
            setBattleResultReport(null);
          } else if (detachmentExpeditionId) {
            setDetachmentExpeditionId(null);
          } else if (preBattleExpeditionId) {
            setPreBattleExpeditionId(null);
          } else if (forceSelectTarget) {
            setForceSelectTarget(null);
          } else if (campaign?.activeEvent) {
            setCampaign((prev) => (prev ? dismissActiveEvent(prev) : prev));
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
    forceSelectTarget,
    preBattleExpeditionId,
    detachmentExpeditionId,
    activeBattle,
    battleResultReport,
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
    setActiveMinistry(tab);
    if (tab !== null) {
      setIsPoliticalOpen(false);
      setSelectedTarget(null);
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

  const handleSelectAdmin1Province = useCallback(
    (prov: Admin1ProvinceShape) => {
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
      setCampaign(materialized.next);
      handleSelectTarget({ type: 'city', id: materialized.cityId });
    },
    [handleSelectTarget]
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

  // ==================== MODERN AGE 2 6-STEP WARFARE & DETACHMENT HANDLERS ====================

  const handleProduceWarUnit = useCallback(
    (unitClass: WarUnitClassId, batches: number) => {
      const current = campaignRef.current;
      if (!current) return;
      const res = produceWarUnit(current, unitClass, batches);
      showToast(res.message);
      if (res.ok) {
        soundEngine.playClick();
        setCampaign(res.next);
      }
    },
    [showToast]
  );

  const handleOpenAttackModal = useCallback((targetCountryId: string, targetProvinceId: string | null) => {
    soundEngine.playClick();
    setSelectedTarget(null);
    setActiveMinistry(null);
    setIsPoliticalOpen(false);
    setForceSelectTarget({ countryId: targetCountryId, provinceId: targetProvinceId });
  }, []);

  const handleLaunchExpedition = useCallback(
    (forces: WarArmyCounts, _ignoreUnPenalty: boolean) => {
      const current = campaignRef.current;
      if (!current || !forceSelectTarget) return;
      const res = launchExpedition(
        current,
        forceSelectTarget.countryId,
        forces,
        forceSelectTarget.provinceId
      );
      showToast(res.message);
      if (!res.ok) return;

      soundEngine.playTurnAdvance();
      setCampaign(res.next);
      setForceSelectTarget(null);
      setIsRunning(true);

      const target = res.next.countries[forceSelectTarget.countryId];
      if (target) {
        emitPulse(target.labelPoint[0], target.labelPoint[1], '#f43f5e');
      }
    },
    [emitPulse, forceSelectTarget, showToast]
  );

  const handleOpenExpedition = useCallback(
    (expeditionId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const exp = current.warfare.expeditions.find((e) => e.id === expeditionId);
      if (!exp) return;
      soundEngine.playClick();
      if (exp.status === 'awaiting_battle') {
        setIsRunning(false);
        setPreBattleExpeditionId(exp.id);
      } else {
        const targetName = current.countries[exp.targetCountryId]?.name ?? exp.targetCountryId;
        showToast(
          exp.status === 'returning'
            ? `${targetName} cephesinden dönen birliklerin üsse ulaşmasına ${exp.daysRemaining} gün kaldı.`
            : `${targetName} seferi yolda — varışa ${exp.daysRemaining} gün kaldı.`
        );
      }
    },
    [showToast]
  );

  const handleFastForwardExpedition = useCallback(
    (expeditionId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const exp = current.warfare.expeditions.find((e) => e.id === expeditionId);
      if (!exp) return;
      soundEngine.playClick();
      const daysNeeded = Math.max(1, exp.daysRemaining);
      const stepRes = advanceWarfareExpeditions(current, daysNeeded);
      setCampaign(stepRes.next);

      if (stepRes.arrivedExpeditionIds.includes(expeditionId)) {
        soundEngine.playCrisisAlert();
        setIsRunning(false);
        setPreBattleExpeditionId(expeditionId);
      } else if (stepRes.returnedMessages.length > 0) {
        showToast(stepRes.returnedMessages[0]);
      }
    },
    [showToast]
  );

  const handleAutoResolvePreBattle = useCallback(() => {
    const current = campaignRef.current;
    if (!current || !preBattleExpeditionId) return;
    const exp = current.warfare.expeditions.find((e) => e.id === preBattleExpeditionId);
    if (!exp) return;
    soundEngine.playTurnAdvance();

    const finishedBattle = resolveAutoBattleInstant(current, exp);
    const { next: nextState, report } = applyBattleOutcomeToCampaign(current, finishedBattle);

    setCampaign(nextState);
    setPreBattleExpeditionId(null);
    setBattleResultReport(report);

    const target = nextState.countries[exp.targetCountryId];
    if (target) {
      emitPulse(
        target.labelPoint[0],
        target.labelPoint[1],
        report.victory ? '#34d399' : '#f43f5e'
      );
    }
  }, [emitPulse, preBattleExpeditionId]);

  const handleRetreatPreBattle = useCallback(() => {
    const current = campaignRef.current;
    if (!current || !preBattleExpeditionId) return;
    soundEngine.playClick();
    const res = retreatExpedition(current, preBattleExpeditionId);
    setCampaign(res.next);
    setPreBattleExpeditionId(null);
    showToast(res.message);
  }, [preBattleExpeditionId, showToast]);

  const handleLaunchTacticalBattle = useCallback(
    (playerDetachments: [WarArmyCounts, WarArmyCounts, WarArmyCounts]) => {
      const current = campaignRef.current;
      if (!current || !detachmentExpeditionId) return;
      const exp = current.warfare.expeditions.find((e) => e.id === detachmentExpeditionId);
      if (!exp) return;
      soundEngine.playTurnAdvance();
      const battleState = createTacticalBattleState(current, exp, playerDetachments);
      setDetachmentExpeditionId(null);
      setPreBattleExpeditionId(null);
      setActiveBattle(battleState);
    },
    [detachmentExpeditionId]
  );

  const handleTacticalBattleComplete = useCallback(
    (finalBattle: TacticalBattleState) => {
      const current = campaignRef.current;
      if (!current) return;
      const { next: nextState, report } = applyBattleOutcomeToCampaign(current, finalBattle);
      setCampaign(nextState);
      setActiveBattle(null);
      setBattleResultReport(report);

      if (report.victory) {
        soundEngine.playTurnAdvance();
      } else {
        soundEngine.playCrisisAlert();
      }
      const target = nextState.countries[finalBattle.defenderCountryId];
      if (target) {
        emitPulse(
          target.labelPoint[0],
          target.labelPoint[1],
          report.victory ? '#34d399' : '#f43f5e'
        );
      }
    },
    [emitPulse]
  );

  const handleSabotageCountry = useCallback(
    (targetCountryId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const spyRes = launchSpyOperation(current, targetCountryId, 'sabotage');
      if (spyRes.ok) {
        showToast(spyRes.message);
        soundEngine.playCovertOp();
        setCampaign(spyRes.next);
        const target = spyRes.next.countries[targetCountryId];
        if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#eab308');
        return;
      }
      // If infiltration is below threshold, route player to Intelligence HQ for that country with clear explanation
      showToast(spyRes.message);
      setIntelTargetCountryId(targetCountryId);
      setActiveMinistry('shadow');
      setSelectedTarget(null);
    },
    [emitPulse, showToast]
  );

  const handleNuclearStrike = useCallback(
    (targetCountryId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const res = executeNuclearStrikeOnCountry(current, targetCountryId);
      showToast(res.message);
      if (res.ok) {
        soundEngine.playCrisisAlert();
        setCampaign(res.next);
        const target = res.next.countries[targetCountryId];
        if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#f43f5e');
      }
    },
    [emitPulse, showToast]
  );

  const handleCoupCountry = useCallback(
    (targetCountryId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const res = launchSpyOperation(current, targetCountryId, 'coup');
      if (res.ok) {
        showToast(res.message);
        soundEngine.playCovertOp();
        setCampaign(res.next);
        const target = res.next.countries[targetCountryId];
        if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#a855f7');
        return;
      }
      showToast(res.message);
      setIntelTargetCountryId(targetCountryId);
      setActiveMinistry('shadow');
      setSelectedTarget(null);
    },
    [emitPulse, showToast]
  );

  const handleAnnexDemand = useCallback(
    (targetCountryId: string) => {
      const current = campaignRef.current;
      if (!current) return;
      const res = executeAnnexationDemand(current, targetCountryId);
      showToast(res.message);
      if (res.ok) {
        soundEngine.playTurnAdvance();
        setCampaign(res.next);
        const target = res.next.countries[targetCountryId];
        if (target) emitPulse(target.labelPoint[0], target.labelPoint[1], '#34d399');
      }
    },
    [emitPulse, showToast]
  );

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
    const hydrated: CampaignState = {
      ...record.campaign,
      armies: [],
      commanders: [],
      divisionTemplates: [],
      battlePlans: [],
      intelligence:
        record.campaign.intelligence ??
        createInitialIntelligenceState(
          record.campaign.playerCountryId,
          record.campaign.countries
        ),
      warfare:
        record.campaign.warfare ??
        createInitialWarfareState(
          record.campaign.playerCountryId,
          record.campaign.countries
        ),
      outcome: 'ongoing',
      outcomeReason: null,
    };
    setCampaign(hydrated);
    setSelectedTarget(null);
    setForceSelectTarget(null);
    setPreBattleExpeditionId(null);
    setDetachmentExpeditionId(null);
    setActiveBattle(null);
    setBattleResultReport(null);
    setActiveMinistry(null);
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

  // Lightweight country total display strength map for world-zoom badges
  const countryStrengths = useMemo(() => {
    const map: Record<string, number> = {};
    if (!campaign) return map;
    map[campaign.playerCountryId] = computeArmyDisplayStrength(campaign.warfare.playerArsenal);
    for (const c of Object.values(campaign.countries)) {
      if (c.id === campaign.playerCountryId) continue;
      const arsenal = campaign.warfare.enemyArsenals[c.id];
      map[c.id] = arsenal
        ? computeArmyDisplayStrength(arsenal)
        : Math.max(20000, Math.round(c.militaryPower * 2400));
    }
    return map;
  }, [campaign?.countries, campaign?.playerCountryId, campaign?.warfare]);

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
  const noopRecruit = useCallback(() => {}, []);
  const noopUpgradeTech = useCallback(() => {}, []);
  const noopFocusArmy = useCallback(() => {}, []);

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

  const preBattleExpedition =
    campaign && preBattleExpeditionId
      ? campaign.warfare.expeditions.find((e) => e.id === preBattleExpeditionId) ?? null
      : null;

  const detachmentExpedition =
    campaign && detachmentExpeditionId
      ? campaign.warfare.expeditions.find((e) => e.id === detachmentExpeditionId) ?? null
      : null;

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
            expeditions={campaign.warfare.expeditions}
            countryStrengths={countryStrengths}
            relations={campaign.relations}
            playerCountryId={campaign.playerCountryId}
            selectedTarget={selectedTarget}
            layerMode={layerMode}
            pulses={pulses}
            onSelectTarget={handleSelectTarget}
            onSelectAdmin1Province={handleSelectAdmin1Province}
            onClickExpedition={handleOpenExpedition}
          />

          <GameHUD
            campaign={campaign}
            config={bundle.config}
            layerMode={layerMode}
            activeMinistry={activeMinistry}
            isPoliticalOpen={isPoliticalOpen}
            pendingEventsCount={campaign.pendingEvents?.length ?? 0}
            isRunning={isRunning}
            simSpeed={simSpeed}
            expeditions={campaign.warfare.expeditions}
            actionFeedback={actionFeedback}
            onTogglePolitical={handleTogglePolitical}
            onOpenNotificationInbox={handleOpenNotificationInbox}
            onSelectMinistry={handleSelectMinistry}
            onOpenExpedition={handleOpenExpedition}
            onFastForwardExpedition={handleFastForwardExpedition}
            onCycleLayer={handleCycleLayer}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onTogglePlay={handleTogglePlay}
            onCycleSpeed={handleCycleSpeed}
            onOpenPause={handleOpenPause}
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

          {/* ORDU ICON: MODERN AGE 2 — 8 KUVVET SINIFI ENVANTER & ÜRETİM PANELİ */}
          {activeMinistry === 'military' && playerCountry && (
            <DefenseIndustryPanel
              player={playerCountry}
              warfare={campaign.warfare}
              countries={campaign.countries}
              onProduceUnit={handleProduceWarUnit}
              onOpenExpedition={handleOpenExpedition}
              onClose={() => setActiveMinistry(null)}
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
                onRecruitUnit={noopRecruit}
                onUpgradeMilitaryTech={noopUpgradeTech}
                onFocusArmy={noopFocusArmy}
                onExecuteCovertOp={handleExecuteCovertOp}
                onClose={() => setActiveMinistry(null)}
              />
            )}

          {/* FOREIGN COUNTRY CLICK: MODERN AGE 2 ATTACK LAUNCH & STRATEGIC OPERATIONS PANEL */}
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
                foreignSoldiersEstimate={countryStrengths[selectedProvinceOwner.id]}
                covertOperations={bundle.config.covertOperations}
                onAttackCountry={handleOpenAttackModal}
                onSabotageCountry={handleSabotageCountry}
                onNuclearStrike={handleNuclearStrike}
                onCoupCountry={handleCoupCountry}
                onAnnexDemand={handleAnnexDemand}
                onDiplomaticAction={handleDiplomaticAction}
                onExecuteCovertOp={handleExecuteCovertOp}
                onOpenIntelHQ={(targetCountryId) => {
                  soundEngine.playClick();
                  setIntelTargetCountryId(targetCountryId);
                  setActiveMinistry('shadow');
                  setSelectedTarget(null);
                }}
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
                onConstructBuilding={handleConstructBuilding}
                onOpenShadowOp={() => handleSelectMinistry('shadow')}
                onClose={() => setSelectedTarget(null)}
              />
            )}

          {/* STEP 2: FORCE SELECTION SCREEN (8 SLIDERS + KUVVETLER DENGESİ) */}
          {forceSelectTarget && playerCountry && campaign.countries[forceSelectTarget.countryId] && (
            <ForceSelectionModal
              campaign={campaign}
              playerCountry={playerCountry}
              targetCountry={campaign.countries[forceSelectTarget.countryId]}
              targetProvinceId={forceSelectTarget.provinceId}
              onLaunchExpedition={handleLaunchExpedition}
              onClose={() => setForceSelectTarget(null)}
            />
          )}

          {/* STEP 3: PRE-BATTLE CONFRONTATION MODAL (TÜRKİYE VS TARGET) */}
          {preBattleExpedition &&
            playerCountry &&
            campaign.countries[preBattleExpedition.targetCountryId] && (
              <PreBattleModal
                expedition={preBattleExpedition}
                playerCountry={playerCountry}
                targetCountry={campaign.countries[preBattleExpedition.targetCountryId]}
                enemyArsenal={getEnemyArsenal(campaign, preBattleExpedition.targetCountryId)}
                onStartManualBattle={() => {
                  soundEngine.playClick();
                  setDetachmentExpeditionId(preBattleExpedition.id);
                  setPreBattleExpeditionId(null);
                }}
                onAutoResolve={handleAutoResolvePreBattle}
                onRetreat={handleRetreatPreBattle}
                onClose={() => setPreBattleExpeditionId(null)}
              />
            )}

          {/* STEP 4: 3-DETACHMENT BUILDER MODAL (1., 2., 3. MÜFREZE) */}
          {detachmentExpedition &&
            playerCountry &&
            campaign.countries[detachmentExpedition.targetCountryId] && (
              <DetachmentBuilderModal
                playerCountry={playerCountry}
                targetCountry={campaign.countries[detachmentExpedition.targetCountryId]}
                totalForces={detachmentExpedition.forces}
                onStartTacticalBattle={handleLaunchTacticalBattle}
                onBack={() => {
                  setPreBattleExpeditionId(detachmentExpedition.id);
                  setDetachmentExpeditionId(null);
                }}
              />
            )}

          {/* STEP 5: FULLSCREEN 2D CANVAS TACTICAL BATTLEFIELD */}
          {activeBattle &&
            playerCountry &&
            campaign.countries[activeBattle.defenderCountryId] && (
              <TacticalBattlefieldModal
                initialBattle={activeBattle}
                playerCountry={playerCountry}
                enemyCountry={campaign.countries[activeBattle.defenderCountryId]}
                onBattleComplete={handleTacticalBattleComplete}
              />
            )}

          {/* STEP 6: BATTLE RESULT REPORT MODAL (VICTORY / DEFEAT + 8-ROW LOSSES TABLE) */}
          {battleResultReport &&
            campaign.countries[battleResultReport.attackerCountryId] &&
            campaign.countries[battleResultReport.defenderCountryId] && (
              <BattleResultModal
                report={battleResultReport}
                attackerCountry={campaign.countries[battleResultReport.attackerCountryId]}
                defenderCountry={campaign.countries[battleResultReport.defenderCountryId]}
                onClose={() => {
                  soundEngine.playClick();
                  setBattleResultReport(null);
                }}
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
