import type {
  AssassinationTargetRole,
  CampaignState,
  CountryData,
  ForeignSpyThreat,
  IntelDirectorateId,
  IntelligenceAgencyState,
  ProxyPartyIdeology,
  SpyOperationType,
  TargetIntelNetwork,
} from '../types/game';

export interface AgencyProfile {
  countryId: string;
  agencyShort: string;
  agencyFull: string;
  chiefName: string;
  chiefTitle: string;
  motto: string;
  emblemVariant:
    | 'mit'
    | 'cia'
    | 'svr'
    | 'mi6'
    | 'mossad'
    | 'bnd'
    | 'dgse'
    | 'mss'
    | 'vaja'
    | 'shield';
  primaryColor: string;
  accentColor: string;
}

export const AGENCY_REGISTRY: Record<string, AgencyProfile> = {
  TUR: {
    countryId: 'TUR',
    agencyShort: 'MİT',
    agencyFull: 'Milli İstihbarat Teşkilatı',
    chiefName: 'İbrahim Kalın',
    chiefTitle: 'MİT Başkanı',
    motto: 'Vatan İçin Her An Her Yerde',
    emblemVariant: 'mit',
    primaryColor: '#b91c1c',
    accentColor: '#eab308',
  },
  USA: {
    countryId: 'USA',
    agencyShort: 'CIA',
    agencyFull: 'Central Intelligence Agency',
    chiefName: 'John Ratcliffe',
    chiefTitle: 'CIA Direktörü',
    motto: 'Hakikat Sizi Özgür Kılacaktır',
    emblemVariant: 'cia',
    primaryColor: '#1d4ed8',
    accentColor: '#eab308',
  },
  RUS: {
    countryId: 'RUS',
    agencyShort: 'SVR / FSB',
    agencyFull: 'Dış İstihbarat Servisi (SVR / FSB)',
    chiefName: 'Sergey Narişkin',
    chiefTitle: 'SVR Direktörü',
    motto: 'Vatan, Onur ve Şeref',
    emblemVariant: 'svr',
    primaryColor: '#1e3a8a',
    accentColor: '#f59e0b',
  },
  GBR: {
    countryId: 'GBR',
    agencyShort: 'MI6',
    agencyFull: 'Secret Intelligence Service (MI6)',
    chiefName: 'Richard Moore',
    chiefTitle: 'MI6 Başkanı (C)',
    motto: 'Semper Occultus',
    emblemVariant: 'mi6',
    primaryColor: '#0f766e',
    accentColor: '#e2e8f0',
  },
  ISR: {
    countryId: 'ISR',
    agencyShort: 'MOSSAD',
    agencyFull: 'İstihbarat ve Özel Operasyonlar Enstitüsü (MOSSAD)',
    chiefName: 'David Barnea',
    chiefTitle: 'MOSSAD Direktörü',
    motto: 'Strateji Olmayan Yerde Halk Düşer',
    emblemVariant: 'mossad',
    primaryColor: '#0284c7',
    accentColor: '#f8fafc',
  },
  DEU: {
    countryId: 'DEU',
    agencyShort: 'BND',
    agencyFull: 'Bundesnachrichtendienst (BND)',
    chiefName: 'Bruno Kahl',
    chiefTitle: 'BND Başkanı',
    motto: 'Federal İstihbarat ve Erken Uyarı',
    emblemVariant: 'bnd',
    primaryColor: '#334155',
    accentColor: '#eab308',
  },
  FRA: {
    countryId: 'FRA',
    agencyShort: 'DGSE',
    agencyFull: 'Dış Güvenlik Genel Müdürlüğü (DGSE)',
    chiefName: 'Nicolas Lerner',
    chiefTitle: 'DGSE Direktörü',
    motto: 'Her Yerde, Yasaların ve Devletin Gerektirdiği Yerde',
    emblemVariant: 'dgse',
    primaryColor: '#1d4ed8',
    accentColor: '#38bdf8',
  },
  CHN: {
    countryId: 'CHN',
    agencyShort: 'MSS',
    agencyFull: 'Devlet Güvenlik Bakanlığı (MSS)',
    chiefName: 'Chen Yixin',
    chiefTitle: 'Devlet Güvenlik Bakanı',
    motto: 'Devletin Güvenliği Her Şeyin Üstündedir',
    emblemVariant: 'mss',
    primaryColor: '#991b1b',
    accentColor: '#facc15',
  },
  IRN: {
    countryId: 'IRN',
    agencyShort: 'VAJA',
    agencyFull: 'İran İstihbarat Bakanlığı (VAJA)',
    chiefName: 'İsmail Hatib',
    chiefTitle: 'İstihbarat Bakanı',
    motto: 'Gölgede Uyanıklık ve Caydırıcılık',
    emblemVariant: 'vaja',
    primaryColor: '#15803d',
    accentColor: '#eab308',
  },
  SAU: {
    countryId: 'SAU',
    agencyShort: 'GIP',
    agencyFull: 'Genel İstihbarat Başkanlığı (GIP)',
    chiefName: 'Halid bin Ali el-Humeydan',
    chiefTitle: 'GIP Başkanı',
    motto: 'Bölgesel Güvenlik ve İstikrar',
    emblemVariant: 'shield',
    primaryColor: '#166534',
    accentColor: '#eab308',
  },
  EGY: {
    countryId: 'EGY',
    agencyShort: 'GIS',
    agencyFull: 'Mısır Genel İstihbarat Servisi (GIS)',
    chiefName: 'Hasan Mahmud Reşad',
    chiefTitle: 'GIS Başkanı',
    motto: 'Nil ve Devletin Güvenliği',
    emblemVariant: 'shield',
    primaryColor: '#854d0e',
    accentColor: '#facc15',
  },
  GRC: {
    countryId: 'GRC',
    agencyShort: 'EYP',
    agencyFull: 'Ulusal İstihbarat Servisi (EYP)',
    chiefName: 'Themistoklis Demiris',
    chiefTitle: 'EYP Başkanı',
    motto: 'Ege ve Akdeniz Gözcüsü',
    emblemVariant: 'shield',
    primaryColor: '#0369a1',
    accentColor: '#e0f2fe',
  },
  UKR: {
    countryId: 'UKR',
    agencyShort: 'HUR / SBU',
    agencyFull: 'Askeri İstihbarat Başmüdürlüğü (HUR)',
    chiefName: 'Kirilo Budanov',
    chiefTitle: 'HUR Başkanı',
    motto: 'Sapiens Dominabitur Astris',
    emblemVariant: 'shield',
    primaryColor: '#1d4ed8',
    accentColor: '#facc15',
  },
  ITA: {
    countryId: 'ITA',
    agencyShort: 'AISE',
    agencyFull: 'Dış İstihbarat ve Güvenlik Ajansı (AISE)',
    chiefName: 'Giovanni Caravelli',
    chiefTitle: 'AISE Direktörü',
    motto: 'Akdeniz Stratejik Gözetimi',
    emblemVariant: 'shield',
    primaryColor: '#0f766e',
    accentColor: '#cbd5e1',
  },
  KAZ: {
    countryId: 'KAZ',
    agencyShort: 'KNB',
    agencyFull: 'Ulusal Güvenlik Komitesi (KNB)',
    chiefName: 'Ermek Sagimbayev',
    chiefTitle: 'KNB Başkanı',
    motto: 'Bozkırın Kalkanı',
    emblemVariant: 'shield',
    primaryColor: '#0e7490',
    accentColor: '#eab308',
  },
  AZE: {
    countryId: 'AZE',
    agencyShort: 'DTX',
    agencyFull: 'Devlet Güvenlik Hizmeti (DTX)',
    chiefName: 'Ali Nagıyev',
    chiefTitle: 'DTX Başkanı',
    motto: 'Devletin Sarsılmaz Teminatı',
    emblemVariant: 'shield',
    primaryColor: '#0284c7',
    accentColor: '#f43f5e',
  },
  IND: {
    countryId: 'IND',
    agencyShort: 'R&AW',
    agencyFull: 'Araştırma ve Analiz Kanadı (R&AW)',
    chiefName: 'Ravi Sinha',
    chiefTitle: 'R&AW Sekreteri',
    motto: 'Dharmo Rakshati Rakshitah',
    emblemVariant: 'shield',
    primaryColor: '#c2410c',
    accentColor: '#facc15',
  },
  JPN: {
    countryId: 'JPN',
    agencyShort: 'PSIA',
    agencyFull: 'Kamu Güvenliği İstihbarat Ajansı (PSIA)',
    chiefName: 'Takayuki Harada',
    chiefTitle: 'PSIA Genel Direktörü',
    motto: 'Kamu Güvenliği ve Stratejik Öngörü',
    emblemVariant: 'shield',
    primaryColor: '#991b1b',
    accentColor: '#f8fafc',
  },
  BRA: {
    countryId: 'BRA',
    agencyShort: 'ABIN',
    agencyFull: 'Brezilya İstihbarat Ajansı (ABIN)',
    chiefName: 'Luiz Fernando Corrêa',
    chiefTitle: 'ABIN Genel Direktörü',
    motto: 'Devlet İstihbaratı ve Egemenlik',
    emblemVariant: 'shield',
    primaryColor: '#15803d',
    accentColor: '#facc15',
  },
  CAN: {
    countryId: 'CAN',
    agencyShort: 'CSIS',
    agencyFull: 'Kanada Güvenlik İstihbarat Servisi (CSIS)',
    chiefName: 'Dan Rogers',
    chiefTitle: 'CSIS Direktörü',
    motto: 'Kuzey Güvenlik Kalkanı',
    emblemVariant: 'shield',
    primaryColor: '#be123c',
    accentColor: '#e2e8f0',
  },
  AUS: {
    countryId: 'AUS',
    agencyShort: 'ASIS',
    agencyFull: 'Avustralya Gizli İstihbarat Servisi (ASIS)',
    chiefName: 'Kerri Hartland',
    chiefTitle: 'ASIS Genel Direktörü',
    motto: 'Pasifik Erken İstihbarat Ağı',
    emblemVariant: 'shield',
    primaryColor: '#1e40af',
    accentColor: '#eab308',
  },
  PAK: {
    countryId: 'PAK',
    agencyShort: 'ISI',
    agencyFull: 'Servisler Arası İstihbarat (ISI)',
    chiefName: 'Asim Malik',
    chiefTitle: 'ISI Genel Direktörü',
    motto: 'İman, Birlik, Disiplin',
    emblemVariant: 'shield',
    primaryColor: '#166534',
    accentColor: '#e2e8f0',
  },
  KOR: {
    countryId: 'KOR',
    agencyShort: 'NIS',
    agencyFull: 'Ulusal İstihbarat Servisi (NIS)',
    chiefName: 'Cho Tae-yong',
    chiefTitle: 'NIS Direktörü',
    motto: 'Gölgede Çalışır, Işığa Hizmet Ederiz',
    emblemVariant: 'shield',
    primaryColor: '#1d4ed8',
    accentColor: '#38bdf8',
  },
  ESP: {
    countryId: 'ESP',
    agencyShort: 'CNI',
    agencyFull: 'Ulusal İstihbarat Merkezi (CNI)',
    chiefName: 'Esperanza Casteleiro',
    chiefTitle: 'CNI Direktörü',
    motto: 'Devlet İçin Öngörü',
    emblemVariant: 'shield',
    primaryColor: '#b91c1c',
    accentColor: '#eab308',
  },
  POL: {
    countryId: 'POL',
    agencyShort: 'AW',
    agencyFull: 'Dış İstihbarat Ajansı (AW)',
    chiefName: 'Paweł Szota',
    chiefTitle: 'AW Başkanı',
    motto: 'Doğu Kanadı Gözetimi',
    emblemVariant: 'shield',
    primaryColor: '#be123c',
    accentColor: '#f8fafc',
  },
  SYR: {
    countryId: 'SYR',
    agencyShort: 'GID',
    agencyFull: 'Genel İstihbarat İdaresi',
    chiefName: 'Hüseyin el-Salame',
    chiefTitle: 'İstihbarat Başkanı',
    motto: 'Sınır ve İç Güvenlik',
    emblemVariant: 'shield',
    primaryColor: '#475569',
    accentColor: '#38bdf8',
  },
  IRQ: {
    countryId: 'IRQ',
    agencyShort: 'INIS',
    agencyFull: 'Irak Ulusal İstihbarat Servisi (INIS)',
    chiefName: 'Hamid el-Şatri',
    chiefTitle: 'INIS Başkanı',
    motto: 'Mezopotamya Güvenlik Ağı',
    emblemVariant: 'shield',
    primaryColor: '#334155',
    accentColor: '#eab308',
  },
};

