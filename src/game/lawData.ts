import type { CountryData } from '../types/game';
import { generateUniversalLegalCatalog } from './countryDataGenerator';
import type { MinisterEffect } from './governanceData';
import type { IdeologyBlocId } from './ideologyData';
import type { ModifierPayload } from './ministryData';

export type LawCategoryId =
  | 'migration'
  | 'defense'
  | 'economy'
  | 'digital'
  | 'education_energy';

export interface LawCategoryMeta {
  id: LawCategoryId;
  label: string;
  shortLabel: string;
  statuteRef: string;
}

export const LAW_CATEGORIES: readonly LawCategoryMeta[] = [
  {
    id: 'migration',
    label: 'Göç, Sınır ve Mülteci Politikası',
    shortLabel: 'Göç & Sınır',
    statuteRef: '6458 Sayılı Yabancılar ve Uluslararası Koruma Kanunu',
  },
  {
    id: 'defense',
    label: 'Savunma ve Askerlik Yasaları',
    shortLabel: 'Savunma & Askerlik',
    statuteRef: '7179 Sayılı Askeralma Kanunu',
  },
  {
    id: 'economy',
    label: 'Ekonomi, Vergi ve Çalışma Yasaları',
    shortLabel: 'Ekonomi & Vergi',
    statuteRef: 'Gelir Vergisi, KDV/ÖTV & 4857 Sayılı İş Kanunu',
  },
  {
    id: 'digital',
    label: 'Dijital Alan, Medya ve İç Güvenlik',
    shortLabel: 'Dijital & Medya',
    statuteRef: '5651 Sayılı İnternet & 7418 Dezenformasyon Kanunu',
  },
  {
    id: 'education_energy',
    label: 'Eğitim, Sağlık ve Enerji Yasaları',
    shortLabel: 'Eğitim & Enerji',
    statuteRef: 'Millî Eğitim Temel Kanunu & Enerji/Maden Mevzuatı',
  },
];

export interface ConstitutionalOptionDef {
  id: string;
  name: string;
  summary: string;
  ppCost: number;
  effects: MinisterEffect[];
  modifiers: ModifierPayload;
  /** Optional live overrides to GovernancePanel constitutional overview */
  governmentTypeOverride?: string;
  electoralSystemOverride?: string;
  publicSupportDelta?: number;
  bureaucracyEfficiencyDelta?: number;
  rulingSeatsDelta?: number;
}

export interface ConstitutionalArticleDef {
  id: string;
  articleNumber: string;
  title: string;
  immutable: boolean;
  defaultOptionId: string;
  options: ConstitutionalOptionDef[];
}

export interface LawDef {
  id: string;
  category: LawCategoryId;
  /** If set, this statute is exclusive to the specified ruling ideology/party bloc */
  exclusiveBlocId?: IdeologyBlocId;
  /** Laws sharing an exclusiveGroup automatically replace each other (only 0 or 1 active at a time) */
  exclusiveGroup?: string;
  statuteCode: string;
  name: string;
  description: string;
  defaultActive: boolean;
  ppCost: number;
  repealPpCost: number;
  effects: MinisterEffect[];
  /**
   * Quantitative modifiers applied to EconomyStore while this law is active.
   * Baseline active laws start applied at day 1 (delta=0 relative to initial state);
   * repealing them reverses their modifiers, and enacting/replacing applies the exact net change.
   */
  modifiers: ModifierPayload;
  /** Optional one-time immediate Treasury grant (in $M) when first enacted */
  instantTreasuryBonus?: number;
  publicSupportDelta?: number;
  bureaucracyEfficiencyDelta?: number;
}

export interface CountryLegalCatalog {
  countryId: string;
  constitutionTitle: string;
  constitutionSubtitle: string;
  articles: ConstitutionalArticleDef[];
  /** Section A: General National Laws available to all ruling parties */
  laws: LawDef[];
  /** Section B: Party / Ideology-Exclusive Laws (3 per bloc; unlock only when that bloc governs) */
  exclusiveLaws: LawDef[];
}

/**
 * Authentic 2026 Republic of Türkiye Constitutional Order (1982 Constitution as amended in 2017/2026)
 */
