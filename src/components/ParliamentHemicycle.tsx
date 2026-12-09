import React, { useEffect, useMemo, useState } from 'react';
import {
  computeHemicycleDots,
  getCoalitionSeatCount,
  type ParliamentOverview,
  type PoliticalPartyData,
} from '../game/governanceData';
import {
  getCachedWikiImage,
  isImageCachedLoaded,
  preloadImageUrl,
  resolveWikipediaImage,
} from '../services/imageCache';

interface ParliamentHemicycleProps {
  parliament: ParliamentOverview;
}

const PartyEmblem: React.FC<{ party: PoliticalPartyData }> = React.memo(({ party }) => {
  const wikiKey = `party:${party.id}`;
  const getInstant = (): string | null => {
    if (party.logoUrl && isImageCachedLoaded(party.logoUrl)) return party.logoUrl;
    const cached = getCachedWikiImage(wikiKey);
    if (cached && isImageCachedLoaded(cached)) return cached;
    return null;
  };

  const [readySrc, setReadySrc] = useState<string | null>(getInstant);

  useEffect(() => {
    let alive = true;
    const instant = getInstant();
    if (instant) {
      setReadySrc(instant);
      return;
    }
    setReadySrc(null);

    (async () => {
      if (party.logoUrl) {
        const ok = await preloadImageUrl(party.logoUrl, 3000);
        if (!alive) return;
        if (ok) {
          setReadySrc(party.logoUrl);
          return;
        }
      }
      if (party.wikiTitle) {
        const wikiUrl = await resolveWikipediaImage(
          wikiKey,
          [{ lang: 'en', title: party.wikiTitle }],
          2800
        );
        if (!alive || !wikiUrl) return;
        const ok = await preloadImageUrl(wikiUrl, 3000);
        if (alive && ok) {
          setReadySrc(wikiUrl);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [party.id, party.logoUrl, party.wikiTitle, wikiKey]);

  if (readySrc) {
    return (
      <div
        className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white/95 p-0.5"
        style={{ borderColor: `${party.color}88` }}
      >
        <img
          src={readySrc}
          alt={`${party.name} logosu`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setReadySrc(null)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[9px] font-bold tracking-tight text-white shadow-inner"
      style={{
        backgroundColor: `${party.color}28`,
        borderColor: `${party.color}99`,
        color: '#f8fafc',
      }}
      aria-hidden="true"
    >
      <span className="truncate px-0.5">{party.shortName.slice(0, 4)}</span>
    </div>
  );
});

PartyEmblem.displayName = 'PartyEmblem';

export const ParliamentHemicycle: React.FC<ParliamentHemicycleProps> = React.memo(
  ({ parliament }) => {
    const [activePartyId, setActivePartyId] = useState<string | null>(null);

    const dots = useMemo(() => computeHemicycleDots(parliament, 126), [parliament]);
    const coalitionSeats = useMemo(() => getCoalitionSeatCount(parliament), [parliament]);

    // Display list sorted by seat count descending (with "other" anchored at bottom)
    const displayParties = useMemo(() => {
      return [...parliament.parties].sort((a, b) => {
        if (a.role === 'other' && b.role !== 'other') return 1;
        if (b.role === 'other' && a.role !== 'other') return -1;
        return b.seats - a.seats;
      });
    }, [parliament.parties]);

    const simplePct = Math.min(100, (parliament.simpleMajority / parliament.totalSeats) * 100);
    const constPct = Math.min(
      100,
      (parliament.constitutionalMajority / parliament.totalSeats) * 100
    );
    const hasSimpleMajority = coalitionSeats >= parliament.simpleMajority;
    const hasConstMajority = coalitionSeats >= parliament.constitutionalMajority;

    const highlightedParty = useMemo(
      () => parliament.parties.find((p) => p.id === activePartyId) ?? null,
      [parliament.parties, activePartyId]
    );

    return (
      <section data-testid="parliament-section" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[13px] font-bold tracking-wide text-slate-100">
              Parlamento &amp; Siyasi Partiler
            </h3>
            <p className="text-[11px] text-slate-400">
              {parliament.shortName} — {parliament.totalSeats} Sandalye
              {parliament.vacantSeats > 0 ? ` · ${parliament.vacantSeats} Boş` : ''}
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-xs font-bold text-amber-300">
              {coalitionSeats} / {parliament.totalSeats}
            </div>
            <div className="text-[10px] text-slate-400">İktidar &amp; İttifak</div>
          </div>
        </div>

        {/* SVG Semicircular Hemicycle Diagram */}
        <div className="rounded-lg border border-slate-400/15 bg-[#060d1b]/85 px-3 pt-2.5 pb-3">
          <div className="relative mx-auto w-full max-w-[320px]">
            <svg
              viewBox="0 0 260 144"
              className="block h-auto w-full"
              role="img"
              aria-label={`${parliament.name} yarım daire sandalye dağılımı`}
            >
              {/* Subtle reference arc */}
              <path
                d="M 18 130 A 112 112 0 0 1 242 130"
                fill="none"
                stroke="rgba(148, 163, 184, 0.1)"
                strokeWidth="1"
              />
              {dots.map((dot, idx) => {
                const isDimmed = activePartyId !== null && dot.partyId !== activePartyId;
                const isEmphasized = activePartyId !== null && dot.partyId === activePartyId;
                return (
                  <circle
                    key={`${dot.partyId}-${idx}`}
                    cx={dot.x}
                    cy={dot.y}
                    r={isEmphasized ? 4.2 : 3.3}
                    fill={dot.color}
                    fillOpacity={dot.isVacant ? 0.45 : isDimmed ? 0.24 : 0.96}
                    stroke={isEmphasized ? '#f8fafc' : 'rgba(6, 13, 27, 0.7)'}
                    strokeWidth={isEmphasized ? 1 : 0.5}
                    className="cursor-pointer transition-opacity duration-150"
                    onMouseEnter={() => {
                      if (!dot.isVacant) setActivePartyId(dot.partyId);
                    }}
                    onMouseLeave={() => setActivePartyId(null)}
                    onClick={() => {
                      if (!dot.isVacant) {
                        setActivePartyId((prev) => (prev === dot.partyId ? null : dot.partyId));
                      }
                    }}
                  />
                );
              })}

              {/* Center Seat Total or Hovered Party Readout */}
              <text
                x="130"
                y="112"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="20"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
              >
                {highlightedParty ? highlightedParty.seats : parliament.totalSeats}
              </text>
              <text
                x="130"
                y="128"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="'Manrope', sans-serif"
              >
                {highlightedParty ? highlightedParty.name : parliament.shortName}
              </text>
            </svg>
          </div>

          {/* Precision Proportional Bar + 301 / 360 Threshold Markers */}
          <div className="mt-2 space-y-2">
            <div className="relative pt-1 pb-1">
              <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-slate-800/80">
                {parliament.parties.map((party) => {
                  const pct = (party.seats / parliament.totalSeats) * 100;
                  const dimmed = activePartyId !== null && activePartyId !== party.id;
                  return (
                    <button
                      key={party.id}
                      type="button"
                      onMouseEnter={() => setActivePartyId(party.id)}
                      onMouseLeave={() => setActivePartyId(null)}
                      onClick={() =>
                        setActivePartyId((prev) => (prev === party.id ? null : party.id))
                      }
                      title={`${party.name}: ${party.seats} sandalye`}
                      aria-label={`${party.name} ${party.seats} sandalye`}
                      className="h-full cursor-pointer transition-opacity duration-150"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: party.color,
                        opacity: dimmed ? 0.3 : 1,
                      }}
                    />
                  );
                })}
                {parliament.vacantSeats > 0 && (
                  <div
                    className="h-full bg-slate-700/60"
                    style={{ width: `${(parliament.vacantSeats / parliament.totalSeats) * 100}%` }}
                    title={`Boş Sandalye: ${parliament.vacantSeats}`}
                  />
                )}
              </div>

              {/* Salt Çoğunluk Tick (e.g. 301) */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-sky-300"
                style={{ left: `${simplePct}%` }}
                aria-hidden="true"
              />
              {/* Anayasa Değişikliği Tick (e.g. 360) */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-amber-300"
                style={{ left: `${constPct}%` }}
                aria-hidden="true"
              />
            </div>

            {/* Threshold Indicator Readouts */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center justify-between rounded-md border border-slate-400/12 bg-slate-900/65 px-2.5 py-1.5">
                <span className="text-slate-400">Salt Çoğunluk</span>
                <span
                  className={`font-mono-num font-bold ${
                    hasSimpleMajority ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {parliament.simpleMajority} {hasSimpleMajority ? '✓' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-slate-400/12 bg-slate-900/65 px-2.5 py-1.5">
                <span className="text-slate-400">Anayasa Değişikliği</span>
                <span
                  className={`font-mono-num font-bold ${
                    hasConstMajority ? 'text-emerald-300' : 'text-slate-200'
                  }`}
                >
                  {parliament.constitutionalMajority} {hasConstMajority ? '✓' : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Party Breakdown List */}
        <div className="divide-y divide-slate-400/10 rounded-lg border border-slate-400/15 bg-[#060d1b]/70">
          {displayParties.map((party) => {
            const pct = ((party.seats / parliament.totalSeats) * 100)
              .toFixed(1)
              .replace('.', ',');
            const isSelected = activePartyId === party.id;

            return (
              <button
                key={party.id}
                type="button"
                data-party-id={party.id}
                onMouseEnter={() => setActivePartyId(party.id)}
                onMouseLeave={() => setActivePartyId(null)}
                onClick={() => setActivePartyId((prev) => (prev === party.id ? null : party.id))}
                className={`flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors ${
                  isSelected ? 'bg-sky-500/12' : 'hover:bg-slate-800/45'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PartyEmblem party={party} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: party.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {party.name}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] text-slate-400">
                      <span>{party.leader}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          party.role === 'ruling'
                            ? 'text-amber-300'
                            : party.role === 'alliance'
                              ? 'text-sky-300'
                              : party.role === 'main-opposition'
                                ? 'text-rose-300'
                                : 'text-slate-400'
                        }
                      >
                        {party.roleLabel}
                      </span>
                    </div>
                    {party.detailNote && (
                      <div className="mt-0.5 text-[10px] leading-snug text-slate-500">
                        {party.detailNote}
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono-num text-xs font-bold text-slate-100">
                    {party.seats}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-400">%{pct}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }
);

ParliamentHemicycle.displayName = 'ParliamentHemicycle';
