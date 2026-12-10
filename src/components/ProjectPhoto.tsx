import React, { useEffect, useState } from 'react';
import type { ProjectVisualTheme } from '../game/ministryData';
import { isImageCachedLoaded, preloadImageUrl } from '../services/imageCache';

interface ProjectPhotoProps {
  projectId: string;
  title: string;
  imageUrl: string;
  theme: ProjectVisualTheme;
  className?: string;
}

const THEME_PALETTES: Record<ProjectVisualTheme, { bg1: string; bg2: string; accent: string }> = {
  air: { bg1: '#0C1E3A', bg2: '#1E3A5F', accent: '#38BDF8' },
  missile: { bg1: '#1E1428', bg2: '#3B1D36', accent: '#F87171' },
  armor: { bg1: '#1A241E', bg2: '#2D3A2E', accent: '#FBBF24' },
  finance: { bg1: '#131C30', bg2: '#26344F', accent: '#FBBF24' },
  security: { bg1: '#0D1B2A', bg2: '#1B365D', accent: '#60A5FA' },
  diplomacy: { bg1: '#171532', bg2: '#2B275C', accent: '#C084FC' },
  tech: { bg1: '#0A1E2E', bg2: '#133C55', accent: '#22D3EE' },
  space: { bg1: '#070D1F', bg2: '#18244A', accent: '#818CF8' },
  energy: { bg1: '#1F1610', bg2: '#3D2716', accent: '#FB923C' },
  rail: { bg1: '#0E1C2E', bg2: '#1F3B5C', accent: '#60A5FA' },
  urban: { bg1: '#0E211E', bg2: '#1B4339', accent: '#34D399' },
  nature: { bg1: '#0D2116', bg2: '#1B432C', accent: '#4ADE80' },
  justice: { bg1: '#1E1418', bg2: '#3A2128', accent: '#FBBF24' },
  health: { bg1: '#0E202B', bg2: '#183C52', accent: '#F472B6' },
  education: { bg1: '#0F1B33', bg2: '#1D3566', accent: '#38BDF8' },
  culture: { bg1: '#211810', bg2: '#452E18', accent: '#F59E0B' },
};

