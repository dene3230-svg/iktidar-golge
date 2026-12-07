import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldTopo50m from 'world-atlas/countries-50m.json';
import { isPointInPolygon, lonLatToWorld } from './mapEngine';
import type { CityData, CountryData } from '../types/game';

export interface WorldCountryShape {
  isoNumeric: string;
  englishName: string;
  turkishName: string;
  baseColor: string;
  /** World-space polygon rings [x, y][] */
  rings: [number, number][][];
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
  labelX: number;
  labelY: number;
  labelAngle: number;
  area: number;
}

export interface ProvincePolygon {
  id: string;
  name: string;
  countryIsoNumeric: string;
  countryId: string | null;
  isPlayableCity: boolean;
  rings: [number, number][][];
  centerX: number;
  centerY: number;
  labelAngle: number;
}

/** Authentic Turkish cartographic names for major countries across the globe */
const TURKISH_NAMES: Record<string, string> = {
  '792': 'TÜRKİYE',
  '840': 'A.B.D.',
  '124': 'KANADA',
  '304': 'GRÖNLAND',
  '484': 'MEKSİKA',
  '076': 'BREZİLYA',
  '032': 'ARJANTİN',
  '170': 'KOLOMBİYA',
  '862': 'VENEZUELA',
  '604': 'PERU',
  '068': 'BOLİVYA',
  '152': 'ŞİLİ',
  '826': 'BİRLEŞİK KRALLIK',
  '250': 'FRANSA',
  '276': 'ALMANYA',
  '380': 'İTALYA',
  '724': 'İSPANYA',
  '616': 'POLONYA',
  '300': 'YUNANİSTAN',
  '100': 'BULGARİSTAN',
  '642': 'ROMANYA',
  '804': 'UKRAYNA',
  '643': 'RUSYA',
  '578': 'NORVEÇ',
  '752': 'İSVEÇ',
  '246': 'FİNLANDİYA',
  '352': 'İZLANDA',
  '818': 'MISIR',
  '434': 'LİBYA',
  '012': 'CEZAYİR',
  '504': 'FAS',
  '729': 'SUDAN',
  '466': 'MALİ',
  '562': 'NİJER',
  '148': 'ÇAD',
  '566': 'NİJERYA',
  '231': 'ETİYOPYA',
  '404': 'KENYA',
  '834': 'TANZANYA',
  '024': 'ANGOLA',
  '516': 'NAMİBYA',
  '710': 'GÜNEY AFRİKA',
  '450': 'MADAGASKAR',
  '180': 'KONGO',
  '682': 'SUUDİ ARABİSTAN',
  '364': 'İRAN',
  '368': 'IRAK',
  '760': 'SURİYE',
  '887': 'YEMEN',
  '512': 'UMMAN',
  '376': 'İSRAİL',
  '400': 'ÜRDÜN',
  '268': 'GÜRCİSTAN',
  '031': 'AZERBAYCAN',
  '051': 'ERMENİSTAN',
  '398': 'KAZAKİSTAN',
  '860': 'ÖZBEKİSTAN',
  '795': 'TÜRKMENİSTAN',
  '496': 'MOĞOLİSTAN',
  '004': 'AFGANİSTAN',
  '586': 'PAKİSTAN',
  '356': 'HİNDİSTAN',
  '156': 'ÇİN',
  '104': 'MYANMAR',
  '764': 'TAYLAND',
  '704': 'VİETNAM',
  '360': 'ENDONEZYA',
  '392': 'JAPONYA',
  '410': 'GÜNEY KORE',
  '408': 'KUZEY KORE',
  '036': 'AVUSTRALYA',
  '554': 'YENİ ZELANDA',
};

