import type {
  CountryData,
  GovernanceLawCategory,
  GovernanceLawDef,
  MinistryDepartmentDef,
  MinistryId,
  NationalIndices,
  ParliamentPartySeat,
} from '../types/game';

export const GOVERNANCE_LAW_CATEGORIES: GovernanceLawCategory[] = [
  'Ekonomi & Vergi',
  'İç Güvenlik & Adalet',
  'Basın & Dijital Medya',
  'Sosyal Politikalar',
  'Dış Politika & Göç',
  'Savunma & Teknoloji',
];

/**
 * 40 realistic laws & state policies across 6 legislative categories.
 * - `decree`: Presidential Decree / Administrative Decision (direct enactment)
 * - `parliament`: Parliamentary Statute (TBMM 301/600 simple majority vote)
 * - `constitutional`: Constitutional Amendment (TBMM 360/600 referendum / 400/600 direct)
 */
export const GOVERNANCE_LAWS: GovernanceLawDef[] = [
  // ==================== 1. EKONOMİ & VERGİ (7) ====================
  {
    id: 'gov_tax_reform_package',
    name: 'Yeni Vergi Reformu ve Kurumlar Paketi',
    category: 'Ekonomi & Vergi',
    method: 'parliament',
    costTreasury: 20,
    costBureaucracy: 12,
    description:
      'Büyük ölçekli holding ve finans kuruluşlarına asgari kurumlar vergisi getirir, kayıt dışı ticarete ağır yaptırım uygular.',
    effects: {
      treasuryDelta: 140,
      inflationDelta: -1.4,
      supportDelta: -3,
      polarizationDelta: 2,
      monthlyTreasury: 28,
    },
    stance: { ruling: 0.92, coalition: 0.85, mainOpposition: -0.45, nationalist: 0.15, minorOpposition: -0.3 },
  },
  {
    id: 'gov_severance_fund',
    name: 'Kıdem Tazminatı Fonu Kanunu',
    category: 'Ekonomi & Vergi',
    method: 'parliament',
    costTreasury: 45,
    costBureaucracy: 16,
    description:
      'Kıdem tazminatını bireysel fon havuzunda toplar; uzun vadede ulusal tasarruf oranını artırırken sendikal tepki doğurabilir.',
    effects: {
      treasuryDelta: 110,
      unemploymentDelta: -0.6,
      supportDelta: -6,
      polarizationDelta: 7,
      monthlyTreasury: 22,
    },
    stance: { ruling: 0.78, coalition: 0.55, mainOpposition: -0.82, nationalist: -0.35, minorOpposition: -0.65 },
  },
  {
    id: 'gov_sme_export_shield',
    name: 'KOBİ ve İhracat Kredi Kalkanı Kararnamesi',
    category: 'Ekonomi & Vergi',
    method: 'decree',
    costTreasury: 95,
    costBureaucracy: 8,
    description:
      'İhracatçı KOBİ ve sanayicilere düşük faizli Eximbank ve KGF kredi dilimi açarak üretim çarklarını destekler.',
    effects: {
      unemploymentDelta: -1.1,
      supportDelta: 4,
      stabilityDelta: 3,
      monthlyTreasury: 14,
    },
    stance: { ruling: 0.96, coalition: 0.92, mainOpposition: 0.65, nationalist: 0.75, minorOpposition: 0.55 },
  },
  {
    id: 'gov_crypto_digital_tax',
    name: 'Dijital Hizmet ve Kripto Varlık Vergi Yasası',
    category: 'Ekonomi & Vergi',
    method: 'parliament',
    costTreasury: 15,
    costBureaucracy: 10,
    description:
      'Küresel teknoloji devlerinin reklam gelirleri ve kripto borsası işlem hacimleri üzerinden doğrudan devlet payı tahsil eder.',
    effects: {
      treasuryDelta: 90,
      supportDelta: -2,
      monthlyTreasury: 19,
    },
    stance: { ruling: 0.9, coalition: 0.86, mainOpposition: 0.35, nationalist: 0.45, minorOpposition: -0.1 },
  },
  {
    id: 'gov_price_control_board',
    name: 'Enflasyonla Mücadele ve Fahiş Fiyat Denetimi',
    category: 'Ekonomi & Vergi',
    method: 'decree',
    costTreasury: 40,
    costBureaucracy: 10,
    description:
      'Zincir marketler ve gıda tedarik zincirinde anlık dijital fiyat denetimi ve stokçuluğa ağır idari para cezası getirir.',
    effects: {
      inflationDelta: -2.6,
      supportDelta: 5,
      stabilityDelta: 2,
      polarizationDelta: -2,
    },
    stance: { ruling: 0.95, coalition: 0.9, mainOpposition: 0.4, nationalist: 0.5, minorOpposition: 0.3 },
  },
  {
    id: 'gov_sovereign_wealth_act',
    name: 'Stratejik Varlık Fonu ve Kamu İhale Revizyonu',
    category: 'Ekonomi & Vergi',
    method: 'parliament',
    costTreasury: 60,
    costBureaucracy: 14,
    description:
      'Kamu enerji, maden ve liman varlıklarını tek stratejik fon altında yeniden yapılandırarak uluslararası finansman çeker.',
    effects: {
      treasuryDelta: 185,
      shadowDelta: 4,
      polarizationDelta: 4,
      monthlyTreasury: 16,
    },
    stance: { ruling: 0.88, coalition: 0.8, mainOpposition: -0.75, nationalist: -0.4, minorOpposition: -0.6 },
  },
  {
    id: 'gov_regional_tax_free_zones',
    name: 'Anadolu ve Liman Serbest Üretim Bölgeleri',
    category: 'Ekonomi & Vergi',
    method: 'decree',
    costTreasury: 120,
    costBureaucracy: 9,
    description:
      'Doğu ve İç Anadolu sanayi koridorlarında 5 yıl vergi muafiyeti sağlayarak yeni fabrika yatırımlarını hızlandırır.',
    effects: {
      unemploymentDelta: -1.4,
      stabilityDelta: 3,
      supportDelta: 3,
      monthlyTreasury: 18,
    },
    stance: { ruling: 0.95, coalition: 0.9, mainOpposition: 0.5, nationalist: 0.65, minorOpposition: 0.45 },
  },

  // ==================== 2. İÇ GÜVENLİK & ADALET (7) ====================
  {
    id: 'gov_ohal_declaration',
    name: 'Olağanüstü Hal (OHAL) İlanı',
    category: 'İç Güvenlik & Adalet',
    method: 'parliament',
    costTreasury: 65,
    costBureaucracy: 20,
    description:
      'Kritik güvenlik tehdidine karşı yürütmeye geniş yetki tanır; iç güvenliği hızla artırır ancak kutuplaşmayı ve dış baskıyı yükseltir.',
    effects: {
      securityDelta: 16,
      stabilityDelta: 8,
      shadowDelta: 12,
      polarizationDelta: 14,
      supportDelta: -7,
      diplomacyDelta: -8,
    },
    stance: { ruling: 0.84, coalition: 0.88, mainOpposition: -0.95, nationalist: -0.2, minorOpposition: -0.85 },
  },
  {
    id: 'gov_judicial_reform_package',
    name: '9. Yargı Reformu ve Hızlı Mahkeme Paketi',
    category: 'İç Güvenlik & Adalet',
    method: 'parliament',
    costTreasury: 55,
    costBureaucracy: 14,
    description:
      'Yargı süreçlerini hızlandırır, ticari ihtisas mahkemelerini genişletir ve yargı bağımsızlığına ilişkin kurumsal güvenceler ekler.',
    effects: {
      stabilityDelta: 6,
      securityDelta: 5,
      supportDelta: 4,
      polarizationDelta: -6,
      diplomacyDelta: 5,
    },
    stance: { ruling: 0.86, coalition: 0.72, mainOpposition: 0.45, nationalist: 0.55, minorOpposition: 0.4 },
  },
  {
    id: 'gov_counter_terror_law',
    name: 'Terörle Mücadele ve İç Güvenlik Kanunu',
    category: 'İç Güvenlik & Adalet',
    method: 'parliament',
    costTreasury: 75,
    costBureaucracy: 15,
    description:
      'Emniyet ve Jandarma birimlerine dijital takip, mali kaynak dondurma ve sınır içi operasyonlarda geniş koordinasyon yetkisi verir.',
    effects: {
      securityDelta: 12,
      stabilityDelta: 5,
      shadowDelta: 5,
      polarizationDelta: 3,
      monthlyStability: 1,
    },
    stance: { ruling: 0.96, coalition: 0.98, mainOpposition: 0.15, nationalist: 0.85, minorOpposition: -0.75 },
  },
  {
    id: 'gov_organized_crime_act',
    name: 'Organize Suçlar ve Kara Para Müsadere Yasası',
    category: 'İç Güvenlik & Adalet',
    method: 'parliament',
    costTreasury: 40,
    costBureaucracy: 12,
    description:
      'Suç örgütlerinin tüm mal varlıklarına mahkeme kararıyla anında el konulmasını ve Hazineye aktarılmasını sağlar.',
    effects: {
      securityDelta: 10,
      treasuryDelta: 130,
      supportDelta: 6,
      polarizationDelta: -3,
    },
    stance: { ruling: 0.94, coalition: 0.92, mainOpposition: 0.78, nationalist: 0.88, minorOpposition: 0.6 },
  },
  {
    id: 'gov_penal_code_revision',
    name: 'İnfaz Düzenlemesi ve Ceza Kanunu Revizyonu',
    category: 'İç Güvenlik & Adalet',
    method: 'parliament',
    costTreasury: 35,
    costBureaucracy: 12,
    description:
      'Katalog suçlarda cezasızlık algısını ortadan kaldıran yeni infaz rejimi ve elektronik kelepçe takip sistemini yürürlüğe koyar.',
    effects: {
      securityDelta: 8,
      supportDelta: 5,
      stabilityDelta: 3,
    },
    stance: { ruling: 0.9, coalition: 0.86, mainOpposition: 0.35, nationalist: 0.65, minorOpposition: 0.1 },
  },
  {
    id: 'gov_cyber_security_agency',
    name: 'Ulusal Siber Güvenlik Teşkilatı Kararnamesi',
    category: 'İç Güvenlik & Adalet',
    method: 'decree',
    costTreasury: 85,
    costBureaucracy: 10,
    description:
      'Kritik enerji, bankacılık ve savunma altyapısını dış siber saldırılara karşı koruyan bağımsız siber kalkan teşkilatı kurar.',
    effects: {
      securityDelta: 7,
      techDelta: 6,
      shadowDelta: 5,
    },
    stance: { ruling: 0.95, coalition: 0.95, mainOpposition: 0.65, nationalist: 0.75, minorOpposition: 0.5 },
  },
  {
    id: 'gov_constitutional_amendment',
    name: 'Yeni Anayasa ve Yönetim Sistemi Değişikliği',
    category: 'İç Güvenlik & Adalet',
    method: 'constitutional',
    requiredThresholdRatio: 0.6, // 360/600 referendum, 400/600 direct!
    costTreasury: 150,
    costBureaucracy: 35,
    description:
      'Devletin kurumsal mimarisini yeniden tanımlayan köklü anayasa paketi. TBMM\'de en az 360 (referandum) veya 400 (doğrudan kabul) nitelikli çoğunluk gerektirir.',
    effects: {
      stabilityDelta: 12,
      shadowDelta: 10,
      supportDelta: 6,
      polarizationDelta: 9,
      monthlyStability: 2,
    },
    stance: { ruling: 0.96, coalition: 0.9, mainOpposition: -0.85, nationalist: -0.68, minorOpposition: -0.65 },
  },

  // ==================== 3. BASIN & DİJİTAL MEDYA (6) ====================
  {
    id: 'gov_disinformation_law',
    name: 'Dijital Medya ve Dezenformasyon Yasası',
    category: 'Basın & Dijital Medya',
    method: 'parliament',
    costTreasury: 30,
    costBureaucracy: 14,
    description:
      'Sosyal medyada manipülatif ve yalan haber yayan organize hesaplara yaptırım getirir; kriz anlarında bilgi kirliliğini sınırlar.',
    effects: {
      securityDelta: 6,
      shadowDelta: 9,
      stabilityDelta: 4,
      polarizationDelta: 7,
      supportDelta: -4,
    },
    stance: { ruling: 0.9, coalition: 0.88, mainOpposition: -0.9, nationalist: -0.55, minorOpposition: -0.82 },
  },
  {
    id: 'gov_social_media_rep_act',
    name: 'Sosyal Medya Yerel Temsilcilik ve Veri Kanunu',
    category: 'Basın & Dijital Medya',
    method: 'parliament',
    costTreasury: 25,
    costBureaucracy: 10,
    description:
      'Küresel platformlara ülke içi veri merkezi açma ve hukuki temsilci bulundurma şartı getirir; uymayanlara bant daraltma uygular.',
    effects: {
      shadowDelta: 7,
      treasuryDelta: 45,
      polarizationDelta: 5,
      diplomacyDelta: -3,
    },
    stance: { ruling: 0.88, coalition: 0.84, mainOpposition: -0.62, nationalist: -0.1, minorOpposition: -0.55 },
  },
  {
    id: 'gov_public_broadcast_reform',
    name: 'Kamu Yayıncılığı ve RTÜK Özerklik Reformu',
    category: 'Basın & Dijital Medya',
    method: 'parliament',
    costTreasury: 40,
    costBureaucracy: 12,
    description:
      'Kamu medya kuruluşlarında çoğulcu temsil ilkesini güçlendirir ve kutuplaşmayı azaltarak uluslararası basın güvenini artırır.',
    effects: {
      polarizationDelta: -9,
      supportDelta: 5,
      diplomacyDelta: 6,
      shadowDelta: -4,
    },
    stance: { ruling: 0.52, coalition: 0.35, mainOpposition: 0.92, nationalist: 0.7, minorOpposition: 0.88 },
  },
  {
    id: 'gov_press_freedom_charter',
    name: 'Basın Özgürlüğü ve Akreditasyon Güvencesi',
    category: 'Basın & Dijital Medya',
    method: 'decree',
    costTreasury: 25,
    costBureaucracy: 8,
    description:
      'Yerel gazetecilere ve bağımsız basın kuruluşlarına resmi ilan ve şeffaf akreditasyon desteği sağlar.',
    effects: {
      polarizationDelta: -6,
      supportDelta: 4,
      diplomacyDelta: 4,
      shadowDelta: -3,
    },
    stance: { ruling: 0.6, coalition: 0.45, mainOpposition: 0.95, nationalist: 0.72, minorOpposition: 0.9 },
  },
  {
    id: 'gov_ai_data_sovereignty',
    name: 'Yapay Zeka ve Ulusal Veri Egemenliği Kanunu',
    category: 'Basın & Dijital Medya',
    method: 'parliament',
    costTreasury: 90,
    costBureaucracy: 12,
    description:
      'Yerli büyük dil modelleri, kamusal bulut altyapısı ve yapay zeka etik denetim kurulunu yasal zemine kavuşturur.',
    effects: {
      techDelta: 9,
      securityDelta: 4,
      treasuryDelta: -30,
      monthlyTreasury: 12,
    },
    stance: { ruling: 0.92, coalition: 0.85, mainOpposition: 0.75, nationalist: 0.8, minorOpposition: 0.7 },
  },
  {
    id: 'gov_digital_id_egov',
    name: 'Biyometrik Dijital Kimlik ve e-Devlet 2.0',
    category: 'Basın & Dijital Medya',
    method: 'decree',
    costTreasury: 65,
    costBureaucracy: 9,
    description:
      'Tüm kamu işlemlerini tek güvenli dijital kimlik altında toplayarak bürokrasiyi hızlandırır ve dolandırıcılığı azaltır.',
    effects: {
      securityDelta: 5,
      stabilityDelta: 3,
      techDelta: 4,
      monthlyTreasury: 10,
    },
    stance: { ruling: 0.94, coalition: 0.9, mainOpposition: 0.6, nationalist: 0.7, minorOpposition: 0.5 },
  },

  // ==================== 4. SOSYAL POLİTİKALAR (7) ====================
  {
    id: 'gov_social_housing_drive',
    name: '500 Bin Sosyal Konut Seferberliği Kanunu',
    category: 'Sosyal Politikalar',
    method: 'parliament',
    costTreasury: 180,
    costBureaucracy: 14,
    description:
      'Dar gelirli aileler ve gençler için uzun vadeli, depreme dayanıklı sosyal konut ve kentsel dönüşüm hamlesi başlatır.',
    effects: {
      supportDelta: 9,
      stabilityDelta: 6,
      unemploymentDelta: -1.5,
      polarizationDelta: -5,
      monthlyTreasury: -12,
    },
    stance: { ruling: 0.96, coalition: 0.94, mainOpposition: 0.72, nationalist: 0.8, minorOpposition: 0.7 },
  },
  {
    id: 'gov_minimum_wage_pension',
    name: 'Asgari Ücret ve Emekli Maaş İyileştirmesi',
    category: 'Sosyal Politikalar',
    method: 'decree',
    costTreasury: 165,
    costBureaucracy: 10,
    description:
      'Çalışanların ve emeklilerin alım gücünü yükselten ara zam paketi; halk desteğini hızla artırırken enflasyon baskısı yaratabilir.',
    effects: {
      supportDelta: 10,
      stabilityDelta: 4,
      inflationDelta: 2.2,
      polarizationDelta: -4,
      monthlyTreasury: -18,
    },
    stance: { ruling: 0.95, coalition: 0.92, mainOpposition: 0.85, nationalist: 0.85, minorOpposition: 0.9 },
  },
  {
    id: 'gov_education_curriculum',
    name: 'Ulusal Eğitim Müfredatı ve Akademi Reformu',
    category: 'Sosyal Politikalar',
    method: 'parliament',
    costTreasury: 95,
    costBureaucracy: 14,
    description:
      'Kodlama, bilim ve mesleki eğitimi merkeze alan kapsamlı eğitim dönüşümü başlatır; uzun vadede teknoloji üretimini katlar.',
    effects: {
      techDelta: 8,
      unemploymentDelta: -0.9,
      stabilityDelta: 3,
      polarizationDelta: 3,
    },
    stance: { ruling: 0.9, coalition: 0.86, mainOpposition: -0.25, nationalist: 0.35, minorOpposition: -0.3 },
  },
  {
    id: 'gov_youth_tech_scholarship',
    name: 'Gençlik İstihdamı ve Teknoloji Bursu Kararnamesi',
    category: 'Sosyal Politikalar',
    method: 'decree',
    costTreasury: 80,
    costBureaucracy: 8,
    description:
      'İlk kez işe giren gençlerin sigorta primlerini 2 yıl devlet karşılar; üniversite öğrencilerine yerli teknoloji bursu verir.',
    effects: {
      unemploymentDelta: -1.6,
      supportDelta: 6,
      techDelta: 5,
      polarizationDelta: -3,
    },
    stance: { ruling: 0.96, coalition: 0.92, mainOpposition: 0.88, nationalist: 0.9, minorOpposition: 0.85 },
  },
  {
    id: 'gov_health_staff_protection',
    name: 'Sağlıkta Şiddeti Önleme ve Şehir Hastaneleri Yasası',
    category: 'Sosyal Politikalar',
    method: 'parliament',
    costTreasury: 110,
    costBureaucracy: 10,
    description:
      'Sağlık çalışanlarının özlük haklarını ve güvenliğini güçlendirir; taşra hastanelerinde uzman hekim açığını kapatır.',
    effects: {
      supportDelta: 6,
      stabilityDelta: 5,
      polarizationDelta: -4,
    },
    stance: { ruling: 0.95, coalition: 0.94, mainOpposition: 0.9, nationalist: 0.92, minorOpposition: 0.88 },
  },
  {
    id: 'gov_family_population_fund',
    name: 'Aile ve Nüfus Dinamizmi Destek Fonu',
    category: 'Sosyal Politikalar',
    method: 'decree',
    costTreasury: 90,
    costBureaucracy: 8,
    description:
      'Yeni evlenen çiftlere faizsiz kredi, çocuk bakım desteği ve kreş seferberliği sağlayarak demografik büyümeyi korur.',
    effects: {
      supportDelta: 5,
      stabilityDelta: 3,
      monthlySupport: 1,
    },
    stance: { ruling: 0.96, coalition: 0.95, mainOpposition: 0.65, nationalist: 0.85, minorOpposition: 0.6 },
  },
  {
    id: 'gov_labor_union_framework',
    name: 'Sendikal Haklar ve Toplu Sözleşme Kanunu',
    category: 'Sosyal Politikalar',
    method: 'parliament',
    costTreasury: 60,
    costBureaucracy: 12,
    description:
      'Özel sektör ve kamu çalışanlarının örgütlenme barajını düşürür, iş güvenliği denetimlerini sıkılaştırır.',
    effects: {
      supportDelta: 6,
      polarizationDelta: -6,
      monthlyTreasury: -8,
    },
    stance: { ruling: 0.58, coalition: 0.45, mainOpposition: 0.94, nationalist: 0.6, minorOpposition: 0.92 },
  },

  // ==================== 5. DIŞ POLİTİKA & GÖÇ (6) ====================
  {
    id: 'gov_border_deportation_law',
    name: 'Sınır Güvenliği ve Sınır Dışı Yasası',
    category: 'Dış Politika & Göç',
    method: 'parliament',
    costTreasury: 105,
    costBureaucracy: 15,
    description:
      'Düzensiz göçmenlerin hızlı sınır dışı edilmesini, sınır hattına akıllı sensör duvarı ve İHA devriyesi kurulmasını yasalaştırır.',
    effects: {
      securityDelta: 12,
      supportDelta: 9,
      stabilityDelta: 5,
      polarizationDelta: -5,
      diplomacyDelta: -4,
    },
    stance: { ruling: 0.86, coalition: 0.92, mainOpposition: 0.72, nationalist: 0.98, minorOpposition: -0.45 },
  },
  {
    id: 'gov_migrant_integration_protocol',
    name: 'Gönüllü Geri Dönüş ve Bölgesel İskan Protokolü',
    category: 'Dış Politika & Göç',
    method: 'decree',
    costTreasury: 85,
    costBureaucracy: 10,
    description:
      'Sınır ötesi güvenli bölgelerde konut ve altyapı kurarak kademeli ve onurlu geri dönüş sürecini hızlandırır.',
    effects: {
      securityDelta: 6,
      supportDelta: 5,
      diplomacyDelta: 4,
      stabilityDelta: 3,
    },
    stance: { ruling: 0.92, coalition: 0.9, mainOpposition: 0.5, nationalist: 0.65, minorOpposition: 0.2 },
  },
  {
    id: 'gov_blue_homeland_doctrine',
    name: 'Mavi Vatan Deniz Yetki Alanları Bildirgesi',
    category: 'Dış Politika & Göç',
    method: 'parliament',
    costTreasury: 70,
    costBureaucracy: 12,
    description:
      'Doğu Akdeniz ve Ege kıta sahanlığında hidrokarbon arama ve deniz güvenliği egemenliğini meclis kararıyla tescil eder.',
    effects: {
      militaryDelta: 5,
      supportDelta: 7,
      securityDelta: 5,
      diplomacyDelta: -5,
    },
    stance: { ruling: 0.98, coalition: 0.99, mainOpposition: 0.82, nationalist: 0.99, minorOpposition: 0.15 },
  },
  {
    id: 'gov_customs_union_upgrade',
    name: 'Gümrük Birliği ve Serbest Ticaret Güncellemesi',
    category: 'Dış Politika & Göç',
    method: 'parliament',
    costTreasury: 60,
    costBureaucracy: 14,
    description:
      'Avrupa ve Avrasya ticaret koridorlarında tarife engellerini kaldırarak ihracat hacmini ve döviz girişini yükseltir.',
    effects: {
      treasuryDelta: 125,
      diplomacyDelta: 8,
      inflationDelta: -1.2,
      monthlyTreasury: 20,
    },
    stance: { ruling: 0.86, coalition: 0.68, mainOpposition: 0.85, nationalist: 0.55, minorOpposition: 0.72 },
  },
  {
    id: 'gov_energy_corridor_act',
    name: 'Uluslararası Enerji Koridoru ve Gaz Merkezi Kanunu',
    category: 'Dış Politika & Göç',
    method: 'parliament',
    costTreasury: 130,
    costBureaucracy: 12,
    description:
      'Ülkeyi bölgesel doğalgaz ve elektrik ticaret merkezine dönüştüren boru hattı transit ve depolama anlaşmalarını onaylar.',
    effects: {
      treasuryDelta: 110,
      diplomacyDelta: 6,
      stabilityDelta: 4,
      monthlyTreasury: 26,
    },
    stance: { ruling: 0.96, coalition: 0.94, mainOpposition: 0.74, nationalist: 0.85, minorOpposition: 0.55 },
  },
  {
    id: 'gov_citizenship_investment_rev',
    name: 'Yatırım Vatandaşlığı ve Stratejik Vize Revizyonu',
    category: 'Dış Politika & Göç',
    method: 'decree',
    costTreasury: 20,
    costBureaucracy: 9,
    description:
      'Gayrimenkul yoluyla vatandaşlık şartlarını sıkılaştırır, yalnızca yüksek teknoloji ve sanayi yatırımcılarına nitelikli vize açar.',
    effects: {
      supportDelta: 6,
      polarizationDelta: -4,
      securityDelta: 4,
      techDelta: 3,
    },
    stance: { ruling: 0.85, coalition: 0.88, mainOpposition: 0.86, nationalist: 0.95, minorOpposition: 0.6 },
  },

  // ==================== 6. SAVUNMA & TEKNOLOJİ (7) ====================
  {
    id: 'gov_conscription_duration',
    name: 'Zorunlu Askerlik Süresi ve Bedelli Değişikliği',
    category: 'Savunma & Teknoloji',
    method: 'parliament',
    costTreasury: 45,
    costBureaucracy: 12,
    description:
      'Zorunlu askerlik süresini modern seferberlik doktrinine göre yeniden düzenler, profesyonel kadrolara kaynak aktarır.',
    effects: {
      militaryDelta: 6,
      treasuryDelta: 95,
      supportDelta: 4,
      securityDelta: 4,
    },
    stance: { ruling: 0.88, coalition: 0.82, mainOpposition: 0.45, nationalist: 0.6, minorOpposition: 0.2 },
  },
  {
    id: 'gov_domestic_defense_incentive',
    name: 'Yerli Savunma Sanayii Teşvik Kanunu',
    category: 'Savunma & Teknoloji',
    method: 'parliament',
    costTreasury: 140,
    costBureaucracy: 12,
    description:
      'İHA/SİHA, radar, füze ve zırhlı araç üreticilerine Ar-Ge vergi muafiyeti ve ihracat garantisi tanır.',
    effects: {
      militaryDelta: 10,
      techDelta: 9,
      securityDelta: 6,
      supportDelta: 5,
      monthlyTreasury: 16,
    },
    stance: { ruling: 0.98, coalition: 0.99, mainOpposition: 0.8, nationalist: 0.96, minorOpposition: 0.25 },
  },
  {
    id: 'gov_fighter_space_fund',
    name: '5. Nesil Savaş Uçağı ve Milli Uzay Ajansı Fonu',
    category: 'Savunma & Teknoloji',
    method: 'parliament',
    costTreasury: 190,
    costBureaucracy: 14,
    description:
      'Yerli muharip uçak seri üretimi, uydu fırlatma rampası ve yerli jet motoru programı için uzun vadeli bütçe oluşturur.',
    effects: {
      militaryDelta: 12,
      techDelta: 12,
      supportDelta: 6,
      diplomacyDelta: 3,
    },
    stance: { ruling: 0.96, coalition: 0.98, mainOpposition: 0.72, nationalist: 0.94, minorOpposition: 0.3 },
  },
  {
    id: 'gov_professional_army_act',
    name: 'Tam Profesyonel Ordu ve Komando Tugayları Yasası',
    category: 'Savunma & Teknoloji',
    method: 'parliament',
    costTreasury: 135,
    costBureaucracy: 14,
    description:
      'Sınır ötesi ve meskun mahal harekatları için yüksek eğitimli tam profesyonel komando ve mekanize tugayları büyütür.',
    effects: {
      militaryDelta: 11,
      securityDelta: 8,
      unemploymentDelta: -0.8,
      monthlyTreasury: -14,
    },
    stance: { ruling: 0.92, coalition: 0.95, mainOpposition: 0.65, nationalist: 0.9, minorOpposition: -0.1 },
  },
  {
    id: 'gov_nuclear_rare_earth',
    name: 'Nükleer Enerji ve Nadir Toprak Elementleri Kanunu',
    category: 'Savunma & Teknoloji',
    method: 'parliament',
    costTreasury: 160,
    costBureaucracy: 15,
    description:
      'Stratejik bor, toryum ve nadir toprak rezervlerinin ulusal işleme tesislerini ve yeni nükleer enerji santrallerini yetkilendirir.',
    effects: {
      techDelta: 8,
      stabilityDelta: 4,
      inflationDelta: -1.1,
      monthlyTreasury: 24,
    },
    stance: { ruling: 0.94, coalition: 0.9, mainOpposition: 0.3, nationalist: 0.75, minorOpposition: -0.2 },
  },
  {
    id: 'gov_semiconductor_chip_act',
    name: 'Ulusal Yarı İletken ve Çip Üretim Üssü Kararnamesi',
    category: 'Savunma & Teknoloji',
    method: 'decree',
    costTreasury: 145,
    costBureaucracy: 11,
    description:
      'Savunma ve otomotiv elektroniği için yerli çip dökümhanesi ve sensör fabrikası kurulmasını doğrudan finanse eder.',
    effects: {
      techDelta: 11,
      unemploymentDelta: -0.7,
      militaryDelta: 4,
      monthlyTreasury: 14,
    },
    stance: { ruling: 0.96, coalition: 0.95, mainOpposition: 0.88, nationalist: 0.92, minorOpposition: 0.8 },
  },
  {
    id: 'gov_civil_defense_disaster',
    name: 'Sivil Savunma ve Ulusal Afet Seferberlik Yasası',
    category: 'Savunma & Teknoloji',
    method: 'decree',
    costTreasury: 110,
    costBureaucracy: 10,
    description:
      'Deprem erken uyarı ağı, AFAD lojistik üsleri ve tüm illerde güçlendirilmiş sivil savunma sığınaklarını kurar.',
    effects: {
      stabilityDelta: 7,
      securityDelta: 6,
      supportDelta: 6,
      polarizationDelta: -4,
    },
    stance: { ruling: 0.98, coalition: 0.98, mainOpposition: 0.95, nationalist: 0.96, minorOpposition: 0.92 },
  },
];

