import React, { useEffect, useState } from 'react';
import {
  getCachedWikiImage,
  isImageCachedLoaded,
  preloadImageUrl,
  resolveWikipediaImage,
} from '../services/imageCache';

interface LeaderPortraitProps {
  name: string;
  imageUrl?: string;
  accentColor?: string;
  countryCode?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

const WIKI_NAME_OVERRIDES: Record<string, string> = {
  'Recep Tayyip Erdoğan': 'Recep Tayyip Erdoğan',
  'Donald Trump': 'Donald Trump',
  'Vladimir Putin': 'Vladimir Putin',
  'Xi Jinping': 'Xi Jinping',
  'Friedrich Merz': 'Friedrich Merz',
  'Emmanuel Macron': 'Emmanuel Macron',
  'Keir Starmer': 'Keir Starmer',
  'Mesud Pezeşkiyan': 'Masoud Pezeshkian',
  'Muhammed bin Selman': 'Mohammed bin Salman',
  'Abdülfettah es-Sisi': 'Abdel Fattah el-Sisi',
  'Kiryakos Miçotakis': 'Kyriakos Mitsotakis',
  'Volodimir Zelenski': 'Volodymyr Zelenskyy',
  'Giorgia Meloni': 'Giorgia Meloni',
  'Kasım Cömert Tokayev': 'Kassym-Jomart Tokayev',
  'İlham Aliyev': 'Ilham Aliyev',
  'Narendra Modi': 'Narendra Modi',
  'Şigeru İşiba': 'Shigeru Ishiba',
  'Luiz Inácio Lula da Silva': 'Luiz Inácio Lula da Silva',
  'Mark Carney': 'Mark Carney',
  'Anthony Albanese': 'Anthony Albanese',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Displays the real 2026 leader portrait from `countries.json` (`leaderImageUrl`)
 * backed by the global in-memory `imageCache.ts` Map so portraits download once per session
 * and NEVER render broken `<img>` placeholders in the DOM.
 */
export const LeaderPortrait: React.FC<LeaderPortraitProps> = React.memo(
  ({
    name,
    imageUrl,
    accentColor = '#a8331c',
    countryCode = 'TR',
    className = '',
    loading = 'eager',
  }) => {
    const wikiKey = `leader:${name}`;

    const getInstantCachedUrl = (): string | null => {
      if (imageUrl && isImageCachedLoaded(imageUrl)) return imageUrl;
      const wikiCached = getCachedWikiImage(wikiKey);
      if (wikiCached && isImageCachedLoaded(wikiCached)) return wikiCached;
      return null;
    };

    const [readySrc, setReadySrc] = useState<string | null>(getInstantCachedUrl);

    useEffect(() => {
      let cancelled = false;

      const instant = getInstantCachedUrl();
      if (instant) {
        setReadySrc(instant);
        return;
      }

      setReadySrc(null);

      (async () => {
        if (imageUrl) {
          const ok = await preloadImageUrl(imageUrl);
          if (cancelled) return;
          if (ok) {
            setReadySrc(imageUrl);
            return;
          }
        }

        if (
          name &&
          !/Devlet Başkanı|Hükümet Başkanı|Bakanı|Bakanlığı|Konseyi|Komitesi|İdaresi|Grubu|Heyeti|Makamı|Başkanlığı/i.test(
            name
          )
        ) {
          const enTitle = WIKI_NAME_OVERRIDES[name] ?? name;
          const wikiUrl = await resolveWikipediaImage(wikiKey, [
            { lang: 'en', title: enTitle },
            { lang: 'tr', title: name },
          ]);
          if (cancelled || !wikiUrl) return;
          const ok = await preloadImageUrl(wikiUrl);
          if (!cancelled && ok) {
            setReadySrc(wikiUrl);
          }
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [imageUrl, name, wikiKey]);

    if (!readySrc) {
      const initials = getInitials(name);
      const gradId = `portraitGlow-${countryCode}-${initials}`;
      const suitId = `suitGrad-${countryCode}-${initials}`;
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#1e293b] via-[#111827] to-[#0B111E] ${className}`}
          aria-label={`${name} devlet portresi`}
        >
          <svg viewBox="0 0 120 150" className="h-full w-full" aria-hidden="true">
            <defs>
              <radialGradient id={gradId} cx="50%" cy="34%" r="60%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.42" />
                <stop offset="100%" stopColor="#0B111E" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={suitId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            <rect width="120" height="150" fill={`url(#${gradId})`} />

            <circle
              cx="60"
              cy="56"
              r="42"
              fill="none"
              stroke="rgba(56, 189, 248, 0.28)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            <path
              d="M16,150 C18,118 35,104 60,104 C85,104 102,118 104,150 Z"
              fill={`url(#${suitId})`}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeWidth="1"
            />
            <polygon points="49,105 60,130 71,105" fill="#cbd5e1" opacity="0.88" />
            <polygon points="57,111 63,111 61.5,134 58.5,134" fill={accentColor} />

            <rect x="52" y="88" width="16" height="18" rx="4" fill="#64748b" />
            <ellipse
              cx="60"
              cy="64"
              rx="21"
              ry="26"
              fill="#94a3b8"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <path d="M39,58 C40,37 80,37 81,58 C76,47 44,47 39,58 Z" fill="#1e293b" />

            <rect
              x="8"
              y="8"
              width="28"
              height="16"
              rx="2"
              fill="rgba(11, 17, 30, 0.84)"
              stroke="rgba(56, 189, 248, 0.5)"
              strokeWidth="0.9"
            />
            <text
              x="22"
              y="19"
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="Cinzel, Georgia, serif"
            >
              {countryCode}
            </text>

            <text
              x="60"
              y="69"
              textAnchor="middle"
              fill="rgba(241, 245, 249, 0.72)"
              fontSize="14"
              fontWeight="700"
              fontFamily="Cinzel, Georgia, serif"
            >
              {initials}
            </text>
          </svg>
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden bg-[#0B111E] ${className}`}>
        <img
          src={readySrc}
          alt={name}
          referrerPolicy="no-referrer"
          loading={loading}
          decoding="async"
          onError={() => setReadySrc(null)}
          className="h-full w-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_16px_rgba(0,0,0,0.52)]" />
      </div>
    );
  }
);

LeaderPortrait.displayName = 'LeaderPortrait';
