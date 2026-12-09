import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { CountryInfoCard } from './components/CountryInfoCard';
import { CountrySelectOverlay } from './components/CountrySelectOverlay';
import { LeftSidebar } from './components/LeftSidebar';
import { MinimapPanel, type MinimapHandle } from './components/MinimapPanel';
import { TopHUD } from './components/TopHUD';
import { WorldMapCanvas, type WorldMapHandle } from './components/WorldMapCanvas';
import { EconomyStore } from './game/economyStore';
import { GameClockStore, INITIAL_GAME_DATE } from './game/gameClock';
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
          economyStore.tickDay();
        }
      }
    });
    return () => {
      unsub();
      clockStore.dispose();
    };
  }, [clockStore, economyStore, ministryStore]);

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
  }, [clockStore, economyStore, ministryStore]);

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
      setSelectedEntity(null);
      setActiveModule(null);
      setScreen('playing');
      clockStore.reset(INITIAL_GAME_DATE, 1);
      mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 1.9);
    },
    [clockStore, economyStore, ministryStore]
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
    setScreen('country-select');
  }, [clockStore]);

  const handleFocusPlayer = useCallback(() => {
    if (!playerCountry) return;
    mapRef.current?.focusLonLat(playerCountry.labelPoint[0], playerCountry.labelPoint[1], 2.5);
  }, [playerCountry]);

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
      setSelectedEntity({ country, province: null });
      mapRef.current?.focusLonLat(country.labelPoint[0], country.labelPoint[1], 2.4);
    },
    [economyStore, ministryStore]
  );

  const handleToggleModule = useCallback((id: SidebarModuleId) => {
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
        if (activeModule) {
          setActiveModule(null);
        } else if (selectedEntity) {
          setSelectedEntity(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, playerCountry, activeModule, selectedEntity, handleStartGame, clockStore]);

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
            ministryStore={ministryStore}
            activeModule={activeModule}
            onToggleModule={handleToggleModule}
            onCloseModule={handleCloseModule}
          />

          {selectedEntity && (
            <CountryInfoCard
              entity={selectedEntity}
              isPlayerCountry={selectedEntity.country.id === playerCountry.id}
              canSwitchToCountry={playableIds.has(selectedEntity.country.id)}
              onFocusEntity={handleFocusSelectedEntity}
              onSwitchCountry={handleSwitchCountry}
              onClose={handleCloseInfoCard}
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