function renderFallbackIllustration(theme: ProjectVisualTheme, projectId: string, title: string) {
  const palette = THEME_PALETTES[theme];
  const gradId = `proj-grad-${projectId}`;

  return (
    <svg
      viewBox="0 0 320 140"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      role="img"
      aria-label={`${title} proje illüstrasyonu`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.bg1} />
          <stop offset="100%" stopColor={palette.bg2} />
        </linearGradient>
      </defs>
      <rect width="320" height="140" fill={`url(#${gradId})`} />

      {/* Subtle tactical radar/blueprint grid */}
      <g stroke={palette.accent} strokeOpacity="0.14" strokeWidth="1">
        <line x1="0" y1="35" x2="320" y2="35" />
        <line x1="0" y1="70" x2="320" y2="70" />
        <line x1="0" y1="105" x2="320" y2="105" />
        <line x1="80" y1="0" x2="80" y2="140" />
        <line x1="160" y1="0" x2="160" y2="140" />
        <line x1="240" y1="0" x2="240" y2="140" />
      </g>

      {/* Thematic strategic silhouette */}
      {theme === 'air' ? (
        <g transform="translate(160, 68)" fill={palette.accent} fillOpacity="0.32" stroke={palette.accent} strokeWidth="1.5">
          <path d="M0,-36 L10,-12 L52,10 L52,18 L12,8 L8,26 L22,34 L22,38 L0,32 L-22,38 L-22,34 L-8,26 L-12,8 L-52,18 L-52,10 L-10,-12 Z" />
        </g>
      ) : theme === 'missile' ? (
        <g stroke={palette.accent} fill="none" strokeWidth="2">
          <path d="M40,120 Q150,20 285,35" strokeDasharray="5 4" strokeOpacity="0.65" />
          <circle cx="160" cy="70" r="34" strokeOpacity="0.28" />
          <circle cx="160" cy="70" r="18" strokeOpacity="0.45" />
          <polygon points="285,35 270,30 274,43" fill={palette.accent} />
        </g>
      ) : theme === 'energy' ? (
        <g stroke={palette.accent} fill={palette.accent} fillOpacity="0.25" strokeWidth="1.8">
          <path d="M168,26 L136,76 H162 L152,114 L188,62 H162 Z" strokeLinejoin="round" />
        </g>
      ) : theme === 'space' ? (
        <g stroke={palette.accent} fill="none" strokeWidth="1.6">
          <circle cx="160" cy="72" r="36" fill={palette.accent} fillOpacity="0.16" />
          <ellipse cx="160" cy="72" rx="74" ry="18" transform="rotate(-14 160 72)" strokeOpacity="0.7" />
          <circle cx="222" cy="57" r="4" fill={palette.accent} />
        </g>
      ) : theme === 'rail' ? (
        <g stroke={palette.accent} fill="none" strokeWidth="2">
          <path d="M24,104 L118,54 H202 L296,104" strokeOpacity="0.6" />
          <path d="M62,104 H258" strokeOpacity="0.35" />
          <rect x="112" y="42" width="96" height="24" rx="10" fill={palette.accent} fillOpacity="0.24" />
        </g>
      ) : theme === 'tech' ? (
        <g stroke={palette.accent} fill="none" strokeWidth="1.8">
          <rect x="132" y="42" width="56" height="56" rx="8" fill={palette.accent} fillOpacity="0.2" />
          <rect x="146" y="56" width="28" height="28" rx="4" fill={palette.accent} fillOpacity="0.35" />
          <path d="M144,30 V42 M160,30 V42 M176,30 V42 M144,98 V110 M160,98 V110 M176,98 V110 M120,56 H132 M120,70 H132 M120,84 H132 M188,56 H200 M188,70 H200 M188,84 H200" />
        </g>
      ) : (
        <g stroke={palette.accent} fill={palette.accent} fillOpacity="0.22" strokeWidth="1.8">
          <circle cx="160" cy="70" r="34" />
          <circle cx="160" cy="70" r="20" fill="none" strokeOpacity="0.7" />
        </g>
      )}
    </svg>
  );
}

/**
 * Resilient real-photograph banner for Strategic National Project Cards.
 * Uses session-wide image cache (`imageCache.ts`) with automatic bespoke SVG fallback on error/offline.
 */
export const ProjectPhoto: React.FC<ProjectPhotoProps> = React.memo(
  ({ projectId, title, imageUrl, theme, className = '' }) => {
    const [readySrc, setReadySrc] = useState<string | null>(() =>
      imageUrl && isImageCachedLoaded(imageUrl) ? imageUrl : null
    );

    useEffect(() => {
      let alive = true;
      if (!imageUrl) {
        setReadySrc(null);
        return;
      }
      if (isImageCachedLoaded(imageUrl)) {
        setReadySrc(imageUrl);
        return;
      }

      setReadySrc(null);
      preloadImageUrl(imageUrl, 5000).then((ok) => {
        if (!alive) return;
        if (ok) setReadySrc(imageUrl);
      });

      return () => {
        alive = false;
      };
    }, [projectId, imageUrl]);

    return (
      <div
        data-project-photo={projectId}
        data-photo-loaded={readySrc ? 'image' : 'fallback'}
        className={`relative overflow-hidden bg-slate-950 ${className}`}
      >
        {readySrc ? (
          <img
            src={readySrc}
            alt={`${title} proje fotoğrafı`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setReadySrc(null)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          renderFallbackIllustration(theme, projectId, title)
        )}

        {/* Crisp bottom contrast vignette for overlaid badges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#060d1b]/95 via-[#060d1b]/45 to-transparent"
        />
      </div>
    );
  }
);

ProjectPhoto.displayName = 'ProjectPhoto';
