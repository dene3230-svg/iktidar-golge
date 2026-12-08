/**
 * Global Official Emblem Registry:
 * Real Wikimedia Commons official logos & Wikipedia fallback titles for:
 *  - Worldwide Intelligence Agencies (MİT, CIA, SVR/FSB, MI6, MOSSAD, BND, DGSE, MSS, VAJA, PSIA, RAW, NIS, GIP, etc.)
 *  - Worldwide Official State Coats of Arms (Devlet Armaları)
 *  - Parliaments, General Staff / Defense Ministries & 10 Cabinet Ministries
 *  - Ruling & Opposition Political Party Logos
 *
 * Every entry also carries crisp heraldic SVG fallback metadata so zero panels ever render
 * bare text or broken image icons, even when completely offline.
 */

import type { CountryData, MinistryId } from '../types/game';
import { getAgencyProfile } from './intelligenceData';

export type EmblemKind =
  | 'agency'
  | 'coat_of_arms'
  | 'parliament'
  | 'defense'
  | 'ministry'
  | 'party';

export type EmblemSvgMotif =
  | 'mit'
  | 'cia'
  | 'svr'
  | 'mi6'
  | 'mossad'
  | 'bnd'
  | 'dgse'
  | 'mss'
  | 'vaja'
  | 'psia'
  | 'raw'
  | 'nis'
  | 'shield'
  | 'crest_star'
  | 'crest_eagle'
  | 'crest_crown'
  | 'crest_lion'
  | 'parliament'
  | 'defense'
  | 'ministry_justice'
  | 'ministry_interior'
  | 'ministry_foreign'
  | 'ministry_finance'
  | 'ministry_defense'
  | 'ministry_education'
  | 'ministry_health'
  | 'ministry_energy'
  | 'ministry_transport'
  | 'ministry_industry'
  | 'party_bulb'
  | 'party_arrows'
  | 'party_crescent'
  | 'party_sun'
  | 'party_star'
  | 'party_shield';

export interface EmblemSpec {
  id: string;
  kind: EmblemKind;
  label: string;
  shortCode: string;
  imageUrl?: string;
  wikiTitles?: { lang: 'en' | 'tr'; title: string }[];
  motif: EmblemSvgMotif;
  primaryColor: string;
  accentColor: string;
  /** Light circular backdrop for dark-ink official logos (e.g. party or parliament seals) */
  lightBackdrop?: boolean;
}

/** Real Wikimedia Commons official logos for major intelligence agencies worldwide */
const AGENCY_LOGO_MAP: Record<
  string,
  {
    imageUrl: string;
    wikiTitles: { lang: 'en' | 'tr'; title: string }[];
    motif: EmblemSvgMotif;
  }
