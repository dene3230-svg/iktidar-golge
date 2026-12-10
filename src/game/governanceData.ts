import type { CountryData } from '../types/game';
import { generateUniversalGovernanceProfile, MAJOR_DEEP_PROFILES } from './countryDataGenerator';

export type PartyRole = 'ruling' | 'alliance' | 'main-opposition' | 'opposition' | 'other';

export interface PoliticalPartyData {
  id: string;
  name: string;
  shortName: string;
  color: string;
  seats: number;
  leader: string;
  role: PartyRole;
  roleLabel: string;
  logoUrl?: string;
  wikiTitle?: string;
  detailNote?: string;
}

export interface MinisterFocusPolicy {
  id: string;
  label: string;
  effect: string;
}

export interface MinisterCandidate {
  id: string;
  name: string;
  background: string;
  bonusText: string;
  portraitUrl?: string;
  wikiTitle?: string;
}

export interface MinisterEffect {
  label: string;
  kind: 'positive' | 'negative';
}

export interface CabinetMinisterData {
  id: string;
  ministry: string;
  shortMinistry: string;
  name: string;
  bonusText: string;
  effects: MinisterEffect[];
  summary: string;
  category: 'executive' | 'foreign' | 'economy' | 'defense' | 'interior' | 'justice' | 'industry' | 'social';
  portraitUrl?: string;
  wikiTitle?: string;
  activeFocusId: string;
  focusPolicies: MinisterFocusPolicy[];
  candidates: MinisterCandidate[];
  vacant?: boolean;
}

export interface ConstitutionalOverview {
  officialName: string;
  governmentType: string;
  rulingIdeology: string;
  capitalAndAdmin: string;
  electoralSystem: string;
  nextElection: string;
  publicSupportPct: number;
  bureaucracyEfficiencyPct: number;
}

export interface ParliamentOverview {
  name: string;
  shortName: string;
  totalSeats: number;
  simpleMajority: number;
  constitutionalMajority: number;
  vacantSeats: number;
  parties: PoliticalPartyData[];
}

export interface GovernanceProfile {
  countryId: string;
  constitutional: ConstitutionalOverview;
  parliament: ParliamentOverview;
  cabinet: CabinetMinisterData[];
}

export interface HemicycleDot {
  x: number;
  y: number;
  color: string;
  partyId: string;
  partyName: string;
  isVacant: boolean;
}

const DEFAULT_FOCUS_POLICIES: Record<CabinetMinisterData['category'], MinisterFocusPolicy[]> = {
  executive: [
    { id: 'coord', label: 'Stratejik Koordinasyon', effect: 'Bürokrasi & Ekonomi +%5' },
    { id: 'reform', label: 'İdari Reform Programı', effect: 'Politik Puan +%8' },
    { id: 'crisis', label: 'Kriz Yönetimi Masası', effect: 'İstikrar +%6' },
  ],
  foreign: [
    { id: 'multi', label: 'Çok Boyutlu Diplomasi', effect: 'Diplomasi & İstihbarat +%10' },
    { id: 'regional', label: 'Bölgesel Arabuluculuk', effect: 'İlişki Kazanımı +%12' },
    { id: 'trade_dip', label: 'Ekonomik Diplomasi', effect: 'Ticaret Anlaşmaları +%9' },
  ],
  economy: [
    { id: 'balance', label: 'Mali Disiplin & Denge', effect: 'Bütçe Dengesi +%8' },
    { id: 'growth', label: 'Üretim & Yatırım Teşviki', effect: 'Sanayi Geliri +%9' },
    { id: 'export', label: 'İhracat Odaklı Büyüme', effect: 'Döviz Rezervi +%10' },
  ],
  defense: [
    { id: 'org', label: 'Ordu Organizasyonu', effect: 'Ordu & Savunma +%10' },
    { id: 'domestic', label: 'Yerli Savunma Sanayii', effect: 'Askeri Üretim +%12' },
    { id: 'border', label: 'Sınır Hattı Tahkimatı', effect: 'Savunma Direnci +%11' },
  ],
  interior: [
    { id: 'security', label: 'İç Güvenlik & İstikrar', effect: 'İstikrar +%8' },
    { id: 'counter', label: 'Asayiş & Saha Denetimi', effect: 'İç Güvenlik +%10' },
    { id: 'disaster', label: 'Afet & Sivil Savunma', effect: 'Toplumsal Direnç +%7' },
  ],
  justice: [
    { id: 'order', label: 'Hukuk & Kamu Düzeni', effect: 'Hukuk & Düzen +%6' },
    { id: 'judiciary', label: 'Yargı Hızlandırma', effect: 'Bürokrasi +%7' },
    { id: 'compliance', label: 'Kurumsal Denetim', effect: 'Yolsuzlukla Mücadele +%8' },
  ],
  industry: [
    { id: 'rd', label: 'Ar-Ge & Teknoloji Hamlesi', effect: 'Ar-Ge Hızı +%10' },
    { id: 'energy', label: 'Enerji & Altyapı Atılımı', effect: 'Kaynak Üretimi +%11' },
    { id: 'logistics', label: 'Stratejik Lojistik Ağı', effect: 'İnşaat & İkmal +%9' },
  ],
  social: [
    { id: 'welfare', label: 'Toplumsal Refah Paketi', effect: 'Halk Desteği +%6' },
    { id: 'demo', label: 'Nüfus & Sağlık Yatırımı', effect: 'Nüfus Artışı +%6' },
    { id: 'education', label: 'Beşeri Sermaye & Eğitim', effect: 'Araştırma & Verimlilik +%6' },
  ],
};

const TUR_MINISTER_EFFECT_PROFILES: Record<
  string,
  { effects: MinisterEffect[]; summary: string }
> = {
  tur_vp: {
    effects: [
      { label: '+5% Ekonomi Koordinasyonu', kind: 'positive' },
      { label: '-0,6M/g İdari Gider', kind: 'negative' },
    ],
    summary: 'Orta Vadeli Program kapsamında bakanlıklar arası bütçe ve politika eşgüdümünü yürütür.',
  },
  tur_foreign: {
    effects: [
      { label: '+10% Diplomasi & İstihbarat', kind: 'positive' },
      { label: '-0,8M/g Dış Operasyon', kind: 'negative' },
    ],
    summary: 'Çok boyutlu dış politika ve bölgesel arabuluculuk ağıyla diplomatik nüfuzu artırır.',
  },
  tur_treasury: {
    effects: [
      { label: '+8% Vergi & Bütçe Dengesi', kind: 'positive' },
      { label: '-2% Halk Memnuniyeti', kind: 'negative' },
    ],
    summary: 'Sıkı mali disiplin ve dezenflasyon politikasıyla hazine rezervlerini güçlendirir.',
  },
  tur_defense: {
    effects: [
      { label: '+10% Savunma Gücü', kind: 'positive' },
      { label: '-1,5M/g Bütçe Gideri', kind: 'negative' },
    ],
    summary: 'Müşterek harekat hazırlığı ve sınır güvenliği doktriniyle ordu organizasyonunu yükseltir.',
  },
  tur_interior: {
    effects: [
      { label: '+8% İç Güvenlik & İstikrar', kind: 'positive' },
      { label: '-0,9M/g Asayiş Gideri', kind: 'negative' },
    ],
    summary: 'İl yönetimleri ve kolluk eşgüdümüyle kamu düzenini ve iç istikrarı korur.',
  },
  tur_justice: {
    effects: [
      { label: '+6% Hukuk & Kamu Düzeni', kind: 'positive' },
      { label: '-1% Bürokrasi Hızı', kind: 'negative' },
    ],
    summary: 'Yargı süreçlerinin denetimi ve yasal düzenlemelerle kurumsal otoriteyi pekiştirir.',
  },
  tur_industry: {
    effects: [
      { label: '+10% Ar-Ge & Savunma Sanayii', kind: 'positive' },
      { label: '-1,1M/g Teknoloji Fonu', kind: 'negative' },
    ],
    summary: 'Millî Teknoloji Hamlesi ve OSB teşvikleriyle savunma ve ileri sanayi üretimini hızlandırır.',
  },
  tur_energy: {
    effects: [
      { label: '+12% Petrol & Enerji Üretimi', kind: 'positive' },
      { label: '-1,2M/g Altyapı Maliyeti', kind: 'negative' },
    ],
    summary: 'Yerli enerji sahaları, doğal gaz arama ve şebeke yatırımlarıyla enerji arz güvenliğini artırır.',
  },
  tur_environment: {
    effects: [
      { label: '+8% Altyapı & İnşaat Hızı', kind: 'positive' },
      { label: '-1,0M/g Dönüşüm Bütçesi', kind: 'negative' },
    ],
    summary: 'Kentsel dönüşüm ve şehir planlama projeleriyle inşaat kapasitesini büyütür.',
  },
  tur_transport: {
    effects: [
      { label: '+8% Lojistik & İkmal Hızı', kind: 'positive' },
      { label: '-1,1M/g Ulaşım Yatırımı', kind: 'negative' },
    ],
    summary: 'Demiryolu, liman ve haberleşme koridorlarıyla ülke içi ikmal verimliliğini artırır.',
  },
  tur_agriculture: {
    effects: [
      { label: '+8% Gıda & Kereste Üretimi', kind: 'positive' },
      { label: '-0,7M/g Tarım Desteği', kind: 'negative' },
    ],
    summary: 'Planlı tarım, sulama ve ormancılık destekleriyle temel gıda ve kereste arzını güvenceye alır.',
  },
  tur_trade: {
    effects: [
      { label: '+7% İhracat Geliri', kind: 'positive' },
      { label: '-1% İç Piyasa Baskısı', kind: 'negative' },
    ],
    summary: 'Dış ticaret hacmini ve gümrük akışını hızlandırarak döviz girdisini yükseltir.',
  },
  tur_health: {
    effects: [
      { label: '+6% Nüfus Artış Hızı', kind: 'positive' },
      { label: '-1,2M/g Sağlık Harcaması', kind: 'negative' },
    ],
    summary: 'Şehir hastaneleri ve koruyucu sağlık hizmetleriyle demografik dayanıklılığı güçlendirir.',
  },
  tur_education: {
    effects: [
      { label: '+6% Araştırma Puanı', kind: 'positive' },
      { label: '-1,0M/g Eğitim Bütçesi', kind: 'negative' },
    ],
    summary: 'Mesleki ve teknik eğitim yatırımlarıyla nitelikli iş gücü ve araştırma kapasitesini besler.',
  },
  tur_family: {
    effects: [
      { label: '+5% Toplumsal Refah', kind: 'positive' },
      { label: '-0,9M/g Sosyal Yardım', kind: 'negative' },
    ],
    summary: 'Aile destek programları ve sosyal koruma ağıyla toplumsal memnuniyeti dengeler.',
  },
  tur_labor: {
    effects: [
      { label: '+5% Üretim Verimliliği', kind: 'positive' },
      { label: '-0,8M/g SGK Desteği', kind: 'negative' },
    ],
    summary: 'İstihdam teşvikleri ve iş gücü planlamasıyla sanayi ve hizmet verimliliğini artırır.',
  },
  tur_culture: {
    effects: [
      { label: '+6% Turizm & Prestij', kind: 'positive' },
      { label: '-0,5M/g Tanıtım Gideri', kind: 'negative' },
    ],
    summary: 'Kültürel diplomasi ve turizm rotalarıyla döviz geliri ve uluslararası prestij üretir.',
  },
  tur_youth: {
    effects: [
      { label: '+5% İnsan Gücü Kazanımı', kind: 'positive' },
      { label: '-0,6M/g Spor & Yurt Gideri', kind: 'negative' },
    ],
    summary: 'Gençlik yatırımları ve spor organizasyonlarıyla toplumsal dinamizm ve insan kaynağı sağlar.',
  },
};