const TUR_CONSTITUTION_ARTICLES: ConstitutionalArticleDef[] = [
  {
    id: 'art_1_3_state_form',
    articleNumber: 'Madde 1–3',
    title: 'Devletin Şekli ve Nitelikleri (Değiştirilemez Hükümler)',
    immutable: true,
    defaultOptionId: 'opt_republic_immutable',
    options: [
      {
        id: 'opt_republic_immutable',
        name: 'Türkiye Cumhuriyeti — Laik, Demokratik ve Sosyal Hukuk Devleti',
        summary:
          'Türkiye Devleti bir Cumhuriyettir; demokratik, laik ve sosyal bir hukuk devletidir. Başkenti Ankara, resmî dili Türkçedir. Madde 4 uyarınca değiştirilemez ve değiştirilmesi teklif edilemez.',
        ppCost: 0,
        effects: [
          { label: '+10% Anayasal Meşruiyet', kind: 'positive' },
          { label: 'Anayasa Madde 4 Koruması', kind: 'positive' },
        ],
        modifiers: {},
      },
    ],
  },
  {
    id: 'art_8_101_gov_system',
    articleNumber: 'Madde 8 & 101',
    title: 'Hükümet Sistemi',
    immutable: false,
    defaultOptionId: 'opt_presidential_current',
    options: [
      {
        id: 'opt_presidential_current',
        name: 'Cumhurbaşkanlığı Hükümet Sistemi',
        summary:
          'Yürütme yetkisi ve görevi Cumhurbaşkanına aittir; halk tarafından 5 yıllığına doğrudan seçilir ve bakanları atar.',
        ppCost: 120,
        effects: [
          { label: '+5% Karar Alma Hızı', kind: 'positive' },
          { label: '-2% Yasama Denetimi', kind: 'negative' },
        ],
        modifiers: {},
        governmentTypeOverride: 'Cumhurbaşkanlığı Hükümet Sistemi',
      },
      {
        id: 'opt_parliamentary_strengthened',
        name: 'Güçlendirilmiş Parlamenter Sisteme Geçiş',
        summary:
          'Yürütmeyi TBMM’ye sorumlu Başbakan ve Bakanlar Kurulu’na devreder; tarafsız Cumhurbaşkanlığı ve güçlü denge-denetleme kurar.',
        ppCost: 170,
        effects: [
          { label: '+8% İstikrar', kind: 'positive' },
          { label: '+0,5/g Politik Puan', kind: 'positive' },
          { label: '+6% Halk Desteği', kind: 'positive' },
          { label: '-6% Bürokrasi Hızı', kind: 'negative' },
        ],
        modifiers: { stabilityDelta: 8, dailyPoliticalPowerFlat: 0.5, civilianSpeedPct: -4 },
        governmentTypeOverride: 'Güçlendirilmiş Parlamenter Sistem',
        publicSupportDelta: 6,
        bureaucracyEfficiencyDelta: -6,
      },
      {
        id: 'opt_semi_presidential',
        name: 'Yarı Başkanlık Modeli',
        summary:
          'Dış politika ve savunmada seçilmiş Cumhurbaşkanı, iç yönetimde Meclis’e karşı sorumlu Başbakan ile çift başlı dengeli yürütme kurar.',
        ppCost: 145,
        effects: [
          { label: '+5% İstikrar', kind: 'positive' },
          { label: '+4% Bürokrasi Verimliliği', kind: 'positive' },
          { label: '-0,2/g Politik Puan', kind: 'negative' },
        ],
        modifiers: { stabilityDelta: 5, dailyPoliticalPowerFlat: -0.2 },
        governmentTypeOverride: 'Yarı Başkanlık Sistemi',
        publicSupportDelta: 3,
        bureaucracyEfficiencyDelta: 4,
      },
      {
        id: 'opt_expanded_presidency',
        name: 'Başkanlık Yetkilerini Genişletme',
        summary:
          'Cumhurbaşkanlığı kararnamesi kapsamını ve merkezi bütçe yetkilerini genişleterek icraat hızını zirveye taşır.',
        ppCost: 155,
        effects: [
          { label: '+10% Bürokrasi & İnşaat Hızı', kind: 'positive' },
          { label: '+0,8/g Politik Puan', kind: 'positive' },
          { label: '-7% İstikrar', kind: 'negative' },
        ],
        modifiers: { civilianSpeedPct: 10, dailyPoliticalPowerFlat: 0.8, stabilityDelta: -7 },
        governmentTypeOverride: 'Genişletilmiş Başkanlık Sistemi',
        publicSupportDelta: -5,
        bureaucracyEfficiencyDelta: 10,
      },
    ],
  },
  {
    id: 'art_67_election',
    articleNumber: 'Madde 67',
    title: 'Seçim Sistemi ve Temsil (Milletvekili Seçimi Kanunu)',
    immutable: false,
    defaultOptionId: 'opt_threshold_7',
    options: [
      {
        id: 'opt_threshold_7',
        name: "%7 Ülke Seçim Barajı ve D'Hondt Sistemi",
        summary:
          '2022 düzenlemesiyle yürürlükte olan %7 ülke barajı ve ittifak içi D’Hondt sandalye dağıtım modeli.',
        ppCost: 120,
        effects: [
          { label: '+4% Temsil-İstikrar Dengesi', kind: 'positive' },
          { label: '-2% Küçük Parti Temsili', kind: 'negative' },
        ],
        modifiers: {},
        electoralSystemOverride: "%7 Baraj · D'Hondt Sistemi",
      },
      {
        id: 'opt_threshold_3',
        name: "Barajı %3'e Düşür (Geniş Temsil Reformu)",
        summary:
          'Mecliste temsilde adaleti güçlendirerek toplumsal gerilimi azaltır; iktidar bloğunun sandalye avantajını daraltır.',
        ppCost: 125,
        effects: [
          { label: '+6% İstikrar', kind: 'positive' },
          { label: '+5% Halk Desteği', kind: 'positive' },
          { label: '-18 İktidar Sandalyesi', kind: 'negative' },
        ],
        modifiers: { stabilityDelta: 6 },
        electoralSystemOverride: '%3 Baraj · Geniş Nispi Temsil',
        publicSupportDelta: 5,
        rulingSeatsDelta: -18,
      },
      {
        id: 'opt_threshold_10',
        name: "Barajı %10'a Çıkar (Yüksek Yönetim İstikrarı)",
        summary:
          'Meclis parçalanmasını önleyip büyük partilere güçlü sandalye çoğunluğu sağlar; demokratik temsil eleştirilerini artırır.',
        ppCost: 135,
        effects: [
          { label: '+24 İktidar Sandalyesi', kind: 'positive' },
          { label: '+0,4/g Politik Puan', kind: 'positive' },
          { label: '-6% İstikrar', kind: 'negative' },
        ],
        modifiers: { dailyPoliticalPowerFlat: 0.4, stabilityDelta: -6 },
        electoralSystemOverride: "%10 Baraj · Güçlü Çoğunluk D'Hondt",
        publicSupportDelta: -4,
        rulingSeatsDelta: 24,
      },
      {
        id: 'opt_single_member_district',
        name: 'Dar Bölge Seçim Sistemine Geç',
        summary:
          '600 seçim çevresinde tek kazanan esasına geçerek güçlü yürütme çoğunluğu ve yerel vekil bağı kurar.',
        ppCost: 145,
        effects: [
          { label: '+18 İktidar Sandalyesi', kind: 'positive' },
          { label: '+5% Bürokrasi Verimliliği', kind: 'positive' },
          { label: '-5% İstikrar & Temsil', kind: 'negative' },
        ],
        modifiers: { stabilityDelta: -5, dailyPoliticalPowerFlat: 0.3 },
        electoralSystemOverride: 'Dar Bölge Çoğunluk Sistemi',
        publicSupportDelta: -4,
        bureaucracyEfficiencyDelta: 5,
        rulingSeatsDelta: 18,
      },
    ],
  },
  {
    id: 'art_138_159_judiciary',
    articleNumber: 'Madde 138 & 159',
    title: 'Yargı Bağımsızlığı ve Yüksek Yargı Yapısı (HSK & AYM)',
    immutable: false,
    defaultOptionId: 'opt_hsk_mixed',
    options: [
      {
        id: 'opt_hsk_mixed',
        name: 'Mevcut Karma Atama Modeli (TBMM + Cumhurbaşkanı)',
        summary:
          'Hâkimler ve Savcılar Kurulu (HSK) ve Anayasa Mahkemesi üyelerinin TBMM ve Cumhurbaşkanı tarafından karma belirlenmesi.',
        ppCost: 120,
        effects: [
          { label: '+3% Kurumsal Süreklilik', kind: 'positive' },
          { label: '-3% Yargı Bağımsızlığı Algısı', kind: 'negative' },
        ],
        modifiers: {},
      },
      {
        id: 'opt_hsk_independent',
        name: 'Tam Bağımsız HSK ve Anayasa Mahkemesi Reformu',
        summary:
          'HSK’yı Hâkimler Kurulu ve Savcılar Kurulu olarak ayırır, atamalarda nitelikli çoğunluk ve yargı özerkliği getirir.',
        ppCost: 155,
        effects: [
          { label: '+8% İstikrar & Hukuk Güvenliği', kind: 'positive' },
          { label: '+8% Bütçe & Yatırım Geliri', kind: 'positive' },
          { label: '+10 AB İlişkileri', kind: 'positive' },
          { label: '-0,3/g Politik Puan', kind: 'negative' },
        ],
        modifiers: { stabilityDelta: 8, treasuryIncomePct: 8, dailyPoliticalPowerFlat: -0.3 },
        publicSupportDelta: 4,
        bureaucracyEfficiencyDelta: 3,
      },
      {
        id: 'opt_judiciary_fast',
        name: 'Yürütme Odaklı Hızlı Yargı Modeli',
        summary:
          'İdari davalar ve kamu yatırımlarındaki yargı süreçlerini hızlandırır; kuvvetler ayrılığı baskısını artırır.',
        ppCost: 135,
        effects: [
          { label: '+10% Bürokrasi & Proje Hızı', kind: 'positive' },
          { label: '+0,6/g Politik Puan', kind: 'positive' },
          { label: '-7% İstikrar', kind: 'negative' },
        ],
        modifiers: { civilianSpeedPct: 8, dailyPoliticalPowerFlat: 0.6, stabilityDelta: -7 },
        publicSupportDelta: -5,
        bureaucracyEfficiencyDelta: 10,
      },
    ],
  },
  {
    id: 'art_12_26_rights',
    articleNumber: 'Madde 12–26',
    title: 'Temel Haklar, Sosyal Devlet ve İfade Özgürlüğü',
    immutable: false,
    defaultOptionId: 'opt_rights_balanced',
    options: [
      {
        id: 'opt_rights_balanced',
        name: 'Anayasal Güvence ve Kamu Düzeni Dengesi',
        summary:
          'Kişi dokunulmazlığı, sosyal devlet hakları ve ifade özgürlüğünü millî güvenlik ile kamu düzeni sınırları içinde dengeler.',
        ppCost: 120,
        effects: [
          { label: '+3% Toplumsal Denge', kind: 'positive' },
          { label: '-2% Dijital Özgürlük', kind: 'negative' },
        ],
        modifiers: {},
      },
      {
        id: 'opt_rights_digital_civil',
        name: 'Genişletilmiş Dijital & Sivil Haklar Paketi',
        summary:
          'Veri mahremiyeti, akademik özgürlük ve dijital ifade güvencesini anayasal koruma altına alarak inovasyonu ve toplumsal güveni büyütür.',
        ppCost: 130,
        effects: [
          { label: '+10% Teknoloji & İnovasyon', kind: 'positive' },
          { label: '+6% İstikrar & Halk Desteği', kind: 'positive' },
          { label: '-4% Karşı İstihbarat Kontrolü', kind: 'negative' },
        ],
        modifiers: { dailyTechPct: 10, stabilityDelta: 6, militaryOutputPct: -2 },
        publicSupportDelta: 6,
      },
      {
        id: 'opt_rights_national_security',
        name: 'Olağanüstü Hal ve Millî Güvenlik Öncelikli Düzen',
        summary:
          'Kriz dönemlerinde idareye geniş güvenlik ve seferberlik yetkisi tanır; askeri hazırlığı yükseltirken sivil istikrarı zorlar.',
        ppCost: 125,
        effects: [
          { label: '+12% Ordu & İç Güvenlik', kind: 'positive' },
          { label: '+6% Bürokrasi Hızı', kind: 'positive' },
          { label: '-8% İstikrar & Sivil Haklar', kind: 'negative' },
        ],
        modifiers: { militaryOutputPct: 12, stabilityDelta: -8 },
        publicSupportDelta: -6,
        bureaucracyEfficiencyDelta: 6,
      },
    ],
  },
];

