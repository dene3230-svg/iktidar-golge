import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Factory,
  Globe2,
  Handshake,
  Map as MapIcon,
  Minus,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/mapEngine';
import {
  getMapModeMeta,
  MAP_MODES,
  resolveMapModeFill,
  type MapModeColorContext,
} from '../game/mapModes';
import { getWorldCountryShapes } from '../game/worldGeometry';
import type { CountryData, MapModeId, MapViewportRect } from '../types/game';

export interface MinimapHandle {
  updateViewport: (rect: MapViewportRect) => void;
}

interface MinimapPanelProps {
  countries: CountryData[];
  mapMode: MapModeId;
  onChangeMapMode: (mode: MapModeId) => void;
  diplomacyFocusIsoNumeric: string;
  diplomacyFocusName: string;
  playerCountryIsoNumeric: string | null;
  playerFactoryTotal: number;
  onNavigateWorld: (wx: number, wy: number) => void;
}

const MINIMAP_W = 286;
const MINIMAP_H = 134;

function getModeIcon(mode: MapModeId, active: boolean): React.ReactNode {
  const cls = `h-3.5 w-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-400'}`;
  switch (mode) {
    case 'political':
      return <Globe2 className={cls} />;
    case 'diplomacy':
      return <Handshake className={cls} />;
    case 'population':
      return <Users className={cls} />;
    case 'growth':
      return <TrendingUp className={cls} />;
    case 'industry':
      return <Factory className={cls} />;
  }
}