const CATEGORY_DEFAULT_NEGATIVE: Record<
  CabinetMinisterData['category'],
  { negative: string; summary: string }
> = {
  executive: {
    negative: '-0,7M/g İdari Gider',
    summary: 'Üst düzey devlet koordinasyonu ve yürütme birimlerinin eşgüdümünü yönetir.',
  },
  foreign: {
    negative: '-0,8M/g Diplomatik Bütçe',
    summary: 'Uluslararası temsilcilikler, ittifak görüşmeleri ve dış ilişkileri yürütür.',
  },
  economy: {
    negative: '-2% Halk Memnuniyeti',
    summary: 'Kamu maliyesi, vergi politikası ve bütçe dengesinden sorumludur.',
  },
  defense: {
    negative: '-1,6M/g Savunma Gideri',
    summary: 'Silahlı kuvvetlerin hazırlık düzeyi ve ulusal savunma stratejisini yönetir.',
  },
  interior: {
    negative: '-0,9M/g Güvenlik Gideri',
    summary: 'İç güvenlik, kamu düzeni ve yerel idare koordinasyonunu sağlar.',
  },
  justice: {
    negative: '-1% Bürokrasi Hızı',
    summary: 'Yargı sistemi, hukuki denetim ve yasal düzenlemeleri yürütür.',
  },
  industry: {
    negative: '-1,1M/g Yatırım Maliyeti',
    summary: 'Sanayi, enerji arzı ve stratejik altyapı yatırımlarını koordine eder.',
  },
  social: {
    negative: '-0,8M/g Sosyal Bütçe',
    summary: 'Toplumsal refah, sağlık ve beşeri sermaye programlarını yürütür.',
  },
};

function formatPositiveEffect(bonusText: string): string {
  const match = bonusText.match(/^(.*?)\s*\+?(\d+(?:[.,]\d+)?%)$/);
  if (match) {
    return `+${match[2]} ${match[1].trim()}`;
  }
  return bonusText.startsWith('+') ? bonusText : `+${bonusText}`;
}

function makeTurMinister(
  id: string,
  ministry: string,
  shortMinistry: string,
  name: string,
  bonusText: string,
  category: CabinetMinisterData['category'],
  wikiTitle: string,
  customPolicies: MinisterFocusPolicy[],
  altCandidates: Array<{ id: string; name: string; background: string; bonusText: string }>
): CabinetMinisterData {
  const profile = TUR_MINISTER_EFFECT_PROFILES[id];
  const fallbackMeta = CATEGORY_DEFAULT_NEGATIVE[category];
  return {
    id,
    ministry,
    shortMinistry,
    name,
    bonusText,
    effects: profile?.effects ?? [
      { label: formatPositiveEffect(bonusText), kind: 'positive' },
      { label: fallbackMeta.negative, kind: 'negative' },
    ],
    summary: profile?.summary ?? fallbackMeta.summary,
    category,
    wikiTitle,
    activeFocusId: customPolicies[0].id,
    focusPolicies: customPolicies,
    candidates: [
      {
        id: `${id}_orig`,
        name,
        background: '2026 Mevcut Kabine Üyesi',
        bonusText,
        wikiTitle,
      },
      ...altCandidates,
    ],
  };
}