export function getAgencyProfile(
  countryOrId: CountryData | string,
  fallbackCountryName?: string
): AgencyProfile {
  const id = typeof countryOrId === 'string' ? countryOrId : countryOrId.id;
  const reg = AGENCY_REGISTRY[id];
  if (reg) {
    if (typeof countryOrId !== 'string' && countryOrId.intelligenceAgency) {
      return {
        ...reg,
        agencyFull: countryOrId.intelligenceAgency,
        agencyShort: countryOrId.intelligenceAgencyShort ?? reg.agencyShort,
        chiefName: countryOrId.intelligenceChief ?? reg.chiefName,
        chiefTitle: countryOrId.intelligenceChiefTitle ?? reg.chiefTitle,
      };
    }
    return reg;
  }

  const cName =
    typeof countryOrId !== 'string' ? countryOrId.name : fallbackCountryName ?? id;
  const shortCode =
    typeof countryOrId !== 'string' && countryOrId.intelligenceAgencyShort
      ? countryOrId.intelligenceAgencyShort
      : `${id.slice(0, 3).toUpperCase()}-İS`;

  return {
    countryId: id,
    agencyShort: shortCode,
    agencyFull:
      typeof countryOrId !== 'string' && countryOrId.intelligenceAgency
        ? countryOrId.intelligenceAgency
        : `${cName} Ulusal İstihbarat Teşkilatı`,
    chiefName:
      typeof countryOrId !== 'string' && countryOrId.intelligenceChief
        ? countryOrId.intelligenceChief
        : `${cName} İstihbarat Direktörü`,
    chiefTitle:
      typeof countryOrId !== 'string' && countryOrId.intelligenceChiefTitle
        ? countryOrId.intelligenceChiefTitle
        : 'Teşkilat Başkanı',
    motto: 'Ulusal Güvenlik ve Stratejik Öngörü',
    emblemVariant: 'shield',
    primaryColor: '#1e293b',
    accentColor: '#38bdf8',
  };
}