> = {
  TUR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Mill%C3%AE_%C4%B0stihbarat_Te%C5%9Fkilat%C4%B1_logo.svg/240px-Mill%C3%AE_%C4%B0stihbarat_Te%C5%9Fkilat%C4%B1_logo.svg.png',
    wikiTitles: [
      { lang: 'en', title: 'National Intelligence Organization' },
      { lang: 'tr', title: 'Millî İstihbarat Teşkilatı' },
    ],
    motif: 'mit',
  },
  USA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Seal_of_the_Central_Intelligence_Agency.svg/240px-Seal_of_the_Central_Intelligence_Agency.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Central Intelligence Agency' }],
    motif: 'cia',
  },
  RUS: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_the_Foreign_Intelligence_Service_of_the_Russian_Federation.svg/240px-Emblem_of_the_Foreign_Intelligence_Service_of_the_Russian_Federation.svg.png',
    wikiTitles: [
      { lang: 'en', title: 'Foreign Intelligence Service (Russia)' },
      { lang: 'en', title: 'Federal Security Service' },
    ],
    motif: 'svr',
  },
  GBR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Secret_Intelligence_Service_emblem.svg/240px-Secret_Intelligence_Service_emblem.svg.png',
    wikiTitles: [{ lang: 'en', title: 'MI6' }],
    motif: 'mi6',
  },
  ISR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Mossad_seal.svg/240px-Mossad_seal.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Mossad' }],
    motif: 'mossad',
  },
  DEU: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Bundesnachrichtendienst_Logo.svg/240px-Bundesnachrichtendienst_Logo.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Federal Intelligence Service' }],
    motif: 'bnd',
  },
  FRA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Insigne_DGSE.svg/240px-Insigne_DGSE.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Directorate-General for External Security' }],
    motif: 'dgse',
  },
  CHN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Emblem_of_the_Ministry_of_State_Security_of_the_People%27s_Republic_of_China.svg/240px-Emblem_of_the_Ministry_of_State_Security_of_the_People%27s_Republic_of_China.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Ministry of State Security (China)' }],
    motif: 'mss',
  },
  IRN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Seal_of_the_Ministry_of_Intelligence_of_Iran.svg/240px-Seal_of_the_Ministry_of_Intelligence_of_Iran.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Ministry of Intelligence (Iran)' }],
    motif: 'vaja',
  },
  JPN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Emblem_of_the_Public_Security_Intelligence_Agency.svg/240px-Emblem_of_the_Public_Security_Intelligence_Agency.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Public Security Intelligence Agency' }],
    motif: 'psia',
  },
  IND: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Emblem_of_India.svg/200px-Emblem_of_India.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Research and Analysis Wing' }],
    motif: 'raw',
  },
  KOR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Emblem_of_the_National_Intelligence_Service_%28South_Korea%29.svg/240px-Emblem_of_the_National_Intelligence_Service_%28South_Korea%29.svg.png',
    wikiTitles: [{ lang: 'en', title: 'National Intelligence Service (South Korea)' }],
    motif: 'nis',
  },
  SAU: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Emblem_of_Saudi_Arabia.svg/240px-Emblem_of_Saudi_Arabia.svg.png',
    wikiTitles: [{ lang: 'en', title: 'General Intelligence Presidency' }],
    motif: 'shield',
  },
  EGY: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Coat_of_arms_of_Egypt_%28Official%29.svg/200px-Coat_of_arms_of_Egypt_%28Official%29.svg.png',
    wikiTitles: [{ lang: 'en', title: 'General Intelligence Service (Egypt)' }],
    motif: 'shield',
  },
  GRC: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Coat_of_arms_of_Greece.svg/200px-Coat_of_arms_of_Greece.svg.png',
    wikiTitles: [{ lang: 'en', title: 'National Intelligence Service (Greece)' }],
    motif: 'shield',
  },
  UKR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Emblem_of_the_Defence_Intelligence_of_Ukraine.svg/240px-Emblem_of_the_Defence_Intelligence_of_Ukraine.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Main Directorate of Intelligence (Ukraine)' }],
    motif: 'shield',
  },
  ITA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Emblem_of_Italy.svg/220px-Emblem_of_Italy.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Agenzia Informazioni e Sicurezza Esterna' }],
    motif: 'shield',
  },
  KAZ: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Emblem_of_Kazakhstan_latin.svg/220px-Emblem_of_Kazakhstan_latin.svg.png',
    wikiTitles: [{ lang: 'en', title: 'National Security Committee (Kazakhstan)' }],
    motif: 'shield',
  },
  AZE: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Emblem_of_Azerbaijan.svg/220px-Emblem_of_Azerbaijan.svg.png',
    wikiTitles: [{ lang: 'en', title: 'State Security Service of the Republic of Azerbaijan' }],
    motif: 'shield',
  },
  BRA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Coat_of_arms_of_Brazil.svg/220px-Coat_of_arms_of_Brazil.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Brazilian Intelligence Agency' }],
    motif: 'shield',
  },
  CAN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Canadian_Security_Intelligence_Service_emblem.svg/220px-Canadian_Security_Intelligence_Service_emblem.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Canadian Security Intelligence Service' }],
    motif: 'shield',
  },
  AUS: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Coat_of_Arms_of_Australia.svg/240px-Coat_of_Arms_of_Australia.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Australian Secret Intelligence Service' }],
    motif: 'shield',
  },
  PAK: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/State_emblem_of_Pakistan.svg/220px-State_emblem_of_Pakistan.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Inter-Services Intelligence' }],
    motif: 'shield',
  },
  ESP: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Escudo_de_Espa%C3%B1a_%28mazonado%29.svg/200px-Escudo_de_Espa%C3%B1a_%28mazonado%29.svg.png',
    wikiTitles: [{ lang: 'en', title: 'National Intelligence Centre (Spain)' }],
    motif: 'shield',
  },
  POL: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Herb_Polski.svg/200px-Herb_Polski.svg.png',
    wikiTitles: [{ lang: 'en', title: 'Foreign Intelligence Agency (Poland)' }],
    motif: 'shield',
  },
};

/** Real Wikimedia Commons State Coats of Arms (Devlet Armaları) for worldwide countries */
const STATE_COAT_OF_ARMS_MAP: Record<
  string,
  {
    imageUrl: string;
    enName: string;
    motif: EmblemSvgMotif;
    primaryColor: string;
    accentColor: string;
  }