/**
 * Builds realistic 2026 parliamentary seat distribution for the selected country.
 * Turkey uses exact 600-seat TBMM arithmetic (301 simple majority, 360 referendum, 400 constitutional).
 */
export function getInitialParliamentSeats(country: CountryData): ParliamentPartySeat[] {
  if (country.id === 'TUR') {
    return [
      { id: 'akp', name: 'AK Parti', shortName: 'AKP', seats: 268, color: '#f59e0b', bloc: 'ruling' },
      { id: 'chp', name: 'Cumhuriyet Halk Partisi', shortName: 'CHP', seats: 130, color: '#ef4444', bloc: 'mainOpposition' },
      { id: 'dem', name: 'DEM Parti', shortName: 'DEM', seats: 57, color: '#a855f7', bloc: 'minorOpposition' },
      { id: 'mhp', name: 'Milliyetçi Hareket Partisi', shortName: 'MHP', seats: 50, color: '#b91c1c', bloc: 'coalition' },
      { id: 'iyi', name: 'İYİ Parti', shortName: 'İYİ', seats: 30, color: '#38bdf8', bloc: 'nationalist' },
      { id: 'yyg', name: 'Yeni Yol (SP-DEVA-GP)', shortName: 'YYG', seats: 24, color: '#10b981', bloc: 'minorOpposition' },
      { id: 'yrp', name: 'Yeniden Refah Partisi', shortName: 'YRP', seats: 5, color: '#eab308', bloc: 'coalition' },
      { id: 'ind', name: 'Bağımsız / Diğer', shortName: 'DİĞ', seats: 36, color: '#64748b', bloc: 'minorOpposition' },
    ];
  }

  if (country.id === 'USA') {
    return [
      { id: 'gop', name: 'Cumhuriyetçi Parti', shortName: 'GOP', seats: 222, color: '#ef4444', bloc: 'ruling' },
      { id: 'dem_us', name: 'Demokrat Parti', shortName: 'DEM', seats: 211, color: '#3b82f6', bloc: 'mainOpposition' },
      { id: 'ind_us', name: 'Bağımsızlar', shortName: 'BAĞ', seats: 2, color: '#94a3b8', bloc: 'minorOpposition' },
    ];
  }

  if (country.id === 'DEU') {
    return [
      { id: 'cdu', name: 'CDU / CSU', shortName: 'CDU', seats: 208, color: '#38bdf8', bloc: 'ruling' },
      { id: 'spd', name: 'SPD (Koalisyon)', shortName: 'SPD', seats: 120, color: '#ef4444', bloc: 'coalition' },
      { id: 'afd', name: 'AfD', shortName: 'AfD', seats: 152, color: '#60a5fa', bloc: 'nationalist' },
      { id: 'grune', name: 'Yeşiller', shortName: 'YEŞ', seats: 85, color: '#22c55e', bloc: 'mainOpposition' },
      { id: 'linke', name: 'Die Linke / Diğer', shortName: 'DİĞ', seats: 65, color: '#a855f7', bloc: 'minorOpposition' },
    ];
  }

  if (country.id === 'FRA') {
    return [
      { id: 'ens', name: 'Ensemble (Merkez)', shortName: 'ENS', seats: 168, color: '#eab308', bloc: 'ruling' },
      { id: 'lr', name: 'Cumhuriyetçiler', shortName: 'LR', seats: 66, color: '#38bdf8', bloc: 'coalition' },
      { id: 'nfp', name: 'Yeni Halk Cephesi', shortName: 'NFP', seats: 193, color: '#ef4444', bloc: 'mainOpposition' },
      { id: 'rn', name: 'Ulusal Birlik (RN)', shortName: 'RN', seats: 142, color: '#6366f1', bloc: 'nationalist' },
      { id: 'div', name: 'Bağımsızlar', shortName: 'DİĞ', seats: 8, color: '#64748b', bloc: 'minorOpposition' },
    ];
  }

  if (country.id === 'GBR') {
    return [
      { id: 'lab', name: 'İşçi Partisi', shortName: 'LAB', seats: 404, color: '#ef4444', bloc: 'ruling' },
      { id: 'con', name: 'Muhafazakar Parti', shortName: 'CON', seats: 121, color: '#3b82f6', bloc: 'mainOpposition' },
      { id: 'ld', name: 'Liberal Demokratlar', shortName: 'LD', seats: 72, color: '#f59e0b', bloc: 'minorOpposition' },
      { id: 'ref', name: 'Reform UK / Diğer', shortName: 'DİĞ', seats: 53, color: '#38bdf8', bloc: 'nationalist' },
    ];
  }

  // Generic realistic 500-seat parliament derived from partyShares if available
  const shares = country.partyShares ?? [
    { name: country.rulingParty, share: 52, color: '#eab308' },
    { name: country.oppositionParties[0] ?? 'Ana Muhalefet', share: 31, color: '#38bdf8' },
    { name: country.oppositionParties[1] ?? 'Diğer Partiler', share: 17, color: '#94a3b8' },
  ];
  const total = 500;
  let assigned = 0;
  return shares.map((s, idx) => {
    const seats =
      idx === shares.length - 1
        ? Math.max(1, total - assigned)
        : Math.max(1, Math.round((s.share / 100) * total));
    assigned += seats;
    const bloc =
      idx === 0
        ? 'ruling'
        : idx === 1
          ? 'mainOpposition'
          : idx === 2
            ? 'coalition'
            : 'minorOpposition';
    return {
      id: `p_${idx}`,
      name: s.name,
      shortName: s.name.slice(0, 4).toUpperCase(),
      seats,
      color: s.color,
      bloc,
    };
  });
}

