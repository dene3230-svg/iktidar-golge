import { isPointInPolygon, lonLatToWorld, WORLD_HEIGHT, WORLD_WIDTH } from './mapEngine';

export interface CompactAdmin1Entry {
  i: string;
  n: string;
  c: string;
  a2: string;
  cn: string;
  p: [number, number];
  t: number;
  r: number[][];
}

export interface CompactAdmin1Dataset {
  v: number;
  w: number;
  h: number;
  scale: number;
  provinces: CompactAdmin1Entry[];
}

export interface Admin1ProvinceShape {
  id: string;
  name: string;
  /** Precomputed `${countryIso3}|${normalizedName}` key for zero-allocation frame lookups */
  normKey: string;
  countryIso3: string;
  countryIso2: string;
  countryName: string;
  lon: number;
  lat: number;
  centerX: number;
  centerY: number;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
  area: number;
  shadeOffset: number;
  rings: [number, number][][];
  path2d: Path2D | null;
}

export interface Admin1SpatialIndex {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  provinces: Admin1ProvinceShape[];
  /** Grid cells storing indices into `provinces` (ordered largest -> smallest area) */
  cells: number[][];
  /** Reusable dedup stamp table for zero-allocation viewport queries */
  stamps: Uint32Array;
  currentStamp: number;
}

export function normalizeAdmin1NameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export const NATURAL_EARTH_ADMIN1_FALLBACK_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

const ISO3_TO_TURKISH_COUNTRY: Record<string, string> = {
  TUR: 'Türkiye',
  USA: 'ABD',
  RUS: 'Rusya',
  CHN: 'Çin',
  DEU: 'Almanya',
  FRA: 'Fransa',
  GBR: 'Birleşik Krallık',
  IRN: 'İran',
  IRQ: 'Irak',
  SYR: 'Suriye',
  GRC: 'Yunanistan',
  BGR: 'Bulgaristan',
  GEO: 'Gürcistan',
  AZE: 'Azerbaycan',
  ARM: 'Ermenistan',
  UKR: 'Ukrayna',
  ITA: 'İtalya',
  ESP: 'İspanya',
  POL: 'Polonya',
  SAU: 'Suudi Arabistan',
  EGY: 'Mısır',
  KAZ: 'Kazakistan',
  IND: 'Hindistan',
  JPN: 'Japonya',
  BRA: 'Brezilya',
  CAN: 'Kanada',
  AUS: 'Avustralya',
  MEX: 'Meksika',
  ARG: 'Arjantin',
  PAK: 'Pakistan',
  IDN: 'Endonezya',
  NGA: 'Nijerya',
  ZAF: 'Güney Afrika',
  ETH: 'Etiyopya',
  DZA: 'Cezayir',
  MAR: 'Fas',
  LBY: 'Libya',
  SDN: 'Sudan',
  NOR: 'Norveç',
  SWE: 'İsveç',
  FIN: 'Finlandiya',
  ROU: 'Romanya',
  SRB: 'Sırbistan',
  HUN: 'Macaristan',
  AUT: 'Avusturya',
  CHE: 'İsviçre',
  NLD: 'Hollanda',
  BEL: 'Belçika',
  PRT: 'Portekiz',
  KOR: 'Güney Kore',
  PRK: 'Kuzey Kore',
  VNM: 'Vietnam',
  THA: 'Tayland',
  ISR: 'İsrail',
  JOR: 'Ürdün',
  LBN: 'Lübnan',
  YEM: 'Yemen',
  OMN: 'Umman',
  ARE: 'Birleşik Arap Emirlikleri',
  QAT: 'Katar',
  KWT: 'Kuveyt',
  UZB: 'Özbekistan',
  TKM: 'Türkmenistan',
  KGZ: 'Kırgızistan',
  AFG: 'Afganistan',
  MNG: 'Moğolistan',
};