export interface IntelDirectorateDef {
  id: IntelDirectorateId;
  name: string;
  shortName: string;
  description: string;
  bonusPerLevelLabel: string;
  baseUpgradeCost: number;
  accentColor: string;
}

export const INTEL_DIRECTORATES: IntelDirectorateDef[] = [
  {
    id: 'cyber',
    name: 'Siber İstihbarat Dairesi',
    shortName: 'Siber',
    description:
      'Şifreli diplomatik kriptoları kırar, pasif sızma hızını artırır ve dijital iz bırakmadan operasyon yürütülmesini sağlar.',
    bonusPerLevelLabel: '+%3 Sızma Hızı · -%3 İfşa Riski',
    baseUpgradeCost: 130,
    accentColor: '#38bdf8',
  },
  {
    id: 'foreign_ops',
    name: 'Dış Operasyonlar Başkanlığı',
    shortName: 'Dış Ops',
    description:
      'Darbe, suikast, sabotaj ve gözdağı gibi yüksek riskli örtülü eylemlerin saha başarı oranını doğrudan yükseltir.',
    bonusPerLevelLabel: '+%6 Operasyon Başarısı',
    baseUpgradeCost: 150,
    accentColor: '#f43f5e',
  },
  {
    id: 'counterintel',
    name: 'Karşı Casusluk (Kontrespiyonaj)',
    shortName: 'Kontrespiyonaj',
    description:
      'Ülke içine sızan yabancı istihbarat (CIA, MOSSAD, SVR/FSB vb.) köstebeklerini tespit eder ve çifte ajan devşirir.',
    bonusPerLevelLabel: '+%14 Köstebek Tespiti · -%4 İfşa',
    baseUpgradeCost: 140,
    accentColor: '#10b981',
  },
  {
    id: 'field_agents',
    name: 'Özel Aktiviteler / Saha Ajanları',
    shortName: 'Saha Ajanları',
    description:
      'Aktif saha ajanı havuzunu genişletir; yabancı başkentlerde eş zamanlı daha fazla sızma ve paravan parti ağı kurar.',
    bonusPerLevelLabel: '+2 Aktif Saha Ajanı Kapasitesi',
    baseUpgradeCost: 145,
    accentColor: '#eab308',
  },
];