/**
 * Authentic 2026 Republic of Türkiye Statutes & Bills Catalog (5 Categories, 18 Concrete Laws).
 * Note: Every active default law starts at baseline on day 1; repealing or replacing computes the exact live net change!
 */
const TUR_LAWS: LawDef[] = [
  // 1. Göç, Sınır ve Mülteci Politikası (6458 Sayılı Kanun)
  {
    id: 'law_mig_temp_protection',
    category: 'migration',
    exclusiveGroup: 'migration_policy',
    statuteCode: '6458 Sayılı Kanun · Madde 91',
    name: 'Geçici Koruma Statüsü ve Açık Kapı İnsani Kabul Rejimi',
    description:
      'Mevcut 2026 yürürlükteki statü: Savaş ve kriz mağdurlarına geçici koruma, sağlık ve barınma desteği sağlar.',
    defaultActive: true,
    ppCost: 45,
    repealPpCost: 55,
    effects: [
      { label: '+6% Nüfus & İş Gücü', kind: 'positive' },
      { label: '+6 Uluslararası Prestij', kind: 'positive' },
      { label: '-6% İstikrar', kind: 'negative' },
      { label: '-$15M/gün Bütçe Yükü', kind: 'negative' },
    ],
    modifiers: { manpowerPct: 6, stabilityDelta: -6, dailyTreasuryDeltaFlat: -15 },
    publicSupportDelta: -4,
  },
  {
    id: 'law_mig_strict_return',
    category: 'migration',
    exclusiveGroup: 'migration_policy',
    statuteCode: '6458 Sayılı Kanun · Değişiklik Tasarısı',
    name: 'Sıkı Sınır Kontrolü ve Aşamalı Geri Gönderme Yasası',
    description:
      'Düzensiz geçişlere sıfır tolerans, güvenli bölgelere gönüllü/aşamalı geri dönüş ve bütçe yükünün tamamen kaldırılması.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 45,
    effects: [
      { label: '+10% İstikrar', kind: 'positive' },
      { label: '+$15M/gün Bütçe Tasarrufu', kind: 'positive' },
      { label: '-10 Batı/BM İlişkileri', kind: 'negative' },
    ],
    // Relative to defaultActive (-6 stability, -15 treasury, +6 manpower) -> absolute values produce exact +10 stability, +15 treasury net shift!
    modifiers: { stabilityDelta: 4, dailyTreasuryDeltaFlat: 0, manpowerPct: 0 },
    publicSupportDelta: 5,
  },
  {
    id: 'law_mig_skilled_talent',
    category: 'migration',
    exclusiveGroup: 'migration_policy',
    statuteCode: '6735 & 6458 Sayılı Kanun · Turkuaz Kart',
    name: 'Nitelikli İş Gücü ve Yatırımcı Vatandaşlık / Çalışma İzni Yasası',
    description:
      'Yalnızca yüksek teknoloji mühendisleri, bilim insanları ve stratejik yatırımcılara hızlı oturum ve çalışma izni tanır.',
    defaultActive: false,
    ppCost: 55,
    repealPpCost: 40,
    effects: [
      { label: '+10% Teknoloji & Ticaret Geliri', kind: 'positive' },
      { label: '+4% İstikrar', kind: 'positive' },
    ],
    modifiers: { dailyTechPct: 10, treasuryIncomePct: 10, stabilityDelta: -2, dailyTreasuryDeltaFlat: -15, manpowerPct: 6 },
    publicSupportDelta: 2,
  },
  {
    id: 'law_mig_zero_asylum',
    category: 'migration',
    exclusiveGroup: 'migration_policy',
    statuteCode: 'Sınır Güvenliği Olağanüstü Kanunu',
    name: 'Tam Sınır Kapatma ve Sıfır Mülteci Kabulü Kanunu',
    description:
      'Tüm kara sınırlarında fiziki bariyer ve tam kapatma uygular; yeni iltica başvurularını durdurur.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 50,
    effects: [
      { label: '+14% İstikrar', kind: 'positive' },
      { label: '-18 Uluslararası İlişkiler', kind: 'negative' },
      { label: '-5% Hizmet Sektörü İş Gücü', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 8, dailyTreasuryDeltaFlat: 0, manpowerPct: 1, civilianSpeedPct: -5, dailyPoliticalPowerFlat: -0.2 },
    publicSupportDelta: 6,
  },

  // 2. Savunma ve Askerlik Yasaları (7179 Sayılı Askeralma Kanunu)
  {
    id: 'law_def_mixed_conscription',
    category: 'defense',
    exclusiveGroup: 'conscription_policy',
    statuteCode: '7179 Sayılı Askeralma Kanunu',
    name: '6 Ay Zorunlu Askerlik + Bedelli Askerlik Sistemi',
    description:
      'Mevcut yürürlükteki sistem: 6 ay temel askerlik ve bedelli seçeneğiyle dengeli insan gücü havuzu ile Hazineye ek gelir sağlar.',
    defaultActive: true,
    ppCost: 40,
    repealPpCost: 55,
    effects: [
      { label: '+8% Dengeli İnsan Gücü', kind: 'positive' },
      { label: '+$8M/gün Bedelli Geliri', kind: 'positive' },
      { label: '-2% Sivil İş Gücü', kind: 'negative' },
    ],
    modifiers: { manpowerPct: 8, dailyTreasuryDeltaFlat: 8, civilianSpeedPct: -2 },
  },
  {
    id: 'law_def_professional_army',
    category: 'defense',
    exclusiveGroup: 'conscription_policy',
    statuteCode: '7179 Sayılı Kanun · Profesyonel Ordu Reformu',
    name: 'Tam Profesyonel Ordu Yasası (Zorunlu Askerliği Kaldır)',
    description:
      'Zorunlu askerliği tamamen kaldırır; yüksek eğitimli sözleşmeli birliklerle muharebe kalitesini ve toplumsal memnuniyeti artırır.',
    defaultActive: false,
    ppCost: 80,
    repealPpCost: 60,
    effects: [
      { label: '+15% Ordu Profesyonelliği & Savaş Gücü', kind: 'positive' },
      { label: '+8% İstikrar', kind: 'positive' },
      { label: '-35% Yedek İnsan Gücü', kind: 'negative' },
      { label: '-$20M/gün Maaş Gideri', kind: 'negative' },
    ],
    // Relative to defaultActive (+8 manpower, +8 treasury, -2 civSpeed) -> exact net +15 military, +8 stability, -35 manpower, -20 treasury!
    modifiers: {
      militaryOutputPct: 15,
      stabilityDelta: 8,
      manpowerPct: -27,
      dailyTreasuryDeltaFlat: -12,
      civilianSpeedPct: -2,
    },
    publicSupportDelta: 5,
  },
  {
    id: 'law_def_12m_mobilization',
    category: 'defense',
    exclusiveGroup: 'conscription_policy',
    statuteCode: 'Seferberlik ve Savaş Hali Kanunu Revizyonu',
    name: '12 Ay Genel Seferberlik ve Zorunlu Askerlik Kanunu',
    description:
      'Bedelli askerliği askıya alıp zorunlu hizmeti 12 aya çıkarır; dev yedek insan gücü oluştururken sivil üretimi yavaşlatır.',
    defaultActive: false,
    ppCost: 70,
    repealPpCost: 50,
    effects: [
      { label: '+45% İnsan Gücü', kind: 'positive' },
      { label: '-10% Sivil Fabrika Verimliliği', kind: 'negative' },
      { label: '-8% İstikrar', kind: 'negative' },
    ],
    modifiers: {
      manpowerPct: 53,
      civilianSpeedPct: -12,
      stabilityDelta: -8,
      dailyTreasuryDeltaFlat: 8,
    },
    publicSupportDelta: -6,
  },

  // 3. Ekonomi, Vergi ve Çalışma Yasaları (Gelir Vergisi, KDV/ÖTV & 4857 Sayılı İş Kanunu)
  {
    id: 'law_econ_mixed_tax',
    category: 'economy',
    statuteCode: '193 Sayılı Gelir Vergisi & KDV/ÖTV Kanunu',
    name: 'Karma Vergi ve Kademeli Gelir Vergisi Rejimi',
    description:
      'Mevcut yürürlükteki vergi mimarisi: Dolaylı vergiler ve artan oranlı gelir vergisiyle düzenli kamu geliri sağlar.',
    defaultActive: true,
    ppCost: 35,
    repealPpCost: 50,
    effects: [
      { label: '+8% Dengeli Kamu Geliri', kind: 'positive' },
      { label: '-3% İç Tüketim Baskısı', kind: 'negative' },
    ],
    modifiers: { treasuryIncomePct: 8, civilianSpeedPct: -3 },
  },
  {
    id: 'law_econ_defense_tax_free',
    category: 'economy',
    statuteCode: '4691 Sayılı Teknoloji Geliştirme Bölgeleri Yasası',
    name: 'Stratejik Sanayi ve Savunma Teknoloji Bölgeleri Vergi Muafiyeti Kanunu',
    description:
      'Savunma, çip ve yüksek teknoloji fabrikalarına 10 yıl kurumlar vergisi muafiyeti tanıyarak sanayi üretim hızını sıçratır.',
    defaultActive: false,
    ppCost: 60,
    repealPpCost: 35,
    effects: [
      { label: '+16% Askeri & Sivil Fabrika Hızı', kind: 'positive' },
      { label: '-$12M/gün Vergi Geliri', kind: 'negative' },
    ],
    modifiers: { civilianSpeedPct: 16, militaryOutputPct: 16, dailyTreasuryDeltaFlat: -12 },
  },
  {
    id: 'law_econ_luxury_wealth_tax',
    category: 'economy',
    statuteCode: 'Servet ve Lüks Tüketim Ek Vergi Tasarısı',
    name: 'Lüks Tüketim ve Servet Ek Vergisi Kanunu',
    description:
      'Yüksek değerli mülk, yat ve lüks ithalat üzerinden ek vergi alarak Hazineye güçlü nakit akışı oluşturur.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 40,
    effects: [
      { label: '+$25M/gün Hazine Geliri', kind: 'positive' },
      { label: '-6% İç Tüketim & Yatırım', kind: 'negative' },
    ],
    modifiers: { dailyTreasuryDeltaFlat: 25, civilianSpeedPct: -6 },
    publicSupportDelta: 2,
  },
  {
    id: 'law_econ_40h_labor',
    category: 'economy',
    statuteCode: '4857 Sayılı İş Kanunu Reformu',
    name: 'Haftalık 40 Saat Çalışma ve Sendikal Güvence Reformu',
    description:
      'Haftalık yasal çalışma süresini 45 saatten 40 saate indirir, toplu sözleşme ve iş güvencesini genişletir.',
    defaultActive: false,
    ppCost: 55,
    repealPpCost: 45,
    effects: [
      { label: '+10% İstikrar & Nüfus Refahı', kind: 'positive' },
      { label: '-6% Fabrika Üretim Hızı', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 10, manpowerPct: 4, civilianSpeedPct: -6 },
    publicSupportDelta: 6,
  },

  // 4. Dijital Alan, Medya ve İç Güvenlik Yasaları (5651 & 7418)
  {
    id: 'law_dig_5651_7418',
    category: 'digital',
    exclusiveGroup: 'media_digital_regime',
    statuteCode: '5651 & 7418 Sayılı Kanunlar',
    name: '5651 ve 7418 Sayılı Sosyal Medya ve Basın Denetim Yasası',
    description:
      'Mevcut yürürlükteki düzenleme: Sosyal ağ temsilciliği, erişim düzenlemesi ve dezenformasyonla mücadele maddelerini içerir.',
    defaultActive: true,
    ppCost: 45,
    repealPpCost: 50,
    effects: [
      { label: '+6% Kamu Düzeni & Karşı İstihbarat', kind: 'positive' },
      { label: '-5% Demokratik Prestij', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 6, dailyPoliticalPowerFlat: -0.2 },
    publicSupportDelta: -3,
  },
  {
    id: 'law_dig_press_freedom',
    category: 'digital',
    exclusiveGroup: 'media_digital_regime',
    statuteCode: 'Dijital Haklar ve Basın Özgürlüğü Reformu',
    name: 'Basın ve İnternet Özgürlüğü Reformu (Denetim Maddelerini Kaldır)',
    description:
      '5651 ve 7418 sayılı yasaların kısıtlayıcı denetim maddelerini kaldırır; açık internet, girişimcilik ve Batı ile diplomatik uyumu büyütür.',
    defaultActive: false,
    ppCost: 60,
    repealPpCost: 45,
    effects: [
      { label: '+10% Teknoloji & İnovasyon', kind: 'positive' },
      { label: '+12 Batı İlişkileri', kind: 'positive' },
      { label: '-5% Bilgi Kontrolü', kind: 'negative' },
    ],
    // Relative to defaultActive (+6 stability, -0.2 PP) -> +10 tech, +0.4 PP net, -5 stability net!
    modifiers: { dailyTechPct: 10, dailyPoliticalPowerFlat: 0.2, stabilityDelta: 1 },
    publicSupportDelta: 4,
  },
  {
    id: 'law_dig_cyber_sovereignty',
    category: 'digital',
    statuteCode: '7545 Sayılı Siber Güvenlik Kanunu',
    name: 'Ulusal Siber Güvenlik ve Veri Egemenliği Kanunu',
    description:
      'Kritik kamu ve finans verilerinin yurt içinde barındırılmasını zorunlu kılar, Siber Güvenlik Başkanlığı yetkilerini güçlendirir.',
    defaultActive: false,
    ppCost: 55,
    repealPpCost: 40,
    effects: [
      { label: '+15% Siber Savunma', kind: 'positive' },
      { label: '+8% Teknoloji Hızı', kind: 'positive' },
    ],
    modifiers: { dailyTechPct: 8, militaryOutputPct: 6, stabilityDelta: 3 },
    bureaucracyEfficiencyDelta: 4,
  },

  // 5. Eğitim, Sağlık ve Enerji Yasaları
  {
    id: 'law_edu_444',
    category: 'education_energy',
    exclusiveGroup: 'education_system',
    statuteCode: '1739 Sayılı Millî Eğitim Temel Kanunu',
    name: '12 Yıllık Kesintili Zorunlu Eğitim Sistemi (4+4+4)',
    description:
      'Mevcut yürürlükteki ilkokul, ortaokul ve lise kademeli 12 yıllık zorunlu eğitim yapısı.',
    defaultActive: true,
    ppCost: 40,
    repealPpCost: 50,
    effects: [
      { label: '+4% Temel Eğitim Kapsamı', kind: 'positive' },
      { label: '-2% Sanayi Mesleki Odağı', kind: 'negative' },
    ],
    modifiers: { dailyTechPct: 4, civilianSpeedPct: -2 },
  },
  {
    id: 'law_edu_vocational_tech',
    category: 'education_energy',
    exclusiveGroup: 'education_system',
    statuteCode: 'Mesleki & Teknoloji Eğitim Reform Yasası',
    name: 'Sanayi ve Teknoloji Odaklı Zorunlu Mesleki Eğitim Yasası',
    description:
      'Lise kademesinde OSB stajı, yazılım ve mühendislik uygulamalı müfredatı zorunlu kılarak fabrika ve Ar-Ge verimliliğini yükseltir.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 45,
    effects: [
      { label: '+15% Fabrika Verimliliği & Ar-Ge Hızı', kind: 'positive' },
      { label: '+4% İnsan Gücü Kalitesi', kind: 'positive' },
    ],
    // Relative to defaultActive (+4 tech, -2 civSpeed) -> exact net +15 civSpeed, +15 tech, +4 manpower!
    modifiers: { civilianSpeedPct: 13, dailyTechPct: 19, manpowerPct: 4 },
  },
  {
    id: 'law_en_nuclear_renewable',
    category: 'education_energy',
    statuteCode: '5346 Sayılı YEKDEM & Nükleer Teşvik Kanunu',
    name: 'Yerli Nükleer ve Yenilenebilir Enerji Teşvik Kanunu',
    description:
      'Güneş, rüzgâr, depolama ve nükleer enerji yatırımlarına alım garantisi ve sübvansiyon sağlayarak enerji üretimini hızla büyütür.',
    defaultActive: false,
    ppCost: 70,
    repealPpCost: 45,
    effects: [
      { label: '+20% Enerji Üretimi', kind: 'positive' },
      { label: '-$14M/gün Sübvansiyon', kind: 'negative' },
    ],
    modifiers: { resourcePct: { oil: 20 }, civilianSpeedPct: 6, dailyTreasuryDeltaFlat: -14 },
  },
  {
    id: 'law_en_rare_earth_monopoly',
    category: 'education_energy',
    statuteCode: '3213 Sayılı Maden Kanunu Stratejik Değişikliği',
    name: 'Stratejik Madenler ve Nadir Toprak Elementleri Devlet Tekeli Kanunu',
    description:
      'Bor, toryum ve nadir toprak elementlerinin işlenmeden ihracını yasaklar; yüksek katma değerli devlet tekeli üretimini güvenceye alır.',
    defaultActive: false,
    ppCost: 85,
    repealPpCost: 55,
    effects: [
      { label: '+25/gün Bor & Nadir Element Üretimi', kind: 'positive' },
      { label: '+10% Kaynak Geliri', kind: 'positive' },
    ],
    modifiers: { resourceFlat: { rare_earth: 25 }, treasuryIncomePct: 10 },
  },
];

/**
 * Section B: Party / Ideology-Exclusive Laws (15 Statutes — 3 Exclusive Proposals per Ruling Party Bloc)
 */
const TUR_EXCLUSIVE_LAWS: LawDef[] = [
  // [AK Parti] 3 Özel Yasa
  {
    id: 'law_excl_akp_mega_infra',
    category: 'economy',
    exclusiveBlocId: 'akp',
    statuteCode: 'AK Parti Özel Yasa Teklifi · KÖİ',
    name: 'Türkiye Yüzyılı Mega Altyapı ve Kamu-Özel İşbirliği (KÖİ) Hızlandırma Yasası',
    description:
      'Otoyol, köprü, hızlı tren ve şehir hastanesi ihalelerinde KÖİ garanti çerçevesini genişleterek inşaat ve altyapı hızını sıçratır.',
    defaultActive: false,
    ppCost: 70,
    repealPpCost: 50,
    effects: [
      { label: '+20% İnşaat & Altyapı Hızı', kind: 'positive' },
      { label: '-$18M/gün Garanti Ödemesi', kind: 'negative' },
    ],
    modifiers: { civilianSpeedPct: 20, dailyTreasuryDeltaFlat: -18 },
  },
  {
    id: 'law_excl_akp_defense_fund',
    category: 'defense',
    exclusiveBlocId: 'akp',
    statuteCode: 'AK Parti Özel Yasa Teklifi · SSDF',
    name: 'Millî Teknoloji Hamlesi ve Savunma Sanayii Özel İcra Fonu Kanunu',
    description:
      'Savunma Sanayii Destekleme Fonu’na doğrudan bütçe payı aktararak yerli savaş uçağı, füze ve mühimmat fabrikalarının kapasitesini büyütür.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 50,
    effects: [
      { label: '+18% Askeri Fabrika & Ar-Ge Hızı', kind: 'positive' },
      { label: '-5% Sivil Bütçe', kind: 'negative' },
    ],
    modifiers: { militaryOutputPct: 18, dailyTechPct: 18, treasuryIncomePct: -5 },
  },
  {
    id: 'law_excl_akp_family_reform',
    category: 'education_energy',
    exclusiveBlocId: 'akp',
    statuteCode: 'AK Parti Özel Yasa Teklifi · Aile & Nüfus',
    name: 'Aile ve Nüfus Koruma Reformu & Çok Çocuklu Aile Vergi Muafiyeti',
    description:
      'Genç evlilik kredileri, çocuk destek ödemeleri ve çok çocuklu ailelere gelir vergisi muafiyetiyle nüfus ve insan gücü artışını hızlandırır.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 45,
    effects: [
      { label: '+20% Nüfus Artış Hızı', kind: 'positive' },
      { label: '-$14M/gün Hazine Maliyeti', kind: 'negative' },
    ],
    modifiers: { manpowerPct: 20, dailyTreasuryDeltaFlat: -14, stabilityDelta: 3 },
    publicSupportDelta: 4,
  },

  // [CHP] 3 Özel Yasa
  {
    id: 'law_excl_chp_parliamentary',
    category: 'digital',
    exclusiveBlocId: 'chp',
    statuteCode: 'CHP Özel Yasa Teklifi · Kurumsal Reform',
    name: 'Güçlendirilmiş Parlamenter Sistem ve Tam Yargı Bağımsızlığı Reform Yasası',
    description:
      'HSK yapısını ayırır, Sayıştay ve Meclis denetimini güçlendirerek toplumsal istikrarı ve AB/Batı diplomasi güvenini yükseltir.',
    defaultActive: false,
    ppCost: 85,
    repealPpCost: 55,
    effects: [
      { label: '+16% İstikrar', kind: 'positive' },
      { label: '+18 Batı/AB İlişkileri', kind: 'positive' },
      { label: '-15% Kararname Hızı', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 16, dailyPoliticalPowerFlat: 0.4, civilianSpeedPct: -6 },
    publicSupportDelta: 6,
    bureaucracyEfficiencyDelta: -5,
  },
  {
    id: 'law_excl_chp_science_edu',
    category: 'education_energy',
    exclusiveBlocId: 'chp',
    statuteCode: 'CHP Özel Yasa Teklifi · Bilim & Eğitim',
    name: 'Köy Enstitüleri Vizyonlu Bilim, Laik Eğitim ve Özerk Üniversite Kanunu',
    description:
      'YÖK vesayetini kaldırır, üniversite özerkliğini ve uygulamalı bilim enstitülerini devreye alarak Ar-Ge hızını zirveye taşır.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 50,
    effects: [
      { label: '+22% Araştırma & Teknoloji Hızı', kind: 'positive' },
      { label: '-$12M/gün Eğitim Bütçesi', kind: 'negative' },
    ],
    modifiers: { dailyTechPct: 22, dailyTreasuryDeltaFlat: -12 },
    publicSupportDelta: 3,
  },
  {
    id: 'law_excl_chp_press_freedom',
    category: 'digital',
    exclusiveBlocId: 'chp',
    statuteCode: 'CHP Özel Yasa Teklifi · Özgür Basın',
    name: 'Basın ve İfade Özgürlüğü Tam Güvence Yasası (5651 & Sansür Maddeleri İptali)',
    description:
      'Erişim engeli ve sansür maddelerini tamamen iptal eder; demokratik prestij ve günlük Politik Puan üretimini hızla büyütür.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 45,
    effects: [
      { label: '+15 Küresel Prestij', kind: 'positive' },
      { label: '+1,5/gün Politik Puan', kind: 'positive' },
      { label: '-8% Bilgi Kontrolü', kind: 'negative' },
    ],
    modifiers: { dailyPoliticalPowerFlat: 1.5, dailyTechPct: 6, stabilityDelta: -3 },
    publicSupportDelta: 4,
  },

  // [MHP / İYİ Parti] 3 Özel Yasa
  {
    id: 'law_excl_nat_turan_union',
    category: 'economy',
    exclusiveBlocId: 'nationalist',
    statuteCode: 'MHP / İYİ Özel Yasa · TDT & Turan',
    name: 'Türk Devletleri Teşkilatı Ortak Savunma ve Turan Ekonomik Birliği Kanunu',
    description:
      'Orta Asya ve Kafkasya ile ortak savunma sanayii, gümrük birliği ve enerji koridoru anlaşmalarını yasalaştırarak ticaret gelirini artırır.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 50,
    effects: [
      { label: '+25 Türk Dünyası İlişkileri', kind: 'positive' },
      { label: '+15% Ticaret Geliri', kind: 'positive' },
    ],
    modifiers: { treasuryIncomePct: 15, militaryOutputPct: 8 },
    publicSupportDelta: 4,
  },
  {
    id: 'law_excl_nat_buffer_zone',
    category: 'defense',
    exclusiveBlocId: 'nationalist',
    statuteCode: 'MHP / İYİ Özel Yasa · Sınır Ötesi Doktrin',
    name: 'Sınır Ötesi Tampon Bölge ve Kesintisiz Terörle Mücadele Seferberlik Yasası',
    description:
      'Güney sınır hattında kalıcı güvenlik kuşağı ve kesintisiz askeri seferberlik yetkisi vererek ordu saldırı gücünü ve insan gücünü yükseltir.',
    defaultActive: false,
    ppCost: 80,
    repealPpCost: 55,
    effects: [
      { label: '+20% Ordu Saldırı Gücü', kind: 'positive' },
      { label: '+15% İnsan Gücü', kind: 'positive' },
      { label: '-12 Batı İlişkileri', kind: 'negative' },
    ],
    modifiers: { militaryOutputPct: 20, manpowerPct: 15, dailyPoliticalPowerFlat: -0.2 },
  },
  {
    id: 'law_excl_nat_strict_deport',
    category: 'migration',
    exclusiveBlocId: 'nationalist',
    statuteCode: 'MHP / İYİ Özel Kararname · 6458 İptali',
    name: 'Sıkı Sınır ve Geri Gönderme Kararnamesi (Geçici Koruma Statüsü İptali)',
    description:
      'Geçici koruma statüsünü tek seferde sonlandırıp tam sınır kontrolü kurarak iç istikrarı ve günlük bütçe tasarrufunu hızla artırır.',
    defaultActive: false,
    ppCost: 70,
    repealPpCost: 50,
    effects: [
      { label: '+15% Ulusal İstikrar', kind: 'positive' },
      { label: '+$18M/gün Bütçe Tasarrufu', kind: 'positive' },
      { label: '-15 Uluslararası Prestij', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 15, dailyTreasuryDeltaFlat: 18 },
    publicSupportDelta: 5,
  },

  // [DEM / TİP] 3 Özel Yasa
  {
    id: 'law_excl_left_local_autonomy',
    category: 'digital',
    exclusiveBlocId: 'left',
    statuteCode: 'DEM / TİP Özel Yasa · Yerel Demokrasi',
    name: 'Yerel Yönetimler Özerklik Şartı ve Katılımcı Halk Meclisleri Yasası',
    description:
      'Avrupa Yerel Yönetimler Özerklik Şartı çekincelerini kaldırır, belediye ve halk meclislerine doğrudan bütçe ve planlama yetkisi tanır.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 55,
    effects: [
      { label: '+18% Bölgesel İstikrar', kind: 'positive' },
      { label: '+10 Demokratik Prestij', kind: 'positive' },
      { label: '-15% Merkezi Bürokrasi Kontrolü', kind: 'negative' },
    ],
    modifiers: { stabilityDelta: 18, dailyPoliticalPowerFlat: 0.4 },
    bureaucracyEfficiencyDelta: -15,
    publicSupportDelta: 4,
  },
  {
    id: 'law_excl_left_union_wealth',
    category: 'economy',
    exclusiveBlocId: 'left',
    statuteCode: 'DEM / TİP Özel Yasa · Emek & Servet',
    name: 'Sendikal Örgütlenme, Asgari Ücret Endeksleme ve Servet Vergisi Kanunu',
    description:
      'Grev ve toplu sözleşme engellerini kaldırır, asgari ücreti büyümeye endeksler ve büyük holdinglere servet vergisi getirir.',
    defaultActive: false,
    ppCost: 80,
    repealPpCost: 50,
    effects: [
      { label: '+20% Sivil Fabrika Verimliliği', kind: 'positive' },
      { label: '+14% Halk Refahı', kind: 'positive' },
      { label: '-18% Büyük Sermaye Yatırımı', kind: 'negative' },
    ],
    modifiers: { civilianSpeedPct: 20, stabilityDelta: 10, treasuryIncomePct: -18 },
    publicSupportDelta: 7,
  },
  {
    id: 'law_excl_left_eco_moratorium',
    category: 'education_energy',
    exclusiveBlocId: 'left',
    statuteCode: 'DEM / TİP Özel Yasa · Ekoloji',
    name: 'Ekolojik Dönüşüm ve Maden/Termik Santral Moratoryumu Yasası',
    description:
      'Kömürlü termik santralleri ve vahşi madencilik ruhsatlarını durdurarak çevre koruma ve toplumsal istikrarı yükseltir.',
    defaultActive: false,
    ppCost: 65,
    repealPpCost: 45,
    effects: [
      { label: '+12% İstikrar', kind: 'positive' },
      { label: '-15% Maden & Ağır Sanayi Üretimi', kind: 'negative' },
    ],
    modifiers: {
      stabilityDelta: 12,
      resourcePct: { steel: -15, concrete: -15, rare_earth: -15 },
    },
    publicSupportDelta: 4,
  },

  // [Yeni Yol / Liberal Blok] 3 Özel Yasa
  {
    id: 'law_excl_lib_free_market',
    category: 'economy',
    exclusiveBlocId: 'liberal',
    statuteCode: 'Yeni Yol Özel Yasa · Serbest Piyasa',
    name: 'Tam Serbest Piyasa, Düşük Kurumlar Vergisi ve Yabancı Sermaye Koruma Kanunu',
    description:
      'Kurumlar vergisini düşürüp uluslararası tahkim ve sermaye güvencesi sağlayarak Hazine ve dış ticaret gelirini rekor seviyeye taşır.',
    defaultActive: false,
    ppCost: 75,
    repealPpCost: 50,
    effects: [
      { label: '+25% Hazine & Ticaret Geliri', kind: 'positive' },
      { label: '-12% İşçi/Halk İstikrarı', kind: 'negative' },
    ],
    modifiers: { treasuryIncomePct: 25, stabilityDelta: -12 },
    publicSupportDelta: -5,
  },
  {
    id: 'law_excl_lib_digital_fintech',
    category: 'digital',
    exclusiveBlocId: 'liberal',
    statuteCode: 'Yeni Yol Özel Yasa · Dijital Teknokrasi',
    name: 'Dijital Devlet, Yapay Zekâ Bürokrasisi ve Kripto/FinTech Serbest Bölge Yasası',
    description:
      'Kamu işlemlerini tam dijitalleştirir, İstanbul Finans Merkezi’nde küresel FinTech ve kripto serbest bölgesi kurar.',
    defaultActive: false,
    ppCost: 70,
    repealPpCost: 45,
    effects: [
      { label: '+20% Teknoloji Hızı', kind: 'positive' },
      { label: '+15% Finans Geliri', kind: 'positive' },
    ],
    modifiers: { dailyTechPct: 20, treasuryIncomePct: 15 },
    bureaucracyEfficiencyDelta: 10,
  },
  {
    id: 'law_excl_lib_privatization',
    category: 'economy',
    exclusiveBlocId: 'liberal',
    statuteCode: 'Yeni Yol Özel Yasa · Özelleştirme',
    name: 'Kamu İktisadi Teşebbüsleri Özelleştirme ve Rekabet Kanunu',
    description:
      'Kamu işletmelerini özel sektöre devrederek Hazineye anında +$800M nakit akışı sağlar ancak devletin sanayi üzerindeki kontrolünü azaltır.',
    defaultActive: false,
    ppCost: 85,
    repealPpCost: 55,
    effects: [
      { label: '+$800M Anlık Hazine Geliri', kind: 'positive' },
      { label: '-15% Devlet Sanayi Kontrolü', kind: 'negative' },
    ],
    modifiers: { civilianSpeedPct: -8, militaryOutputPct: -15 },
    instantTreasuryBonus: 800,
  },
];

/**
 * Returns the authentic Constitution & Laws catalog for any selected country.
 * Turkey gets the exact 2026 1982 Constitution + 18 general statutes + 15 party-exclusive statutes.
 */
export function getCountryLegalCatalog(country: CountryData): CountryLegalCatalog {
  if (country.id === 'TUR') {
    return {
      countryId: 'TUR',
      constitutionTitle: 'Türkiye Cumhuriyeti Anayasası (1982 — 2017/2026 Değişiklikleriyle Yürürlükte)',
      constitutionSubtitle:
        'Anayasa değişikliği için 360 (3/5 Halkoylaması) veya 400 (2/3 Doğrudan Kabul) TBMM oyu gerekir.',
      articles: TUR_CONSTITUTION_ARTICLES,
      laws: TUR_LAWS,
      exclusiveLaws: TUR_EXCLUSIVE_LAWS,
    };
  }

  return generateUniversalLegalCatalog(
    country,
    TUR_CONSTITUTION_ARTICLES,
    TUR_LAWS,
    TUR_EXCLUSIVE_LAWS
  );
}
