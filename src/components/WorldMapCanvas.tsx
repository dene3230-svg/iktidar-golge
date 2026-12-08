import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import {
  applyProvinceShade,
  getCachedAdmin1Provinces,
  getCachedAdmin1SpatialIndex,
  loadGlobalAdmin1Provinces,
  normalizeAdmin1NameKey,
  pickAdmin1Province,
  queryAdmin1InViewport,
  resolveAdmin1BaseColor,
  type Admin1ProvinceShape,
  type Admin1SpatialIndex,
} from '../game/admin1Loader';
import {
  clampCamera,
  getProvinceOpacity,
  getVisibleCitiesForZoom,
  lonLatToWorld,
  MAX_ZOOM,
  MIN_ZOOM,
  screenToWorld,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type MapCamera,
} from '../game/mapEngine';
import {
  getWorldCountryShapes,
  pickWorldCountryShape,
} from '../game/worldGeometry';
import { getFlagDataUrl } from './CountryFlag';
import { ECHELON_META, formatPersonnel } from '../game/militaryData';
import type {
  ArmyOrderType,
  ArmyUnit,
  BattlePlan,
  CityData,
  CountryData,
  DiplomaticRelation,
  MapLayerMode,
  MapPulse,
  SelectionTarget,
} from '../types/game';

export interface WorldMapHandle {
  zoomBy: (factor: number) => void;
  focusLonLat: (lon: number, lat: number, targetZoom?: number, instant?: boolean) => void;
  resetView: () => void;
}

export interface BattlePlanDrawMode {
  armyId: string;
  step: 'frontline' | 'target';
}

interface WorldMapCanvasProps {
  countries: CountryData[];
  cities: CityData[];
  armies: ArmyUnit[];
  battlePlans: BattlePlan[];
  battlePlanDrawMode: BattlePlanDrawMode | null;
  revealedEnemyArmyIds: Set<string>;
  relations: Record<string, DiplomaticRelation>;
  playerCountryId: string;
  selectedTarget: SelectionTarget | null;
  selectedArmyId: string | null;
  layerMode: MapLayerMode;
  pulses: MapPulse[];
  onSelectTarget: (target: SelectionTarget | null) => void;
  onSelectAdmin1Province: (province: Admin1ProvinceShape, hasSelectedArmy: boolean) => void;
  onBattlePlanAdmin1Click?: (province: Admin1ProvinceShape) => void;
  onBattlePlanProvinceClick?: (provinceId: string) => void;
  onSelectArmy: (armyId: string | null) => void;
  onOrderArmyMove: (armyId: string, targetProvinceId: string) => void;
  onZoomChange?: (zoom: number, visibleCityCount: number) => void;
}

interface HitArmyBox {
  army: ArmyUnit;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ScreenRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [90, 100, 110];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.38;
}

const MIL_BUILDING_IDS = new Set([
  'b_radar_tower',
  'b_supply_hub',
  'b_barracks_training',
  'b_airbase_uav',
  'b_aa_fortress',
]);

const MAX_RENDERED_PROVINCE_LABELS = 72;

function resolveCountryFill(
  baseColor: string,
  playable: CountryData | undefined,
  layerMode: MapLayerMode
): string {
  if (!playable || layerMode === 'political') {
    return playable?.color ?? baseColor;
  }
  if (layerMode === 'stability') {
    const s = playable.stability;
    if (s >= 72) return '#1f8a5b';
    if (s >= 55) return '#3d8252';
    if (s >= 42) return '#b38922';
    return '#b3342c';
  }
  if (layerMode === 'shadow') {
    const sh = playable.shadowInfluence;
    if (sh >= 65) return '#88203c';
    if (sh >= 48) return '#9c3a32';
    if (sh >= 32) return '#4d3b66';
    return '#263854';
  }
  const gdp = playable.gdp;
  if (gdp >= 5000) return '#ca9724';
  if (gdp >= 1500) return '#277a6e';
  if (gdp >= 600) return '#2f658f';
  return '#3b4a5e';
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function rectsOverlap(a: ScreenRect, b: ScreenRect): boolean {
  return !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);
}

const ORDER_DOT_COLORS: Record<ArmyOrderType, string | null> = {
  idle: null,
  border_patrol: '#38bdf8',
  entrench: '#eab308',
  high_alert: '#f97316',
  rest_resupply: '#34d399',
  battle_plan: '#f43f5e',
};

/**
 * Draws a crisp procedural miniature military facility badge directly on the map canvas.
 */
function drawFacilityMiniIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  buildingId: string
) {
  const s = 11;
  const x = Math.round(cx - s * 0.5);
  const y = Math.round(cy - s * 0.5);

  ctx.save();
  ctx.fillStyle = 'rgba(11, 17, 30, 0.9)';
  drawRoundedRectPath(ctx, x, y, s, s, 2.5);
  ctx.fill();

  if (buildingId === 'b_radar_tower') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, x, y, s, s, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 1.5, 3.3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (buildingId === 'b_supply_hub') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, x, y, s, s, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - 2.8, cy - 2.2, 5.6, 4.4);
  } else if (buildingId === 'b_barracks_training') {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, x, y, s, s, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2.8, cy + 1.8);
    ctx.lineTo(cx, cy - 2.2);
    ctx.lineTo(cx + 2.8, cy + 1.8);
    ctx.stroke();
  } else if (buildingId === 'b_airbase_uav') {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, x, y, s, s, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.2);
    ctx.lineTo(cx + 3.2, cy + 2.4);
    ctx.lineTo(cx, cy + 1.0);
    ctx.lineTo(cx - 3.2, cy + 2.4);
    ctx.closePath();
    ctx.fill();
  } else if (buildingId === 'b_aa_fortress') {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, x, y, s, s, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2.6, cy - 2.2);
    ctx.lineTo(cx + 2.6, cy - 2.2);
    ctx.lineTo(cx + 2.2, cy + 1.2);
    ctx.lineTo(cx, cy + 3.1);
    ctx.lineTo(cx - 2.2, cy + 1.2);
    ctx.closePath();
    ctx.fillStyle = '#fb7185';
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws a modern Geopolitical War Room tactical commander/unit medallion docked directly above
 * the [Flag | Strength] counter plate, with NATO echelon symbol and active order dot.
 */
function drawArmyMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  unitType: ArmyUnit['unitType'],
  echelonSymbol: string,
  order: ArmyOrderType,
  isSelected: boolean,
  isPlayer: boolean,
  isHostile: boolean
) {
  const size = 21;
  const x = Math.round(cx - size * 0.5);
  const y = Math.round(bottomY - size);

  ctx.save();

  // NATO Echelon Symbol Strip above medallion (X / XX / XXX / XXXX)
  if (echelonSymbol) {
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(2, 6, 14, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.strokeText(echelonSymbol, cx, y - 1.5);
    ctx.fillStyle = isPlayer ? '#eab308' : isHostile ? '#fca5a5' : '#cbd5e1';
    ctx.fillText(echelonSymbol, cx, y - 1.5);
  }

  if (isSelected) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
    drawRoundedRectPath(ctx, x - 3, y - 3, size + 6, size + 6, 5);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
  drawRoundedRectPath(ctx, x + 1, y + 2, size, size, 4);
  ctx.fill();

  const bgGrad = ctx.createLinearGradient(x, y, x, y + size);
  if (isPlayer) {
    bgGrad.addColorStop(0, '#1e2f47');
    bgGrad.addColorStop(1, '#0b111e');
  } else if (isHostile) {
    bgGrad.addColorStop(0, '#4a1b24');
    bgGrad.addColorStop(1, '#1a0a0f');
  } else {
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = bgGrad;
  drawRoundedRectPath(ctx, x, y, size, size, 4);
  ctx.fill();

  ctx.fillStyle = isPlayer ? '#bae6fd' : isHostile ? '#fca5a5' : '#cbd5e1';
  ctx.beginPath();
  ctx.arc(cx, y + size - 1, 7.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, y + 8.6, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isPlayer ? '#0284c7' : isHostile ? '#991b1b' : '#334155';
  ctx.fillRect(cx - 4.2, y + 4.4, 8.4, 2.1);

  // Unit type dot (top-right)
  ctx.fillStyle = unitType === 'armor' ? '#eab308' : unitType === 'air' ? '#38bdf8' : '#34d399';
  ctx.beginPath();
  ctx.arc(x + size - 3.5, y + 3.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Active tactical order status dot (top-left)
  const orderColor = ORDER_DOT_COLORS[order];
  if (isPlayer && orderColor) {
    ctx.fillStyle = orderColor;
    ctx.beginPath();
    ctx.arc(x + 3.5, y + 3.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = isSelected
    ? '#38bdf8'
    : isPlayer
      ? 'rgba(56, 189, 248, 0.8)'
      : isHostile
        ? 'rgba(248, 113, 113, 0.85)'
        : 'rgba(148, 163, 184, 0.65)';
  ctx.lineWidth = isSelected ? 1.7 : 1.1;
  drawRoundedRectPath(ctx, x, y, size, size, 4);
  ctx.stroke();

  ctx.restore();
}

const WorldMapCanvasInner = forwardRef<WorldMapHandle, WorldMapCanvasProps>(
  (
    {
      countries,
      cities,
      armies,
      battlePlans,
      battlePlanDrawMode,
      revealedEnemyArmyIds,
      relations,
      playerCountryId,
      selectedTarget,
      selectedArmyId,
      layerMode,
      pulses,
      onSelectTarget,
      onSelectAdmin1Province,
      onBattlePlanAdmin1Click,
      onBattlePlanProvinceClick,
      onSelectArmy,
      onOrderArmyMove,
      onZoomChange,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const admin1Ref = useRef<Admin1ProvinceShape[]>(getCachedAdmin1Provinces() ?? []);
    const admin1IndexRef = useRef<Admin1SpatialIndex | null>(getCachedAdmin1SpatialIndex());
    const frustumScratchRef = useRef<Admin1ProvinceShape[]>([]);
    const oceanGradCacheRef = useRef<{ w: number; h: number; grad: CanvasGradient } | null>(null);

    // Precompute real Natural Earth country shapes and cached Path2D once
    const worldShapes = useMemo(() => getWorldCountryShapes(), []);
    const shapePaths = useMemo(() => {
      const map = new Map<string, Path2D>();
      if (typeof Path2D === 'undefined') return map;
      for (const s of worldShapes) {
        const path = new Path2D();
        for (const ring of s.rings) {
          if (ring.length < 3) continue;
          path.moveTo(ring[0][0], ring[0][1]);
          for (let i = 1; i < ring.length; i++) {
            path.lineTo(ring[i][0], ring[i][1]);
          }
          path.closePath();
        }
        map.set(s.isoNumeric, path);
      }
      return map;
    }, [worldShapes]);

    const countryById = useMemo(() => {
      const map = new Map<string, CountryData>();
      for (const c of countries) map.set(c.id, c);
      return map;
    }, [countries]);

    const countryByIso = useMemo(() => {
      const map = new Map<string, CountryData>();
      for (const c of countries) map.set(c.isoNumeric, c);
      return map;
    }, [countries]);

    const cityById = useMemo(() => {
      const map = new Map<string, CityData>();
      for (const c of cities) map.set(c.id, c);
      return map;
    }, [cities]);

    // Quick lookup from `${countryIso3}|${normalizedName}` -> CityData for linking capitals/captured cities
    const cityByCountryAndName = useMemo(() => {
      const map = new Map<string, CityData>();
      for (const c of cities) {
        map.set(`${c.countryId}|${normalizeAdmin1NameKey(c.name)}`, c);
      }
      return map;
    }, [cities]);

    // Pre-project city coordinates once whenever city list updates (eliminates per-frame lonLatToWorld churn)
    const cityWorldCoords = useMemo(() => {
      const map = new Map<string, [number, number]>();
      for (const c of cities) {
        map.set(c.id, lonLatToWorld(c.lon, c.lat));
      }
      return map;
    }, [cities]);

    // Pre-filter cities that actually have military facilities so Pass 6B iterates only those few cities
    const militaryFacilityCities = useMemo(() => {
      const list: { city: CityData; milIds: string[]; wx: number; wy: number; hasRadar: boolean }[] = [];
      for (const city of cities) {
        if (!city.buildings || city.buildings.length === 0) continue;
        const milIds: string[] = [];
        for (const id of city.buildings) {
          if (MIL_BUILDING_IDS.has(id) && !milIds.includes(id)) {
            milIds.push(id);
          }
        }
        if (milIds.length === 0) continue;
        const [wx, wy] = cityWorldCoords.get(city.id) ?? lonLatToWorld(city.lon, city.lat);
        list.push({
          city,
          milIds,
          wx,
          wy,
          hasRadar: milIds.includes('b_radar_tower'),
        });
      }
      return list;
    }, [cities, cityWorldCoords]);

    // Map strategic city ID -> Admin1 province shape (for army positioning & selection highlight)
    const flagImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
    const flagRenderTimerRef = useRef<number | null>(null);
    const baseLayerRef = useRef<{ canvas: HTMLCanvasElement; key: string } | null>(null);
    const renderedArmiesRef = useRef<HitArmyBox[]>([]);

    const [initX, initY] = lonLatToWorld(35, 35);
    const cameraRef = useRef<MapCamera>({ x: initX, y: initY, zoom: 1.55 });
    const targetCameraRef = useRef<MapCamera>({ x: initX, y: initY, zoom: 1.55 });
    const viewportRef = useRef({ width: 1280, height: 720 });
    const lastZoomReportRef = useRef({ zoom: 0, count: -1 });
    const rafIdRef = useRef<number | null>(null);
    const lastFrameTimeRef = useRef<number>(0);

    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const dragRef = useRef<{
      active: boolean;
      moved: boolean;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
    }>({
      active: false,
      moved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
    });
    const pinchRef = useRef<{ initialDist: number; initialZoom: number } | null>(null);

    const propsRef = useRef({
      countries,
      cities,
      armies,
      battlePlans,
      battlePlanDrawMode,
      revealedEnemyArmyIds,
      relations,
      playerCountryId,
      selectedTarget,
      selectedArmyId,
      layerMode,
      pulses,
      worldShapes,
      shapePaths,
      countryById,
      countryByIso,
      cityById,
      cityByCountryAndName,
      cityWorldCoords,
      militaryFacilityCities,
      onZoomChange,
    });
    propsRef.current = {
      countries,
      cities,
      armies,
      battlePlans,
      battlePlanDrawMode,
      revealedEnemyArmyIds,
      relations,
      playerCountryId,
      selectedTarget,
      selectedArmyId,
      layerMode,
      pulses,
      worldShapes,
      shapePaths,
      countryById,
      countryByIso,
      cityById,
      cityByCountryAndName,
      cityWorldCoords,
      militaryFacilityCities,
      onZoomChange,
    };

    const scheduleRenderRef = useRef<() => void>(() => {});

    // Load global Natural Earth 10m Admin-1 provinces (~4,438 states & provinces worldwide)
    useEffect(() => {
      let alive = true;
      loadGlobalAdmin1Provinces().then((list) => {
        if (!alive) return;
        admin1Ref.current = list;
        admin1IndexRef.current = getCachedAdmin1SpatialIndex();
        scheduleRenderRef.current();
      });
      return () => {
        alive = false;
      };
    }, []);

    // Preload offline SVG flags for all countries (debounced into a single redraw)
    useEffect(() => {
      const cache = flagImagesRef.current;
      const scheduleFlagRedraw = () => {
        if (cameraRef.current.zoom < 2.0) return;
        if (flagRenderTimerRef.current !== null) return;
        flagRenderTimerRef.current = window.setTimeout(() => {
          flagRenderTimerRef.current = null;
          scheduleRenderRef.current();
        }, 40);
      };
      for (const c of countries) {
        if (!c.iso2 || cache.has(c.iso2)) continue;
        const img = new Image();
        img.onload = scheduleFlagRedraw;
        img.src = getFlagDataUrl(c.iso2);
        cache.set(c.iso2, img);
      }
      return () => {
        if (flagRenderTimerRef.current !== null) {
          window.clearTimeout(flagRenderTimerRef.current);
          flagRenderTimerRef.current = null;
        }
      };
    }, [countries]);

    const applyZoomAtPoint = useCallback(
      (factor: number, pivotScreenX: number, pivotScreenY: number) => {
        const vp = viewportRef.current;
        const cur = targetCameraRef.current;
        const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cur.zoom * factor));
        const [worldBeforeX, worldBeforeY] = screenToWorld(pivotScreenX, pivotScreenY, cur, vp);
        const nextCamTemp: MapCamera = { x: cur.x, y: cur.y, zoom: nextZoom };
        const [worldAfterX, worldAfterY] = screenToWorld(
          pivotScreenX,
          pivotScreenY,
          nextCamTemp,
          vp
        );
        targetCameraRef.current = clampCamera(
          {
            x: cur.x + (worldBeforeX - worldAfterX),
            y: cur.y + (worldBeforeY - worldAfterY),
            zoom: nextZoom,
          },
          vp
        );
        scheduleRenderRef.current();
      },
      []
    );

    useImperativeHandle(
      ref,
      () => ({
        zoomBy: (factor: number) => {
          const vp = viewportRef.current;
          applyZoomAtPoint(factor, vp.width * 0.5, vp.height * 0.5);
        },
        focusLonLat: (lon: number, lat: number, targetZoom?: number, instant = false) => {
          const [wx, wy] = lonLatToWorld(lon, lat);
          const vp = viewportRef.current;
          const clamped = clampCamera(
            {
              x: wx,
              y: wy,
              zoom: targetZoom ?? Math.max(targetCameraRef.current.zoom, 3.8),
            },
            vp
          );
          targetCameraRef.current = clamped;
          if (instant) {
            cameraRef.current = { ...clamped };
          }
          scheduleRenderRef.current();
        },
        resetView: () => {
          const [wx, wy] = lonLatToWorld(35, 35);
          targetCameraRef.current = clampCamera(
            { x: wx, y: wy, zoom: 1.55 },
            viewportRef.current
          );
          scheduleRenderRef.current();
        },
      }),
      [applyZoomAtPoint]
    );

    // Hardware-accelerated HTML5 Canvas on-demand render loop with 2-level frustum culling
    useEffect(() => {
      const renderFrame = (now: number) => {
        rafIdRef.current = null;
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const rect = container.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const targetW = Math.floor(width * dpr);
        const targetH = Math.floor(height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
          viewportRef.current = { width, height };
        }

        const dt =
          lastFrameTimeRef.current > 0
            ? Math.max(0.016, Math.min((now - lastFrameTimeRef.current) / 1000, 0.05))
            : 0.016;
        lastFrameTimeRef.current = now;

        const cam = cameraRef.current;
        const tgt = targetCameraRef.current;
        const damp = 1 - Math.exp(-15 * dt);
        cam.x += (tgt.x - cam.x) * damp;
        cam.y += (tgt.y - cam.y) * damp;
        cam.zoom += (tgt.zoom - cam.zoom) * damp;

        let needsMoreFrames = true;
        if (
          Math.abs(tgt.x - cam.x) < 0.08 &&
          Math.abs(tgt.y - cam.y) < 0.08 &&
          Math.abs(tgt.zoom - cam.zoom) < 0.0025
        ) {
          cam.x = tgt.x;
          cam.y = tgt.y;
          cam.zoom = tgt.zoom;
          needsMoreFrames = false;
        }

        const vp = viewportRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const {
          cities: cityList,
          armies: armyList,
          battlePlans: planList,
          revealedEnemyArmyIds: revealedSet,
          relations: relMap,
          playerCountryId: pId,
          selectedTarget: selTarget,
          selectedArmyId: selArmyId,
          layerMode: mode,
          pulses: pulseList,
          worldShapes: shapes,
          shapePaths: sPaths,
          countryById: cById,
          countryByIso: cByIso,
          cityById: ctById,
          cityByCountryAndName: ctByName,
          cityWorldCoords: ctCoords,
          militaryFacilityCities: milCities,
          onZoomChange: notifyZoom,
        } = propsRef.current;

        const admin1List = admin1Ref.current;
        const admin1Index = admin1IndexRef.current;

        ctx.save();
        ctx.scale(dpr, dpr);

        // 1. REALISTIC DEEP OCEAN NAVY (#091426) — cached per viewport resize
        let oceanCache = oceanGradCacheRef.current;
        if (!oceanCache || oceanCache.w !== vp.width || oceanCache.h !== vp.height) {
          const oceanGrad = ctx.createRadialGradient(
            vp.width * 0.5,
            vp.height * 0.45,
            80,
            vp.width * 0.5,
            vp.height * 0.5,
            Math.max(vp.width, vp.height) * 0.85
          );
          oceanGrad.addColorStop(0, '#0d1d38');
          oceanGrad.addColorStop(0.55, '#091426');
          oceanGrad.addColorStop(1, '#060d1a');
          oceanCache = { w: vp.width, h: vp.height, grad: oceanGrad };
          oceanGradCacheRef.current = oceanCache;
        }
        ctx.fillStyle = oceanCache.grad;
        ctx.fillRect(0, 0, vp.width, vp.height);

        const baseScale = Math.max(vp.width / WORLD_WIDTH, vp.height / WORLD_HEIGHT);
        const scale = baseScale * cam.zoom;
        const toScreenX = (wx: number) => (wx - cam.x) * scale + vp.width * 0.5;
        const toScreenY = (wy: number) => (wy - cam.y) * scale + vp.height * 0.5;

        const [visMinX, visMinY] = screenToWorld(-40, -40, cam, vp);
        const [visMaxX, visMaxY] = screenToWorld(vp.width + 40, vp.height + 40, cam, vp);

        // Subtle War Room latitude/longitude grid lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let lon = -150; lon <= 180; lon += 30) {
          const [wx] = lonLatToWorld(lon, 0);
          const sx = toScreenX(wx);
          if (sx >= 0 && sx <= vp.width) {
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, vp.height);
          }
        }
        for (let lat = -30; lat <= 60; lat += 30) {
          const [, wy] = lonLatToWorld(0, lat);
          const sy = toScreenY(wy);
          if (sy >= 0 && sy <= vp.height) {
            ctx.moveTo(0, sy);
            ctx.lineTo(vp.width, sy);
          }
        }
        ctx.stroke();

        // 2. WORLD COUNTRIES BASE LAYER + COASTAL SHORELINE DEPTH
        const provOpacity = getProvinceOpacity(cam.zoom);
        const selectedCityId = selTarget?.type === 'city' ? selTarget.id : null;
        const selectedCityObj = selectedCityId ? ctById.get(selectedCityId) : undefined;
        const selectedNormKey = selectedCityObj
          ? `${selectedCityObj.countryId}|${normalizeAdmin1NameKey(selectedCityObj.name)}`
          : null;

        const visibleShapes = shapes.filter(
          (shape) =>
            !(
              shape.bbox.maxX < visMinX ||
              shape.bbox.minX > visMaxX ||
              shape.bbox.maxY < visMinY ||
              shape.bbox.minY > visMaxY
            )
        );

        ctx.save();
        ctx.translate(vp.width * 0.5 - cam.x * scale, vp.height * 0.5 - cam.y * scale);
        ctx.scale(scale, scale);
        ctx.lineJoin = 'bevel';

        // Build or reuse GPU-blittable offscreen base world map (rebuilt only when layerMode or colors change)
        const baseCacheKey =
          mode === 'political'
            ? `pol|${pId}`
            : `${mode}|${pId}|${Array.from(cByIso.values())
                .map((c) => `${c.id}:${c.stability}:${c.shadowInfluence}:${c.gdp}`)
                .join(',')}`;

        if (!baseLayerRef.current || baseLayerRef.current.key !== baseCacheKey) {
          const off =
            baseLayerRef.current?.canvas ?? document.createElement('canvas');
          if (off.width !== WORLD_WIDTH || off.height !== WORLD_HEIGHT) {
            off.width = WORLD_WIDTH;
            off.height = WORLD_HEIGHT;
          }
          const octx = off.getContext('2d');
          if (octx) {
            octx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
            octx.lineJoin = 'bevel';
            // Subtle coastal depth halo
            octx.strokeStyle = 'rgba(2, 6, 16, 0.55)';
            octx.lineWidth = 2.6;
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (path) octx.stroke(path);
            }
            // Country fills
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              octx.fillStyle = resolveCountryFill(shape.baseColor, playable, mode);
              octx.fill(path);
            }
            // Crisp national borders baked for fast zoomed-out pan/zoom
            octx.lineWidth = 0.85;
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              octx.strokeStyle =
                playable?.id === pId ? 'rgba(56, 189, 248, 0.72)' : 'rgba(8, 13, 24, 0.76)';
              octx.stroke(path);
            }
          }
          baseLayerRef.current = { canvas: off, key: baseCacheKey };
        }

        // Single hardware-accelerated texture blit for base world landmass & coastlines
        ctx.drawImage(baseLayerRef.current.canvas, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // Pass 3A: GLOBAL NATURAL EARTH 10m ADMIN-1 STATES & PROVINCES (Spatial-Grid Viewport Culled!)
        // Only queries & draws provinces inside the active camera frustum — off-screen continents cost 0 CPU.
        const visibleAdmin1: Admin1ProvinceShape[] = [];
        let selectedAdmin1: Admin1ProvinceShape | null = null;

        if (admin1List.length > 0 && (provOpacity > 0.02 || selectedCityId !== null)) {
          const provStrokeW = Math.min(0.85, Math.max(0.42, 0.34 * Math.sqrt(cam.zoom))) / scale;
          const provBorderStyle = `rgba(11, 17, 30, ${(0.44 * provOpacity).toFixed(3)})`;
          const minScreenPx = cam.zoom < 3.0 ? 6.0 : 2.8;

          const frustumCandidates = admin1Index
            ? queryAdmin1InViewport(
                admin1Index,
                visMinX,
                visMinY,
                visMaxX,
                visMaxY,
                frustumScratchRef.current
              )
            : admin1List;

          ctx.strokeStyle = provBorderStyle;
          ctx.lineWidth = provStrokeW;

          for (let i = 0; i < frustumCandidates.length; i++) {
            const prov = frustumCandidates[i];
            const linkedCity = ctById.get(prov.id) ?? ctByName.get(prov.normKey);

            const isSelectedProv =
              selectedCityId !== null &&
              (prov.id === selectedCityId ||
                (linkedCity !== undefined && linkedCity.id === selectedCityId) ||
                (selectedNormKey !== null && prov.normKey === selectedNormKey));

            const isCaptured =
              linkedCity !== undefined && linkedCity.countryId !== prov.countryIso3;

            const screenW = (prov.bbox.maxX - prov.bbox.minX) * scale;
            const screenH = (prov.bbox.maxY - prov.bbox.minY) * scale;
            if (!isSelectedProv && !isCaptured && screenW < minScreenPx && screenH < minScreenPx) {
              continue;
            }

            if (isSelectedProv) {
              selectedAdmin1 = prov;
            }
            if (provOpacity > 0.02) {
              visibleAdmin1.push(prov);
            }

            const path = prov.path2d;
            if (!path) continue;

            // Owner country (respects individual province conquest!)
            const ownerCountryId = linkedCity ? linkedCity.countryId : prov.countryIso3;
            const ownerCountry = cById.get(ownerCountryId);
            const rawBaseHex = resolveCountryFill(
              resolveAdmin1BaseColor(ownerCountryId),
              ownerCountry,
              mode
            );

            if (isCaptured || provOpacity > 0.05) {
              ctx.fillStyle = applyProvinceShade(rawBaseHex, prov.shadeOffset);
              if (!isCaptured && provOpacity < 0.99) {
                ctx.globalAlpha = provOpacity;
                ctx.fill(path);
                ctx.globalAlpha = 1;
              } else {
                ctx.fill(path);
              }
            }

            if (provOpacity > 0.04) {
              ctx.stroke(path);
            }
          }
        }

        // Pass 3B: Crisp National Borders ON TOP of Admin-1 internal boundaries (only needed when Admin-1 layer is drawn)
        if (provOpacity > 0.04) {
          const countryBorderW = Math.min(2.1, Math.max(0.95, 0.92 * Math.sqrt(cam.zoom))) / scale;
          let playerShapePath: Path2D | null = null;
          for (const shape of visibleShapes) {
            const path = sPaths.get(shape.isoNumeric);
            if (!path) continue;
            const playable = cByIso.get(shape.isoNumeric);
            if (playable?.id === pId) {
              playerShapePath = path;
            }
            ctx.strokeStyle =
              playable?.id === pId ? 'rgba(11, 17, 30, 0.92)' : 'rgba(8, 13, 24, 0.78)';
            ctx.lineWidth = countryBorderW;
            ctx.stroke(path);
          }

          // Subtle Cyber Blue frontier accent on player's sovereign border
          if (playerShapePath) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.lineWidth = countryBorderW * 1.45;
            ctx.stroke(playerShapePath);
          }
        }

        // Selected Admin-1 Province Highlight in sharp Cyber Blue (#38BDF8)
        if (selectedAdmin1?.path2d) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
          ctx.fill(selectedAdmin1.path2d);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2 / scale;
          ctx.stroke(selectedAdmin1.path2d);
        }

        ctx.restore();

        // 4. COUNTRY NAMES (Zoomed-out strategic atlas view; fades smoothly as Admin-1 labels emerge)
        const countryLabelAlpha = Math.max(0, Math.min(1, 1 - provOpacity * 1.15));
        if (countryLabelAlpha > 0.05) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          for (const shape of shapes) {
            if (
              shape.labelX < visMinX ||
              shape.labelX > visMaxX ||
              shape.labelY < visMinY ||
              shape.labelY > visMaxY
            ) {
              continue;
            }
            const screenRadius = Math.sqrt(shape.area) * scale;
            if (screenRadius < 26) continue;

            const sx = toScreenX(shape.labelX);
            const sy = toScreenY(shape.labelY);
            const playable = cByIso.get(shape.isoNumeric);
            const fill = resolveCountryFill(shape.baseColor, playable, mode);
            const darkBg = isDarkHex(fill);

            const fontSize = Math.max(8.5, Math.min(19, Math.round(screenRadius * 0.16)));
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(shape.labelAngle);
            ctx.font = `700 ${fontSize}px "Cinzel", Georgia, serif`;

            if (darkBg) {
              ctx.strokeStyle = `rgba(6, 11, 20, ${(0.72 * countryLabelAlpha).toFixed(2)})`;
              ctx.lineWidth = 2.2;
              ctx.strokeText(shape.turkishName, 0, 0);
              ctx.fillStyle = `rgba(241, 245, 249, ${(0.88 * countryLabelAlpha).toFixed(2)})`;
            } else {
              ctx.strokeStyle = `rgba(248, 250, 252, ${(0.35 * countryLabelAlpha).toFixed(2)})`;
              ctx.lineWidth = 1.6;
              ctx.strokeText(shape.turkishName, 0, 0);
              ctx.fillStyle = `rgba(11, 17, 30, ${(0.88 * countryLabelAlpha).toFixed(2)})`;
            }
            ctx.fillText(shape.turkishName, 0, 0);
            ctx.restore();
          }
        }

        // 5. COLLISION-FREE DYNAMIC GLOBAL ADMIN-1 PROVINCE / CITY LABELS (LOD-capped for 60 FPS)
        if (provOpacity > 0.16 && visibleAdmin1.length > 0) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const placedLabels: ScreenRect[] = [];
          const baseFontSize = Math.max(9.5, Math.min(12.5, 7.2 + cam.zoom * 0.65));

          // Sort visible frustum candidates descending by area only when > 1 so major provinces claim label space first
          if (visibleAdmin1.length > 1) {
            visibleAdmin1.sort((a, b) => b.area - a.area);
          }

          for (let i = 0; i < visibleAdmin1.length; i++) {
            const prov = visibleAdmin1[i];
            const isSel = selectedAdmin1?.id === prov.id;
            if (!isSel && placedLabels.length >= MAX_RENDERED_PROVINCE_LABELS) continue;

            const screenW = (prov.bbox.maxX - prov.bbox.minX) * scale;
            const screenH = (prov.bbox.maxY - prov.bbox.minY) * scale;

            // Only show label when province polygon is wide enough to hold readable typography
            if (!isSel && (screenW < 26 || screenH < 14)) continue;

            const sx = toScreenX(prov.centerX);
            const sy = toScreenY(prov.centerY);
            if (sx < 12 || sx > vp.width - 12 || sy < 68 || sy > vp.height - 16) continue;

            const linkedCity = ctById.get(prov.id) ?? ctByName.get(prov.normKey);
            const isCapital = Boolean(linkedCity?.isCapital);

            const fontSize = isCapital || isSel ? Math.min(13.5, baseFontSize + 1) : baseFontSize;
            const estHalfW = Math.max(20, prov.name.length * fontSize * 0.34) + 4;
            const estHalfH = fontSize * 0.68 + 3;
            const rectBox: ScreenRect = {
              x0: sx - estHalfW,
              y0: sy - estHalfH,
              x1: sx + estHalfW,
              y1: sy + estHalfH,
            };

            if (!isSel) {
              let overlaps = false;
              for (let j = 0; j < placedLabels.length; j++) {
                if (rectsOverlap(rectBox, placedLabels[j])) {
                  overlaps = true;
                  break;
                }
              }
              if (overlaps) continue;
            }
            placedLabels.push(rectBox);

            ctx.font = `${isCapital || isSel ? '700' : '600'} ${fontSize}px "Manrope", -apple-system, sans-serif`;
            ctx.strokeStyle = `rgba(6, 11, 20, ${(0.82 * provOpacity).toFixed(2)})`;
            ctx.lineWidth = 2.6;
            ctx.strokeText(prov.name, sx, sy);

            ctx.fillStyle = isSel
              ? '#38bdf8'
              : isCapital
                ? `rgba(250, 204, 21, ${(0.96 * provOpacity).toFixed(2)})`
                : `rgba(241, 245, 249, ${(0.9 * provOpacity).toFixed(2)})`;
            ctx.fillText(prov.name, sx, sy);
          }
        }

        // 6. CAPITAL MARKERS (Crisp Matte Gold star pin at mid/close zoom)
        const visibleCities = cam.zoom >= 1.9 ? getVisibleCitiesForZoom(cityList, cam, vp) : [];
        for (const marker of visibleCities) {
          if (!marker.city.isCapital) continue;

          const { screenX: sx, screenY: sy } = marker;
          ctx.beginPath();
          ctx.arc(sx, sy - (provOpacity > 0.4 ? 12 : 0), 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#eab308';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#0b111e';
          ctx.stroke();
        }

        // 6B. STRATEGIC MILITARY FACILITIES ON PROVINCES + RADAR COVERAGE RINGS (Pre-filtered & LOD culled)
        if (cam.zoom >= 2.15 && milCities.length > 0) {
          for (let fIdx = 0; fIdx < milCities.length; fIdx++) {
            const { city, milIds, wx: cwx, wy: cwy, hasRadar } = milCities[fIdx];
            const csx = toScreenX(cwx);
            const csy = toScreenY(cwy);
            if (csx < -120 || csx > vp.width + 120 || csy < -120 || csy > vp.height + 120) continue;

            // Faint Radar Tower early-warning ring for player radar stations
            if (city.countryId === pId && hasRadar) {
              const [rx] = lonLatToWorld(city.lon + 9.5, city.lat);
              const radPx = Math.abs(toScreenX(rx) - csx);
              ctx.save();
              ctx.beginPath();
              ctx.arc(csx, csy, radPx, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
              ctx.lineWidth = 1.1;
              ctx.setLineDash([4, 5]);
              ctx.stroke();
              ctx.fillStyle = 'rgba(56, 189, 248, 0.03)';
              ctx.fill();
              ctx.restore();
            }

            // Miniature icons row neatly tucked beneath province center
            const totalW = milIds.length * 13 - 2;
            const startX = csx - totalW * 0.5 + 5.5;
            const rowY = csy + 19;
            for (let m = 0; m < milIds.length; m++) {
              drawFacilityMiniIcon(ctx, startX + m * 13, rowY, milIds[m]);
            }
          }
        }

        // 6C. HOI4-STYLE DRAWABLE BATTLE PLANS (FRONTLINES + OFFENSIVE ARROWS + PLANNING BONUS)
        for (const plan of planList) {
          const frontPts: [number, number][] = [];
          for (const fId of plan.frontlineProvinceIds) {
            const fc = ctById.get(fId);
            if (!fc) continue;
            const [fwx, fwy] = lonLatToWorld(fc.lon, fc.lat);
            frontPts.push([toScreenX(fwx), toScreenY(fwy)]);
          }

          // Draw frontline corridor & anchor nodes
          if (frontPts.length > 0) {
            ctx.save();
            if (frontPts.length >= 2) {
              ctx.strokeStyle = plan.color;
              ctx.lineWidth = 4.2;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.setLineDash([8, 5]);
              ctx.beginPath();
              ctx.moveTo(frontPts[0][0], frontPts[0][1]);
              for (let i = 1; i < frontPts.length; i++) {
                ctx.lineTo(frontPts[i][0], frontPts[i][1]);
              }
              ctx.stroke();
            }
            ctx.setLineDash([]);
            for (const [fx, fy] of frontPts) {
              ctx.beginPath();
              ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
              ctx.fillStyle = '#0b111e';
              ctx.fill();
              ctx.lineWidth = 2.4;
              ctx.strokeStyle = plan.color;
              ctx.stroke();
            }
            ctx.restore();
          }

          // Compute offensive arrow origin (frontline centroid or HQ unit location)
          let originX: number | null = null;
          let originY: number | null = null;
          if (frontPts.length > 0) {
            originX = frontPts.reduce((s, p) => s + p[0], 0) / frontPts.length;
            originY = frontPts.reduce((s, p) => s + p[1], 0) / frontPts.length;
          } else {
            const hqArmy = armyList.find((a) => a.id === plan.armyId);
            const hqCity = hqArmy ? ctById.get(hqArmy.provinceId) : undefined;
            if (hqCity) {
              const [hwx, hwy] = lonLatToWorld(hqCity.lon, hqCity.lat);
              originX = toScreenX(hwx);
              originY = toScreenY(hwy);
            }
          }

          if (originX !== null && originY !== null && plan.targetProvinceIds.length > 0) {
            for (const tId of plan.targetProvinceIds) {
              const tc = ctById.get(tId);
              if (!tc) continue;
              const [twx, twy] = lonLatToWorld(tc.lon, tc.lat);
              const tx = toScreenX(twx);
              const ty = toScreenY(twy);

              // Quadratic bezier bow for authentic HOI4 battle plan arrow
              const midX = (originX + tx) * 0.5;
              const midY = (originY + ty) * 0.5;
              const dx = tx - originX;
              const dy = ty - originY;
              const dist = Math.max(1, Math.hypot(dx, dy));
              const bow = Math.min(34, dist * 0.16);
              const ctrlX = midX - (dy / dist) * bow;
              const ctrlY = midY + (dx / dist) * bow;

              ctx.save();
              // Outer dark outline
              ctx.strokeStyle = 'rgba(2, 6, 14, 0.85)';
              ctx.lineWidth = 9;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(originX, originY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
              ctx.stroke();

              // Inner glowing plan arrow ribbon
              ctx.strokeStyle = plan.active ? '#f43f5e' : plan.color;
              ctx.lineWidth = 5;
              ctx.setLineDash(plan.active ? [] : [10, 6]);
              ctx.beginPath();
              ctx.moveTo(originX, originY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
              ctx.stroke();

              // Large HOI4 arrowhead aligned with end tangent
              const angle = Math.atan2(ty - ctrlY, tx - ctrlX);
              ctx.setLineDash([]);
              ctx.fillStyle = plan.active ? '#f43f5e' : plan.color;
              ctx.strokeStyle = '#0b111e';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(tx, ty);
              ctx.lineTo(tx - 17 * Math.cos(angle - 0.45), ty - 17 * Math.sin(angle - 0.45));
              ctx.lineTo(tx - 11 * Math.cos(angle), ty - 11 * Math.sin(angle));
              ctx.lineTo(tx - 17 * Math.cos(angle + 0.45), ty - 17 * Math.sin(angle + 0.45));
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Planning bonus pill at midpoint
              const pillX = 0.25 * originX + 0.5 * ctrlX + 0.25 * tx;
              const pillY = 0.25 * originY + 0.5 * ctrlY + 0.25 * ty;
              const label = `${plan.active ? 'TAARRUZ' : 'PLAN'} +%${plan.planningBonus}`;
              ctx.font = '700 9px "JetBrains Mono", monospace';
              const tw = ctx.measureText(label).width + 10;
              ctx.fillStyle = 'rgba(11, 17, 30, 0.92)';
              drawRoundedRectPath(ctx, pillX - tw * 0.5, pillY - 8, tw, 16, 4);
              ctx.fill();
              ctx.strokeStyle = plan.active ? '#f43f5e' : plan.color;
              ctx.lineWidth = 1.2;
              drawRoundedRectPath(ctx, pillX - tw * 0.5, pillY - 8, tw, 16, 4);
              ctx.stroke();
              ctx.fillStyle = '#f8fafc';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, pillX, pillY);
              ctx.restore();
            }
          }
        }

        // 7. MARCHING ROUTE ARROWS FOR MOVING ARMIES
        for (const army of armyList) {
          if (!army.targetProvinceId) continue;
          const fromCity = ctById.get(army.provinceId);
          const toCity = ctById.get(army.targetProvinceId);
          if (!fromCity || !toCity) continue;

          const [fx, fy] = lonLatToWorld(fromCity.lon, fromCity.lat);
          const [tx, ty] = lonLatToWorld(toCity.lon, toCity.lat);

          const sfx = toScreenX(fx);
          const sfy = toScreenY(fy);
          const stx = toScreenX(tx);
          const sty = toScreenY(ty);

          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = army.countryId === pId ? '#38bdf8' : '#f87171';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sfx, sfy);
          ctx.lineTo(stx, sty);
          ctx.stroke();

          const angle = Math.atan2(sty - sfy, stx - sfx);
          ctx.setLineDash([]);
          ctx.fillStyle = army.countryId === pId ? '#38bdf8' : '#f87171';
          ctx.beginPath();
          ctx.moveTo(stx, sty);
          ctx.lineTo(stx - 10 * Math.cos(angle - 0.42), sty - 10 * Math.sin(angle - 0.42));
          ctx.lineTo(stx - 10 * Math.cos(angle + 0.42), sty - 10 * Math.sin(angle + 0.42));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 8. ON-MAP ARMIES: NATO ECHELON + MEDALLION + FLAG + PERSONNEL / FOG OF WAR (?)
        const hitArmies: HitArmyBox[] = [];
        const showArmies = cam.zoom >= 2.15;

        // Offset stacked formations in the same province slightly so each badge is clickable
        const stackCountByProv = new Map<string, number>();

        for (const army of armyList) {
          const isPlayerArmy = army.countryId === pId;
          if (!showArmies) continue;

          const fromCoords = ctCoords.get(army.provinceId);
          if (!fromCoords) continue;

          let wx = fromCoords[0];
          let wy = fromCoords[1];
          if (army.targetProvinceId) {
            const toCoords = ctCoords.get(army.targetProvinceId);
            if (toCoords) {
              wx = wx + (toCoords[0] - wx) * army.marchProgress;
              wy = wy + (toCoords[1] - wy) * army.marchProgress;
            }
          }

          const stackKey = army.targetProvinceId ? army.id : `${army.countryId}|${army.provinceId}`;
          const stackIdx = stackCountByProv.get(stackKey) ?? 0;
          stackCountByProv.set(stackKey, stackIdx + 1);
          const offsetX = stackIdx === 0 ? 0 : (stackIdx % 2 === 1 ? 1 : -1) * Math.ceil(stackIdx / 2) * 20;
          const offsetY = stackIdx === 0 ? 0 : -stackIdx * 6;

          const sx = toScreenX(wx) + offsetX;
          const sy = toScreenY(wy) + offsetY;
          if (sx < -50 || sx > vp.width + 50 || sy < -50 || sy > vp.height + 50) continue;

          const country = cById.get(army.countryId);
          const isSelected = selArmyId === army.id;
          const isHostile = relMap[army.countryId]?.status === 'war';
          const isRevealed = isPlayerArmy || revealedSet.has(army.id);
          const echelonSymbol = ECHELON_META[army.echelon ?? 'division']?.symbol ?? 'XX';

          const badgeW = 60;
          const badgeH = 19;
          const bx = Math.round(sx - badgeW * 0.5);
          const by = Math.round(sy - 3);

          drawArmyMedallion(
            ctx,
            sx,
            by + 1,
            army.unitType,
            isRevealed ? echelonSymbol : '?',
            army.order ?? 'idle',
            isSelected,
            isPlayerArmy,
            isHostile
          );

          ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
          drawRoundedRectPath(ctx, bx + 1, by + 2, badgeW, badgeH, 3);
          ctx.fill();

          ctx.fillStyle = '#0b111e';
          drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 3);
          ctx.fill();

          const flagW = 24;
          const flagH = 15;
          const flagImg = country ? flagImagesRef.current.get(country.iso2) : undefined;
          if (flagImg && flagImg.complete && flagImg.naturalWidth > 0) {
            ctx.drawImage(flagImg, bx + 2, by + 2, flagW, flagH);
          } else {
            ctx.fillStyle = country?.color ?? '#38bdf8';
            ctx.fillRect(bx + 2, by + 2, flagW, flagH);
          }

          const strGrad = ctx.createLinearGradient(0, by + 2, 0, by + 17);
          if (isPlayerArmy) {
            strGrad.addColorStop(0, '#0284c7');
            strGrad.addColorStop(1, '#0369a1');
          } else if (isHostile) {
            strGrad.addColorStop(0, '#dc2626');
            strGrad.addColorStop(1, '#991b1b');
          } else {
            strGrad.addColorStop(0, '#334155');
            strGrad.addColorStop(1, '#1e293b');
          }
          ctx.fillStyle = strGrad;
          ctx.fillRect(bx + 27, by + 2, 31, 15);

          ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = isSelected ? 1.8 : 1.1;
          drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 3);
          ctx.stroke();

          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isRevealed ? '#f8fafc' : '#94a3b8';
          const badgeText = isRevealed
            ? formatPersonnel(army.personnel ?? army.strength * 1000)
            : '?';
          ctx.fillText(badgeText, bx + 42.5, by + 10);

          hitArmies.push({
            army,
            x: bx - 5,
            y: by - 28,
            w: badgeW + 10,
            h: badgeH + 32,
          });
        }
        renderedArmiesRef.current = hitArmies;

        // 9. ACTIVE OPERATION RADAR PULSES
        let hasActivePulse = false;
        for (const pulse of pulseList) {
          const age = now - pulse.createdAt;
          if (age < 0 || age > pulse.durationMs) continue;
          hasActivePulse = true;
          const t = age / pulse.durationMs;
          const [wx, wy] = lonLatToWorld(pulse.lon, pulse.lat);
          const sx = toScreenX(wx);
          const sy = toScreenY(wy);
          ctx.beginPath();
          ctx.arc(sx, sy, 8 + t * 44, 0, Math.PI * 2);
          ctx.strokeStyle = pulse.color;
          ctx.globalAlpha = 1 - t;
          ctx.lineWidth = 2.2 * (1 - t * 0.6);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        const roundedZoom = Math.round(cam.zoom * 100) / 100;
        if (
          notifyZoom &&
          (Math.abs(lastZoomReportRef.current.zoom - roundedZoom) >= 0.05 ||
            lastZoomReportRef.current.count !== visibleAdmin1.length)
        ) {
          lastZoomReportRef.current = { zoom: roundedZoom, count: visibleAdmin1.length };
          notifyZoom(roundedZoom, visibleAdmin1.length || visibleCities.length);
        }

        if (needsMoreFrames || hasActivePulse) {
          rafIdRef.current = window.requestAnimationFrame(renderFrame);
        }
      };

      const scheduleRender = () => {
        if (rafIdRef.current === null) {
          lastFrameTimeRef.current = 0;
          rafIdRef.current = window.requestAnimationFrame(renderFrame);
        }
      };

      scheduleRenderRef.current = scheduleRender;
      scheduleRender();

      const onResize = () => scheduleRender();
      window.addEventListener('resize', onResize);
      return () => {
        window.removeEventListener('resize', onResize);
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
      };
    }, []);

    useEffect(() => {
      scheduleRenderRef.current();
    }, [
      countries,
      cities,
      armies,
      battlePlans,
      battlePlanDrawMode,
      revealedEnemyArmyIds,
      relations,
      selectedTarget,
      selectedArmyId,
      layerMode,
      pulses,
    ]);

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.24 : 0.8;
      applyZoomAtPoint(factor, sx, sy);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      activePointersRef.current.set(e.pointerId, { x, y });

      if (activePointersRef.current.size === 1) {
        dragRef.current = {
          active: true,
          moved: false,
          startX: x,
          startY: y,
          lastX: x,
          lastY: y,
        };
        pinchRef.current = null;
      } else if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchRef.current = {
          initialDist: Math.max(10, dist),
          initialZoom: targetCameraRef.current.zoom,
        };
        dragRef.current.active = false;
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!activePointersRef.current.has(e.pointerId)) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      activePointersRef.current.set(e.pointerId, { x, y });

      const vp = viewportRef.current;

      if (activePointersRef.current.size === 2 && pinchRef.current) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const desiredZoom = pinchRef.current.initialZoom * (dist / pinchRef.current.initialDist);
        const factor = desiredZoom / targetCameraRef.current.zoom;
        applyZoomAtPoint(factor, midX, midY);
        return;
      }

      if (dragRef.current.active) {
        const dx = x - dragRef.current.lastX;
        const dy = y - dragRef.current.lastY;
        dragRef.current.lastX = x;
        dragRef.current.lastY = y;

        if (Math.hypot(x - dragRef.current.startX, y - dragRef.current.startY) > 6) {
          dragRef.current.moved = true;
        }

        const baseScale = Math.max(vp.width / WORLD_WIDTH, vp.height / WORLD_HEIGHT);
        const scale = baseScale * targetCameraRef.current.zoom;

        targetCameraRef.current = clampCamera(
          {
            x: targetCameraRef.current.x - dx / scale,
            y: targetCameraRef.current.y - dy / scale,
            zoom: targetCameraRef.current.zoom,
          },
          vp
        );
        scheduleRenderRef.current();
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const wasClick = dragRef.current.active && !dragRef.current.moved;
      activePointersRef.current.delete(e.pointerId);

      if (activePointersRef.current.size < 2) {
        pinchRef.current = null;
      }
      if (activePointersRef.current.size === 0) {
        dragRef.current.active = false;
      }

      if (!wasClick) return;

      const cam = cameraRef.current;
      const vp = viewportRef.current;
      const [wx, wy] = screenToWorld(x, y, cam, vp);

      // 0. HOI4 Battle Plan Drawing Mode intercepts clicks to paint Frontline or Offensive Targets
      if (battlePlanDrawMode) {
        const hitAdmin1 = pickAdmin1Province(wx, wy, admin1Ref.current, admin1IndexRef.current);
        if (hitAdmin1 && onBattlePlanAdmin1Click) {
          onBattlePlanAdmin1Click(hitAdmin1);
          return;
        }
        const hitShape = pickWorldCountryShape(wx, wy, worldShapes);
        if (hitShape && onBattlePlanProvinceClick) {
          const playable = countryByIso.get(hitShape.isoNumeric);
          if (playable && cityById.has(playable.capitalId)) {
            onBattlePlanProvinceClick(playable.capitalId);
            return;
          }
        }
        return;
      }

      // 1. On-map army counter clicks
      for (let i = renderedArmiesRef.current.length - 1; i >= 0; i--) {
        const box = renderedArmiesRef.current[i];
        if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
          if (box.army.countryId === playerCountryId) {
            onSelectArmy(selectedArmyId === box.army.id ? null : box.army.id);
            onSelectTarget({ type: 'city', id: box.army.provinceId });
            return;
          } else if (selectedArmyId) {
            onOrderArmyMove(selectedArmyId, box.army.provinceId);
            return;
          } else {
            onSelectTarget({ type: 'city', id: box.army.provinceId });
            return;
          }
        }
      }

      // 2. O(1)-cell spatial-indexed hit-test across ALL 4,438 global Natural Earth Admin-1 provinces!
      const hitAdmin1 = pickAdmin1Province(wx, wy, admin1Ref.current, admin1IndexRef.current);
      if (hitAdmin1) {
        onSelectAdmin1Province(hitAdmin1, Boolean(selectedArmyId));
        return;
      }

      // 3. Fallback: pick world country shape & select capital if playable
      const hitShape = pickWorldCountryShape(wx, wy, worldShapes);
      if (hitShape) {
        const playable = countryByIso.get(hitShape.isoNumeric);
        if (playable) {
          if (selectedArmyId && cityById.has(playable.capitalId)) {
            onOrderArmyMove(selectedArmyId, playable.capitalId);
            return;
          }
          if (cityById.has(playable.capitalId)) {
            onSelectTarget({ type: 'city', id: playable.capitalId });
          } else {
            onSelectTarget({ type: 'country', id: playable.id });
          }
          return;
        }
      }

      if (selectedArmyId) {
        onSelectArmy(null);
      } else {
        onSelectTarget(null);
      }
    };

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden touch-none select-none bg-[#091426]"
      >
        <canvas
          ref={canvasRef}
          data-testid="world-map-canvas"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Küresel Eyalet ve Şehir Bazlı 2D Siyasi Dünya Haritası"
          className={`block h-full w-full ${
            battlePlanDrawMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      </div>
    );
  }
);

WorldMapCanvasInner.displayName = 'WorldMapCanvas';
export const WorldMapCanvas = React.memo(WorldMapCanvasInner);