export interface ProxyIdeologyDef {
  id: ProxyPartyIdeology;
  label: string;
  shortLabel: string;
  color: string;
  presetName: string;
  description: string;
}

export const PROXY_IDEOLOGY_META: Record<ProxyPartyIdeology, ProxyIdeologyDef> = {
  nationalist: {
    id: 'nationalist',
    label: 'Milliyetçi / Egemenlikçi',
    shortLabel: 'Milliyetçi',
    color: '#ef4444',
    presetName: 'Ulusal Uyanış Cephesi',
    description: 'Mevcut iktidarı dış bağımlılıkla suçlayarak sert sağ tabanı böler.',
  },
  reformist: {
    id: 'reformist',
    label: 'Reformcu / Teknolojik Yenilik',
    shortLabel: 'Reformcu',
    color: '#38bdf8',
    presetName: 'Yeni Ufuklar Reform Hareketi',
    description: 'Şehirli ve genç seçmeni hedefleyerek parlamento dengesini değiştirir.',
  },
  populist: {
    id: 'populist',
    label: 'Halkçı / Sistem Karşıtı',
    shortLabel: 'Halkçı',
    color: '#eab308',
    presetName: 'Halkın Sesi Platformu',
    description: 'Ekonomik hoşnutsuzluk üzerinden hızla oy toplar ve grev dalgası yaratır.',
  },
  regionalist: {
    id: 'regionalist',
    label: 'Bölgesel Özerklik Bloğu',
    shortLabel: 'Bölgeselci',
    color: '#a855f7',
    presetName: 'Bölgesel İrade Birliği',
    description: 'Merkezi otoriteyi zayıflatır ve iktidar koalisyonunda çatlak açar.',
  },
};

export interface SpyOperationMeta {
  id: SpyOperationType;
  name: string;
  shortName: string;
  requiredInfiltration: number;
  costTreasury: number;
  costIntel: number;
  baseSuccess: number;
  baseExposure: number;
  summary: string;
  successEffectLabel: string;
  scandalWarning: string;
}

