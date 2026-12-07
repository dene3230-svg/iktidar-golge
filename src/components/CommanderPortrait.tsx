import React from 'react';
import { COMMANDER_RANK_META } from '../game/militaryData';
import type { CommanderRank } from '../types/game';

interface CommanderPortraitProps {
  name: string;
  rank: CommanderRank;
  accentColor?: string;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Procedural General Staff officer portrait with authentic star rank insignia
 * (1 star Tuğgeneral -> 4 stars Orgeneral) and olive-slate dress uniform.
 */
export const CommanderPortrait: React.FC<CommanderPortraitProps> = ({
  name,
  rank,
  accentColor = '#38bdf8',
  className = 'h-14 w-12',
}) => {
  const rankMeta = COMMANDER_RANK_META[rank];
  const initials = getInitials(name);
  const safeId = `${rank}-${initials}-${name.length}`;

  // Deterministic subtle skin/hair variation per officer name
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }
  const hairColor = hash % 3 === 0 ? '#475569' : hash % 3 === 1 ? '#1e293b' : '#334155';
  const skinColor = hash % 2 === 0 ? '#cbd5e1' : '#d6d3d1';

  const stars = Array.from({ length: rankMeta.stars }, (_, i) => i);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[5px] border border-slate-500/40 bg-[#0B111E] ${className}`}
      aria-label={`${rankMeta.label} ${name} portresi`}
    >
      <svg viewBox="0 0 96 112" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id={`cmdBg-${safeId}`} cx="50%" cy="30%" r="65%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#090f1c" stopOpacity="1" />
          </radialGradient>
          <linearGradient id={`uniform-${safeId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#364137" />
            <stop offset="100%" stopColor="#1b241d" />
          </linearGradient>
        </defs>

        <rect width="96" height="112" fill={`url(#cmdBg-${safeId})`} />

        {/* Subtle tactical reticle ring */}
        <circle
          cx="48"
          cy="44"
          r="30"
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth="0.9"
          strokeDasharray="2 3"
        />

        {/* Military dress jacket shoulders */}
        <path
          d="M10,112 C12,84 26,74 48,74 C70,74 84,84 86,112 Z"
          fill={`url(#uniform-${safeId})`}
          stroke="rgba(148, 163, 184, 0.3)"
          strokeWidth="1"
        />
        {/* Epaulettes / Shoulder boards */}
        <rect x="17" y="79" width="14" height="5" rx="1.5" fill="#eab308" opacity="0.88" />
        <rect x="65" y="79" width="14" height="5" rx="1.5" fill="#eab308" opacity="0.88" />
        {/* Shirt & Tie */}
        <polygon points="40,75 48,96 56,75" fill="#e2e8f0" opacity="0.9" />
        <polygon points="46,80 50,80 49,99 47,99" fill="#1e293b" />
        {/* Medal ribbon bar */}
        <rect x="57" y="92" width="15" height="4" rx="0.8" fill="#dc2626" />
        <rect x="62" y="92" width="5" height="4" fill="#38bdf8" />
        <rect x="67" y="92" width="5" height="4" fill="#eab308" />

        {/* Neck & Head */}
        <rect x="42" y="62" width="12" height="14" rx="3" fill="#94a3b8" />
        <ellipse
          cx="48"
          cy="48"
          rx="16"
          ry="19"
          fill={skinColor}
          stroke="rgba(15, 23, 42, 0.35)"
          strokeWidth="1"
        />

        {/* Officer Service Cap */}
        <path d="M29,39 L67,39 L63,25 C55,22 41,22 33,25 Z" fill="#2a342c" stroke="#eab308" strokeWidth="0.9" />
        <rect x="31" y="38" width="34" height="4" rx="1" fill="#0f172a" />
        <circle cx="48" cy="31" r="2.6" fill="#eab308" />
        {/* Hair under cap */}
        <path d="M32,42 L35,48 L33,48 Z M64,42 L61,48 L63,48 Z" fill={hairColor} />

        {/* Monogram subtle overlay */}
        <text
          x="48"
          y="53"
          textAnchor="middle"
          fill="rgba(15, 23, 42, 0.58)"
          fontSize="10"
          fontWeight="800"
          fontFamily="Cinzel, Georgia, serif"
        >
          {initials}
        </text>

        {/* Bottom rank star bar */}
        <rect x="0" y="96" width="96" height="16" fill="rgba(11, 17, 30, 0.9)" />
        <g transform={`translate(${48 - (stars.length - 1) * 7}, 104)`}>
          {stars.map((idx) => (
            <polygon
              key={idx}
              transform={`translate(${idx * 14}, 0)`}
              points="0,-5 1.4,-1.6 5,-1.6 2.1,0.7 3.2,4.2 0,2.1 -3.2,4.2 -2.1,0.7 -5,-1.6 -1.4,-1.6"
              fill="#eab308"
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
