import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { BrigadeCommandBar, type BrigadeOrderMode } from './components/BrigadeCommandBar';
import { CountryInfoCard } from './components/CountryInfoCard';
import { CountrySelectOverlay } from './components/CountrySelectOverlay';
import { LeftSidebar } from './components/LeftSidebar';
import { MapConstructionDock } from './components/MapConstructionDock';
import { MinimapPanel, type MinimapHandle } from './components/MinimapPanel';
import { PeaceTreatyModal } from './components/PeaceTreatyModal';
import { TopHUD } from './components/TopHUD';
import { WorldMapCanvas, type WorldMapHandle } from './components/WorldMapCanvas';
import { AiWorldEconomyStore } from './game/aiWorldEconomyStore';
import { DiplomacyStore } from './game/diplomacyStore';
import type { MapBuildToolId } from './game/economyData';
import { EconomyStore } from './game/economyStore';
import { GameClockStore, INITIAL_GAME_DATE } from './game/gameClock';
import { IdeologyStore } from './game/ideologyStore';
import { LegislationStore } from './game/legislationStore';
import { MilitaryStore } from './game/militaryStore';
import { MinistryStore } from './game/ministryStore';
import { loadWorldData } from './game/worldLoader';
import type {
  AppScreen,
  CityData,
  CountryData,
  MapModeId,
  MapViewportRect,
  SelectedMapEntity,
  SidebarModuleId,
} from './types/game';

const VALID_MAP_MODES = new Set<MapModeId>([
  'political',
  'diplomacy',
  'population',
  'growth',
  'industry',
]);