export const SPY_OPERATIONS_CATALOG: SpyOperationMeta[] = [
  {
    id: 'media_disinfo',
    name: 'Medya Satın Alma & Dezenformasyon',
    shortName: 'Medya & Algı',
    requiredInfiltration: 25,
    costTreasury: 95,
    costIntel: 6,
    baseSuccess: 76,
    baseExposure: 18,
    summary:
      'Hedef ülkede televizyon, gazete ve dijital trolleri fonlayarak iktidar yıpratma ve kara propaganda kampanyası yürütür.',
    successEffectLabel: 'Hedef İstikrar -9 · İktidar Oyu -6% · Paravan Parti +5%',
    scandalWarning: 'İfşa olursa büyükelçi notası ve -35 ilişki krizi doğar.',
  },
  {
    id: 'sabotage',
    name: 'Kritik Altyapı & Savunma Sabotajı',
    shortName: 'Altyapı Sabotajı',
    requiredInfiltration: 25,
    costTreasury: 145,
    costIntel: 10,
    baseSuccess: 68,
    baseExposure: 26,
    summary:
      'Hedef ülkenin radar üssü, ikmal deposu veya savunma fabrikasını patlatarak askeri hazırlığını ve hazinesini ağır biçimde sarsar.',
    successEffectLabel: '1 Askeri Tesis/Bina İmha · Hedef Ordu Gücü -10 · Hazine -140',
    scandalWarning: 'İfşa olursa diplomatik skandal, ambargo ve düşmana Casus Belli verir.',
  },
  {
    id: 'blackmail',
    name: 'Liderlere Gözdağı & Şantaj Dosyası',
    shortName: 'Gözdağı & Şantaj',
    requiredInfiltration: 50,
    costTreasury: 175,
    costIntel: 12,
    baseSuccess: 62,
    baseExposure: 32,
    summary:
      'Ele geçirilen gizli ses kayıtları ve offshore belgeleriyle hedef liderliğe şantaj yaparak ambargoyu kaldırtır ve diplomatik taviz koparır.',
    successEffectLabel: 'Ambargo İptali · İlişki +28 · Hedef Casus Belli İptal · +150 Altın Taviz',
    scandalWarning: 'İfşa olursa uluslararası şantaj skandalı patlak verir.',
  },
  {
    id: 'assassination',
    name: 'Hedefli Suikast & Tasfiye',
    shortName: 'Suikast',
    requiredInfiltration: 75,
    costTreasury: 260,
    costIntel: 18,
    baseSuccess: 50,
    baseExposure: 44,
    summary:
      'Hedef ülkenin Genelkurmay Başkanı, İstihbarat Şefi, Savunma Bakanı veya (%100 sızmada) Devlet Liderini kaza/saldırı süsüyle tasfiye eder.',
    successEffectLabel: 'Hedef Komuta/Yönetim Çöküşü · İstikrar -18 · Ordu/İstihbarat Felci',
    scandalWarning: 'İfşa olursa -90 ilişki, büyükelçi geri çekme ve tam savaş gerekçesi doğar!',
  },
  {
    id: 'coup',
    name: 'Askeri / Sivil Darbe Tezgahlama',
    shortName: 'Darbe Tezgahla',
    requiredInfiltration: 100,
    costTreasury: 420,
    costIntel: 24,
    baseSuccess: 42,
    baseExposure: 52,
    summary:
      'Kozmik Oda dosyaları ve memnuniyetsiz generallerle iş birliği yaparak mevcut hükümeti devirir; bize bağlı/müttefik bir kukla hükümet kurar.',
    successEffectLabel: 'Hükümet Değişimi · +85 İlişki · Müttefik Kukla Rejim',
    scandalWarning: 'İfşa olursa en ağır uluslararası kriz ve doğrudan savaş tehdidi patlak verir!',
  },
];

export const ASSASSINATION_ROLES: {
  id: AssassinationTargetRole;
  label: string;
  requiredInfiltration: number;
  successPenalty: number;
  exposurePenalty: number;
  impactLabel: string;
}[] = [
  {
    id: 'chief_of_staff',
    label: 'Genelkurmay Başkanı',
    requiredInfiltration: 75,
    successPenalty: 0,
    exposurePenalty: 0,
    impactLabel: 'Hedef Ordu Gücü -14 · Birlik Morali -25%',
  },
  {
    id: 'intel_chief',
    label: 'İstihbarat Teşkilatı Şefi',
    requiredInfiltration: 75,
    successPenalty: 3,
    exposurePenalty: 4,
    impactLabel: 'Hedef Karşı İstihbarat -22 · Sızma +15%',
  },
  {
    id: 'defense_minister',
    label: 'Savunma / Dışişleri Bakanı',
    requiredInfiltration: 75,
    successPenalty: -2,
    exposurePenalty: -2,
    impactLabel: 'Hedef İstikrar -12 · Diplomasi Krizi',
  },
  {
    id: 'head_of_state',
    label: 'Devlet Lideri (Kozmik Oda %100)',
    requiredInfiltration: 100,
    successPenalty: 12,
    exposurePenalty: 14,
    impactLabel: 'Lider Değişimi · Hedef İstikrar -24 · Rejim Kaosu',
  },
];