> = {
  TUR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Presidential_Seal_of_Turkey.svg/240px-Presidential_Seal_of_Turkey.svg.png',
    enName: 'Turkey',
    motif: 'crest_star',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  USA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Greater_coat_of_arms_of_the_United_States.svg/240px-Greater_coat_of_arms_of_the_United_States.svg.png',
    enName: 'United States',
    motif: 'crest_eagle',
    primaryColor: '#1e3a8a',
    accentColor: '#eab308',
  },
  RUS: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Coat_of_Arms_of_the_Russian_Federation.svg/220px-Coat_of_Arms_of_the_Russian_Federation.svg.png',
    enName: 'Russia',
    motif: 'crest_eagle',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
  },
  CHN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/National_Emblem_of_the_People%27s_Republic_of_China_%282%29.svg/220px-National_Emblem_of_the_People%27s_Republic_of_China_%282%29.svg.png',
    enName: 'China',
    motif: 'crest_star',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  DEU: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Coat_of_arms_of_Germany.svg/200px-Coat_of_arms_of_Germany.svg.png',
    enName: 'Germany',
    motif: 'crest_eagle',
    primaryColor: '#334155',
    accentColor: '#facc15',
  },
  FRA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Coat_of_arms_of_the_French_Republic.svg/220px-Coat_of_arms_of_the_French_Republic.svg.png',
    enName: 'France',
    motif: 'crest_crown',
    primaryColor: '#1d4ed8',
    accentColor: '#eab308',
  },
  GBR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Royal_Coat_of_Arms_of_the_United_Kingdom.svg/240px-Royal_Coat_of_Arms_of_the_United_Kingdom.svg.png',
    enName: 'United Kingdom',
    motif: 'crest_crown',
    primaryColor: '#991b1b',
    accentColor: '#eab308',
  },
  IRN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Emblem_of_Iran.svg/220px-Emblem_of_Iran.svg.png',
    enName: 'Iran',
    motif: 'crest_star',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  SAU: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Emblem_of_Saudi_Arabia.svg/240px-Emblem_of_Saudi_Arabia.svg.png',
    enName: 'Saudi Arabia',
    motif: 'crest_crown',
    primaryColor: '#166534',
    accentColor: '#facc15',
  },
  EGY: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Coat_of_arms_of_Egypt_%28Official%29.svg/200px-Coat_of_arms_of_Egypt_%28Official%29.svg.png',
    enName: 'Egypt',
    motif: 'crest_eagle',
    primaryColor: '#854d0e',
    accentColor: '#facc15',
  },
  GRC: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Coat_of_arms_of_Greece.svg/200px-Coat_of_arms_of_Greece.svg.png',
    enName: 'Greece',
    motif: 'crest_crown',
    primaryColor: '#0369a1',
    accentColor: '#e0f2fe',
  },
  UKR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Lesser_Coat_of_Arms_of_Ukraine.svg/200px-Lesser_Coat_of_Arms_of_Ukraine.svg.png',
    enName: 'Ukraine',
    motif: 'crest_star',
    primaryColor: '#1d4ed8',
    accentColor: '#facc15',
  },
  ITA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Emblem_of_Italy.svg/220px-Emblem_of_Italy.svg.png',
    enName: 'Italy',
    motif: 'crest_star',
    primaryColor: '#0f766e',
    accentColor: '#e2e8f0',
  },
  KAZ: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Emblem_of_Kazakhstan_latin.svg/220px-Emblem_of_Kazakhstan_latin.svg.png',
    enName: 'Kazakhstan',
    motif: 'crest_star',
    primaryColor: '#0e7490',
    accentColor: '#facc15',
  },
  AZE: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Emblem_of_Azerbaijan.svg/220px-Emblem_of_Azerbaijan.svg.png',
    enName: 'Azerbaijan',
    motif: 'crest_star',
    primaryColor: '#0284c7',
    accentColor: '#facc15',
  },
  IND: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Emblem_of_India.svg/200px-Emblem_of_India.svg.png',
    enName: 'India',
    motif: 'crest_lion',
    primaryColor: '#c2410c',
    accentColor: '#facc15',
  },
  JPN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Imperial_Seal_of_Japan.svg/220px-Imperial_Seal_of_Japan.svg.png',
    enName: 'Japan',
    motif: 'crest_star',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
  },
  BRA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Coat_of_arms_of_Brazil.svg/220px-Coat_of_arms_of_Brazil.svg.png',
    enName: 'Brazil',
    motif: 'crest_star',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  CAN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Arms_of_Canada.svg/220px-Arms_of_Canada.svg.png',
    enName: 'Canada',
    motif: 'crest_crown',
    primaryColor: '#b91c1c',
    accentColor: '#e2e8f0',
  },
  AUS: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Coat_of_Arms_of_Australia.svg/240px-Coat_of_Arms_of_Australia.svg.png',
    enName: 'Australia',
    motif: 'crest_crown',
    primaryColor: '#1e40af',
    accentColor: '#eab308',
  },
  ISR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Emblem_of_Israel.svg/200px-Emblem_of_Israel.svg.png',
    enName: 'Israel',
    motif: 'mossad',
    primaryColor: '#0284c7',
    accentColor: '#f8fafc',
  },
  KOR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Emblem_of_South_Korea.svg/220px-Emblem_of_South_Korea.svg.png',
    enName: 'South Korea',
    motif: 'crest_star',
    primaryColor: '#1d4ed8',
    accentColor: '#e2e8f0',
  },
  PAK: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/State_emblem_of_Pakistan.svg/220px-State_emblem_of_Pakistan.svg.png',
    enName: 'Pakistan',
    motif: 'crest_star',
    primaryColor: '#166534',
    accentColor: '#facc15',
  },
  ESP: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Escudo_de_Espa%C3%B1a_%28mazonado%29.svg/200px-Escudo_de_Espa%C3%B1a_%28mazonado%29.svg.png',
    enName: 'Spain',
    motif: 'crest_crown',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  POL: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Herb_Polski.svg/200px-Herb_Polski.svg.png',
    enName: 'Poland',
    motif: 'crest_eagle',
    primaryColor: '#be123c',
    accentColor: '#f8fafc',
  },
  NLD: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/State_coat_of_arms_of_the_Netherlands.svg/220px-State_coat_of_arms_of_the_Netherlands.svg.png',
    enName: 'Netherlands',
    motif: 'crest_lion',
    primaryColor: '#1d4ed8',
    accentColor: '#f97316',
  },
  SWE: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Great_coat_of_arms_of_Sweden.svg/220px-Great_coat_of_arms_of_Sweden.svg.png',
    enName: 'Sweden',
    motif: 'crest_crown',
    primaryColor: '#1d4ed8',
    accentColor: '#facc15',
  },
  NOR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Coat_of_arms_of_Norway.svg/200px-Coat_of_arms_of_Norway.svg.png',
    enName: 'Norway',
    motif: 'crest_lion',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  MEX: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Coat_of_arms_of_Mexico.svg/220px-Coat_of_arms_of_Mexico.svg.png',
    enName: 'Mexico',
    motif: 'crest_eagle',
    primaryColor: '#15803d',
    accentColor: '#eab308',
  },
  ARG: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Coat_of_arms_of_Argentina.svg/200px-Coat_of_arms_of_Argentina.svg.png',
    enName: 'Argentina',
    motif: 'crest_star',
    primaryColor: '#0284c7',
    accentColor: '#facc15',
  },
  IDN: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg/220px-National_emblem_of_Indonesia_Garuda_Pancasila.svg.png',
    enName: 'Indonesia',
    motif: 'crest_eagle',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  ZAF: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Coat_of_arms_of_South_Africa.svg/220px-Coat_of_arms_of_South_Africa.svg.png',
    enName: 'South Africa',
    motif: 'crest_eagle',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  NGA: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Coat_of_arms_of_Nigeria.svg/220px-Coat_of_arms_of_Nigeria.svg.png',
    enName: 'Nigeria',
    motif: 'crest_eagle',
    primaryColor: '#15803d',
    accentColor: '#f8fafc',
  },
  SYR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Coat_of_arms_of_Syria.svg/220px-Coat_of_arms_of_Syria.svg.png',
    enName: 'Syria',
    motif: 'crest_eagle',
    primaryColor: '#334155',
    accentColor: '#facc15',
  },
  IRQ: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Coat_of_arms_of_Iraq.svg/200px-Coat_of_arms_of_Iraq.svg.png',
    enName: 'Iraq',
    motif: 'crest_eagle',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
  },
  BGR: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Coat_of_arms_of_Bulgaria.svg/220px-Coat_of_arms_of_Bulgaria.svg.png',
    enName: 'Bulgaria',
    motif: 'crest_lion',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  GEO: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Greater_coat_of_arms_of_Georgia.svg/220px-Greater_coat_of_arms_of_Georgia.svg.png',
    enName: 'Georgia (country)',
    motif: 'crest_crown',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  ROU: {
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Coat_of_arms_of_Romania.svg/200px-Coat_of_arms_of_Romania.svg.png',
    enName: 'Romania',
    motif: 'crest_eagle',
    primaryColor: '#1d4ed8',
    accentColor: '#facc15',
  },
};

