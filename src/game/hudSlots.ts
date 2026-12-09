import { formatCompactNumber, formatPopulation, formatTreasury } from './gameClock';
import type { EconomySnapshot, HudMetricCategory, HudMetricId } from '../types/game';

export const HUD_SLOTS_STORAGE_KEY = 'iktidar_golge_hud_slots_v1';
export const MAX_HUD_SLOTS = 6;
export const MIN_HUD_SLOTS = 1;

export const DEFAULT_HUD_SLOTS: HudMetricId[] = [
  'treasury',
  'political_power',
  'stability',
];

export interface HudMetricMeta {
  id: HudMetricId;
  label: string;
  shortLabel: string;
  category: HudMetricCategory;
  accentClass: string;
  accentHex: string;
}

export const HUD_CATEGORY_LABELS: { id: HudMetricCategory; title: string }[] = [
  { id: 'governance', title: 'Devlet & Yönetim' },
  { id: 'industry', title: 'Sanayi Kapasitesi' },
  { id: 'resources', title: 'Stratejik Kaynaklar' },
];

export const HUD_METRIC_CATALOG: HudMetricMeta[] = [
  // Devlet & Yönetim
  {
    id: 'treasury',
    label: 'Hazine ($)',
    shortLabel: 'Hazine',
    category: 'governance',
    accentClass: 'text-amber-300',
    accentHex: '#FBBF24',
  },
  {
    id: 'political_power',
    label: 'Politik Puan',
    shortLabel: 'Politik Puan',
    category: 'governance',
    accentClass: 'text-purple-300',
    accentHex: '#C084FC',
  },
  {
    id: 'stability',
    label: 'İstikrar (%)',
    shortLabel: 'İstikrar',
    category: 'governance',
    accentClass: 'text-emerald-300',
    accentHex: '#34D399',
  },
  {
    id: 'population',
    label: 'Nüfus / İnsan Gücü',
    shortLabel: 'Nüfus',
    category: 'governance',
    accentClass: 'text-sky-300',
    accentHex: '#38BDF8',
  },
  {
    id: 'technology',
    label: 'Teknoloji Seviyesi',
    shortLabel: 'Teknoloji',
    category: 'governance',
    accentClass: 'text-cyan-300',
    accentHex: '#22D3EE',
  },

  // Sanayi Kapasitesi
  {
    id: 'civilian_factories',
    label: 'Sivil Fabrika Sayısı',
    shortLabel: 'Sivil Fabrika',
    category: 'industry',
    accentClass: 'text-orange-300',
    accentHex: '#FB923C',
  },
  {
    id: 'military_factories',
    label: 'Askeri Fabrika Sayısı',
    shortLabel: 'Askeri Fabrika',
    category: 'industry',
    accentClass: 'text-red-300',
    accentHex: '#F87171',
  },
  {
    id: 'shipyards',
    label: 'Tersane Sayısı',
    shortLabel: 'Tersane',
    category: 'industry',
    accentClass: 'text-blue-300',
    accentHex: '#60A5FA',
  },

  // Stratejik Kaynaklar
  {
    id: 'oil',
    label: 'Petrol',
    shortLabel: 'Petrol',
    category: 'resources',
    accentClass: 'text-amber-300',
    accentHex: '#F59E0B',
  },
  {
    id: 'timber',
    label: 'Kereste',
    shortLabel: 'Kereste',
    category: 'resources',
    accentClass: 'text-amber-400',
    accentHex: '#D97706',
  },
  {
    id: 'concrete',
    label: 'Beton / Çimento',
    shortLabel: 'Beton',
    category: 'resources',
    accentClass: 'text-slate-200',
    accentHex: '#CBD5E1',
  },
  {
    id: 'steel',
    label: 'Demir & Çelik',
    shortLabel: 'Demir & Çelik',
    category: 'resources',
    accentClass: 'text-blue-200',
    accentHex: '#93C5FD',
  },
  {
    id: 'rare_earth',
    label: 'Bor / Nadir Elementler',
    shortLabel: 'Bor / Nadir',
    category: 'resources',
    accentClass: 'text-violet-300',
    accentHex: '#A78BFA',
  },
];

const VALID_METRIC_IDS = new Set<string>(HUD_METRIC_CATALOG.map((m) => m.id));
const METRIC_BY_ID = new Map<HudMetricId, HudMetricMeta>(
  HUD_METRIC_CATALOG.map((m) => [m.id, m])
);

export function getHudMetricMeta(id: HudMetricId): HudMetricMeta {
  return METRIC_BY_ID.get(id) ?? HUD_METRIC_CATALOG[0];
}

export function sanitizeHudSlots(raw: unknown): HudMetricId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_HUD_SLOTS];
  const unique: HudMetricId[] = [];
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      VALID_METRIC_IDS.has(item) &&
      !unique.includes(item as HudMetricId)
    ) {
      unique.push(item as HudMetricId);
      if (unique.length >= MAX_HUD_SLOTS) break;
    }
  }
  return unique.length >= MIN_HUD_SLOTS ? unique : [...DEFAULT_HUD_SLOTS];
}