export default function App() {
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [cities, setCities] = useState<CityData[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [screen, setScreen] = useState<AppScreen>('country-select');
  const [playerCountry, setPlayerCountry] = useState<CountryData | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<SelectedMapEntity | null>(null);
  const [activeModule, setActiveModule] = useState<SidebarModuleId | null>(null);
  const [mapMode, setMapMode] = useState<MapModeId>('political');
  const [constructionModeTool, setConstructionModeTool] = useState<MapBuildToolId | null>(null);
  const [constructionFeedback, setConstructionFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [selectedBrigadeId, setSelectedBrigadeId] = useState<string | null>(null);
  const [brigadeOrderMode, setBrigadeOrderMode] = useState<BrigadeOrderMode>(null);
  const [brigadeFeedback, setBrigadeFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [peaceModalCountry, setPeaceModalCountry] = useState<CountryData | null>(null);

  const mapRef = useRef<WorldMapHandle | null>(null);
  const minimapRef = useRef<MinimapHandle | null>(null);
  const latestViewportRef = useRef<MapViewportRect | null>(null);
  const clockStoreRef = useRef<GameClockStore | null>(null);
  if (!clockStoreRef.current) {
    clockStoreRef.current = new GameClockStore(INITIAL_GAME_DATE, 0);
  }
  const clockStore = clockStoreRef.current;

  const economyStoreRef = useRef<EconomyStore | null>(null);
  if (!economyStoreRef.current) {
    economyStoreRef.current = new EconomyStore();
  }
  const economyStore = economyStoreRef.current;

  const ministryStoreRef = useRef<MinistryStore | null>(null);
  if (!ministryStoreRef.current) {
    ministryStoreRef.current = new MinistryStore(undefined, economyStore);
  }
  const ministryStore = ministryStoreRef.current;

  const legislationStoreRef = useRef<LegislationStore | null>(null);
  if (!legislationStoreRef.current) {
    legislationStoreRef.current = new LegislationStore(undefined, economyStore);
  }
  const legislationStore = legislationStoreRef.current;

  const ideologyStoreRef = useRef<IdeologyStore | null>(null);
  if (!ideologyStoreRef.current) {
    ideologyStoreRef.current = new IdeologyStore(undefined, economyStore, legislationStore);
  }
  const ideologyStore = ideologyStoreRef.current;

  const aiWorldStoreRef = useRef<AiWorldEconomyStore | null>(null);
  if (!aiWorldStoreRef.current) {
    aiWorldStoreRef.current = new AiWorldEconomyStore();
  }
  const aiWorldStore = aiWorldStoreRef.current;

  const diplomacyStoreRef = useRef<DiplomacyStore | null>(null);
  if (!diplomacyStoreRef.current) {
    diplomacyStoreRef.current = new DiplomacyStore(undefined, economyStore);
  }
  const diplomacyStore = diplomacyStoreRef.current;

  const militaryStoreRef = useRef<MilitaryStore | null>(null);
  if (!militaryStoreRef.current) {
    militaryStoreRef.current = new MilitaryStore(undefined, economyStore);
    militaryStoreRef.current.setDiplomacyStore(diplomacyStore);
  }
  const militaryStore = militaryStoreRef.current;

  const lastProcessedDayRef = useRef<number>(0);

  // Subscribe ONLY to primitive totalFactories integer (Object.is prevents re-renders on daily ticks!)
  const playerFactoryTotal = useSyncExternalStore(
    useCallback((cb) => economyStore.subscribe(cb), [economyStore]),
    useCallback(() => {
      const snap = economyStore.getSnapshot();
      return snap.civilianFactories + snap.militaryFactories + snap.shipyards;
    }, [economyStore])
  );

  // Drive EconomyStore & MinistryStore daily ticks directly from GameClockStore with ZERO React re-renders of App or Map
  useEffect(() => {
    economyStore.setPresidentialCrisisListener((supportDelta) => {
      ideologyStore.applyPresidentialCrisisShock(supportDelta);
    });
    lastProcessedDayRef.current = clockStore.getSnapshot().elapsedDays;
    const unsub = clockStore.subscribe(() => {
      const currentDays = clockStore.getSnapshot().elapsedDays;
      if (currentDays < lastProcessedDayRef.current) {
        lastProcessedDayRef.current = currentDays;
        return;
      }
      const delta = currentDays - lastProcessedDayRef.current;
      if (delta > 0) {
        lastProcessedDayRef.current = currentDays;
        for (let i = 0; i < delta; i++) {
          ministryStore.tickDay();
          ideologyStore.tickDay();
          diplomacyStore.tickDay();
          economyStore.tickDay();
          militaryStore.tickDay();
          aiWorldStore.tickDay();
        }
        // Completing advanced defense/tech projects unlocks limited domestic semiconductor production
        if (ministryStore.getSnapshot().completedProjectsCount >= 2) {
          economyStore.unlockDomesticMicrochips();
        }
      }
    });
    return () => {
      economyStore.setPresidentialCrisisListener(null);
      unsub();
      clockStore.dispose();
    };
  }, [clockStore, economyStore, ministryStore, ideologyStore, diplomacyStore, militaryStore, aiWorldStore]);

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Load preserved countries.json & cities.json once
  useEffect(() => {
    let alive = true;
    loadWorldData()
      .then((bundle) => {
        if (!alive) return;
        setCountries(bundle.countries);
        setCities(bundle.cities);

        const params = new URLSearchParams(window.location.search);
        const countryParam = params.get('country')?.toUpperCase();
        const selectParam = params.get('select')?.toUpperCase();
        const autoStart = params.get('autostart') === '1';
        const modeParam = params.get('mapMode')?.toLowerCase() as MapModeId | undefined;
        if (modeParam && VALID_MAP_MODES.has(modeParam)) {
          setMapMode(modeParam);
        }

        const defaultPlayer =
          bundle.countries.find((c) => c.id === countryParam) ??
          bundle.countries.find((c) => c.id === 'TUR') ??
          bundle.countries[0] ??
          null;

        setPlayerCountry(defaultPlayer);
        if (defaultPlayer) {
          economyStore.resetForCountry(defaultPlayer);
          ministryStore.resetForCountry(defaultPlayer);
          legislationStore.resetForCountry(defaultPlayer);
          ideologyStore.resetForCountry(defaultPlayer);
          diplomacyStore.resetForCountry(defaultPlayer, bundle.countries);
          militaryStore.resetForCountry(defaultPlayer, bundle.countries);
          aiWorldStore.initializeWorld(bundle.countries, defaultPlayer.id);
        }

        if (autoStart && defaultPlayer) {
          setScreen('playing');
          clockStore.reset(INITIAL_GAME_DATE, 1);
          window.requestAnimationFrame(() => {
            mapRef.current?.focusLonLat(
              defaultPlayer.labelPoint[0],
              defaultPlayer.labelPoint[1],
              1.85,
              true
            );
          });
        } else if (defaultPlayer) {
          window.requestAnimationFrame(() => {
            mapRef.current?.focusLonLat(
              defaultPlayer.labelPoint[0],
              defaultPlayer.labelPoint[1],
              1.7,
              true
            );
          });
        }

        if (selectParam) {
          const target = bundle.countries.find((c) => c.id === selectParam);
          if (target) {
            setSelectedEntity({ country: target, province: null });
          }
        }
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof Error ? err.message : 'Harita verisi yüklenemedi.');
      });

    return () => {
      alive = false;
    };
  }, [
    clockStore,
    economyStore,
    ministryStore,
    legislationStore,
    ideologyStore,
    diplomacyStore,
    militaryStore,
    aiWorldStore,
  ]);

  const playableIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries]);

  const handleSelectCountryFromList = useCallback((country: CountryData) => {
    setPlayerCountry(country);
    mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 2.0);
  }, []);

  const handleStartGame = useCallback(
    (country: CountryData) => {
      setPlayerCountry(country);
      economyStore.resetForCountry(country);
      ministryStore.resetForCountry(country);
      legislationStore.resetForCountry(country);
      ideologyStore.resetForCountry(country);
      diplomacyStore.resetForCountry(country, countries);
      militaryStore.resetForCountry(country, countries);
      aiWorldStore.setPlayerCountry(countries, country.id);
      setSelectedEntity(null);
      setSelectedBrigadeId(null);
      setBrigadeOrderMode(null);
      setBrigadeFeedback(null);
      setPeaceModalCountry(null);
      setActiveModule(null);
      setScreen('playing');
      clockStore.reset(INITIAL_GAME_DATE, 1);
      mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 1.9);
    },
    [
      clockStore,
      economyStore,
      ministryStore,
      legislationStore,
      ideologyStore,
      diplomacyStore,
      militaryStore,
      aiWorldStore,
      countries,
    ]
  );

  const handleMapSelectEntity = useCallback(
    (entity: SelectedMapEntity | null) => {
      if (screen === 'country-select') {
        if (entity) {
          setPlayerCountry(entity.country);
        }
        return;
      }
      setSelectedEntity(entity);
    },
    [screen]
  );

  const handleOpenCountrySelect = useCallback(() => {
    clockStore.setSpeed(0);
    setActiveModule(null);
    setSelectedEntity(null);
    setSelectedBrigadeId(null);
    setBrigadeOrderMode(null);
    setBrigadeFeedback(null);
    setConstructionModeTool(null);
    setConstructionFeedback(null);
    setScreen('country-select');
  }, [clockStore]);

  const handleFocusPlayer = useCallback(() => {
    if (!playerCountry) return;
    mapRef.current?.focusLonLat(playerCountry.labelPoint[0], playerCountry.labelPoint[1], 2.5);
  }, [playerCountry]);

  const handleFocusCoords = useCallback((lon: number, lat: number, zoom = 3.1) => {
    mapRef.current?.focusLonLat(lon, lat, zoom);
  }, []);

  const handleFocusSelectedEntity = useCallback(() => {
    if (!selectedEntity) return;
    const lon = selectedEntity.province?.lon ?? selectedEntity.country.labelPoint[0];
    const lat = selectedEntity.province?.lat ?? selectedEntity.country.labelPoint[1];
    const targetZoom = selectedEntity.province ? 4.4 : 2.8;
    mapRef.current?.focusLonLat(lon, lat, targetZoom);
  }, [selectedEntity]);

  const handleSwitchCountry = useCallback(
    (country: CountryData) => {
      setPlayerCountry(country);
      economyStore.resetForCountry(country);
      ministryStore.resetForCountry(country);
      legislationStore.resetForCountry(country);
      ideologyStore.resetForCountry(country);
      diplomacyStore.resetForCountry(country, countries);
      militaryStore.resetForCountry(country, countries);
      aiWorldStore.setPlayerCountry(countries, country.id);
      setConstructionModeTool(null);
      setConstructionFeedback(null);
      setSelectedBrigadeId(null);
      setBrigadeOrderMode(null);
      setBrigadeFeedback(null);
      setPeaceModalCountry(null);
      setSelectedEntity({ country, province: null });
      mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 2.4);
    },
    [
      economyStore,
      ministryStore,
      legislationStore,
      ideologyStore,
      diplomacyStore,
      militaryStore,
      aiWorldStore,
      countries,
    ]
  );

  const handleSelectBrigade = useCallback((brigadeId: string | null) => {
    setSelectedBrigadeId(brigadeId);
    setBrigadeOrderMode(null);
    setBrigadeFeedback(null);
    if (brigadeId) {
      setSelectedEntity(null);
    }
  }, []);

  const handleDoubleClickBrigade = useCallback((brigadeId: string) => {
    setSelectedBrigadeId(brigadeId);
    setBrigadeOrderMode('smart_move');
    setSelectedEntity(null);
    setBrigadeFeedback(null);
  }, []);

  const handleBrigadeMapTarget = useCallback(
    (target: {
      provinceId?: string;
      provinceName: string;
      countryIso3: string;
      lon: number;
      lat: number;
      isWater?: boolean;
      seaZoneId?: string;
    }) => {
      if (!selectedBrigadeId || !brigadeOrderMode) return;
      if (brigadeOrderMode === 'smart_move') {
        const milSnap = militaryStore.getSnapshot();
        const selectedBrg = milSnap.brigades.find((b) => b.id === selectedBrigadeId);
        // Clicking empty ocean while commanding a land / air_defense unit exits movement mode cleanly
        if (
          target.isWater &&
          selectedBrg &&
          (selectedBrg.branch === 'land' || selectedBrg.branch === 'air_defense')
        ) {
          setBrigadeOrderMode(null);
          return;
        }
        const res = militaryStore.orderSmartMoveOrAttack(selectedBrigadeId, target);
        setBrigadeFeedback({
          kind: res.ok ? 'ok' : 'err',
          text: res.ok
            ? `${target.provinceName} hedefine harekat emri verildi.`
            : (res.reason ?? 'Harekat emri verilemedi.'),
        });
      } else if (brigadeOrderMode === 'move') {
        const res = militaryStore.orderMoveBrigade(selectedBrigadeId, target);
        setBrigadeFeedback({
          kind: res.ok ? 'ok' : 'err',
          text: res.ok
            ? `${target.provinceName} hedefine intikal emri verildi.`
            : (res.reason ?? 'İntikal emri verilemedi.'),
        });
      } else if (brigadeOrderMode === 'attack') {
        const milSnap = militaryStore.getSnapshot();
        const selectedBrg = milSnap.brigades.find((b) => b.id === selectedBrigadeId);
        if (target.isWater && selectedBrg?.branch === 'navy') {
          const nearbyEnemyFleet = milSnap.enemyFleets.find(
            (f) =>
              !f.destroyed &&
              (f.seaZoneId === target.seaZoneId ||
                Math.hypot(f.lon - target.lon, f.lat - target.lat) <= 6)
          );
          if (nearbyEnemyFleet) {
            const res = militaryStore.orderAssault(
              selectedBrigadeId,
              nearbyEnemyFleet.ownerCountryId,
              {
                name: nearbyEnemyFleet.seaZoneName,
                lon: nearbyEnemyFleet.lon,
                lat: nearbyEnemyFleet.lat,
                isWater: true,
              }
            );
            setBrigadeFeedback({
              kind: res.ok ? 'ok' : 'err',
              text: res.ok
                ? `${nearbyEnemyFleet.name} üzerine deniz taarruzu başlatıldı!`
                : (res.reason ?? 'Deniz taarruzu emri verilemedi.'),
            });
          } else {
            const res = militaryStore.orderMoveBrigade(selectedBrigadeId, target);
            setBrigadeFeedback({
              kind: res.ok ? 'ok' : 'err',
              text: res.ok
                ? `${target.provinceName} deniz sektörüne taarruz devriyesi için intikal ediliyor.`
                : (res.reason ?? 'Deniz intikali verilemedi.'),
            });
          }
        } else {
          const res = militaryStore.orderAssault(selectedBrigadeId, target.countryIso3, {
            provinceId: target.provinceId,
            name: target.provinceName,
            lon: target.lon,
            lat: target.lat,
            isWater: target.isWater,
          });
          setBrigadeFeedback({
            kind: res.ok ? 'ok' : 'err',
            text: res.ok
              ? `${target.provinceName} cephesine taarruz emri verildi!`
              : (res.reason ?? 'Taarruz emri verilemedi.'),
          });
        }
      } else if (brigadeOrderMode === 'air_patrol' || brigadeOrderMode === 'air_strike') {
        const kind = brigadeOrderMode === 'air_patrol' ? 'patrol' : 'airstrike';
        const res = militaryStore.orderAirMission(selectedBrigadeId, kind, {
          targetName: target.provinceName,
          targetCountryIso3: target.countryIso3 === 'SEA' ? undefined : target.countryIso3,
          lon: target.lon,
          lat: target.lat,
          isWater: target.isWater,
        });
        setBrigadeFeedback({
          kind: res.ok ? 'ok' : 'err',
          text: res.ok
            ? kind === 'patrol'
              ? `${target.provinceName} üzerinde Hava Devriyesi başlatıldı!`
              : `${target.provinceName} hedeflerine Hava Saldırısı icra edildi!`
            : (res.reason ?? 'Hava görevi verilemedi.'),
        });
      }
      setBrigadeOrderMode(null);
    },
    [selectedBrigadeId, brigadeOrderMode, militaryStore]
  );

  const handleEnterMapConstruction = useCallback(
    (tool: MapBuildToolId) => {
      setConstructionModeTool(tool);
      setConstructionFeedback(null);
      setSelectedEntity(null);
      setActiveModule(null);
      if (playerCountry) {
        mapRef.current?.focusLonLat(
          playerCountry.labelPoint[0],
          playerCountry.labelPoint[1],
          3.45
        );
      }
    },
    [playerCountry]
  );

  const handleExitMapConstruction = useCallback(() => {
    setConstructionModeTool(null);
    setConstructionFeedback(null);
    setActiveModule('economy');
  }, []);

  const handleConstructionProvinceClick = useCallback(
    (province: { id: string; name: string; countryIso3: string; lon: number; lat: number }) => {
      if (!constructionModeTool) return;
      const res = economyStore.queueMapConstruction(constructionModeTool, province);
      if (res.ok) {
        setConstructionFeedback({
          kind: 'ok',
          text: `${province.name} ilinde inşaat başlatıldı — canlı ilerleme haritada takip ediliyor.`,
        });
      } else {
        setConstructionFeedback({
          kind: 'err',
          text: res.detail ?? `${province.name} ilinde bu tesis inşa edilemez.`,
        });
      }
    },
    [constructionModeTool, economyStore]
  );

  const handleToggleModule = useCallback((id: SidebarModuleId) => {
    setConstructionModeTool(null);
    setConstructionFeedback(null);
    setActiveModule((prev) => (prev === id ? null : id));
  }, []);

  const handleCloseModule = useCallback(() => {
    setActiveModule(null);
  }, []);

  const handleCloseInfoCard = useCallback(() => {
    setSelectedEntity(null);
  }, []);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomBy(1.32);
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomBy(0.76);
  }, []);

  const handleViewportChange = useCallback((rect: MapViewportRect) => {
    latestViewportRef.current = rect;
    minimapRef.current?.updateViewport(rect);
  }, []);

  const handleMinimapNavigate = useCallback((wx: number, wy: number) => {
    mapRef.current?.focusWorldPoint(wx, wy);
  }, []);

  // Push cached viewport box into MinimapPanel immediately when entering playing screen
  useEffect(() => {
    if (screen === 'playing' && latestViewportRef.current) {
      window.requestAnimationFrame(() => {
        if (latestViewportRef.current) {
          minimapRef.current?.updateViewport(latestViewportRef.current);
        }
      });
    }
  }, [screen, playerCountry]);

  // Clean keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      if (screen === 'country-select' && e.key === 'Enter' && playerCountry) {
        e.preventDefault();
        handleStartGame(playerCountry);
        return;
      }

      if (screen !== 'playing') return;

      if (e.code === 'Space') {
        e.preventDefault();
        clockStore.togglePause();
      } else if (e.key === '1') {
        clockStore.setSpeed(1);
      } else if (e.key === '2') {
        clockStore.setSpeed(2);
      } else if (e.key === '3') {
        clockStore.setSpeed(3);
      } else if (e.key === 'Escape') {
        if (peaceModalCountry) {
          setPeaceModalCountry(null);
        } else if (brigadeOrderMode) {
          setBrigadeOrderMode(null);
        } else if (constructionModeTool) {
          setConstructionModeTool(null);
          setConstructionFeedback(null);
        } else if (selectedBrigadeId) {
          setSelectedBrigadeId(null);
          setBrigadeFeedback(null);
        } else if (activeModule) {
          setActiveModule(null);
        } else if (selectedEntity) {
          setSelectedEntity(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    playerCountry,
    activeModule,
    selectedEntity,
    selectedBrigadeId,
    brigadeOrderMode,
    constructionModeTool,
    peaceModalCountry,
    handleStartGame,
    clockStore,
  ]);

  const highlightedIsoNumeric =
    screen === 'country-select'
      ? (playerCountry?.isoNumeric ?? null)
      : (selectedEntity?.country.isoNumeric ?? null);

  const diplomacyFocusIsoNumeric =
    selectedEntity?.country.isoNumeric ?? playerCountry?.isoNumeric ?? '792';
  const diplomacyFocusName =
    selectedEntity?.country.name ?? playerCountry?.name ?? 'Türkiye';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#091426] text-slate-100">
      {/* Preserved 60 FPS Hardware-Accelerated Canvas World Map */}
      <WorldMapCanvas
        ref={mapRef}
        countries={countries}
        cities={cities}
        playerCountryId={playerCountry?.id ?? null}
        playerCountryIsoNumeric={playerCountry?.isoNumeric ?? null}
        playerFactoryTotal={playerFactoryTotal}
        selectedCountryId={selectedEntity?.country.id ?? null}
        selectedCountryIsoNumeric={highlightedIsoNumeric}
        selectedProvinceId={selectedEntity?.province?.id ?? null}
        mapMode={screen === 'playing' ? mapMode : 'political'}
        diplomacyFocusIsoNumeric={diplomacyFocusIsoNumeric}
        playerCountry={playerCountry}
        economyStore={economyStore}
        militaryStore={screen === 'playing' ? militaryStore : undefined}
        diplomacyStore={screen === 'playing' ? diplomacyStore : undefined}
        selectedBrigadeId={screen === 'playing' ? selectedBrigadeId : null}
        brigadeOrderMode={screen === 'playing' ? brigadeOrderMode : null}
        onSelectBrigade={screen === 'playing' ? handleSelectBrigade : undefined}
        onDoubleClickBrigade={screen === 'playing' ? handleDoubleClickBrigade : undefined}
        onBrigadeMapTarget={screen === 'playing' ? handleBrigadeMapTarget : undefined}
        constructionModeTool={screen === 'playing' ? constructionModeTool : null}
        onConstructionProvinceClick={handleConstructionProvinceClick}
        onSelectEntity={handleMapSelectEntity}
        onViewportChange={handleViewportChange}
      />

      {/* Error State (only if local data fetch fails) */}
      {loadError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="hoi-panel max-w-sm rounded-xl p-5 text-center">
            <h2 className="font-display text-base font-bold text-slate-100">Harita Yüklenemedi</h2>
            <p className="mt-2 text-xs text-slate-400">{loadError}</p>
          </div>
        </div>
      )}

      {/* Clean Country Selection Screen over Live Interactive Map */}
      {screen === 'country-select' && playerCountry && countries.length > 0 && (
        <CountrySelectOverlay
          countries={countries}
          selectedCountry={playerCountry}
          onSelectCountry={handleSelectCountryFromList}
          onStartGame={handleStartGame}
        />
      )}

      {/* Clean Gameplay Shell: Top HUD + 6-Slot Left Sidebar + Top-Right Info Card + Bottom-Right Minimap & Modes */}
      {screen === 'playing' && playerCountry && (
        <>
          <TopHUD
            playerCountry={playerCountry}
            clockStore={clockStore}
            economyStore={economyStore}
            onFocusPlayer={handleFocusPlayer}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onOpenCountrySelect={handleOpenCountrySelect}
          />

          <LeftSidebar
            playerCountry={playerCountry}
            economyStore={economyStore}
            aiWorldStore={aiWorldStore}
            ministryStore={ministryStore}
            legislationStore={legislationStore}
            ideologyStore={ideologyStore}
            militaryStore={militaryStore}
            selectedBrigadeId={selectedBrigadeId}
            onSelectBrigade={handleSelectBrigade}
            onFocusCoords={handleFocusCoords}
            activeModule={activeModule}
            onToggleModule={handleToggleModule}
            onCloseModule={handleCloseModule}
            onEnterMapConstruction={handleEnterMapConstruction}
          />

          {constructionModeTool && (
            <MapConstructionDock
              playerCountry={playerCountry}
              economyStore={economyStore}
              selectedTool={constructionModeTool}
              onSelectTool={setConstructionModeTool}
              feedback={constructionFeedback}
              onDismissFeedback={() => setConstructionFeedback(null)}
              onExit={handleExitMapConstruction}
            />
          )}

          {selectedBrigadeId && !constructionModeTool && (
            <BrigadeCommandBar
              militaryStore={militaryStore}
              selectedBrigadeId={selectedBrigadeId}
              orderMode={brigadeOrderMode}
              feedback={brigadeFeedback}
              onSetOrderMode={setBrigadeOrderMode}
              onSelectBrigade={handleSelectBrigade}
              onFocusCoords={handleFocusCoords}
              onFeedback={setBrigadeFeedback}
            />
          )}

          {selectedEntity && !constructionModeTool && (
            <CountryInfoCard
              entity={selectedEntity}
              isPlayerCountry={selectedEntity.country.id === playerCountry.id}
              canSwitchToCountry={playableIds.has(selectedEntity.country.id) || Boolean(selectedEntity.country.id)}
              diplomacyStore={diplomacyStore}
              militaryStore={militaryStore}
              economyStore={economyStore}
              onFocusEntity={handleFocusSelectedEntity}
              onSwitchCountry={handleSwitchCountry}
              onOpenPeaceModal={setPeaceModalCountry}
              onClose={handleCloseInfoCard}
            />
          )}

          {peaceModalCountry && (
            <PeaceTreatyModal
              playerCountry={playerCountry}
              enemyCountry={peaceModalCountry}
              militaryStore={militaryStore}
              onClose={() => setPeaceModalCountry(null)}
            />
          )}

          <MinimapPanel
            ref={minimapRef}
            countries={countries}
            mapMode={mapMode}
            onChangeMapMode={setMapMode}
            diplomacyFocusIsoNumeric={diplomacyFocusIsoNumeric}
            diplomacyFocusName={diplomacyFocusName}
            playerCountryIsoNumeric={playerCountry.isoNumeric}
            playerFactoryTotal={playerFactoryTotal}
            onNavigateWorld={handleMinimapNavigate}
          />
        </>
      )}
    </main>
  );
}
