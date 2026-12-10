import type { CityData, CountryData } from '../types/game';

export interface MapCamera {
  /** World X center in [0..WORLD_WIDTH] */
  x: number;
  /** World Y center in [0..WORLD_HEIGHT] */
  y: number;
  /** Zoom multiplier where 1.0 fits full world horizontally */
  zoom: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface VisibleCityMarker {
  city: CityData;
  screenX: number;
  screenY: number;
  opacity: number;
  showLabel: boolean;
}

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1200;
export const MIN_ZOOM = 0.95;
export const MAX_ZOOM = 45.0;

/** Zoom thresholds for dynamic Zoom Culling & Province Subdivision */
export const ZOOM_TIER_2_START = 1.8;
export const ZOOM_TIER_2_FULL = 2.4;
export const ZOOM_TIER_3_START = 3.2;
export const ZOOM_TIER_3_FULL = 4.2;
export const ZOOM_PROVINCE_START = 2.0;
export const ZOOM_PROVINCE_FULL = 3.5;

/**
 * Equirectangular projection tailored to populated latitudes (-56..78 deg)
 * so real Natural Earth continents fill the 2D political map cleanly.
 */
export function lonLatToWorld(lon: number, lat: number): [number, number] {
  const clampedLat = Math.max(-56, Math.min(78, lat));
  const x = ((lon + 180) / 360) * WORLD_WIDTH;
  const y = ((78 - clampedLat) / (78 - -56)) * WORLD_HEIGHT;
  return [x, y];
}

export function worldToLonLat(wx: number, wy: number): [number, number] {
  const lon = (wx / WORLD_WIDTH) * 360 - 180;
  const lat = 78 - (wy / WORLD_HEIGHT) * (78 - -56);
  return [lon, Math.max(-56, Math.min(78, lat))];
}

export function worldToScreen(
  wx: number,
  wy: number,
  camera: MapCamera,
  viewport: ViewportSize
): [number, number] {
  const baseScale = Math.max(viewport.width / WORLD_WIDTH, viewport.height / WORLD_HEIGHT);
  const scale = baseScale * camera.zoom;
  const sx = (wx - camera.x) * scale + viewport.width * 0.5;
  const sy = (wy - camera.y) * scale + viewport.height * 0.5;
  return [sx, sy];
}

export function screenToWorld(
  sx: number,
  sy: number,
  camera: MapCamera,
  viewport: ViewportSize
): [number, number] {
  const baseScale = Math.max(viewport.width / WORLD_WIDTH, viewport.height / WORLD_HEIGHT);
  const scale = baseScale * camera.zoom;
  const wx = (sx - viewport.width * 0.5) / scale + camera.x;
  const wy = (sy - viewport.height * 0.5) / scale + camera.y;
  return [wx, wy];
}

export function clampCamera(camera: MapCamera, viewport: ViewportSize): MapCamera {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom));
  const baseScale = Math.max(viewport.width / WORLD_WIDTH, viewport.height / WORLD_HEIGHT);
  const scale = baseScale * zoom;
  const halfViewW = (viewport.width * 0.5) / scale;
  const halfViewH = (viewport.height * 0.5) / scale;

  const minX = Math.min(WORLD_WIDTH * 0.5, halfViewW * 0.72);
  const maxX = Math.max(WORLD_WIDTH * 0.5, WORLD_WIDTH - halfViewW * 0.72);
  const minY = Math.min(WORLD_HEIGHT * 0.5, halfViewH * 0.72);
  const maxY = Math.max(WORLD_HEIGHT * 0.5, WORLD_HEIGHT - halfViewH * 0.72);

  return {
    x: Math.max(minX, Math.min(maxX, camera.x)),
    y: Math.max(minY, Math.min(maxY, camera.y)),
    zoom,
  };
}

export function getProvinceOpacity(zoom: number): number {
  if (zoom < ZOOM_PROVINCE_START) return 0;
  return Math.min(1, (zoom - ZOOM_PROVINCE_START) / (ZOOM_PROVINCE_FULL - ZOOM_PROVINCE_START));
}

export function getCityTierOpacity(tier: 1 | 2 | 3, zoom: number): number {
  if (tier === 1) return 1;
  if (tier === 2) {
    if (zoom < ZOOM_TIER_2_START) return 0;
    return Math.min(1, (zoom - ZOOM_TIER_2_START) / (ZOOM_TIER_2_FULL - ZOOM_TIER_2_START));
  }
  if (zoom < ZOOM_TIER_3_START) return 0;
  return Math.min(1, (zoom - ZOOM_TIER_3_START) / (ZOOM_TIER_3_FULL - ZOOM_TIER_3_START));
}

export function getVisibleCitiesForZoom(
  cities: CityData[],
  camera: MapCamera,
  viewport: ViewportSize,
  marginPx = 48
): VisibleCityMarker[] {
  const visible: VisibleCityMarker[] = [];

  for (const city of cities) {
    const opacity = getCityTierOpacity(city.tier, camera.zoom);
    if (opacity <= 0.02) continue;

    const [wx, wy] = lonLatToWorld(city.lon, city.lat);
    const [screenX, screenY] = worldToScreen(wx, wy, camera, viewport);

    if (
      screenX < -marginPx ||
      screenX > viewport.width + marginPx ||
      screenY < -marginPx ||
      screenY > viewport.height + marginPx
    ) {
      continue;
    }

    const showLabel =
      (city.tier === 1 && camera.zoom >= 1.5) ||
      (city.tier === 2 && camera.zoom >= 2.2) ||
      (city.tier === 3 && camera.zoom >= 3.4);

    visible.push({
      city,
      screenX,
      screenY,
      opacity,
      showLabel,
    });
  }

  return visible;
}

export function isPointInPolygon(px: number, py: number, polygon: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pickCityAt(
  screenX: number,
  screenY: number,
  visibleCities: VisibleCityMarker[],
  hitRadiusPx = 18
): CityData | null {
  let best: CityData | null = null;
  let bestDistSq = hitRadiusPx * hitRadiusPx;

  for (const marker of visibleCities) {
    if (marker.opacity < 0.35) continue;
    const dx = marker.screenX - screenX;
    const dy = marker.screenY - screenY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      best = marker.city;
    }
  }
  return best;
}

export function pickCountryAt(
  screenX: number,
  screenY: number,
  countries: CountryData[],
  camera: MapCamera,
  viewport: ViewportSize
): CountryData | null {
  const [wx, wy] = screenToWorld(screenX, screenY, camera, viewport);
  for (const country of countries) {
    if (!country.polygon) continue;
    const worldPoly = country.polygon.map(([lon, lat]) => lonLatToWorld(lon, lat));
    if (isPointInPolygon(wx, wy, worldPoly)) {
      return country;
    }
  }
  return null;
}

export function getZoomTierLabel(zoom: number): string {
  if (zoom < ZOOM_PROVINCE_START) return 'Küresel Siyasi Harita';
  if (zoom < ZOOM_TIER_3_FULL) return 'Bölgesel · İl Sınırları';
  return 'Taktik · Eyalet ve Birlikler';
}