export function loadSavedHudSlots(): HudMetricId[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [...DEFAULT_HUD_SLOTS];
  }
  try {
    const stored = window.localStorage.getItem(HUD_SLOTS_STORAGE_KEY);
    if (!stored) return [...DEFAULT_HUD_SLOTS];
    return sanitizeHudSlots(JSON.parse(stored));
  } catch {
    return [...DEFAULT_HUD_SLOTS];
  }
}

export function saveHudSlots(slots: HudMetricId[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(HUD_SLOTS_STORAGE_KEY, JSON.stringify(sanitizeHudSlots(slots)));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Replaces the metric at `slotIndex` with `nextMetric`.
 * If `nextMetric` already exists in another slot, swaps the two positions cleanly to avoid duplicates.
 */
export function replaceHudSlot(
  slots: HudMetricId[],
  slotIndex: number,
  nextMetric: HudMetricId
): HudMetricId[] {
  if (slotIndex < 0 || slotIndex >= slots.length) return slots;
  if (slots[slotIndex] === nextMetric) return slots;

  const next = [...slots];
  const existingIdx = next.indexOf(nextMetric);
  if (existingIdx !== -1) {
    next[existingIdx] = next[slotIndex];
    next[slotIndex] = nextMetric;
    return next;
  }

  next[slotIndex] = nextMetric;
  return next;
}

/**
 * Appends `metric` to the HUD slots if not already present and under MAX_HUD_SLOTS (6).
 */
export function addHudSlot(slots: HudMetricId[], metric: HudMetricId): HudMetricId[] {
  if (slots.length >= MAX_HUD_SLOTS) return slots;
  if (slots.includes(metric)) return slots;
  return [...slots, metric];
}

/**
 * Removes slot at `slotIndex`, keeping at least 1 slot on the Top HUD.
 */
export function removeHudSlot(slots: HudMetricId[], slotIndex: number): HudMetricId[] {
  if (slots.length <= MIN_HUD_SLOTS) return slots;
  if (slotIndex < 0 || slotIndex >= slots.length) return slots;
  return slots.filter((_, idx) => idx !== slotIndex);
}

export interface HudMetricReadout {
  value: string;
  delta: string;
  deltaTone: 'positive' | 'negative' | 'neutral' | 'accent';
}

function formatSignedRate(val: number, prefix = ''): string {
  const sign = val >= 0 ? '+' : '-';
  const abs = Math.abs(val).toFixed(1).replace('.', ',');
  return `${sign}${prefix}${abs}/g`;
}

/**
 * Formats live value + daily rate for any of the 13 HUD metrics from the current EconomySnapshot.
 */
export function formatHudMetricReadout(
  id: HudMetricId,
  snap: EconomySnapshot
): HudMetricReadout {
  switch (id) {
    case 'treasury':
      return {
        value: formatTreasury(snap.treasury),
        delta: formatSignedRate(snap.dailyTreasuryDelta, '$'),
        deltaTone: snap.dailyTreasuryDelta >= 0 ? 'positive' : 'negative',
      };
    case 'political_power':
      return {
        value: Math.floor(snap.politicalPower).toLocaleString('tr-TR'),
        delta: formatSignedRate(snap.dailyPoliticalPowerDelta),
        deltaTone: 'accent',
      };
    case 'stability':
      return {
        value: `%${snap.stability}`,
        delta: snap.stability >= 65 ? 'Dengeli' : snap.stability >= 45 ? 'Orta' : 'Hassas',
        deltaTone: snap.stability >= 65 ? 'positive' : snap.stability >= 45 ? 'neutral' : 'negative',
      };
    case 'population':
      return {
        value: formatPopulation(snap.population),
        delta: `${formatCompactNumber(snap.manpower)} İG`,
        deltaTone: 'neutral',
      };
    case 'technology':
      return {
        value: snap.techPoints.toFixed(1).replace('.', ','),
        delta: `+${snap.dailyTechDelta.toFixed(2).replace('.', ',')}/g`,
        deltaTone: 'accent',
      };
    case 'civilian_factories':
      return {
        value: `${snap.civilianFactories}`,
        delta: `%${snap.constructionSpeedPct} hız`,
        deltaTone: 'positive',
      };
    case 'military_factories':
      return {
        value: `${snap.militaryFactories}`,
        delta: `+${snap.dailyMilitaryOutput}/g`,
        deltaTone: 'accent',
      };
    case 'shipyards':
      return {
        value: `${snap.shipyards}`,
        delta: `+${snap.shipyards * 2}/ay`,
        deltaTone: 'neutral',
      };
    case 'oil':
    case 'timber':
    case 'concrete':
    case 'steel':
    case 'rare_earth': {
      const res = snap.resources.find((r) => r.id === id);
      if (!res) {
        return { value: '0', delta: '+0/g', deltaTone: 'neutral' };
      }
      return {
        value: res.stockpile.toLocaleString('tr-TR'),
        delta: res.active ? `+${res.dailyOutput}/g` : '0/g',
        deltaTone: res.active ? (res.prioritized ? 'accent' : 'positive') : 'neutral',
      };
    }
  }
}
