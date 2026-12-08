import React, { useEffect, useState } from 'react';
import type { EmblemSpec } from '../game/emblemRegistry';
import {
  getCachedWikiImage,
  isImageCachedLoaded,
  preloadImageUrl,
  resolveWikipediaImage,
} from '../services/imageCache';

interface OfficialEmblemProps {
  spec: EmblemSpec;
  size?: number;
  className?: string;
  /** Render crisp square or circular frame */
  shape?: 'circle' | 'rounded';
  /** Show bottom monogram banner inside the SVG fallback */
  showShortCode?: boolean;
}

const FallbackEmblemSvg: React.FC<{
  spec: EmblemSpec;
  size: number;
  showShortCode: boolean;
}> = ({ spec, size, showShortCode }) => {
  const { motif, primaryColor, accentColor, shortCode } = spec;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={spec.label}
      className="h-full w-full"
    >
      {/* Outer command medallion */}
      <circle cx="32" cy="32" r="30" fill="#0B111E" stroke={accentColor} strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="25.5"
        fill={primaryColor}
        fillOpacity="0.32"
        stroke={accentColor}
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Agency specific insignia */}
      {motif === 'mit' && (
        <>
          <circle cx="32" cy="29" r="14.5" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.82" />
          <ellipse cx="32" cy="29" rx="7" ry="14.5" stroke={accentColor} strokeWidth="1.1" strokeOpacity="0.6" />
          <line x1="17.5" y1="29" x2="46.5" y2="29" stroke={accentColor} strokeWidth="1.1" strokeOpacity="0.6" />
          <path
            d="M35.5 22.5A7 7 0 1 0 35.5 35.5A5.5 5.5 0 1 1 35.5 22.5Z"
            fill="#ef4444"
            stroke="#fde047"
            strokeWidth="0.9"
          />
          <polygon
            points="39,26 40.1,28.5 42.8,28.7 40.7,30.4 41.4,33 39,31.5 36.6,33 37.3,30.4 35.2,28.7 37.9,28.5"
            fill="#fde047"
          />
        </>
      )}

      {motif === 'cia' && (
        <>
          <path
            d="M32 11L35.5 27.5L52 31L35.5 34.5L32 51L28.5 34.5L12 31L28.5 27.5Z"
            fill={accentColor}
            fillOpacity="0.9"
          />
          <path d="M20 19L32 26L44 19L37 31L44 43L32 36L20 43L27 31Z" fill="#38bdf8" fillOpacity="0.45" />
          <circle cx="32" cy="31" r="5" fill="#0B111E" stroke={accentColor} strokeWidth="1.5" />
        </>
      )}

      {motif === 'svr' && (
        <>
          <path
            d="M32 11L46 17V32C46 41 39.5 47.5 32 51C24.5 47.5 18 41 18 32V17L32 11Z"
            fill="#1e3a8a"
            fillOpacity="0.72"
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <line x1="32" y1="14" x2="32" y2="47" stroke="#f8fafc" strokeWidth="2.2" />
          <line x1="25" y1="23" x2="39" y2="23" stroke={accentColor} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="6" stroke={accentColor} strokeWidth="1.2" fill="none" />
        </>
      )}

      {motif === 'mossad' && (
        <>
          <path d="M32 15V45" stroke={accentColor} strokeWidth="2" />
          <path d="M24 21C24 29 40 29 40 21" stroke={accentColor} strokeWidth="1.6" fill="none" />
          <path d="M20 19C20 34 44 34 44 19" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
          <path d="M26 45H38" stroke={accentColor} strokeWidth="2" />
        </>
      )}

      {motif === 'mi6' && (
        <>
          <path d="M20 21L26 26L32 16L38 26L44 21L42 31H22L20 21Z" fill={accentColor} fillOpacity="0.88" />
          <path
            d="M22 34H42V40C42 45 37 49 32 51C27 49 22 45 22 40V34Z"
            fill="#0f766e"
            stroke={accentColor}
            strokeWidth="1.4"
          />
        </>
      )}

      {(motif === 'psia' || motif === 'raw' || motif === 'nis') && (
        <>
          <circle cx="32" cy="29" r="14" stroke={accentColor} strokeWidth="1.5" fill={primaryColor} fillOpacity="0.45" />
          <polygon
            points="32,16 35.5,24.5 44.5,25.2 37.6,31 39.7,39.8 32,35.1 24.3,39.8 26.4,31 19.5,25.2 28.5,24.5"
            fill={accentColor}
            fillOpacity="0.9"
          />
        </>
      )}

      {(motif === 'bnd' || motif === 'dgse' || motif === 'mss' || motif === 'vaja' || motif === 'shield') && (
        <>
          <path
            d="M32 12L47 18V32C47 41.5 40 48 32 51.5C24 48 17 41.5 17 32V18L32 12Z"
            fill={primaryColor}
            fillOpacity="0.65"
            stroke={accentColor}
            strokeWidth="1.7"
          />
          <path
            d="M22 30C25.5 24.5 38.5 24.5 42 30C38.5 35.5 25.5 35.5 22 30Z"
            fill="#0B111E"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <circle cx="32" cy="30" r="3.4" fill={accentColor} />
        </>
      )}

      {/* State Coats of Arms motifs */}
      {(motif === 'crest_star' || motif === 'crest_eagle' || motif === 'crest_crown' || motif === 'crest_lion') && (
        <>
          {/* Laurel wreath arc */}
          <path
            d="M17 36C16 24 22 15 32 13C42 15 48 24 47 36"
            stroke={accentColor}
            strokeWidth="1.4"
            strokeDasharray="3 2"
            fill="none"
          />
          <path
            d="M21 19H43V33C43 41 37.8 46.5 32 49C26.2 46.5 21 41 21 33V19Z"
            fill={primaryColor}
            stroke={accentColor}
            strokeWidth="1.7"
          />
          {motif === 'crest_star' && (
            <polygon
              points="32,22 34.4,28.2 41,28.6 35.9,32.7 37.6,39 32,35.4 26.4,39 28.1,32.7 23,28.6 29.6,28.2"
              fill={accentColor}
            />
          )}
          {motif === 'crest_eagle' && (
            <path
              d="M32 22L36 27L42 25L38 33L35 32L36 40L32 37L28 40L29 32L26 33L22 25L28 27L32 22Z"
              fill={accentColor}
            />
          )}
          {motif === 'crest_crown' && (
            <path
              d="M23 36L25 25L29.5 30L32 23L34.5 30L39 25L41 36H23Z"
              fill={accentColor}
            />
          )}
          {motif === 'crest_lion' && (
            <path
              d="M26 38V27C26 24 29 22 32 22C35 22 38 24 38 27V38L32 34L26 38Z"
              fill={accentColor}
            />
          )}
        </>
      )}

      {/* Parliament & Defense Seals */}
      {motif === 'parliament' && (
        <>
          <path d="M18 26L32 16L46 26H18Z" fill={accentColor} fillOpacity="0.9" />
          <rect x="20" y="28" width="4" height="14" fill="#f8fafc" />
          <rect x="27" y="28" width="4" height="14" fill="#f8fafc" />
          <rect x="33" y="28" width="4" height="14" fill="#f8fafc" />
          <rect x="40" y="28" width="4" height="14" fill="#f8fafc" />
          <rect x="17" y="42" width="30" height="3.5" rx="1" fill={accentColor} />
        </>
      )}

      {(motif === 'defense' || motif === 'ministry_defense') && (
        <>
          <line x1="19" y1="43" x2="45" y2="17" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="45" y1="43" x2="19" y2="17" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M32 16L42 20V31C42 38 37.5 43 32 45.5C26.5 43 22 38 22 31V20L32 16Z"
            fill={primaryColor}
            stroke={accentColor}
            strokeWidth="1.6"
          />
          <polygon
            points="32,23 33.8,28 39,28.3 34.9,31.5 36.2,36.5 32,33.7 27.8,36.5 29.1,31.5 25,28.3 30.2,28"
            fill={accentColor}
          />
        </>
      )}

      {/* Cabinet Ministry Emblems */}
      {motif === 'ministry_justice' && (
        <>
          <line x1="32" y1="16" x2="32" y2="43" stroke={accentColor} strokeWidth="2.2" />
          <line x1="20" y1="22" x2="44" y2="22" stroke={accentColor} strokeWidth="2" />
          <path d="M17 32L20 22L23 32C21.5 34.5 18.5 34.5 17 32Z" fill="#f8fafc" />
          <path d="M41 32L44 22L47 32C45.5 34.5 42.5 34.5 41 32Z" fill="#f8fafc" />
          <rect x="24" y="42" width="16" height="3" rx="1" fill={accentColor} />
        </>
      )}

      {motif === 'ministry_interior' && (
        <>
          <path
            d="M32 14L45 19V32C45 40 39 46 32 49C25 46 19 40 19 32V19L32 14Z"
            fill={primaryColor}
            stroke={accentColor}
            strokeWidth="1.8"
          />
          <polygon
            points="32,22 34.4,28.5 41,28.8 35.8,33 37.6,39.5 32,35.8 26.4,39.5 28.2,33 23,28.8 29.6,28.5"
            fill="#f8fafc"
          />
        </>
      )}

      {motif === 'ministry_foreign' && (
        <>
          <circle cx="32" cy="30" r="14" stroke={accentColor} strokeWidth="1.8" />
          <ellipse cx="32" cy="30" rx="6.5" ry="14" stroke="#f8fafc" strokeWidth="1.3" />
          <line x1="18" y1="30" x2="46" y2="30" stroke="#f8fafc" strokeWidth="1.3" />
          <line x1="20" y1="23" x2="44" y2="23" stroke={accentColor} strokeWidth="1" />
          <line x1="20" y1="37" x2="44" y2="37" stroke={accentColor} strokeWidth="1" />
        </>
      )}

      {motif === 'ministry_finance' && (
        <>
          <circle cx="32" cy="30" r="14" fill={primaryColor} stroke={accentColor} strokeWidth="1.8" />
          <path d="M23 36L29 29L34 33L42 22" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="37,22 42,22 42,27" stroke={accentColor} strokeWidth="2.2" fill="none" />
        </>
      )}

      {motif === 'ministry_education' && (
        <>
          <path d="M18 25L32 19L46 25L32 31L18 25Z" fill={accentColor} />
          <path d="M22 29V38C22 38 27 42 32 42C37 42 42 38 42 38V29" stroke="#f8fafc" strokeWidth="2" />
        </>
      )}

      {motif === 'ministry_health' && (
        <>
          <rect x="28" y="18" width="8" height="24" rx="1.5" fill="#f8fafc" />
          <rect x="20" y="26" width="24" height="8" rx="1.5" fill="#f8fafc" />
        </>
      )}

      {motif === 'ministry_energy' && (
        <polygon points="35,14 22,32 31,32 29,46 42,28 33,28" fill={accentColor} />
      )}

      {motif === 'ministry_transport' && (
        <>
          <path d="M18 36H46" stroke={accentColor} strokeWidth="2.2" />
          <path d="M22 36C24 25 40 25 42 36" stroke="#f8fafc" strokeWidth="2" fill="none" />
          <circle cx="32" cy="23" r="4" fill={accentColor} />
        </>
      )}

      {motif === 'ministry_industry' && (
        <>
          <circle cx="32" cy="30" r="11" stroke={accentColor} strokeWidth="3.2" strokeDasharray="4 3" />
          <circle cx="32" cy="30" r="5" fill="#f8fafc" />
        </>
      )}

      {/* Political Party Emblems */}
      {motif === 'party_bulb' && (
        <>
          <circle cx="32" cy="27" r="9" fill={accentColor} />
          <rect x="28" y="36" width="8" height="5" rx="1" fill="#f8fafc" />
          <line x1="32" y1="13" x2="32" y2="16" stroke={accentColor} strokeWidth="2" />
          <line x1="19" y1="27" x2="16" y2="27" stroke={accentColor} strokeWidth="2" />
          <line x1="48" y1="27" x2="45" y2="27" stroke={accentColor} strokeWidth="2" />
        </>
      )}

      {motif === 'party_arrows' && (
        <>
          <line x1="20" y1="40" x2="32" y2="16" stroke="#ffffff" strokeWidth="2.2" />
          <line x1="26" y1="41" x2="36" y2="18" stroke="#ffffff" strokeWidth="2" />
          <line x1="32" y1="42" x2="41" y2="21" stroke="#ffffff" strokeWidth="2" />
          <line x1="38" y1="42" x2="45" y2="26" stroke="#ffffff" strokeWidth="1.8" />
        </>
      )}

      {motif === 'party_crescent' && (
        <>
          <path d="M35 19A11 11 0 1 0 35 41A8.5 8.5 0 1 1 35 19Z" fill={accentColor} />
          <circle cx="39" cy="30" r="2.6" fill={accentColor} />
        </>
      )}

      {motif === 'party_sun' && (
        <>
          <circle cx="32" cy="30" r="8" fill={accentColor} />
          <circle cx="32" cy="30" r="13" stroke={accentColor} strokeWidth="2.4" strokeDasharray="3 3" />
        </>
      )}

      {motif === 'party_star' && (
        <polygon
          points="32,16 35.8,25.5 46,26.2 38.2,32.8 40.6,42.5 32,37.2 23.4,42.5 25.8,32.8 18,26.2 28.2,25.5"
          fill={accentColor}
        />
      )}

      {motif === 'party_shield' && (
        <path
          d="M32 16L44 21V32C44 39.5 38.5 44.5 32 47C25.5 44.5 20 39.5 20 32V21L32 16Z"
          fill={primaryColor}
          stroke={accentColor}
          strokeWidth="2"
        />
      )}

      {/* Optional monogram ribbon */}
      {showShortCode && (
        <>
          <rect x="12" y="45.5" width="40" height="12" rx="3" fill="#0B111E" stroke={accentColor} strokeWidth="1.1" />
          <text
            x="32"
            y="54"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize={shortCode.length > 5 ? '6.8' : '8.2'}
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            {shortCode.slice(0, 8)}
          </text>
        </>
      )}
    </svg>
  );
};

