import type {
  CountryData,
  GameClockSnapshot,
  GameDate,
  SidebarModuleMeta,
  SimSpeed,
} from '../types/game';

export const INITIAL_GAME_DATE: GameDate = {
  year: 2026,
  month: 1,
  day: 1,
};

export const SPEED_INTERVAL_MS: Record<Exclude<SimSpeed, 0>, number> = {
  1: 850,
  2: 380,
  3: 140,
};

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export const SIDEBAR_MODULES: SidebarModuleMeta[] = [
  {
    id: 'governance',
    shortLabel: 'Devlet',
    title: 'Devlet Yönetimi & Yasalar',
    subtitle: 'Anayasal Düzen · Kararnameler · Ulusal Politikalar',
    description:
      'Hükümet yapısı, yasalar, vergi politikaları ve ulusal kararlar bu modül üzerinden eklenecek.',
    accentHex: '#38bdf8',
  },
  {
    id: 'ministries',
    shortLabel: 'Bakanlıklar',
    title: 'Bakanlıklar',
    subtitle: 'Kabine · Bütçe Dağılımı · Kurumsal Atamalar',
    description:
      'İçişleri, Dışişleri, Maliye, Savunma ve Teknoloji bakanlıklarının yönetim ekranı burada yer alacak.',
    accentHex: '#a78bfa',
  },
  {
    id: 'economy',
    shortLabel: 'Ekonomi',
    title: 'Ekonomi & Üretim',
    subtitle: 'Sanayi · Enerji · Ticaret Dengesi',
    description:
      'Hazine akışı, üretim tesisleri, kaynak yönetimi ve ekonomik kalkınma projeleri bu alana entegre edilecek.',
    accentHex: '#eab308',
  },
  {
    id: 'military',
    shortLabel: 'Ordu',
    title: 'Ordu & Savaş',
    subtitle: 'Modern Age 2 Sistemi · Kuvvet Üretimi · Seferler',
    description:
      'Hafif ve hızlı birim üretimi, sefer hazırlığı ve muharebe mekanikleri bir sonraki aşamada bu modüle kurulacak.',
    accentHex: '#f43f5e',
  },
  {
    id: 'diplomacy',
    shortLabel: 'Diplomasi',
    title: 'Diplomasi & Dış İlişkiler',
    subtitle: 'İttifaklar · Antlaşmalar · Uluslararası İlişkiler',
    description:
      'Ülkeler arası ilişkiler, ticaret anlaşmaları, paktlar ve diplomatik hamleler burada yönetilecek.',
    accentHex: '#34d399',
  },
  {
    id: 'intelligence',
    shortLabel: 'İstihbarat',
    title: 'İstihbarat',
    subtitle: 'Teşkilat Ağı · Bilgi Toplama · Gizli Operasyonlar',
    description:
      'Ülkelere özgü istihbarat teşkilatları ve gölge operasyon mekanikleri bu modüle bağlanacak.',
    accentHex: '#fb923c',
  },
];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Pure endless calendar advancer. Never stops, never triggers any automatic game-over or turn limit.
 */
export function advanceCalendarDays(date: GameDate, deltaDays: number): GameDate {
  let { year, month, day } = date;
  let remaining = Math.max(0, Math.floor(deltaDays));

  while (remaining > 0) {
    const dim = daysInMonth(year, month);
    const leftInMonth = dim - day;
    if (remaining <= leftInMonth) {
      day += remaining;
      remaining = 0;
    } else {
      remaining -= leftInMonth + 1;
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }

  return { year, month, day };
}

export function formatTurkishDate(date: GameDate): string {
  const monthLabel = TURKISH_MONTHS[Math.max(0, Math.min(11, date.month - 1))];
  return `${date.day} ${monthLabel} ${date.year}`;
}

export function formatPopulation(millions: number): string {
  if (!Number.isFinite(millions) || millions <= 0) return '—';
  if (millions >= 1000) {
    return `${(millions / 1000).toFixed(2).replace('.', ',')} Mr`;
  }
  return `${millions.toFixed(1).replace('.', ',')} Mn`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2).replace('.', ',')}M`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace('.', ',')}B`;
  }
  return Math.round(value).toLocaleString('tr-TR');
}

export function formatTreasury(treasury: number): string {
  return `$${Math.round(treasury).toLocaleString('tr-TR')}B`;
}

export function formatGdp(gdpBillions: number): string {
  if (!Number.isFinite(gdpBillions) || gdpBillions <= 0) return '—';
  if (gdpBillions >= 1000) {
    return `$${(gdpBillions / 1000).toFixed(2).replace('.', ',')} Trilyon`;
  }
  return `$${Math.round(gdpBillions).toLocaleString('tr-TR')} Milyar`;
}