/** Official Defense / General Staff & Parliament Emblems */
const DEFENSE_EMBLEM_MAP: Record<string, { label: string; shortCode: string; imageUrl: string; wikiTitle: string }> = {
  TUR: {
    label: 'Türk Silahlı Kuvvetleri Genelkurmay Başkanlığı',
    shortCode: 'TSK',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Turkish_Armed_Forces_emblem.svg/220px-Turkish_Armed_Forces_emblem.svg.png',
    wikiTitle: 'Turkish Armed Forces',
  },
  USA: {
    label: 'ABD Savunma Bakanlığı (Pentagon / DoD)',
    shortCode: 'DoD',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/United_States_Department_of_Defense_Seal.svg/220px-United_States_Department_of_Defense_Seal.svg.png',
    wikiTitle: 'United States Department of Defense',
  },
  RUS: {
    label: 'Rusya Federasyonu Silahlı Kuvvetleri Genelkurmayı',
    shortCode: 'RF-GK',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_the_Ministry_of_Defence_of_the_Russian_Federation.svg/220px-Emblem_of_the_Ministry_of_Defence_of_the_Russian_Federation.svg.png',
    wikiTitle: 'Russian Armed Forces',
  },
  DEU: {
    label: 'Bundeswehr Genelkurmay Komutanlığı',
    shortCode: 'BW',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Bundeswehr_Kreuz_Black.svg/220px-Bundeswehr_Kreuz_Black.svg.png',
    wikiTitle: 'Bundeswehr',
  },
  GBR: {
    label: 'Birleşik Krallık Savunma Bakanlığı (MoD)',
    shortCode: 'MoD',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Ministry_of_Defence_Crest.svg/220px-Ministry_of_Defence_Crest.svg.png',
    wikiTitle: 'Ministry of Defence (United Kingdom)',
  },
  FRA: {
    label: 'Fransa Silahlı Kuvvetler Genelkurmayı',
    shortCode: 'EMA',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Emblem_of_the_French_Armed_Forces.svg/220px-Emblem_of_the_French_Armed_Forces.svg.png',
    wikiTitle: 'French Armed Forces',
  },
  CHN: {
    label: 'Çin Halk Kurtuluş Ordusu (PLA)',
    shortCode: 'PLA',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Emblem_of_the_People%27s_Liberation_Army.svg/220px-Emblem_of_the_People%27s_Liberation_Army.svg.png',
    wikiTitle: "People's Liberation Army",
  },
  ISR: {
    label: 'İsrail Savunma Kuvvetleri (IDF)',
    shortCode: 'IDF',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Emblem_of_the_Israel_Defense_Forces.svg/220px-Emblem_of_the_Israel_Defense_Forces.svg.png',
    wikiTitle: 'Israel Defense Forces',
  },
};

