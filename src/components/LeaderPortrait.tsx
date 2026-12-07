import React, { useEffect, useState } from 'react';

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

const wikiCache = new Map<string, string | null>();

async function fetchWikipediaPortrait(leaderName: string): Promise<string | null> {
  if (!leaderName || /Devlet Başkanı|Hükümet Başkanı/i.test(leaderName)) {
    return null;
  }
  if (wikiCache.has(leaderName)) {
    return wikiCache.get(leaderName) ?? null;
  }

  const enTitle = WIKI_NAME_OVERRIDES[leaderName] ?? leaderName;
  const endpoints = [
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(enTitle.replace(/\s+/g, '_'))}`,
    `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(leaderName.replace(/\s+/g, '_'))}`,
  ];

  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(url, {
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
        wikiCache.set(leaderName, found);
        return found;
      }
    } catch {
      // Try next endpoint or fall back cleanly
    } finally {
      window.clearTimeout(timer);
    }
  }

  wikiCache.set(leaderName, null);
  return null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Displays the real 2026 leader portrait from `countries.json` (`leaderImageUrl`)
 * with `referrerPolicy="no-referrer"` and `object-cover object-top`.
 * On load error, automatically fetches the live profile photo via the Wikipedia REST API
 * before falling back to a heraldic state portrait crest when completely offline.
 */
export const LeaderPortrait: React.FC<LeaderPortraitProps> = ({
  name,
  imageUrl,
  accentColor = '#a8331c',
  countryCode = 'TR',
  className = '',
  loading = 'eager',
}) => {
  const [activeSrc, setActiveSrc] = useState<string | null>(imageUrl ?? null);
  const [triedWiki, setTriedWiki] = useState(false);
  const [allFailed, setAllFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(imageUrl ?? null);
    setTriedWiki(false);
    setAllFailed(!imageUrl);

    if (!imageUrl) {
      let cancelled = false;
      fetchWikipediaPortrait(name).then((wikiSrc) => {
        if (cancelled) return;
        setTriedWiki(true);
        if (wikiSrc) {
          setActiveSrc(wikiSrc);
          setAllFailed(false);
        } else {
          setAllFailed(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [imageUrl, name]);

  const handleImageError = () => {
    if (!triedWiki) {
      setTriedWiki(true);
      fetchWikipediaPortrait(name).then((wikiSrc) => {
        if (wikiSrc && wikiSrc !== activeSrc) {
          setActiveSrc(wikiSrc);
          setAllFailed(false);
        } else {
          setAllFailed(true);
        }
      });
    } else {
      setAllFailed(true);
    }
  };

  if (!activeSrc || allFailed) {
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
        src={activeSrc}
        alt={name}
        referrerPolicy="no-referrer"
        loading={loading}
        decoding="async"
        onError={handleImageError}
        className="h-full w-full object-cover object-top"
      />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_16px_rgba(0,0,0,0.52)]" />
    </div>
  );
};