const ISO3_FALLBACK_COLORS: Record<string, string> = {
  TUR: '#b03a2e',
  USA: '#3a4f8a',
  RUS: '#274472',
  CHN: '#c2522d',
  DEU: '#2f6d65',
  FRA: '#2d5ea8',
  GBR: '#8a2b3b',
  IRN: '#2d8c4a',
  IRQ: '#4c8c72',
  SYR: '#689984',
  GRC: '#3876ad',
  BGR: '#2d7548',
  GEO: '#7a7430',
  AZE: '#2582a8',
  ARM: '#855a3b',
  UKR: '#9ca33e',
  ITA: '#2f8255',
  ESP: '#829e2e',
  POL: '#ba5e32',
  SAU: '#286e3b',
  EGY: '#b89b4f',
  KAZ: '#1f9996',
  IND: '#bf8c22',
  JPN: '#b5563b',
  BRA: '#26853c',
  CAN: '#994726',
  AUS: '#5d5380',
  MEX: '#2d7d59',
  ARG: '#528db0',
  PAK: '#25572c',
  IDN: '#8f3926',
  NGA: '#387d63',
  ZAF: '#5a7836',
  DZA: '#2c7040',
  LBY: '#738f2c',
  MAR: '#9e442c',
  SDN: '#67948f',
  ETH: '#2c5a99',
  NOR: '#294885',
  SWE: '#376da8',
  FIN: '#6f9cb0',
  ROU: '#7a6c39',
  AFG: '#6ba863',
  MNG: '#5cb084',
  UZB: '#2a8c88',
  TKM: '#499e70',
};

const HASH_PALETTE = [
  '#37627d',
  '#41735a',
  '#7d5438',
  '#565285',
  '#7a4254',
  '#5b7539',
  '#38757a',
  '#826939',
  '#435b8a',
  '#784c3a',
];

export function resolveAdmin1BaseColor(iso3: string): string {
  if (ISO3_FALLBACK_COLORS[iso3]) return ISO3_FALLBACK_COLORS[iso3];
  let h = 0;
  for (let i = 0; i < iso3.length; i++) {
    h = (h * 31 + iso3.charCodeAt(i)) >>> 0;
  }
  return HASH_PALETTE[h % HASH_PALETTE.length];
}

export function getTurkishCountryName(iso3: string, fallbackAdmin: string): string {
  return ISO3_TO_TURKISH_COUNTRY[iso3] ?? fallbackAdmin;
}

const shadeColorCache = new Map<string, string>();

/** Lightens or darkens a hex color by a subtle tonal step (-2..+2) for neighboring Admin-1 contrast (memoized) */
export function applyProvinceShade(hex: string, shadeOffset: number): string {
  if (!shadeOffset) return hex;
  const cacheKey = `${hex}|${shadeOffset}`;
  const cached = shadeColorCache.get(cacheKey);
  if (cached) return cached;

  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const delta = shadeOffset * 9;
  const r = Math.max(12, Math.min(242, ((num >> 16) & 255) + delta));
  const g = Math.max(12, Math.min(242, ((num >> 8) & 255) + delta));
  const b = Math.max(12, Math.min(242, (num & 255) + delta));
  const out = `rgb(${r}, ${g}, ${b})`;
  shadeColorCache.set(cacheKey, out);
  return out;
}

function computeRingAreaAndCentroid(ring: [number, number][]): {
  area: number;
  cx: number;
  cy: number;
} {
  let area = 0;
  let cx = 0;
  let cy = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % n];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  area *= 0.5;
  const absArea = Math.abs(area);
  if (absArea < 1e-4) {
    let sx = 0;
    let sy = 0;
    for (const [x, y] of ring) {
      sx += x;
      sy += y;
    }
    return { area: 0, cx: sx / Math.max(1, n), cy: sy / Math.max(1, n) };
  }
  return { area: absArea, cx: cx / (6 * area), cy: cy / (6 * area) };
}

