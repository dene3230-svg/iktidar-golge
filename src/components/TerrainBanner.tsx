import React from 'react';
import type { TerrainType } from '../types/game';

interface TerrainBannerProps {
  terrain: TerrainType;
}

/**
 * Rich layered SVG terrain landscape illustration for the bottom-left Province Card,
 * matching the scenic horizon banner in the Age of History 3 reference screenshot.
 */
export const TerrainBanner: React.FC<TerrainBannerProps> = ({ terrain }) => {
  return (
    <div className="relative h-[86px] w-full overflow-hidden border border-[#3a2d22] bg-[#0e1520]">
      {terrain === 'Düzlük' && (
        <svg viewBox="0 0 260 96" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyPlain" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5a88b8" />
              <stop offset="60%" stopColor="#a7c7df" />
              <stop offset="100%" stopColor="#dce8ee" />
            </linearGradient>
            <linearGradient id="meadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#698f46" />
              <stop offset="100%" stopColor="#355228" />
            </linearGradient>
          </defs>
          <rect width="260" height="62" fill="url(#skyPlain)" />
          <ellipse cx="64" cy="24" rx="34" ry="9" fill="#ffffff" opacity="0.65" />
          <ellipse cx="182" cy="19" rx="42" ry="11" fill="#ffffff" opacity="0.55" />
          <path d="M0,58 Q55,44 128,54 T260,50 L260,96 L0,96 Z" fill="#507342" />
          <path d="M0,66 Q82,56 168,64 T260,60 L260,96 L0,96 Z" fill="url(#meadow)" />
          <path d="M0,79 Q120,72 260,82 L260,96 L0,96 Z" fill="#2a4320" />
        </svg>
      )}

      {terrain === 'Dağlık' && (
        <svg viewBox="0 0 260 96" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyMount" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3d5b7a" />
              <stop offset="100%" stopColor="#b9cad8" />
            </linearGradient>
          </defs>
          <rect width="260" height="96" fill="url(#skyMount)" />
          <polygon points="0,78 52,24 108,78" fill="#596877" />
          <polygon points="52,24 68,42 52,38 39,44" fill="#eef4fa" />
          <polygon points="78,84 148,16 218,84" fill="#465463" />
          <polygon points="148,16 170,40 150,34 130,42" fill="#f3f7fb" />
          <polygon points="168,86 226,32 265,86" fill="#3a4754" />
          <path d="M0,74 Q120,66 260,76 L260,96 L0,96 Z" fill="#2d3a2f" />
        </svg>
      )}

      {terrain === 'Sahil' && (
        <svg viewBox="0 0 260 96" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyCoast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b78b0" />
              <stop offset="100%" stopColor="#c5dff0" />
            </linearGradient>
            <linearGradient id="seaCoast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b5685" />
              <stop offset="100%" stopColor="#0f3454" />
            </linearGradient>
          </defs>
          <rect width="260" height="54" fill="url(#skyCoast)" />
          <ellipse cx="195" cy="20" rx="34" ry="8" fill="#ffffff" opacity="0.6" />
          <rect y="52" width="260" height="44" fill="url(#seaCoast)" />
          <path d="M0,62 Q78,44 138,68 L112,96 L0,96 Z" fill="#4d6d3f" />
          <path d="M104,70 Q132,74 146,96 L108,96 Z" fill="#c7b281" />
        </svg>
      )}

      {terrain === 'Çöl' && (
        <svg viewBox="0 0 260 96" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyDesert" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7a8ea8" />
              <stop offset="100%" stopColor="#e8cca0" />
            </linearGradient>
          </defs>
          <rect width="260" height="62" fill="url(#skyDesert)" />
          <circle cx="204" cy="24" r="11" fill="#fff1c7" opacity="0.85" />
          <path d="M0,62 Q68,42 142,60 T260,54 L260,96 L0,96 Z" fill="#c79b56" />
          <path d="M0,74 Q95,58 188,76 T260,72 L260,96 L0,96 Z" fill="#a87c3c" />
        </svg>
      )}

      {terrain === 'Orman' && (
        <svg viewBox="0 0 260 96" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyForest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4c7494" />
              <stop offset="100%" stopColor="#b8ced9" />
            </linearGradient>
          </defs>
          <rect width="260" height="58" fill="url(#skyForest)" />
          <path d="M0,58 Q70,40 150,54 T260,48 L260,96 L0,96 Z" fill="#2c4f33" />
          <g fill="#1c3822">
            <polygon points="24,84 36,46 48,84" />
            <polygon points="52,86 68,42 84,86" />
            <polygon points="104,88 118,48 132,88" />
            <polygon points="162,86 178,40 194,86" />
            <polygon points="208,86 222,48 236,86" />
          </g>
          <rect y="78" width="260" height="18" fill="#162b1b" />
        </svg>
      )}

      <div className="absolute bottom-1.5 right-1.5 rounded bg-[#0c0a09]/80 px-2 py-0.5 text-[11px] font-medium text-[#e7dfd2] border border-[#524030]/60">
        {terrain}
      </div>
    </div>
  );
};