const PARLIAMENT_EMBLEM_MAP: Record<string, { label: string; shortCode: string; imageUrl: string; wikiTitle: string }> = {
  TUR: {
    label: 'Türkiye Büyük Millet Meclisi (TBMM)',
    shortCode: 'TBMM',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Grand_National_Assembly_of_Turkey_logo.svg/220px-Grand_National_Assembly_of_Turkey_logo.svg.png',
    wikiTitle: 'Grand National Assembly of Turkey',
  },
  USA: {
    label: 'ABD Kongresi',
    shortCode: 'USC',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Seal_of_the_United_States_Congress.svg/220px-Seal_of_the_United_States_Congress.svg.png',
    wikiTitle: 'United States Congress',
  },
  DEU: {
    label: 'Alman Federal Meclisi (Bundestag)',
    shortCode: 'BTG',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Deutscher_Bundestag_logo.svg/220px-Deutscher_Bundestag_logo.svg.png',
    wikiTitle: 'Bundestag',
  },
  GBR: {
    label: 'Birleşik Krallık Parlamentosu',
    shortCode: 'UKP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Crowned_Portcullis.svg/200px-Crowned_Portcullis.svg.png',
    wikiTitle: 'Parliament of the United Kingdom',
  },
  FRA: {
    label: 'Fransa Ulusal Meclisi',
    shortCode: 'AN',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Coat_of_arms_of_the_French_Republic.svg/220px-Coat_of_arms_of_the_French_Republic.svg.png',
    wikiTitle: 'National Assembly (France)',
  },
};

