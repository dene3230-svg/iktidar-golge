import { compareVersions } from '../game/simulation';
import type {
  CityData,
  CountryData,
  CrisisEvent,
  GameBalanceConfig,
  LiveDataBundle,
  VersionManifest,
} from '../types/game';

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'up-to-date'
  | 'updated'
  | 'offline-cache'
  | 'error';

export interface UpdateProgress {
  phase: UpdatePhase;
  progress: number; // 0..100
  message: string;
  version?: string;
}

export interface UpdateCheckResult {
  bundle: LiveDataBundle;
  status: 'updated' | 'up-to-date' | 'offline-cache';
  message: string;
}

const DB_NAME = 'iktidar_golge_ota_db';
const DB_VERSION = 1;
const STORE_NAME = 'live_data';
const BUNDLE_KEY = 'active_bundle_v1';
const LS_FALLBACK_KEY = 'iktidar_golge_ota_bundle_fallback';
const LS_REMOTE_URL_KEY = 'iktidar_golge_ota_remote_url';

/**
 * Primary GitHub Raw OTA endpoint for live updates without APK rebuilds.
 */
export const DEFAULT_GITHUB_RAW_URL =
  'https://raw.githubusercontent.com/dene3230-svg/iktidar-golge/main/live-data/';

/**
 * Bundled local fallback live-data path served alongside the app or WebView assets.
 */
export const DEFAULT_LOCAL_BASE_URL = '/live-data/';

function normalizeBaseUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_GITHUB_RAW_URL;
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

function openOtaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readCachedBundle(): Promise<LiveDataBundle | null> {
  const db = await openOtaDb();
  if (db) {
    try {
      const result = await new Promise<LiveDataBundle | null>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(BUNDLE_KEY);
        getReq.onsuccess = () => resolve((getReq.result as LiveDataBundle) ?? null);
        getReq.onerror = () => resolve(null);
      });
      db.close();
      if (result && result.manifest && Array.isArray(result.countries)) {
        return result;
      }
    } catch {
      db.close();
    }
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveDataBundle;
    if (parsed && parsed.manifest && Array.isArray(parsed.countries)) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