const MinimapPanelInner = forwardRef<MinimapHandle, MinimapPanelProps>(
  (
    {
      countries,
      mapMode,
      onChangeMapMode,
      diplomacyFocusIsoNumeric,
      diplomacyFocusName,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      onNavigateWorld,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(true);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const baseBitmapRef = useRef<HTMLCanvasElement | null>(null);
    const lastViewportRef = useRef<MapViewportRect | null>(null);
    const isDraggingRef = useRef(false);

    const worldShapes = useMemo(() => getWorldCountryShapes(), []);

    // Lightweight simplified Path2D geometry for the 286x134 minimap (every Nth vertex for ultra-fast redraw)
    const minimapPaths = useMemo(() => {
      const map = new Map<string, Path2D>();
      if (typeof Path2D === 'undefined') return map;
      const sx = MINIMAP_W / WORLD_WIDTH;
      const sy = MINIMAP_H / WORLD_HEIGHT;

      for (const shape of worldShapes) {
        const path = new Path2D();
        for (const ring of shape.rings) {
          if (ring.length < 3) continue;
          const step = ring.length > 60 ? 3 : ring.length > 24 ? 2 : 1;
          path.moveTo(ring[0][0] * sx, ring[0][1] * sy);
          for (let i = step; i < ring.length; i += step) {
            path.lineTo(ring[i][0] * sx, ring[i][1] * sy);
          }
          path.closePath();
        }
        map.set(shape.isoNumeric, path);
      }
      return map;
    }, [worldShapes]);

    const countryByIso = useMemo(() => {
      const map = new Map<string, CountryData>();
      for (const c of countries) map.set(c.isoNumeric, c);
      return map;
    }, [countries]);

    // Composite cached minimap bitmap + crisp white/turquoise viewport rectangle
    const drawOverlay = useCallback(() => {
      const canvas = canvasRef.current;
      const base = baseBitmapRef.current;
      if (!canvas || !base) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(MINIMAP_W * dpr);
      const targetH = Math.floor(MINIMAP_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, MINIMAP_W, MINIMAP_H);
      ctx.drawImage(base, 0, 0, MINIMAP_W, MINIMAP_H);

      const vp = lastViewportRef.current;
      if (vp) {
        const sx = MINIMAP_W / WORLD_WIDTH;
        const sy = MINIMAP_H / WORLD_HEIGHT;
        const x0 = Math.max(0.5, Math.min(MINIMAP_W - 6, vp.minX * sx));
        const y0 = Math.max(0.5, Math.min(MINIMAP_H - 6, vp.minY * sy));
        const x1 = Math.max(x0 + 6, Math.min(MINIMAP_W - 0.5, vp.maxX * sx));
        const y1 = Math.max(y0 + 6, Math.min(MINIMAP_H - 0.5, vp.maxY * sy));
        const w = x1 - x0;
        const h = y1 - y0;

        // Subtle cyan interior tint
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(x0, y0, w, h);

        // Outer turquoise glow frame
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(x0, y0, w, h);

        // Inner crisp white hairline
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.96)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));
      }

      ctx.restore();
    }, []);

    // Rebuild cached low-poly world bitmap whenever map mode or data changes
    useEffect(() => {
      if (!isOpen) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const off = baseBitmapRef.current ?? document.createElement('canvas');
      off.width = Math.floor(MINIMAP_W * dpr);
      off.height = Math.floor(MINIMAP_H * dpr);

      const octx = off.getContext('2d');
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Deep ocean backdrop
        const bgGrad = octx.createLinearGradient(0, 0, 0, MINIMAP_H);
        bgGrad.addColorStop(0, '#091529');
        bgGrad.addColorStop(1, '#060e1d');
        octx.fillStyle = bgGrad;
        octx.fillRect(0, 0, MINIMAP_W, MINIMAP_H);

        // Subtle equator & latitude lines
        octx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        octx.lineWidth = 0.7;
        octx.beginPath();
        octx.moveTo(0, MINIMAP_H * 0.56);
        octx.lineTo(MINIMAP_W, MINIMAP_H * 0.56);
        octx.moveTo(MINIMAP_W * 0.5, 0);
        octx.lineTo(MINIMAP_W * 0.5, MINIMAP_H);
        octx.stroke();

        const modeCtx: MapModeColorContext = {
          mode: mapMode,
          focusIsoNumeric: diplomacyFocusIsoNumeric,
          playerFactoryOverride: playerCountryIsoNumeric
            ? { countryIsoNumeric: playerCountryIsoNumeric, totalFactories: playerFactoryTotal }
            : undefined,
        };

        octx.lineWidth = 0.4;
        octx.strokeStyle = 'rgba(6, 12, 24, 0.72)';

        for (const shape of worldShapes) {
          const path = minimapPaths.get(shape.isoNumeric);
          if (!path) continue;
          const playable = countryByIso.get(shape.isoNumeric);
          octx.fillStyle = resolveMapModeFill(shape.isoNumeric, shape.baseColor, playable, modeCtx);
          octx.fill(path);
          octx.stroke(path);
        }
      }

      baseBitmapRef.current = off;
      drawOverlay();
    }, [
      isOpen,
      mapMode,
      diplomacyFocusIsoNumeric,
      playerCountryIsoNumeric,
      playerFactoryTotal,
      worldShapes,
      minimapPaths,
      countryByIso,
      drawOverlay,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        updateViewport: (rect: MapViewportRect) => {
          lastViewportRef.current = rect;
          if (canvasRef.current && baseBitmapRef.current) {
            drawOverlay();
          }
        },
      }),
      [drawOverlay]
    );

    const navigateFromPointer = useCallback(
      (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
        onNavigateWorld(nx * WORLD_WIDTH, ny * WORLD_HEIGHT);
      },
      [onNavigateWorld]
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointers
      }
      isDraggingRef.current = true;
      navigateFromPointer(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDraggingRef.current) return;
      e.stopPropagation();
      navigateFromPointer(e.clientX, e.clientY);
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      isDraggingRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const activeMeta = useMemo(() => getMapModeMeta(mapMode), [mapMode]);

    // Collapsed State: Compact Bottom-Right Capsule Button
    if (!isOpen) {
      return (
        <div className="fixed right-3 bottom-3 z-25">
          <button
            type="button"
            data-testid="minimap-expand-btn"
            onClick={() => setIsOpen(true)}
            aria-label="Harita ve Modlar Panelini Aç"
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-400/25 bg-[#08101f]/85 px-3.5 py-2 text-xs font-semibold text-slate-100 shadow-xl transition-all hover:border-sky-400/55 hover:bg-[#0c1830]/90"
            style={{ backdropFilter: 'blur(12px)' }}
          >
            <MapIcon className="h-4 w-4 text-sky-400" />
            <span>Harita &amp; Modlar</span>
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
              {activeMeta.shortLabel}
            </span>
            <Plus className="h-3.5 w-3.5 text-slate-400" />
          </button>
        </div>
      );
    }

    // Expanded State: Collapsible Glassmorphism Minimap + 5 Mode Buttons + Dynamic Color Legend
    return (
      <section
        data-testid="minimap-panel"
        aria-label="Mini Harita ve Harita Modları"
        className="fixed right-3 bottom-3 z-25 w-[310px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-slate-400/22 bg-[#08101f]/82 shadow-[0_14px_38px_rgba(2,6,23,0.68)]"
        style={{ backdropFilter: 'blur(12px)' }}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-400/15 px-3 py-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <MapIcon className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate text-[11px] font-bold tracking-wide text-slate-100">
              {activeMeta.title}
            </span>
            {mapMode === 'diplomacy' && (
              <span className="truncate text-[10px] font-medium text-sky-300">
                · {diplomacyFocusName}
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="minimap-collapse-btn"
            onClick={() => setIsOpen(false)}
            aria-label="Mini Haritayı Küçült"
            title="Küçült"
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-400/15 bg-slate-900/70 text-slate-300 transition-colors hover:border-sky-400/50 hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 5 One-Tap Map Mode Selectors */}
        <div className="grid grid-cols-5 gap-1 border-b border-slate-400/12 bg-slate-950/35 px-2 py-1.5">
          {MAP_MODES.map((mode) => {
            const active = mode.id === mapMode;
            return (
              <button
                key={mode.id}
                type="button"
                data-map-mode={mode.id}
                aria-pressed={active}
                onClick={() => onChangeMapMode(mode.id)}
                title={mode.title}
                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1.5 transition-all ${
                  active
                    ? 'border-sky-400/75 bg-sky-500/20 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                    : 'border-transparent bg-slate-900/45 text-slate-400 hover:border-slate-500/35 hover:bg-slate-800/65 hover:text-slate-100'
                }`}
              >
                {getModeIcon(mode.id, active)}
                <span className="text-[9.5px] leading-tight font-semibold tracking-tight">
                  {mode.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Low-Poly World Minimap Canvas */}
        <div className="px-3 pt-2.5 pb-2">
          <div className="relative overflow-hidden rounded-lg border border-slate-400/20 bg-[#060e1d]">
            <canvas
              ref={canvasRef}
              data-testid="minimap-canvas"
              width={MINIMAP_W}
              height={MINIMAP_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="block h-[134px] w-full cursor-crosshair touch-none"
              aria-label="Dünya Mini Haritası — odaklanmak için tıklayın"
            />
          </div>
        </div>

        {/* Dynamic Color Legend */}
        <div
          data-testid="minimap-legend"
          className="border-t border-slate-400/12 bg-slate-950/40 px-3 py-2"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {activeMeta.legend.map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px] ring-1 ring-white/20"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[10px] leading-tight font-medium text-slate-300">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }
);

MinimapPanelInner.displayName = 'MinimapPanel';

export const MinimapPanel = React.memo(MinimapPanelInner);