const TURKEY_2026_PROFILE: GovernanceProfile = {
  countryId: 'TUR',
  constitutional: {
    officialName: 'Türkiye Cumhuriyeti',
    governmentType: 'Cumhurbaşkanlığı Hükümet Sistemi',
    rulingIdeology: 'Muhafazakar Demokrat / Ulusal Kalkınmacı',
    capitalAndAdmin: 'Ankara (81 İl / Eyalet)',
    electoralSystem: '%7 Seçim Barajı',
    nextElection: '2028',
    publicSupportPct: 52.4,
    bureaucracyEfficiencyPct: 74,
  },
  parliament: {
    name: 'Türkiye Büyük Millet Meclisi',
    shortName: 'TBMM',
    totalSeats: 600,
    simpleMajority: 301,
    constitutionalMajority: 360,
    vacantSeats: 8,
    parties: [
      {
        id: 'akp',
        name: 'AK Parti',
        shortName: 'AKP',
        color: '#F59E0B',
        seats: 281,
        leader: 'Recep Tayyip Erdoğan',
        role: 'ruling',
        roleLabel: 'İktidar',
        logoUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Ak_Parti_Logo.svg/240px-Ak_Parti_Logo.svg.png',
        wikiTitle: 'Justice and Development Party (Turkey)',
      },
      {
        id: 'mhp',
        name: 'MHP',
        shortName: 'MHP',
        color: '#DC2626',
        seats: 46,
        leader: 'Devlet Bahçeli',
        role: 'alliance',
        roleLabel: 'Cumhur İttifakı',
        logoUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/MHP_logo_Turkey.svg/240px-MHP_logo_Turkey.svg.png',
        wikiTitle: 'Nationalist Movement Party',
      },
      {
        id: 'yeni',
        name: 'YENİ Parti',
        shortName: 'YENİ',
        color: '#EF4444',
        seats: 90,
        leader: 'Ana Muhalefet Grubu',
        role: 'main-opposition',
        roleLabel: 'Ana Muhalefet',
      },
      {
        id: 'dem',
        name: 'DEM Parti',
        shortName: 'DEM',
        color: '#8B5CF6',
        seats: 56,
        leader: 'T. Hatimoğulları & T. Bakırhan',
        role: 'opposition',
        roleLabel: 'Muhalefet',
        logoUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/DEM_Parti_logo.svg/240px-DEM_Parti_logo.svg.png',
        wikiTitle: 'Peoples\' Equality and Democracy Party',
      },
      {
        id: 'chp',
        name: 'CHP',
        shortName: 'CHP',
        color: '#E11D48',
        seats: 43,
        leader: 'Özgür Özel',
        role: 'opposition',
        roleLabel: 'Muhalefet',
        logoUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Republican_People%27s_Party_%28Turkey%29_logo.svg/240px-Republican_People%27s_Party_%28Turkey%29_logo.svg.png',
        wikiTitle: 'Republican People\'s Party',
      },
      {
        id: 'iyi',
        name: 'İYİ Parti',
        shortName: 'İYİ',
        color: '#0EA5E9',
        seats: 26,
        leader: 'Müsavat Dervişoğlu',
        role: 'opposition',
        roleLabel: 'Muhalefet',
        logoUrl:
          'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/%C4%B0Y%C4%B0_Parti_logo.svg/240px-%C4%B0Y%C4%B0_Parti_logo.svg.png',
        wikiTitle: 'Good Party',
      },
      {
        id: 'yeniyol',
        name: 'Yeni Yol Partisi',
        shortName: 'YYP',
        color: '#14B8A6',
        seats: 20,
        leader: 'Yeni Yol Meclis Grubu',
        role: 'opposition',
        roleLabel: 'Muhalefet',
      },
      {
        id: 'other',
        name: 'Diğer Partiler & Bağımsızlar',
        shortName: 'DİĞER',
        color: '#64748B',
        seats: 30,
        leader: 'Çoklu Parti & Bağımsızlar',
        role: 'other',
        roleLabel: 'Diğer & Bağımsız',
        detailNote: 'HÜDA PAR, YRP, TİP, DBP, EMEP, SP, DSP, DP ve Bağımsızlar (+ 8 Boş Sandalye)',
      },
    ],
  },
  cabinet: [
    makeTurMinister(
      'tur_vp',
      'Cumhurbaşkanı Yardımcısı',
      'CB Yardımcısı',
      'Cevdet Yılmaz',
      'Ekonomi & Koordinasyon +5%',
      'executive',
      'Cevdet Yılmaz',
      [
        { id: 'ovp', label: 'Orta Vadeli Program', effect: 'Ekonomi & Koordinasyon +5%' },
        { id: 'state_coord', label: 'Bakanlıklar Arası Uyum', effect: 'Bürokrasi Verimliliği +6%' },
        { id: 'invest_board', label: 'Yatırım Ortamı Reformu', effect: 'Sivil Fabrika Hızı +5%' },
      ],
      [
        {
          id: 'tur_vp_alt1',
          name: 'Fuat Oktay',
          background: 'Eski Cumhurbaşkanı Yardımcısı',
          bonusText: 'Kriz Koordinasyonu & İstikrar +6%',
        },
        {
          id: 'tur_vp_alt2',
          name: 'Numan Kurtulmuş',
          background: 'Devlet & Parlamento Deneyimi',
          bonusText: 'Politik Puan & Uzlaşı +7%',
        },
      ]
    ),
    makeTurMinister(
      'tur_foreign',
      'Dışişleri Bakanı',
      'Dışişleri',
      'Hakan Fidan',
      'Diplomasi & İstihbarat +10%',
      'foreign',
      'Hakan Fidan',
      [
        { id: 'strat_dip', label: 'Stratejik Diplomasi', effect: 'Diplomasi & İstihbarat +10%' },
        { id: 'regional_axis', label: 'Bölgesel İttifak Ağı', effect: 'Müttefik İlişkileri +12%' },
        { id: 'shadow_back', label: 'Arka Kanal Müzakere', effect: 'İstihbarat Etkinliği +11%' },
      ],
      [
        {
          id: 'tur_for_alt1',
          name: 'İbrahim Kalın',
          background: 'Güvenlik & Dış Politika',
          bonusText: 'İstihbarat & Diplomasi +9%',
        },
        {
          id: 'tur_for_alt2',
          name: 'Nuh Yılmaz',
          background: 'Kıdemli Diplomat / Bakan Yardımcısı',
          bonusText: 'Bölgesel Diplomasi +7%',
        },
      ]
    ),
    makeTurMinister(
      'tur_treasury',
      'Hazine ve Maliye Bakanı',
      'Hazine & Maliye',
      'Mehmet Şimşek',
      'Bütçe Dengesi & Enflasyon Kontrolü +8%',
      'economy',
      'Mehmet Şimşek',
      [
        { id: 'disinflation', label: 'Dezenflasyon Programı', effect: 'Bütçe Dengesi +8%' },
        { id: 'reserve_build', label: 'Döviz Rezervi Güçlendirme', effect: 'Hazine Geliri +9%' },
        { id: 'fiscal_rule', label: 'Kamuda Tasarruf & Disiplin', effect: 'Gider Azaltımı +7%' },
      ],
      [
        {
          id: 'tur_tr_alt1',
          name: 'Fatih Karahan',
          background: 'Merkez Bankası & Para Politikası',
          bonusText: 'Fiyat İstikrarı & Kredi Notu +7%',
        },
        {
          id: 'tur_tr_alt2',
          name: 'Lütfi Elvan',
          background: 'Kalkınma & Bütçe Teknokratı',
          bonusText: 'Yatırım & Vergi Geliri +6%',
        },
      ]
    ),
    makeTurMinister(
      'tur_defense',
      'Millî Savunma Bakanı',
      'Millî Savunma',
      'Yaşar Güler',
      'Ordu Organizasyonu & Savunma +10%',
      'defense',
      'Yaşar Güler',
      [
        { id: 'org_def', label: 'Müşterek Harekat Doktrini', effect: 'Ordu Organizasyonu +10%' },
        { id: 'border_lock', label: 'Sınır Ötesi Güvenlik Hattı', effect: 'Savunma Direnci +11%' },
        { id: 'navy_air', label: 'Mavi Vatan & Hava Savunma', effect: 'Donanma & Hava Gücü +9%' },
      ],
      [
        {
          id: 'tur_def_alt1',
          name: 'Metin Gürak',
          background: 'Genelkurmay Komuta Kademesi',
          bonusText: 'Seferberlik & Disiplin +9%',
        },
        {
          id: 'tur_def_alt2',
          name: 'Haluk Görgün',
          background: 'Savunma Sanayii Başkanlığı',
          bonusText: 'Askeri Üretim & İHA Hızı +11%',
        },
      ]
    ),
    makeTurMinister(
      'tur_interior',
      'İçişleri Bakanı',
      'İçişleri',
      'Mustafa Çiftçi',
      'İç Güvenlik & İstikrar +8%',
      'interior',
      'Mustafa Çiftçi',
      [
        { id: 'public_sec', label: 'Kamu Güvenliği & İstikrar', effect: 'İç Güvenlik & İstikrar +8%' },
        { id: 'prov_coord', label: 'Valilikler & Mülki İdare', effect: 'Bürokrasi Kontrolü +7%' },
        { id: 'border_mig', label: 'Sınır & Göç Yönetimi', effect: 'Toplumsal Huzur +8%' },
      ],
      [
        {
          id: 'tur_int_alt1',
          name: 'Ali Yerlikaya',
          background: 'Eski İçişleri Bakanı / Vali',
          bonusText: 'Asayiş Operasyon Hızı +8%',
        },
        {
          id: 'tur_int_alt2',
          name: 'Münir Karaloğlu',
          background: 'Kıdemli Mülki İdare Amiri',
          bonusText: 'Yerel Yönetim Koordinasyonu +6%',
        },
      ]
    ),
    makeTurMinister(
      'tur_justice',
      'Adalet Bakanı',
      'Adalet',
      'Akın Gürlek',
      'Hukuk & Kamu Düzeni +6%',
      'justice',
      'Akın Gürlek',
      [
        { id: 'law_order', label: 'Kamu Düzeni & Yargı', effect: 'Hukuk & Kamu Düzeni +6%' },
        { id: 'fast_courts', label: 'Yargı Reformu Stratejisi', effect: 'İdari Güven +7%' },
        { id: 'anti_crime', label: 'Organize Suçla Mücadele', effect: 'İstikrar +6%' },
      ],
      [
        {
          id: 'tur_jus_alt1',
          name: 'Yılmaz Tunç',
          background: 'Eski Adalet Bakanı / Hukukçu',
          bonusText: 'Yasama & Mevzuat Uyumu +6%',
        },
        {
          id: 'tur_jus_alt2',
          name: 'Bekir Bozdağ',
          background: 'Anayasa & Yargı Deneyimi',
          bonusText: 'Politik Meşruiyet +5%',
        },
      ]
    ),
    makeTurMinister(
      'tur_industry',
      'Sanayi ve Teknoloji Bakanı',
      'Sanayi & Teknoloji',
      'Mehmet Fatih Kacır',
      'Ar-Ge & Savunma Sanayii Hızı +10%',
      'industry',
      'Mehmet Fatih Kacır',
      [
        { id: 'national_tech', label: 'Millî Teknoloji Hamlesi', effect: 'Ar-Ge & Savunma Sanayii +10%' },
        { id: 'osb_scale', label: 'OSB & Mega Sanayi Bölgeleri', effect: 'Fabrika İnşa Hızı +9%' },
        { id: 'space_ai', label: 'Uzay & Yapay Zeka Programı', effect: 'Teknoloji Puanı +11%' },
      ],
      [
        {
          id: 'tur_ind_alt1',
          name: 'Mustafa Varank',
          background: 'Eski Sanayi Bakanı',
          bonusText: 'Üretim Kapasitesi +8%',
        },
        {
          id: 'tur_ind_alt2',
          name: 'Hasan Mandal',
          background: 'TÜBİTAK & Bilim Politikası',
          bonusText: 'Araştırma Hızı +9%',
        },
      ]
    ),
    makeTurMinister(
      'tur_energy',
      'Enerji ve Tabii Kaynaklar Bakanı',
      'Enerji & Tabii Kaynak',
      'Alparslan Bayraktar',
      'Petrol & Enerji Üretimi +12%',
      'industry',
      'Alparslan Bayraktar',
      [
        { id: 'blacksea_gas', label: 'Karadeniz Gazı & Gabar Petrolü', effect: 'Petrol & Enerji +12%' },
        { id: 'nuclear_grid', label: 'Akkuyu Nükleer & Şebeke', effect: 'Sanayi Enerji Arzı +10%' },
        { id: 'rare_mining', label: 'Nadir Toprak & Maden Hamlesi', effect: 'Nadir Metal Üretimi +11%' },
      ],
      [
        {
          id: 'tur_en_alt1',
          name: 'Fatih Dönmez',
          background: 'Eski Enerji Bakanı',
          bonusText: 'Doğal Gaz Altyapısı +9%',
        },
        {
          id: 'tur_en_alt2',
          name: 'Abdullah Tancan',
          background: 'Enerji Arz Güvenliği',
          bonusText: 'Elektrik Üretim Verimi +8%',
        },
      ]
    ),
    makeTurMinister(
      'tur_environment',
      'Çevre, Şehircilik ve İklim Değişikliği Bakanı',
      'Çevre & Şehircilik',
      'Murat Kurum',
      'Altyapı & İnşaat Hızı +8%',
      'industry',
      'Murat Kurum',
      [
        { id: 'urban_trans', label: 'Kentsel Dönüşüm Seferberliği', effect: 'Altyapı & İnşaat +8%' },
        { id: 'concrete_boom', label: 'Toplu Konut & Beton Ağı', effect: 'Çimento & İnşaat +9%' },
        { id: 'green_cities', label: 'İklim & Sıfır Atık Uyum', effect: 'Toplumsal Memnuniyet +6%' },
      ],
      [
        {
          id: 'tur_env_alt1',
          name: 'Mehmet Özhaseki',
          background: 'Yerel Yönetim & Şehircilik',
          bonusText: 'Belediye Altyapı Hızı +7%',
        },
        {
          id: 'tur_env_alt2',
          name: 'Fatma Varank',
          background: 'Şehir Planlama Teknokratı',
          bonusText: 'İnşaat Maliyeti -%6',
        },
      ]
    ),
    makeTurMinister(
      'tur_transport',
      'Ulaştırma ve Altyapı Bakanı',
      'Ulaştırma & Altyapı',
      'Abdulkadir Uraloğlu',
      'Lojistik & İkmal Hızı +8%',
      'industry',
      'Abdulkadir Uraloğlu',
      [
        { id: 'dev_road', label: 'Kalkınma Yolu & Hızlı Tren', effect: 'Lojistik & İkmal +8%' },
        { id: 'maritime_hub', label: 'Liman & Tersane Modernizasyonu', effect: 'Deniz Ticareti +9%' },
        { id: 'aviation_5g', label: 'Havacılık & 5G Haberleşme', effect: 'Bürokrasi & İletişim +7%' },
      ],
      [
        {
          id: 'tur_trp_alt1',
          name: 'Adil Karaismailoğlu',
          background: 'Ulaştırma Mühendisi',
          bonusText: 'Karayolu & Tünel Hızı +7%',
        },
        {
          id: 'tur_trp_alt2',
          name: 'Enver İskurt',
          background: 'Demiryolu & Lojistik',
          bonusText: 'Askeri İkmal Hattı +8%',
        },
      ]
    ),
    makeTurMinister(
      'tur_agriculture',
      'Tarım ve Orman Bakanı',
      'Tarım & Orman',
      'İbrahim Yumaklı',
      'Gıda & Kereste Üretimi +8%',
      'social',
      'İbrahim Yumaklı',
      [
        { id: 'food_sec', label: 'Planlı Tarım & Gıda Arzı', effect: 'Gıda & Kereste +8%' },
        { id: 'water_dams', label: 'Sulama & Baraj Yatırımları', effect: 'Kırsal İstikrar +7%' },
        { id: 'forest_shield', label: 'Orman Varlığı & Kereste', effect: 'Kereste Üretimi +10%' },
      ],
      [
        {
          id: 'tur_agr_alt1',
          name: 'Vahit Kirişci',
          background: 'Tarım Ekonomisi Uzmanı',
          bonusText: 'Tarımsal İhracat +7%',
        },
        {
          id: 'tur_agr_alt2',
          name: 'Ebubekir Gizligider',
          background: 'Su & Orman Politikası',
          bonusText: 'Kaynak Sürdürülebilirliği +6%',
        },
      ]
    ),
    makeTurMinister(
      'tur_trade',
      'Ticaret Bakanı',
      'Ticaret',
      'Ömer Bolat',
      'İhracat Geliri +7%',
      'economy',
      'Ömer Bolat',
      [
        { id: 'export_push', label: 'Küresel İhracat Hamlesi', effect: 'İhracat Geliri +7%' },
        { id: 'customs_fast', label: 'Gümrük & Lojistik Kolaylığı', effect: 'Ticaret Hacmi +8%' },
        { id: 'market_reg', label: 'İç Piyasa Fiyat Denetimi', effect: 'Halk Desteği +5%' },
      ],
      [
        {
          id: 'tur_trd_alt1',
          name: 'Mehmet Muş',
          background: 'Eski Ticaret Bakanı',
          bonusText: 'Bölgesel İhracat +6%',
        },
        {
          id: 'tur_trd_alt2',
          name: 'Mustafa Tuzcu',
          background: 'Uluslararası Ticaret Müzakeresi',
          bonusText: 'Gümrük Geliri +7%',
        },
      ]
    ),
    makeTurMinister(
      'tur_health',
      'Sağlık Bakanı',
      'Sağlık',
      'Kemal Memişoğlu',
      'Nüfus Artış Hızı +6%',
      'social',
      'Kemal Memişoğlu',
      [
        { id: 'city_hosp', label: 'Şehir Hastaneleri & Halk Sağlığı', effect: 'Nüfus Artış Hızı +6%' },
        { id: 'pharma_local', label: 'Yerli İlaç & Biyoteknoloji', effect: 'Araştırma & Sağlık +7%' },
        { id: 'preventive', label: 'Koruyucu Hekimlik Ağı', effect: 'İnsan Gücü Sağlığı +6%' },
      ],
      [
        {
          id: 'tur_hlth_alt1',
          name: 'Fahrettin Koca',
          background: 'Eski Sağlık Bakanı / Hekim',
          bonusText: 'Salgın & Kriz Hazırlığı +7%',
        },
        {
          id: 'tur_hlth_alt2',
          name: 'Şuayip Birinci',
          background: 'Dijital Sağlık Altyapısı',
          bonusText: 'Sağlık Verimliliği +5%',
        },
      ]
    ),
    makeTurMinister(
      'tur_education',
      'Millî Eğitim Bakanı',
      'Millî Eğitim',
      'Yusuf Tekin',
      'Araştırma Puanı +6%',
      'social',
      'Yusuf Tekin',
      [
        { id: 'curriculum', label: 'Türkiye Yüzyılı Maarif Modeli', effect: 'Araştırma Puanı +6%' },
        { id: 'vocational', label: 'Mesleki & Teknik Liseler', effect: 'Fabrika İşgücü +7%' },
        { id: 'stem_labs', label: 'Bilim & Teknoloji Okulları', effect: 'Teknoloji Hızı +7%' },
      ],
      [
        {
          id: 'tur_edu_alt1',
          name: 'Mahmut Özer',
          background: 'Mesleki Eğitim & Akademi',
          bonusText: 'Sanayi İşgücü Kalitesi +7%',
        },
        {
          id: 'tur_edu_alt2',
          name: 'Celile Eren Ökten',
          background: 'Eğitim Politikaları Uzmanı',
          bonusText: 'Okuryazarlık & Bilim +5%',
        },
      ]
    ),
    makeTurMinister(
      'tur_family',
      'Aile ve Sosyal Hizmetler Bakanı',
      'Aile & Sosyal Hiz.',
      'Mahinur Özdemir Göktaş',
      'Toplumsal Refah +5%',
      'social',
      'Mahinur Özdemir Göktaş',
      [
        { id: 'family_fund', label: 'Aile & Gençlik Destek Fonu', effect: 'Toplumsal Refah +5%' },
        { id: 'birth_incentive', label: 'Nüfus & Aile Teşvik Paketi', effect: 'Nüfus Büyümesi +6%' },
        { id: 'social_shield', label: 'Sosyal Dayanışma Kalkanı', effect: 'İstikrar +5%' },
      ],
      [
        {
          id: 'tur_fam_alt1',
          name: 'Derya Yanık',
          background: 'Eski Aile Bakanı',
          bonusText: 'Sosyal Destek Verimi +5%',
        },
        {
          id: 'tur_fam_alt2',
          name: 'Leman Yenigün',
          background: 'Sosyal Politikalar Uzmanı',
          bonusText: 'Halk Memnuniyeti +5%',
        },
      ]
    ),
    makeTurMinister(
      'tur_labor',
      'Çalışma ve Sosyal Güvenlik Bakanı',
      'Çalışma & SGK',
      'Vedat Işıkhan',
      'Üretim Verimliliği +5%',
      'economy',
      'Vedat Işıkhan',
      [
        { id: 'work_eff', label: 'İstihdam & Üretim Verimliliği', effect: 'Üretim Verimliliği +5%' },
        { id: 'skill_prog', label: 'Nitelikli İşgücü Dönüşümü', effect: 'Sanayi Çıktısı +6%' },
        { id: 'sgk_balance', label: 'Sosyal Güvenlik Dengesi', effect: 'Bütçe Tasarrufu +5%' },
      ],
      [
        {
          id: 'tur_lab_alt1',
          name: 'Vedat Bilgin',
          background: 'Çalışma Ekonomisi Profesörü',
          bonusText: 'İş Barışı & İstikrar +6%',
        },
        {
          id: 'tur_lab_alt2',
          name: 'Faruk Özçelik',
          background: 'Sosyal Güvenlik Bürokrati',
          bonusText: 'İdari Verimlilik +5%',
        },
      ]
    ),
    makeTurMinister(
      'tur_culture',
      'Kültür ve Turizm Bakanı',
      'Kültür & Turizm',
      'Mehmet Nuri Ersoy',
      'Turizm Geliri & Prestij +6%',
      'social',
      'Mehmet Nuri Ersoy',
      [
        { id: 'tourism_65', label: 'Küresel Turizm & Döviz Hedefi', effect: 'Turizm Geliri & Prestij +6%' },
        { id: 'cultural_soft', label: 'Kültürel Diplomasi & Miras', effect: 'Yumuşak Güç +7%' },
        { id: 'fest_routes', label: 'Kültür Yolu Festivalleri', effect: 'İç Piyasa Canlılığı +5%' },
      ],
      [
        {
          id: 'tur_cul_alt1',
          name: 'Nadir Alpaslan',
          background: 'Turizm Sektör Yöneticisi',
          bonusText: 'Döviz Geliri +6%',
        },
        {
          id: 'tur_cul_alt2',
          name: 'Gökhan Yazgı',
          background: 'Kültür Varlıkları Uzmanı',
          bonusText: 'Ulusal Prestij +6%',
        },
      ]
    ),
    makeTurMinister(
      'tur_youth',
      'Gençlik ve Spor Bakanı',
      'Gençlik & Spor',
      'Osman Aşkın Bak',
      'İnsan Gücü Kazanımı +5%',
      'social',
      'Osman Aşkın Bak',
      [
        { id: 'youth_power', label: 'Gençlik Seferberliği & Spor', effect: 'İnsan Gücü Kazanımı +5%' },
        { id: 'dorm_invest', label: 'Yurt & Kampüs Yatırımları', effect: 'Genç Halk Desteği +6%' },
        { id: 'intl_games', label: 'Uluslararası Organizasyonlar', effect: 'Prestij +5%' },
      ],
      [
        {
          id: 'tur_yth_alt1',
          name: 'Mehmet Muharrem Kasapoğlu',
          background: 'Eski Gençlik ve Spor Bakanı',
          bonusText: 'Spor Altyapısı & Moral +6%',
        },
        {
          id: 'tur_yth_alt2',
          name: 'Hamza Yerlikaya',
          background: 'Olimpiyat Şampiyonu / Spor Yönetimi',
          bonusText: 'İnsan Gücü & Moral +6%',
        },
      ]
    ),
  ],
};