export function getParliamentTitle(countryId: string): string {
  switch (countryId) {
    case 'TUR':
      return 'TBMM (Türkiye Büyük Millet Meclisi)';
    case 'USA':
      return 'ABD Kongresi (Temsilciler Meclisi)';
    case 'DEU':
      return 'Federal Meclis (Bundestag)';
    case 'FRA':
      return 'Fransa Ulusal Meclisi';
    case 'GBR':
      return 'Birleşik Krallık Avam Kamarası';
    case 'RUS':
      return 'Rusya Devlet Duması';
    default:
      return 'Ulusal Parlamento';
  }
}

export function getInitialNationalIndices(country: CountryData): NationalIndices {
  if (country.id === 'TUR') {
    return {
      unemployment: 8.8,
      polarization: 56,
      internalSecurity: 76,
    };
  }
  return {
    unemployment: Number(Math.max(3.2, Math.min(18.5, 11.5 - country.stability * 0.07)).toFixed(1)),
    polarization: Math.max(18, Math.min(82, 85 - Math.round(country.stability * 0.65))),
    internalSecurity: Math.max(35, Math.min(96, Math.round(country.stability * 0.65 + country.intelNetwork * 0.35))),
  };
}

/**
 * 10 full cabinet ministries with 2026 real Turkish ministers (localized automatically for other nations)
 * and bespoke operational, procurement, recruitment, and project actions per ministry.
 */
