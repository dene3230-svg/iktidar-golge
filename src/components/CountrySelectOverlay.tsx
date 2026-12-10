import React, { useMemo, useState } from 'react';
import { ChevronRight, Globe2, Search } from 'lucide-react';
import { formatGdp, formatPopulation } from '../game/gameClock';
import { MAJOR_POWER_IDS } from '../game/worldCountryCatalog';
import type { CountryData } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';

interface CountrySelectOverlayProps {
  countries: CountryData[];
  selectedCountry: CountryData;
  onSelectCountry: (country: CountryData) => void;
  onStartGame: (country: CountryData) => void;
}

type LobbyFilterId = 'all' | 'major' | 'europe' | 'asia' | 'mena' | 'africa' | 'americas';

const LOBBY_FILTERS: readonly { id: LobbyFilterId; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'major', label: 'Büyük Güçler' },
  { id: 'europe', label: 'Avrupa' },
  { id: 'asia', label: 'Asya' },
  { id: 'mena', label: 'Orta Doğu' },
  { id: 'africa', label: 'Afrika' },
  { id: 'americas', label: 'Amerika' },
];

function matchesLobbyFilter(c: CountryData, filter: LobbyFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'major') return MAJOR_POWER_IDS.has(c.id);
  const r = c.region.toLocaleLowerCase('tr-TR');
  if (filter === 'europe') return r.includes('avrupa') || r.includes('avrasya') || r.includes('kafkasya');
  if (filter === 'asia') return r.includes('asya') || r.includes('okyanusya') || r.includes('avrasya');
  if (filter === 'mena') return r.includes('orta doğu') || r.includes('kuzey afrika') || c.id === 'TUR';
  if (filter === 'africa') return r.includes('afrika');
  if (filter === 'americas') return r.includes('amerika');
  return true;
}

export const CountrySelectOverlay: React.FC<CountrySelectOverlayProps> = React.memo(
  ({ countries, selectedCountry, onSelectCountry, onStartGame }) => {
    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<LobbyFilterId>('all');

    const filteredCountries = useMemo(() => {
      const q = query.trim().toLocaleLowerCase('tr-TR');
      return countries.filter((c) => {
        if (!q && !matchesLobbyFilter(c, activeFilter)) return false;
        if (!q) return true;
        return (
          c.name.toLocaleLowerCase('tr-TR').includes(q) ||
          c.leaderName.toLocaleLowerCase('tr-TR').includes(q) ||
          c.region.toLocaleLowerCase('tr-TR').includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      });
    }, [countries, query, activeFilter]);

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-stretch justify-between p-3 sm:p-5">
        <aside
          aria-label="Ülke Seçim Paneli"
          className="hoi-panel pointer-events-auto flex w-full max-w-[376px] flex-col overflow-hidden rounded-xl"
        >
          {/* Header */}
          <div className="border-b border-slate-400/15 px-5 pt-4 pb-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-sky-400 uppercase">
                <Globe2 className="h-3.5 w-3.5" />
                <span>2026 Küresel Strateji Haritası</span>
              </div>
              <span className="font-mono-num rounded border border-sky-400/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                {countries.length} Ülke
              </span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-[0.08em] text-slate-100">
              İKTİDAR GÖLGE
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Dünyadaki herhangi bir ülkeye haritadan tıklayın veya listeden seçerek yönetime başlayın.
            </p>
          </div>

          {/* Selected Country Dossier */}
          <div className="border-b border-slate-400/15 bg-slate-950/45 px-5 py-3.5">
            <div className="flex items-start gap-3.5">
              <LeaderPortrait
                name={selectedCountry.leaderName}
                imageUrl={selectedCountry.leaderImageUrl}
                accentColor={selectedCountry.color}
                countryCode={selectedCountry.code}
                className="h-[74px] w-[60px] shrink-0 rounded-md border border-slate-400/25"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <CountryFlag
                    iso2={selectedCountry.iso2}
                    title={selectedCountry.name}
                    className="h-4 w-6 shrink-0 rounded-[2px] border border-white/20"
                  />
                  <h2 className="font-display truncate text-base font-bold text-slate-100">
                    {selectedCountry.name}
                  </h2>
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-sky-300">
                  {selectedCountry.leaderName}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {selectedCountry.leaderTitle} · {selectedCountry.region}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 border-t border-slate-400/10 pt-2.5">
              <div>
                <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  Nüfus
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-100">
                  {formatPopulation(selectedCountry.population)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  GSYİH
                </div>
                <div className="font-mono-num mt-0.5 truncate text-xs font-semibold text-amber-300">
                  {formatGdp(selectedCountry.gdp).replace(' Trilyon', 'T').replace(' Milyar', 'B')}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  İstikrar
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-emerald-300">
                  %{selectedCountry.stability}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  Teknoloji
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-sky-300">
                  {selectedCountry.techPoints.toFixed(1).replace('.', ',')}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => onStartGame(selectedCountry)}
              className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sky-400/70 bg-sky-500/20 px-4 py-2 text-sm font-semibold text-sky-50 transition-colors hover:border-sky-300 hover:bg-sky-500/30 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none active:scale-[0.99]"
            >
              <span>{selectedCountry.name} ile Başla</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Country Search & Region Filter Tabs */}
          <div className="space-y-2 border-b border-slate-400/15 px-4 py-2.5">
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Tüm dünyada ara (${countries.length} ülke)...`}
                className="w-full rounded-md border border-slate-400/20 bg-slate-950/70 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap gap-1">
              {LOBBY_FILTERS.map((f) => {
                const isAct = activeFilter === f.id && !query.trim();
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveFilter(f.id);
                    }}
                    className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      isAct
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                        : 'border-slate-600/30 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="custom-scroll flex-1 overflow-y-auto px-2 py-2">
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-400">
                Aramanızla eşleşen ülke bulunamadı.
              </div>
            ) : (
              <div className="space-y-1">
                {filteredCountries.map((country) => {
                  const isSelected = country.id === selectedCountry.id;
                  return (
                    <button
                      key={country.id}
                      type="button"
                      onClick={() => onSelectCountry(country)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? 'border-sky-400/75 bg-sky-500/15 text-slate-50'
                          : 'border-transparent bg-transparent text-slate-300 hover:border-slate-500/25 hover:bg-slate-800/45'
                      }`}
                    >
                      <CountryFlag
                        iso2={country.iso2}
                        title={country.name}
                        className="h-4 w-6 shrink-0 rounded-[2px] border border-white/15"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold">{country.name}</div>
                        <div className="truncate text-[11px] text-slate-400">
                          {country.leaderName}
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 text-[11px] text-slate-400">
                        {formatPopulation(country.population)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    );
  }
);

CountrySelectOverlay.displayName = 'CountrySelectOverlay';