export function getMaxFieldAgents(intel: IntelligenceAgencyState): number {
  const level = intel.directorates.field_agents?.level ?? 1;
  return 3 + level * 2; // Sv.1=5, Sv.2=7, Sv.3=9, Sv.4=11, Sv.5=13
}

export function getAssignedAgentsCount(intel: IntelligenceAgencyState): number {
  return Object.values(intel.networks).reduce((sum, net) => sum + (net.assignedAgents ?? 0), 0);
}

export function getDirectorateUpgradeCost(id: IntelDirectorateId, currentLevel: number): number {
  const def = INTEL_DIRECTORATES.find((d) => d.id === id);
  const base = def?.baseUpgradeCost ?? 140;
  return Math.round(base * (1 + (currentLevel - 1) * 0.65));
}

export interface ComputedOperationOdds {
  opType: SpyOperationType;
  requiredInfiltration: number;
  currentInfiltration: number;
  costTreasury: number;
  costIntel: number;
  successChance: number; // 12..94
  exposureRisk: number; // 6..88
  unlocked: boolean;
  lockReason: string | null;
}

export function computeOperationOdds(
  campaign: CampaignState,
  targetCountryId: string,
  opType: SpyOperationType,
  assassinationRole: AssassinationTargetRole = 'chief_of_staff'
): ComputedOperationOdds {
  const meta = SPY_OPERATIONS_CATALOG.find((o) => o.id === opType) ?? SPY_OPERATIONS_CATALOG[0];
  const intel = campaign.intelligence;
  const network = intel?.networks?.[targetCountryId];
  const currentInfiltration = network?.infiltration ?? campaign.relations[targetCountryId]?.intelNetworkLevel ?? 0;
  const proxy = intel?.proxyParties?.[targetCountryId];
  const targetCountry = campaign.countries[targetCountryId];
  const player = campaign.countries[campaign.playerCountryId];

  let requiredInfiltration = meta.requiredInfiltration;
  if (opType === 'assassination') {
    const roleDef = ASSASSINATION_ROLES.find((r) => r.id === assassinationRole);
    requiredInfiltration = roleDef?.requiredInfiltration ?? 75;
  } else if (opType === 'coup' && proxy && proxy.voteShare >= 20) {
    // Strong covert proxy party lets you trigger a coup early at 75% infiltration!
    requiredInfiltration = 75;
  }

  const foreignOpsDir = intel?.directorates?.foreign_ops ?? { level: 1, budget: 50 };
  const cyberDir = intel?.directorates?.cyber ?? { level: 1, budget: 50 };
  const counterDir = intel?.directorates?.counterintel ?? { level: 1, budget: 50 };

  let successBonus =
    (foreignOpsDir.level - 1) * 6 +
    Math.round((foreignOpsDir.budget - 50) * 0.14) +
    Math.round(Math.max(0, currentInfiltration - requiredInfiltration) * 0.25);

  let exposureReduction =
    (cyberDir.level - 1) * 3 +
    (counterDir.level - 1) * 4 +
    Math.round((cyberDir.budget - 50) * 0.1) +
    (network?.doubleAgentBonus ?? 0);

  if (opType === 'coup' && proxy) {
    successBonus += Math.round(proxy.voteShare * 0.45);
  }
  if (opType === 'media_disinfo' && proxy) {
    successBonus += 8;
  }

  const targetDefensePenalty = targetCountry
    ? Math.round((targetCountry.intelNetwork - 55) * 0.28 + (targetCountry.stability - 60) * 0.15)
    : 0;

  let roleSuccessPenalty = 0;
  let roleExposurePenalty = 0;
  if (opType === 'assassination') {
    const roleDef = ASSASSINATION_ROLES.find((r) => r.id === assassinationRole);
    roleSuccessPenalty = roleDef?.successPenalty ?? 0;
    roleExposurePenalty = roleDef?.exposurePenalty ?? 0;
  }

  const successChance = Math.max(
    12,
    Math.min(94, Math.round(meta.baseSuccess + successBonus - targetDefensePenalty - roleSuccessPenalty))
  );

  const exposureRisk = Math.max(
    6,
    Math.min(
      88,
      Math.round(
        meta.baseExposure +
          Math.max(0, targetDefensePenalty * 0.65) +
          roleExposurePenalty -
          exposureReduction
      )
    )
  );

  let unlocked = true;
  let lockReason: string | null = null;

  if (!targetCountry || targetCountryId === campaign.playerCountryId) {
    unlocked = false;
    lockReason = 'Geçerli yabancı hedef ülke seçin.';
  } else if (currentInfiltration < requiredInfiltration) {
    unlocked = false;
    lockReason = `En az %${requiredInfiltration} sızma ağı gerekli (Mevcut: %${currentInfiltration}).`;
  } else if (player && player.treasury < meta.costTreasury) {
    unlocked = false;
    lockReason = `Yetersiz hazine (Gerekli: ${meta.costTreasury} Altın).`;
  } else if (player && player.intelNetwork < meta.costIntel) {
    unlocked = false;
    lockReason = `Yetersiz istihbarat kapasitesi (Gerekli: %${meta.costIntel}).`;
  }

  return {
    opType,
    requiredInfiltration,
    currentInfiltration,
    costTreasury: meta.costTreasury,
    costIntel: meta.costIntel,
    successChance,
    exposureRisk,
    unlocked,
    lockReason,
  };
}

