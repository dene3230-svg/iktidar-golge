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
import type { DiplomacyStore } from '../game/diplomacyStore';
import {
  evaluateMapBuildEligibility,
  getAdmin1ConstructionProfile,
  getCountrySupplyEndowments,
  type MapBuildToolId,
} from '../game/economyData';
import type { EconomyStore } from '../game/economyStore';
import { createFallbackCountry } from '../game/gameClock';
import {
  computeBrigadeStats,
  FORCE_BRANCH_BY_ID,
  type ActiveBattle,
  type BrigadeEntity,
  type EnemyNavalFleet,
  type ForceBranchId,
} from '../game/militaryData';
import type { MilitaryStore } from '../game/militaryStore';
import {
  findNearestSeaZone,
  isWaterLonLat,
  SEA_ZONES,
} from '../game/seaZones';
import { resolveCountryByMapShape } from '../game/worldCountryCatalog';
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
  playerCountry?: CountryData | null;
  economyStore?: EconomyStore;
  militaryStore?: MilitaryStore;
  diplomacyStore?: DiplomacyStore;
  selectedBrigadeId?: string | null;
  brigadeOrderMode?: 'smart_move' | 'move' | 'attack' | 'air_patrol' | 'air_strike' | null;
  onSelectBrigade?: (brigadeId: string | null) => void;
  onDoubleClickBrigade?: (brigadeId: string) => void;
  onBrigadeMapTarget?: (target: {
    provinceId?: string;
    provinceName: string;
    countryIso3: string;
    lon: number;
    lat: number;
    isWater?: boolean;
    seaZoneId?: string;
  }) => void;
  constructionModeTool?: MapBuildToolId | null;
  onConstructionProvinceClick?: (province: {
    id: string;
    name: string;
    countryIso3: string;
    lon: number;
    lat: number;
  }) => void;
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

function drawConstructionCraneBadge(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  pct: number
): void {
  const radius = 14;
  ctx.save();

  // Dark circular glass backdrop
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.92)';
  ctx.fill();

  // Background track ring
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Live circular progress arc
  const startAngle = -Math.PI * 0.5;
  const endAngle = startAngle + (Math.max(4, Math.min(100, pct)) / 100) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(sx, sy, radius, startAngle, endAngle);
  ctx.strokeStyle = pct >= 75 ? '#34d399' : '#fbbf24';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Minimalist construction tower crane icon inside circle
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Base + vertical mast
  ctx.moveTo(sx - 5.5, sy + 6);
  ctx.lineTo(sx + 2.5, sy + 6);
  ctx.moveTo(sx - 2, sy + 6);
  ctx.lineTo(sx - 2, sy - 6);
  // Horizontal jib arm + diagonal counter-cable
  ctx.moveTo(sx - 5.5, sy - 3.5);
  ctx.lineTo(sx + 6.5, sy - 3.5);
  ctx.moveTo(sx - 2, sy - 6);
  ctx.lineTo(sx + 5, sy - 3.5);
  // Hanging hook cable
  ctx.moveTo(sx + 4.5, sy - 3.5);
  ctx.lineTo(sx + 4.5, sy + 1.5);
  ctx.stroke();

  // Small hook dot
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(sx + 4.5, sy + 2.3, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Compact % pill below crane ring
  const pctText = `%${Math.round(pct)}`;
  const pillW = 30;
  const pillH = 13;
  drawRoundedRectPath(ctx, sx - pillW * 0.5, sy + radius + 2, pillW, pillH, 4);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.font = '700 9px "JetBrains Mono", "Manrope", monospace';
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pctText, sx, sy + radius + 8.8);

  ctx.restore();
}

const flagImageCache = new Map<string, HTMLImageElement | 'loading' | 'failed'>();

function getCachedFlagImage(
  iso2: string,
  onReady: () => void
): HTMLImageElement | null {
  const key = (iso2 || 'tr').toLowerCase();
  const cached = flagImageCache.get(key);
  if (cached && cached !== 'loading' && cached !== 'failed') {
    return cached;
  }
  if (cached === 'loading' || cached === 'failed' || typeof Image === 'undefined') {
    return null;
  }
  flagImageCache.set(key, 'loading');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    flagImageCache.set(key, img);
    onReady();
  };
  img.onerror = () => {
    flagImageCache.set(key, 'failed');
  };
  img.src = `https://flagcdn.com/w40/${key}.png`;
  return null;
}

function drawCountryFlagRect(
  ctx: CanvasRenderingContext2D,
  iso2: string,
  fallbackColor: string,
  x: number,
  y: number,
  w: number,
  h: number,
  onFlagLoaded: () => void
): void {
  const key = (iso2 || 'tr').toLowerCase();
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 2);
  ctx.clip();

  const img = getCachedFlagImage(key, onFlagLoaded);
  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else if (key === 'tr') {
    // Crisp instant Ay-Yıldız Turkish flag vector before CDN image finishes loading
    ctx.fillStyle = '#e30a17';
    ctx.fillRect(x, y, w, h);
    const cy = y + h * 0.5;
    const outerR = h * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + w * 0.37, cy, outerR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e30a17';
    ctx.beginPath();
    ctx.arc(x + w * 0.425, cy, outerR * 0.8, 0, Math.PI * 2);
    ctx.fill();
    // 5-point star approximation
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + w * 0.61, cy, h * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = fallbackColor || '#334155';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x, y + h * 0.34, w, h * 0.32);
  }

  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 0.75;
  drawRoundedRectPath(ctx, x, y, w, h, 2);
  ctx.stroke();
}

/**
 * Sharp, military-grade vector silhouettes for the 4 Force Commands (60 FPS Canvas paths).
 */