function makeSimpleMinister(
  id: string,
  ministry: string,
  shortMinistry: string,
  name: string,
  bonusText: string,
  category: CabinetMinisterData['category'],
  wikiTitle?: string
): CabinetMinisterData {
  const policies = DEFAULT_FOCUS_POLICIES[category];
  const catMeta = CATEGORY_DEFAULT_NEGATIVE[category];
  return {
    id,
    ministry,
    shortMinistry,
    name,
    bonusText,
    effects: [
      { label: formatPositiveEffect(bonusText), kind: 'positive' },
      { label: catMeta.negative, kind: 'negative' },
    ],
    summary: catMeta.summary,
    category,
    wikiTitle: wikiTitle ?? name,
    activeFocusId: policies[0].id,
    focusPolicies: policies,
    candidates: [
      {
        id: `${id}_orig`,
        name,
        background: '2026 Mevcut Kabine Üyesi',
        bonusText,
        wikiTitle: wikiTitle ?? name,
      },
      {
        id: `${id}_tech`,
        name: `${shortMinistry} Müsteşarı`,
        background: 'Kıdemli Teknokrat',
        bonusText: 'Bürokrasi & Verimlilik +6%',
      },
      {
        id: `${id}_ref`,
        name: `${shortMinistry} Başdanışmanı`,
        background: 'Reformist Aday',
        bonusText: 'İstikrar & Hız +5%',
      },
    ],
  };
}

