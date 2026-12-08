/**
 * Shared in-memory image cache & Wikipedia REST media resolver.
 * Guarantees each external portrait/emblem URL is fetched at most once per session
 * and never flashes broken `<img>` placeholders in the DOM.
 */

export type CachedImageStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface CachedImageRecord {
  status: CachedImageStatus;
  resolvedUrl: string | null;
  img?: HTMLImageElement;
}

const urlCache = new Map<string, CachedImageRecord>();
const inflightUrlPromises = new Map<string, Promise<boolean>>();

const wikiResolvedCache = new Map<string, string | null>();
const inflightWikiPromises = new Map<string, Promise<string | null>>();

export function getCachedImageStatus(url: string | null | undefined): CachedImageStatus {
  if (!url) return 'error';
  return urlCache.get(url)?.status ?? 'idle';
}

export function isImageCachedLoaded(url: string | null | undefined): boolean {
  if (!url) return false;
  return urlCache.get(url)?.status === 'loaded';
}

export function markImageStatus(url: string, status: CachedImageStatus): void {
  if (!url) return;
  const existing = urlCache.get(url);
  urlCache.set(url, {
    status,
    resolvedUrl: status === 'loaded' ? url : existing?.resolvedUrl ?? null,
    img: existing?.img,
  });
}

/**
 * Preloads an external image URL into memory (once per session).
 * Returns true if the image decoded cleanly with naturalWidth > 0, false otherwise.
 */
export function preloadImageUrl(url: string, timeoutMs = 4500): Promise<boolean> {
  if (!url) return Promise.resolve(false);

  const existing = urlCache.get(url);
  if (existing?.status === 'loaded') return Promise.resolve(true);
  if (existing?.status === 'error') return Promise.resolve(false);

  const inflight = inflightUrlPromises.get(url);
  if (inflight) return inflight;

  // Non-browser environment (e.g. node:test)
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    markImageStatus(url, 'error');
    return Promise.resolve(false);
  }

  urlCache.set(url, { status: 'loading', resolvedUrl: null });

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      inflightUrlPromises.delete(url);
      if (ok) {
        urlCache.set(url, { status: 'loaded', resolvedUrl: url, img });
      } else {
        urlCache.set(url, { status: 'error', resolvedUrl: null });
      }
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);

    img.onload = () => {
      finish(img.naturalWidth > 0);
    };
    img.onerror = () => {
      finish(false);
    };
    img.src = url;
  });

  inflightUrlPromises.set(url, promise);
  return promise;
}

/**
 * Resolves a Wikipedia REST summary thumbnail URL by page title(s) and caches the result.
 * Concurrent calls for the same cacheKey share a single network promise.
 */
export function resolveWikipediaImage(
  cacheKey: string,
  titles: { lang: 'en' | 'tr'; title: string }[],
  timeoutMs = 3200
): Promise<string | null> {
  if (!cacheKey || titles.length === 0) return Promise.resolve(null);

  if (wikiResolvedCache.has(cacheKey)) {
    return Promise.resolve(wikiResolvedCache.get(cacheKey) ?? null);
  }

  const inflight = inflightWikiPromises.get(cacheKey);
  if (inflight) return inflight;

  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    wikiResolvedCache.set(cacheKey, null);
    return Promise.resolve(null);
  }

  const promise = (async () => {
    for (const item of titles) {
      const endpoint = `https://${item.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        item.title.replace(/\s+/g, '_')
      )}`;
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) continue;
        const data = (await res.json()) as {
          thumbnail?: { source?: string };
          originalimage?: { source?: string };
        };
        const found = data.thumbnail?.source ?? data.originalimage?.source ?? null;
        if (found) {
          wikiResolvedCache.set(cacheKey, found);
          return found;
        }
      } catch {
        // Try next candidate or fall back cleanly
      } finally {
        window.clearTimeout(timer);
      }
    }

    wikiResolvedCache.set(cacheKey, null);
    return null;
  })().finally(() => {
    inflightWikiPromises.delete(cacheKey);
  });

  inflightWikiPromises.set(cacheKey, promise);
  return promise;
}

export function getCachedWikiImage(cacheKey: string): string | null | undefined {
  return wikiResolvedCache.get(cacheKey);
}

/** Pre-warms a batch of image URLs asynchronously without blocking the main thread */
export function warmImageBatch(urls: Array<string | undefined | null>): void {
  if (typeof window === 'undefined') return;
  for (const url of urls) {
    if (!url) continue;
    const st = getCachedImageStatus(url);
    if (st === 'idle') {
      void preloadImageUrl(url);
    }
  }
}

export function getImageCacheStats(): {
  urlEntries: number;
  loadedUrls: number;
  wikiEntries: number;
} {
  let loadedUrls = 0;
  for (const rec of urlCache.values()) {
    if (rec.status === 'loaded') loadedUrls++;
  }
  return {
    urlEntries: urlCache.size,
    loadedUrls,
    wikiEntries: wikiResolvedCache.size,
  };
}

/** Test utility */
export function resetImageCacheForTests(): void {
  urlCache.clear();
  inflightUrlPromises.clear();
  wikiResolvedCache.clear();
  inflightWikiPromises.clear();
}
