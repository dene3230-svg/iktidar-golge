import React, { useEffect, useState } from 'react';
import {
  getPartyLogoSpec,
  type PartyLogoId,
  type PartyLogoSpec,
} from '../game/ideologyData';
import {
  getCachedWikiImage,
  isImageCachedLoaded,
  preloadImageUrl,
  resolveWikipediaImage,
} from '../services/imageCache';

export type PartyLogoSize = 'xs' | 'sm' | 'md' | 'lg';

interface PartyLogoBadgeProps {
  /** Party or bloc ID (e.g. 'akp', 'chp', 'mhp', 'iyi', 'dem', 'yeniyol', 'nationalist', 'left', 'liberal') */
  partyId: string;
  /** Optional secondary party ID for coalition blocs like MHP / İYİ */
  secondaryPartyId?: string;
  /** Optional custom Wikimedia logo URL & Wikipedia title (used for foreign parties in Parliament) */
  customLogoUrl?: string;
  customWikiTitle?: string;
  customName?: string;
  customColor?: string;
  size?: PartyLogoSize;
  className?: string;
}

const SIZE_CLASSES: Record<PartyLogoSize, string> = {
  xs: 'h-5 w-5 rounded-md p-0.5',
  sm: 'h-7 w-7 rounded-lg p-1',
  md: 'h-10 w-10 rounded-xl p-1.5',
  lg: 'h-12 w-12 rounded-xl p-1.5',
};

/**
 * Bespoke vector emblem fallback (no text letters!) rendered ONLY if Wikimedia Commons is offline/blocked.
 */
function renderPartyVectorFallback(id: PartyLogoId, primary: string, secondary: string, name: string) {
  switch (id) {
    case 'akp':
      // Radiant lightbulb emblem
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <g stroke={primary} strokeWidth="3.2" strokeLinecap="round">
            <line x1="32" y1="5" x2="32" y2="12" />
            <line x1="15" y1="12" x2="20" y2="17" />
            <line x1="49" y1="12" x2="44" y2="17" />
            <line x1="8" y1="28" x2="15" y2="28" />
            <line x1="56" y1="28" x2="49" y2="28" />
          </g>
          <path
            d="M32 16 C22 16 18 24 21 33 C22.5 37 25 40 25 44 H39 C39 40 41.5 37 43 33 C46 24 42 16 32 16 Z"
            fill={primary}
            stroke={secondary}
            strokeWidth="2"
          />
          <rect x="25" y="46" width="14" height="4.5" rx="2" fill="#1E293B" />
          <rect x="27" y="52.5" width="10" height="4" rx="2" fill="#475569" />
        </svg>
      );
    case 'chp':
      // Six arrows fanning diagonally from bottom-left on crimson field
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <rect x="3" y="3" width="58" height="58" rx="10" fill={primary} />
          <g stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" fill="none">
            <path d="M12 50 L24 14" />
            <path d="M15 51 L31 15" />
            <path d="M18 52 L38 18" />
            <path d="M21 53 L44 23" />
            <path d="M24 54 L49 30" />
            <path d="M26 55 L52 38" />
          </g>
          <g fill="#FFFFFF">
            <polygon points="24,11 20,18 26,18" />
            <polygon points="32,12 27,18 33,19" />
            <polygon points="39,15 34,20 40,22" />
            <polygon points="46,21 40,25 45,28" />
            <polygon points="51,28 45,31 49,35" />
            <polygon points="54,37 47,38 50,43" />
          </g>
        </svg>
      );
    case 'mhp':
      // Three white crescents on crimson heraldic field
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <rect x="3" y="3" width="58" height="58" rx="10" fill={primary} />
          {[
            [32, 21],
            [20, 42],
            [44, 42],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`}>
              <circle cx="0" cy="0" r="9.2" fill="#FFFFFF" />
              <circle cx="3.1" cy="0" r="7.2" fill={primary} />
            </g>
          ))}
        </svg>
      );
    case 'iyi':
      // Eight-ray golden sun over turquoise horizon
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <rect x="3" y="3" width="58" height="58" rx="10" fill={primary} />
          <g transform="translate(32,32)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <polygon
                key={deg}
                points="0,-24 4,-11 -4,-11"
                fill={secondary}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="10.5" fill={secondary} stroke="#FFFFFF" strokeWidth="1.8" />
          </g>
        </svg>
      );
    case 'dem':
      // Blossoming purple-green sun tree emblem
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <circle cx="32" cy="32" r="28" fill="#FAF5FF" stroke={primary} strokeWidth="3" />
          <path d="M32 52 V28" stroke={secondary} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="32" cy="21" r="8" fill="#F59E0B" />
          <circle cx="20" cy="28" r="6.5" fill={primary} />
          <circle cx="44" cy="28" r="6.5" fill={primary} />
          <circle cx="24" cy="18" r="5.5" fill={secondary} />
          <circle cx="40" cy="18" r="5.5" fill={secondary} />
        </svg>
      );
    case 'yeniyol':
      // Rising pathway / twin-leaf reform emblem in azure & teal
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <circle cx="32" cy="32" r="28" fill={primary} />
          <path
            d="M18 46 C22 30 34 22 48 16 C44 31 35 42 18 46 Z"
            fill="#FFFFFF"
          />
          <path
            d="M22 48 C29 38 38 30 48 26"
            fill="none"
            stroke={secondary}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      // Generic parliamentary heraldic star crest (for YENİ / foreign / other parties)
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={`${name} amblemi`}>
          <circle cx="32" cy="32" r="27" fill={primary} stroke={secondary} strokeWidth="3" />
          <polygon
            points="32,14 37,26 50,26 39.5,34 43.5,47 32,39 20.5,47 24.5,34 14,26 27,26"
            fill="#FFFFFF"
          />
        </svg>
      );
  }
}

const SinglePartyEmblem: React.FC<{
  spec: PartyLogoSpec;
  size: PartyLogoSize;
  className?: string;
}> = React.memo(({ spec, size, className = '' }) => {
  const wikiKey = `partylogo:${spec.id}:${spec.wikiTitle ?? ''}`;

  const getInstant = (): string | null => {
    for (const u of spec.imageUrls) {
      if (isImageCachedLoaded(u)) return u;
    }
    if (spec.wikiTitle) {
      const cached = getCachedWikiImage(wikiKey);
      if (cached && isImageCachedLoaded(cached)) return cached;
    }
    return null;
  };

  const [readySrc, setReadySrc] = useState<string | null>(getInstant);
  const urlsKey = spec.imageUrls.join('|');

  useEffect(() => {
    let alive = true;
    const instant = getInstant();
    if (instant) {
      setReadySrc(instant);
      return;
    }
    setReadySrc(null);

    (async () => {
      for (const candidate of spec.imageUrls) {
        const ok = await preloadImageUrl(candidate, 3800);
        if (!alive) return;
        if (ok) {
          setReadySrc(candidate);
          return;
        }
      }
      if (spec.wikiTitle) {
        const wikiUrl = await resolveWikipediaImage(
          wikiKey,
          [{ lang: 'en', title: spec.wikiTitle }],
          3200
        );
        if (!alive || !wikiUrl) return;
        const ok = await preloadImageUrl(wikiUrl, 3800);
        if (alive && ok) {
          setReadySrc(wikiUrl);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [spec.id, urlsKey, spec.wikiTitle, wikiKey]);

  const sizeClass = SIZE_CLASSES[size];

  return (
    <div
      data-party-logo-id={spec.id}
      data-party-logo-loaded={readySrc ? 'image' : 'vector-fallback'}
      title={spec.name}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border bg-white/95 shadow-[0_2px_8px_rgba(2,6,23,0.45)] ${sizeClass} ${className}`}
      style={{ borderColor: `${spec.primaryColor}66` }}
    >
      {readySrc ? (
        <img
          src={readySrc}
          alt={`${spec.name} resmi logosu`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setReadySrc(null)}
          className="h-full w-full object-contain"
        />
      ) : (
        renderPartyVectorFallback(spec.id, spec.primaryColor, spec.secondaryColor, spec.name)
      )}
    </div>
  );
});