/**
 * Memoized worldwide official emblem component backed by `imageCache.ts`.
 * Preloads the real official Wikimedia/Wikipedia logo in memory and swaps smoothly ONLY
 * once decoded (`naturalWidth > 0`), guaranteeing ZERO broken `<img>` placeholders anywhere.
 */
export const OfficialEmblem: React.FC<OfficialEmblemProps> = React.memo(
  ({ spec, size = 40, className = '', shape = 'circle', showShortCode = true }) => {
    const initialLoadedUrl = (() => {
      if (spec.imageUrl && isImageCachedLoaded(spec.imageUrl)) {
        return spec.imageUrl;
      }
      const cachedWiki = getCachedWikiImage(spec.id);
      if (cachedWiki && isImageCachedLoaded(cachedWiki)) {
        return cachedWiki;
      }
      return null;
    })();

    const [readyUrl, setReadyUrl] = useState<string | null>(initialLoadedUrl);

    useEffect(() => {
      let cancelled = false;

      if (spec.imageUrl && isImageCachedLoaded(spec.imageUrl)) {
        setReadyUrl(spec.imageUrl);
        return;
      }
      const cachedWiki = getCachedWikiImage(spec.id);
      if (cachedWiki && isImageCachedLoaded(cachedWiki)) {
        setReadyUrl(cachedWiki);
        return;
      }

      setReadyUrl(null);

      (async () => {
        if (spec.imageUrl) {
          const ok = await preloadImageUrl(spec.imageUrl);
          if (cancelled) return;
          if (ok) {
            setReadyUrl(spec.imageUrl);
            return;
          }
        }

        if (spec.wikiTitles && spec.wikiTitles.length > 0) {
          const wikiUrl = await resolveWikipediaImage(spec.id, spec.wikiTitles);
          if (cancelled || !wikiUrl) return;
          const ok = await preloadImageUrl(wikiUrl);
          if (!cancelled && ok) {
            setReadyUrl(wikiUrl);
          }
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [spec.id, spec.imageUrl, spec.wikiTitles]);

    const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

    if (readyUrl) {
      return (
        <div
          style={{ width: size, height: size }}
          title={spec.label}
          className={`relative shrink-0 overflow-hidden border border-slate-600/70 ${radiusClass} ${
            spec.lightBackdrop ? 'bg-slate-100/95 p-1' : 'bg-[#0D1525] p-1'
          } flex items-center justify-center shadow-inner ${className}`}
        >
          <img
            src={readyUrl}
            alt={spec.label}
            referrerPolicy="no-referrer"
            decoding="async"
            className="h-full w-full object-contain"
          />
        </div>
      );
    }

    return (
      <div
        style={{ width: size, height: size }}
        title={spec.label}
        className={`relative shrink-0 overflow-hidden ${radiusClass} ${className}`}
      >
        <FallbackEmblemSvg spec={spec} size={size} showShortCode={showShortCode} />
      </div>
    );
  }
);

OfficialEmblem.displayName = 'OfficialEmblem';