function drawForceBranchSilhouette(
  ctx: CanvasRenderingContext2D,
  branch: ForceBranchId,
  cx: number,
  cy: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (branch === 'land') {
    // Armored Tank + Soldier silhouette (tracks, sloped chassis, turret & 120mm gun barrel)
    ctx.beginPath();
    // Tracks
    drawRoundedRectPath(ctx, -6.5, 1.4, 12.2, 3.2, 1.5);
    ctx.fill();
    // Sloped hull
    ctx.beginPath();
    ctx.moveTo(-5.8, 1.4);
    ctx.lineTo(-4.4, -1.0);
    ctx.lineTo(4.2, -1.0);
    ctx.lineTo(5.6, 1.4);
    ctx.closePath();
    ctx.fill();
    // Turret
    ctx.beginPath();
    ctx.moveTo(-2.8, -1.0);
    ctx.lineTo(-1.8, -3.4);
    ctx.lineTo(2.4, -3.4);
    ctx.lineTo(3.1, -1.0);
    ctx.closePath();
    ctx.fill();
    // Cannon barrel
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2.3, -2.3);
    ctx.lineTo(7.3, -2.8);
    ctx.stroke();
    // Soldier helmet/shoulder beside tank
    ctx.fillStyle = '#dcfce7';
    ctx.beginPath();
    ctx.arc(-5.6, -3.1, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6.6, -1.7, 2.0, 2.8);
  } else if (branch === 'air') {
    // 5th-Gen Stealth Jet Fighter silhouette (top-down swept wings & twin tail fins)
    ctx.beginPath();
    ctx.moveTo(7.2, 0); // nose
    ctx.lineTo(2.4, -1.2);
    ctx.lineTo(-1.4, -6.2); // left swept wing
    ctx.lineTo(-3.2, -5.8);
    ctx.lineTo(-1.8, -1.4);
    ctx.lineTo(-5.2, -1.2);
    ctx.lineTo(-6.8, -3.5); // left tail fin
    ctx.lineTo(-7.2, -3.1);
    ctx.lineTo(-6.1, 0);
    ctx.lineTo(-7.2, 3.1); // right tail fin
    ctx.lineTo(-6.8, 3.5);
    ctx.lineTo(-5.2, 1.2);
    ctx.lineTo(-1.8, 1.4);
    ctx.lineTo(-3.2, 5.8); // right swept wing
    ctx.lineTo(-1.4, 6.2);
    ctx.lineTo(2.4, 1.2);
    ctx.closePath();
    ctx.fill();
  } else if (branch === 'navy') {
    // Modern Frigate / Warship silhouette (sharp bow hull, bridge superstructure, mast, radar)
    ctx.beginPath();
    ctx.moveTo(-6.8, 3.2);
    ctx.lineTo(-6.2, 0.6);
    ctx.lineTo(7.4, 0.4); // sleek warship bow
    ctx.lineTo(5.2, 3.2);
    ctx.closePath();
    ctx.fill();
    // Superstructure & stealth bridge
    ctx.beginPath();
    ctx.moveTo(-3.8, 0.6);
    ctx.lineTo(-2.8, -2.2);
    ctx.lineTo(1.8, -2.2);
    ctx.lineTo(2.9, 0.5);
    ctx.closePath();
    ctx.fill();
    // Main mast & radar spike
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-0.4, -2.2);
    ctx.lineTo(-0.4, -5.2);
    ctx.moveTo(-2.1, -3.8);
    ctx.lineTo(1.3, -3.8);
    ctx.stroke();
    // Deck gun
    ctx.beginPath();
    ctx.moveTo(4.0, 0.4);
    ctx.lineTo(5.6, -1.1);
    ctx.stroke();
  } else {
    // Air & Missile Defense SAM Launcher Ramp (chassis + angled triple missile tubes + radar arc)
    ctx.fillRect(-6.5, 2.2, 11.2, 2.3);
    // Angled missile launcher canisters
    ctx.save();
    ctx.translate(-1.2, 1.6);
    ctx.rotate(-0.68);
    ctx.fillRect(-1.0, -5.2, 2.0, 6.6);
    ctx.fillRect(1.6, -5.6, 2.0, 6.6);
    ctx.restore();
    // Radar wave arcs top-right
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(3.8, -2.6, 2.2, -1.2, 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3.8, -2.6, 4.1, -1.2, 0.3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBrigadeMapToken(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  brigade: BrigadeEntity,
  isSelected: boolean,
  onFlagLoaded: () => void,
  scaleTier: 'micro' | 'compact' | 'detail' = 'compact',
  stackExtraCount = 0
): ScreenRect {
  const stats = computeBrigadeStats(brigade);
  const branchMeta = FORCE_BRANCH_BY_ID[brigade.branch];
  const unitSuffix = brigade.branch === 'navy' ? 'G' : brigade.branch === 'air' ? 'F' : 'T';
  const readout = `${stats.totalBattalions}${unitSuffix}·${stats.powerRating}`;

  const isMicro = scaleTier === 'micro';
  const isDetail = scaleTier === 'detail';
  const flagW = isMicro ? 12 : isDetail ? 15 : 14;
  const flagH = isMicro ? 8 : isDetail ? 10 : 9;
  const iconSpace = isMicro ? 14 : isDetail ? 17 : 15;
  const iconScale = isMicro ? 0.72 : isDetail ? 0.88 : 0.8;
  const h = isMicro ? 16 : isDetail ? 20 : 18;
  const textW = readout.length * (isMicro ? 4.8 : isDetail ? 5.5 : 5.1);
  const w = Math.max(isMicro ? 62 : isDetail ? 78 : 70, Math.round(flagW + iconSpace + textW + 12));
  const x = Math.round(sx - w * 0.5);
  const y = Math.round(sy - h * 0.5);

  const branchColors: Record<ForceBranchId, { fill: string; border: string; icon: string }> = {
    land: { fill: 'rgba(8, 22, 18, 0.94)', border: '#34d399', icon: '#86efac' },
    air: { fill: 'rgba(8, 21, 36, 0.94)', border: '#38bdf8', icon: '#7dd3fc' },
    navy: { fill: 'rgba(10, 18, 44, 0.95)', border: '#60a5fa', icon: '#93c5fd' },
    air_defense: { fill: 'rgba(30, 20, 8, 0.94)', border: '#f59e0b', icon: '#fcd34d' },
  };
  const palette = branchColors[brigade.branch];

  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.72)';
  ctx.shadowBlur = isSelected ? 9 : 4;
  ctx.shadowOffsetY = 1.5;

  drawRoundedRectPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = isSelected
    ? 'rgba(16, 32, 60, 0.97)'
    : brigade.battleId
      ? 'rgba(58, 14, 22, 0.96)'
      : palette.fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Border (Gold when selected, Crimson in combat, Sky when fortified, Branch accent default)
  drawRoundedRectPath(ctx, x, y, w, h, 4);
  ctx.strokeStyle = isSelected
    ? '#facc15'
    : brigade.battleId
      ? '#fb7185'
      : brigade.fortified
        ? '#38bdf8'
        : palette.border;
  ctx.lineWidth = isSelected ? 1.8 : 1.1;
  ctx.stroke();

  // 1. REAL COUNTRY FLAG (Left)
  const flagX = x + 3.5;
  const flagY = y + Math.round((h - flagH) * 0.5) - 0.5;
  drawCountryFlagRect(
    ctx,
    brigade.ownerIso2,
    brigade.ownerColor || branchMeta.accentHex,
    flagX,
    flagY,
    flagW,
    flagH,
    onFlagLoaded
  );

  // 2. SHARP FORCE BRANCH SILHOUETTE (Middle, zoom-scaled)
  const iconCx = flagX + flagW + iconSpace * 0.5;
  const iconCy = y + h * 0.46;
  ctx.save();
  ctx.translate(iconCx, iconCy);
  ctx.scale(iconScale, iconScale);
  drawForceBranchSilhouette(ctx, brigade.branch, 0, 0, palette.icon);
  ctx.restore();

  // 3. COMPACT UNIT COUNT & TOTAL POWER ("5T·357") (Right)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.font = isMicro
    ? '800 8px "JetBrains Mono", "Manrope", monospace'
    : isDetail
      ? '800 9px "JetBrains Mono", "Manrope", monospace'
      : '800 8.5px "JetBrains Mono", "Manrope", monospace';
  ctx.fillStyle = isSelected ? '#fef08a' : '#f8fafc';
  ctx.fillText(readout, x + w - 4, y + h * 0.46);

  // Bottom HP micro-bar
  const hpW = Math.max(4, Math.round(((w - 6) * Math.max(10, brigade.hpPct)) / 100));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(x + 3, y + h - 2.5, w - 6, 1.8);
  ctx.fillStyle =
    brigade.hpPct >= 70 ? '#34d399' : brigade.hpPct >= 40 ? '#fbbf24' : '#f43f5e';
  ctx.fillRect(x + 3, y + h - 2.5, hpW, 1.8);

  // Stack count badge (+N) when multiple brigades share a province at low zoom
  if (stackExtraCount > 0) {
    const tagText = `+${stackExtraCount}`;
    const tagW = 16;
    const tagH = 11;
    const tx = x + w - 10;
    const ty = y - 6;
    drawRoundedRectPath(ctx, tx, ty, tagW, tagH, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.font = '800 7.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, tx + tagW * 0.5, ty + tagH * 0.5 + 0.3);
  } else if (brigade.fortified || brigade.airMission) {
    ctx.beginPath();
    ctx.arc(x + w - 1, y + 1, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = brigade.airMission ? '#fbbf24' : '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#091426';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  ctx.restore();
  // Exact inner core hitbox — shadows and outer margins NEVER block clicking underlying provinces!
  return { x0: x, y0: y, x1: x + w, y1: y + h };
}

function drawEnemyFleetMapToken(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  fleet: EnemyNavalFleet,
  onFlagLoaded: () => void
): ScreenRect {
  const readout = `${fleet.shipCount}G·${fleet.powerRating}`;
  const flagW = 14;
  const flagH = 9;
  const h = 18;
  const w = Math.max(72, Math.round(flagW + 16 + readout.length * 5.2 + 12));
  const x = Math.round(sx - w * 0.5);
  const y = Math.round(sy - h * 0.5);

  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.72)';
  ctx.shadowBlur = 5;
  drawRoundedRectPath(ctx, x, y, w, h, 4);
  ctx.fillStyle = 'rgba(54, 12, 22, 0.95)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawCountryFlagRect(
    ctx,
    fleet.ownerIso2,
    fleet.ownerColor,
    x + 3.5,
    y + Math.round((h - flagH) * 0.5),
    flagW,
    flagH,
    onFlagLoaded
  );
  ctx.save();
  ctx.translate(x + 3.5 + flagW + 8, y + h * 0.46);
  ctx.scale(0.8, 0.8);
  drawForceBranchSilhouette(ctx, 'navy', 0, 0, '#fda4af');
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.font = '800 8.5px "JetBrains Mono", "Manrope", monospace';
  ctx.fillStyle = '#ffe4e6';
  ctx.fillText(readout, x + w - 4, y + h * 0.46);

  const hpW = Math.max(4, Math.round(((w - 6) * Math.max(5, fleet.hpPct)) / 100));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(x + 3, y + h - 2.5, w - 6, 1.8);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(x + 3, y + h - 2.5, hpW, 1.8);
  ctx.restore();

  return { x0: x, y0: y, x1: x + w, y1: y + h };
}

function drawActiveBattleMarker(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  battle: ActiveBattle
): void {
  const barW = 86;
  const barH = 18;
  const x = Math.round(sx - barW * 0.5);
  const y = Math.round(sy - 30);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, barW, barH, 4.5);
  ctx.fillStyle = 'rgba(20, 8, 14, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Split live progress bar (Emerald attacker vs Crimson defender)
  const innerW = barW - 8;
  const atkW = Math.round((innerW * Math.max(5, Math.min(95, battle.progressPct))) / 100);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(x + 4, y + barH - 5, atkW, 3);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(x + 4 + atkW, y + barH - 5, innerW - atkW, 3);

  ctx.font = '800 8.5px "JetBrains Mono", "Manrope", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fecdd3';
  ctx.fillText(`MUHAREBE %${Math.round(battle.progressPct)}`, sx, y + 7);
  ctx.restore();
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
      playerCountry = null,
      economyStore,
      militaryStore,
      diplomacyStore,
      selectedBrigadeId = null,
      brigadeOrderMode = null,
      onSelectBrigade,
      onDoubleClickBrigade,
      onBrigadeMapTarget,
      constructionModeTool = null,
      onConstructionProvinceClick,
      onSelectEntity,
      onZoomChange,
      onViewportChange,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const hoverTooltipRef = useRef<HTMLDivElement | null>(null);
    const brigadeHitBoxesRef = useRef<Array<{ id: string; rect: ScreenRect }>>([]);
    const lastBrigadeClickRef = useRef<{ id: string; time: number } | null>(null);
    const hoverDotRef = useRef<HTMLSpanElement | null>(null);
    const hoverNameRef = useRef<HTMLSpanElement | null>(null);
    const hoverStatusRef = useRef<HTMLSpanElement | null>(null);
    const lastHoverIsoRef = useRef<string | null>(null);

    const admin1Ref = useRef<Admin1ProvinceShape[]>(getCachedAdmin1Provinces() ?? []);
    const admin1IndexRef = useRef<Admin1SpatialIndex | null>(getCachedAdmin1SpatialIndex());
    const frustumScratchRef = useRef<Admin1ProvinceShape[]>([]);
    const oceanGradCacheRef = useRef<{ w: number; h: number; grad: CanvasGradient } | null>(null);
    const occPatternCacheRef = useRef<{ color: string; pattern: CanvasPattern | null } | null>(null);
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
      playerCountry,
      economyStore,
      militaryStore,
      diplomacyStore,
      selectedBrigadeId,
      brigadeOrderMode,
      onSelectBrigade,
      onDoubleClickBrigade,
      onBrigadeMapTarget,
      constructionModeTool,
      onConstructionProvinceClick,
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
      playerCountry,
      economyStore,
      militaryStore,
      diplomacyStore,
      selectedBrigadeId,
      brigadeOrderMode,
      onSelectBrigade,
      onDoubleClickBrigade,
      onBrigadeMapTarget,
      constructionModeTool,
      onConstructionProvinceClick,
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

    // Hide hover tooltip immediately whenever leaving diplomacy and construction modes
    useEffect(() => {
      if (mapMode !== 'diplomacy' && !constructionModeTool) {
        hideHoverTooltip();
      }
    }, [mapMode, constructionModeTool, hideHoverTooltip]);

    // Subscribe to EconomyStore ONLY while Map Construction Mode is active (live crane % rings with 0 React re-renders!)
    useEffect(() => {
      if (!constructionModeTool || !economyStore) return;
      scheduleRenderRef.current();
      const unsub = economyStore.subscribe(() => {
        scheduleRenderRef.current();
      });
      return unsub;
    }, [constructionModeTool, economyStore]);

    // Subscribe imperatively to MilitaryStore for 60 FPS AoH3 brigade tokens, march arrows & battle bars
    useEffect(() => {
      if (!militaryStore) return;
      scheduleRenderRef.current();
      const unsub = militaryStore.subscribe(() => {
        scheduleRenderRef.current();
      });
      return unsub;
    }, [militaryStore]);

    // Subscribe imperatively to DiplomacyStore for annexed territories, treaties, and live diplomacy colors
    useEffect(() => {
      if (!diplomacyStore) return;
      scheduleRenderRef.current();
      const unsub = diplomacyStore.subscribe(() => {
        scheduleRenderRef.current();
      });
      return unsub;
    }, [diplomacyStore]);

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
          playerCountry: pCountry,
          economyStore: econStore,
          militaryStore: milStore,
          diplomacyStore: dipStore,
          selectedBrigadeId: selBrigadeId,
          brigadeOrderMode: activeOrderMode,
          constructionModeTool: buildTool,
          worldShapes: shapes,
          shapePaths: sPaths,
          countryById: cById,
          countryByIso: cByIso,
          cityByCountryAndName: ctByName,
          onZoomChange: notifyZoom,
          onViewportChange: notifyViewport,
        } = propsRef.current;

        const milSnapLive = milStore ? milStore.getSnapshot() : null;
        const dipSnapLive = dipStore ? dipStore.getSnapshot() : null;
        const warringEnemyIso3 = new Set<string>(
          milSnapLive ? milSnapLive.wars.map((w) => w.enemyCountryId) : []
        );

        const isBuildMode = Boolean(buildTool && pCountry && econStore);
        const buildMgmt = isBuildMode && econStore ? econStore.getManagementSnapshot() : null;
        const buildEndowments =
          isBuildMode && pCountry ? getCountrySupplyEndowments(pCountry) : undefined;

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

        const dipRevKey = dipSnapLive ? `${dipSnapLive.version}|${warringEnemyIso3.size}` : '0';
        const baseCacheKey = `${activeMode}|${dipFocusIso}|${pId ?? 'none'}|${pFactoryTotal}|${cByIso.size}|${dipRevKey}`;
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
            // Country fills according to active map mode (with live DiplomacyStore overrides in diplomacy mode)
            for (const shape of shapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              if (activeMode === 'diplomacy' && dipStore && pIsoNum && dipFocusIso === pIsoNum) {
                const isAtWar = Boolean(playable && warringEnemyIso3.has(playable.id));
                const liveRel = dipStore.getLiveRelationByIsoNumeric(shape.isoNumeric, isAtWar);
                octx.fillStyle = liveRel.color;
              } else {
                octx.fillStyle = resolveMapModeFill(
                  shape.isoNumeric,
                  shape.baseColor,
                  playable,
                  modeCtx
                );
              }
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
        const visiblePlayerBuildProvs: Array<{
          prov: Admin1ProvinceShape;
          eligible: boolean;
          usedSlots: number;
          maxSlots: number;
          normKey: string;
        }> = [];
        let selectedAdmin1: Admin1ProvinceShape | null = null;
        const iso3Cache = iso3ToIsoNumCacheRef.current;
        const effectiveProvOpacity = isBuildMode ? Math.max(provOpacity, 0.92) : provOpacity;
        const annexedMap = dipSnapLive?.annexedProvinces ?? {};
        const occupiedProvIds = new Set<string>(
          milSnapLive ? milSnapLive.occupiedProvinces.map((p) => p.provinceId) : []
        );
        const hasAnnexedOrOccupied =
          Object.keys(annexedMap).length > 0 || occupiedProvIds.size > 0;

        if (
          admin1List.length > 0 &&
          (effectiveProvOpacity > 0.04 || selProvId !== null || hasAnnexedOrOccupied)
        ) {
          const clampedZoomForStroke = Math.min(cam.zoom, 16);
          const provStrokeW =
            Math.min(1.0, Math.max(0.4, 0.34 * Math.sqrt(clampedZoomForStroke))) / scale;
          const provBorderStyle = `rgba(11, 17, 30, ${(0.46 * Math.max(0.25, effectiveProvOpacity)).toFixed(3)})`;
          const minScreenPx = isBuildMode ? 4.0 : cam.zoom < 3.0 ? 8.0 : 2.6;
          const drawProvinceFill = effectiveProvOpacity > 0.22;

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

          // Build lightweight diagonal hatch pattern for wartime occupied provinces
          const playerHex = pCountry?.color ?? '#e11d48';
          if (occupiedProvIds.size > 0 && occPatternCacheRef.current?.color !== playerHex) {
            const patCanvas = document.createElement('canvas');
            patCanvas.width = 10;
            patCanvas.height = 10;
            const pctx = patCanvas.getContext('2d');
            if (pctx) {
              pctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
              pctx.fillRect(0, 0, 10, 10);
              pctx.strokeStyle = playerHex;
              pctx.lineWidth = 3.2;
              pctx.beginPath();
              pctx.moveTo(-2, 10);
              pctx.lineTo(10, -2);
              pctx.moveTo(4, 14);
              pctx.lineTo(14, 4);
              pctx.stroke();
            }
            occPatternCacheRef.current = {
              color: playerHex,
              pattern: ctx.createPattern(patCanvas, 'repeat'),
            };
          }

          ctx.strokeStyle = provBorderStyle;
          ctx.lineWidth = provStrokeW;
          if (drawProvinceFill && effectiveProvOpacity < 0.99) {
            ctx.globalAlpha = effectiveProvOpacity;
          }

          for (let i = 0; i < frustumCandidates.length; i++) {
            const prov = frustumCandidates[i];
            const isSelectedProv = selProvId !== null && prov.id === selProvId;
            const annexedRec = annexedMap[prov.id];
            const effectiveOwnerIso3 = annexedRec ? annexedRec.newOwnerIso3 : prov.countryIso3;
            const isPlayerProv = Boolean(pId && effectiveOwnerIso3 === pId);
            const isOccupiedProv = occupiedProvIds.has(prov.id);

            const screenW = (prov.bbox.maxX - prov.bbox.minX) * scale;
            const screenH = (prov.bbox.maxY - prov.bbox.minY) * scale;
            if (
              !isSelectedProv &&
              !isPlayerProv &&
              !annexedRec &&
              !isOccupiedProv &&
              screenW < minScreenPx &&
              screenH < minScreenPx
            ) {
              continue;
            }
            if (isPlayerProv && isBuildMode && screenW < 2.5 && screenH < 2.5) {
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

            if (isBuildMode && isPlayerProv && pCountry && buildTool && buildMgmt) {
              const profile = getAdmin1ConstructionProfile(pCountry.id, prov.name, buildEndowments);
              const queuedHere = buildMgmt.constructionQueue.filter(
                (j) => j.admin1Key === profile.normKey
              ).length;
              const usedSlots =
                profile.baseUsedSlots +
                (buildMgmt.admin1ExtraSlots[profile.normKey] ?? 0) +
                queuedHere;
              const elig = evaluateMapBuildEligibility(
                pCountry,
                prov.name,
                buildTool,
                usedSlots,
                buildEndowments
              );
              visiblePlayerBuildProvs.push({
                prov,
                eligible: elig.eligible,
                usedSlots,
                maxSlots: profile.maxSlots,
                normKey: profile.normKey,
              });

              ctx.fillStyle = elig.eligible
                ? 'rgba(16, 185, 129, 0.42)'
                : 'rgba(15, 23, 42, 0.62)';
              ctx.fill(path);
              ctx.strokeStyle = elig.eligible
                ? 'rgba(52, 211, 153, 0.92)'
                : 'rgba(100, 116, 139, 0.42)';
              ctx.lineWidth = (elig.eligible ? 1.2 : 0.65) / scale;
              ctx.stroke(path);
              continue;
            }

            if (annexedRec && pCountry) {
              const prevAlpha = ctx.globalAlpha;
              ctx.globalAlpha = 0.96;
              ctx.fillStyle = applyProvinceShade(pCountry.color, prov.shadeOffset);
              ctx.fill(path);
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
              ctx.lineWidth = Math.max(0.75, provStrokeW * scale) / scale;
              ctx.stroke(path);
              ctx.globalAlpha = prevAlpha;
              continue;
            }

            if (drawProvinceFill && provOpacity > 0.22) {
              const ownerCountry = cById.get(effectiveOwnerIso3);
              let rawBaseHex = ownerCountry?.color ?? resolveAdmin1BaseColor(effectiveOwnerIso3);
              if (activeMode !== 'political') {
                let isoNum = ownerCountry?.isoNumeric ?? iso3Cache.get(effectiveOwnerIso3);
                if (!isoNum) {
                  const hit = pickWorldCountryShape(prov.centerX, prov.centerY, shapes);
                  isoNum = hit?.isoNumeric ?? effectiveOwnerIso3;
                  iso3Cache.set(effectiveOwnerIso3, isoNum);
                }
                if (activeMode === 'diplomacy' && dipStore && pIsoNum && dipFocusIso === pIsoNum) {
                  rawBaseHex = dipStore.getLiveRelationByIsoNumeric(
                    isoNum,
                    warringEnemyIso3.has(effectiveOwnerIso3)
                  ).color;
                } else {
                  rawBaseHex = resolveMapModeFill(isoNum, rawBaseHex, ownerCountry, modeCtx);
                }
              }
              ctx.fillStyle = applyProvinceShade(rawBaseHex, prov.shadeOffset);
              ctx.fill(path);
            }

            if (isOccupiedProv) {
              const prevAlpha = ctx.globalAlpha;
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = occPatternCacheRef.current?.pattern ?? 'rgba(244, 63, 94, 0.45)';
              ctx.fill(path);
              ctx.strokeStyle = '#fb7185';
              ctx.lineWidth = 1.4 / scale;
              ctx.stroke(path);
              ctx.globalAlpha = prevAlpha;
            } else if (provOpacity > 0.04) {
              ctx.strokeStyle = provBorderStyle;
              ctx.lineWidth = provStrokeW;
              ctx.stroke(path);
            }
          }

          ctx.globalAlpha = 1;
        }

        // 3A-2. DOUBLE-CLICK / ORDER MODE TARGET OVERLAY (Green = Safe Friendly/Vassal/Access, Red = Active Warring Enemy)
        if (!isBuildMode && activeOrderMode && milSnapLive && selBrigadeId) {
          const activeBrg = milSnapLive.brigades.find((b) => b.id === selBrigadeId) ?? null;
          if (activeBrg) {
            const highlightFriendly =
              activeBrg.branch !== 'navy' &&
              (activeOrderMode === 'smart_move' ||
                activeOrderMode === 'move' ||
                activeOrderMode === 'air_patrol');
            const highlightEnemy =
              activeOrderMode === 'smart_move' ||
              activeOrderMode === 'attack' ||
              activeOrderMode === 'air_strike';

            for (const shape of visibleShapes) {
              const path = sPaths.get(shape.isoNumeric);
              if (!path) continue;
              const playable = cByIso.get(shape.isoNumeric);
              if (!playable) continue;

              const isWarring = warringEnemyIso3.has(playable.id);
              const isFriendlyTraverse =
                playable.id === pId || (dipStore ? dipStore.canTraverseCountry(playable.id) : false);

              if (highlightEnemy && isWarring) {
                ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
                ctx.fill(path);
                ctx.strokeStyle = '#fb7185';
                ctx.lineWidth = 1.9 / scale;
                ctx.stroke(path);
              } else if (highlightFriendly && isFriendlyTraverse) {
                ctx.fillStyle = 'rgba(16, 185, 129, 0.20)';
                ctx.fill(path);
                ctx.strokeStyle = '#34d399';
                ctx.lineWidth = 1.6 / scale;
                ctx.stroke(path);
              }
            }
          }
        }

        // 3B. CRISP NATIONAL BORDERS OVER ADMIN-1 INTERNAL LINES
        if (provOpacity > 0.04) {
          const clampedZoomForCountry = Math.min(cam.zoom, 16);
          const countryBorderW =
            Math.min(2.1, Math.max(0.95, 0.92 * Math.sqrt(clampedZoomForCountry))) / scale;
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
            ctx.lineWidth =
              Math.min(2.4, Math.max(1.3, 1.15 * Math.sqrt(Math.min(cam.zoom, 16)))) / scale;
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
          const baseFontSize = Math.max(9.5, Math.min(13.5, 7.2 + Math.min(cam.zoom, 10) * 0.65));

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
        if (!isBuildMode && cam.zoom >= 1.9) {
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

        // 7. INTERACTIVE MAP CONSTRUCTION SLOT BADGES & LIVE CRANE PROGRESS RINGS (ONLY WHEN BUILD MODE IS ACTIVE!)
        if (isBuildMode && buildMgmt) {
          // 7A. Collision-free Province Slot Chips (e.g. "İstanbul [8/12]")
          const placedSlotBadges: ScreenRect[] = [];
          const sortedBuildProvs = [...visiblePlayerBuildProvs].sort((a, b) => {
            if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
            if (a.maxSlots !== b.maxSlots) return b.maxSlots - a.maxSlots;
            return b.prov.area - a.prov.area;
          });

          const activeJobByKey = new Map<string, number>();
          for (const job of buildMgmt.constructionQueue) {
            if (job.admin1Key) {
              const pct = Math.min(100, Math.round((job.progressDays / job.totalDays) * 100));
              activeJobByKey.set(job.admin1Key, pct);
            }
            // Reserve crane + % progress badge box so neighboring province chips never collide with cranes
            let cwx: number | null = null;
            let cwy: number | null = null;
            if (typeof job.lon === 'number' && typeof job.lat === 'number') {
              const pt = lonLatToWorld(job.lon, job.lat);
              cwx = pt[0];
              cwy = pt[1];
            } else if (job.admin1Key) {
              const match = visiblePlayerBuildProvs.find((p) => p.normKey === job.admin1Key);
              if (match) {
                cwx = match.prov.centerX;
                cwy = match.prov.centerY;
              }
            }
            if (cwx !== null && cwy !== null) {
              const csx = toScreenX(cwx);
              const csy = toScreenY(cwy);
              placedSlotBadges.push({
                x0: csx - 24,
                y0: csy - 20,
                x1: csx + 24,
                y1: csy + 30,
              });
            }
          }

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          for (const item of sortedBuildProvs) {
            // Skip chip where an active crane badge will sit directly on top
            if (activeJobByKey.has(item.normKey)) continue;
            const sx = toScreenX(item.prov.centerX);
            const sy = toScreenY(item.prov.centerY);
            if (sx < 40 || sx > vp.width - 40 || sy < 86 || sy > vp.height - 40) continue;

            const labelText = `${item.prov.name} [${item.usedSlots}/${item.maxSlots}]`;
            const chipW = Math.max(58, labelText.length * 5.7 + 12);
            const chipH = 17;
            const rectBox: ScreenRect = {
              x0: sx - chipW * 0.5 - 3,
              y0: sy - chipH * 0.5 - 3,
              x1: sx + chipW * 0.5 + 3,
              y1: sy + chipH * 0.5 + 3,
            };

            let collides = false;
            for (let j = 0; j < placedSlotBadges.length; j++) {
              if (rectsOverlap(rectBox, placedSlotBadges[j])) {
                collides = true;
                break;
              }
            }
            if (collides) continue;
            placedSlotBadges.push(rectBox);

            drawRoundedRectPath(ctx, sx - chipW * 0.5, sy - chipH * 0.5, chipW, chipH, 4.5);
            ctx.fillStyle = item.eligible
              ? 'rgba(6, 28, 24, 0.90)'
              : 'rgba(15, 23, 42, 0.80)';
            ctx.fill();
            ctx.strokeStyle = item.eligible
              ? 'rgba(52, 211, 153, 0.82)'
              : 'rgba(148, 163, 184, 0.32)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.font = '700 9.5px "Manrope", -apple-system, sans-serif';
            ctx.fillStyle = item.eligible ? '#d1fae5' : '#94a3b8';
            ctx.fillText(labelText, sx, sy + 0.5);
          }

          // 7B. Construction Crane Icons + Live Circular Progress Rings (%42)
          for (const job of buildMgmt.constructionQueue) {
            let wx: number | null = null;
            let wy: number | null = null;
            if (typeof job.lon === 'number' && typeof job.lat === 'number') {
              const pt = lonLatToWorld(job.lon, job.lat);
              wx = pt[0];
              wy = pt[1];
            } else if (job.admin1Key) {
              const match = visiblePlayerBuildProvs.find((p) => p.normKey === job.admin1Key);
              if (match) {
                wx = match.prov.centerX;
                wy = match.prov.centerY;
              }
            }
            if (wx === null || wy === null) continue;
            const sx = toScreenX(wx);
            const sy = toScreenY(wy);
            if (sx < 18 || sx > vp.width - 18 || sy < 64 || sy > vp.height - 24) continue;
            const pct = Math.min(100, Math.round((job.progressDays / job.totalDays) * 100));
            drawConstructionCraneBadge(ctx, sx, sy, pct);
          }
        }

        // 8. AGE OF HISTORY 3-STYLE INTERACTIVE BRIGADE TOKENS, MARITIME ZONES, AIR MISSIONS & BATTLE BARS (60 FPS)
        brigadeHitBoxesRef.current = [];
        if (!isBuildMode && milStore) {
          const milSnap = milStore.getSnapshot();
          const placedTokenRects: ScreenRect[] = [];
          const selectedBrg = selBrigadeId
            ? milSnap.brigades.find((b) => b.id === selBrigadeId) ?? null
            : null;
          const activeOrdMode = propsRef.current.brigadeOrderMode;
          const showSeaZonesOverlay =
            selectedBrg?.branch === 'navy' ||
            activeOrdMode === 'air_patrol' ||
            activeOrdMode === 'air_strike' ||
            (activeOrdMode === 'smart_move' && selectedBrg?.branch === 'air');

          // 8-0. Clickable Maritime Operating Zones overlay when commanding Navy or Air Missions
          if (showSeaZonesOverlay) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const hostileSeaIds = new Set(
              milSnap.enemyFleets.filter((f) => !f.destroyed).map((f) => f.seaZoneId)
            );
            for (const zone of SEA_ZONES) {
              const [zwx, zwy] = lonLatToWorld(zone.lon, zone.lat);
              const zsx = toScreenX(zwx);
              const zsy = toScreenY(zwy);
              if (zsx < 10 || zsx > vp.width - 10 || zsy < 55 || zsy > vp.height - 20) continue;

              const isHostileZone = hostileSeaIds.has(zone.id);
              const isOrderActive = Boolean(activeOrdMode);
              const radiusPx = Math.max(
                14,
                Math.min(44, zone.radiusDeg * 7.5 * Math.sqrt(Math.min(cam.zoom, 12)))
              );
              ctx.beginPath();
              ctx.setLineDash([4, 4]);
              ctx.arc(zsx, zsy, radiusPx, 0, Math.PI * 2);
              ctx.fillStyle = isHostileZone
                ? 'rgba(244, 63, 94, 0.16)'
                : isOrderActive
                  ? 'rgba(16, 185, 129, 0.14)'
                  : 'rgba(56, 189, 248, 0.08)';
              ctx.fill();
              ctx.strokeStyle = isHostileZone
                ? 'rgba(251, 113, 133, 0.72)'
                : isOrderActive
                  ? 'rgba(52, 211, 153, 0.65)'
                  : 'rgba(96, 165, 250, 0.42)';
              ctx.lineWidth = isOrderActive ? 1.3 : 1;
              ctx.stroke();
              ctx.setLineDash([]);

              // Small nautical anchor dot + italic sea zone label
              ctx.beginPath();
              ctx.arc(zsx, zsy, 2.3, 0, Math.PI * 2);
              ctx.fillStyle = isHostileZone ? '#fda4af' : '#7dd3fc';
              ctx.fill();

              ctx.font = 'italic 600 9px "Manrope", -apple-system, sans-serif';
              ctx.strokeStyle = 'rgba(5, 12, 26, 0.88)';
              ctx.lineWidth = 2.2;
              ctx.strokeText(zone.name, zsx, zsy + 11);
              ctx.fillStyle = isHostileZone
                ? 'rgba(254, 205, 211, 0.95)'
                : 'rgba(186, 230, 253, 0.92)';
              ctx.fillText(zone.name, zsx, zsy + 11);
            }
            ctx.restore();
          }

          // 8A. Dashed march, naval sea routes, air transfers & active Air Patrol / Strike arcs
          for (const brg of milSnap.brigades) {
            if (brg.airMission) {
              const [ax1, ay1] = lonLatToWorld(brg.lon, brg.lat);
              const [ax2, ay2] = lonLatToWorld(brg.airMission.targetLon, brg.airMission.targetLat);
              const sx1 = toScreenX(ax1);
              const sy1 = toScreenY(ay1);
              const sx2 = toScreenX(ax2);
              const sy2 = toScreenY(ay2);
              const ctrlX = (sx1 + sx2) * 0.5;
              const ctrlY = Math.min(sy1, sy2) - Math.min(54, Math.hypot(sx2 - sx1, sy2 - sy1) * 0.28);

              ctx.save();
              ctx.beginPath();
              ctx.setLineDash([5, 4]);
              ctx.moveTo(sx1, sy1);
              ctx.quadraticCurveTo(ctrlX, ctrlY, sx2, sy2);
              ctx.strokeStyle =
                brg.airMission.kind === 'airstrike'
                  ? 'rgba(251, 191, 36, 0.92)'
                  : 'rgba(56, 189, 248, 0.88)';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.setLineDash([]);

              // Target airspace ring
              ctx.beginPath();
              ctx.arc(sx2, sy2, 13, 0, Math.PI * 2);
              ctx.strokeStyle =
                brg.airMission.kind === 'airstrike' ? '#fbbf24' : '#38bdf8';
              ctx.lineWidth = 1.6;
              ctx.stroke();

              const label =
                brg.airMission.kind === 'airstrike' ? 'HAVA TAARRUZU' : 'HAVA DEVRİYESİ';
              const lw = 74;
              drawRoundedRectPath(ctx, sx2 - lw * 0.5, sy2 - 26, lw, 14, 3.5);
              ctx.fillStyle = 'rgba(7, 13, 25, 0.92)';
              ctx.fill();
              ctx.strokeStyle = brg.airMission.kind === 'airstrike' ? '#fbbf24' : '#38bdf8';
              ctx.lineWidth = 0.9;
              ctx.stroke();
              ctx.font = '700 7.5px "JetBrains Mono", monospace';
              ctx.fillStyle = brg.airMission.kind === 'airstrike' ? '#fef08a' : '#bae6fd';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, sx2, sy2 - 19);
              ctx.restore();
            }

            if (!brg.movement) continue;
            const [curWx, curWy] = lonLatToWorld(brg.lon, brg.lat);
            const [tgtWx, tgtWy] = lonLatToWorld(brg.movement.targetLon, brg.movement.targetLat);
            const x1 = toScreenX(curWx);
            const y1 = toScreenY(curWy);
            const x2 = toScreenX(tgtWx);
            const y2 = toScreenY(tgtWy);

            const isAssault =
              brg.movement.orderKind === 'assault' ||
              brg.movement.orderKind === 'naval_assault';
            const isSeaMove =
              brg.movement.orderKind === 'naval_move' ||
              brg.movement.orderKind === 'naval_assault' ||
              Boolean(brg.movement.embarkedSeaTransit);
            const strokeHex = isAssault
              ? 'rgba(251, 113, 133, 0.94)'
              : isSeaMove
                ? 'rgba(96, 165, 250, 0.95)'
                : 'rgba(56, 189, 248, 0.92)';
            const headHex = isAssault ? '#fb7185' : isSeaMove ? '#60a5fa' : '#38bdf8';

            ctx.save();
            ctx.beginPath();
            ctx.setLineDash(isSeaMove ? [7, 4] : [6, 4]);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = strokeHex;
            ctx.lineWidth = isSeaMove ? 2.5 : 2.1;
            ctx.stroke();
            ctx.setLineDash([]);

            // Arrowhead
            const angle = Math.atan2(y2 - y1, x2 - x1);
            ctx.beginPath();
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - 9 * Math.cos(angle - 0.42), y2 - 9 * Math.sin(angle - 0.42));
            ctx.lineTo(x2 - 9 * Math.cos(angle + 0.42), y2 - 9 * Math.sin(angle + 0.42));
            ctx.closePath();
            ctx.fillStyle = headHex;
            ctx.fill();

            // Remaining transit days chip at midpoint (+ sea embarkation indicator for overseas land marches)
            const remDays = Math.max(1, brg.movement.totalDays - brg.movement.elapsedDays);
            const chipText = brg.movement.embarkedSeaTransit
              ? `DENİZ ${remDays}g`
              : `${remDays}g`;
            const chipW = brg.movement.embarkedSeaTransit ? 56 : 32;
            const mx = (x1 + x2) * 0.5;
            const my = (y1 + y2) * 0.5;
            drawRoundedRectPath(ctx, mx - chipW * 0.5, my - 8, chipW, 16, 4);
            ctx.fillStyle = 'rgba(7, 13, 25, 0.94)';
            ctx.fill();
            ctx.strokeStyle = headHex;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.font = '700 8.5px "JetBrains Mono", monospace';
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(chipText, mx, my + 0.5);
            ctx.restore();
          }

          // 8B. Friendly Brigade Tokens (Dynamic Zoom-Scaled Compact Badges + Clean Same-Province Grouping)
          const scaleTier: 'micro' | 'compact' | 'detail' =
            cam.zoom < 1.9 ? 'micro' : cam.zoom >= 4.5 ? 'detail' : 'compact';
          const tokenHalfW = scaleTier === 'micro' ? 35 : scaleTier === 'detail' ? 42 : 38;
          const tokenHalfH = scaleTier === 'micro' ? 9 : scaleTier === 'detail' ? 11 : 10;
          const stackStepY = tokenHalfH * 2 + 2;
          const onFlagLoaded = () => scheduleRenderRef.current();

          // Group brigades stationed in the exact same province/port so they stack neatly without sprawling onto neighbors
          const provinceGroups = new Map<string, BrigadeEntity[]>();
          for (const brg of milSnap.brigades) {
            const groupKey = brg.movement
              ? `moving_${brg.id}`
              : `${brg.provinceId}|${Math.round(brg.lon * 4)}|${Math.round(brg.lat * 4)}`;
            const arr = provinceGroups.get(groupKey);
            if (arr) {
              arr.push(brg);
            } else {
              provinceGroups.set(groupKey, [brg]);
            }
          }

          for (const group of provinceGroups.values()) {
            // Put selected brigade first so it's always visible on top
            group.sort((a, b) => {
              if (a.id === selBrigadeId) return -1;
              if (b.id === selBrigadeId) return 1;
              return computeBrigadeStats(b).powerRating - computeBrigadeStats(a).powerRating;
            });

            const lead = group[0];
            const [wx, wy] = lonLatToWorld(lead.lon, lead.lat);
            const baseSx = toScreenX(wx);
            const baseSy = toScreenY(wy);
            if (baseSx < -60 || baseSx > vp.width + 60 || baseSy < 40 || baseSy > vp.height + 40) {
              continue;
            }

            // At zoomed-out atlas scale (< 2.25), collapse multi-brigade stacks in the same province to a single compact badge with "+N"
            if (cam.zoom < 2.25 && group.length > 1) {
              let sx = baseSx;
              let sy = baseSy;
              const microOffsets: Array<[number, number]> = [
                [0, 0],
                [0, -stackStepY],
                [0, stackStepY],
                [tokenHalfW * 1.15, 0],
                [-tokenHalfW * 1.15, 0],
              ];
              for (const [ox, oy] of microOffsets) {
                const probe: ScreenRect = {
                  x0: baseSx + ox - tokenHalfW,
                  y0: baseSy + oy - tokenHalfH,
                  x1: baseSx + ox + tokenHalfW,
                  y1: baseSy + oy + tokenHalfH,
                };
                if (!placedTokenRects.some((r) => rectsOverlap(probe, r))) {
                  sx = baseSx + ox;
                  sy = baseSy + oy;
                  break;
                }
              }
              const rect = drawBrigadeMapToken(
                ctx,
                sx,
                sy,
                lead,
                selBrigadeId === lead.id,
                onFlagLoaded,
                scaleTier,
                group.length - 1
              );
              placedTokenRects.push(rect);
              brigadeHitBoxesRef.current.push({ id: lead.id, rect });
              continue;
            }

            // At mid & deep zoom, anchor neatly in a compact vertical stack slightly offset from province center label
            const anchorOffsetY = cam.zoom >= 4.0 ? 15 : 0;
            for (let idx = 0; idx < group.length; idx++) {
              const brg = group[idx];
              const desiredSx = baseSx;
              const desiredSy = baseSy + anchorOffsetY + idx * stackStepY;
              let sx = desiredSx;
              let sy = desiredSy;

              const probe0: ScreenRect = {
                x0: desiredSx - tokenHalfW,
                y0: desiredSy - tokenHalfH,
                x1: desiredSx + tokenHalfW,
                y1: desiredSy + tokenHalfH,
              };
              if (placedTokenRects.some((r) => rectsOverlap(probe0, r))) {
                const tightOffsets: Array<[number, number]> = [
                  [0, -stackStepY],
                  [0, stackStepY],
                  [0, stackStepY * 2],
                  [tokenHalfW * 1.05, 0],
                  [-tokenHalfW * 1.05, 0],
                ];
                for (const [ox, oy] of tightOffsets) {
                  const p: ScreenRect = {
                    x0: desiredSx + ox - tokenHalfW,
                    y0: desiredSy + oy - tokenHalfH,
                    x1: desiredSx + ox + tokenHalfW,
                    y1: desiredSy + oy + tokenHalfH,
                  };
                  if (!placedTokenRects.some((r) => rectsOverlap(p, r))) {
                    sx = desiredSx + ox;
                    sy = desiredSy + oy;
                    break;
                  }
                }
              }

              const rect = drawBrigadeMapToken(
                ctx,
                sx,
                sy,
                brg,
                selBrigadeId === brg.id,
                onFlagLoaded,
                scaleTier,
                0
              );
              placedTokenRects.push(rect);
              brigadeHitBoxesRef.current.push({ id: brg.id, rect });
            }
          }

          // 8B-2. Hostile Enemy Naval Fleets on Open Water (with their own flag + warship silhouette!)
          for (const fleet of milSnap.enemyFleets) {
            if (fleet.destroyed) continue;
            const [wx, wy] = lonLatToWorld(fleet.lon, fleet.lat);
            const sx = toScreenX(wx);
            const sy = toScreenY(wy);
            if (sx < -60 || sx > vp.width + 60 || sy < 40 || sy > vp.height + 40) continue;
            const rect = drawEnemyFleetMapToken(ctx, sx, sy, fleet, onFlagLoaded);
            placedTokenRects.push(rect);
          }

          // 8C. Live Active Battle Clash Bars (Land & Naval)
          for (const battle of milSnap.battles) {
            if (battle.status !== 'active') continue;
            const [wx, wy] = lonLatToWorld(battle.lon, battle.lat);
            const sx = toScreenX(wx);
            const sy = toScreenY(wy);
            if (sx < -50 || sx > vp.width + 50 || sy < 50 || sy > vp.height + 50) continue;
            drawActiveBattleMarker(ctx, sx, sy, battle);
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
      constructionModeTool,
      selectedBrigadeId,
      brigadeOrderMode,
      playerCountry,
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

      // Zero-lag hover tooltip (Diplomacy mode OR Map Construction mode)
      const {
        mapMode: activeMode,
        diplomacyFocusIsoNumeric: dipFocusIso,
        constructionModeTool: buildTool,
        playerCountry: pCountry,
        economyStore: econStore,
        worldShapes: shapes,
        countryByIso: cByIso,
      } = propsRef.current;

      const tooltipEl = hoverTooltipRef.current;
      if (!tooltipEl) return;

      if (buildTool && pCountry && econStore) {
        const [wx, wy] = screenToWorld(x, y, cameraRef.current, viewportRef.current);
        const hitProv = pickAdmin1Province(wx, wy, admin1Ref.current, admin1IndexRef.current);
        if (!hitProv || hitProv.countryIso3 !== pCountry.id) {
          hideHoverTooltip();
          return;
        }
        const clampedX = Math.min(Math.max(12, x + 16), Math.max(12, rect.width - 310));
        const clampedY = Math.min(Math.max(66, y - 34), Math.max(66, rect.height - 44));
        tooltipEl.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0)`;
        tooltipEl.style.opacity = '1';

        const cacheKey = `build|${buildTool}|${hitProv.id}`;
        if (lastHoverIsoRef.current !== cacheKey) {
          lastHoverIsoRef.current = cacheKey;
          const mgmt = econStore.getManagementSnapshot();
          const endowments = getCountrySupplyEndowments(pCountry);
          const prof = getAdmin1ConstructionProfile(pCountry.id, hitProv.name, endowments);
          const qHere = mgmt.constructionQueue.filter((j) => j.admin1Key === prof.normKey).length;
          const used = prof.baseUsedSlots + (mgmt.admin1ExtraSlots[prof.normKey] ?? 0) + qHere;
          const elig = evaluateMapBuildEligibility(pCountry, hitProv.name, buildTool, used, endowments);
          if (hoverDotRef.current) {
            hoverDotRef.current.style.backgroundColor = elig.eligible ? '#10b981' : '#f43f5e';
          }
          if (hoverNameRef.current) {
            hoverNameRef.current.textContent = `${hitProv.name} [${used}/${prof.maxSlots}]`;
          }
          if (hoverStatusRef.current) {
            hoverStatusRef.current.textContent = elig.eligible
              ? `${prof.coastal ? 'Kıyı · ' : ''}İnşa Edilebilir (${elig.effectiveBuildDays}g)`
              : elig.reason ?? 'Uygun Değil';
            hoverStatusRef.current.style.color = elig.eligible ? '#86efac' : '#fda4af';
          }
        }
        return;
      }

      if (activeMode !== 'diplomacy') return;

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
        const { diplomacyStore: dipStore, militaryStore: milStore, playerCountryIsoNumeric: pIsoNum } =
          propsRef.current;
        const isAtWar = Boolean(
          playable &&
            milStore?.getSnapshot().wars.some((w) => w.enemyCountryId === playable.id)
        );
        const rel =
          dipStore && pIsoNum && dipFocusIso === pIsoNum
            ? dipStore.getLiveRelationByIsoNumeric(hitShape.isoNumeric, isAtWar)
            : getDiplomaticRelation(dipFocusIso, hitShape.isoNumeric);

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
        constructionModeTool: buildTool,
        onConstructionProvinceClick: emitBuildClick,
        brigadeOrderMode: activeOrderMode,
        onSelectBrigade: emitSelectBrigade,
        onDoubleClickBrigade: emitDoubleClickBrigade,
        onBrigadeMapTarget: emitBrigadeTarget,
        onSelectEntity: emitSelect,
        diplomacyStore: dipStore,
      } = propsRef.current;

      const provOpacity = getProvinceOpacity(cam.zoom);
      const admin1List = admin1Ref.current;
      const admin1Index = admin1IndexRef.current;

      // 0A. If Map Construction Mode is active, route clicks directly to Admin-1 province builder!
      if (buildTool && emitBuildClick && admin1List.length > 0) {
        const hitProv = pickAdmin1Province(wx, wy, admin1List, admin1Index);
        if (hitProv) {
          const ownerIso3 = dipStore
            ? dipStore.getProvinceOwner(hitProv.id, hitProv.countryIso3)
            : hitProv.countryIso3;
          emitBuildClick({
            id: hitProv.id,
            name: hitProv.name,
            countryIso3: ownerIso3,
            lon: hitProv.lon,
            lat: hitProv.lat,
          });
        }
        return;
      }

      // 0B. If Brigade Move/Attack/Air Mission Mode is active, route land OR open sea clicks cleanly!
      if (activeOrderMode && emitBrigadeTarget) {
        const [clickLon, clickLat] = worldToLonLat(wx, wy);
        const hitShape = pickWorldCountryShape(wx, wy, shapes);
        const clickedWater = hitShape === null || isWaterLonLat(clickLon, clickLat);

        if (clickedWater) {
          const seaZone = findNearestSeaZone(clickLon, clickLat);
          emitBrigadeTarget({
            provinceId: seaZone.id,
            seaZoneId: seaZone.id,
            provinceName: seaZone.name,
            countryIso3: 'SEA',
            lon: clickLon,
            lat: clickLat,
            isWater: true,
          });
          return;
        }

        const hitProv =
          admin1List.length > 0
            ? pickAdmin1Province(wx, wy, admin1List, admin1Index)
            : null;
        if (hitProv) {
          const ownerIso3 = dipStore
            ? dipStore.getProvinceOwner(hitProv.id, hitProv.countryIso3)
            : hitProv.countryIso3;
          emitBrigadeTarget({
            provinceId: hitProv.id,
            provinceName: hitProv.name,
            countryIso3: ownerIso3,
            lon: hitProv.lon,
            lat: hitProv.lat,
            isWater: false,
          });
          return;
        }
        if (hitShape) {
          const playable =
            cByIso.get(hitShape.isoNumeric) ?? resolveCountryByMapShape(hitShape, countries);
          emitBrigadeTarget({
            provinceName: playable.name,
            countryIso3: playable.id,
            lon: clickLon,
            lat: clickLat,
            isWater: false,
          });
          return;
        }
      }

      // 0C. Check interactive AoH3 Brigade Tokens FIRST (tight core rect only; supports single & double-click!)
      if (emitSelectBrigade && brigadeHitBoxesRef.current.length > 0) {
        for (let i = brigadeHitBoxesRef.current.length - 1; i >= 0; i--) {
          const box = brigadeHitBoxesRef.current[i];
          if (
            clickX >= box.rect.x0 &&
            clickX <= box.rect.x1 &&
            clickY >= box.rect.y0 &&
            clickY <= box.rect.y1
          ) {
            const now = performance.now();
            const prev = lastBrigadeClickRef.current;
            if (prev && prev.id === box.id && now - prev.time < 380 && emitDoubleClickBrigade) {
              lastBrigadeClickRef.current = null;
              emitDoubleClickBrigade(box.id);
            } else {
              lastBrigadeClickRef.current = { id: box.id, time: now };
              emitSelectBrigade(box.id);
            }
            return;
          }
        }
      }

      // 1. If zoomed into province level, pick Admin-1 province first (respecting permanent annexations!)
      if (provOpacity > 0.1 && admin1List.length > 0) {
        const hitProv = pickAdmin1Province(wx, wy, admin1List, admin1Index);
        if (hitProv) {
          const ownerIso3 = dipStore
            ? dipStore.getProvinceOwner(hitProv.id, hitProv.countryIso3)
            : hitProv.countryIso3;
          const hitShape = pickWorldCountryShape(wx, wy, shapes);
          const matchedCountry =
            cById.get(ownerIso3) ??
            cById.get(hitProv.countryIso3) ??
            (hitShape ? cByIso.get(hitShape.isoNumeric) : undefined) ??
            createFallbackCountry({
              id: ownerIso3,
              iso2: hitProv.countryIso2,
              isoNumeric: hitShape?.isoNumeric ?? ownerIso3,
              name: hitProv.countryName,
              color: hitShape?.baseColor ?? resolveAdmin1BaseColor(ownerIso3),
              lon: hitProv.lon,
              lat: hitProv.lat,
            });

          emitSelect({
            country: matchedCountry,
            province: {
              id: hitProv.id,
              name: hitProv.name,
              countryIso3: ownerIso3,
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
        const playable =
          cByIso.get(hitShape.isoNumeric) ??
          resolveCountryByMapShape(hitShape, countries);
        emitSelect({ country: playable, province: null });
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