/** Saturated matte Age-of-History-inspired country colors matching Screenshot 1 */
const MATTE_COUNTRY_COLORS: Record<string, string> = {
  '792': '#a8331c', // Türkiye (kiremit/kırmızı)
  '364': '#2f9442', // İran (yeşil)
  '643': '#1c3378', // Rusya (koyu lacivert/mavi)
  '156': '#bd4019', // Çin (turuncu/kiremit)
  '398': '#1c9c99', // Kazakistan (turkuaz)
  '496': '#65c490', // Moğolistan (mint)
  '356': '#c28c19', // Hindistan (hardal/altın)
  '586': '#1c4220', // Pakistan (koyu yeşil)
  '004': '#85c470', // Afganistan (açık yeşil)
  '682': '#2d6935', // Suudi Arabistan (orman yeşili)
  '818': '#bfa158', // Mısır (kum/altın)
  '434': '#7c9624', // Libya (zeytin)
  '012': '#2b6b32', // Cezayir (koyu yeşil)
  '729': '#78a6a0', // Sudan (gri-turkuaz)
  '148': '#8fb36b', // Çad
  '466': '#8c3b4a', // Mali
  '562': '#bd591c', // Nijer
  '566': '#427d70', // Nijerya
  '231': '#21549e', // Etiyopya
  '076': '#238231', // Brezilya (zengin yeşil)
  '032': '#669eb5', // Arjantin
  '170': '#8aa828', // Kolombiya
  '604': '#a62626', // Peru
  '840': '#3d3b6e', // ABD (koyu indigo)
  '124': '#9e3f14', // Kanada (yanık sienna)
  '304': '#d6dedb', // Grönland (açık buz grisi)
  '250': '#2858a8', // Fransa
  '276': '#2f6b5f', // Almanya
  '616': '#bd5d28', // Polonya
  '804': '#a8ab3c', // Ukrayna (zeytin sarısı)
  '826': '#872330', // Birleşik Krallık
  '724': '#789e26', // İspanya
  '380': '#2f7d4d', // İtalya
  '100': '#2b6b3b', // Bulgaristan (yeşil - 2. görsel)
  '760': '#7db095', // Suriye (soluk yeşil - 2. görsel)
  '368': '#639e7a', // Irak (açık yeşil - 2. görsel)
  '268': '#736c28', // Gürcistan (zeytin - 2. görsel)
  '031': '#2680a6', // Azerbaycan
  '300': '#3874a8', // Yunanistan
  '642': '#7d6b34', // Romanya
  '578': '#243c7a', // Norveç
  '752': '#386ca6', // İsveç
  '246': '#94b5a8', // Finlandiya
  '392': '#b85c38', // Japonya
  '036': '#60557d', // Avustralya
  '360': '#8a2f1d', // Endonezya
  '860': '#288f8a', // Özbekistan
  '795': '#4fa876', // Türkmenistan
};

const FALLBACK_MATTE_PALETTE = [
  '#3e6b48',
  '#8c582b',
  '#385d85',
  '#7d3d4a',
  '#6c7a32',
  '#467873',
  '#8a6b3a',
  '#5a4b73',
  '#964832',
  '#4f6b36',
];

/** Ambient neighboring district seeds so close-up view around Turkey & neighbors looks richly subdivided */
const AMBIENT_NEIGHBOR_SEEDS: Record<string, { id: string; name: string; lon: number; lat: number }[]> = {
  '100': [
    { id: 'bg_sofia', name: 'Sofya', lon: 23.32, lat: 42.69 },
    { id: 'bg_sliven', name: 'Sliven', lon: 26.32, lat: 42.68 },
    { id: 'bg_varna', name: 'Varna', lon: 27.91, lat: 43.21 },
    { id: 'bg_haskovo', name: 'Haskovo', lon: 25.55, lat: 41.93 },
    { id: 'bg_yambol', name: 'Yambol', lon: 26.5, lat: 42.48 },
  ],
  '760': [
    { id: 'sy_aleppo', name: 'Halep', lon: 37.16, lat: 36.2 },
    { id: 'sy_afrin', name: 'Afrin', lon: 36.86, lat: 36.51 },
    { id: 'sy_raqqa', name: 'Rakka', lon: 39.01, lat: 35.95 },
    { id: 'sy_damascus', name: 'Şam', lon: 36.29, lat: 33.51 },
    { id: 'sy_hasakah', name: 'Haseke', lon: 40.74, lat: 36.5 },
  ],
  '368': [
    { id: 'iq_mosul', name: 'Musul', lon: 43.13, lat: 36.34 },
    { id: 'iq_erbil', name: 'Erbil', lon: 44.01, lat: 36.19 },
    { id: 'iq_baghdad', name: 'Bağdat', lon: 44.36, lat: 33.31 },
    { id: 'iq_basra', name: 'Basra', lon: 47.78, lat: 30.5 },
  ],
  '268': [
    { id: 'ge_batumi', name: 'Batum', lon: 41.63, lat: 41.61 },
    { id: 'ge_poti', name: 'Poti', lon: 41.67, lat: 42.15 },
    { id: 'ge_tbilisi', name: 'Tiflis', lon: 44.82, lat: 41.71 },
  ],
};

function computeRingMetrics(ring: [number, number][]): {
  area: number;
  cx: number;
  cy: number;
  angle: number;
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
    const avgX = ring.reduce((s, p) => s + p[0], 0) / Math.max(1, n);
    const avgY = ring.reduce((s, p) => s + p[1], 0) / Math.max(1, n);
    return { area: 0, cx: avgX, cy: avgY, angle: 0 };
  }
  cx /= 6 * area;
  cy /= 6 * area;

  // Principal axis via covariance of vertices for natural map typography rotation
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const [x, y] of ring) {
    const dx = x - cx;
    const dy = y - cy;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  let angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  // Keep text readable (never upside down) and softly damped
  if (angle > Math.PI * 0.48) angle -= Math.PI;
  if (angle < -Math.PI * 0.48) angle += Math.PI;
  // Slightly dampen extreme angles for very chunky shapes
  const aspectRatio = Math.max(cxx, cyy) / Math.max(1e-3, Math.min(cxx, cyy));
  if (aspectRatio < 1.5) angle *= 0.35;

  return { area: absArea, cx, cy, angle };
}

