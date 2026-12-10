import { warmImageBatch } from '../services/imageCache';
import type { CityData, CountryData } from '../types/game';
import { hydrateAllWorldCountries } from './worldCountryCatalog';
import { getWorldCountryShapes } from './worldGeometry';

interface CountriesPayload {
  schemaVersion?: number;
  countries: CountryData[];
}

interface CitiesPayload {
  schemaVersion?: number;
  cities: CityData[];
}

export interface WorldDataBundle {
  countries: CountryData[];
  cities: CityData[];
}

let cachedWorldData: WorldDataBundle | null = null;
let pendingPromise: Promise<WorldDataBundle> | null = null;

/**
 * Loads the preserved 2026 countries & cities datasets from `/live-data/` once,
 * then hydrates ALL remaining world countries from `world-atlas/countries-50m.json`
 * so every nation on the globe is selectable, playable, and populated.
 */
export function loadWorldData(): Promise<WorldDataBundle> {
  if (cachedWorldData) return Promise.resolve(cachedWorldData);
  if (pendingPromise) return pendingPromise;

  pendingPromise = (async () => {
    const [countriesRes, citiesRes] = await Promise.all([
      fetch('/live-data/countries.json'),
      fetch('/live-data/cities.json'),
    ]);

    if (!countriesRes.ok || !citiesRes.ok) {
      throw new Error('Dünya haritası veri dosyaları yüklenemedi.');
    }

    const [countriesJson, citiesJson] = (await Promise.all([
      countriesRes.json(),
      citiesRes.json(),
    ])) as [CountriesPayload, CitiesPayload];

    const rawCountries = Array.isArray(countriesJson.countries) ? countriesJson.countries : [];
    const countries = hydrateAllWorldCountries(rawCountries, getWorldCountryShapes());
    const cities = Array.isArray(citiesJson.cities) ? citiesJson.cities : [];

    // Warm leader portraits quietly in background so switching countries feels instant
    const leaderUrls = countries
      .map((c) => c.leaderImageUrl)
      .filter((u): u is string => Boolean(u));
    if (leaderUrls.length > 0 && typeof window !== 'undefined') {
      warmImageBatch(leaderUrls);
    }

    cachedWorldData = { countries, cities };
    return cachedWorldData;
  })();

  return pendingPromise;
}