async function writeCachedBundle(bundle: LiveDataBundle): Promise<void> {
  const db = await openOtaDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(bundle, BUNDLE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Fall through to localStorage
    } finally {
      db.close();
    }
  }

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(bundle));
  } catch {
    // Storage quota exceeded — IndexedDB holds the primary copy
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const separator = url.includes('?') ? '&' : '?';
    const bustUrl = `${url}${separator}t=${Date.now()}`;
    const res = await fetch(bustUrl, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export class UpdateManager {
  private remoteBaseUrl: string;

  constructor(initialRemoteUrl?: string) {
    const stored =
      typeof localStorage !== 'undefined' ? localStorage.getItem(LS_REMOTE_URL_KEY) : null;
    this.remoteBaseUrl = normalizeBaseUrl(initialRemoteUrl ?? stored ?? DEFAULT_GITHUB_RAW_URL);
  }

  getRemoteBaseUrl(): string {
    return this.remoteBaseUrl;
  }

  setRemoteBaseUrl(url: string): string {
    const normalized = normalizeBaseUrl(url);
    this.remoteBaseUrl = normalized;
    try {
      if (normalized === DEFAULT_GITHUB_RAW_URL) {
        localStorage.removeItem(LS_REMOTE_URL_KEY);
      } else {
        localStorage.setItem(LS_REMOTE_URL_KEY, normalized);
      }
    } catch {
      // ignore storage errors
    }
    return normalized;
  }

  async clearCache(): Promise<void> {
    const db = await openOtaDb();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(BUNDLE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } finally {
        db.close();
      }
    }
    try {
      localStorage.removeItem(LS_FALLBACK_KEY);
    } catch {
      // ignore
    }
  }

  private async downloadBundleFromBase(
    baseUrl: string,
    manifest: VersionManifest,
    source: 'remote' | 'bundled-offline',
    onProgress?: (p: UpdateProgress) => void
  ): Promise<LiveDataBundle> {
    onProgress?.({
      phase: 'downloading',
      progress: 35,
      message: `Yeni veriler indiriliyor (v${manifest.version}) — Ülkeler...`,
      version: manifest.version,
    });
    const countriesRes = await fetchJsonWithTimeout<{ countries: CountryData[] }>(
      `${baseUrl}${manifest.files.countries}`
    );

    onProgress?.({
      phase: 'downloading',
      progress: 55,
      message: `Yeni veriler indiriliyor (v${manifest.version}) — Şehirler ve Üsler...`,
      version: manifest.version,
    });
    const citiesRes = await fetchJsonWithTimeout<{ cities: CityData[] }>(
      `${baseUrl}${manifest.files.cities}`
    );

    onProgress?.({
      phase: 'downloading',
      progress: 75,
      message: `Yeni veriler indiriliyor (v${manifest.version}) — Kriz Kartları...`,
      version: manifest.version,
    });
    const eventsRes = await fetchJsonWithTimeout<{ events: CrisisEvent[] }>(
      `${baseUrl}${manifest.files.events}`
    );

    onProgress?.({
      phase: 'downloading',
      progress: 90,
      message: `Yeni veriler indiriliyor (v${manifest.version}) — Denge Parametreleri...`,
      version: manifest.version,
    });
    const configRes = await fetchJsonWithTimeout<GameBalanceConfig>(
      `${baseUrl}${manifest.files.config}`
    );

    if (
      !Array.isArray(countriesRes.countries) ||
      !Array.isArray(citiesRes.cities) ||
      !Array.isArray(eventsRes.events) ||
      !configRes.victoryConditions
    ) {
      throw new Error('İndirilen canlı veri şeması geçersiz.');
    }

    // Enrich remote countries with bundled portrait URLs / political metadata if remote JSON is an older schema
    let mergedCountries = countriesRes.countries;
    if (baseUrl !== DEFAULT_LOCAL_BASE_URL) {
      try {
        const localCountriesRes = await fetchJsonWithTimeout<{ countries: CountryData[] }>(
          `${DEFAULT_LOCAL_BASE_URL}countries.json`,
          2000
        );
        const localMap = new Map(localCountriesRes.countries.map((c) => [c.id, c]));
        mergedCountries = countriesRes.countries.map((rc) => {
          const fallback = localMap.get(rc.id);
          if (!fallback) return rc;
          return {
            ...fallback,
            ...rc,
            leaderImageUrl: rc.leaderImageUrl || fallback.leaderImageUrl,
            partyShares: rc.partyShares?.length ? rc.partyShares : fallback.partyShares,
            nationalSpirits: rc.nationalSpirits?.length ? rc.nationalSpirits : fallback.nationalSpirits,
            nextElectionDate: rc.nextElectionDate || fallback.nextElectionDate,
          };
        });
      } catch {
        // Proceed with remote countries directly
      }
    }

    const bundle: LiveDataBundle = {
      manifest,
      countries: mergedCountries,
      cities: citiesRes.cities,
      events: eventsRes.events,
      config: configRes,
      source,
      syncedAt: new Date().toISOString(),
    };

    await writeCachedBundle(bundle);
    return bundle;
  }

  /**
   * Checks remote `version.json`, compares semver against IndexedDB/localStorage cache,
   * downloads updated JSONs when needed, and gracefully falls back to offline cache or
   * bundled `/live-data/` when offline or unreachable.
   */
  async syncLiveData(
    options: { forceDownload?: boolean; onProgress?: (p: UpdateProgress) => void } = {}
  ): Promise<UpdateCheckResult> {
    const { forceDownload = false, onProgress } = options;

    onProgress?.({
      phase: 'checking',
      progress: 15,
      message: 'Güncellemeler denetleniyor...',
    });

    const cached = await readCachedBundle();
    const isCustomRemote = this.remoteBaseUrl !== DEFAULT_LOCAL_BASE_URL;

    // Try configured base URL (GitHub Raw by default, fast 2.4s timeout so offline/sandbox opens immediately)
    try {
      const remoteManifest = await fetchJsonWithTimeout<VersionManifest>(
        `${this.remoteBaseUrl}version.json`,
        isCustomRemote ? 2400 : 2500
      );

      const hasNewerVersion =
        !cached ||
        forceDownload ||
        compareVersions(remoteManifest.version, cached.manifest.version) > 0;

      if (!hasNewerVersion && cached) {
        const refreshed: LiveDataBundle = {
          ...cached,
          source: 'remote',
          syncedAt: new Date().toISOString(),
        };
        onProgress?.({
          phase: 'up-to-date',
          progress: 100,
          message: `Veriler güncel (v${cached.manifest.version})`,
          version: cached.manifest.version,
        });
        return {
          bundle: refreshed,
          status: 'up-to-date',
          message: `v${cached.manifest.version} zaten güncel.`,
        };
      }

      const freshBundle = await this.downloadBundleFromBase(
        this.remoteBaseUrl,
        remoteManifest,
        'remote',
        onProgress
      );

      onProgress?.({
        phase: 'updated',
        progress: 100,
        message: `v${freshBundle.manifest.version} başarıyla yüklendi.`,
        version: freshBundle.manifest.version,
      });

      return {
        bundle: freshBundle,
        status: 'updated',
        message: `Yeni canlı veri paketi (v${freshBundle.manifest.version}) indirildi.`,
      };
    } catch {
      // Network offline or custom GitHub URL unavailable — fall back gracefully!
      if (cached) {
        const offlineBundle: LiveDataBundle = {
          ...cached,
          source: 'cache',
        };
        onProgress?.({
          phase: 'offline-cache',
          progress: 100,
          message: `Çevrimdışı önbellek aktif (v${cached.manifest.version})`,
          version: cached.manifest.version,
        });
        return {
          bundle: offlineBundle,
          status: 'offline-cache',
          message: `Sunucuya ulaşılamadı. Önbellekteki v${cached.manifest.version} sürümü ile açıldı.`,
        };
      }

      // If custom GitHub URL failed and cache is empty, try bundled local /live-data/
      if (isCustomRemote) {
        const localManifest = await fetchJsonWithTimeout<VersionManifest>(
          `${DEFAULT_LOCAL_BASE_URL}version.json`,
          3000
        );
        const localBundle = await this.downloadBundleFromBase(
          DEFAULT_LOCAL_BASE_URL,
          localManifest,
          'bundled-offline',
          onProgress
        );
        onProgress?.({
          phase: 'offline-cache',
          progress: 100,
          message: `Yerel yedek veri aktif (v${localBundle.manifest.version})`,
          version: localBundle.manifest.version,
        });
        return {
          bundle: localBundle,
          status: 'offline-cache',
          message: `Uzak depoya ulaşılamadı. Yerel yedek veri (v${localBundle.manifest.version}) yüklendi.`,
        };
      }

      throw new Error('Canlı veri paketi ve yerel yedek yüklenemedi.');
    }
  }
}

export const updateManager = new UpdateManager();