/**
 * Sutherland-Hodgman polygon half-plane clipper:
 * Keeps points where (p - mid) · normal <= 0.
 * Pure, deterministic, fast — produces watertight Voronoi province polygons clipped to real coastlines.
 */
export function clipPolygonByHalfPlane(
  poly: [number, number][],
  midX: number,
  midY: number,
  nx: number,
  ny: number
): [number, number][] {
  if (poly.length < 3) return [];
  const out: [number, number][] = [];

  const evalDist = (p: [number, number]) => (p[0] - midX) * nx + (p[1] - midY) * ny;

  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const dCurr = evalDist(curr);
    const dPrev = evalDist(prev);
    const currIn = dCurr <= 0;
    const prevIn = dPrev <= 0;

    if (currIn !== prevIn) {
      const t = dPrev / (dPrev - dCurr + 1e-12);
      out.push([prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1])]);
    }
    if (currIn) {
      out.push(curr);
    }
  }

  return out;
}

let cachedShapes: WorldCountryShape[] | null = null;

export function getWorldCountryShapes(): WorldCountryShape[] {
  if (cachedShapes) return cachedShapes;

  const topo = worldTopo50m as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const fc = feature(topo, topo.objects.countries);

  const shapes: WorldCountryShape[] = [];

  for (const feat of fc.features) {
    const isoNumeric = String(feat.id ?? '').padStart(3, '0');
    // Skip Antarctica for clean tactical framing
    if (isoNumeric === '010') continue;

    const englishName = feat.properties?.name ?? isoNumeric;
    const turkishName = TURKISH_NAMES[isoNumeric] ?? englishName.toUpperCase();
    const colorIdx = (parseInt(isoNumeric, 10) || englishName.length) % FALLBACK_MATTE_PALETTE.length;
    const baseColor = MATTE_COUNTRY_COLORS[isoNumeric] ?? FALLBACK_MATTE_PALETTE[colorIdx];

    const geom = feat.geometry;
    if (!geom) continue;

    const rawRings: [number, number][][] = [];
    if (geom.type === 'Polygon') {
      if (geom.coordinates[0]) rawRings.push(geom.coordinates[0] as [number, number][]);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        if (poly[0]) rawRings.push(poly[0] as [number, number][]);
      }
    }

    const rings: [number, number][][] = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let largestArea = -1;
    let bestCx = 0;
    let bestCy = 0;
    let bestAngle = 0;
    let totalArea = 0;

    for (const rawRing of rawRings) {
      let crossesDateLine = false;
      for (let i = 1; i < rawRing.length; i++) {
        if (Math.abs(rawRing[i][0] - rawRing[i - 1][0]) > 180) {
          crossesDateLine = true;
          break;
        }
      }

      let normalizedRing = rawRing;
      if (crossesDateLine) {
        // Count how many vertices are in Eastern vs Western hemisphere and clamp the minority wrap-around tip
        let eastCount = 0;
        let westCount = 0;
        for (const [lon] of rawRing) {
          if (lon >= 0) eastCount++;
          else westCount++;
        }
        const keepEast = eastCount >= westCount;
        normalizedRing = rawRing.map(([lon, lat]) => {
          if (keepEast && lon < -140) return [180, lat] as [number, number];
          if (!keepEast && lon > 140) return [-180, lat] as [number, number];
          return [lon, lat] as [number, number];
        });
      }

      const rawWorldRing: [number, number][] = normalizedRing.map(([lon, lat]) =>
        lonLatToWorld(lon, lat)
      );
      const worldRing: [number, number][] = [];
      for (let i = 0; i < rawWorldRing.length; i++) {
        const pt = rawWorldRing[i];
        if (worldRing.length === 0 || i === rawWorldRing.length - 1) {
          worldRing.push(pt);
        } else {
          const prev = worldRing[worldRing.length - 1];
          const dx = pt[0] - prev[0];
          const dy = pt[1] - prev[1];
          if (dx * dx + dy * dy >= 0.36) {
            worldRing.push(pt);
          }
        }
      }
      if (worldRing.length < 3) continue;

      for (const [wx, wy] of worldRing) {
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
      }

      const metrics = computeRingMetrics(worldRing);
      totalArea += metrics.area;
      if (metrics.area > largestArea) {
        largestArea = metrics.area;
        bestCx = metrics.cx;
        bestCy = metrics.cy;
        bestAngle = metrics.angle;
      }

      rings.push(worldRing);
    }

    if (rings.length === 0) continue;

    shapes.push({
      isoNumeric,
      englishName,
      turkishName,
      baseColor,
      rings,
      bbox: { minX, minY, maxX, maxY },
      labelX: bestCx,
      labelY: bestCy,
      labelAngle: bestAngle,
      area: totalArea,
    });
  }

  cachedShapes = shapes;
  return shapes;
}

