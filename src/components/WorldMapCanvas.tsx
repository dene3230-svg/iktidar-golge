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
import { createFallbackCountry } from '../game/gameClock';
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
  formatGrowthBadge,
  formatMapPopulationBadge,
  getCountryMetricsByIso,
  getDiplomaticRelation,
  resolveMapModeFill,
  type MapModeColorContext,
} from '../game/mapModes';
import {
  getWorldCountryShapes,
  pickWorldCountryShape,
  type WorldCountryShape,
} from '../game/worldGeometry';
import type {
  CityData,
  CountryData,
  MapModeId,
  MapViewportRect,
  SelectedMapEntity,
} from '../types/game';

export interface WorldMapHandle {
  zoomBy: (factor: number) => void;
  focusLonLat: (lon: number, lat: number, targetZoom?: number, instant?: boolean) => void;
  focusWorldPoint: (wx: number, wy: number, instant?: boolean) => void;
  resetView: () => void;
  requestRedraw: () => void;
}

interface WorldMapCanvasProps {
  countries: CountryData[];
  cities: CityData[];
  playerCountryId: string | null;
  playerCountryIsoNumeric: string | null;
  playerFactoryTotal: number;
  selectedCountryId: string | null;
  selectedCountryIsoNumeric: string | null;
  selectedProvinceId: string | null;
  mapMode: MapModeId;
  diplomacyFocusIsoNumeric: string;
  onSelectEntity: (entity: SelectedMapEntity | null) => void;
  onZoomChange?: (zoom: number) => void;
  onViewportChange?: (rect: MapViewportRect) => void;
}

interface ScreenRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const MAX_RENDERED_PROVINCE_LABELS = 72;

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

function rectsOverlap(a: ScreenRect, b: ScreenRect): boolean {
  return !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);
}

function worldToLonLat(wx: number, wy: number): [number, number] {
  const lon = (wx / WORLD_WIDTH) * 360 - 180;
  const lat = 78 - (wy / WORLD_HEIGHT) * (78 - -56);
  return [Number(lon.toFixed(2)), Number(lat.toFixed(2))];
}

function formatTurkishTitleCase(upperName: string): string {
  if (upperName === 'A.B.D.') return 'ABD';
  return upperName
    .split(/\s+/)
    .map((word) => {
      if (!word) return '';
      const first = word.charAt(0).toLocaleUpperCase('tr-TR');
      const rest = word.slice(1).toLocaleLowerCase('tr-TR');
      return first + rest;
    })
    .join(' ');
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawMiniFactoryIcon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // Crisp 9x9 minimalist industrial factory silhouette (sawtooth roof + chimney)
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y + 3.5);
  ctx.lineTo(x + 3, y + 5.2);
  ctx.lineTo(x + 3, y + 3.5);
  ctx.lineTo(x + 6, y + 5.2);
  ctx.lineTo(x + 6, y + 1);
  ctx.lineTo(x + 8.5, y + 1);
  ctx.lineTo(x + 8.5, y + 8);
  ctx.closePath();
  ctx.fill();
}