/** Authentic 2026 governance profiles for major world powers */
const MAJOR_GOVERNANCE_PROFILES: Record<string, GovernanceProfile> = {
  TUR: TURKEY_2026_PROFILE,
  USA: {
    countryId: 'USA',
    constitutional: {
      officialName: 'Amerika Birleşik Devletleri',
      governmentType: 'Federal Başkanlık Cumhuriyeti',
      rulingIdeology: 'Muhafazakâr / Önce Amerika',
      capitalAndAdmin: 'Washington D.C. (50 Eyalet)',
      electoralSystem: 'Seçiciler Kurulu & Dar Bölge',
      nextElection: 'Kasım 2028',
      publicSupportPct: 48.6,
      bureaucracyEfficiencyPct: 82,
    },
    parliament: {
      name: 'ABD Temsilciler Meclisi',
      shortName: 'Kongre',
      totalSeats: 435,
      simpleMajority: 218,
      constitutionalMajority: 290,
      vacantSeats: 2,
      parties: [
        {
          id: 'gop',
          name: 'Cumhuriyetçi Parti',
          shortName: 'GOP',
          color: '#DC2626',
          seats: 220,
          leader: 'Mike Johnson',
          role: 'ruling',
          roleLabel: 'İktidar',
          wikiTitle: 'Republican Party (United States)',
        },
        {
          id: 'dem_us',
          name: 'Demokratik Parti',
          shortName: 'DEM',
          color: '#2563EB',
          seats: 213,
          leader: 'Hakeem Jeffries',
          role: 'main-opposition',
          roleLabel: 'Ana Muhalefet',
          wikiTitle: 'Democratic Party (United States)',
        },
      ],
    },
    cabinet: [
      makeSimpleMinister('us_vp', 'Başkan Yardımcısı', 'Başkan Yrd.', 'JD Vance', 'Koordinasyon & Senato +6%', 'executive', 'JD Vance'),
      makeSimpleMinister('us_state', 'Dışişleri Bakanı', 'Dışişleri', 'Marco Rubio', 'Küresel Diplomasi +10%', 'foreign', 'Marco Rubio'),
      makeSimpleMinister('us_treas', 'Hazine Bakanı', 'Hazine', 'Scott Bessent', 'Finans & Dolar Gücü +10%', 'economy', 'Scott Bessent'),
      makeSimpleMinister('us_def', 'Savunma Bakanı', 'Savunma', 'Pete Hegseth', 'Ordu Hazırlığı +10%', 'defense', 'Pete Hegseth'),
      makeSimpleMinister('us_ag', 'Adalet Bakanı', 'Adalet', 'Pam Bondi', 'Federal Hukuk +6%', 'justice', 'Pam Bondi'),
      makeSimpleMinister('us_dhs', 'İç Güvenlik Bakanı', 'İç Güvenlik', 'Kristi Noem', 'Sınır & İç Güvenlik +8%', 'interior', 'Kristi Noem'),
      makeSimpleMinister('us_com', 'Ticaret Bakanı', 'Ticaret', 'Howard Lutnick', 'Gümrük & Sanayi +8%', 'industry', 'Howard Lutnick'),
      makeSimpleMinister('us_en', 'Enerji Bakanı', 'Enerji', 'Chris Wright', 'Petrol & Enerji Arzı +11%', 'industry', 'Chris Wright'),
    ],
  },
  DEU: {
    countryId: 'DEU',
    constitutional: {
      officialName: 'Almanya Federal Cumhuriyeti',
      governmentType: 'Federal Parlamenter Cumhuriyet',
      rulingIdeology: 'Hristiyan Demokrat / Merkez Koalisyon',
      capitalAndAdmin: 'Berlin (16 Federal Eyalet)',
      electoralSystem: '%5 Barajlı Karma Nispi Sistem',
      nextElection: 'Şubat 2029',
      publicSupportPct: 51.2,
      bureaucracyEfficiencyPct: 86,
    },
    parliament: {
      name: 'Federal Meclis (Bundestag)',
      shortName: 'Bundestag',
      totalSeats: 630,
      simpleMajority: 316,
      constitutionalMajority: 420,
      vacantSeats: 0,
      parties: [
        { id: 'cdu', name: 'CDU / CSU', shortName: 'CDU', color: '#334155', seats: 208, leader: 'Friedrich Merz', role: 'ruling', roleLabel: 'İktidar', wikiTitle: 'Christian Democratic Union of Germany' },
        { id: 'spd', name: 'SPD', shortName: 'SPD', color: '#E11D48', seats: 120, leader: 'Lars Klingbeil', role: 'alliance', roleLabel: 'Koalisyon Ortağı', wikiTitle: 'Social Democratic Party of Germany' },
        { id: 'afd', name: 'AfD', shortName: 'AfD', color: '#0284C7', seats: 152, leader: 'Alice Weidel', role: 'main-opposition', roleLabel: 'Ana Muhalefet', wikiTitle: 'Alternative for Germany' },
        { id: 'grune', name: 'Yeşiller', shortName: 'GRÜNE', color: '#16A34A', seats: 85, leader: 'Franziska Brantner', role: 'opposition', roleLabel: 'Muhalefet', wikiTitle: 'Alliance 90/The Greens' },
        { id: 'linke', name: 'Die Linke & Diğer', shortName: 'LINKE', color: '#9333EA', seats: 65, leader: 'Ines Schwerdtner', role: 'opposition', roleLabel: 'Muhalefet', wikiTitle: 'The Left (Germany)' },
      ],
    },
    cabinet: [
      makeSimpleMinister('de_fin', 'Maliye Bakanı & Şansölye Yrd.', 'Maliye', 'Lars Klingbeil', 'AB Mali Dengesi +9%', 'economy', 'Lars Klingbeil'),
      makeSimpleMinister('de_for', 'Dışişleri Bakanı', 'Dışişleri', 'Johann Wadephul', 'Avrupa Diplomasisi +9%', 'foreign', 'Johann Wadephul'),
      makeSimpleMinister('de_def', 'Savunma Bakanı', 'Savunma', 'Boris Pistorius', 'Bundeswehr Modernizasyonu +10%', 'defense', 'Boris Pistorius'),
      makeSimpleMinister('de_int', 'İçişleri Bakanı', 'İçişleri', 'Alexander Dobrindt', 'Federal Güvenlik +8%', 'interior', 'Alexander Dobrindt'),
      makeSimpleMinister('de_eco', 'Ekonomi ve Enerji Bakanı', 'Ekonomi', 'Katherina Reiche', 'Ağır Sanayi & Enerji +9%', 'industry', 'Katherina Reiche'),
      makeSimpleMinister('de_jus', 'Adalet Bakanı', 'Adalet', 'Stefanie Hubig', 'Hukuk Devleti +6%', 'justice', 'Stefanie Hubig'),
    ],
  },
  GBR: {
    countryId: 'GBR',
    constitutional: {
      officialName: 'Büyük Britanya ve Kuzey İrlanda Birleşik Krallığı',
      governmentType: 'Parlamenter Monarşi',
      rulingIdeology: 'Merkez Sol / İşçi Partisi',
      capitalAndAdmin: 'Londra (4 Kurucu Ülke)',
      electoralSystem: 'Tek Turlu Dar Bölge (FPTP)',
      nextElection: 'Temmuz 2029',
      publicSupportPct: 46.8,
      bureaucracyEfficiencyPct: 83,
    },
    parliament: {
      name: 'Avam Kamarası',
      shortName: 'Westminster',
      totalSeats: 650,
      simpleMajority: 326,
      constitutionalMajority: 433,
      vacantSeats: 0,
      parties: [
        { id: 'lab', name: 'İşçi Partisi (Labour)', shortName: 'LAB', color: '#DC2626', seats: 404, leader: 'Keir Starmer', role: 'ruling', roleLabel: 'İktidar', wikiTitle: 'Labour Party (UK)' },
        { id: 'con', name: 'Muhafazakâr Parti', shortName: 'CON', color: '#2563EB', seats: 121, leader: 'Kemi Badenoch', role: 'main-opposition', roleLabel: 'Ana Muhalefet', wikiTitle: 'Conservative Party (UK)' },
        { id: 'ld', name: 'Liberal Demokratlar', shortName: 'LD', color: '#F59E0B', seats: 72, leader: 'Ed Davey', role: 'opposition', roleLabel: 'Muhalefet', wikiTitle: 'Liberal Democrats (UK)' },
        { id: 'uk_oth', name: 'SNP, Reform UK & Diğer', shortName: 'DİĞER', color: '#14B8A6', seats: 53, leader: 'Bölgesel Gruplar', role: 'other', roleLabel: 'Diğer' },
      ],
    },
    cabinet: [
      makeSimpleMinister('gb_chan', 'Maliye Bakanı (Chancellor)', 'Maliye', 'Rachel Reeves', 'Londra Finans Dengesi +9%', 'economy', 'Rachel Reeves'),
      makeSimpleMinister('gb_for', 'Dışişleri Bakanı', 'Dışişleri', 'David Lammy', 'Commonwealth Diplomasisi +9%', 'foreign', 'David Lammy'),
      makeSimpleMinister('gb_def', 'Savunma Bakanı', 'Savunma', 'John Healey', 'Kraliyet Donanması & NATO +9%', 'defense', 'John Healey'),
      makeSimpleMinister('gb_home', 'İçişleri Bakanı', 'İçişleri', 'Yvette Cooper', 'İç Güvenlik +8%', 'interior', 'Yvette Cooper'),
      makeSimpleMinister('gb_en', 'Enerji Güvenliği Bakanı', 'Enerji', 'Ed Miliband', 'Temiz Enerji & Şebeke +8%', 'industry', 'Ed Miliband'),
      makeSimpleMinister('gb_jus', 'Adalet Bakanı', 'Adalet', 'Shabana Mahmood', 'Hukuk & Kamu Düzeni +6%', 'justice', 'Shabana Mahmood'),
    ],
  },
  FRA: {
    countryId: 'FRA',
    constitutional: {
      officialName: 'Fransa Cumhuriyeti',
      governmentType: 'Yarı Başkanlık Cumhuriyeti',
      rulingIdeology: 'Merkez Liberal / Avrupa Özerkliği',
      capitalAndAdmin: 'Paris (18 İdari Bölge)',
      electoralSystem: 'İki Turlu Çoğunluk Sistemi',
      nextElection: 'Nisan 2027',
      publicSupportPct: 41.5,
      bureaucracyEfficiencyPct: 79,
    },
    parliament: {
      name: 'Fransa Ulusal Meclisi',
      shortName: 'Assemblée',
      totalSeats: 577,
      simpleMajority: 289,
      constitutionalMajority: 347,
      vacantSeats: 0,
      parties: [
        { id: 'ens', name: 'Ensemble (Merkez)', shortName: 'ENS', color: '#F59E0B', seats: 166, leader: 'Gabriel Attal', role: 'ruling', roleLabel: 'İktidar Bloku' },
        { id: 'lr', name: 'Cumhuriyetçiler (LR)', shortName: 'LR', color: '#0284C7', seats: 47, leader: 'Bruno Retailleau', role: 'alliance', roleLabel: 'Hükûmet Desteği' },
        { id: 'nfp', name: 'Yeni Halk Cephesi', shortName: 'NFP', color: '#E11D48', seats: 193, leader: 'Sol İttifak', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
        { id: 'rn', name: 'Ulusal Birlik (RN)', shortName: 'RN', color: '#1E3A8A', seats: 142, leader: 'Marine Le Pen', role: 'opposition', roleLabel: 'Muhalefet' },
        { id: 'fr_oth', name: 'Bağımsız & Diğer', shortName: 'DİĞER', color: '#64748B', seats: 29, leader: 'Bağımsızlar', role: 'other', roleLabel: 'Diğer' },
      ],
    },
    cabinet: [
      makeSimpleMinister('fr_pm', 'Başbakan', 'Başbakan', 'François Bayrou', 'Koalisyon Koordinasyonu +6%', 'executive', 'François Bayrou'),
      makeSimpleMinister('fr_for', 'Dışişleri Bakanı', 'Dışişleri', 'Jean-Noël Barrot', 'Akdeniz & AB Diplomasisi +9%', 'foreign', 'Jean-Noël Barrot'),
      makeSimpleMinister('fr_def', 'Silahlı Kuvvetler Bakanı', 'Savunma', 'Sébastien Lecornu', 'Nükleer & Savunma Sanayii +10%', 'defense', 'Sébastien Lecornu'),
      makeSimpleMinister('fr_eco', 'Ekonomi ve Maliye Bakanı', 'Ekonomi', 'Éric Lombard', 'Mali Denge +8%', 'economy', 'Éric Lombard'),
      makeSimpleMinister('fr_int', 'İçişleri Bakanı', 'İçişleri', 'Bruno Retailleau', 'İç Güvenlik +8%', 'interior', 'Bruno Retailleau'),
      makeSimpleMinister('fr_jus', 'Adalet Bakanı', 'Adalet', 'Gérald Darmanin', 'Kamu Düzeni +6%', 'justice', 'Gérald Darmanin'),
    ],
  },
  RUS: {
    countryId: 'RUS',
    constitutional: {
      officialName: 'Rusya Federasyonu',
      governmentType: 'Merkezi Federal Cumhuriyet',
      rulingIdeology: 'Avrasyacı Devletçilik',
      capitalAndAdmin: 'Moskova (85+ Federal Birim)',
      electoralSystem: '%5 Barajlı Karma Sistem',
      nextElection: 'Mart 2030',
      publicSupportPct: 68.4,
      bureaucracyEfficiencyPct: 71,
    },
    parliament: {
      name: 'Devlet Duması',
      shortName: 'Duma',
      totalSeats: 450,
      simpleMajority: 226,
      constitutionalMajority: 300,
      vacantSeats: 0,
      parties: [
        { id: 'er', name: 'Birleşik Rusya', shortName: 'ER', color: '#2563EB', seats: 324, leader: 'Dmitri Medvedev', role: 'ruling', roleLabel: 'İktidar' },
        { id: 'kprf', name: 'Komünist Parti (KPRF)', shortName: 'KPRF', color: '#DC2626', seats: 57, leader: 'Gennadi Züganov', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
        { id: 'sr', name: 'Adil Rusya', shortName: 'SR', color: '#F59E0B', seats: 27, leader: 'Sergey Mironov', role: 'alliance', roleLabel: 'Destekçi' },
        { id: 'ldpr', name: 'LDPR & Yeni Halk', shortName: 'LDPR', color: '#0EA5E9', seats: 42, leader: 'Leonid Slutski', role: 'opposition', roleLabel: 'Muhalefet' },
      ],
    },
    cabinet: [
      makeSimpleMinister('ru_pm', 'Başbakan', 'Başbakan', 'Mihail Mişustin', 'Devlet Koordinasyonu +8%', 'executive', 'Mikhail Mishustin'),
      makeSimpleMinister('ru_for', 'Dışişleri Bakanı', 'Dışişleri', 'Sergey Lavrov', 'Avrasya Diplomasisi +10%', 'foreign', 'Sergey Lavrov'),
      makeSimpleMinister('ru_def', 'Savunma Bakanı', 'Savunma', 'Andrey Belousov', 'Savaş Ekonomisi & Savunma +10%', 'defense', 'Andrey Belousov'),
      makeSimpleMinister('ru_fin', 'Maliye Bakanı', 'Maliye', 'Anton Siluanov', 'Bütçe & Yaptırım Direnci +8%', 'economy', 'Anton Siluanov'),
      makeSimpleMinister('ru_int', 'İçişleri Bakanı', 'İçişleri', 'Vladimir Kolokoltsev', 'İç Güvenlik +8%', 'interior', 'Vladimir Kolokoltsev'),
      makeSimpleMinister('ru_en', 'Enerji Bakanı', 'Enerji', 'Sergey Tsivilev', 'Petrol & Gaz İhracatı +11%', 'industry', 'Sergey Tsivilev'),
    ],
  },
  CHN: {
    countryId: 'CHN',
    constitutional: {
      officialName: 'Çin Halk Cumhuriyeti',
      governmentType: 'Tek Parti Sosyalist Cumhuriyeti',
      rulingIdeology: 'Çin Karakterli Sosyalizm / Tekno-Kalkınma',
      capitalAndAdmin: 'Pekin (23 Eyalet, 5 Özerk Bölge)',
      electoralSystem: 'Ulusal Halk Kongresi Temsili',
      nextElection: 'Mart 2028',
      publicSupportPct: 74.2,
      bureaucracyEfficiencyPct: 88,
    },
    parliament: {
      name: 'Ulusal Halk Kongresi',
      shortName: 'NPC',
      totalSeats: 2977,
      simpleMajority: 1489,
      constitutionalMajority: 1985,
      vacantSeats: 0,
      parties: [
        { id: 'ccp', name: 'Çin Komünist Partisi', shortName: 'ÇKP', color: '#DC2626', seats: 2119, leader: 'Xi Jinping', role: 'ruling', roleLabel: 'İktidar' },
        { id: 'united_front', name: 'Birleşik Cephe & Demokratik Blok', shortName: 'BİRLEŞİK', color: '#F59E0B', seats: 858, leader: 'Danışma Konseyi', role: 'alliance', roleLabel: 'Danışma Bloku' },
      ],
    },
    cabinet: [
      makeSimpleMinister('cn_pm', 'Başbakan', 'Başbakan', 'Li Qiang', 'Sanayi & Ekonomi Koordinasyonu +9%', 'executive', 'Li Qiang'),
      makeSimpleMinister('cn_for', 'Dışişleri Bakanı', 'Dışişleri', 'Wang Yi', 'Kuşak-Yol Diplomasisi +10%', 'foreign', 'Wang Yi'),
      makeSimpleMinister('cn_def', 'Ulusal Savunma Bakanı', 'Savunma', 'Dong Jun', 'Donanma & Ordu Gücü +10%', 'defense', 'Dong Jun'),
      makeSimpleMinister('cn_fin', 'Maliye Bakanı', 'Maliye', 'Lan Foan', 'Devlet Rezerv Yönetimi +9%', 'economy', 'Lan Fo\'an'),
      makeSimpleMinister('cn_sec', 'Devlet Güvenlik Bakanı', 'Güvenlik', 'Chen Yixin', 'İstihbarat & İç Güvenlik +9%', 'interior', 'Chen Yixin'),
      makeSimpleMinister('cn_ind', 'Sanayi ve Bilişim Bakanı', 'Sanayi', 'Jin Zhuanglong', 'Yarı İletken & Ar-Ge +12%', 'industry', 'Jin Zhuanglong'),
    ],
  },
  IRN: {
    countryId: 'IRN',
    constitutional: {
      officialName: 'İran İslam Cumhuriyeti',
      governmentType: 'İslami Cumhuriyet',
      rulingIdeology: 'Bölgesel Direniş / Pragmatik Denge',
      capitalAndAdmin: 'Tahran (31 Eyalet)',
      electoralSystem: 'İki Turlu Doğrudan Seçim',
      nextElection: 'Haziran 2028',
      publicSupportPct: 48.0,
      bureaucracyEfficiencyPct: 64,
    },
    parliament: {
      name: 'İslami Şura Meclisi',
      shortName: 'Meclis',
      totalSeats: 290,
      simpleMajority: 146,
      constitutionalMajority: 194,
      vacantSeats: 0,
      parties: [
        { id: 'ir_princ', name: 'Muhafazakâr / İlke Yanlıları', shortName: 'MUH', color: '#16A34A', seats: 192, leader: 'Muhammed Bakır Kalibaf', role: 'alliance', roleLabel: 'Meclis Çoğunluğu' },
        { id: 'ir_ref', name: 'Reformist & Ilımlı Blok', shortName: 'REF', color: '#0EA5E9', seats: 54, leader: 'Mesud Pezeşkiyan Hattı', role: 'ruling', roleLabel: 'Hükûmet Desteği' },
        { id: 'ir_ind', name: 'Bağımsızlar & Azınlıklar', shortName: 'BAĞ', color: '#64748B', seats: 44, leader: 'Bağımsız Vekiller', role: 'other', roleLabel: 'Bağımsız' },
      ],
    },
    cabinet: [
      makeSimpleMinister('ir_vp', 'Birinci Cumhurbaşkanı Yardımcısı', 'CB Yrd.', 'Muhammed Rıza Arif', 'İdari Koordinasyon +6%', 'executive', 'Mohammad Reza Aref'),
      makeSimpleMinister('ir_for', 'Dışişleri Bakanı', 'Dışişleri', 'Abbas Arakçi', 'Bölgesel & Nükleer Diplomasi +10%', 'foreign', 'Abbas Araghchi'),
      makeSimpleMinister('ir_def', 'Savunma Bakanı', 'Savunma', 'Aziz Nasırzade', 'Füze & Hava Savunma +9%', 'defense', 'Aziz Nasirzadeh'),
      makeSimpleMinister('ir_oil', 'Petrol Bakanı', 'Petrol', 'Muhsin Paknejad', 'Enerji & Petrol Üretimi +11%', 'industry', 'Mohsen Paknejad'),
      makeSimpleMinister('ir_int', 'İçişleri Bakanı', 'İçişleri', 'İskender Mümini', 'İç Güvenlik +7%', 'interior', 'Eskandar Momeni'),
    ],
  },
  ITA: {
    countryId: 'ITA',
    constitutional: {
      officialName: 'İtalya Cumhuriyeti',
      governmentType: 'Parlamenter Cumhuriyet',
      rulingIdeology: 'Ulusal Muhafazakâr / Merkez Sağ',
      capitalAndAdmin: 'Roma (20 Bölge)',
      electoralSystem: '%3 Barajlı Karma Sistem',
      nextElection: 'Eylül 2027',
      publicSupportPct: 54.6,
      bureaucracyEfficiencyPct: 75,
    },
    parliament: {
      name: 'İtalya Temsilciler Meclisi',
      shortName: 'Camera',
      totalSeats: 400,
      simpleMajority: 201,
      constitutionalMajority: 267,
      vacantSeats: 0,
      parties: [
        { id: 'fdi', name: 'İtalya\'nın Kardeşleri (FdI)', shortName: 'FdI', color: '#1D4ED8', seats: 118, leader: 'Giorgia Meloni', role: 'ruling', roleLabel: 'İktidar' },
        { id: 'lega', name: 'Lega & Forza Italia', shortName: 'KOAL', color: '#0EA5E9', seats: 119, leader: 'M. Salvini & A. Tajani', role: 'alliance', roleLabel: 'Koalisyon' },
        { id: 'pd', name: 'Demokratik Parti (PD)', shortName: 'PD', color: '#E11D48', seats: 70, leader: 'Elly Schlein', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
        { id: 'm5s', name: 'Beş Yıldız & Diğer', shortName: 'M5S', color: '#F59E0B', seats: 93, leader: 'Giuseppe Conte', role: 'opposition', roleLabel: 'Muhalefet' },
      ],
    },
    cabinet: [
      makeSimpleMinister('it_for', 'Dışişleri Bakanı & Başbakan Yrd.', 'Dışişleri', 'Antonio Tajani', 'Akdeniz Diplomasisi +9%', 'foreign', 'Antonio Tajani'),
      makeSimpleMinister('it_fin', 'Ekonomi ve Maliye Bakanı', 'Maliye', 'Giancarlo Giorgetti', 'Sanayi & Bütçe +8%', 'economy', 'Giancarlo Giorgetti'),
      makeSimpleMinister('it_def', 'Savunma Bakanı', 'Savunma', 'Guido Crosetto', 'Savunma & Donanma +9%', 'defense', 'Guido Crosetto'),
      makeSimpleMinister('it_int', 'İçişleri Bakanı', 'İçişleri', 'Matteo Piantedosi', 'Kamu Güvenliği +7%', 'interior', 'Matteo Piantedosi'),
      makeSimpleMinister('it_trp', 'Altyapı ve Ulaştırma Bakanı', 'Ulaştırma', 'Matteo Salvini', 'Lojistik & Limanlar +7%', 'industry', 'Matteo Salvini'),
    ],
  },
  GRC: {
    countryId: 'GRC',
    constitutional: {
      officialName: 'Yunanistan Cumhuriyeti',
      governmentType: 'Parlamenter Cumhuriyet',
      rulingIdeology: 'Merkez Sağ / Liberal Muhafazakâr',
      capitalAndAdmin: 'Atina (13 İdari Bölge)',
      electoralSystem: '%3 Barajlı Güçlendirilmiş Nispi',
      nextElection: 'Haziran 2027',
      publicSupportPct: 49.5,
      bureaucracyEfficiencyPct: 72,
    },
    parliament: {
      name: 'Helen Parlamentosu',
      shortName: 'Vouli',
      totalSeats: 300,
      simpleMajority: 151,
      constitutionalMajority: 180,
      vacantSeats: 0,
      parties: [
        { id: 'nd', name: 'Yeni Demokrasi', shortName: 'ND', color: '#2563EB', seats: 156, leader: 'Kiryakos Miçotakis', role: 'ruling', roleLabel: 'İktidar' },
        { id: 'pasok', name: 'PASOK', shortName: 'PASOK', color: '#16A34A', seats: 32, leader: 'Nikos Andrulakis', role: 'main-opposition', roleLabel: 'Ana Muhalefet' },
        { id: 'syriza', name: 'SYRIZA', shortName: 'SYR', color: '#9333EA', seats: 26, leader: 'Sokratis Famellos', role: 'opposition', roleLabel: 'Muhalefet' },
        { id: 'gr_oth', name: 'KKE, Yunan Çözümü & Diğer', shortName: 'DİĞER', color: '#64748B', seats: 86, leader: 'Muhalefet Grupları', role: 'other', roleLabel: 'Diğer' },
      ],
    },
    cabinet: [
      makeSimpleMinister('gr_for', 'Dışişleri Bakanı', 'Dışişleri', 'Yorgos Yerapetritis', 'Ege & AB Diplomasisi +8%', 'foreign', 'Giorgos Gerapetritis'),
      makeSimpleMinister('gr_def', 'Millî Savunma Bakanı', 'Savunma', 'Nikos Dendias', 'Ege Savunması +9%', 'defense', 'Nikos Dendias'),
      makeSimpleMinister('gr_fin', 'Ulusal Ekonomi ve Maliye Bakanı', 'Maliye', 'Kostis Hacidakis', 'Bütçe & Denizcilik +8%', 'economy', 'Kostis Hatzidakis'),
      makeSimpleMinister('gr_int', 'Vatandaşı Koruma Bakanı', 'İç Güvenlik', 'Mihalis Hrisohoidis', 'İç Güvenlik +7%', 'interior', 'Michalis Chrisochoidis'),
    ],
  },
  AZE: {
    countryId: 'AZE',
    constitutional: {
      officialName: 'Azerbaycan Cumhuriyeti',
      governmentType: 'Başkanlık Cumhuriyeti',
      rulingIdeology: 'Ulusal Kalkınmacı / Enerji Güvenliği',
      capitalAndAdmin: 'Bakü (66 Rayon & 1 Özerk Cumhuriyet)',
      electoralSystem: 'Tek Turlu Çoğunluk Sistemi',
      nextElection: 'Şubat 2031',
      publicSupportPct: 76.5,
      bureaucracyEfficiencyPct: 74,
    },
    parliament: {
      name: 'Azerbaycan Millî Meclisi',
      shortName: 'Millî Meclis',
      totalSeats: 125,
      simpleMajority: 63,
      constitutionalMajority: 83,
      vacantSeats: 0,
      parties: [
        { id: 'yap', name: 'Yeni Azerbaycan Partisi', shortName: 'YAP', color: '#0EA5E9', seats: 68, leader: 'İlham Aliyev', role: 'ruling', roleLabel: 'İktidar' },
        { id: 'az_ind', name: 'Bağımsız Milletvekilleri', shortName: 'BAĞ', color: '#14B8A6', seats: 44, leader: 'Bağımsızlar', role: 'alliance', roleLabel: 'Destekçi' },
        { id: 'az_oth', name: 'VHP, BAXCP & Diğer', shortName: 'DİĞER', color: '#64748B', seats: 13, leader: 'Diğer Partiler', role: 'opposition', roleLabel: 'Muhalefet' },
      ],
    },
    cabinet: [
      makeSimpleMinister('az_pm', 'Başbakan', 'Başbakan', 'Ali Asadov', 'Devlet Koordinasyonu +7%', 'executive', 'Ali Asadov'),
      makeSimpleMinister('az_for', 'Dışişleri Bakanı', 'Dışişleri', 'Ceyhun Bayramov', 'Kafkasya Diplomasisi +9%', 'foreign', 'Jeyhun Bayramov'),
      makeSimpleMinister('az_def', 'Savunma Bakanı', 'Savunma', 'Zakir Hasanov', 'Ordu Modernizasyonu +9%', 'defense', 'Zakir Hasanov'),
      makeSimpleMinister('az_eco', 'Ekonomi Bakanı', 'Ekonomi', 'Mikayıl Cabbarov', 'Hazar Enerji & Yatırım +9%', 'economy', 'Mikayil Jabbarov'),
      makeSimpleMinister('az_int', 'İçişleri Bakanı', 'İçişleri', 'Vilayet Eyvazov', 'İç Güvenlik +8%', 'interior', 'Vilayat Eyvazov'),
    ],
  },
};

function buildDynamicGovernanceProfile(country: CountryData): GovernanceProfile {
  const totalSeats =
    country.population >= 150
      ? 500
      : country.population >= 40
        ? 400
        : country.population >= 12
          ? 250
          : 150;
  const simpleMajority = Math.floor(totalSeats / 2) + 1;
  const constitutionalMajority = Math.ceil((totalSeats * 2) / 3);

  const shares =
    country.partyShares && country.partyShares.length > 0
      ? country.partyShares
      : [
          { name: country.rulingParty || 'Ulusal İktidar Partisi', share: 54, color: country.color || '#2563EB' },
          { name: 'Ana Muhalefet Bloku', share: 31, color: '#EF4444' },
          { name: 'Bağımsız & Bölgesel', share: 15, color: '#64748B' },
        ];

  const shareTotal = shares.reduce((acc, s) => acc + Math.max(1, s.share), 0);
  let assigned = 0;
  const parties: PoliticalPartyData[] = shares.map((s, idx) => {
    const isLast = idx === shares.length - 1;
    const seats = isLast
      ? Math.max(1, totalSeats - assigned)
      : Math.max(1, Math.round((s.share / shareTotal) * totalSeats));
    assigned += seats;
    const role: PartyRole =
      idx === 0 ? 'ruling' : idx === 1 ? 'main-opposition' : isLast ? 'other' : 'opposition';
    const roleLabel =
      role === 'ruling'
        ? 'İktidar'
        : role === 'main-opposition'
          ? 'Ana Muhalefet'
          : role === 'other'
            ? 'Diğer & Bağımsız'
            : 'Muhalefet';

    return {
      id: `${country.id.toLowerCase()}_p${idx}`,
      name: s.name,
      shortName: s.name
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 4)
        .toUpperCase(),
      color: s.color,
      seats,
      leader: idx === 0 ? country.leaderName : `${s.name} Grubu`,
      role,
      roleLabel,
    };
  });

  const capitalLabel = country.capitalId
    ? country.capitalId
        .split('_')
        .map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1))
        .join(' ')
    : `${country.name} Başkenti`;

  const bureaucracyEff = Math.max(45, Math.min(94, Math.round((country.bureaucracy ?? 168) / 2.6)));
  const supportPct = Number(Math.max(32, Math.min(84, country.publicSupport ?? 54)).toFixed(1));

  return {
    countryId: country.id,
    constitutional: {
      officialName: country.name.includes('Cumhuriyeti') || country.name.includes('Krallı')
        ? country.name
        : `${country.name} Devleti`,
      governmentType: country.regimeType || 'Cumhuriyet',
      rulingIdeology: country.ideology || 'Ulusal Denge',
      capitalAndAdmin: `${capitalLabel} (${country.region})`,
      electoralSystem: 'Genel Seçim / Ulusal Temsil',
      nextElection: country.nextElectionDate || '2028',
      publicSupportPct: supportPct,
      bureaucracyEfficiencyPct: bureaucracyEff,
    },
    parliament: {
      name: `${country.name} Ulusal Parlamentosu`,
      shortName: 'Parlamento',
      totalSeats,
      simpleMajority,
      constitutionalMajority,
      vacantSeats: 0,
      parties,
    },
    cabinet: [
      makeSimpleMinister(`${country.id}_for`, 'Dışişleri Bakanlığı', 'Dışişleri', `${country.name} Dışişleri Bakanı`, 'Diplomasi & İlişkiler +8%', 'foreign'),
      makeSimpleMinister(`${country.id}_fin`, 'Maliye ve Hazine Bakanlığı', 'Maliye', `${country.name} Maliye Bakanı`, 'Bütçe & Gelir +8%', 'economy'),
      makeSimpleMinister(`${country.id}_def`, 'Savunma Bakanlığı', 'Savunma', `${country.name} Savunma Bakanı`, 'Ordu & Savunma +9%', 'defense'),
      makeSimpleMinister(`${country.id}_int`, 'İçişleri Bakanlığı', 'İçişleri', `${country.name} İçişleri Bakanı`, 'İç Güvenlik & İstikrar +7%', 'interior'),
      makeSimpleMinister(`${country.id}_ind`, 'Sanayi ve Enerji Bakanlığı', 'Sanayi', `${country.name} Sanayi Bakanı`, 'Üretim & Enerji +8%', 'industry'),
      makeSimpleMinister(`${country.id}_jus`, 'Adalet Bakanlığı', 'Adalet', `${country.name} Adalet Bakanı`, 'Hukuk & Kamu Düzeni +6%', 'justice'),
    ],
  };
}