export function decodeCompactAdmin1Dataset(dataset: CompactAdmin1Dataset): Admin1ProvinceShape[] {
  const scaleInv = 1 / (dataset.scale || 10);
  const canUsePath2D = typeof Path2D !== 'undefined';
  const result: Admin1ProvinceShape[] = [];

  for (const entry of dataset.provinces) {
    const rings: [number, number][][] = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let totalArea = 0;
    let largestArea = -1;
    let bestCx = 0;
    let bestCy = 0;

    const path2d = canUsePath2D ? new Path2D() : null;

    for (const flat of entry.r) {
      if (flat.length < 6) continue;
      const ring: [number, number][] = [];
      let qx = flat[0];
      let qy = flat[1];
      let wx = qx * scaleInv;
      let wy = qy * scaleInv;
      ring.push([wx, wy]);
      if (wx < minX) minX = wx;
      if (wy < minY) minY = wy;
      if (wx > maxX) maxX = wx;
      if (wy > maxY) maxY = wy;
      if (path2d) path2d.moveTo(wx, wy);

      for (let i = 2; i < flat.length; i += 2) {
        qx += flat[i];
        qy += flat[i + 1];
        wx = qx * scaleInv;
        wy = qy * scaleInv;
        ring.push([wx, wy]);
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
        if (path2d) path2d.lineTo(wx, wy);
      }
      if (path2d) path2d.closePath();

      const m = computeRingAreaAndCentroid(ring);
      totalArea += m.area;
      if (m.area > largestArea) {
        largestArea = m.area;
        bestCx = m.cx;
        bestCy = m.cy;
      }
      rings.push(ring);
    }

    if (rings.length === 0) continue;

    // Prefer ring centroid inside the main polygon so label placement is always centered cleanly
    const [lon, lat] = entry.p;
    const [projX, projY] = lonLatToWorld(lon, lat);
    const centerX =
      bestCx >= minX && bestCx <= maxX && bestCy >= minY && bestCy <= maxY ? bestCx : projX;
    const centerY =
      bestCx >= minX && bestCx <= maxX && bestCy >= minY && bestCy <= maxY ? bestCy : projY;

    result.push({
      id: entry.i,
      name: entry.n,
      normKey: `${entry.c}|${normalizeAdmin1NameKey(entry.n)}`,
      countryIso3: entry.c,
      countryIso2: entry.a2,
      countryName: getTurkishCountryName(entry.c, entry.cn),
      lon,
      lat,
      centerX,
      centerY,
      bbox: { minX, minY, maxX, maxY },
      area: totalArea,
      shadeOffset: entry.t,
      rings,
      path2d,
    });
  }

  // Sort descending by area so collision-aware label rendering naturally prioritizes major provinces first
  result.sort((a, b) => b.area - a.area);
  return result;
}

/** Decode raw Natural Earth GeoJSON fallback directly if compact file is unavailable */
function decodeRawGeoJsonAdmin1(fc: {
  features: Array<{
    properties?: Record<string, unknown>;
    geometry?: { type: string; coordinates: unknown };
  }>;
}): Admin1ProvinceShape[] {
  const canUsePath2D = typeof Path2D !== 'undefined';
  const out: Admin1ProvinceShape[] = [];
  let idx = 0;

  for (const feat of fc.features) {
    const p = feat.properties ?? {};
    const iso3 = String(p.adm0_a3 ?? p.sov_a3 ?? '');
    if (!iso3 || iso3 === 'ATA' || !feat.geometry) continue;

    const rawRings: [number, number][][] = [];
    if (feat.geometry.type === 'Polygon') {
      const coords = feat.geometry.coordinates as [number, number][][];
      if (coords[0]) rawRings.push(coords[0]);
    } else if (feat.geometry.type === 'MultiPolygon') {
      const polys = feat.geometry.coordinates as [number, number][][][];
      for (const poly of polys) {
        if (poly[0]) rawRings.push(poly[0]);
      }
    }
    if (rawRings.length === 0) continue;

    const rings: [number, number][][] = [];
    const path2d = canUsePath2D ? new Path2D() : null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let totalArea = 0;
    let largestArea = -1;
    let bestCx = WORLD_WIDTH * 0.5;
    let bestCy = WORLD_HEIGHT * 0.5;

    for (const r of rawRings.slice(0, 2)) {
      const wRing = r.map(([lon, lat]) => lonLatToWorld(lon, lat));
      if (wRing.length < 3) continue;
      if (path2d) {
        path2d.moveTo(wRing[0][0], wRing[0][1]);
        for (let i = 1; i < wRing.length; i++) {
          path2d.lineTo(wRing[i][0], wRing[i][1]);
        }
        path2d.closePath();
      }
      for (const [wx, wy] of wRing) {
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
      }
      const m = computeRingAreaAndCentroid(wRing);
      totalArea += m.area;
      if (m.area > largestArea) {
        largestArea = m.area;
        bestCx = m.cx;
        bestCy = m.cy;
      }
      rings.push(wRing);
    }

    if (rings.length === 0) continue;
    const name = String(p.name_tr ?? p.name ?? p.admin ?? 'Bölge');
    const iso2 = String(p.iso_a2 ?? '');
    const admin = String(p.admin ?? iso3);
    const id = `a1_raw_${iso3.toLowerCase()}_${idx++}`;

    out.push({
      id,
      name,
      normKey: `${iso3}|${normalizeAdmin1NameKey(name)}`,
      countryIso3: iso3,
      countryIso2: iso2,
      countryName: getTurkishCountryName(iso3, admin),
      lon: typeof p.longitude === 'number' ? p.longitude : ((bestCx / WORLD_WIDTH) * 360 - 180),
      lat: typeof p.latitude === 'number' ? p.latitude : (78 - (bestCy / WORLD_HEIGHT) * 134),
      centerX: bestCx,
      centerY: bestCy,
      bbox: { minX, minY, maxX, maxY },
      area: totalArea,
      shadeOffset: (idx % 5) - 2,
      rings,
      path2d,
    });
  }

  out.sort((a, b) => b.area - a.area);
  return out;
}

