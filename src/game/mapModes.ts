import type { CountryData, MapModeId } from '../types/game';

export interface MapModeLegendItem {
  color: string;
  label: string;
}

export interface MapModeMeta {
  id: MapModeId;
  shortLabel: string;
  title: string;
  description: string;
  legend: MapModeLegendItem[];
}

export const MAP_MODES: MapModeMeta[] = [
  {
    id: 'political',
    shortLabel: 'Siyasi',
    title: 'Siyasi Harita',
    description: 'Ulusal sınırlar ve devlet renkleri',
    legend: [
      { color: '#38bdf8', label: 'Seçili / Oyuncu Sınırı' },
      { color: '#a8331c', label: 'Ulusal Topraklar' },
      { color: '#eab308', label: 'Başkentler' },
    ],
  },
  {
    id: 'diplomacy',
    shortLabel: 'Diplomasi',
    title: 'Diplomasi Haritası',
    description: 'Seçili ülkenin müttefiklik ve ilişki haritası',
    legend: [
      { color: '#2563eb', label: 'Seçili Ülke' },
      { color: '#15803d', label: 'Müttefik' },
      { color: '#4ade80', label: 'Dost (+50)' },
      { color: '#2dd4bf', label: 'Ortak (+10)' },
      { color: '#64748b', label: 'Tarafsız' },
      { color: '#ea580c', label: 'Gergin' },
      { color: '#991b1b', label: 'Düşman' },
    ],
  },
  {
    id: 'population',
    shortLabel: 'Nüfus',
    title: 'Nüfus Haritası',
    description: 'Ülke ve eyalet toplam nüfus yoğunluğu',
    legend: [
      { color: '#fef08a', label: 'Düşük (<15M)' },
      { color: '#fbbf24', label: 'Orta (15–50M)' },
      { color: '#f97316', label: 'Yüksek (50–150M)' },
      { color: '#991b1b', label: 'Dev (>150M)' },
    ],
  },
  {
    id: 'growth',
    shortLabel: 'Büyüme',
    title: 'Nüfus Büyüme Haritası',
    description: 'Yıllık nüfus artış ve yaşlanma hızı',
    legend: [
      { color: '#16a34a', label: 'Yüksek (+%1,5+)' },
      { color: '#a3e635', label: 'Dengeli (+%0,1–1,4)' },
      { color: '#ea580c', label: 'Durgun / Azalan' },
      { color: '#dc2626', label: 'Hızlı Küçülme' },
    ],
  },
  {
    id: 'industry',
    shortLabel: 'Sanayi',
    title: 'Sanayi ve Fabrika Haritası',
    description: 'Sivil, Askeri Fabrika ve Tersane yoğunluğu',
    legend: [
      { color: '#1e3a5f', label: 'Düşük Sanayi' },
      { color: '#2563eb', label: 'Gelişen (12–24)' },
      { color: '#7c3aed', label: 'Güçlü (25–49)' },
      { color: '#d97706', label: 'Süper Sanayi (50+)' },
    ],
  },
];

export function getMapModeMeta(mode: MapModeId): MapModeMeta {
  return MAP_MODES.find((m) => m.id === mode) ?? MAP_MODES[0];
}

/** Realistic 2026 baseline population (millions), annual growth (%), and total factories by ISO numeric */
interface WorldCountryMetrics {
  popMillions: number;
  growthPct: number;
  factories: number;
}