/** Returns complete 2026 Governance, Parliament & Cabinet profile for ANY country */
export function getGovernanceProfile(country: CountryData): GovernanceProfile {
  if (country.id === 'TUR') {
    const turPreset = MAJOR_GOVERNANCE_PROFILES.TUR;
    if (turPreset) {
      return {
        ...turPreset,
        cabinet: turPreset.cabinet.map((m) => ({ ...m })),
      };
    }
  }
  if (MAJOR_DEEP_PROFILES[country.id]) {
    const universal = generateUniversalGovernanceProfile(country);
    const legacy = MAJOR_GOVERNANCE_PROFILES[country.id];
    if (legacy) {
      // Preserve any real Wikipedia minister portraits from legacy preset when category matches
      for (const m of universal.cabinet) {
        const match = legacy.cabinet.find((lm) => lm.category === m.category && lm.portraitUrl);
        if (match?.portraitUrl && !m.portraitUrl) {
          m.portraitUrl = match.portraitUrl;
        }
      }
    }
    return universal;
  }
  const preset = MAJOR_GOVERNANCE_PROFILES[country.id];
  if (preset) {
    return {
      ...preset,
      cabinet: preset.cabinet.map((m) => ({ ...m })),
    };
  }
  return generateUniversalGovernanceProfile(country);
}

