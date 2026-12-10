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
    case 'il':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <rect y="6" width="90" height="8" fill="#0038B8"/>
        <rect y="46" width="90" height="8" fill="#0038B8"/>
        <polygon fill="none" stroke="#0038B8" stroke-width="2.4" points="45,19 54,35 36,35"/>
        <polygon fill="none" stroke="#0038B8" stroke-width="2.4" points="45,41 54,25 36,25"/>
      </svg>`;
    case 'iq':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#CE1126"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#000000"/>
        <path d="M28,30 H62 M34,26 V34 M45,26 V34 M56,26 V34" stroke="#007A3D" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    case 'qa':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#8A1538"/>
        <polygon fill="#FFFFFF" points="0,0 26,0 32,6 26,12 32,18 26,24 32,30 26,36 32,42 26,48 32,54 26,60 0,60"/>
      </svg>`;
    case 'tw':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FE0000"/>
        <rect width="45" height="30" fill="#000095"/>
        <circle cx="22.5" cy="15" r="7.5" fill="#FFFFFF"/>
        <circle cx="22.5" cy="15" r="5" fill="#000095"/>
        <circle cx="22.5" cy="15" r="3.8" fill="#FFFFFF"/>
      </svg>`;
    case 'kr':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <circle cx="45" cy="30" r="13" fill="#CD2E3A"/>
        <path d="M32,30 A13,13 0 0,0 58,30 A6.5,6.5 0 0,1 45,30 A6.5,6.5 0 0,0 32,30 Z" fill="#0047A0"/>
        <g stroke="#000000" stroke-width="2.2">
          <line x1="16" y1="14" x2="26" y2="8"/><line x1="18" y1="18" x2="28" y2="12"/>
          <line x1="64" y1="8" x2="74" y2="14"/><line x1="62" y1="12" x2="72" y2="18"/>
          <line x1="16" y1="46" x2="26" y2="52"/><line x1="64" y1="52" x2="74" y2="46"/>
        </g>
      </svg>`;
    case 'es':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#AA151B"/>
        <rect y="15" width="90" height="30" fill="#F1BF00"/>
        <rect x="20" y="22" width="12" height="16" rx="2" fill="#AA151B"/>
      </svg>`;
    case 'il':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <rect y="7" width="90" height="8" fill="#0038B8"/>
        <rect y="45" width="90" height="8" fill="#0038B8"/>
        <polygon points="45,20 53,35 37,35" fill="none" stroke="#0038B8" stroke-width="2.2"/>
        <polygon points="45,40 53,25 37,25" fill="none" stroke="#0038B8" stroke-width="2.2"/>
      </svg>`;
    case 'pk':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#01411C"/>
        <rect width="23" height="60" fill="#FFFFFF"/>
        <circle cx="56" cy="30" r="13" fill="#FFFFFF"/>
        <circle cx="60" cy="27" r="11" fill="#01411C"/>
        <circle cx="63" cy="24" r="3" fill="#FFFFFF"/>
      </svg>`;
    case 'pl':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#FFFFFF"/>
        <rect y="30" width="90" height="30" fill="#DC143C"/>
      </svg>`;
    case 'ch':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#DA291C"/>
        <rect x="39" y="13" width="12" height="34" fill="#FFFFFF"/>
        <rect x="28" y="24" width="34" height="12" fill="#FFFFFF"/>
      </svg>`;
    case 'hu':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#CE2939"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#477050"/>
      </svg>`;
    case 'af':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#000000"/>
        <rect x="30" width="30" height="60" fill="#BF0000"/>
        <rect x="60" width="30" height="60" fill="#009900"/>
        <circle cx="45" cy="30" r="7" fill="none" stroke="#FFFFFF" stroke-width="2"/>
      </svg>`;
    case 'et':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#078930"/>
        <rect y="20" width="90" height="20" fill="#FCDD09"/>
        <rect y="40" width="90" height="20" fill="#DA121A"/>
        <circle cx="45" cy="30" r="10" fill="#0F47AF"/>
        <circle cx="45" cy="30" r="4" fill="#FCDD09"/>
      </svg>`;
    case 'se':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#006AA7"/>
        <rect x="26" width="11" height="60" fill="#FECC02"/>
        <rect y="24" width="90" height="12" fill="#FECC02"/>
      </svg>`;
    case 'no':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#BA0C2F"/>
        <rect x="24" width="14" height="60" fill="#FFFFFF"/>
        <rect y="23" width="90" height="14" fill="#FFFFFF"/>
        <rect x="27" width="8" height="60" fill="#00205B"/>
        <rect y="26" width="90" height="8" fill="#00205B"/>
      </svg>`;
    case 'fi':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <rect x="26" width="13" height="60" fill="#003580"/>
        <rect y="23" width="90" height="14" fill="#003580"/>
      </svg>`;
    case 'dk':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#C8102E"/>
        <rect x="26" width="10" height="60" fill="#FFFFFF"/>
        <rect y="25" width="90" height="10" fill="#FFFFFF"/>
      </svg>`;
    case 'nl':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#AE1C28"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#21468B"/>
      </svg>`;
    case 'be':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#000000"/>
        <rect x="30" width="30" height="60" fill="#FDDA24"/>
        <rect x="60" width="30" height="60" fill="#EF3340"/>
      </svg>`;
    case 'pt':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="36" height="60" fill="#006600"/>
        <rect x="36" width="54" height="60" fill="#FF0000"/>
        <circle cx="36" cy="30" r="10" fill="#FFCC00"/>
        <circle cx="36" cy="30" r="6" fill="#FF0000"/>
      </svg>`;
    case 'at':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#ED2939"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#ED2939"/>
      </svg>`;
    case 'cz':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#FFFFFF"/>
        <rect y="30" width="90" height="30" fill="#D7141A"/>
        <polygon points="0,0 44,30 0,60" fill="#11457E"/>
      </svg>`;
    case 'ro':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#002B7F"/>
        <rect x="30" width="30" height="60" fill="#FCD116"/>
        <rect x="60" width="30" height="60" fill="#CE1126"/>
      </svg>`;
    case 'rs':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#C6363C"/>
        <rect y="20" width="90" height="20" fill="#0C4076"/>
        <rect y="40" width="90" height="20" fill="#FFFFFF"/>
      </svg>`;
    case 'ie':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#169B62"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#FF883E"/>
      </svg>`;
    case 'id':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#CE1126"/>
        <rect y="30" width="90" height="30" fill="#FFFFFF"/>
      </svg>`;
    case 'mx':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#006847"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#CE1126"/>
        <circle cx="45" cy="30" r="6" fill="#8B5A2B"/>
      </svg>`;
    case 'ar':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#74ACDF"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#74ACDF"/>
        <circle cx="45" cy="30" r="6" fill="#F6B40E"/>
      </svg>`;
    case 'za':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#E03C31"/>
        <rect y="30" width="90" height="30" fill="#001489"/>
        <polygon points="0,0 38,30 0,60" fill="#000000"/>
        <path d="M0,6 L34,30 L0,54 M34,30 H90" fill="none" stroke="#007749" stroke-width="10"/>
      </svg>`;
    case 'ng':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#008751"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#008751"/>
      </svg>`;
    case 'dz':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="45" height="60" fill="#006233"/>
        <rect x="45" width="45" height="60" fill="#FFFFFF"/>
        <circle cx="45" cy="30" r="11" fill="#D21034"/>
        <circle cx="49" cy="30" r="8.5" fill="#FFFFFF"/>
      </svg>`;
    case 'ma':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#C1272D"/>
        <polygon points="45,17 48.5,27 59,27 50.5,33 53.5,43 45,37 36.5,43 39.5,33 31,27 41.5,27" fill="none" stroke="#006233" stroke-width="2.4"/>
      </svg>`;
    case 'vn':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#DA251D"/>
        <polygon fill="#FFFF00" points="45,15 48.8,26.5 61,26.5 51,33.5 54.8,45 45,38 35.2,45 39,33.5 29,26.5 41.2,26.5"/>
      </svg>`;
    case 'th':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#A51931"/>
        <rect y="10" width="90" height="40" fill="#F4F5F8"/>
        <rect y="20" width="90" height="20" fill="#2D2A4A"/>
      </svg>`;
    case 'ae':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#00732F"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#000000"/>
        <rect width="23" height="60" fill="#FF0000"/>
      </svg>`;
    case 'uz':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#0099B5"/>
        <rect y="20" width="90" height="20" fill="#FFFFFF"/>
        <rect y="40" width="90" height="20" fill="#1EB53A"/>
        <rect y="19" width="90" height="2" fill="#CE1126"/>
        <rect y="39" width="90" height="2" fill="#CE1126"/>
      </svg>`;
    case 'ge':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="60" fill="#FFFFFF"/>
        <rect x="39" width="12" height="60" fill="#FF0000"/>
        <rect y="24" width="90" height="12" fill="#FF0000"/>
      </svg>`;
    case 'am':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#D90012"/>
        <rect y="20" width="90" height="20" fill="#0033A0"/>
        <rect y="40" width="90" height="20" fill="#F2A800"/>
      </svg>`;
    case 'cl':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#FFFFFF"/>
        <rect y="30" width="90" height="30" fill="#D52B1E"/>
        <rect width="30" height="30" fill="#0039A6"/>
        <circle cx="15" cy="15" r="5" fill="#FFFFFF"/>
      </svg>`;
    case 'co':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="30" fill="#FCD116"/>
        <rect y="30" width="90" height="15" fill="#003893"/>
        <rect y="45" width="90" height="15" fill="#CE1126"/>
      </svg>`;
    case 'pe':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="30" height="60" fill="#D91023"/>
        <rect x="30" width="30" height="60" fill="#FFFFFF"/>
        <rect x="60" width="30" height="60" fill="#D91023"/>
      </svg>`;
    case 'bg':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="#FFFFFF"/>
        <rect y="20" width="90" height="20" fill="#00966E"/>
        <rect y="40" width="90" height="20" fill="#D62612"/>
      </svg>`;
    default: {
      const h = (code.charCodeAt(0) || 65) * 31 + (code.charCodeAt(1) || 66);
      const pal = ['#1d4ed8', '#15803d', '#b91c1c', '#0f766e', '#a16207', '#4338ca', '#0369a1'];
      const c1 = pal[h % pal.length];
      const c2 = pal[(h + 3) % pal.length];
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60">
        <rect width="90" height="20" fill="${c1}"/>
        <rect y="20" width="90" height="20" fill="#F8FAFC"/>
        <rect y="40" width="90" height="20" fill="${c2}"/>
        <circle cx="45" cy="30" r="6.5" fill="${c1}"/>
      </svg>`;
    }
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
