import { lonLatToWorld } from './mapEngine';
import { getWorldCountryShapes, pickWorldCountryShape } from './worldGeometry';

export interface SeaZoneDef {
  id: string;
  name: string;
  region: string;
  lon: number;
  lat: number;
  radiusDeg: number;
}

/**
 * Clickable Maritime Operating Zones (Turkey's Blue Homeland seas + major global oceans & straits).
 * All coordinates sit cleanly on open water (verified against Natural Earth 50m coastlines).
 */
export const SEA_ZONES: SeaZoneDef[] = [
  // Türkiye Çevresi / Mavi Vatan Deniz Harekat Alanları
  { id: 'sea_marmara', name: 'Marmara Denizi', region: 'Mavi Vatan', lon: 28.42, lat: 40.74, radiusDeg: 0.9 },
  { id: 'sea_west_black', name: 'Batı Karadeniz', region: 'Mavi Vatan', lon: 31.35, lat: 42.65, radiusDeg: 2.3 },
  { id: 'sea_east_black', name: 'Doğu Karadeniz', region: 'Mavi Vatan', lon: 38.15, lat: 42.35, radiusDeg: 2.3 },
  { id: 'sea_north_aegean', name: 'Kuzey Ege', region: 'Mavi Vatan', lon: 25.45, lat: 39.45, radiusDeg: 1.5 },
  { id: 'sea_south_aegean', name: 'Güney Ege', region: 'Mavi Vatan', lon: 26.25, lat: 36.85, radiusDeg: 1.7 },
  { id: 'sea_east_med', name: 'Doğu Akdeniz', region: 'Mavi Vatan', lon: 31.85, lat: 35.15, radiusDeg: 2.6 },
  { id: 'sea_iskenderun', name: 'İskenderun & Levanten Açığı', region: 'Mavi Vatan', lon: 34.85, lat: 35.75, radiusDeg: 1.4 },

  // Akdeniz & Avrupa Denizleri
  { id: 'sea_central_med', name: 'Orta Akdeniz', region: 'Akdeniz', lon: 17.8, lat: 35.5, radiusDeg: 3.6 },
  { id: 'sea_west_med', name: 'Batı Akdeniz', region: 'Akdeniz', lon: 4.5, lat: 39.2, radiusDeg: 3.6 },
  { id: 'sea_adriatic', name: 'Adriyatik Denizi', region: 'Avrupa', lon: 16.0, lat: 42.6, radiusDeg: 1.8 },
  { id: 'sea_north', name: 'Kuzey Denizi', region: 'Avrupa', lon: 3.2, lat: 56.2, radiusDeg: 3.2 },
  { id: 'sea_baltic', name: 'Baltık Denizi', region: 'Avrupa', lon: 19.2, lat: 57.6, radiusDeg: 2.2 },
  { id: 'sea_biscay', name: 'Biskay Körfezi', region: 'Atlantik', lon: -5.2, lat: 45.5, radiusDeg: 3.2 },
  { id: 'sea_norwegian', name: 'Norveç Denizi', region: 'Kuzey', lon: 2.5, lat: 66.5, radiusDeg: 4.5 },

  // Orta Doğu & Hint Okyanusu
  { id: 'sea_red', name: 'Kızıldeniz', region: 'Orta Doğu', lon: 38.6, lat: 20.5, radiusDeg: 2.4 },
  { id: 'sea_persian', name: 'Basra Körfezi', region: 'Orta Doğu', lon: 51.4, lat: 26.8, radiusDeg: 1.8 },
  { id: 'sea_arabian', name: 'Umman Denizi', region: 'Hint Okyanusu', lon: 63.5, lat: 16.5, radiusDeg: 5.5 },
  { id: 'sea_bengal', name: 'Bengal Körfezi', region: 'Hint Okyanusu', lon: 88.0, lat: 14.0, radiusDeg: 5.2 },
  { id: 'sea_indian', name: 'Hint Okyanusu', region: 'Okyanus', lon: 74.0, lat: -8.0, radiusDeg: 8.0 },

  // Asya-Pasifik & Amerika Okyanusları
  { id: 'sea_south_china', name: 'Güney Çin Denizi', region: 'Pasifik', lon: 114.2, lat: 14.5, radiusDeg: 4.6 },
  { id: 'sea_east_china', name: 'Doğu Çin Denizi', region: 'Pasifik', lon: 125.5, lat: 29.0, radiusDeg: 3.2 },
  { id: 'sea_japan', name: 'Japon Denizi', region: 'Pasifik', lon: 134.5, lat: 40.0, radiusDeg: 3.2 },
  { id: 'sea_west_pacific', name: 'Batı Pasifik', region: 'Okyanus', lon: 148.0, lat: 24.0, radiusDeg: 8.0 },
  { id: 'sea_north_atlantic', name: 'Kuzey Atlantik', region: 'Okyanus', lon: -38.0, lat: 38.0, radiusDeg: 9.0 },
  { id: 'sea_caribbean', name: 'Karayip Denizi', region: 'Amerika', lon: -75.0, lat: 15.5, radiusDeg: 4.5 },
  { id: 'sea_gulf_mexico', name: 'Meksika Körfezi', region: 'Amerika', lon: -90.0, lat: 25.0, radiusDeg: 4.0 },
  { id: 'sea_south_atlantic', name: 'Güney Atlantik', region: 'Okyanus', lon: -22.0, lat: -22.0, radiusDeg: 9.0 },
];

