import React from 'react';

interface CountryFlagProps {
  iso2: string;
  className?: string;
  title?: string;
}

/**
 * Generates an authentic, crisp inline SVG string for every playable country ISO2 code.
 * 100% offline-capable for Android APK / WebView and also usable on HTML5 Canvas via data URLs.
 */
export function getFlagSvgMarkup(iso2: string): string {
  const code = iso2.toLowerCase();

  switch (code) {
    case 'tr':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#E30A17"/>
        <circle cx="33.5" cy="30" r="15" fill="#FFFFFF"/>
        <circle cx="37.2" cy="30" r="12" fill="#E30A17"/>
        <polygon fill="#FFFFFF" points="50.5,30 58.6,32.7 53.6,25.8 53.6,34.2 58.6,27.3" transform="rotate(-18 54.5 30)"/>
      </svg>`;
    case 'us':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#B22234"/>
        <g fill="#FFFFFF">
          <rect y="4.6" width="90" height="4.6"/><rect y="13.8" width="90" height="4.6"/>
          <rect y="23.1" width="90" height="4.6"/><rect y="32.3" width="90" height="4.6"/>
          <rect y="41.5" width="90" height="4.6"/><rect y="50.8" width="90" height="4.6"/>
        </g>
        <rect width="38" height="32.3" fill="#3C3B6E"/>
        <g fill="#FFFFFF">
          <circle cx="6" cy="5.5" r="1.4"/><circle cx="14" cy="5.5" r="1.4"/><circle cx="22" cy="5.5" r="1.4"/><circle cx="30" cy="5.5" r="1.4"/>
          <circle cx="10" cy="11" r="1.4"/><circle cx="18" cy="11" r="1.4"/><circle cx="26" cy="11" r="1.4"/><circle cx="34" cy="11" r="1.4"/>
          <circle cx="6" cy="16.5" r="1.4"/><circle cx="14" cy="16.5" r="1.4"/><circle cx="22" cy="16.5" r="1.4"/><circle cx="30" cy="16.5" r="1.4"/>
          <circle cx="10" cy="22" r="1.4"/><circle cx="18" cy="22" r="1.4"/><circle cx="26" cy="22" r="1.4"/><circle cx="34" cy="22" r="1.4"/>
          <circle cx="6" cy="27.5" r="1.4"/><circle cx="14" cy="27.5" r="1.4"/><circle cx="22" cy="27.5" r="1.4"/><circle cx="30" cy="27.5" r="1.4"/>
        </g>
      </svg>`;
    case 'ru':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#FFFFFF"/>
        <rect y="20" width="90" height="20" fill="#0039A6"/>
        <rect y="40" width="90" height="20" fill="#D52B1E"/>
      </svg>`;
    case 'cn':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#DE2910"/>
        <polygon fill="#FFDE00" points="16,10 18.4,17.2 26,17.2 19.8,21.6 22.2,28.8 16,24.4 9.8,28.8 12.2,21.6 6,17.2 13.6,17.2"/>
        <circle cx="30" cy="9" r="2.1" fill="#FFDE00"/><circle cx="35" cy="15" r="2.1" fill="#FFDE00"/>
        <circle cx="35" cy="23" r="2.1" fill="#FFDE00"/><circle cx="30" cy="29" r="2.1" fill="#FFDE00"/>
      </svg>`;
    case 'de':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#000000"/>
        <rect y="20" width="90" height="20" fill="#DD0000"/>
        <rect y="40" width="90" height="20" fill="#FFCE00"/>
      </svg>`;
    case 'fr':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#002395"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#ED2939"/>
      </svg>`;
    case 'gb':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#012169"/>
        <path d="M0,0 L90,60 M90,0 L0,60" stroke="#FFFFFF" stroke-width="11"/>
        <path d="M0,0 L90,60 M90,0 L0,60" stroke="#C8102E" stroke-width="6"/>
        <path d="M45,0 V60 M0,30 H90" stroke="#FFFFFF" stroke-width="18"/>
        <path d="M45,0 V60 M0,30 H90" stroke="#C8102E" stroke-width="10"/>
      </svg>`;
    case 'ir':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#239F40"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#DA0000"/>
        <circle cx="45" cy="30" r="6" fill="none" stroke="#DA0000" stroke-width="2.2"/>
        <path d="M45,23 V37" stroke="#DA0000" stroke-width="2"/>
      </svg>`;
    case 'sa':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#006C35"/>
        <path d="M20,24 H70 M24,30 H66 M26,41 H66" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <polygon fill="#FFFFFF" points="22,41 28,38 28,44"/>
      </svg>`;
    case 'eg':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#CE1126"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#000000"/>
        <polygon fill="#C09300" points="45,23 50,30 47,36 43,36 40,30"/>
      </svg>`;
    case 'gr':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#0D5EAF"/>
        <g fill="#FFFFFF">
          <rect y="6.6" width="90" height="6.6"/><rect y="20" width="90" height="6.6"/>
          <rect y="33.3" width="90" height="6.6"/><rect y="46.6" width="90" height="6.6"/>
        </g>
        <rect width="33.3" height="33.3" fill="#0D5EAF"/>
        <rect x="13.3" width="6.7" height="33.3" fill="#FFFFFF"/>
        <rect y="13.3" width="33.3" height="6.7" fill="#FFFFFF"/>
      </svg>`;
    case 'ua':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#005BBB"/>
        <rect y="30" width="90" height="30" fill="#FFD500"/>
      </svg>`;
    case 'it':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#009246"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#CE2B37"/>
      </svg>`;
    case 'kz':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#00AFCA"/>
        <circle cx="48" cy="27" r="9" fill="#FEC50C"/>
        <path d="M32,38 Q48,46 64,38" fill="none" stroke="#FEC50C" stroke-width="3"/>
        <rect x="6" y="6" width="5" height="48" fill="#FEC50C" opacity="0.85"/>
      </svg>`;
    case 'az':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#00B5E2"/>
        <rect y="20" width="90" height="20" fill="#EF3340"/>
        <rect y="40" width="90" height="20" fill="#509E2F"/>
        <circle cx="42" cy="30" r="6.5" fill="#FFFFFF"/>
        <circle cx="44" cy="30" r="5.2" fill="#EF3340"/>
        <circle cx="50" cy="30" r="2.2" fill="#FFFFFF"/>
      </svg>`;
    case 'in':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#FF9933"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#138808"/>
        <circle cx="45" cy="30" r="6.5" fill="none" stroke="#000080" stroke-width="1.8"/>
      </svg>`;
    case 'jp':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <circle cx="45" cy="30" r="16" fill="#BC002D"/>
      </svg>`;
    case 'br':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#009C3B"/>
        <polygon fill="#FFDF00" points="45,7 80,30 45,53 10,30"/>
        <circle cx="45" cy="30" r="12" fill="#002776"/>
        <path d="M33,28 Q45,24 57,32" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
      </svg>`;
    case 'ca':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="22" height="60" fill="#FF0000"/>
        <rect x="22" width="46" height="60" fill="#FFFFFF"/>
        <rect x="68" width="22" height="60" fill="#FF0000"/>
        <polygon fill="#FF0000" points="45,14 49,25 58,23 53,31 58,35 47,36 47,46 43,46 43,36 32,35 37,31 32,23 41,25"/>
      </svg>`;
    case 'au':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#00008B"/>
        <rect width="42" height="28" fill="#012169"/>
        <path d="M0,0 L42,28 M42,0 L0,28" stroke="#FFFFFF" stroke-width="4.5"/>
        <path d="M21,0 V28 M0,14 H42" stroke="#FFFFFF" stroke-width="8"/>
        <path d="M21,0 V28 M0,14 H42" stroke="#FF0000" stroke-width="4.5"/>
        <circle cx="21" cy="44" r="4" fill="#FFFFFF"/>
        <circle cx="68" cy="18" r="2.3" fill="#FFFFFF"/><circle cx="76" cy="28" r="2.3" fill="#FFFFFF"/>
        <circle cx="64" cy="35" r="2.3" fill="#FFFFFF"/><circle cx="69" cy="47" r="2.6" fill="#FFFFFF"/>
      </svg>`;
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#233247"/>
        <rect y="20" width="90" height="20" fill="#3b5475"/>
        <circle cx="45" cy="30" r="9" fill="#d9e4f0"/>
      </svg>`;
  }
}

export function getFlagDataUrl(iso2: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFlagSvgMarkup(iso2))}`;
}

export const CountryFlag: React.FC<CountryFlagProps> = ({ iso2, className = '', title }) => {
  return (
    <img
      src={getFlagDataUrl(iso2)}
      alt={title ?? `${iso2.toUpperCase()} bayrağı`}
      title={title}
      draggable={false}
      className={`block object-cover select-none ${className}`}
    />
  );
};