/**
 * Builds a uniform 2D spatial hash grid (36x18 cells) over all Admin-1 provinces so
 * zoomed-in frames and pointer hit-tests never linearly scan all 4,438 global shapes.
 */
export function buildAdmin1SpatialIndex(
  provinces: Admin1ProvinceShape[],
  cols = 36,
  rows = 18
): Admin1SpatialIndex {
  const cellW = WORLD_WIDTH / cols;
  const cellH = WORLD_HEIGHT / rows;
  const cells: number[][] = Array.from({ length: cols * rows }, () => []);

  for (let i = 0; i < provinces.length; i++) {
    const b = provinces[i].bbox;
    const c0 = Math.max(0, Math.min(cols - 1, Math.floor(b.minX / cellW)));
    const c1 = Math.max(0, Math.min(cols - 1, Math.floor(b.maxX / cellW)));
    const r0 = Math.max(0, Math.min(rows - 1, Math.floor(b.minY / cellH)));
    const r1 = Math.max(0, Math.min(rows - 1, Math.floor(b.maxY / cellH)));

    for (let r = r0; r <= r1; r++) {
      const rowOff = r * cols;
      for (let c = c0; c <= c1; c++) {
        cells[rowOff + c].push(i);
      }
    }
  }

  return {
    cols,
    rows,
    cellW,
    cellH,
    provinces,
    cells,
    stamps: new Uint32Array(provinces.length),
    currentStamp: 0,
  };
}

/**
 * Viewport Frustum Culling query: fills `out` with ONLY the deduplicated Admin-1 provinces
 * intersecting `[minX..maxX, minY..maxY]`, completely skipping off-screen continents.
 */
export function queryAdmin1InViewport(
  index: Admin1SpatialIndex,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  out: Admin1ProvinceShape[] = []
): Admin1ProvinceShape[] {
  out.length = 0;
  if (index.provinces.length === 0) return out;

  const c0 = Math.max(0, Math.min(index.cols - 1, Math.floor(minX / index.cellW)));
  const c1 = Math.max(0, Math.min(index.cols - 1, Math.floor(maxX / index.cellW)));
  const r0 = Math.max(0, Math.min(index.rows - 1, Math.floor(minY / index.cellH)));
  const r1 = Math.max(0, Math.min(index.rows - 1, Math.floor(maxY / index.cellH)));

  index.currentStamp += 1;
  if (index.currentStamp >= 0xfffffff0) {
    index.stamps.fill(0);
    index.currentStamp = 1;
  }
  const stamp = index.currentStamp;
  const { stamps, provinces, cells, cols } = index;

  for (let r = r0; r <= r1; r++) {
    const rowOff = r * cols;
    for (let c = c0; c <= c1; c++) {
      const bucket = cells[rowOff + c];
      for (let k = 0; k < bucket.length; k++) {
        const idx = bucket[k];
        if (stamps[idx] === stamp) continue;
        stamps[idx] = stamp;
        const p = provinces[idx];
        if (
          p.bbox.maxX < minX ||
          p.bbox.minX > maxX ||
          p.bbox.maxY < minY ||
          p.bbox.minY > maxY
        ) {
          continue;
        }
        out.push(p);
      }
    }
  }

  return out;
}