/** Computes ruling coalition seat sum (ruling + alliance) */
export function getCoalitionSeatCount(parliament: ParliamentOverview): number {
  return parliament.parties
    .filter((p) => p.role === 'ruling' || p.role === 'alliance')
    .reduce((sum, p) => sum + p.seats, 0);
}

/**
 * Generates crisp semicircular (hemicycle) SVG seat dot coordinates distributed across
 * 5 concentric rows ordered smoothly from left (ruling coalition) to right (opposition & vacant).
 */
export function computeHemicycleDots(
  parliament: ParliamentOverview,
  targetDotCount = 120
): HemicycleDot[] {
  const totalSeats = Math.max(1, parliament.totalSeats);
  const dotTotal = Math.min(totalSeats, targetDotCount);

  // Proportional dot allocation preserving exact seat ratios
  const items: Array<{ partyId: string; partyName: string; color: string; seats: number; isVacant: boolean }> = [
    ...parliament.parties.map((p) => ({
      partyId: p.id,
      partyName: p.name,
      color: p.color,
      seats: p.seats,
      isVacant: false,
    })),
  ];
  if (parliament.vacantSeats > 0) {
    items.push({
      partyId: 'vacant',
      partyName: 'Boş Sandalye',
      color: '#334155',
      seats: parliament.vacantSeats,
      isVacant: true,
    });
  }

  const allocated = items.map((item) => {
    const exact = (item.seats / totalSeats) * dotTotal;
    const base = Math.max(item.seats > 0 ? 1 : 0, Math.floor(exact));
    return { item, count: base, frac: exact - base };
  });

  let currentSum = allocated.reduce((acc, a) => acc + a.count, 0);
  while (currentSum < dotTotal) {
    allocated.sort((a, b) => b.frac - a.frac);
    allocated[0].count += 1;
    allocated[0].frac = -1;
    currentSum += 1;
  }
  while (currentSum > dotTotal) {
    const reducible = allocated.filter((a) => a.count > 1).sort((a, b) => a.frac - b.frac);
    if (reducible.length === 0) break;
    reducible[0].count -= 1;
    currentSum -= 1;
  }

  // Restore original coalition-to-opposition ordering
  const orderMap = new Map(items.map((it, idx) => [it.partyId, idx]));
  allocated.sort((a, b) => (orderMap.get(a.item.partyId) ?? 0) - (orderMap.get(b.item.partyId) ?? 0));

  const flatSlots: Array<{ partyId: string; partyName: string; color: string; isVacant: boolean }> = [];
  for (const a of allocated) {
    for (let i = 0; i < a.count; i++) {
      flatSlots.push({
        partyId: a.item.partyId,
        partyName: a.item.partyName,
        color: a.item.color,
        isVacant: a.item.isVacant,
      });
    }
  }

  // 5 concentric semicircular rows (radii 56..112 in a 260x142 viewBox, centered at x=130, y=130)
  const radii = [56, 70, 84, 98, 112];
  const radiusSum = radii.reduce((s, r) => s + r, 0);
  const rowCounts = radii.map((r) => Math.max(6, Math.round((r / radiusSum) * flatSlots.length)));
  let rowTotal = rowCounts.reduce((s, c) => s + c, 0);
  while (rowTotal < flatSlots.length) {
    rowCounts[rowCounts.length - 1] += 1;
    rowTotal += 1;
  }
  while (rowTotal > flatSlots.length) {
    rowCounts[rowCounts.length - 1] -= 1;
    rowTotal -= 1;
  }

  // Generate raw (angle, rowIdx, x, y) coordinates and sort by angle DESC (left PI -> right 0) so
  // each party forms clean wedge sectors across all rows!
  const cx = 130;
  const cy = 130;
  const coords: Array<{ angle: number; rowIdx: number; x: number; y: number }> = [];
  for (let rowIdx = 0; rowIdx < radii.length; rowIdx++) {
    const r = radii[rowIdx];
    const count = rowCounts[rowIdx];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const angle = Math.PI - t * Math.PI; // PI (left) -> 0 (right)
      coords.push({
        angle,
        rowIdx,
        x: Number((cx + Math.cos(angle) * r).toFixed(2)),
        y: Number((cy - Math.sin(angle) * r).toFixed(2)),
      });
    }
  }

  coords.sort((a, b) => b.angle - a.angle || a.rowIdx - b.rowIdx);

  return coords.slice(0, flatSlots.length).map((pt, i) => ({
    x: pt.x,
    y: pt.y,
    color: flatSlots[i].color,
    partyId: flatSlots[i].partyId,
    partyName: flatSlots[i].partyName,
    isVacant: flatSlots[i].isVacant,
  }));
}