/**
 * Generates a deterministic lightweight CountryData record for any minor country
 * clicked on the world map that is not explicitly listed in countries.json.
 */
export function createFallbackCountry(params: {
  id: string;
  iso2: string;
  isoNumeric: string;
  name: string;
  color: string;
  lon: number;
  lat: number;
}): CountryData {
  let hash = 0;
  for (let i = 0; i < params.id.length; i++) {
    hash = (hash * 31 + params.id.charCodeAt(i)) >>> 0;
  }
  const population = Number((3.5 + (hash % 420) / 10).toFixed(1));
  const manpower = Math.round(population * 620);
  const gdp = Math.round(28 + (hash % 390));
  const treasury = Math.round(140 + (hash % 680));
  const stability = 54 + (hash % 30);
  const techPoints = Number((4.5 + (hash % 95) / 10).toFixed(1));

  return {
    id: params.id,
    iso2: params.iso2 || params.id.slice(0, 2).toLowerCase(),
    isoNumeric: params.isoNumeric,
    name: params.name,
    code: (params.iso2 || params.id.slice(0, 2)).toUpperCase(),
    region: 'Bölgesel Devlet',
    capitalId: '',
    leaderName: 'Devlet Yönetimi',
    leaderTitle: '2026 Yürütme Makamı',
    regimeType: 'Egemen Devlet',
    ideology: 'Dengeli Diplomasi',
    population,
    manpower,
    gdp,
    treasury,
    techPoints,
    stability,
    color: params.color,
    labelPoint: [params.lon, params.lat],
    description: `${params.name} uluslararası haritada aktif bir egemen devlet olarak izlenmektedir.`,
  };
}

/**
 * External isolated clock store driven by `useSyncExternalStore`.
 * Advancing dates at 1x/2x/3x ONLY re-renders subscribers to this store (the compact date readout),
 * keeping WorldMapCanvas and all surrounding UI at zero React re-renders per tick.
 */
export class GameClockStore {
  private snapshot: GameClockSnapshot;
  private listeners = new Set<() => void>();
  private timerId: ReturnType<typeof setInterval> | null = null;
  private lastActiveSpeed: Exclude<SimSpeed, 0> = 1;

  constructor(initialDate: GameDate = INITIAL_GAME_DATE, initialSpeed: SimSpeed = 1) {
    this.snapshot = {
      date: { ...initialDate },
      speed: initialSpeed,
      elapsedDays: 0,
    };
    if (initialSpeed !== 0) {
      this.lastActiveSpeed = initialSpeed;
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): GameClockSnapshot => this.snapshot;

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private clearTimer() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private syncTimer() {
    this.clearTimer();
    const speed = this.snapshot.speed;
    if (speed === 0) return;
    const ms = SPEED_INTERVAL_MS[speed];
    this.timerId = setInterval(() => {
      this.advanceDays(1);
    }, ms);
  }

  start(speed?: Exclude<SimSpeed, 0>) {
    const nextSpeed = speed ?? this.lastActiveSpeed;
    this.lastActiveSpeed = nextSpeed;
    this.snapshot = {
      ...this.snapshot,
      speed: nextSpeed,
    };
    this.syncTimer();
    this.emit();
  }

  setSpeed(speed: SimSpeed) {
    if (speed !== 0) {
      this.lastActiveSpeed = speed;
    }
    if (this.snapshot.speed === speed && (speed === 0 || this.timerId !== null)) {
      return;
    }
    this.snapshot = {
      ...this.snapshot,
      speed,
    };
    this.syncTimer();
    this.emit();
  }

  togglePause() {
    if (this.snapshot.speed === 0) {
      this.setSpeed(this.lastActiveSpeed);
    } else {
      this.setSpeed(0);
    }
  }

  advanceDays(days = 1) {
    if (days <= 0) return;
    this.snapshot = {
      ...this.snapshot,
      date: advanceCalendarDays(this.snapshot.date, days),
      elapsedDays: this.snapshot.elapsedDays + Math.floor(days),
    };
    this.emit();
  }

  reset(date: GameDate = INITIAL_GAME_DATE, speed: SimSpeed = 0) {
    this.clearTimer();
    if (speed !== 0) {
      this.lastActiveSpeed = speed;
    }
    this.snapshot = {
      date: { ...date },
      speed,
      elapsedDays: 0,
    };
    this.syncTimer();
    this.emit();
  }

  dispose() {
    this.clearTimer();
  }
}