const WORLD_DEMOGRAPHICS_BY_ISO: Record<string, WorldCountryMetrics> = {
  // 20 Major Playable Nations
  '792': { popMillions: 85.8, growthPct: 0.68, factories: 28 }, // Türkiye
  '840': { popMillions: 338.0, growthPct: 0.52, factories: 96 }, // ABD
  '643': { popMillions: 143.8, growthPct: -0.42, factories: 48 }, // Rusya
  '156': { popMillions: 1408.0, growthPct: -0.22, factories: 112 }, // Çin
  '276': { popMillions: 84.5, growthPct: -0.08, factories: 64 }, // Almanya
  '250': { popMillions: 68.4, growthPct: 0.25, factories: 52 }, // Fransa
  '826': { popMillions: 68.3, growthPct: 0.34, factories: 49 }, // Birleşik Krallık
  '364': { popMillions: 89.8, growthPct: 0.72, factories: 24 }, // İran
  '682': { popMillions: 37.2, growthPct: 1.75, factories: 29 }, // Suudi Arabistan
  '818': { popMillions: 114.5, growthPct: 1.62, factories: 22 }, // Mısır
  '300': { popMillions: 10.4, growthPct: -0.44, factories: 12 }, // Yunanistan
  '804': { popMillions: 36.8, growthPct: -0.95, factories: 18 }, // Ukrayna
  '380': { popMillions: 58.8, growthPct: -0.32, factories: 44 }, // İtalya
  '398': { popMillions: 20.1, growthPct: 1.18, factories: 17 }, // Kazakistan
  '031': { popMillions: 10.2, growthPct: 0.62, factories: 14 }, // Azerbaycan
  '356': { popMillions: 1442.0, growthPct: 0.92, factories: 68 }, // Hindistan
  '392': { popMillions: 123.4, growthPct: -0.54, factories: 66 }, // Japonya
  '076': { popMillions: 217.6, growthPct: 0.48, factories: 42 }, // Brezilya
  '124': { popMillions: 41.2, growthPct: 1.12, factories: 41 }, // Kanada
  '036': { popMillions: 27.1, growthPct: 1.24, factories: 35 }, // Avustralya

  // Additional Global Nations for rich worldwide heatmaps
  '566': { popMillions: 229.0, growthPct: 2.38, factories: 16 }, // Nijerya
  '360': { popMillions: 279.8, growthPct: 0.82, factories: 34 }, // Endonezya
  '586': { popMillions: 245.2, growthPct: 1.92, factories: 19 }, // Pakistan
  '050': { popMillions: 174.7, growthPct: 1.05, factories: 18 }, // Bangladeş
  '484': { popMillions: 129.4, growthPct: 0.76, factories: 38 }, // Meksika
  '231': { popMillions: 129.7, growthPct: 2.52, factories: 11 }, // Etiyopya
  '608': { popMillions: 118.4, growthPct: 1.48, factories: 18 }, // Filipinler
  '704': { popMillions: 99.6, growthPct: 0.68, factories: 28 }, // Vietnam
  '180': { popMillions: 105.8, growthPct: 3.18, factories: 8 }, // Kongo
  '764': { popMillions: 71.8, growthPct: -0.05, factories: 27 }, // Tayland
  '710': { popMillions: 61.0, growthPct: 0.88, factories: 24 }, // Güney Afrika
  '834': { popMillions: 68.5, growthPct: 2.88, factories: 9 }, // Tanzanya
  '404': { popMillions: 56.2, growthPct: 1.96, factories: 11 }, // Kenya
  '170': { popMillions: 52.3, growthPct: 0.56, factories: 19 }, // Kolombiya
  '724': { popMillions: 48.6, growthPct: 0.14, factories: 39 }, // İspanya
  '032': { popMillions: 46.8, growthPct: 0.52, factories: 24 }, // Arjantin
  '012': { popMillions: 46.3, growthPct: 1.54, factories: 18 }, // Cezayir
  '729': { popMillions: 49.3, growthPct: 2.42, factories: 7 }, // Sudan
  '368': { popMillions: 46.5, growthPct: 2.18, factories: 14 }, // Irak
  '004': { popMillions: 43.4, growthPct: 2.58, factories: 5 }, // Afganistan
  '616': { popMillions: 37.6, growthPct: -0.34, factories: 34 }, // Polonya
  '504': { popMillions: 38.1, growthPct: 0.98, factories: 16 }, // Fas
  '860': { popMillions: 36.8, growthPct: 1.65, factories: 14 }, // Özbekistan
  '604': { popMillions: 34.6, growthPct: 0.94, factories: 14 }, // Peru
  '458': { popMillions: 34.7, growthPct: 1.08, factories: 26 }, // Malezya
  '024': { popMillions: 37.8, growthPct: 3.05, factories: 9 }, // Angola
  '887': { popMillions: 35.2, growthPct: 2.15, factories: 4 }, // Yemen
  '862': { popMillions: 29.1, growthPct: 0.42, factories: 11 }, // Venezuela
  '450': { popMillions: 31.1, growthPct: 2.38, factories: 6 }, // Madagaskar
  '410': { popMillions: 51.6, growthPct: -0.36, factories: 56 }, // Güney Kore
  '408': { popMillions: 26.2, growthPct: 0.32, factories: 13 }, // Kuzey Kore
  '562': { popMillions: 28.2, growthPct: 3.65, factories: 4 }, // Nijer
  '466': { popMillions: 24.0, growthPct: 2.95, factories: 5 }, // Mali
  '760': { popMillions: 24.3, growthPct: 2.05, factories: 8 }, // Suriye
  '152': { popMillions: 19.7, growthPct: 0.45, factories: 19 }, // Şili
  '642': { popMillions: 19.0, growthPct: -0.56, factories: 21 }, // Romanya
  '148': { popMillions: 18.8, growthPct: 3.08, factories: 4 }, // Çad
  '528': { popMillions: 17.9, growthPct: 0.34, factories: 38 }, // Hollanda
  '752': { popMillions: 10.6, growthPct: 0.46, factories: 31 }, // İsveç
  '100': { popMillions: 6.4, growthPct: -0.82, factories: 12 }, // Bulgaristan
  '578': { popMillions: 5.5, growthPct: 0.62, factories: 24 }, // Norveç
  '246': { popMillions: 5.6, growthPct: -0.05, factories: 22 }, // Finlandiya
  '376': { popMillions: 9.9, growthPct: 1.56, factories: 31 }, // İsrail
  '434': { popMillions: 7.0, growthPct: 1.15, factories: 11 }, // Libya
  '784': { popMillions: 10.2, growthPct: 1.42, factories: 28 }, // BAE
  '756': { popMillions: 8.9, growthPct: 0.64, factories: 34 }, // İsviçre
  '040': { popMillions: 9.1, growthPct: 0.18, factories: 27 }, // Avusturya
  '056': { popMillions: 11.7, growthPct: 0.28, factories: 29 }, // Belçika
  '203': { popMillions: 10.8, growthPct: -0.18, factories: 26 }, // Çekya
  '348': { popMillions: 9.6, growthPct: -0.45, factories: 20 }, // Macaristan
  '620': { popMillions: 10.4, growthPct: -0.22, factories: 17 }, // Portekiz
  '112': { popMillions: 9.2, growthPct: -0.58, factories: 15 }, // Belarus
  '104': { popMillions: 54.9, growthPct: 0.66, factories: 11 }, // Myanmar
  '068': { popMillions: 12.5, growthPct: 1.28, factories: 8 }, // Bolivya
  '400': { popMillions: 11.5, growthPct: 1.12, factories: 9 }, // Ürdün
  '512': { popMillions: 5.1, growthPct: 1.85, factories: 12 }, // Umman
  '268': { popMillions: 3.7, growthPct: -0.24, factories: 8 }, // Gürcistan
  '051': { popMillions: 2.8, growthPct: -0.16, factories: 7 }, // Ermenistan
  '795': { popMillions: 6.6, growthPct: 1.24, factories: 9 }, // Türkmenistan
  '496': { popMillions: 3.5, growthPct: 1.38, factories: 7 }, // Moğolistan
  '554': { popMillions: 5.3, growthPct: 0.96, factories: 15 }, // Yeni Zelanda
  '352': { popMillions: 0.4, growthPct: 0.85, factories: 6 }, // İzlanda
  '304': { popMillions: 0.06, growthPct: 0.1, factories: 2 }, // Grönland
};

