import React from 'react';
import type { HudMetricId } from '../types/game';

interface HudMetricIconProps {
  id: HudMetricId;
  className?: string;
}

/**
 * Ultra-clean, flat, sharp-edged, frameless duotone SVG icons (22x22px)
 * inspired by modern mobile grand-strategy HUD design.
 */
export const HudMetricIcon: React.FC<HudMetricIconProps> = React.memo(
  ({ id, className = 'h-[22px] w-[22px] shrink-0' }) => {
    switch (id) {
      // 1. HAZİNE: Gold (#FBBF24) + White minimalist ($) banknote / bullion
      case 'treasury':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="2" y="6" width="20" height="12" rx="2" fill="#FBBF24" />
            <path d="M5 9.5C5 8.67 5.67 8 6.5 8H17.5C18.33 8 19 8.67 19 9.5V14.5C19 15.33 18.33 16 17.5 16H6.5C5.67 16 5 15.33 5 14.5V9.5Z" fill="#F59E0B" />
            <path
              d="M12 7.4V16.6M14.2 9.6C14.2 8.8 13.3 8.3 12 8.3C10.7 8.3 9.8 8.85 9.8 9.75C9.8 10.65 10.6 11.1 12 11.45C13.4 11.8 14.3 12.3 14.3 13.35C14.3 14.3 13.35 14.95 12 14.95C10.65 14.95 9.7 14.4 9.7 13.55"
              stroke="#FFFFFF"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        );

      // 2. POLİTİK PUAN: Bright Purple (#C084FC) + White minimalist star & ballot/parliament silhouette
      case 'political_power':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12 2.2L13.35 5.15L16.6 5.55L14.2 7.75L14.85 10.95L12 9.35L9.15 10.95L9.8 7.75L7.4 5.55L10.65 5.15L12 2.2Z"
              fill="#FFFFFF"
            />
            <path d="M4.5 13H19.5L21 20.5H3L4.5 13Z" fill="#C084FC" />
            <rect x="8" y="14.7" width="8" height="1.7" rx="0.85" fill="#FFFFFF" />
            <rect x="2.5" y="19.6" width="19" height="1.9" rx="0.95" fill="#A855F7" />
          </svg>
        );

      // 3. İSTİKRAR: Emerald (#34D399) + White minimalist shield & checkmark/balance line
      case 'stability':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12 2.2L4.2 5.4V11.5C4.2 16.4 7.5 20.4 12 21.8C16.5 20.4 19.8 16.4 19.8 11.5V5.4L12 2.2Z"
              fill="#34D399"
            />
            <path
              d="M8.6 12.1L10.9 14.4L15.7 9.4"
              stroke="#FFFFFF"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );

      // 4. NÜFUS / İNSAN GÜCÜ: Sky Blue (#38BDF8) + White minimalist dual human silhouettes
      case 'population':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="15.8" cy="7.6" r="2.8" fill="#FFFFFF" />
            <path d="M12.2 18.8C12.5 15.6 14.1 13.8 16.6 13.8C19.1 13.8 20.9 15.6 21.2 18.8H12.2Z" fill="#FFFFFF" />
            <circle cx="9.2" cy="7.2" r="3.4" fill="#38BDF8" />
            <path d="M2.8 19.5C3.2 15.4 5.7 13.2 9.2 13.2C12.7 13.2 15.2 15.4 15.6 19.5H2.8Z" fill="#38BDF8" />
          </svg>
        );

      // 5. TEKNOLOJİ: Turquoise (#22D3EE) + White minimalist microchip / circuit
      case 'technology':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M9 2.5V5.5M15 2.5V5.5M9 18.5V21.5M15 18.5V21.5M2.5 9H5.5M2.5 15H5.5M18.5 9H21.5M18.5 15H21.5"
              stroke="#22D3EE"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect x="5.5" y="5.5" width="13" height="13" rx="2.2" fill="#22D3EE" />
            <rect x="9.2" y="9.2" width="5.6" height="5.6" rx="1" fill="#FFFFFF" />
          </svg>
        );

      // 6. SİVİL FABRİKA: Warm Orange (#FB923C) + White minimalist factory silhouette & gear
      case 'civilian_factories':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="16.4" y="3.2" width="3.2" height="7" rx="0.8" fill="#FFFFFF" />
            <path d="M2.5 20V10.5L8.5 13.6V10.5L14.5 13.6V8.5H21.5V20H2.5Z" fill="#FB923C" />
            <circle cx="9.2" cy="16.4" r="2.1" fill="#FFFFFF" />
            <circle cx="9.2" cy="16.4" r="0.85" fill="#FB923C" />
            <rect x="15.8" y="14.5" width="3" height="2.6" rx="0.4" fill="#FFFFFF" />
          </svg>
        );

      // 7. ASKERİ FABRİKA: Coral Red (#F87171) + White minimalist tank silhouette
      case 'military_factories':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="13" y="7.1" width="8.5" height="2.1" rx="0.9" fill="#FFFFFF" />
            <path d="M7.2 6H14.2L15.4 10.5H6L7.2 6Z" fill="#F87171" />
            <path d="M3.2 11.2H20.8L19.4 14.5H4.6L3.2 11.2Z" fill="#F87171" />
            <rect x="2.6" y="14.8" width="18.8" height="4.4" rx="2.2" fill="#EF4444" />
            <circle cx="6.2" cy="17" r="1.15" fill="#FFFFFF" />
            <circle cx="10.1" cy="17" r="1.15" fill="#FFFFFF" />
            <circle cx="14" cy="17" r="1.15" fill="#FFFFFF" />
            <circle cx="17.8" cy="17" r="1.15" fill="#FFFFFF" />
          </svg>
        );

      // 8. TERSANE: Ocean Blue (#60A5FA) + White minimalist ship anchor
      case 'shipyards':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="5.5" r="2.2" stroke="#FFFFFF" strokeWidth="1.9" />
            <path
              d="M12 7.8V19.6M7.5 10.6H16.5"
              stroke="#60A5FA"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M5 13.8C5.2 17.5 8.2 20 12 20C15.8 20 18.8 17.5 19 13.8"
              stroke="#60A5FA"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path d="M3.4 14.8L5.2 12.6L7.1 14.7" fill="#FFFFFF" />
            <path d="M16.9 14.7L18.8 12.6L20.6 14.8" fill="#FFFFFF" />
          </svg>
        );

      // 9. PETROL: Amber Yellow (#F59E0B) + White minimalist oil droplet & barrel
      case 'oil':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="4" y="5.5" width="11.5" height="14.5" rx="1.6" fill="#F59E0B" />
            <path d="M3.4 9.5H16.1M3.4 15.8H16.1" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
            <path
              d="M17.8 9.2C17.8 9.2 14.2 13.5 14.2 16.1C14.2 18.1 15.8 19.7 17.8 19.7C19.8 19.7 21.4 18.1 21.4 16.1C21.4 13.5 17.8 9.2 17.8 9.2Z"
              fill="#FFFFFF"
            />
            <path
              d="M17.8 11.4C17.8 11.4 15.6 14.2 15.6 16C15.6 17.2 16.6 18.2 17.8 18.2C19 18.2 20 17.2 20 16C20 14.2 17.8 11.4 17.8 11.4Z"
              fill="#F59E0B"
            />
          </svg>
        );

      // 10. KERESTE: Warm Light Brown / Golden (#D97706) + White minimalist pine tree & timber
      case 'timber':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M12 2.4L6.2 10H9.4L4.8 16.2H19.2L14.6 10H17.8L12 2.4Z" fill="#D97706" />
            <rect x="10.4" y="16.2" width="3.2" height="4.8" rx="0.6" fill="#FFFFFF" />
            <rect x="5" y="18.6" width="14" height="2.4" rx="1.2" fill="#F59E0B" />
          </svg>
        );

      // 11. BETON / ÇİMENTO: Light Silver Gray (#CBD5E1) + White minimalist masonry bricks
      case 'concrete':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="6.5" y="4" width="11" height="4.6" rx="1" fill="#FFFFFF" />
            <rect x="2.5" y="9.8" width="9" height="4.6" rx="1" fill="#CBD5E1" />
            <rect x="12.5" y="9.8" width="9" height="4.6" rx="1" fill="#CBD5E1" />
            <rect x="5" y="15.6" width="14" height="4.6" rx="1" fill="#94A3B8" />
          </svg>
        );

      // DEMİR & ÇELİK: Crisp Steel Blue (#93C5FD) + White minimalist steel I-beam
      case 'steel':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M4 5.5H20V8.8H14.2V15.2H20V18.5H4V15.2H9.8V8.8H4V5.5Z"
              fill="#93C5FD"
            />
            <rect x="10.8" y="8.8" width="2.4" height="6.4" fill="#FFFFFF" />
          </svg>
        );

      // 12. BOR / NADİR ELEMENTLER: Lavender (#A78BFA) + Turquoise/White minimalist diamond crystal
      case 'rare_earth':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <polygon points="7,4 17,4 21.5,9.8 12,20.8 2.5,9.8" fill="#A78BFA" />
            <polygon points="7,4 17,4 15.2,9.8 8.8,9.8" fill="#FFFFFF" />
            <polygon points="8.8,9.8 15.2,9.8 12,20.8" fill="#67E8F9" />
          </svg>
        );
    }
  }
);

HudMetricIcon.displayName = 'HudMetricIcon';