export interface DossierTierReport {
  threshold: 25 | 50 | 75 | 100;
  title: string;
  classification: string;
  unlocked: boolean;
  items: { label: string; value: string; tone?: 'neutral' | 'warn' | 'critical' | 'good' }[];
}

export function generateGraduatedIntelDossier(
  campaign: CampaignState,
  targetCountryId: string
): DossierTierReport[] {
  const target = campaign.countries[targetCountryId];
  const network = campaign.intelligence?.networks?.[targetCountryId];
  const infiltration =
    network?.infiltration ?? campaign.relations[targetCountryId]?.intelNetworkLevel ?? 0;

  if (!target) return [];

  const targetCities = Object.values(campaign.cities).filter((c) => c.countryId === targetCountryId);
  const targetArmies = campaign.armies.filter((a) => a.countryId === targetCountryId);
  const totalPersonnel =
    targetArmies.length > 0
      ? targetArmies.reduce((sum, a) => sum + (a.personnel ?? a.strength * 1000), 0)
      : Math.max(24000, Math.round((target.militaryPower || 45) * 2600));
  const estCorpsCount =
    targetArmies.length > 0 ? targetArmies.length : Math.max(2, Math.round((target.militaryPower || 45) / 18));
  const agency = getAgencyProfile(target);
  const rel = campaign.relations[targetCountryId];

  const estDebt = Math.round(target.gdp * 0.28);
  const estInflation = target.stability < 55 ? '18.4%' : target.stability < 70 ? '7.2%' : '3.1%';
  const topDeployments =
    targetArmies.length > 0
      ? targetArmies
          .slice(0, 3)
          .map((a) => {
            const pName = campaign.cities[a.provinceId]?.name ?? a.provinceId;
            return `${a.name} (${pName})`;
          })
          .join(' · ')
      : `${targetCities[0]?.name ?? target.name} Merkez & Sınır Garnizonları`;

  const facilitiesCount = targetCities.reduce((sum, c) => sum + (c.buildings?.length ?? 0), 0);

  return [
    {
      threshold: 25,
      title: 'Ekonomik & Mali İstihbarat',
      classification: 'GİZLİ — DÜZEY I',
      unlocked: infiltration >= 25,
      items: [
        { label: 'Gerçek Hazine Rezervi', value: `${target.treasury.toLocaleString('tr-TR')} Altın`, tone: 'warn' },
        { label: 'GSYİH / Dış Borç', value: `$${target.gdp}B / $${estDebt}B`, tone: 'neutral' },
        { label: 'Tahmini Enflasyon & Vergi', value: `${estInflation} · İstikrar %${target.stability}`, tone: 'neutral' },
      ],
    },
    {
      threshold: 50,
      title: 'Askeri Güç, Birlik Konumları & Radar',
      classification: 'ÇOK GİZLİ — DÜZEY II',
      unlocked: infiltration >= 50,
      items: [
        {
          label: 'Aktif Ordu & Personel',
          value: `${estCorpsCount} Cephe Ordusu · ~${totalPersonnel.toLocaleString('tr-TR')} Asker`,
          tone: 'critical',
        },
        { label: 'Konuşlanma & Savaş Planı', value: topDeployments, tone: 'neutral' },
        {
          label: 'Kritik Tesisler & Harita Görüşü',
          value: `${facilitiesCount} Tesis Tespit Edildi · Savaş Sisi Kaldırıldı`,
          tone: 'good',
        },
      ],
    },
    {
      threshold: 75,
      title: 'Gizli Anlaşmalar & Savunma Projeleri',
      classification: 'ÖZEL ERİŞİM — DÜZEY III',
      unlocked: infiltration >= 75,
      items: [
        {
          label: 'Karşı Teşkilat & Şefi',
          value: `${agency.agencyShort} — ${agency.chiefName} (Ağ %${target.intelNetwork})`,
          tone: 'warn',
        },
        {
          label: 'Gizli Diplomatik & Savunma Hattı',
          value:
            rel?.status === 'war'
              ? 'Acil Mühimmat Tedariği & Savaş Kabinesi Aktif'
              : `${target.name} Balistik/İHA Modernizasyon & Gizli İstihbarat Paylaşım Paktı`,
          tone: 'critical',
        },
        {
          label: 'Kabine Çatlağı',
          value: `Savunma ve Maliye kanatları arasında bütçe gerilimi (Suikast operasyonları açık)`,
          tone: 'good',
        },
      ],
    },
    {
      threshold: 100,
      title: 'Kozmik Oda & Liderin Kişisel Açıkları',
      classification: 'KOZMİK ODA — DÜZEY IV',
      unlocked: infiltration >= 100,
      items: [
        {
          label: 'Lider Kompromat Dosyası',
          value: `${target.leaderName} yakın çevresine ait gizli offshore hesaplar ve kayıt altına alınmış kriz görüşmeleri.`,
          tone: 'critical',
        },
        {
          label: 'Memnuniyetsiz Generaller & Yargı',
          value: `3 üst rütbeli komutan ve 2 yüksek yargı mensubu rejim değişikliğine hazır (Darbe & Lider Suikastı açık!).`,
          tone: 'good',
        },
        {
          label: 'Güvenlik Zaafiyeti',
          value: `Başkent koruma protokolü şifreleri kırıldı — tüm örtülü operasyonlara ek sızma avantajı.`,
          tone: 'warn',
        },
      ],
    },
  ];
}