/** Symmetric 2026 bilateral diplomatic score pairs (-100..+100) keyed by sorted `ISOA|ISOB` */
const BILATERAL_RELATIONS: Record<string, number> = {
  // Türkiye relations
  '031|792': 96, // TUR - AZE (Müttefik)
  '380|792': 68, // TUR - ITA (Dost)
  '792|826': 64, // TUR - GBR (Dost)
  '792|804': 58, // TUR - UKR (Dost)
  '398|792': 82, // TUR - KAZ (Müttefik / TDT)
  '586|792': 84, // TUR - PAK (Müttefik)
  '792|860': 78, // TUR - UZB (Dost)
  '268|792': 65, // TUR - GEO (Dost)
  '682|792': 52, // TUR - SAU (Dost)
  '792|818': 44, // TUR - EGY (Ortak)
  '792|840': 34, // TUR - USA (Ortak)
  '276|792': 38, // TUR - DEU (Ortak)
  '250|792': 22, // TUR - FRA (Ortak)
  '100|792': 48, // TUR - BGR (Ortak)
  '642|792': 62, // TUR - ROU (Dost)
  '616|792': 66, // TUR - POL (Dost)
  '724|792': 70, // TUR - ESP (Dost)
  '392|792': 64, // TUR - JPN (Dost)
  '410|792': 72, // TUR - KOR (Dost)
  '156|792': 24, // TUR - CHN (Ticaret Ortağı)
  '643|792': 18, // TUR - RUS (Dengeli Ticaret)
  '364|792': 12, // TUR - IRN (Sınır/Ticaret)
  '368|792': 32, // TUR - IRQ (Ticaret)
  '300|792': -24, // TUR - GRC (Gergin)
  '051|792': -32, // TUR - ARM (Gergin)
  '760|792': -38, // TUR - SYR (Gergin)
  '376|792': -74, // TUR - ISR (Düşman / Ağır Kriz)

  // Major Global Alliances & Rivalries
  '826|840': 94, // USA - GBR
  '124|840': 88, // USA - CAN
  '036|840': 90, // USA - AUS
  '392|840': 88, // USA - JPN
  '410|840': 86, // USA - KOR
  '376|840': 92, // USA - ISR
  '276|840': 74, // USA - DEU
  '250|840': 72, // USA - FRA
  '380|840': 76, // USA - ITA
  '616|840': 84, // USA - POL
  '682|840': 58, // USA - SAU
  '356|840': 60, // USA - IND
  '804|840': 72, // USA - UKR
  '156|840': -48, // USA - CHN
  '643|840': -82, // USA - RUS
  '364|840': -88, // USA - IRN
  '408|840': -90, // USA - PRK

  // EU / NATO Core
  '250|276': 92, // FRA - DEU
  '276|380': 84, // DEU - ITA
  '276|616': 76, // DEU - POL
  '250|380': 80, // FRA - ITA
  '250|300': 82, // FRA - GRC
  '250|826': 82, // FRA - GBR
  '276|826': 80, // DEU - GBR
  '276|804': 74, // DEU - UKR
  '276|643': -68, // DEU - RUS
  '250|643': -72, // FRA - RUS
  '643|826': -84, // RUS - GBR
  '616|643': -86, // POL - RUS

  // Russia / China / Iran / India Axis & Rivalries
  '156|643': 84, // CHN - RUS
  '364|643': 78, // IRN - RUS
  '112|643': 92, // BLR - RUS
  '408|643': 86, // PRK - RUS
  '398|643': 62, // KAZ - RUS
  '356|643': 64, // IND - RUS
  '643|804': -98, // RUS - UKR (Savaş)
  '156|586': 88, // CHN - PAK
  '156|364': 68, // CHN - IRN
  '156|356': -36, // CHN - IND
  '156|392': -44, // CHN - JPN
  '356|586': -82, // IND - PAK
  '364|376': -96, // IRN - ISR
  '364|682': 24, // IRN - SAU
  '031|051': -76, // AZE - ARM
  '300|840': 72, // GRC - USA
  '076|156': 58, // BRA - CHN
  '076|840': 46, // BRA - USA
};