SinglePartyEmblem.displayName = 'SinglePartyEmblem';

/**
 * Official Political Party Logo Capsule (`bg-white/95 rounded-xl p-1.5 object-contain`).
 * Renders authentic Wikimedia Commons party logos with bespoke vector symbol fallback on error/offline.
 * Supports coalition dual-logo display (e.g., MHP + İYİ Parti) cleanly.
 */
export const PartyLogoBadge: React.FC<PartyLogoBadgeProps> = React.memo(
  ({
    partyId,
    secondaryPartyId,
    customLogoUrl,
    customWikiTitle,
    customName,
    customColor,
    size = 'md',
    className = '',
  }) => {
    const baseSpec = getPartyLogoSpec(partyId);
    const resolvedSpec: PartyLogoSpec =
      customLogoUrl || customWikiTitle || customName
        ? {
            ...baseSpec,
            name: customName ?? baseSpec.name,
            primaryColor: customColor ?? baseSpec.primaryColor,
            imageUrls: customLogoUrl
              ? [customLogoUrl, ...baseSpec.imageUrls.filter((u) => u !== customLogoUrl)]
              : baseSpec.imageUrls,
            wikiTitle: customWikiTitle ?? baseSpec.wikiTitle,
          }
        : baseSpec;

    if (secondaryPartyId) {
      const secondarySpec = getPartyLogoSpec(secondaryPartyId);
      const secondarySize: PartyLogoSize =
        size === 'lg' ? 'sm' : size === 'md' ? 'xs' : 'xs';
      return (
        <div className={`relative inline-flex shrink-0 items-center ${className}`}>
          <SinglePartyEmblem spec={resolvedSpec} size={size} />
          <div className="-ml-2.5 mt-auto translate-y-1">
            <SinglePartyEmblem
              spec={secondarySpec}
              size={secondarySize}
              className="ring-2 ring-[#071123]"
            />
          </div>
        </div>
      );
    }

    return <SinglePartyEmblem spec={resolvedSpec} size={size} className={className} />;
  }
);

PartyLogoBadge.displayName = 'PartyLogoBadge';