const FOREIGN_THREAT_CANDIDATES: {
  originId: string;
  codename: string;
  sector: ForeignSpyThreat['targetSector'];
}[] = [
  { originId: 'USA', codename: 'Gölge Kartal', sector: 'Savunma Sanayii' },
  { originId: 'ISR', codename: 'Sina Fısıltısı', sector: 'Enerji Altyapısı' },
  { originId: 'RUS', codename: 'Kuzey Rüzgarı', sector: 'Dışişleri' },
  { originId: 'GBR', codename: 'Thames Hücresi', sector: 'Medya & Siyaset' },
  { originId: 'IRN', codename: 'Doğulu Kurye', sector: 'Genelkurmay' },
  { originId: 'DEU', codename: 'Ren Analisti', sector: 'Savunma Sanayii' },
  { originId: 'FRA', codename: 'Akdeniz Ağı', sector: 'Dışişleri' },
  { originId: 'CHN', codename: 'İpek Siber Birimi', sector: 'Enerji Altyapısı' },
];

export function createInitialIntelligenceState(
  playerCountryId: string,
  countries: Record<string, CountryData>
): IntelligenceAgencyState {
  const networks: Record<string, TargetIntelNetwork> = {};

  // Seed 2 realistic starter regional networks so graduated dossiers are immediately discoverable
  const starterTargets =
    playerCountryId === 'TUR'
      ? [
          { id: 'GRC', level: 28, agents: 1 },
          { id: 'IRN', level: 16, agents: 1 },
        ]
      : Object.keys(countries)
          .filter((id) => id !== playerCountryId)
          .slice(0, 2)
          .map((id, idx) => ({ id, level: idx === 0 ? 26 : 14, agents: 1 }));

  for (const st of starterTargets) {
    if (countries[st.id]) {
      networks[st.id] = {
        countryId: st.id,
        infiltration: st.level,
        assignedAgents: st.agents,
        activeMediaCampaign: false,
        doubleAgentBonus: 0,
      };
    }
  }

  // Seed 3 authentic foreign spy threats operating inside player's homeland (1 already detected for immediate Counterintel action!)
  const foreignThreats: ForeignSpyThreat[] = FOREIGN_THREAT_CANDIDATES.filter(
    (c) => c.originId !== playerCountryId
  )
    .slice(0, 3)
    .map((c, idx) => {
      const prof = getAgencyProfile(c.originId);
      return {
        id: `threat-${c.originId.toLowerCase()}-${idx + 1}`,
        originCountryId: c.originId,
        agencyShort: prof.agencyShort,
        agencyFull: prof.agencyFull,
        codename: c.codename,
        targetSector: c.sector,
        infiltrationProgress: idx === 0 ? 44 : idx === 1 ? 28 : 18,
        detected: idx === 0, // First threat is already spotted by counterintel radar
        status: 'active',
        discoveredTurn: idx === 0 ? 1 : undefined,
      };
    });

  return {
    directorates: {
      cyber: { id: 'cyber', level: 2, budget: 60 },
      foreign_ops: { id: 'foreign_ops', level: 2, budget: 60 },
      counterintel: { id: 'counterintel', level: 2, budget: 65 },
      field_agents: { id: 'field_agents', level: 2, budget: 60 },
    },
    networks,
    proxyParties: {},
    foreignThreats,
    scandals: [],
    counterSweepCooldownTurn: 0,
  };
}