let cachedPromise: Promise<Admin1ProvinceShape[]> | null = null;
let cachedAdmin1List: Admin1ProvinceShape[] | null = null;
let cachedSpatialIndex: Admin1SpatialIndex | null = null;

export function getCachedAdmin1Provinces(): Admin1ProvinceShape[] | null {
  return cachedAdmin1List;
}

export function getCachedAdmin1SpatialIndex(): Admin1SpatialIndex | null {
  if (!cachedSpatialIndex && cachedAdmin1List) {
    cachedSpatialIndex = buildAdmin1SpatialIndex(cachedAdmin1List);
  }
  return cachedSpatialIndex;
}

/**
 * Loads the complete global Natural Earth 10m Admin-1 province dataset (~4,438 states & provinces:
 * all 81 Turkish provinces, 50 US states, and every country's internal divisions worldwide).
 * Prefers the pre-quantized local bundle (`/live-data/world-admin1.json`) for sub-100ms offline
 * loading, falling back to the Natural Earth GitHub GeoJSON if needed.
 */
export function loadGlobalAdmin1Provinces(): Promise<Admin1ProvinceShape[]> {
  if (cachedAdmin1List) return Promise.resolve(cachedAdmin1List);
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    try {
      const localRes = await fetch('/live-data/world-admin1.json');
      if (localRes.ok) {
        const json = (await localRes.json()) as CompactAdmin1Dataset;
        const decoded = decodeCompactAdmin1Dataset(json);
        cachedAdmin1List = decoded;
        cachedSpatialIndex = buildAdmin1SpatialIndex(decoded);
        return decoded;
      }
    } catch {
      // Fall through to remote Natural Earth GeoJSON
    }

    try {
      const remoteRes = await fetch(NATURAL_EARTH_ADMIN1_FALLBACK_URL);
      if (remoteRes.ok) {
        const fc = (await remoteRes.json()) as {
          features: Array<{
            properties?: Record<string, unknown>;
            geometry?: { type: string; coordinates: unknown };
          }>;
        };
        const decoded = decodeRawGeoJsonAdmin1(fc);
        cachedAdmin1List = decoded;
        cachedSpatialIndex = buildAdmin1SpatialIndex(decoded);
        return decoded;
      }
    } catch {
      // Ignore if completely offline and local bundle missing
    }

    cachedAdmin1List = [];
    cachedSpatialIndex = buildAdmin1SpatialIndex([]);
    return [];
  })();

  return cachedPromise;
}

/** O(1)-cell spatial-indexed hit-test across all ~4,438 global Admin-1 provinces */
export function pickAdmin1Province(
  wx: number,
  wy: number,
  provinces: Admin1ProvinceShape[],
  spatialIndex?: Admin1SpatialIndex | null
): Admin1ProvinceShape | null {
  const index = spatialIndex ?? cachedSpatialIndex;
  if (index && index.provinces === provinces && provinces.length > 0) {
    const c = Math.max(0, Math.min(index.cols - 1, Math.floor(wx / index.cellW)));
    const r = Math.max(0, Math.min(index.rows - 1, Math.floor(wy / index.cellH)));
    const bucket = index.cells[r * index.cols + c];
    // Iterate smallest provinces first so enclaves (DC, Yalova, city-states) win over enclosing regions
    for (let i = bucket.length - 1; i >= 0; i--) {
      const p = provinces[bucket[i]];
      if (wx < p.bbox.minX || wx > p.bbox.maxX || wy < p.bbox.minY || wy > p.bbox.maxY) continue;
      for (const ring of p.rings) {
        if (isPointInPolygon(wx, wy, ring)) return p;
      }
    }
    return null;
  }

  for (let i = provinces.length - 1; i >= 0; i--) {
    const p = provinces[i];
    if (wx < p.bbox.minX || wx > p.bbox.maxX || wy < p.bbox.minY || wy > p.bbox.maxY) continue;
    for (const ring of p.rings) {
      if (isPointInPolygon(wx, wy, ring)) return p;
    }
  }
  return null;
}
