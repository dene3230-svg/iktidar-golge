import React, { useMemo, useState } from 'react';
import { ChevronRight, Globe2, Search } from 'lucide-react';
import { formatGdp, formatPopulation } from '../game/gameClock';
import type { CountryData } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { LeaderPortrait } from './LeaderPortrait';

interface CountrySelectOverlayProps {
  countries: CountryData[];
  selectedCountry: CountryData;
  onSelectCountry: (country: CountryData) => void;
  onStartGame: (country: CountryData) => void;
}

export const CountrySelectOverlay: React.FC<CountrySelectOverlayProps> = React.memo(
  ({ countries, selectedCountry, onSelectCountry, onStartGame }) => {
    const [query, setQuery] = useState('');

    const filteredCountries = useMemo(() => {
      const q = query.trim().toLocaleLowerCase('tr-TR');
      if (!q) return countries;
      return countries.filter(
        (c) =>
          c.name.toLocaleLowerCase('tr-TR').includes(q) ||
          c.leaderName.toLocaleLowerCase('tr-TR').includes(q) ||
          c.region.toLocaleLowerCase('tr-TR').includes(q)
      );
    }, [countries, query]);

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-stretch justify-between p-3 sm:p-5">
        <aside
          aria-label="Ülke Seçim Paneli"
          className="hoi-panel pointer-events-auto flex w-full max-w-[368px] flex-col overflow-hidden rounded-xl"
        >
          {/* Header */}
          <div className="border-b border-slate-400/15 px-5 pt-5 pb-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-sky-400 uppercase">
              <Globe2 className="h-3.5 w-3.5" />
              <span>2026 Küresel Strateji Haritası</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-[0.08em] text-slate-100">
              İKTİDAR GÖLGE
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Haritada herhangi bir ülkeye tıklayın veya listeden seçerek yönetime başlayın.
            </p>
          </div>

          {/* Selected Country Dossier */}
          <div className="border-b border-slate-400/15 bg-slate-950/45 px-5 py-4">
            <div className="flex items-start gap-3.5">
              <LeaderPortrait
                name={selectedCountry.leaderName}
                imageUrl={selectedCountry.leaderImageUrl}
                accentColor={selectedCountry.color}
                countryCode={selectedCountry.code}
                className="h-[78px] w-[62px] shrink-0 rounded-md border border-slate-400/25"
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

            <div className="mt-3.5 grid grid-cols-4 gap-2 border-t border-slate-400/10 pt-3">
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
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sky-400/70 bg-sky-500/20 px-4 py-2.5 text-sm font-semibold text-sky-50 transition-colors hover:border-sky-300 hover:bg-sky-500/30 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none active:scale-[0.99]"
            >
              <span>{selectedCountry.name} ile Başla</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Country Search & List */}
          <div className="border-b border-slate-400/15 px-4 py-2.5">
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ülke veya lider ara..."
                className="w-full rounded-md border border-slate-400/20 bg-slate-950/70 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
            </label>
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
