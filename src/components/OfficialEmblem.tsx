import React, { useEffect, useState } from 'react';
import type { EmblemFallbackMotif, OfficialEmblemSpec } from '../game/officialEmblems';
import { isImageCachedLoaded, preloadImageUrl } from '../services/imageCache';

export type OfficialEmblemSize = 'xs' | 'sm' | 'md' | 'lg';

interface OfficialEmblemProps {
  spec: OfficialEmblemSpec;
  size?: OfficialEmblemSize;
  className?: string;
}

const SIZE_CLASSES: Record<OfficialEmblemSize, string> = {
  xs: 'h-6 w-6 rounded-md p-0.5',
  sm: 'h-8 w-8 rounded-lg p-1',
  md: 'h-10 w-10 rounded-xl p-1.5',
  lg: 'h-12 w-12 rounded-xl p-1.5',
};

function renderFallbackCrest(
  motif: EmblemFallbackMotif,
  primary: string,
  secondary: string,
  monogram: string
) {
  const shortLabel = monogram.length > 6 ? monogram.slice(0, 6) : monogram;
  const fontSize = shortLabel.length >= 6 ? 10 : shortLabel.length >= 4 ? 12 : 14;

  // Bespoke official-style heraldic crest SVG when offline or image blocked
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      role="img"
      aria-label={`${monogram} kurumsal amblemi`}
    >
      {/* Crisp heraldic outer seal ring */}
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="#FFFFFF"
        stroke={primary}
        strokeWidth="3.2"
      />
      <circle
        cx="32"
        cy="32"
        r="24.5"
        fill="none"
        stroke={secondary}
        strokeWidth="1.2"
        strokeDasharray="3 2"
        opacity="0.7"
      />

      {/* Top motif accent (crescent-star or institutional symbol) */}
      {motif === 'crescent-star' || motif === 'defense' || motif === 'security' || motif === 'justice' ? (
        <g transform="translate(32, 16.5)">
          <circle cx="-2.5" cy="0" r="5.2" fill={primary} />
          <circle cx="-0.7" cy="0" r="4.1" fill="#FFFFFF" />
          <polygon
            points="4.2,-3.2 5.1,-0.8 7.5,-0.8 5.5,0.6 6.2,3 4.2,1.6 2.2,3 2.9,0.6 0.9,-0.8 3.3,-0.8"
            fill={primary}
          />
        </g>
      ) : motif === 'energy' ? (
        <path
          d="M34 9 L25 21 H31.5 L29.5 28 L39 16 H32.5 Z"
          fill={secondary}
          stroke={primary}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      ) : motif === 'transport' ? (
        <g>
          <path d="M18 20 H46" stroke={primary} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 15 H42" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="25" cy="23.5" r="2.2" fill={primary} />
          <circle cx="39" cy="23.5" r="2.2" fill={primary} />
        </g>
      ) : motif === 'tech' ? (
        <g stroke={primary} strokeWidth="1.6" fill="none">
          <rect x="26" y="11" width="12" height="12" rx="2" fill={secondary} fillOpacity="0.18" />
          <path d="M29 8 V11 M35 8 V11 M29 23 V26 M35 23 V26 M23 14 H26 M23 20 H26 M38 14 H41 M38 20 H41" />
        </g>
      ) : motif === 'finance' ? (
        <g fill={primary}>
          <path d="M21 22 H43 V24 H21 Z M24 14 H27 V22 H24 Z M30.5 14 H33.5 V22 H30.5 Z M37 14 H40 V22 H37 Z" />
          <polygon points="32,8.5 44,13.5 20,13.5" fill={secondary} />
        </g>
      ) : (
        <g>
          <circle cx="32" cy="16.5" r="6" fill="none" stroke={primary} strokeWidth="1.8" />
          <ellipse cx="32" cy="16.5" rx="2.8" ry="6" fill="none" stroke={secondary} strokeWidth="1.2" />
          <line x1="26" y1="16.5" x2="38" y2="16.5" stroke={primary} strokeWidth="1.2" />
        </g>
      )}

      {/* Official bold corporate/ministry monogram banner */}
      <rect x="9" y="29.5" width="46" height="17" rx="4" fill={primary} />
      <text
        x="32"
        y="41.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={fontSize}
        fontWeight="800"
        fontFamily="'Plus Jakarta Sans', 'Manrope', sans-serif"
        letterSpacing="0.03em"
      >
        {shortLabel}
      </text>

      {/* Bottom decorative underline */}
      <path
        d="M22 52 Q32 56 42 52"
        fill="none"
        stroke={secondary}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * High-contrast Official Emblem Capsule for Ministries & Strategic State Agencies.
 * Renders real Wikimedia Commons SVG/PNG emblems inside a bright crisp badge (`bg-white/95`)
 * backed by session-wide `imageCache.ts` and a bespoke vector heraldic fallback on error/offline.
 */
export const OfficialEmblem: React.FC<OfficialEmblemProps> = React.memo(
  ({ spec, size = 'md', className = '' }) => {
    const getInstantUrl = (): string | null => {
      for (const u of spec.imageUrls) {
        if (isImageCachedLoaded(u)) return u;
      }
      return null;
    };

    const [readySrc, setReadySrc] = useState<string | null>(getInstantUrl);
    const urlsKey = spec.imageUrls.join('|');

    useEffect(() => {
      let alive = true;
      const instant = getInstantUrl();
      if (instant) {
        setReadySrc(instant);
        return;
      }

      setReadySrc(null);
      if (spec.imageUrls.length === 0) return;

      (async () => {
        for (const candidate of spec.imageUrls) {
          const ok = await preloadImageUrl(candidate, 4000);
          if (!alive) return;
          if (ok) {
            setReadySrc(candidate);
            return;
          }
        }
      })();

      return () => {
        alive = false;
      };
    }, [spec.id, urlsKey]);

    const sizeClass = SIZE_CLASSES[size];

    return (
      <div
        data-emblem-id={spec.id}
        data-emblem-loaded={readySrc ? 'image' : 'fallback'}
        title={spec.name}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden border bg-white/95 shadow-[0_2px_8px_rgba(2,6,23,0.45)] ${sizeClass} ${className}`}
        style={{ borderColor: `${spec.primaryColor}55` }}
      >
        {readySrc ? (
          <img
            src={readySrc}
            alt={`${spec.name} resmi amblemi`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setReadySrc(null)}
            className="h-full w-full object-contain"
          />
        ) : (
          renderFallbackCrest(
            spec.fallbackMotif,
            spec.primaryColor,
            spec.secondaryColor,
            spec.monogram
          )
        )}
      </div>
    );
  }
);

OfficialEmblem.displayName = 'OfficialEmblem';