function makePairKey(isoA: string, isoB: string): string {
  return isoA < isoB ? `${isoA}|${isoB}` : `${isoB}|${isoA}`;
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function getCountryMetricsByIso(
  isoNumeric: string,
  playable?: CountryData,
  playerFactoryOverride?: { countryIsoNumeric: string; totalFactories: number }
): WorldCountryMetrics {
  const base = WORLD_DEMOGRAPHICS_BY_ISO[isoNumeric];
  let popMillions: number;
  let growthPct: number;
  let factories: number;

  if (base) {
    popMillions = playable?.population ?? base.popMillions;
    growthPct = base.growthPct;
    factories = base.factories;
  } else {
    const h = deterministicHash(isoNumeric);
    popMillions = playable?.population ?? Number((1.4 + (h % 260) / 10).toFixed(1));
    growthPct = Number((-0.4 + ((h >>> 4) % 280) / 100).toFixed(2));
    factories = Math.max(2, 3 + ((h >>> 8) % 15));
  }

  if (playerFactoryOverride && playerFactoryOverride.countryIsoNumeric === isoNumeric) {
    factories = playerFactoryOverride.totalFactories;
  }

  return { popMillions, growthPct, factories };
}

export interface DiplomaticRelationInfo {
  score: number;
  statusLabel: string;
  color: string;
  isFocus: boolean;
}

/**
 * Pure bilateral relation resolver between focus country and target country.
 */
export function getDiplomaticRelation(
  focusIsoNumeric: string,
  targetIsoNumeric: string
): DiplomaticRelationInfo {
  if (focusIsoNumeric === targetIsoNumeric) {
    return {
      score: 100,
      statusLabel: 'Seçili Ülke',
      color: '#2563eb',
      isFocus: true,
    };
  }

  const key = makePairKey(focusIsoNumeric, targetIsoNumeric);
  let score = BILATERAL_RELATIONS[key];

  if (score === undefined) {
    // Deterministic subtle diplomatic baseline (-24..+48) so non-major countries look realistic
    const h = deterministicHash(key);
    const bucket = h % 100;
    if (bucket < 8) {
      score = -55 - (h % 20); // Occasional hostile rivalry
    } else if (bucket < 22) {
      score = -14 - (h % 30); // Tense
    } else if (bucket < 58) {
      score = -8 + (h % 18); // Neutral
    } else if (bucket < 88) {
      score = 12 + (h % 34); // Trade / Cordial
    } else {
      score = 52 + (h % 24); // Friendly
    }
  }

  if (score >= 80) {
    return { score, statusLabel: 'Müttefik', color: '#15803d', isFocus: false };
  }
  if (score >= 50) {
    return { score, statusLabel: 'Dost', color: '#4ade80', isFocus: false };
  }
  if (score >= 10) {
    return { score, statusLabel: 'Ticaret Ortağı', color: '#2dd4bf', isFocus: false };
  }
  if (score >= -10) {
    return { score, statusLabel: 'Tarafsız', color: '#64748b', isFocus: false };
  }
  if (score >= -50) {
    return { score, statusLabel: 'Gergin', color: '#ea580c', isFocus: false };
  }
  return { score, statusLabel: 'Düşman', color: '#991b1b', isFocus: false };
}

export function getPopulationHeatmapColor(popMillions: number): string {
  if (popMillions >= 300) return '#7f1d1d';
  if (popMillions >= 150) return '#991b1b';
  if (popMillions >= 80) return '#dc2626';
  if (popMillions >= 45) return '#f97316';
  if (popMillions >= 20) return '#fbbf24';
  if (popMillions >= 8) return '#fde047';
  return '#fef08a';
}

export function getGrowthMapColor(growthPct: number): string {
  if (growthPct >= 2.2) return '#15803d';
  if (growthPct >= 1.5) return '#16a34a';
  if (growthPct >= 0.7) return '#65a30d';
  if (growthPct >= 0.1) return '#a3e635';
  if (growthPct > -0.15) return '#eab308';
  if (growthPct > -0.45) return '#ea580c';
  return '#dc2626';
}

export function getIndustryMapColor(totalFactories: number): string {
  if (totalFactories >= 65) return '#d97706';
  if (totalFactories >= 42) return '#f59e0b';
  if (totalFactories >= 26) return '#7c3aed';
  if (totalFactories >= 16) return '#4f46e5';
  if (totalFactories >= 10) return '#2563eb';
  return '#1e3a5f';
}

export function formatMapPopulationBadge(popMillions: number): string {
  if (popMillions >= 1000) {
    return `${(popMillions / 1000).toFixed(2).replace('.', ',')}Mr`;
  }
  if (popMillions >= 10) {
    return `${popMillions.toFixed(1).replace('.', ',')}M`;
  }
  return `${popMillions.toFixed(1).replace('.', ',')}M`;
}

export function formatGrowthBadge(growthPct: number): string {
  const sign = growthPct >= 0 ? '+' : '-';
  return `${sign}%${Math.abs(growthPct).toFixed(1).replace('.', ',')}`;
}

export interface MapModeColorContext {
  mode: MapModeId;
  focusIsoNumeric: string;
  playerFactoryOverride?: { countryIsoNumeric: string; totalFactories: number };
}

/**
 * Resolves the fill color for ANY country on both the main map and the minimap
 * based on the currently active MapModeId.
 */
export function resolveMapModeFill(
  isoNumeric: string,
  baseColor: string,
  playable: CountryData | undefined,
  ctx: MapModeColorContext
): string {
  if (ctx.mode === 'political') {
    return playable?.color ?? baseColor;
  }
  if (ctx.mode === 'diplomacy') {
    return getDiplomaticRelation(ctx.focusIsoNumeric, isoNumeric).color;
  }
  const metrics = getCountryMetricsByIso(isoNumeric, playable, ctx.playerFactoryOverride);
  if (ctx.mode === 'population') {
    return getPopulationHeatmapColor(metrics.popMillions);
  }
  if (ctx.mode === 'growth') {
    return getGrowthMapColor(metrics.growthPct);
  }
  return getIndustryMapColor(metrics.factories);
}