export const MINISTRY_DEPARTMENTS: MinistryDepartmentDef[] = [
  {
    id: 'interior',
    name: 'İçişleri Bakanlığı',
    shortName: 'İçişleri',
    turkishMinister2026: 'Ali Yerlikaya',
    genericTitle: 'İçişleri Bakanı',
    mission: 'Emniyet, Jandarma ve Sahil Güvenlik üzerinden ülke geneli asayiş, organize suç ve terörle mücadele.',
    accentColor: '#38BDF8',
    subUnits: [
      { id: 'egm', name: 'Emniyet Genel Müdürlüğü', role: '81 İl Asayiş & Özel Harekat', baseReadiness: 82 },
      { id: 'jgk', name: 'Jandarma Genel Komutanlığı', role: 'Kırsal Güvenlik & KOM', baseReadiness: 85 },
      { id: 'sgk', name: 'Sahil Güvenlik Komutanlığı', role: 'Mavi Vatan & Göç Kontrolü', baseReadiness: 78 },
    ],
    actions: [
      {
        id: 'int_op_crime',
        ministryId: 'interior',
        name: 'Organize Suç ve Çete Operasyonu (Mahzen)',
        tag: 'Operasyon',
        description: 'EGM ve Jandarma KOM birimleriyle 81 ilde eşzamanlı organize suç örgütü ve uyuşturucu şebekesi baskını.',
        costTreasury: 65,
        costIntel: 4,
        effects: { securityDelta: 8, supportDelta: 5, stabilityDelta: 4, polarizationDelta: -3 },
      },
      {
        id: 'int_op_terror',
        ministryId: 'interior',
        name: 'Sınır İçi Terörle Mücadele Harekatı (Kıran)',
        tag: 'Operasyon',
        description: 'Jandarma Özel Harekat (JÖH) ve Polis Özel Harekat (PÖH) ile kırsal ve sınır hattında kapsamlı güvenlik harekatı.',
        costTreasury: 85,
        costIntel: 6,
        effects: { securityDelta: 11, stabilityDelta: 6, supportDelta: 4, militaryDelta: 2 },
      },
      {
        id: 'int_buy_armor_uav',
        ministryId: 'interior',
        name: 'Zırhlı Araç, İHA ve KGYS/MOBESE Alımı',
        tag: 'Alım & Tedarik',
        description: 'Ejder Yalçın/Kirpi zırhlıları, yerli keşif İHA\'ları ve yapay zeka destekli şehir izleme kameraları tedarik eder.',
        costTreasury: 120,
        maxExecutions: 4,
        effects: { securityDelta: 7, intelDelta: 6, techDelta: 2, ministryLevelDelta: 1 },
      },
      {
        id: 'int_recruit_staff',
        ministryId: 'interior',
        name: 'Polis, Jandarma ve Sahil Güvenlik Personel Alımı',
        tag: 'Personel',
        description: 'Yeni 15.000 emniyet, jandarma uzman erbaş ve sahil güvenlik personeli istihdam ederek devriye kapasitesini artırır.',
        costTreasury: 90,
        costManpower: 3500,
        maxExecutions: 4,
        effects: { securityDelta: 6, unemploymentDelta: -0.7, stabilityDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'int_coast_border',
        ministryId: 'interior',
        name: 'Asayiş & Sahil Güvenlik Tedbir Paketi',
        tag: 'Tedbir',
        description: 'Kıyı şeridinde düzensiz göç önleme devriyelerini ve büyükşehir gece asayiş uygulamalarını üst seviyeye çıkarır.',
        costTreasury: 70,
        effects: { securityDelta: 6, supportDelta: 4, polarizationDelta: -2 },
      },
    ],
  },
  {
    id: 'defense',
    name: 'Milli Savunma Bakanlığı',
    shortName: 'Milli Savunma',
    turkishMinister2026: 'Yaşar Güler',
    genericTitle: 'Savunma Bakanı',
    mission: 'Silahlı Kuvvetlerin caydırıcılığı, stratejik silah tedariki ve sınır ötesi harekat hazırlığı.',
    accentColor: '#ef4444',
    subUnits: [
      { id: 'kkk', name: 'Kara Kuvvetleri', role: 'Mekanize & Komando Kolorduları', baseReadiness: 86 },
      { id: 'hvkk', name: 'Hava Kuvvetleri', role: 'Muharip Filo & Hava Savunma', baseReadiness: 80 },
      { id: 'dzkk', name: 'Deniz Kuvvetleri', role: 'Fırkateyn, Denizaltı & SİDA', baseReadiness: 83 },
    ],
    actions: [
      {
        id: 'def_buy_siha_kaan',
        ministryId: 'defense',
        name: 'SİHA Filosu & Çelik Kubbe Hava Savunma Tedariki',
        tag: 'Alım & Tedarik',
        description: 'SİPER/HİSAR hava savunma bataryaları ile Akıncı/TB3 taarruz İHA filolarını envantere katar.',
        costTreasury: 160,
        maxExecutions: 4,
        effects: { militaryDelta: 9, securityDelta: 5, techDelta: 4, ministryLevelDelta: 1 },
      },
      {
        id: 'def_buy_altay',
        ministryId: 'defense',
        name: 'Ana Muharebe Tankı & Fırtına Obüs Modernizasyonu',
        tag: 'Alım & Tedarik',
        description: 'Zırhlı tugaylara yeni nesil yerli tank ve akıllı topçu mühimmatı sevkiyatı gerçekleştirir.',
        costTreasury: 145,
        maxExecutions: 4,
        effects: { militaryDelta: 8, stabilityDelta: 2, ministryLevelDelta: 1 },
      },
      {
        id: 'def_navy_milgem',
        ministryId: 'defense',
        name: 'MİLGEM Fırkateyn & Yeni Tip Denizaltı İnşası',
        tag: 'Proje',
        description: 'Donanmanın Doğu Akdeniz ve Karadeniz caydırıcılığını büyüten yerli savaş gemisi programını hızlandırır.',
        costTreasury: 175,
        maxExecutions: 3,
        effects: { militaryDelta: 10, diplomacyDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'def_joint_drill',
        ministryId: 'defense',
        name: 'Geniş Çaplı Müşterek Ordu Tatbikatı',
        tag: 'Operasyon',
        description: 'Kara, hava ve deniz unsurlarının koordinasyonunu test ederek komuta kabiliyetini ve uluslararası caydırıcılığı artırır.',
        costTreasury: 75,
        effects: { militaryDelta: 5, supportDelta: 3, securityDelta: 3 },
      },
    ],
  },
  {
    id: 'treasury',
    name: 'Hazine ve Maliye Bakanlığı',
    shortName: 'Hazine',
    turkishMinister2026: 'Mehmet Şimşek',
    genericTitle: 'Maliye Bakanı',
    mission: 'Fiyat istikrarı, kamu mali disiplini, uluslararası kredi notu ve vergi tahsilatı.',
    accentColor: '#EAB308',
    subUnits: [
      { id: 'gib', name: 'Gelir İdaresi Başkanlığı', role: 'Dijital Vergi Tahsilatı', baseReadiness: 79 },
      { id: 'masak', name: 'MASAK', role: 'Mali Suçları Araştırma', baseReadiness: 81 },
      { id: 'tcmb', name: 'Ekonomi Koordinasyon', role: 'Rezerv & Kur İstikrarı', baseReadiness: 74 },
    ],
    actions: [
      {
        id: 'trs_disinflation',
        ministryId: 'treasury',
        name: 'Mali Disiplin ve Enflasyonla Mücadele Programı',
        tag: 'Tedbir',
        description: 'Kamuda tasarruf tedbirleri ve sıkı para eşgüdümü ile enflasyon beklentilerini belirgin biçimde düşürür.',
        costTreasury: 50,
        effects: { inflationDelta: -3.4, stabilityDelta: 4, supportDelta: -2, diplomacyDelta: 3 },
      },
      {
        id: 'trs_tax_audit',
        ministryId: 'treasury',
        name: 'MASAK Kayıt Dışı Ekonomi & Vergi Operasyonu',
        tag: 'Operasyon',
        description: 'Büyük ölçekli vergi kaçağı ve kara para akışına karşı yapay zeka destekli mali denetim başlatır.',
        costTreasury: 35,
        effects: { treasuryDelta: 175, securityDelta: 3, supportDelta: 2, ministryLevelDelta: 1 },
      },
      {
        id: 'trs_gold_reserve',
        ministryId: 'treasury',
        name: 'Altın Rezervi ve Kredi Notu Takviyesi',
        tag: 'Proje',
        description: 'Merkez Bankası brüt rezervlerini güçlendirerek dış borçlanma maliyetini ve risk primini aşağı çeker.',
        costTreasury: 110,
        maxExecutions: 3,
        effects: { stabilityDelta: 6, inflationDelta: -1.5, gdpDelta: 35, ministryLevelDelta: 1 },
      },
      {
        id: 'trs_export_credit',
        ministryId: 'treasury',
        name: 'Üretim ve İstihdam Destek Kredi Paketi',
        tag: 'Proje',
        description: 'Reel sektöre hedefli yatırım kredisi açarak işsizliği azaltır ve GSYİH büyümesini hızlandırır.',
        costTreasury: 130,
        effects: { unemploymentDelta: -1.3, gdpDelta: 45, supportDelta: 4 },
      },
    ],
  },
  {
    id: 'foreign',
    name: 'Dışişleri Bakanlığı',
    shortName: 'Dışişleri',
    turkishMinister2026: 'Hakan Fidan',
    genericTitle: 'Dışişleri Bakanı',
    mission: 'Çok boyutlu diplomasi, bölgesel kriz arabuluculuğu, konsolosluk ağı ve uluslararası ittifaklar.',
    accentColor: '#60a5fa',
    subUnits: [
      { id: 'emb', name: 'Dış Temsilcilik Ağı', role: '260+ Büyükelçilik & Misyon', baseReadiness: 88 },
      { id: 'str', name: 'Stratejik Araştırmalar', role: 'Bölgesel Diplomasi & Kriz', baseReadiness: 84 },
    ],
    actions: [
      {
        id: 'for_summit',
        ministryId: 'foreign',
        name: 'Bölgesel Barış & Diplomasi Zirvesi Düzenle',
        tag: 'Operasyon',
        description: 'Başkentte uluslararası liderler zirvesi düzenleyerek diplomasi puanını ve devlet prestijini yükseltir.',
        costTreasury: 90,
        effects: { diplomacyDelta: 12, stabilityDelta: 3, supportDelta: 3 },
      },
      {
        id: 'for_embassies',
        ministryId: 'foreign',
        name: 'Yeni Büyükelçilikler ve Ticari Ataşelikler Aç',
        tag: 'Proje',
        description: 'Afrika, Asya ve Latin Amerika\'da yeni diplomatik temsilcilikler kurarak ticari ve diplomatik etkiyi genişletir.',
        costTreasury: 105,
        maxExecutions: 4,
        effects: { diplomacyDelta: 9, gdpDelta: 25, intelDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'for_public_diplo',
        ministryId: 'foreign',
        name: 'Uluslararası Lobi ve Kamu Diplomasisi Atağı',
        tag: 'Tedbir',
        description: 'Küresel düşünce kuruluşları ve uluslararası medyada ülkenin stratejik tezlerini güçlendirir.',
        costTreasury: 80,
        effects: { diplomacyDelta: 8, polarizationDelta: -2, intelDelta: 4 },
      },
    ],
  },
  {
    id: 'justice',
    name: 'Adalet Bakanlığı',
    shortName: 'Adalet',
    turkishMinister2026: 'Yılmaz Tunç',
    genericTitle: 'Adalet Bakanı',
    mission: 'Hukuk güvenliği, dijital UYAP yargı altyapısı, mahkeme kapasitesi ve infaz sistemi yönetimi.',
    accentColor: '#a78bfa',
    subUnits: [
      { id: 'uyap', name: 'UYAP Dijital Yargı', role: 'Elektronik Dava & Dosya Ağı', baseReadiness: 83 },
      { id: 'savci', name: 'Cumhuriyet Başsavcılıkları', role: 'Soruşturma & İhtisas Mahkemeleri', baseReadiness: 77 },
    ],
    actions: [
      {
        id: 'jus_uyap_ai',
        ministryId: 'justice',
        name: 'Yapay Zeka Destekli UYAP Hızlandırma Projesi',
        tag: 'Proje',
        description: 'Dava sürelerini %35 kısaltan dijital içtihat ve elektronik tebligat sistemini devreye alır.',
        costTreasury: 85,
        maxExecutions: 3,
        effects: { stabilityDelta: 5, securityDelta: 4, polarizationDelta: -3, ministryLevelDelta: 1 },
      },
      {
        id: 'jus_recruit_judges',
        ministryId: 'justice',
        name: 'Hakim, Savcı ve Adliye Personeli Alımı',
        tag: 'Personel',
        description: 'Yeni ihtisas mahkemeleri kurarak dosya birikimini eritir ve vatandaşın hukuk güvenliğini artırır.',
        costTreasury: 95,
        maxExecutions: 3,
        effects: { stabilityDelta: 5, supportDelta: 4, unemploymentDelta: -0.5, ministryLevelDelta: 1 },
      },
      {
        id: 'jus_anti_corruption',
        ministryId: 'justice',
        name: 'Yolsuzluk ve Mali Suçlar Özel Soruşturma Birimi',
        tag: 'Operasyon',
        description: 'Kamu ihaleleri ve mali suçlarda şeffaf yargı denetimi başlatarak toplumsal güveni güçlendirir.',
        costTreasury: 60,
        effects: { supportDelta: 6, polarizationDelta: -5, securityDelta: 5 },
      },
    ],
  },
  {
    id: 'education',
    name: 'Milli Eğitim Bakanlığı',
    shortName: 'Eğitim',
    turkishMinister2026: 'Yusuf Tekin',
    genericTitle: 'Eğitim Bakanı',
    mission: 'Nitelikli insan kaynağı, öğretmen istihdamı, STEM/teknoloji okulları ve mesleki eğitim.',
    accentColor: '#34d399',
    subUnits: [
      { id: 'stem', name: 'Fen & Teknoloji Liseleri', role: 'Mühendislik & Kodlama Altyapısı', baseReadiness: 76 },
      { id: 'meslek', name: 'Mesleki Teknik Eğitim', role: 'Sanayi İşgücü Yetiştirme', baseReadiness: 74 },
    ],
    actions: [
      {
        id: 'edu_stem_labs',
        ministryId: 'education',
        name: '81 İlde Yapay Zeka ve Robotik Laboratuvarı Kur',
        tag: 'Proje',
        description: 'Devlet okullarına yeni nesil bilgisayar, robotik ve yazılım atölyeleri kurarak uzun vadeli teknoloji sıçraması sağlar.',
        costTreasury: 115,
        maxExecutions: 4,
        effects: { techDelta: 9, supportDelta: 4, ministryLevelDelta: 1 },
      },
      {
        id: 'edu_teachers',
        ministryId: 'education',
        name: '25.000 Öğretmen Ataması ve Derslik Yatırımı',
        tag: 'Personel',
        description: 'Sınıf mevcutlarını düşürür, genç işsizliğini azaltır ve ailelerin hükümete güvenini yükseltir.',
        costTreasury: 125,
        maxExecutions: 4,
        effects: { supportDelta: 7, unemploymentDelta: -1.0, stabilityDelta: 4, ministryLevelDelta: 1 },
      },
      {
        id: 'edu_vocational',
        ministryId: 'education',
        name: 'OSB-Meslek Lisesi Doğrudan İstihdam Köprüsü',
        tag: 'Tedbir',
        description: 'Mezun öğrencilere sanayi bölgelerinde iş garantili teknik eğitim vererek nitelikli işgücü açığını kapatır.',
        costTreasury: 80,
        effects: { unemploymentDelta: -1.2, gdpDelta: 25, techDelta: 3 },
      },
    ],
  },
  {
    id: 'health',
    name: 'Sağlık Bakanlığı',
    shortName: 'Sağlık',
    turkishMinister2026: 'Kemal Memişoğlu',
    genericTitle: 'Sağlık Bakanı',
    mission: 'Şehir hastaneleri, yerli ilaç/aşı üretimi, acil sağlık filosu ve halk sağlığı güvenliği.',
    accentColor: '#2dd4bf',
    subUnits: [
      { id: 'sh', name: 'Şehir Hastaneleri Ağı', role: 'Yüksek Teknoloji Tedavi', baseReadiness: 84 },
      { id: 'acil', name: '112 Acil & Hava Ambulans', role: 'Hızlı Müdahale Filosu', baseReadiness: 82 },
    ],
    actions: [
      {
        id: 'hea_hospitals',
        ministryId: 'health',
        name: 'Yeni Şehir Hastanesi ve Yoğun Bakım Kapasitesi',
        tag: 'Proje',
        description: 'Bölgesel sağlık altyapısını modernize ederek randevu sürelerini kısaltır ve halk desteğini artırır.',
        costTreasury: 130,
        maxExecutions: 4,
        effects: { supportDelta: 7, stabilityDelta: 5, manpowerDelta: 3000, ministryLevelDelta: 1 },
      },
      {
        id: 'hea_pharma',
        ministryId: 'health',
        name: 'Yerli Biyoteknoloji, İlaç ve Aşı Üretim Tesisi',
        tag: 'Alım & Tedarik',
        description: 'Stratejik ilaçlarda dışa bağımlılığı azaltır, sağlık ihracatı ve Ar-Ge kapasitesini büyütür.',
        costTreasury: 115,
        maxExecutions: 3,
        effects: { techDelta: 6, gdpDelta: 20, stabilityDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'hea_staff_heli',
        ministryId: 'health',
        name: 'Hekim/Hemşire Alımı ve Ambulans Helikopter Filosu',
        tag: 'Personel',
        description: 'Kırsal bölgelerde acil müdahale süresini yarıya indirir ve sağlık personelini güçlendirir.',
        costTreasury: 95,
        effects: { supportDelta: 5, unemploymentDelta: -0.7, securityDelta: 2 },
      },
    ],
  },
  {
    id: 'industry',
    name: 'Sanayi ve Teknoloji Bakanlığı',
    shortName: 'Sanayi & Tek.',
    turkishMinister2026: 'Mehmet Fatih Kacır',
    genericTitle: 'Sanayi ve Teknoloji Bakanı',
    mission: 'Yüksek teknoloji üretimi, TOGG/elektrikli araç ekosistemi, Teknoparklar ve Milli Teknoloji Hamlesi.',
    accentColor: '#0ea5e9',
    subUnits: [
      { id: 'tubitak', name: 'TÜBİTAK & Teknoparklar', role: 'Milli Ar-Ge & Çip Tasarımı', baseReadiness: 82 },
      { id: 'osb', name: 'Organize Sanayi Bölgeleri', role: 'İhracat & Yüksek Teknoloji', baseReadiness: 80 },
    ],
    actions: [
      {
        id: 'ind_gigafactory',
        ministryId: 'industry',
        name: 'Elektrikli Araç & Batarya Gigafactory Yatırımı',
        tag: 'Proje',
        description: 'Yerli otomotiv ve batarya üretim kapasitesini ikiye katlayarak teknoloji ihracatında sıçrama yaratır.',
        costTreasury: 155,
        maxExecutions: 3,
        effects: { gdpDelta: 55, techDelta: 8, unemploymentDelta: -1.1, ministryLevelDelta: 1 },
      },
      {
        id: 'ind_chip_rd',
        ministryId: 'industry',
        name: 'Milli Çip ve Süper Bilgisayar Merkezi',
        tag: 'Alım & Tedarik',
        description: 'Savunma, yapay zeka ve telekom için yerli mikroişlemci laboratuvarları kurar.',
        costTreasury: 140,
        maxExecutions: 4,
        effects: { techDelta: 11, militaryDelta: 3, intelDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'ind_osb_expand',
        ministryId: 'industry',
        name: 'Yeni Mega Endüstri Bölgesi ve İhracat Teşviki',
        tag: 'Proje',
        description: 'Anadolu\'da yeni teknoloji yoğun OSB\'ler açarak kalıcı istihdam ve bütçe geliri oluşturur.',
        costTreasury: 120,
        effects: { unemploymentDelta: -1.4, gdpDelta: 40, supportDelta: 4 },
      },
    ],
  },
  {
    id: 'energy',
    name: 'Enerji ve Tabii Kaynaklar Bakanlığı',
    shortName: 'Enerji',
    turkishMinister2026: 'Alparslan Bayraktar',
    genericTitle: 'Enerji Bakanı',
    mission: 'Enerji bağımsızlığı, Karadeniz doğalgaz üretimi, yenilenebilir enerji, nükleer ve stratejik madenler.',
    accentColor: '#f97316',
    subUnits: [
      { id: 'tpao', name: 'TPAO Sondaj Filosu', role: 'Derin Deniz Doğalgaz & Petrol', baseReadiness: 85 },
      { id: 'yen', name: 'Yenilenebilir & Nükleer', role: 'Güneş, Rüzgar & Baz Yük', baseReadiness: 79 },
    ],
    actions: [
      {
        id: 'ene_drilling',
        ministryId: 'energy',
        name: 'Karadeniz & Gabar Yeni Sondaj Operasyonu',
        tag: 'Operasyon',
        description: 'Yerli doğalgaz ve petrol üretimini artırarak enerji ithalat faturasını ve cari açığı düşürür.',
        costTreasury: 145,
        maxExecutions: 4,
        effects: { treasuryDelta: 90, inflationDelta: -1.6, gdpDelta: 40, ministryLevelDelta: 1 },
      },
      {
        id: 'ene_solar_wind',
        ministryId: 'energy',
        name: 'YEKA Güneş ve Rüzgar Enerjisi Mega Sahaları',
        tag: 'Proje',
        description: 'Temiz elektrik üretim kapasitesini artırarak sanayi enerji maliyetlerini kalıcı olarak ucuzlatır.',
        costTreasury: 125,
        maxExecutions: 4,
        effects: { inflationDelta: -1.3, gdpDelta: 30, supportDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'ene_storage',
        ministryId: 'energy',
        name: 'Stratejik Doğalgaz Depolama & Şebeke Güçlendirme',
        tag: 'Alım & Tedarik',
        description: 'Kış ayları ve jeopolitik krizlere karşı yeraltı enerji rezerv kapasitesini maksimuma çıkarır.',
        costTreasury: 110,
        effects: { stabilityDelta: 5, securityDelta: 4, diplomacyDelta: 3 },
      },
    ],
  },
  {
    id: 'transport',
    name: 'Ulaştırma ve Altyapı Bakanlığı',
    shortName: 'Ulaştırma',
    turkishMinister2026: 'Abdulkadir Uraloğlu',
    genericTitle: 'Ulaştırma Bakanı',
    mission: 'Yüksek Hızlı Tren ağları, stratejik limanlar, Orta Koridor lojistiği ve 5G haberleşme omurgası.',
    accentColor: '#38bdf8',
    subUnits: [
      { id: 'tcdd', name: 'TCDD Yüksek Hızlı Tren', role: 'Ulusal Demiryolu & Lojistik', baseReadiness: 80 },
      { id: 'liman', name: 'Limanlar & 5G Omurga', role: 'Deniz Ticareti & Fiber Ağ', baseReadiness: 83 },
    ],
    actions: [
      {
        id: 'trn_yht',
        ministryId: 'transport',
        name: 'Yüksek Hızlı Tren (YHT) Yeni Hat İnşası',
        tag: 'Proje',
        description: 'Büyükşehirleri ve üretim merkezlerini birbirine bağlayan yeni hızlı tren ve yük koridorları açar.',
        costTreasury: 150,
        maxExecutions: 4,
        effects: { gdpDelta: 45, supportDelta: 6, unemploymentDelta: -1.0, ministryLevelDelta: 1 },
      },
      {
        id: 'trn_ports',
        ministryId: 'transport',
        name: 'Stratejik Konteyner Limanı & Orta Koridor Üssü',
        tag: 'Proje',
        description: 'Akdeniz ve Karadeniz ticaret hacmini katlayarak ülkeyi kıtalararası lojistik merkezi yapar.',
        costTreasury: 135,
        maxExecutions: 3,
        effects: { gdpDelta: 50, treasuryDelta: 65, diplomacyDelta: 3, ministryLevelDelta: 1 },
      },
      {
        id: 'trn_5g_fiber',
        ministryId: 'transport',
        name: 'Ulusal 5G ve Fiber Haberleşme Omurgası',
        tag: 'Alım & Tedarik',
        description: '81 ilde yüksek hızlı 5G ve yerli uydu haberleşmesi kurarak dijital ekonomiyi hızlandırır.',
        costTreasury: 110,
        maxExecutions: 3,
        effects: { techDelta: 7, securityDelta: 3, supportDelta: 4, ministryLevelDelta: 1 },
      },
    ],
  },
];

export function getMinisterDisplayName(dept: MinistryDepartmentDef, countryId: string): string {
  if (countryId === 'TUR') {
    return dept.turkishMinister2026;
  }
  const overrides: Record<string, Partial<Record<MinistryId, string>>> = {
    USA: {
      interior: 'Kristi Noem',
      defense: 'Pete Hegseth',
      treasury: 'Scott Bessent',
      foreign: 'Marco Rubio',
      justice: 'Pam Bondi',
      education: 'Linda McMahon',
      health: 'Robert F. Kennedy Jr.',
      industry: 'Howard Lutnick',
      energy: 'Chris Wright',
      transport: 'Sean Duffy',
    },
    DEU: {
      interior: 'Alexander Dobrindt',
      defense: 'Boris Pistorius',
      treasury: 'Lars Klingbeil',
      foreign: 'Johann Wadephul',
      justice: 'Stefanie Hubig',
    },
    FRA: {
      interior: 'Bruno Retailleau',
      defense: 'Sébastien Lecornu',
      treasury: 'Éric Lombard',
      foreign: 'Jean-Noël Barrot',
      justice: 'Gérald Darmanin',
    },
    GBR: {
      interior: 'Yvette Cooper',
      defense: 'John Healey',
      treasury: 'Rachel Reeves',
      foreign: 'David Lammy',
      justice: 'Shabana Mahmood',
    },
    RUS: {
      interior: 'Vladimir Kolokoltsev',
      defense: 'Andrey Belousov',
      treasury: 'Anton Siluanov',
      foreign: 'Sergey Lavrov',
      energy: 'Sergey Tsivilyov',
    },
  };
  return overrides[countryId]?.[dept.id] ?? `${dept.shortName} Bakanı`;
}

export function getInitialMinistryBudgets(): Record<MinistryId, number> {
  return {
    interior: 65,
    defense: 75,
    treasury: 60,
    foreign: 55,
    justice: 55,
    education: 60,
    health: 65,
    industry: 60,
    energy: 65,
    transport: 60,
  };
}

export function getInitialMinistryLevels(): Record<MinistryId, number> {
  return {
    interior: 1,
    defense: 1,
    treasury: 1,
    foreign: 1,
    justice: 1,
    education: 1,
    health: 1,
    industry: 1,
    energy: 1,
    transport: 1,
  };
}