export const SEA_ZONE_BY_ID: Record<string, SeaZoneDef> = Object.fromEntries(
  SEA_ZONES.map((z) => [z.id, z])
);

const TURKEY_PORT_OFFSHORE_MAP: Record<
  string,
  { seaZoneId: string; seaZoneName: string; lon: number; lat: number }
> = {
  tur_istanbul: {
    seaZoneId: 'sea_west_black',
    seaZoneName: 'Batı Karadeniz (İstanbul Boğazı Açığı)',
    lon: 29.45,
    lat: 41.65,
  },
  tur_kocaeli: {
    seaZoneId: 'sea_west_black',
    seaZoneName: 'Batı Karadeniz (Boğaz & Donanma Açığı)',
    lon: 30.85,
    lat: 42.25,
  },
  tur_izmir: {
    seaZoneId: 'sea_north_aegean',
    seaZoneName: 'Kuzey Ege (İzmir Açığı)',
    lon: 25.85,
    lat: 38.65,
  },
  tur_mersin: {
    seaZoneId: 'sea_east_med',
    seaZoneName: 'Doğu Akdeniz (Mersin & Aksaz Açığı)',
    lon: 33.85,
    lat: 35.85,
  },
};

function degDistSq(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const dx = (lon2 - lon1) * Math.cos(((lat1 + lat2) * 0.5 * Math.PI) / 180);
  const dy = lat2 - lat1;
  return dx * dx + dy * dy;
}

/**
 * Checks against Natural Earth 50m world polygons whether a lon/lat point is open water (sea/ocean).
 * Note: Marmara inland sea center (28.1..29.1, 40.55..40.88) is explicitly recognized as navigable sea
 * even at 50m vector simplification scale.
 */
export function isWaterLonLat(lon: number, lat: number): boolean {
  if (lon >= 27.2 && lon <= 29.35 && lat >= 40.42 && lat <= 40.92) {
    // Sea of Marmara navigable corridor
    const distMarmara = Math.hypot((lon - 28.42) * 0.9, (lat - 40.72) * 2.2);
    if (distMarmara <= 0.65) return true;
  }
  const shapes = getWorldCountryShapes();
  const [wx, wy] = lonLatToWorld(lon, lat);
  return pickWorldCountryShape(wx, wy, shapes) === null;
}

export function findNearestSeaZone(lon: number, lat: number): SeaZoneDef {
  let best = SEA_ZONES[0];
  let bestD = Infinity;
  for (const zone of SEA_ZONES) {
    const d = degDistSq(lon, lat, zone.lon, zone.lat);
    if (d < bestD) {
      bestD = d;
      best = zone;
    }
  }
  return best;
}

export function pickSeaZoneAtLonLat(lon: number, lat: number): SeaZoneDef | null {
  if (!isWaterLonLat(lon, lat)) return null;
  return findNearestSeaZone(lon, lat);
}

/**
 * Resolves a guaranteed offshore water coordinate for naval deployment from any coastal port/country.
 */
export function resolveOffshoreSeaAnchor(
  lon: number,
  lat: number,
  baseId?: string
): { seaZoneId: string; seaZoneName: string; lon: number; lat: number } {
  if (baseId && TURKEY_PORT_OFFSHORE_MAP[baseId]) {
    return TURKEY_PORT_OFFSHORE_MAP[baseId];
  }

  if (isWaterLonLat(lon, lat)) {
    const nearest = findNearestSeaZone(lon, lat);
    return {
      seaZoneId: nearest.id,
      seaZoneName: nearest.name,
      lon: Number(lon.toFixed(2)),
      lat: Number(lat.toFixed(2)),
    };
  }

  // Spiral outward from the coastal province center to find the nearest true open water point
  const radii = [0.65, 1.15, 1.8, 2.6, 3.6, 4.8, 6.2];
  const bearings = 16;
  for (const r of radii) {
    for (let i = 0; i < bearings; i++) {
      const ang = (i / bearings) * Math.PI * 2;
      const candLon = Math.max(-177, Math.min(177, lon + Math.cos(ang) * r * 1.15));
      const candLat = Math.max(-54, Math.min(72, lat + Math.sin(ang) * r));
      if (isWaterLonLat(candLon, candLat)) {
        const nearest = findNearestSeaZone(candLon, candLat);
        return {
          seaZoneId: nearest.id,
          seaZoneName: nearest.name,
          lon: Number(candLon.toFixed(2)),
          lat: Number(candLat.toFixed(2)),
        };
      }
    }
  }

  const fallback = findNearestSeaZone(lon, lat);
  return {
    seaZoneId: fallback.id,
    seaZoneName: fallback.name,
    lon: fallback.lon,
    lat: fallback.lat,
  };
}

/**
 * Checks whether a straight route between two coordinates traverses open sea (for naval embarkation markers).
 */
export function routeCrossesOpenSea(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number
): boolean {
  let waterHits = 0;
  const steps = 8;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const lon = lon1 + (lon2 - lon1) * t;
    const lat = lat1 + (lat2 - lat1) * t;
    if (isWaterLonLat(lon, lat)) {
      waterHits += 1;
    }
  }
  return waterHits >= 2;
}