/** Official Political Party Logos (Turkish + Global major parties) */
const PARTY_LOGO_RULES: {
  match: RegExp;
  shortCode: string;
  imageUrl?: string;
  wikiTitle?: string;
  motif: EmblemSvgMotif;
  primaryColor: string;
  accentColor: string;
  lightBackdrop?: boolean;
}[] = [
  {
    match: /AK\s*Parti|Adalet ve Kalkınma/i,
    shortCode: 'AKP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Ak_Parti_Logo.svg/200px-Ak_Parti_Logo.svg.png',
    wikiTitle: 'Justice and Development Party (Turkey)',
    motif: 'party_bulb',
    primaryColor: '#ea580c',
    accentColor: '#facc15',
    lightBackdrop: true,
  },
  {
    match: /\bCHP\b|Cumhuriyet Halk/i,
    shortCode: 'CHP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Cumhuriyet_Halk_Partisi_Logo.svg/200px-Cumhuriyet_Halk_Partisi_Logo.svg.png',
    wikiTitle: "Republican People's Party",
    motif: 'party_arrows',
    primaryColor: '#dc2626',
    accentColor: '#ffffff',
  },
  {
    match: /\bMHP\b|Milliyetçi Hareket/i,
    shortCode: 'MHP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/MHP_logo_Turkey.svg/200px-MHP_logo_Turkey.svg.png',
    wikiTitle: 'Nationalist Movement Party',
    motif: 'party_crescent',
    primaryColor: '#b91c1c',
    accentColor: '#f8fafc',
  },
  {
    match: /İYİ\s*Parti|IYI\s*Parti/i,
    shortCode: 'İYİ',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Iyi_Parti_logo.svg/200px-Iyi_Parti_logo.svg.png',
    wikiTitle: 'Good Party',
    motif: 'party_sun',
    primaryColor: '#0284c7',
    accentColor: '#facc15',
    lightBackdrop: true,
  },
  {
    match: /\bDEM\b|Halkların Eşitlik/i,
    shortCode: 'DEM',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/DEM_Parti_logo.svg/200px-DEM_Parti_logo.svg.png',
    wikiTitle: "Peoples' Equality and Democracy Party",
    motif: 'party_sun',
    primaryColor: '#7e22ce',
    accentColor: '#eab308',
    lightBackdrop: true,
  },
  {
    match: /Yeniden Refah|YRP/i,
    shortCode: 'YRP',
    motif: 'party_crescent',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  {
    match: /Cumhuriyetçi|Republican/i,
    shortCode: 'GOP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Republicanlogo.svg/200px-Republicanlogo.svg.png',
    wikiTitle: 'Republican Party (United States)',
    motif: 'party_star',
    primaryColor: '#dc2626',
    accentColor: '#ffffff',
    lightBackdrop: true,
  },
  {
    match: /Demokrat\s*Parti|Democratic/i,
    shortCode: 'DEM',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/DemocraticLogo.svg/200px-DemocraticLogo.svg.png',
    wikiTitle: 'Democratic Party (United States)',
    motif: 'party_star',
    primaryColor: '#2563eb',
    accentColor: '#ffffff',
    lightBackdrop: true,
  },
  {
    match: /\bCDU\b|CSU/i,
    shortCode: 'CDU',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/CDU_Logo_2023.svg/200px-CDU_Logo_2023.svg.png',
    wikiTitle: 'Christian Democratic Union of Germany',
    motif: 'party_shield',
    primaryColor: '#0f172a',
    accentColor: '#38bdf8',
    lightBackdrop: true,
  },
  {
    match: /\bSPD\b/i,
    shortCode: 'SPD',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Sozialdemokratische_Partei_Deutschlands%2C_Logo_um_2000.svg/200px-Sozialdemokratische_Partei_Deutschlands%2C_Logo_um_2000.svg.png',
    wikiTitle: 'Social Democratic Party of Germany',
    motif: 'party_shield',
    primaryColor: '#dc2626',
    accentColor: '#ffffff',
  },
  {
    match: /\bAfD\b/i,
    shortCode: 'AfD',
    motif: 'party_arrows',
    primaryColor: '#0284c7',
    accentColor: '#ef4444',
  },
  {
    match: /Birleşik Rusya|United Russia/i,
    shortCode: 'ER',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/United_Russia_logo.svg/200px-United_Russia_logo.svg.png',
    wikiTitle: 'United Russia',
    motif: 'party_shield',
    primaryColor: '#1d4ed8',
    accentColor: '#ffffff',
    lightBackdrop: true,
  },
  {
    match: /Çin Komünist|CCP|Komünist/i,
    shortCode: 'ÇKP',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Emblem_of_the_Chinese_Communist_Party.svg/200px-Emblem_of_the_Chinese_Communist_Party.svg.png',
    wikiTitle: 'Chinese Communist Party',
    motif: 'party_star',
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
  },
  {
    match: /İşçi Partisi|Labour/i,
    shortCode: 'LAB',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Logo_Labour_Party.svg/200px-Logo_Labour_Party.svg.png',
    wikiTitle: 'Labour Party (UK)',
    motif: 'party_star',
    primaryColor: '#dc2626',
    accentColor: '#ffffff',
  },
  {
    match: /Muhafazakâr|Conservative/i,
    shortCode: 'CON',
    motif: 'party_shield',
    primaryColor: '#1d4ed8',
    accentColor: '#38bdf8',
  },
  {
    match: /Rönesans|Renaissance|Ensemble/i,
    shortCode: 'RE',
    motif: 'party_star',
    primaryColor: '#eab308',
    accentColor: '#1d4ed8',
  },
  {
    match: /Ulusal Birlik|RN/i,
    shortCode: 'RN',
    motif: 'party_shield',
    primaryColor: '#1e3a8a',
    accentColor: '#ef4444',
  },
  {
    match: /BJP|Bharatiya/i,
    shortCode: 'BJP',
    motif: 'party_sun',
    primaryColor: '#ea580c',
    accentColor: '#15803d',
  },
  {
    match: /LDP|Liberal Demokrat/i,
    shortCode: 'LDP',
    motif: 'party_sun',
    primaryColor: '#15803d',
    accentColor: '#f8fafc',
  },
  {
    match: /İtalya'nın Kardeşleri|Fratelli/i,
    shortCode: 'FdI',
    motif: 'party_shield',
    primaryColor: '#1d4ed8',
    accentColor: '#ef4444',
  },
  {
    match: /Yeni Demokrasi/i,
    shortCode: 'ND',
    motif: 'party_star',
    primaryColor: '#0284c7',
    accentColor: '#ffffff',
  },
];

const MINISTRY_EMBLEM_META: Record<
  MinistryId,
  {
    shortCode: string;
    label: string;
    motif: EmblemSvgMotif;
    primaryColor: string;
    accentColor: string;
    trImageUrl?: string;
  }
> = {
  justice: {
    shortCode: 'ADL',
    label: 'Adalet Bakanlığı',
    motif: 'ministry_justice',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
  },
  interior: {
    shortCode: 'İÇİŞ',
    label: 'İçişleri Bakanlığı',
    motif: 'ministry_interior',
    primaryColor: '#b91c1c',
    accentColor: '#e2e8f0',
  },
  foreign: {
    shortCode: 'DIŞİŞ',
    label: 'Dışişleri Bakanlığı',
    motif: 'ministry_foreign',
    primaryColor: '#1d4ed8',
    accentColor: '#facc15',
  },
  treasury: {
    shortCode: 'HMB',
    label: 'Hazine ve Maliye Bakanlığı',
    motif: 'ministry_finance',
    primaryColor: '#047857',
    accentColor: '#facc15',
  },
  defense: {
    shortCode: 'MSB',
    label: 'Milli Savunma Bakanlığı',
    motif: 'ministry_defense',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
    trImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Turkish_Armed_Forces_emblem.svg/220px-Turkish_Armed_Forces_emblem.svg.png',
  },
  education: {
    shortCode: 'MEB',
    label: 'Milli Eğitim Bakanlığı',
    motif: 'ministry_education',
    primaryColor: '#0369a1',
    accentColor: '#fde047',
  },
  health: {
    shortCode: 'SB',
    label: 'Sağlık Bakanlığı',
    motif: 'ministry_health',
    primaryColor: '#be123c',
    accentColor: '#f8fafc',
  },
  energy: {
    shortCode: 'ETKB',
    label: 'Enerji ve Tabii Kaynaklar Bakanlığı',
    motif: 'ministry_energy',
    primaryColor: '#b45309',
    accentColor: '#fde047',
  },
  transport: {
    shortCode: 'UAB',
    label: 'Ulaştırma ve Altyapı Bakanlığı',
    motif: 'ministry_transport',
    primaryColor: '#0f766e',
    accentColor: '#38bdf8',
  },
  industry: {
    shortCode: 'STB',
    label: 'Sanayi ve Teknoloji Bakanlığı',
    motif: 'ministry_industry',
    primaryColor: '#4338ca',
    accentColor: '#38bdf8',
  },
};

export function getIntelligenceEmblem(
  countryOrId: CountryData | string,
  fallbackCountryName?: string
): EmblemSpec {
  const profile = getAgencyProfile(countryOrId, fallbackCountryName);
  const id = profile.countryId;
  const known = AGENCY_LOGO_MAP[id];
  const countryName =
    typeof countryOrId === 'string' ? fallbackCountryName ?? id : countryOrId.name;

  if (known) {
    return {
      id: `agency:${id}`,
      kind: 'agency',
      label: `${profile.agencyFull} (${profile.agencyShort})`,
      shortCode: profile.agencyShort,
      imageUrl: known.imageUrl,
      wikiTitles: known.wikiTitles,
      motif: known.motif,
      primaryColor: profile.primaryColor,
      accentColor: profile.accentColor,
      lightBackdrop: id === 'DEU' || id === 'JPN' || id === 'KOR',
    };
  }

  return {
    id: `agency:${id}`,
    kind: 'agency',
    label: `${profile.agencyFull} (${profile.agencyShort})`,
    shortCode: profile.agencyShort,
    wikiTitles: [
      { lang: 'en', title: `${countryName} intelligence agency` },
      { lang: 'en', title: `Coat of arms of ${countryName}` },
    ],
    motif: 'shield',
    primaryColor: profile.primaryColor,
    accentColor: profile.accentColor,
  };
}

export function getStateCoatOfArms(
  countryOrId: CountryData | string,
  fallbackCountryName?: string
): EmblemSpec {
  const id = typeof countryOrId === 'string' ? countryOrId : countryOrId.id;
  const name =
    typeof countryOrId === 'string' ? fallbackCountryName ?? id : countryOrId.name;
  const known = STATE_COAT_OF_ARMS_MAP[id];

  if (known) {
    return {
      id: `coa:${id}`,
      kind: 'coat_of_arms',
      label: `${name} Resmi Devlet Arması`,
      shortCode: id,
      imageUrl: known.imageUrl,
      wikiTitles: [
        { lang: 'en', title: `Coat of arms of ${known.enName}` },
        { lang: 'en', title: `Emblem of ${known.enName}` },
      ],
      motif: known.motif,
      primaryColor: known.primaryColor,
      accentColor: known.accentColor,
    };
  }

  // Deterministic heraldic palette for any of the remaining 160+ countries
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const palette = ['#1d4ed8', '#991b1b', '#15803d', '#0f766e', '#6d28d9', '#b45309'];
  const motifs: EmblemSvgMotif[] = ['crest_eagle', 'crest_star', 'crest_crown', 'crest_lion'];

  return {
    id: `coa:${id}`,
    kind: 'coat_of_arms',
    label: `${name} Devlet Arması`,
    shortCode: id,
    wikiTitles: [
      { lang: 'en', title: `Coat of arms of ${name}` },
      { lang: 'en', title: `Emblem of ${name}` },
    ],
    motif: motifs[hash % motifs.length],
    primaryColor:
      typeof countryOrId !== 'string' && countryOrId.color
        ? countryOrId.color
        : palette[hash % palette.length],
    accentColor: '#facc15',
  };
}

export function getDefenseEmblem(countryOrId: CountryData | string): EmblemSpec {
  const id = typeof countryOrId === 'string' ? countryOrId : countryOrId.id;
  const name = typeof countryOrId === 'string' ? id : countryOrId.name;
  const known = DEFENSE_EMBLEM_MAP[id];
  const coa = getStateCoatOfArms(countryOrId);

  if (known) {
    return {
      id: `defense:${id}`,
      kind: 'defense',
      label: known.label,
      shortCode: known.shortCode,
      imageUrl: known.imageUrl,
      wikiTitles: [{ lang: 'en', title: known.wikiTitle }],
      motif: 'defense',
      primaryColor: coa.primaryColor,
      accentColor: '#facc15',
      lightBackdrop: id === 'DEU',
    };
  }

  return {
    id: `defense:${id}`,
    kind: 'defense',
    label: `${name} Genelkurmay Başkanlığı`,
    shortCode: `${id.slice(0, 3)}`,
    imageUrl: coa.imageUrl,
    motif: 'defense',
    primaryColor: coa.primaryColor,
    accentColor: '#facc15',
  };
}

export function getParliamentEmblem(countryOrId: CountryData | string): EmblemSpec {
  const id = typeof countryOrId === 'string' ? countryOrId : countryOrId.id;
  const name = typeof countryOrId === 'string' ? id : countryOrId.name;
  const known = PARLIAMENT_EMBLEM_MAP[id];
  const coa = getStateCoatOfArms(countryOrId);

  if (known) {
    return {
      id: `parliament:${id}`,
      kind: 'parliament',
      label: known.label,
      shortCode: known.shortCode,
      imageUrl: known.imageUrl,
      wikiTitles: [{ lang: 'en', title: known.wikiTitle }],
      motif: 'parliament',
      primaryColor: coa.primaryColor,
      accentColor: '#facc15',
      lightBackdrop: id === 'TUR' || id === 'DEU',
    };
  }

  return {
    id: `parliament:${id}`,
    kind: 'parliament',
    label: `${name} Ulusal Parlamentosu`,
    shortCode: 'MECLİS',
    imageUrl: coa.imageUrl,
    motif: 'parliament',
    primaryColor: coa.primaryColor,
    accentColor: '#facc15',
  };
}

export function getMinistryEmblem(
  ministryId: MinistryId,
  countryId = 'TUR'
): EmblemSpec {
  const meta = MINISTRY_EMBLEM_META[ministryId];
  return {
    id: `ministry:${countryId}:${ministryId}`,
    kind: 'ministry',
    label: meta.label,
    shortCode: meta.shortCode,
    imageUrl: countryId === 'TUR' ? meta.trImageUrl : undefined,
    motif: meta.motif,
    primaryColor: meta.primaryColor,
    accentColor: meta.accentColor,
  };
}

export function getPartyEmblem(
  partyName: string,
  color?: string
): EmblemSpec {
  const cleanName = partyName.trim();
  for (const rule of PARTY_LOGO_RULES) {
    if (rule.match.test(cleanName)) {
      return {
        id: `party:${rule.shortCode}:${cleanName.toLowerCase()}`,
        kind: 'party',
        label: `${cleanName} Amblemi`,
        shortCode: rule.shortCode,
        imageUrl: rule.imageUrl,
        wikiTitles: rule.wikiTitle ? [{ lang: 'en', title: rule.wikiTitle }] : undefined,
        motif: rule.motif,
        primaryColor: color || rule.primaryColor,
        accentColor: rule.accentColor,
        lightBackdrop: rule.lightBackdrop,
      };
    }
  }

  // Generate clean initials & deterministic geometric emblem for any minor/coalition/proxy party
  const words = cleanName.split(/\s+/).filter(Boolean);
  const shortCode =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
      : cleanName.slice(0, 3).toUpperCase() || 'PRT';

  return {
    id: `party:custom:${cleanName.toLowerCase()}`,
    kind: 'party',
    label: `${cleanName} Amblemi`,
    shortCode,
    motif: 'party_star',
    primaryColor: color || '#1d4ed8',
    accentColor: '#f8fafc',
  };
}