const WorldMapCanvasInner = forwardRef<WorldMapHandle, WorldMapCanvasProps>(
  (
    {
      countries,
      cities,
      playerCountryId,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      selectedCountryId,
      selectedCountryIsoNumeric,
      selectedProvinceId,
      mapMode,
      diplomacyFocusIsoNumeric,
      onSelectEntity,
      onZoomChange,
      onViewportChange,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const hoverTooltipRef = useRef<HTMLDivElement | null>(null);
    const hoverDotRef = useRef<HTMLSpanElement | null>(null);
    const hoverNameRef = useRef<HTMLSpanElement | null>(null);
    const hoverStatusRef = useRef<HTMLSpanElement | null>(null);
    const lastHoverIsoRef = useRef<string | null>(null);

    const admin1Ref = useRef<Admin1ProvinceShape[]>(getCachedAdmin1Provinces() ?? []);
    const admin1IndexRef = useRef<Admin1SpatialIndex | null>(getCachedAdmin1SpatialIndex());
    const frustumScratchRef = useRef<Admin1ProvinceShape[]>([]);
    const oceanGradCacheRef = useRef<{ w: number; h: number; grad: CanvasGradient } | null>(null);
    const iso3ToIsoNumCacheRef = useRef<Map<string, string>>(new Map());

    // Precompute Natural Earth 50m country shapes and cached Path2D once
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

    const shapeByIsoNumeric = useMemo(() => {
      const map = new Map<string, WorldCountryShape>();
      for (const s of worldShapes) map.set(s.isoNumeric, s);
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

    const cityByCountryAndName = useMemo(() => {
      const map = new Map<string, CityData>();
      for (const c of cities) {
        map.set(`${c.countryId}|${normalizeAdmin1NameKey(c.name)}`, c);
      }
      return map;
    }, [cities]);

    const baseLayerRef = useRef<{ canvas: HTMLCanvasElement; key: string } | null>(null);

    const [initX, initY] = lonLatToWorld(32, 36);
    const cameraRef = useRef<MapCamera>({ x: initX, y: initY, zoom: 1.55 });
    const targetCameraRef = useRef<MapCamera>({ x: initX, y: initY, zoom: 1.55 });
    const viewportRef = useRef({ width: 1280, height: 720 });
    const lastZoomReportRef = useRef(0);
    const lastVpSentRef = useRef<{
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
      zoom: number;
    } | null>(null);
    const rafIdRef = useRef<number | null>(null);
    const lastFrameTimeRef = useRef<number>(0);

    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const dragRef = useRef({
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
      playerCountryId,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      selectedCountryId,
      selectedCountryIsoNumeric,
      selectedProvinceId,
      mapMode,
      diplomacyFocusIsoNumeric,
      worldShapes,
      shapePaths,
      shapeByIsoNumeric,
      countryById,
      countryByIso,
      cityByCountryAndName,
      onSelectEntity,
      onZoomChange,
      onViewportChange,
    });
    propsRef.current = {
      countries,
      cities,
      playerCountryId,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      selectedCountryId,
      selectedCountryIsoNumeric,
      selectedProvinceId,
      mapMode,
      diplomacyFocusIsoNumeric,
      worldShapes,
      shapePaths,
      shapeByIsoNumeric,
      countryById,
      countryByIso,
      cityByCountryAndName,
      onSelectEntity,
      onZoomChange,
      onViewportChange,
    };

    const scheduleRenderRef = useRef<() => void>(() => {});

    const hideHoverTooltip = useCallback(() => {
      lastHoverIsoRef.current = null;
      const el = hoverTooltipRef.current;
      if (el) {
        el.style.opacity = '0';
      }
    }, []);

    // Hide diplomacy hover tooltip immediately whenever leaving diplomacy mode
    useEffect(() => {
      if (mapMode !== 'diplomacy') {
        hideHoverTooltip();
      }
    }, [mapMode, hideHoverTooltip]);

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
              zoom: targetZoom ?? Math.max(targetCameraRef.current.zoom, 3.2),
            },
            vp
          );
          targetCameraRef.current = clamped;
          if (instant) {
            cameraRef.current = { ...clamped };
          }
          scheduleRenderRef.current();
        },
        focusWorldPoint: (wx: number, wy: number, instant = false) => {
          const vp = viewportRef.current;
          const clamped = clampCamera(
            {
              x: wx,
              y: wy,
              zoom: targetCameraRef.current.zoom,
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
          const [wx, wy] = lonLatToWorld(32, 36);
          targetCameraRef.current = clampCamera(
            { x: wx, y: wy, zoom: 1.55 },
            viewportRef.current
          );
          scheduleRenderRef.current();
        },
        requestRedraw: () => {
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
          Math.abs(tgt.x - cam.x) < 0.25 &&
          Math.abs(tgt.y - cam.y) < 0.25 &&
          Math.abs(tgt.zoom - cam.zoom) < 0.008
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
          playerCountryId: pId,
          playerCountryIsoNumeric: pIsoNum,
          playerFactoryTotal: pFactoryTotal,
          selectedCountryIsoNumeric: selIsoNum,
          selectedProvinceId: selProvId,
          mapMode: activeMode,
          diplomacyFocusIsoNumeric: dipFocusIso,
          worldShapes: shapes,
          shapePaths: sPaths,
          countryById: cById,
          countryByIso: cByIso,
          cityByCountryAndName: ctByName,
          onZoomChange: notifyZoom,
          onViewportChange: notifyViewport,
        } = propsRef.current;

        const modeCtx: MapModeColorContext = {
          mode: activeMode,
          focusIsoNumeric: dipFocusIso,
          playerFactoryOverride: pIsoNum
            ? { countryIsoNumeric: pIsoNum, totalFactories: pFactoryTotal }
            : undefined,
        };

        const admin1List = admin1Ref.current;
        const admin1Index = admin1IndexRef.current;

        ctx.save();
        ctx.scale(dpr, dpr);

        // 1. DEEP OCEAN NAVY (#091426) — cached radial gradient per viewport size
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

        const [vpMinX, vpMinY] = screenToWorld(0, 0, cam, vp);
        const [vpMaxX, vpMaxY] = screenToWorld(vp.width, vp.height, cam, vp);
        const [visMinX, visMinY] = screenToWorld(-40, -40, cam, vp);
        const [visMaxX, visMaxY] = screenToWorld(vp.width + 40, vp.height + 40, cam, vp);

        // Notify minimap viewport imperatively (ZERO React re-renders!)
        if (notifyViewport) {
          const prev = lastVpSentRef.current;
          if (
            !prev ||
            Math.abs(prev.minX - vpMinX) > 0.6 ||
            Math.abs(prev.minY - vpMinY) > 0.6 ||
            Math.abs(prev.maxX - vpMaxX) > 0.6 ||
            Math.abs(prev.maxY - vpMaxY) > 0.6 ||
            Math.abs(prev.zoom - cam.zoom) > 0.01
          ) {
            const nextRect = {
              minX: vpMinX,
              minY: vpMinY,
              maxX: vpMaxX,
              maxY: vpMaxY,
              zoom: cam.zoom,
            };
            lastVpSentRef.current = nextRect;
            notifyViewport(nextRect);
          }
        }

        // Subtle cartographic graticule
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

        // 2. WORLD COUNTRIES BASE LAYER (GPU-blittable offscreen canvas cached per mode & focus)
        const provOpacity = getProvinceOpacity(cam.zoom);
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

        const baseCacheKey = `${activeMode}|${dipFocusIso}|${pId ?? 'none'}|${pFactoryTotal}|${cByIso.size}`;
        if (!baseLayerRef.current || baseLayerRef.current.key !== baseCacheKey) {
          const off = baseLayerRef.current?.canvas ?? document.createElement('canvas');
          if (off.width !== WORLD_WIDTH || off.height !== WORLD_HEIGHT) {
            off.width = WORLD_WIDTH;
            off.height = WORLD_HEIGHT;
          }
          const octx = off.getContext('2d');
          if (octx) {
            octx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
            octx.lineJoin = 'bevel';
            // Subtle coastal halo
            octx.strokeStyle = 'rgba(2, 6, 16, 0.55)';
            octx.lineWidth = 2.6;
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (path) octx.stroke(path);
            }
            // Country fills according to active map mode
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              octx.fillStyle = resolveMapModeFill(
                shape.isoNumeric,
                shape.baseColor,
                playable,
                modeCtx
              );
              octx.fill(path);
            }
            // Crisp national borders
            octx.lineWidth = 0.85;
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              const isDipFocus = activeMode === 'diplomacy' && shape.isoNumeric === dipFocusIso;
              octx.strokeStyle = isDipFocus
                ? 'rgba(191, 219, 254, 0.95)'
                : playable?.id === pId
                  ? 'rgba(56, 189, 248, 0.8)'
                  : 'rgba(8, 13, 24, 0.76)';
              octx.stroke(path);
            }
          }
          baseLayerRef.current = { canvas: off, key: baseCacheKey };
        }

        ctx.drawImage(baseLayerRef.current.canvas, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // 3A. GLOBAL ADMIN-1 PROVINCES & STATES (Spatial-Grid Viewport Culled)
        const visibleAdmin1: Admin1ProvinceShape[] = [];
        let selectedAdmin1: Admin1ProvinceShape | null = null;
        const iso3Cache = iso3ToIsoNumCacheRef.current;

        if (admin1List.length > 0 && (provOpacity > 0.04 || selProvId !== null)) {
          const provStrokeW = Math.min(0.85, Math.max(0.42, 0.34 * Math.sqrt(cam.zoom))) / scale;
          const provBorderStyle = `rgba(11, 17, 30, ${(0.44 * provOpacity).toFixed(3)})`;
          const minScreenPx = cam.zoom < 3.0 ? 8.0 : 3.2;
          const drawProvinceFill = provOpacity > 0.22;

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
          if (drawProvinceFill && provOpacity < 0.99) {
            ctx.globalAlpha = provOpacity;
          }

          for (let i = 0; i < frustumCandidates.length; i++) {
            const prov = frustumCandidates[i];
            const isSelectedProv = selProvId !== null && prov.id === selProvId;

            const screenW = (prov.bbox.maxX - prov.bbox.minX) * scale;
            const screenH = (prov.bbox.maxY - prov.bbox.minY) * scale;
            if (!isSelectedProv && screenW < minScreenPx && screenH < minScreenPx) {
              continue;
            }

            if (isSelectedProv) {
              selectedAdmin1 = prov;
            }
            if (provOpacity > 0.04) {
              visibleAdmin1.push(prov);
            }

            const path = prov.path2d;
            if (!path) continue;

            if (drawProvinceFill) {
              const ownerCountry = cById.get(prov.countryIso3);
              let rawBaseHex = ownerCountry?.color ?? resolveAdmin1BaseColor(prov.countryIso3);
              if (activeMode !== 'political') {
                let isoNum = ownerCountry?.isoNumeric ?? iso3Cache.get(prov.countryIso3);
                if (!isoNum) {
                  const hit = pickWorldCountryShape(prov.centerX, prov.centerY, shapes);
                  isoNum = hit?.isoNumeric ?? prov.countryIso3;
                  iso3Cache.set(prov.countryIso3, isoNum);
                }
                rawBaseHex = resolveMapModeFill(isoNum, rawBaseHex, ownerCountry, modeCtx);
              }
              ctx.fillStyle = applyProvinceShade(rawBaseHex, prov.shadeOffset);
              ctx.fill(path);
            }

            if (provOpacity > 0.04) {
              ctx.stroke(path);
            }
          }

          ctx.globalAlpha = 1;
        }

        // 3B. CRISP NATIONAL BORDERS OVER ADMIN-1 INTERNAL LINES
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

          if (playerShapePath) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = countryBorderW * 1.45;
            ctx.stroke(playerShapePath);
          }
        }

        // 3C. SELECTED COUNTRY OR PROVINCE HIGHLIGHT
        if (selIsoNum) {
          const selectedCountryPath = sPaths.get(selIsoNum);
          if (selectedCountryPath) {
            ctx.fillStyle =
              activeMode === 'diplomacy'
                ? 'rgba(191, 219, 254, 0.12)'
                : 'rgba(56, 189, 248, 0.14)';
            ctx.fill(selectedCountryPath);
            ctx.strokeStyle = activeMode === 'diplomacy' ? '#93c5fd' : '#38bdf8';
            ctx.lineWidth = Math.min(2.4, Math.max(1.3, 1.15 * Math.sqrt(cam.zoom))) / scale;
            ctx.stroke(selectedCountryPath);
          }
        }

        if (selectedAdmin1?.path2d) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.fill(selectedAdmin1.path2d);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2.0 / scale;
          ctx.stroke(selectedAdmin1.path2d);
        }

        ctx.restore();

        // 4. COUNTRY NAMES + THEMATIC MAP MODE OVERLAYS (Strategic atlas view)
        const countryLabelAlpha = Math.max(0, Math.min(1, 1 - provOpacity * 1.15));
        if (countryLabelAlpha > 0.05) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const placedThematicBadges: ScreenRect[] = [];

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
            const fill = resolveMapModeFill(shape.isoNumeric, shape.baseColor, playable, modeCtx);
            const darkBg = isDarkHex(fill);

            const fontSize = Math.max(8.5, Math.min(19, Math.round(screenRadius * 0.16)));
            const showSubBadge =
              (activeMode === 'population' ||
                activeMode === 'growth' ||
                activeMode === 'industry') &&
              screenRadius >= 34 &&
              sx > 30 &&
              sx < vp.width - 30 &&
              sy > 72 &&
              sy < vp.height - 30;

            const nameOffsetY = showSubBadge ? -5 : 0;

            ctx.save();
            ctx.translate(sx, sy + nameOffsetY);
            ctx.rotate(showSubBadge ? 0 : shape.labelAngle);
            ctx.font = `700 ${fontSize}px "Cinzel", Georgia, serif`;

            if (darkBg) {
              ctx.strokeStyle = `rgba(6, 11, 20, ${(0.76 * countryLabelAlpha).toFixed(2)})`;
              ctx.lineWidth = 2.4;
              ctx.strokeText(shape.turkishName, 0, 0);
              ctx.fillStyle = `rgba(241, 245, 249, ${(0.92 * countryLabelAlpha).toFixed(2)})`;
            } else {
              ctx.strokeStyle = `rgba(248, 250, 252, ${(0.4 * countryLabelAlpha).toFixed(2)})`;
              ctx.lineWidth = 1.6;
              ctx.strokeText(shape.turkishName, 0, 0);
              ctx.fillStyle = `rgba(11, 17, 30, ${(0.9 * countryLabelAlpha).toFixed(2)})`;
            }
            ctx.fillText(shape.turkishName, 0, 0);
            ctx.restore();

            // Crisp thematic data chip directly beneath the country name
            if (showSubBadge) {
              const metrics = getCountryMetricsByIso(
                shape.isoNumeric,
                playable,
                modeCtx.playerFactoryOverride
              );
              const badgeY = sy + Math.max(10, fontSize * 0.72);
              const badgeH = 15;
              let badgeW = 46;
              let badgeText = '';
              let accentText = '#f8fafc';

              if (activeMode === 'population') {
                badgeText = formatMapPopulationBadge(metrics.popMillions);
                badgeW = Math.max(40, badgeText.length * 6.2 + 12);
                accentText = '#fef08a';
              } else if (activeMode === 'growth') {
                badgeText = formatGrowthBadge(metrics.growthPct);
                badgeW = Math.max(44, badgeText.length * 6.2 + 12);
                accentText = metrics.growthPct >= 0.1 ? '#86efac' : '#fca5a5';
              } else {
                badgeText = String(metrics.factories);
                badgeW = Math.max(36, badgeText.length * 6.5 + 22);
                accentText = '#fde68a';
              }

              const badgeRect: ScreenRect = {
                x0: sx - badgeW * 0.5 - 2,
                y0: badgeY - badgeH * 0.5 - 2,
                x1: sx + badgeW * 0.5 + 2,
                y1: badgeY + badgeH * 0.5 + 2,
              };

              let overlaps = false;
              for (let j = 0; j < placedThematicBadges.length; j++) {
                if (rectsOverlap(badgeRect, placedThematicBadges[j])) {
                  overlaps = true;
                  break;
                }
              }

              if (!overlaps) {
                placedThematicBadges.push(badgeRect);
                ctx.save();
                ctx.globalAlpha = countryLabelAlpha * 0.94;
                drawRoundedRectPath(ctx, sx - badgeW * 0.5, badgeY - badgeH * 0.5, badgeW, badgeH, 4);
                ctx.fillStyle = 'rgba(7, 13, 25, 0.82)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
                ctx.lineWidth = 0.9;
                ctx.stroke();

                ctx.font = '700 9.5px "JetBrains Mono", "Manrope", monospace';
                ctx.fillStyle = accentText;
                if (activeMode === 'industry') {
                  drawMiniFactoryIcon(ctx, sx - badgeW * 0.5 + 5, badgeY - 4.5);
                  ctx.textAlign = 'left';
                  ctx.fillText(badgeText, sx - badgeW * 0.5 + 16.5, badgeY + 0.5);
                  ctx.textAlign = 'center';
                } else {
                  ctx.fillText(badgeText, sx, badgeY + 0.5);
                }
                ctx.restore();
              }
            }
          }
        }

        // 5. COLLISION-FREE ADMIN-1 PROVINCE LABELS (LOD-capped for 60 FPS)
        if (provOpacity > 0.16 && visibleAdmin1.length > 0) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const placedLabels: ScreenRect[] = [];
          const baseFontSize = Math.max(9.5, Math.min(12.5, 7.2 + cam.zoom * 0.65));

          if (visibleAdmin1.length > 1) {
            visibleAdmin1.sort((a, b) => b.area - a.area);
          }

          for (let i = 0; i < visibleAdmin1.length; i++) {
            const prov = visibleAdmin1[i];
            const isSel = selectedAdmin1?.id === prov.id;
            if (!isSel && placedLabels.length >= MAX_RENDERED_PROVINCE_LABELS) continue;

            const screenW = (prov.bbox.maxX - prov.bbox.minX) * scale;
            const screenH = (prov.bbox.maxY - prov.bbox.minY) * scale;
            if (!isSel && (screenW < 26 || screenH < 14)) continue;

            const sx = toScreenX(prov.centerX);
            const sy = toScreenY(prov.centerY);
            if (sx < 12 || sx > vp.width - 12 || sy < 68 || sy > vp.height - 16) continue;

            const linkedCity = ctByName.get(prov.normKey);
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

        // 6. CAPITAL MARKERS (Subtle Matte Gold pin at mid/close zoom)
        if (cam.zoom >= 1.9) {
          const visibleCities = getVisibleCitiesForZoom(cityList, cam, vp);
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
        }

        ctx.restore();

        const roundedZoom = Math.round(cam.zoom * 100) / 100;
        if (notifyZoom && Math.abs(lastZoomReportRef.current - roundedZoom) >= 0.08) {
          lastZoomReportRef.current = roundedZoom;
          notifyZoom(roundedZoom);
        }

        if (needsMoreFrames) {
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
      playerCountryId,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      selectedCountryId,
      selectedCountryIsoNumeric,
      selectedProvinceId,
      mapMode,
      diplomacyFocusIsoNumeric,
    ]);

    // Non-passive wheel listener for silky zoom without page scroll
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const onNativeWheel = (e: WheelEvent) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.24 : 0.8;
        applyZoomAtPoint(factor, sx, sy);
      };
      canvas.addEventListener('wheel', onNativeWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', onNativeWheel);
    }, [applyZoomAtPoint]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore when pointerId is synthetic or already inactive
      }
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
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x, y });
      }

      if (activePointersRef.current.size === 2 && pinchRef.current) {
        hideHoverTooltip();
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const desiredZoom = pinchRef.current.initialZoom * (dist / pinchRef.current.initialDist);
        const factor = desiredZoom / Math.max(0.01, targetCameraRef.current.zoom);
        applyZoomAtPoint(factor, midX, midY);
        dragRef.current.moved = true;
        return;
      }

      if (dragRef.current.active) {
        const dx = x - dragRef.current.lastX;
        const dy = y - dragRef.current.lastY;
        if (Math.hypot(x - dragRef.current.startX, y - dragRef.current.startY) > 6) {
          dragRef.current.moved = true;
          hideHoverTooltip();
        }
        dragRef.current.lastX = x;
        dragRef.current.lastY = y;

        const vp = viewportRef.current;
        const cur = targetCameraRef.current;
        const baseScale = Math.max(vp.width / WORLD_WIDTH, vp.height / WORLD_HEIGHT);
        const scale = baseScale * cur.zoom;
        targetCameraRef.current = clampCamera(
          {
            x: cur.x - dx / scale,
            y: cur.y - dy / scale,
            zoom: cur.zoom,
          },
          vp
        );
        scheduleRenderRef.current();
        return;
      }

      // Zero-lag Diplomacy hover tooltip (pure DOM ref mutation, 0 React re-renders!)
      const {
        mapMode: activeMode,
        diplomacyFocusIsoNumeric: dipFocusIso,
        worldShapes: shapes,
        countryByIso: cByIso,
      } = propsRef.current;

      if (activeMode !== 'diplomacy') return;

      const tooltipEl = hoverTooltipRef.current;
      if (!tooltipEl) return;

      const [wx, wy] = screenToWorld(x, y, cameraRef.current, viewportRef.current);
      const hitShape = pickWorldCountryShape(wx, wy, shapes);
      if (!hitShape) {
        hideHoverTooltip();
        return;
      }

      const clampedX = Math.min(Math.max(12, x + 16), Math.max(12, rect.width - 230));
      const clampedY = Math.min(Math.max(66, y - 34), Math.max(66, rect.height - 44));
      tooltipEl.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0)`;
      tooltipEl.style.opacity = '1';

      const cacheKey = `${dipFocusIso}|${hitShape.isoNumeric}`;
      if (lastHoverIsoRef.current !== cacheKey) {
        lastHoverIsoRef.current = cacheKey;
        const playable = cByIso.get(hitShape.isoNumeric);
        const displayName = playable?.name ?? formatTurkishTitleCase(hitShape.turkishName);
        const rel = getDiplomaticRelation(dipFocusIso, hitShape.isoNumeric);

        if (hoverDotRef.current) {
          hoverDotRef.current.style.backgroundColor = rel.color;
        }
        if (hoverNameRef.current) {
          hoverNameRef.current.textContent = displayName;
        }
        if (hoverStatusRef.current) {
          hoverStatusRef.current.textContent = rel.isFocus
            ? 'Seçili Ülke'
            : `${rel.score >= 0 ? '+' : ''}${rel.score} ${rel.statusLabel}`;
          hoverStatusRef.current.style.color = rel.isFocus
            ? '#93c5fd'
            : rel.score >= 50
              ? '#86efac'
              : rel.score >= 10
                ? '#5eead4'
                : rel.score >= -10
                  ? '#cbd5e1'
                  : '#fca5a5';
        }
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const wasClick = dragRef.current.active && !dragRef.current.moved;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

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
      const [wx, wy] = screenToWorld(clickX, clickY, cam, vp);
      const {
        worldShapes: shapes,
        countryById: cById,
        countryByIso: cByIso,
        onSelectEntity: emitSelect,
      } = propsRef.current;

      const provOpacity = getProvinceOpacity(cam.zoom);
      const admin1List = admin1Ref.current;
      const admin1Index = admin1IndexRef.current;

      // 1. If zoomed into province level, pick Admin-1 province first
      if (provOpacity > 0.1 && admin1List.length > 0) {
        const hitProv = pickAdmin1Province(wx, wy, admin1List, admin1Index);
        if (hitProv) {
          const hitShape = pickWorldCountryShape(wx, wy, shapes);
          const matchedCountry =
            cById.get(hitProv.countryIso3) ??
            (hitShape ? cByIso.get(hitShape.isoNumeric) : undefined) ??
            createFallbackCountry({
              id: hitProv.countryIso3,
              iso2: hitProv.countryIso2,
              isoNumeric: hitShape?.isoNumeric ?? hitProv.countryIso3,
              name: hitProv.countryName,
              color: hitShape?.baseColor ?? resolveAdmin1BaseColor(hitProv.countryIso3),
              lon: hitProv.lon,
              lat: hitProv.lat,
            });

          emitSelect({
            country: matchedCountry,
            province: {
              id: hitProv.id,
              name: hitProv.name,
              countryIso3: hitProv.countryIso3,
              lon: hitProv.lon,
              lat: hitProv.lat,
            },
          });
          return;
        }
      }

      // 2. Otherwise pick World Country Shape
      const hitShape = pickWorldCountryShape(wx, wy, shapes);
      if (hitShape) {
        const playable = cByIso.get(hitShape.isoNumeric);
        if (playable) {
          emitSelect({ country: playable, province: null });
          return;
        }
        const [lon, lat] = worldToLonLat(hitShape.labelX, hitShape.labelY);
        const fallback = createFallbackCountry({
          id: `ISO_${hitShape.isoNumeric}`,
          iso2: '',
          isoNumeric: hitShape.isoNumeric,
          name: formatTurkishTitleCase(hitShape.turkishName),
          color: hitShape.baseColor,
          lon,
          lat,
        });
        emitSelect({ country: fallback, province: null });
        return;
      }

      // 3. Ocean click clears selection
      emitSelect(null);
    };

    const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size < 2) pinchRef.current = null;
      if (activePointersRef.current.size === 0) dragRef.current.active = false;
      hideHoverTooltip();
    };

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden bg-[#091426]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={hideHoverTooltip}
          className="block h-full w-full cursor-grab touch-none active:cursor-grabbing"
          aria-label="İnteraktif Dünya Haritası"
        />

        {/* Zero-lag Diplomacy hover tooltip (updated imperatively via refs) */}
        <div
          ref={hoverTooltipRef}
          data-testid="diplomacy-hover-tooltip"
          className="pointer-events-none fixed top-0 left-0 z-30 flex items-center gap-2 rounded-lg border border-slate-400/25 bg-[#08101f]/92 px-2.5 py-1.5 text-xs shadow-xl backdrop-blur-md transition-opacity duration-75"
          style={{ opacity: 0 }}
        >
          <span
            ref={hoverDotRef}
            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/30"
          />
          <span ref={hoverNameRef} className="font-semibold text-slate-100" />
          <span className="text-slate-500">·</span>
          <span ref={hoverStatusRef} className="font-mono-num font-semibold" />
        </div>
      </div>
    );
  }
);

WorldMapCanvasInner.displayName = 'WorldMapCanvas';

export const WorldMapCanvas = React.memo(WorldMapCanvasInner);