/**
 * Builds watertight Voronoi province/district polygons clipped strictly inside
 * each country's real TopoJSON coastlines.
 */
export function buildAllProvincePolygons(
  countries: CountryData[],
  cities: CityData[]
): ProvincePolygon[] {
  const shapes = getWorldCountryShapes();
  const countryByIso = new Map<string, CountryData>();
  for (const c of countries) {
    countryByIso.set(c.isoNumeric, c);
  }

  const citiesByCountry = new Map<string, CityData[]>();
  for (const city of cities) {
    const arr = citiesByCountry.get(city.countryId) ?? [];
    arr.push(city);
    citiesByCountry.set(city.countryId, arr);
  }

  const result: ProvincePolygon[] = [];

  for (const shape of shapes) {
    const playableCountry = countryByIso.get(shape.isoNumeric);
    let seeds: { id: string; name: string; wx: number; wy: number; isPlayable: boolean }[] = [];

    if (playableCountry) {
      const cCities = citiesByCountry.get(playableCountry.id) ?? [];
      seeds = cCities.map((c) => {
        const [wx, wy] = lonLatToWorld(c.lon, c.lat);
        return { id: c.id, name: c.name, wx, wy, isPlayable: true };
      });
    } else if (AMBIENT_NEIGHBOR_SEEDS[shape.isoNumeric]) {
      seeds = AMBIENT_NEIGHBOR_SEEDS[shape.isoNumeric].map((s) => {
        const [wx, wy] = lonLatToWorld(s.lon, s.lat);
        return { id: s.id, name: s.name, wx, wy, isPlayable: false };
      });
    }

    if (seeds.length === 0) continue;

    // Only subdivide the 3 largest rings of a country to keep rendering ultra-fast
    const ringsSorted = [...shape.rings]
      .map((r) => ({ r, area: computeRingMetrics(r).area }))
      .sort((a, b) => b.area - a.area)
      .slice(0, 3)
      .map((item) => item.r);

    for (let i = 0; i < seeds.length; i++) {
      const seedA = seeds[i];
      const clippedRings: [number, number][][] = [];

      for (const ring of ringsSorted) {
        let poly = ring;
        for (let j = 0; j < seeds.length; j++) {
          if (i === j) continue;
          const seedB = seeds[j];
          const midX = (seedA.wx + seedB.wx) * 0.5;
          const midY = (seedA.wy + seedB.wy) * 0.5;
          const nx = seedB.wx - seedA.wx;
          const ny = seedB.wy - seedA.wy;
          poly = clipPolygonByHalfPlane(poly, midX, midY, nx, ny);
          if (poly.length < 3) break;
        }
        if (poly.length >= 3) {
          clippedRings.push(poly);
        }
      }

      if (clippedRings.length === 0) continue;

      // Pick largest clipped piece for label placement
      let bestM = computeRingMetrics(clippedRings[0]);
      for (let k = 1; k < clippedRings.length; k++) {
        const m = computeRingMetrics(clippedRings[k]);
        if (m.area > bestM.area) bestM = m;
      }

      result.push({
        id: seedA.id,
        name: seedA.name,
        countryIsoNumeric: shape.isoNumeric,
        countryId: playableCountry?.id ?? null,
        isPlayableCity: seedA.isPlayable,
        rings: clippedRings,
        centerX: bestM.cx,
        centerY: bestM.cy,
        labelAngle: bestM.angle * 0.65,
      });
    }
  }

  return result;
}

export function pickWorldCountryShape(
  wx: number,
  wy: number,
  shapes: WorldCountryShape[]
): WorldCountryShape | null {
  for (const s of shapes) {
    if (wx < s.bbox.minX || wx > s.bbox.maxX || wy < s.bbox.minY || wy > s.bbox.maxY) continue;
    for (const ring of s.rings) {
      if (isPointInPolygon(wx, wy, ring)) return s;
    }
  }
  return null;
}

export function pickProvincePolygon(
  wx: number,
  wy: number,
  provinces: ProvincePolygon[]
): ProvincePolygon | null {
  for (const p of provinces) {
    for (const ring of p.rings) {
      if (isPointInPolygon(wx, wy, ring)) return p;
    }
  }
  return null;
}
