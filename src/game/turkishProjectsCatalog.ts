import type { InstitutionDef, MinistryKey } from './ministryData';

/** Verified Wikimedia Commons photographs for real-world strategic projects */
export const PROJECT_PHOTOS = {
  celikKubbe:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/U-s-service-members-stand-by-a-patriot-missile-battery-in-gaziantep-turkey.jpg/500px-U-s-service-members-stand-by-a-patriot-missile-battery-in-gaziantep-turkey.jpg',
  muradAesa:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/ILA_Berlin_2012_PD_193-2.JPG/500px-ILA_Berlin_2012_PD_193-2.JPG',
  korkut:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/ZSU-23-4-Camp-Pendleton.jpg/500px-ZSU-23-4-Camp-Pendleton.jpg',
  kaan:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/IMG-TAI-TFX.jpg/500px-IMG-TAI-TFX.jpg',
  anka3:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/H%C3%BCrjet%2C_Anka-3_ve_H%C3%BCrku%C5%9F.jpg/500px-H%C3%BCrjet%2C_Anka-3_ve_H%C3%BCrku%C5%9F.jpg',
  atak2:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/TAI_ATAK-2_Teknofest2019_%281%29.jpg/500px-TAI_ATAK-2_Teknofest2019_%281%29.jpg',
  tayfun:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/M57A1_Army_Tactical_Missile_System_missile.jpg/500px-M57A1_Army_Tactical_Missile_System_missile.jpg',
  atmaca:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Missile_Rocketsan_Teknofest2023_%281%29.jpg/500px-Missile_Rocketsan_Teknofest2023_%281%29.jpg',
  siper:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/%D0%91%D0%BE%D0%B9%D0%BE%D0%B2%D1%96_%D1%81%D1%82%D1%80%D1%96%D0%BB%D1%8C%D0%B1%D0%B8_%D0%B7%D0%B5%D0%BD%D1%96%D1%82%D0%BD%D0%B8%D1%85_%D1%80%D0%B0%D0%BA%D0%B5%D1%82%D0%BD%D0%B8%D1%85_%D0%BF%D1%96%D0%B4%D1%80%D0%BE%D0%B7%D0%B4%D1%96%D0%BB%D1%96%D0%B2_%D0%9F%D0%BE%D0%B2%D1%96%D1%82%D1%80%D1%8F%D0%BD%D0%B8%D1%85_%D0%A1%D0%B8%D0%BB_%D1%82%D0%B0_%D0%A1%D1%83%D1%85%D0%BE%D0%BF%D1%83%D1%82%D0%BD%D0%B8%D1%85_%D0%B2%D1%96%D0%B9%D1%81%D1%8C%D0%BA_%D0%97%D0%A1_%D0%A3%D0%BA%D1%80%D0%B0%D1%97%D0%BD%D0%B8_%2831894602128%29.jpg/500px-thumbnail.jpg',
  firtina:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/T-155F%C4%B1rt%C4%B1na_%281%29.jpg/500px-T-155F%C4%B1rt%C4%B1na_%281%29.jpg',
  mkeAmmo:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Firtina_obus_kzlsngr.JPG/500px-Firtina_obus_kzlsngr.JPG',
  tcmbDigital:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Central_Bank_of_the_Republic_of_Turkey_Tower%2C_Istanbul..jpg/500px-Central_Bank_of_the_Republic_of_Turkey_Tower%2C_Istanbul..jpg',
  tcmbGold:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Gold_bullion_2.jpg/500px-Gold_bullion_2.jpg',
  gibTax:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Ankara_from_bus_station.jpg/500px-Ankara_from_bus_station.jpg',
  egmKgys:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Interpolitex2015part4-33.jpg/500px-Interpolitex2015part4-33.jpg',
  egmCyber:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Datove_centrum_TCP.jpg/500px-Datove_centrum_TCP.jpg',
  jandarmaBorder:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Bangladesh_Army_Otokar_Cobra_%2823317168980%29.jpg/500px-Bangladesh_Army_Otokar_Cobra_%2823317168980%29.jpg',
  jandarmaUav:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Bayraktar_TB2_Runway.jpg/500px-Bayraktar_TB2_Runway.jpg',
  afad:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/AFAD_Ekipleri.JPG/500px-AFAD_Ekipleri.JPG',
  tikaTurkic:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/Flag_of_the_Organization_of_Turkic_States.svg/500px-Flag_of_the_Organization_of_Turkic_States.svg.png',
  tikaAfrica:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/T%C4%B0KA.JPG/500px-T%C4%B0KA.JPG',
  ytbDiplomacy:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Statue_of_Mustafa_Kemal_Atat%C3%BCrk%2C_Turkish_Embassy%2C_Washington%2C_D.C.jpg/500px-Statue_of_Mustafa_Kemal_Atat%C3%BCrk%2C_Turkish_Embassy%2C_Washington%2C_D.C.jpg',
  tubitakChip:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/ICC_2008_Poland_Silicon_Wafer_1_edit.png/500px-ICC_2008_Poland_Silicon_Wafer_1_edit.png',
  tubitakAi:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/IBM_Blue_Gene_P_supercomputer.jpg/500px-IBM_Blue_Gene_P_supercomputer.jpg',
  tuaMoon:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/T%C3%BCrksat_6A_maketi.jpg/500px-T%C3%BCrksat_6A_maketi.jpg',
  tpaoGabar:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/West_Texas_Pumpjack.JPG/500px-West_Texas_Pumpjack.JPG',
  tpaoSakarya:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Deep_Value_Driller_docked_at_Nedrev%C3%A5ge.jpg/500px-Deep_Value_Driller_docked_at_Nedrev%C3%A5ge.jpg',
  botasRare:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Boron_R105.jpg/500px-Boron_R105.jpg',
  botasGas:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/Trans-Anatolian_gas_pipeline.png/500px-Trans-Anatolian_gas_pipeline.png',
  tcddYht:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/HT80101.jpg/500px-HT80101.jpg',
  kgmHighway:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Yavuz_Sultan_Selim_Bridge1.JPG/500px-Yavuz_Sultan_Selim_Bridge1.JPG',
  tokiHousing:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Nef_Atak%C3%B6y_22.jpg/500px-Nef_Atak%C3%B6y_22.jpg',
  tokiGreen:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/Wind_turbines_in_Bozcaada.jpg/500px-Wind_turbines_in_Bozcaada.jpg',
  ogmForest:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/Thunder_Over_The_Empire_Airfest_2012_120519-F-EI671-001.jpg/500px-Thunder_Over_The_Empire_Airfest_2012_120519-F-EI671-001.jpg',
  tmoGap:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/63850_Eskin-Bozova-%C5%9Eanl%C4%B1urfa%2C_Turkey_-_panoramio_%281%29.jpg/500px-63850_Eskin-Bozova-%C5%9Eanl%C4%B1urfa%2C_Turkey_-_panoramio_%281%29.jpg',
  uyapJustice:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/PalaceOfJusticeIstanbul_%281%29.jpg/500px-PalaceOfJusticeIstanbul_%281%29.jpg',
  tusebVaccine:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Smallpox_vaccine.jpg/500px-Smallpox_vaccine.jpg',
  healthHospital:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Ba%C5%9Fak%C5%9FehirCityHospital_%281%29.jpg/500px-Ba%C5%9Fak%C5%9FehirCityHospital_%281%29.jpg',
  mebVocational:
    'https://upload.wikimedia.org/wikipedia/commons/8/8a/Automation_of_foundry_with_robot.jpg',
  mebFatih:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Contemporary_Computer_Lab.jpg/500px-Contemporary_Computer_Lab.jpg',
  tgaGobeklitepe:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/G%C3%B6bekli_Tepe%2C_Urfa.jpg/500px-G%C3%B6bekli_Tepe%2C_Urfa.jpg',
  familySupport:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Historical_peninsula_and_modern_skyline_of_Istanbul.jpg/500px-Historical_peninsula_and_modern_skyline_of_Istanbul.jpg',
  laborIndustry:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Togg_Showroom.jpg/500px-Togg_Showroom.jpg',
  youthTeknofest:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Teknofest_2019_entrance.jpg/500px-Teknofest_2019_entrance.jpg',
  // Expanded 2026 Turkey verified photos
  milgemIstif:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/TCG_Istanbul.jpg/500px-TCG_Istanbul.jpg',
  mildenSub:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/ROKS_Yun_Bonggil_%28SS_077%29_190605-N-SS370-0028.jpg/500px-ROKS_Yun_Bonggil_%28SS_077%29_190605-N-SS370-0028.jpg',
  altayTank:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Altay_Tank.jpg/500px-Altay_Tank.jpg',
  kizilelma:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Teknofest_%C4%B0stanbul_2023_%28cropped%29.jpg/500px-Teknofest_%C4%B0stanbul_2023_%28cropped%29.jpg',
  hurkus:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/TAI_H%C3%BCrku%C5%9F_Advanced_Trainer_A-C_Bourget_2017_%28remix%29.jpg/500px-TAI_H%C3%BCrku%C5%9F_Advanced_Trainer_A-C_Bourget_2017_%28remix%29.jpg',
  gokbey:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/TAI_T625_G%C3%B6kbey_TC-HLV.png/500px-TAI_T625_G%C3%B6kbey_TC-HLV.png',
  kargu:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/STM_Kargu.png/500px-STM_Kargu.png',
  akkuyu:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Akkuyu_Nuclear_Power_Plant.jpg/500px-Akkuyu_Nuclear_Power_Plant.jpg',
  igaAirport:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/%C4%B0stanbul_Yeni_Havaliman%C4%B1_airport_Dec_2019.jpg/500px-%C4%B0stanbul_Yeni_Havaliman%C4%B1_airport_Dec_2019.jpg',
  zengezurRail:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Baku-Tbilisi-Kars_Railway_Map.svg/500px-Baku-Tbilisi-Kars_Railway_Map.svg.png',
  toggBattery:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Togg_T10X_Grey.jpg/500px-Togg_T10X_Grey.jpg',
  shaleOil:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Frac_job_in_process.JPG/500px-Frac_job_in_process.JPG',
  umtasMissile:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Roketsan_display_in_Kyiv_01.jpg/500px-Roketsan_display_in_Kyiv_01.jpg',
  hursatSat:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/TaiIDEF2015_%288%29.JPG/500px-TaiIDEF2015_%288%29.JPG',
  yaktuUsv:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/FUTURE_MINE_HUNTING_SYSTEM_COMES_TO_CLYDE_MOD_45166088.jpg/500px-FUTURE_MINE_HUNTING_SYSTEM_COMES_TO_CLYDE_MOD_45166088.jpg',
  altugArmor:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/ParsScout6x6_%281%29.jpg/500px-ParsScout6x6_%281%29.jpg',
  ephesus:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Ephesus_Celsus_Library_Fa%C3%A7ade.jpg/500px-Ephesus_Celsus_Library_Fa%C3%A7ade.jpg',
  cappadocia:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Cappadocia_balloon_trip%2C_Ortahisar_Castle_%2811893715185%29.jpg/500px-Cappadocia_balloon_trip%2C_Ortahisar_Castle_%2811893715185%29.jpg',
  mersinPort:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Mersin_port_June_2006.jpg/500px-Mersin_port_June_2006.jpg',
  bosphorusBridge:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Bosphorus_Bridge_%281973%29_in_Istanbul.jpg/500px-Bosphorus_Bridge_%281973%29_in_Istanbul.jpg',
  adventNoc:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/NOC-IUPUI.jpg/500px-NOC-IUPUI.jpg',
  olympicStadium:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Istanbul_Atat%C3%BCrk_Olympic_Stadium_1.jpg/500px-Istanbul_Atat%C3%BCrk_Olympic_Stadium_1.jpg',
  agriHarvester:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Corn_combine_harvest_with_grain_cart-4.jpg/500px-Corn_combine_harvest_with_grain_cart-4.jpg',
  yusufeliDam:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Yusufeli_dam.jpg/500px-Yusufeli_dam.jpg',
  // Foreign major powers
  usaNgad:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/F-35A_flight_%28cropped%29.jpg/500px-F-35A_flight_%28cropped%29.jpg',
  usaArtemis:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Orion_Approaches_Moon_for_Outbound_Powered_Flyby.jpg/500px-Orion_Approaches_Moon_for_Outbound_Powered_Flyby.jpg',
  usaChips:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Aerial_photograph_of_Globalfoundries_Dresden.jpg/500px-Aerial_photograph_of_Globalfoundries_Dresden.jpg',
  usaFed:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Eccles_Building_%2826088200676%29.jpg/500px-Eccles_Building_%2826088200676%29.jpg',
  deuLeopard:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Leopard_2_A7V_313_Bad_Frankenhausen_2024.JPG/500px-Leopard_2_A7V_313_Bad_Frankenhausen_2024.JPG',
  deuRail:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/D%C3%BCsseldorf_Rath_DB_9003_omleiding_2_%2852219697326%29.jpg/500px-D%C3%BCsseldorf_Rath_DB_9003_omleiding_2_%2852219697326%29.jpg',
  chnJ20:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/J-20_at_CCAS2022_%2820220827103424%29.jpg/500px-J-20_at_CCAS2022_%2820220827103424%29.jpg',
  chnSpace:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Chinese_Tiangong_Space_Station.jpg/500px-Chinese_Tiangong_Space_Station.jpg',
  rusSu57:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Sukhoi_Design_Bureau%2C_054%2C_Sukhoi_T-50_%28Su-57_prototype%29_%2849581303977%29.jpg/500px-Sukhoi_Design_Bureau%2C_054%2C_Sukhoi_T-50_%28Su-57_prototype%29_%2849581303977%29.jpg',
  rusEnergy:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/NASA_FIRMS_2026-07-10_Yamal_LNG.png/500px-NASA_FIRMS_2026-07-10_Yamal_LNG.png',
  fraRafale:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rafale_-_RIAT_2009_%283751416421%29.jpg/500px-Rafale_-_RIAT_2009_%283751416421%29.jpg',
  gbrCarrier:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/HMS_Queen_Elizabeth_in_Gibraltar_-_2018_%2828386226189%29.jpg/500px-HMS_Queen_Elizabeth_in_Gibraltar_-_2018_%2828386226189%29.jpg',
} as const;

/**
 * Complete 2026 Republic of Türkiye Institutions & Real-World National Projects Catalog
 * Covering all 16 Ministries, 26 Institutions, and 112 Photo-Illustrated National Projects (4-6 per institution).
 */
export const TUR_INSTITUTIONS: Record<MinistryKey, InstitutionDef[]> = {
  // 1. Millî Savunma Bakanlığı (5 Institutions, 27 Flagship Projects)
  defense: [
    {
      id: 'inst_aselsan',
      name: 'ASELSAN',
      shortName: 'ASELSAN',
      role: 'Çelik Kubbe, AESA Radar, Elektronik Harp & Yönlendirilmiş Enerji',
      projects: [
        {
          id: 'proj_celik_kubbe',
          name: 'Çelik Kubbe Çok Katmanlı Hava Savunma Ağı',
          description:
            'KORKUT, HİSAR, SİPER ve tüm erken ihbar radarlarını yapay zekâ destekli tek komuta kontrol mimarisinde birleştiren sistemler sistemi.',
          imageUrl: PROJECT_PHOTOS.celikKubbe,
          fallbackTheme: 'missile',
          ppCost: 85,
          treasuryCost: 260,
          durationDays: 45,
          effects: [
            { label: '+15% Hava Savunma', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
            { label: '-1,4M/g Ağ İşletme', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 15, stabilityDelta: 4, dailyTreasuryDeltaFlat: -1.4 },
        },
        {
          id: 'proj_koral2',
          name: 'KORAL-2 Yeni Nesil Kara Konuşlu Elektronik Harp',
          description:
            'Düşman uzun menzilli hava savunma radarlarını uzak mesafeden körelten yeni nesil mobil elektronik destek ve taarruz sistemi.',
          imageUrl: PROJECT_PHOTOS.muradAesa,
          fallbackTheme: 'tech',
          ppCost: 70,
          treasuryCost: 190,
          durationDays: 35,
          effects: [
            { label: '+12% Elektronik Harp & Sinyal Baskılama', kind: 'positive' },
            { label: '+4% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 12, dailyTechPct: 4 },
        },
        {
          id: 'proj_ejderha_ad200',
          name: 'EJDERHA / AD 200 Yüksek Güçlü Elektromanyetik Anti-İHA',
          description:
            'Sürü dron ve kamikaze İHA tehditlerini mikrodalga elektromanyetik darbe ile anında etkisiz hâle getiren taktik savunma aracı.',
          imageUrl: PROJECT_PHOTOS.kargu,
          fallbackTheme: 'tech',
          ppCost: 60,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+14% Sürü Dron Savunması', kind: 'positive' },
            { label: '+3% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 10, dailyTechPct: 3 },
        },
        {
          id: 'proj_alp_radars',
          name: 'ALP-100G & ALP-300G Erken İhbar Radar Ağı',
          description:
            'Düşük görünürlüklü hedefleri ve balistik füzeleri yüzlerce kilometre öteden tespit eden mobil alçak ve uzun menzilli AESA radar ağı.',
          imageUrl: PROJECT_PHOTOS.adventNoc,
          fallbackTheme: 'missile',
          ppCost: 65,
          treasuryCost: 170,
          durationDays: 30,
          effects: [
            { label: '+15% Erken İhbar & Hedef Tespiti', kind: 'positive' },
            { label: '+3% İstikrar', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 11, stabilityDelta: 3 },
        },
        {
          id: 'proj_murad_aesa',
          name: 'MURAD AESA Radar & YILDIRIM-100 DIRCM',
          description:
            'F-16 ÖZGÜR, KAAN ve AKINCI platformlarına GaN tabanlı AESA burun radarı ile kızılötesi füze saptırıcı yönlendirilmiş lazer entegrasyonu.',
          imageUrl: PROJECT_PHOTOS.muradAesa,
          fallbackTheme: 'air',
          ppCost: 60,
          treasuryCost: 180,
          durationDays: 30,
          effects: [
            { label: '+10% Hava Muharebe Gücü', kind: 'positive' },
            { label: '+5% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 10, dailyTechPct: 5 },
        },
        {
          id: 'proj_korkut_gokdeniz',
          name: 'KORKUT & GÖKDENİZ Alçak İrtifa Yakın Hava Savunma',
          description:
            'ATOM 35 mm parçacıklı akıllı mühimmat kullanan kara ve deniz yakın hava savunma sistemleriyle seyir füzesi ve İHA koruması sağlar.',
          imageUrl: PROJECT_PHOTOS.korkut,
          fallbackTheme: 'armor',
          ppCost: 50,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+8% Kara & Deniz Savunması', kind: 'positive' },
            { label: '+2% İstikrar', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 8, stabilityDelta: 2 },
        },
      ],
    },
    {
      id: 'inst_tusas',
      name: 'TUSAŞ / TAI',
      shortName: 'TUSAŞ',
      role: 'KAAN 5. Nesil Savaş Uçağı, ANKA-3, Helikopter & Uydu Sistemleri',
      projects: [
        {
          id: 'proj_kaan_seri',
          name: 'KAAN Seri Üretim ve Özgün Motor Fazı (TF35000)',
          description:
            '5. nesil millî muharip uçak KAAN’ın blok-10 seri üretim hattını ve TEI/TRMotor özgün turbofan motor geliştirme fazını devreye alır.',
          imageUrl: PROJECT_PHOTOS.kaan,
          fallbackTheme: 'air',
          ppCost: 120,
          treasuryCost: 650,
          durationDays: 90,
          effects: [
            { label: '+25% Hava Üstünlüğü', kind: 'positive' },
            { label: '+10% Teknoloji Hızı', kind: 'positive' },
            { label: '-2,5M/g Filo Bakımı', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 25, dailyTechPct: 10, dailyTreasuryDeltaFlat: -2.5 },
        },
        {
          id: 'proj_anka3_mius',
          name: 'ANKA-3 Derin Darbe Hayalet SİHA',
          description:
            'Uçan kanat geometrisi, dahili silah istasyonu ve turbofan motoruyla düşman derinliğindeki kritik hedefleri vuran insansız taarruz uçağı.',
          imageUrl: PROJECT_PHOTOS.anka3,
          fallbackTheme: 'air',
          ppCost: 80,
          treasuryCost: 240,
          durationDays: 40,
          effects: [
            { label: '+16% Taarruz & Keşif Gücü', kind: 'positive' },
            { label: '+4% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 16, dailyTechPct: 4 },
        },
        {
          id: 'proj_atak2_helikopter',
          name: 'ATAK-2 Ağır Sınıf Taarruz Helikopteri',
          description:
            '11 ton sınıfı, 30 mm top ve 1.500 kg mühimmat kapasiteli ağır taarruz helikopteriyle zırhlı birliklere yüksek ateş desteği sağlar.',
          imageUrl: PROJECT_PHOTOS.atak2,
          fallbackTheme: 'air',
          ppCost: 70,
          treasuryCost: 200,
          durationDays: 35,
          effects: [{ label: '+14% Kara Desteği & Zırhlı İmha', kind: 'positive' }],
          modifiers: { militaryOutputPct: 14 },
        },
        {
          id: 'proj_hurkus2_gokbey',
          name: 'HÜRKUŞ-2 Eğitim Uçağı & GÖKBEY Genel Maksat Helikopteri',
          description:
            'Yeni nesil pilot eğitim filosu ve yerli TS1400 motorlu T625 GÖKBEY helikopterlerinin seri teslimatıyla hava harekât hazırlığını büyütür.',
          imageUrl: PROJECT_PHOTOS.hurkus,
          fallbackTheme: 'air',
          ppCost: 50,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+10% Pilot Eğitimi & Lojistik', kind: 'positive' },
            { label: '+3% İnsan Gücü Verimi', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 10, manpowerPct: 3 },
        },
        {
          id: 'proj_hursat_uydu',
          name: 'HÜRSAT Yeni Nesil Takım Uydu ve Uzay Gözlem Ağı',
          description:
            'Yüksek çözünürlüklü elektro-optik ve SAR radar uydularından oluşan millî takım uydu ağıyla küresel istihbarat ve haberleşme sağlar.',
          imageUrl: PROJECT_PHOTOS.hursatSat,
          fallbackTheme: 'space',
          ppCost: 75,
          treasuryCost: 210,
          durationDays: 40,
          effects: [
            { label: '+12% Uydu İstihbaratı', kind: 'positive' },
            { label: '+8% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 8, militaryOutputPct: 8, dailyPoliticalPowerFlat: 0.3 },
        },
      ],
    },
    {
      id: 'inst_roketsan',
      name: 'ROKETSAN',
      shortName: 'ROKETSAN',
      role: 'TAYFUN Balistik Füze, GÖKHAN Ramjet, SİPER & Hassas Mühimmat',
      projects: [
        {
          id: 'proj_tayfun_balistik',
          name: 'TAYFUN Balistik Füze & İHA-300 ER Havadan Fırlatılan Füze',
          description:
            'Yüksek süpersonik hızda stratejik hedefleri vuran karadan karaya TAYFUN ve AKINCI/AKSUNGUR uyumlu İHA-300 ER uzun menzil füzeleri.',
          imageUrl: PROJECT_PHOTOS.tayfun,
          fallbackTheme: 'missile',
          ppCost: 95,
          treasuryCost: 320,
          durationDays: 50,
          effects: [
            { label: '+20% Stratejik Caydırıcılık', kind: 'positive' },
            { label: '+15% Füze Gücü', kind: 'positive' },
            { label: '-1,5M/g Batarya İdamesi', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 20, dailyPoliticalPowerFlat: 0.4, dailyTreasuryDeltaFlat: -1.5 },
        },
        {
          id: 'proj_gokhan_ramjet',
          name: 'GÖKHAN Ramjet İtkili Uzun Menzilli Hava-Hava Füzesi',
          description:
            'Görüş ötesi hava muharebesinde yüksek kaçışsız bölge (NEZ) sağlayan millî ramjet motorlu üstün hava-hava füzesi.',
          imageUrl: PROJECT_PHOTOS.atmaca,
          fallbackTheme: 'missile',
          ppCost: 85,
          treasuryCost: 250,
          durationDays: 45,
          effects: [
            { label: '+16% Görüş Ötesi Hava Üstünlüğü', kind: 'positive' },
            { label: '+6% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 16, dailyTechPct: 6 },
        },
        {
          id: 'proj_siper_uzun_menzil',
          name: 'SİPER Ürün-1 & Ürün-2 Uzun Menzil Hava Savunma Füzesi',
          description:
            '150+ km menzilli SİPER Ürün-2 füzeleriyle stratejik tesisleri, üsleri ve kent merkezlerini yüksek irtifa tehditlerine karşı korur.',
          imageUrl: PROJECT_PHOTOS.siper,
          fallbackTheme: 'missile',
          ppCost: 80,
          treasuryCost: 240,
          durationDays: 40,
          effects: [
            { label: '+16% Yüksek İrtifa Hava Savunması', kind: 'positive' },
            { label: '+3% İstikrar', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 16, stabilityDelta: 3 },
        },
        {
          id: 'proj_akata_atmaca',
          name: 'AKATA Denizaltıdan Atılan Kapsüllü ATMACA',
          description:
            'Mavi Vatan’da denizaltıların torpido kovanlarından su üstü hedeflere 250+ km menzilden gizli gemisavar taarruzu gerçekleştirmesini sağlar.',
          imageUrl: PROJECT_PHOTOS.atmaca,
          fallbackTheme: 'missile',
          ppCost: 75,
          treasuryCost: 210,
          durationDays: 35,
          effects: [{ label: '+15% Denizaltı & Deniz Hakimiyeti', kind: 'positive' }],
          modifiers: { militaryOutputPct: 15 },
        },
        {
          id: 'proj_umtas_karaok',
          name: 'UMTAS-GM & KARAOK Tanksavar Füze Ailesi',
          description:
            'Genişletilmiş menzilli UMTAS-GM ve piyade tipi at-unut KARAOK tanksavar sistemleriyle zırhlı taarruzlara karşı üstün savunma kurar.',
          imageUrl: PROJECT_PHOTOS.umtasMissile,
          fallbackTheme: 'missile',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 25,
          effects: [{ label: '+11% Zırhlı İmha & Piyade Gücü', kind: 'positive' }],
          modifiers: { militaryOutputPct: 11 },
        },
        {
          id: 'proj_lg155_muhimmat',
          name: 'LG-155 Lazer Güdümlü Topçu Mühimmatı',
          description:
            'FIRTINA-2 obüslerinden atılan 155 mm lazer güdümlü mühimmat ile hareketli ve tahkimli hedeflere nokta vuruşu hassasiyeti kazandırır.',
          imageUrl: PROJECT_PHOTOS.mkeAmmo,
          fallbackTheme: 'armor',
          ppCost: 50,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+10% Topçu Vuruş Hassasiyeti', kind: 'positive' },
            { label: '+6% Mühimmat Tasarrufu', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 10, treasuryIncomePct: 2 },
        },
      ],
    },
    {
      id: 'inst_havelsan_stm',
      name: 'HAVELSAN & STM',
      shortName: 'HAVELSAN/STM',
      role: 'MİLGEM Fırkateyn, MİLDEN Denizaltı, ADVENT & Otonom Sürü Sistemleri',
      projects: [
        {
          id: 'proj_milgem_istif',
          name: 'MİLGEM İSTİF Sınıfı Fırkateynler (TCG İzmir, İzmit, İçel)',
          description:
            'MİDLAS dikey atım sistemi, CENK AESA radar ve ADVENT savaş yönetim sistemiyle donatılmış yerli fırkateyn serisinin hızlandırılmış inşası.',
          imageUrl: PROJECT_PHOTOS.milgemIstif,
          fallbackTheme: 'armor',
          ppCost: 90,
          treasuryCost: 420,
          durationDays: 60,
          effects: [
            { label: '+20% Deniz Harp Gücü', kind: 'positive' },
            { label: '+4% Tersane Kapasitesi', kind: 'positive' },
            { label: '-1,8M/g Donanma İdamesi', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 20, civilianSpeedPct: 4, dailyTreasuryDeltaFlat: -1.8 },
        },
        {
          id: 'proj_advent_bilge',
          name: 'ADVENT Ağ Destekli Savaş Yönetimi & BİLGE YZ',
          description:
            'Tüm deniz, hava ve kara unsurlarını ortak taktik resimde buluşturan ADVENT savaş yönetim sistemi ve yerli yapay zekâ karar desteği.',
          imageUrl: PROJECT_PHOTOS.adventNoc,
          fallbackTheme: 'tech',
          ppCost: 70,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+12% Müşterek Komuta & Siber Güç', kind: 'positive' },
            { label: '+8% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 12, dailyTechPct: 8 },
        },
        {
          id: 'proj_milden_denizalti',
          name: 'MİLDEN Millî Denizaltı İnşa Programı',
          description:
            'Gölcük Tersanesi’nde tam yerli tasarım ve havadan bağımsız tahrik (AIP) sistemiyle üretilen stratejik millî denizaltı sınıfı.',
          imageUrl: PROJECT_PHOTOS.mildenSub,
          fallbackTheme: 'armor',
          ppCost: 110,
          treasuryCost: 550,
          durationDays: 80,
          effects: [
            { label: '+24% Sualtı Caydırıcılığı', kind: 'positive' },
            { label: '+6% Teknoloji Hızı', kind: 'positive' },
            { label: '-2,2M/g Tersane Gideri', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 24, dailyTechPct: 6, dailyTreasuryDeltaFlat: -2.2 },
        },
        {
          id: 'proj_yaktu_datum',
          name: 'YAKTU SİDA & DATUM Millî Mini Denizaltı',
          description:
            'Silahlı insansız deniz araçları (SİDA) ve sığ sularda özel harekât kabiliyetli DATUM mini denizaltılarla kıyı savunmasını güçlendirir.',
          imageUrl: PROJECT_PHOTOS.yaktuUsv,
          fallbackTheme: 'armor',
          ppCost: 65,
          treasuryCost: 170,
          durationDays: 30,
          effects: [{ label: '+13% Asimetrik Deniz Savunması', kind: 'positive' }],
          modifiers: { militaryOutputPct: 13 },
        },
        {
          id: 'proj_baha_kargu_suru',
          name: 'BAHA Otonom İHA & KARGU-2 Sürü Dron Mimarisi',
          description:
            'Bulut altı otonom keşif aracı BAHA ve yapay zekâyla koordineli sürü saldırısı yapabilen KARGU kamikaze dron filolarını sahaya sürer.',
          imageUrl: PROJECT_PHOTOS.kargu,
          fallbackTheme: 'air',
          ppCost: 55,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+11% Taktik Sürü Dron Gücü', kind: 'positive' },
            { label: '+4% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 11, dailyTechPct: 4 },
        },
      ],
    },
    {
      id: 'inst_bmc_baykar_mke',
      name: 'BMC, BAYKAR & MKE',
      shortName: 'BAYKAR/BMC/MKE',
      role: 'ALTAY Tankı, KIZILELMA & TB3, Zırhlı Araçlar ve Ağır Mühimmat',
      projects: [
        {
          id: 'proj_altay_tank',
          name: 'ALTAY Yeni Nesil Ana Muharebe Tankı Seri Üretimi',
          description:
            'AKKOR aktif koruma sistemi, yeni nesil kompozit zırh ve BATU yerli güç grubu fazıyla Türk Kara Kuvvetleri zırhlı gücünü yeniler.',
          imageUrl: PROJECT_PHOTOS.altayTank,
          fallbackTheme: 'armor',
          ppCost: 95,
          treasuryCost: 380,
          durationDays: 55,
          effects: [
            { label: '+22% Zırhlı Birlik Gücü', kind: 'positive' },
            { label: '-1,6M/g Bakım Gideri', kind: 'negative' },
          ],
          modifiers: { militaryOutputPct: 22, dailyTreasuryDeltaFlat: -1.6 },
        },
        {
          id: 'proj_kizilelma_tb3',
          name: 'Bayraktar KIZILELMA & TCG Anadolu TB3 Filosu',
          description:
            'İnsansız savaş uçağı KIZILELMA ile kısa pistli TCG Anadolu’dan inip kalkabilen katlanır kanatlı Bayraktar TB3 deniz havacılığı filosu.',
          imageUrl: PROJECT_PHOTOS.kizilelma,
          fallbackTheme: 'air',
          ppCost: 85,
          treasuryCost: 280,
          durationDays: 45,
          effects: [
            { label: '+20% İnsansız Hava & Deniz Gücü', kind: 'positive' },
            { label: '+8% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 20, dailyTechPct: 8 },
        },
        {
          id: 'proj_altug_panter',
          name: 'ALTUĞ 8x8 Zırhlı Muharebe & T-155 PANTER Obüs',
          description:
            'Modüler zırhlı personel taşıyıcı ALTUĞ 8x8 ve kamyona monteli hızlı konuşlanan T-155 PANTER obüs sistemleriyle manevra kabiliyeti.',
          imageUrl: PROJECT_PHOTOS.altugArmor,
          fallbackTheme: 'armor',
          ppCost: 65,
          treasuryCost: 190,
          durationDays: 30,
          effects: [{ label: '+13% Mekanize Piyade Gücü', kind: 'positive' }],
          modifiers: { militaryOutputPct: 13 },
        },
        {
          id: 'proj_firtina2_obus',
          name: 'FIRTINA-2 Yeni Nesil Kundağı Motorlu Obüs Modernizasyonu',
          description:
            'Tam otomatik mühimmat doldurma, dijital atış kontrol ve SARP uzaktan komutalı kuleyle topçu ateş hızını ve isabetini yükseltir.',
          imageUrl: PROJECT_PHOTOS.firtina,
          fallbackTheme: 'armor',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 25,
          effects: [{ label: '+12% Topçu Ateş Gücü', kind: 'positive' }],
          modifiers: { militaryOutputPct: 12 },
        },
        {
          id: 'proj_mke_muhimmat',
          name: 'Millî Mühimmat, Barut ve Ağır Silah Kompleksi',
          description:
            '155 mm topçu mermisi, modüler barut, MK serisi uçak bombaları ve deniz topu üretim hatlarını tam otomasyonla genişletir.',
          imageUrl: PROJECT_PHOTOS.mkeAmmo,
          fallbackTheme: 'armor',
          ppCost: 60,
          treasuryCost: 170,
          durationDays: 30,
          effects: [
            { label: '+15% Askeri Fabrika Verimliliği', kind: 'positive' },
            { label: '+10/gün Demir-Çelik Verimi', kind: 'positive' },
          ],
          modifiers: { militaryOutputPct: 15, resourceFlat: { steel: 10 } },
        },
      ],
    },
  ],

  // 2. Hazine ve Maliye Bakanlığı (2 Institutions, 8 Projects)
  treasury: [
    {
      id: 'inst_tcmb',
      name: 'TCMB (Merkez Bankası)',
      shortName: 'TCMB',
      role: 'Dijital Türk Lirası, Altın Rezervi & Makro Finansal İstikrar',
      projects: [
        {
          id: 'proj_dijital_tl',
          name: 'Dijital Türk Lirası ve FAST Altyapısı Faz-2',
          description:
            'Merkez Bankası dijital para birimini ve 7/24 anlık ödeme ağını ticari bankacılık ile tam entegre ederek işlem maliyetlerini düşürür.',
          imageUrl: PROJECT_PHOTOS.tcmbDigital,
          fallbackTheme: 'finance',
          ppCost: 65,
          treasuryCost: 150,
          durationDays: 35,
          effects: [
            { label: '+12% Finansal Verimlilik', kind: 'positive' },
            { label: '+5% Hazine Geliri', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 12, dailyTechPct: 3 },
        },
        {
          id: 'proj_tcmb_rezerv',
          name: 'Ulusal Altın ve Döviz Rezervi Güçlendirme Programı',
          description:
            'Yerli altın üretiminin doğrudan rezerve kazandırılması ve swap disipliniyle dış şoklara karşı kalkan oluşturur.',
          imageUrl: PROJECT_PHOTOS.tcmbGold,
          fallbackTheme: 'finance',
          ppCost: 75,
          treasuryCost: 220,
          durationDays: 45,
          effects: [
            { label: '+$25M/gün Hazine Geliri', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 25, stabilityDelta: 5 },
        },
        {
          id: 'proj_tcmb_enflasyon',
          name: 'Fiyat İstikrarı ve Dezenflasyon İletişim Programı',
          description:
            'Öngörülebilir para politikası ve kredibilite çıpasıyla borçlanma maliyetlerini kalıcı biçimde aşağı çeker.',
          imageUrl: PROJECT_PHOTOS.tcmbDigital,
          fallbackTheme: 'finance',
          ppCost: 70,
          treasuryCost: 180,
          durationDays: 40,
          effects: [
            { label: '+8% İstikrar', kind: 'positive' },
            { label: '+6% Bütçe Geliri', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, treasuryIncomePct: 6 },
        },
        {
          id: 'proj_tcmb_troy',
          name: 'TROY Ulusal Ödeme Sistemi ve İhracat Reeskont Ağı',
          description:
            'Millî kartlı ödeme şemasını yaygınlaştırır ve ihracatçılara düşük maliyetli reeskont finansmanı sağlar.',
          imageUrl: PROJECT_PHOTOS.tcmbGold,
          fallbackTheme: 'finance',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+$14M/gün Cari Denge Katkısı', kind: 'positive' },
            { label: '+4% Sivil Sanayi Hızı', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 14, civilianSpeedPct: 4 },
        },
      ],
    },
    {
      id: 'inst_gib',
      name: 'Gelir İdaresi Başkanlığı (GİB)',
      shortName: 'GİB',
      role: 'Yapay Zekâ Vergi Denetimi, İFM & Kayıt Dışı Mücadelesi',
      projects: [
        {
          id: 'proj_gib_yapay_zeka',
          name: 'Yapay Zekâ Destekli Vergi Denetim ve Kayıt Dışı Mücadelesi',
          description:
            'Anlık e-Fatura ve risk analizi algoritmalarıyla kayıt dışı ekonomiyi daraltıp kamu gelirlerini artırır.',
          imageUrl: PROJECT_PHOTOS.gibTax,
          fallbackTheme: 'finance',
          ppCost: 60,
          treasuryCost: 120,
          durationDays: 30,
          effects: [
            { label: '+15% Vergi Geliri', kind: 'positive' },
            { label: '-3% İstikrar', kind: 'negative' },
          ],
          modifiers: { treasuryIncomePct: 15, stabilityDelta: -3 },
        },
        {
          id: 'proj_ifm_merkez',
          name: 'İstanbul Finans Merkezi (İFM) Küresel Sermaye Fazı',
          description:
            'Katılım finansı, uluslararası tahkim ve küresel fon yönetimi merkezleriyle doğrudan yabancı sermaye çekimini büyütür.',
          imageUrl: PROJECT_PHOTOS.tcmbDigital,
          fallbackTheme: 'finance',
          ppCost: 75,
          treasuryCost: 260,
          durationDays: 45,
          effects: [
            { label: '+$28M/gün Finansal Gelir', kind: 'positive' },
            { label: '+0,4/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 28, dailyPoliticalPowerFlat: 0.4 },
        },
        {
          id: 'proj_gib_e_defter',
          name: 'Tam Dijital e-Defter & Tek Pencere Gümrük Entegrasyonu',
          description:
            'Ticari beyan ve gümrük vergilendirme süreçlerini uçtan uca dijitalleştirerek bürokrasiyi azaltır.',
          imageUrl: PROJECT_PHOTOS.egmCyber,
          fallbackTheme: 'tech',
          ppCost: 50,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+8% Ticaret & Tahsilat Hızı', kind: 'positive' },
            { label: '+4% Sivil Üretim Hızı', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 8, civilianSpeedPct: 4 },
        },
        {
          id: 'proj_kamu_tasarruf',
          name: 'Kamuda Dijital Tasarruf ve Bütçe Disiplini İzleme Ağı',
          description:
            'Tüm kamu kurumlarının harcamalarını merkezi yapay zekâ panelinden denetleyerek bütçe açığını kalıcı biçimde daraltır.',
          imageUrl: PROJECT_PHOTOS.gibTax,
          fallbackTheme: 'finance',
          ppCost: 55,
          treasuryCost: 120,
          durationDays: 30,
          effects: [
            { label: '+$18M/gün Kamu Tasarrufu', kind: 'positive' },
            { label: '+3% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 18, stabilityDelta: 3 },
        },
      ],
    },
  ],

  // 3. İçişleri Bakanlığı (3 Institutions, 12 Projects)
  interior: [
    {
      id: 'inst_egm',
      name: 'Emniyet Genel Müdürlüğü (EGM)',
      shortName: 'EGM',
      role: 'KGYS Akıllı Kent Güvenliği, Siber Kalkan & Organize Suçla Mücadele',
      projects: [
        {
          id: 'proj_egm_kgys',
          name: 'Yeni Nesil KGYS ve Akıllı Şehir Güvenlik Ağı',
          description:
            '81 ilde yapay zekâ destekli plaka tanıma ve anlık kriz merkezi entegrasyonuyla asayiş olaylarına müdahale süresini kısaltır.',
          imageUrl: PROJECT_PHOTOS.egmKgys,
          fallbackTheme: 'security',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 30,
          effects: [{ label: '+10% İç İstikrar & Kamu Düzeni', kind: 'positive' }],
          modifiers: { stabilityDelta: 10 },
        },
        {
          id: 'proj_egm_siber',
          name: 'Ulusal Siber Suçlarla Mücadele & Kritik Altyapı Kalkanı',
          description:
            '7/24 siber olaylara müdahale ekipleri ve yerli güvenlik yazılımlarıyla bankacılık, enerji ve kamu ağlarını korur.',
          imageUrl: PROJECT_PHOTOS.egmCyber,
          fallbackTheme: 'tech',
          ppCost: 60,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+12% Siber Savunma', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 6, stabilityDelta: 5 },
        },
        {
          id: 'proj_egm_narkotik',
          name: 'Kökünü Kurutma & Organize Suç Dijital Takip Merkezi',
          description:
            'Ulusal analiz merkezleri ve yüksek mobil özel harekât timleriyle kent güvenliğini en üst düzeye çıkarır.',
          imageUrl: PROJECT_PHOTOS.egmKgys,
          fallbackTheme: 'security',
          ppCost: 50,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+8% Toplumsal Güvenlik', kind: 'positive' },
            { label: '+0,3/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, dailyPoliticalPowerFlat: 0.3 },
        },
        {
          id: 'proj_egm_trafik_yz',
          name: 'Yapay Zekâ Destekli Ulusal Trafik ve Acil Müdahale Ağı',
          description:
            'Otoyol ve şehir içi koridorlarda akıllı sensör ağıyla acil durum müdahale hızını ve lojistik akış güvenliğini artırır.',
          imageUrl: PROJECT_PHOTOS.adventNoc,
          fallbackTheme: 'security',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+5% İstikrar', kind: 'positive' },
            { label: '+5% Lojistik Hızı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 5, civilianSpeedPct: 5 },
        },
      ],
    },
    {
      id: 'inst_jandarma',
      name: 'Jandarma Genel Komutanlığı',
      shortName: 'Jandarma',
      role: 'Sınır Güvenlik Duvarı, Kırsal İHA Filosu & Otoyol Asayişi',
      projects: [
        {
          id: 'proj_jandarma_sinir',
          name: 'Entegre Sınır Güvenlik Duvarı ve Elektro-Optik Kuleler',
          description:
            'Doğu ve güney sınır hatlarında termal kameralar, yer radarları ve zırhlı devriye araçlarıyla tam sınır kontrolü sağlar.',
          imageUrl: PROJECT_PHOTOS.jandarmaBorder,
          fallbackTheme: 'security',
          ppCost: 65,
          treasuryCost: 200,
          durationDays: 40,
          effects: [
            { label: '+15% Sınır Güvenliği', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 6, militaryOutputPct: 6 },
        },
        {
          id: 'proj_jandarma_siha',
          name: 'Jandarma İHA/SİHA ve Yerli GÖKBEY Hava Filosu',
          description:
            'Kırsal alanlarda 24 saat kesintisiz gözetleme, arama-kurtarma ve hızlı birlik intikali için millî hava filosunu büyütür.',
          imageUrl: PROJECT_PHOTOS.gokbey,
          fallbackTheme: 'air',
          ppCost: 60,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+10% İç Güvenlik & Harekât Hızı', kind: 'positive' },
            { label: '+5% Askeri Hazırlık', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 5, militaryOutputPct: 5 },
        },
        {
          id: 'proj_jandarma_zirhli',
          name: 'Yeni Nesil Zırhlı Kirpi-2 & Ejder Yalçın Kırsal Filosu',
          description:
            'Mayına dayanıklı zırhlı devriye araçlarıyla kırsal güvenlik ve kritik enerji hattı korumasını üst seviyeye taşır.',
          imageUrl: PROJECT_PHOTOS.altugArmor,
          fallbackTheme: 'armor',
          ppCost: 55,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+8% Kırsal Asayiş', kind: 'positive' },
            { label: '+4% Kara Gücü', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 4, militaryOutputPct: 4 },
        },
        {
          id: 'proj_jandarma_otoyol',
          name: 'Otoyol Jandarması ve Stratejik Koridor Güvenlik Ağı',
          description:
            'Ana ticaret otoyolları, köprüler ve lojistik tünellerde kesintisiz güvenlik ve hızlı kaza müdahalesi sağlar.',
          imageUrl: PROJECT_PHOTOS.kgmHighway,
          fallbackTheme: 'security',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+5% İstikrar', kind: 'positive' },
            { label: '+5% Ticaret Güvenliği', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 5, treasuryIncomePct: 3 },
        },
      ],
    },
    {
      id: 'inst_afad',
      name: 'AFAD',
      shortName: 'AFAD',
      role: 'Ulusal Afet Müdahale, Deprem Erken Uyarı & Lojistik Depoları',
      projects: [
        {
          id: 'proj_afad_deprem',
          name: 'Ulusal Deprem Erken Uyarı ve Afet Lojistik Merkezleri',
          description:
            '81 ilde yüksek kapasiteli afet lojistik depoları ve sismik sensör ağıyla kriz anlarında toplumsal direnci korur.',
          imageUrl: PROJECT_PHOTOS.afad,
          fallbackTheme: 'security',
          ppCost: 50,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+10% Afet Direnci', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 6, manpowerPct: 4 },
        },
        {
          id: 'proj_afad_uydu_haberlesme',
          name: 'Kesintisiz Millî Afet Uydu Haberleşme Ağı',
          description:
            'TÜRKSAT 6A entegreli taşınabilir baz istasyonlarıyla afet anında iletişimin sıfır kesintiyle sürmesini sağlar.',
          imageUrl: PROJECT_PHOTOS.tuaMoon,
          fallbackTheme: 'space',
          ppCost: 55,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+6% Kriz Koordinasyonu', kind: 'positive' },
            { label: '+4% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 5, dailyTechPct: 4 },
        },
        {
          id: 'proj_afad_gonullu',
          name: '1 Milyon AFAD Gönüllüsü ve Bölgesel Arama-Kurtarma Filosu',
          description:
            'Eğitimli sivil savunma ağı ve gelişmiş termal kurtarma ekipmanlarıyla ulusal seferberlik kapasitesini artırır.',
          imageUrl: PROJECT_PHOTOS.afad,
          fallbackTheme: 'security',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+8% İnsan Gücü Dayanıklılığı', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { manpowerPct: 8, stabilityDelta: 5 },
        },
        {
          id: 'proj_afad_kbrn',
          name: 'KBRN Savunma ve Ulusal Sığınak Modernizasyon Programı',
          description:
            'Büyükşehirlerde modern sığınak ve kimyasal-biyolojik-radyolojik koruma istasyonları kurar.',
          imageUrl: PROJECT_PHOTOS.egmKgys,
          fallbackTheme: 'security',
          ppCost: 60,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+7% Sivil Savunma & İstikrar', kind: 'positive' },
            { label: '+4% Ordu Lojistiği', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 7, militaryOutputPct: 4 },
        },
      ],
    },
  ],

  // 4. Dışişleri Bakanlığı (2 Institutions, 8 Projects)
  foreign: [
    {
      id: 'inst_tika',
      name: 'TİKA',
      shortName: 'TİKA',
      role: 'Türk Devletleri Entegrasyonu, Afrika & Balkanlar Kalkınma Ağı',
      projects: [
        {
          id: 'proj_tika_tdt',
          name: 'Türk Devletleri Teşkilatı Stratejik Entegrasyon Ağı',
          description:
            'Orta Asya ve Kafkasya’da ortak yatırım fonu, gümrük kolaylığı ve kültürel iş birliği merkezleriyle bölgesel liderliği güçlendirir.',
          imageUrl: PROJECT_PHOTOS.tikaTurkic,
          fallbackTheme: 'diplomacy',
          ppCost: 65,
          treasuryCost: 180,
          durationDays: 40,
          effects: [
            { label: '+1,5/g Politik Puan', kind: 'positive' },
            { label: '+8% Dış Ticaret', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.5, treasuryIncomePct: 8 },
        },
        {
          id: 'proj_tika_afrika',
          name: 'Afrika ve Balkanlar Kalkınma & Yumuşak Güç Koridoru',
          description:
            '50+ ülkede hastane, eğitim ve tarım kalkınma projeleriyle yeni ihracat pazarları ve diplomatik destek oluşturur.',
          imageUrl: PROJECT_PHOTOS.tikaAfrica,
          fallbackTheme: 'diplomacy',
          ppCost: 55,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+1,0/g Politik Puan', kind: 'positive' },
            { label: '+$12M/gün Ticaret Geliri', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.0, dailyTreasuryDeltaFlat: 12 },
        },
        {
          id: 'proj_tika_balkan_miras',
          name: 'Balkanlar ve Doğu Akdeniz Ortak Altyapı & Miras Girişimi',
          description:
            'Tarihî eser restorasyonu, ticaret odaları ve yerel kalkınma hibeleriyle Balkanlar’da kalıcı nüfuz kurar.',
          imageUrl: PROJECT_PHOTOS.ephesus,
          fallbackTheme: 'diplomacy',
          ppCost: 50,
          treasuryCost: 130,
          durationDays: 30,
          effects: [
            { label: '+0,8/g Politik Puan', kind: 'positive' },
            { label: '+4% İstikrar & Prestij', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 0.8, stabilityDelta: 4 },
        },
        {
          id: 'proj_tika_insani_diplomasi',
          name: 'Küresel İnsani Diplomasi ve Gıda Koridoru Lojistik Merkezi',
          description:
            'Kriz bölgelerine hızlı insani yardım ve tahıl koridoru arabuluculuğu ile uluslararası itibarı zirveye taşır.',
          imageUrl: PROJECT_PHOTOS.mersinPort,
          fallbackTheme: 'diplomacy',
          ppCost: 60,
          treasuryCost: 160,
          durationDays: 35,
          effects: [
            { label: '+1,2/g Politik Puan', kind: 'positive' },
            { label: '+5% İhracat Geliri', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.2, treasuryIncomePct: 5 },
        },
      ],
    },
    {
      id: 'inst_ytb',
      name: 'YTB & Diplomasi Akademisi',
      shortName: 'YTB',
      role: 'Küresel Temsilcilik Ağı, Türkiye Bursları & Dijital Diplomasi',
      projects: [
        {
          id: 'proj_ytb_temsilcilik',
          name: 'Küresel Temsilcilik ve Türkiye Bursları Diplomasi Ağı',
          description:
            'Dünyanın en geniş 3. diplomatik misyon ağını dijitalleştirip uluslararası öğrenci mezun ağıyla kalıcı yumuşak güç üretir.',
          imageUrl: PROJECT_PHOTOS.ytbDiplomacy,
          fallbackTheme: 'diplomacy',
          ppCost: 50,
          treasuryCost: 120,
          durationDays: 30,
          effects: [
            { label: '+1,2/g Politik Puan', kind: 'positive' },
            { label: '+4% Teknoloji Paylaşımı', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.2, dailyTechPct: 4 },
        },
        {
          id: 'proj_ytb_diaspora',
          name: 'Avrupa ve Küresel Diaspora Ekonomi & Hukuk Merkezi',
          description:
            'Yurt dışındaki milyonlarca vatandaşın ticaret ve yatırım ağlarını Türkiye ekonomisine doğrudan bağlar.',
          imageUrl: PROJECT_PHOTOS.ytbDiplomacy,
          fallbackTheme: 'diplomacy',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+$16M/gün Diaspora Yatırımı', kind: 'positive' },
            { label: '+0,6/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 16, dailyPoliticalPowerFlat: 0.6 },
        },
        {
          id: 'proj_antalya_forum',
          name: 'Antalya Diplomasi Forumu (ADF) Kalıcı Strateji Merkezi',
          description:
            'Devlet başkanlarını ve düşünce kuruluşlarını her yıl Türkiye’de buluşturan kalıcı küresel arabuluculuk platformu.',
          imageUrl: PROJECT_PHOTOS.tikaTurkic,
          fallbackTheme: 'diplomacy',
          ppCost: 60,
          treasuryCost: 150,
          durationDays: 35,
          effects: [
            { label: '+1,4/g Politik Puan', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.4, stabilityDelta: 4 },
        },
        {
          id: 'proj_dijital_konsolosluk',
          name: 'Yapay Zekâ Destekli Dijital Konsolosluk ve Kriz Masası',
          description:
            'Tüm dış temsilciliklerde şifreli millî haberleşme ve anlık küresel risk analizi sistemi kurar.',
          imageUrl: PROJECT_PHOTOS.adventNoc,
          fallbackTheme: 'tech',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+0,8/g Politik Puan', kind: 'positive' },
            { label: '+5% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 0.8, dailyTechPct: 5 },
        },
      ],
    },
  ],

  // 5. Sanayi ve Teknoloji Bakanlığı (2 Institutions, 8 Projects)
  industry: [
    {
      id: 'inst_tubitak_tua',
      name: 'TÜBİTAK, TUA & Teknoparklar',
      shortName: 'TÜBİTAK/TUA',
      role: 'Yarı İletken Çip, Millî Ay Programı, Süper Bilgisayar & TOGG Mobilite',
      projects: [
        {
          id: 'proj_tubitak_cip',
          name: 'Ulusal Yarı İletken ve Çip Üretim Fabrikası (YİTAL Faz-2)',
          description:
            'Savunma ve otomotiv sanayii için 65nm/28nm sınıfı yerli mikroçip ve GaN güç yarı iletkeni üretim tesislerini kurar.',
          imageUrl: PROJECT_PHOTOS.tubitakChip,
          fallbackTheme: 'tech',
          ppCost: 85,
          treasuryCost: 340,
          durationDays: 50,
          effects: [
            { label: '+18% Teknoloji Hızı', kind: 'positive' },
            { label: '+10% Savunma Sanayii', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 18, militaryOutputPct: 10 },
        },
        {
          id: 'proj_tua_ay_programi',
          name: 'ŞİMŞEK Fırlatma Aracı ve Millî Ay Araştırma Programı',
          description:
            'Millî hibrit roket motoruyla Ay yörüngesine uzay aracı gönderip Türkiye’yi bağımsız uzaya erişen ülkeler ligine taşır.',
          imageUrl: PROJECT_PHOTOS.tuaMoon,
          fallbackTheme: 'space',
          ppCost: 95,
          treasuryCost: 360,
          durationDays: 60,
          effects: [
            { label: '+16% Uzay & Teknoloji', kind: 'positive' },
            { label: '+1,2/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 16, dailyPoliticalPowerFlat: 1.2 },
        },
        {
          id: 'proj_tubitak_arf2',
          name: 'ARF-2 Süper Bilgisayar ve Türkçe Büyük Dil Modeli (LLM)',
          description:
            'Yüksek başarımlı hesaplama merkezi ARF-2 ve kamu/savunma odaklı egemen Türkçe yapay zekâ modelini devreye alır.',
          imageUrl: PROJECT_PHOTOS.tubitakAi,
          fallbackTheme: 'tech',
          ppCost: 75,
          treasuryCost: 230,
          durationDays: 40,
          effects: [
            { label: '+16% Araştırma & Yapay Zekâ', kind: 'positive' },
            { label: '+6% Sivil Verimlilik', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 16, civilianSpeedPct: 6 },
        },
        {
          id: 'proj_togg_batarya',
          name: 'TOGG Batarya (SIRO) ve Yerli Mobilite Ekosistemi',
          description:
            'Gemlik batarya hücre fabrikası, yeni T10F sedan hattı ve ülke geneli Trugo hızlı şarj ağıyla yüksek katma değerli ihracatı büyütür.',
          imageUrl: PROJECT_PHOTOS.toggBattery,
          fallbackTheme: 'tech',
          ppCost: 80,
          treasuryCost: 300,
          durationDays: 45,
          effects: [
            { label: '+14% Sanayi & İhracat Geliri', kind: 'positive' },
            { label: '+10% Sivil Fabrika Hızı', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 10, civilianSpeedPct: 10, dailyTechPct: 5 },
        },
      ],
    },
    {
      id: 'inst_kosgeb',
      name: 'KOSGEB & Millî Teknoloji Hamlesi',
      shortName: 'KOSGEB',
      role: 'HIT-30 Yüksek Teknoloji Teşviki, Mega OSB & KOBİ Dönüşümü',
      projects: [
        {
          id: 'proj_hit30_tesvik',
          name: 'HIT-30 Yüksek Teknoloji Yatırım ve Mega Fabrika Programı',
          description:
            'Elektrikli araç, güneş hücresi, rüzgâr türbini ve biyoteknolojide dev sanayi yatırımlarını teşvik ederek üretimi sıçratır.',
          imageUrl: PROJECT_PHOTOS.laborIndustry,
          fallbackTheme: 'tech',
          ppCost: 75,
          treasuryCost: 280,
          durationDays: 45,
          effects: [
            { label: '+16% Sivil Fabrika Hızı', kind: 'positive' },
            { label: '+12/gün Demir-Çelik Çıktısı', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 16, resourceFlat: { steel: 12 } },
        },
        {
          id: 'proj_mega_osb_anadolu',
          name: 'Anadolu Mega OSB ve Demiryolu İltisak Hatları',
          description:
            'Orta ve Doğu Anadolu’da yeni nesil organize sanayi bölgelerini doğrudan ana liman demiryollarına bağlar.',
          imageUrl: PROJECT_PHOTOS.mebVocational,
          fallbackTheme: 'urban',
          ppCost: 65,
          treasuryCost: 220,
          durationDays: 40,
          effects: [
            { label: '+12% Fabrika Verimliliği', kind: 'positive' },
            { label: '+14/gün Beton Üretimi', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 12, resourceFlat: { concrete: 14 } },
        },
        {
          id: 'proj_kobi_robotik',
          name: 'KOBİ Dijitalleşme, Otomasyon ve Endüstriyel Robotik Fonu',
          description:
            'Binlerce KOBİ tesisini CNC, yapay zekâ kalite kontrol ve yerli robotik üretim hatlarıyla donatır.',
          imageUrl: PROJECT_PHOTOS.mebVocational,
          fallbackTheme: 'tech',
          ppCost: 55,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+10% Sanayi Üretimi', kind: 'positive' },
            { label: '+6% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 10, dailyTechPct: 6 },
        },
        {
          id: 'proj_turcorn_100',
          name: 'Turcorn 100 Teknoloji Girişimleri ve Yazılım İhracatı Fonu',
          description:
            'Milyar dolarlık yerli teknoloji girişimlerini destekleyerek yüksek katma değerli yazılım ihracatını büyütür.',
          imageUrl: PROJECT_PHOTOS.egmCyber,
          fallbackTheme: 'tech',
          ppCost: 50,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+$18M/gün Yazılım İhracatı', kind: 'positive' },
            { label: '+8% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 18, dailyTechPct: 8 },
        },
      ],
    },
  ],

  // 6. Enerji ve Tabii Kaynaklar Bakanlığı (2 Institutions, 9 Projects)
  energy: [
    {
      id: 'inst_tpao_etimaden',
      name: 'TPAO, ETİ MADEN & EÜAŞ',
      shortName: 'TPAO/ETİ/EÜAŞ',
      role: 'Sakarya Gaz Sahası, Kaya Petrolü, Gabar, Beylikova NTE & Akkuyu',
      projects: [
        {
          id: 'proj_tpao_sakarya',
          name: 'Sakarya Gaz Sahası Faz-2 & Yüzer Üretim Platformu (Osman Gazi)',
          description:
            'Karadeniz derin deniz kuyularında yüzer üretim platformuyla doğal gaz üretimini günlük 20+ milyon m³ seviyesine taşır.',
          imageUrl: PROJECT_PHOTOS.tpaoSakarya,
          fallbackTheme: 'energy',
          ppCost: 85,
          treasuryCost: 340,
          durationDays: 50,
          effects: [
            { label: '+$30M/gün Enerji Tasarrufu', kind: 'positive' },
            { label: '+20/gün Petrol & Gaz', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 30, resourceFlat: { oil: 20 } },
        },
        {
          id: 'proj_diyarbakir_kaya_petrolu',
          name: 'Diyarbakır Kaya Petrolü (Ankonvansiyonel) Sondaj Programı',
          description:
            'Güneydoğu Anadolu havzasında yatay sondaj ve hidrolik çatlatma teknolojisiyle yüksek verimli kaya petrolü rezervlerini üretime alır.',
          imageUrl: PROJECT_PHOTOS.shaleOil,
          fallbackTheme: 'energy',
          ppCost: 80,
          treasuryCost: 310,
          durationDays: 45,
          effects: [
            { label: '+45/gün Petrol Üretimi', kind: 'positive' },
            { label: '+$16M/gün Enerji Geliri', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { oil: 45 }, dailyTreasuryDeltaFlat: 16 },
        },
        {
          id: 'proj_tpao_gabar',
          name: 'Gabar Şehit Esma Çevik Petrol Sahası Genişletme',
          description:
            'Yüksek graviteli Gabar sahasında yeni kuyu ve boru hattı bağlantılarıyla günlük 100 bin+ varil yerli petrol çıktısını büyütür.',
          imageUrl: PROJECT_PHOTOS.tpaoGabar,
          fallbackTheme: 'energy',
          ppCost: 70,
          treasuryCost: 280,
          durationDays: 40,
          effects: [
            { label: '+35/gün Petrol Üretimi', kind: 'positive' },
            { label: '+$12M/gün Bütçe Katkısı', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { oil: 35 }, dailyTreasuryDeltaFlat: 12 },
        },
        {
          id: 'proj_beylikova_nte',
          name: 'Eskişehir Beylikova Nadir Toprak Elementleri Endüstriyel Tesisi',
          description:
            'Dünyanın en büyük ikinci NTE rezervini yüksek saflıkta işleyerek savunma, mıknatıs ve yarı iletken sanayiine stratejik hammadde sağlar.',
          imageUrl: PROJECT_PHOTOS.botasRare,
          fallbackTheme: 'energy',
          ppCost: 80,
          treasuryCost: 260,
          durationDays: 45,
          effects: [
            { label: '+30/gün Nadir Element', kind: 'positive' },
            { label: '+10% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { rare_earth: 30 }, dailyTechPct: 10 },
        },
        {
          id: 'proj_akkuyu_yuzer_ges',
          name: 'Akkuyu Nükleer 2. Reaktör & 3.000 MW Yüzer GES Programı',
          description:
            'Kesintisiz baz yük nükleer elektrik üretimi ve baraj göllerinde 3.000 MW yüzer güneş enerjisi santralleriyle sanayi elektriğini ucuzlatır.',
          imageUrl: PROJECT_PHOTOS.akkuyu,
          fallbackTheme: 'energy',
          ppCost: 90,
          treasuryCost: 420,
          durationDays: 60,
          effects: [
            { label: '+$34M/gün Ucuz Enerji Kazancı', kind: 'positive' },
            { label: '+12% Sanayi Hızı', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 34, civilianSpeedPct: 12 },
        },
      ],
    },
    {
      id: 'inst_botas_tenmak',
      name: 'BOTAŞ & TENMAK',
      shortName: 'BOTAŞ/TENMAK',
      role: 'Trakya Gaz Merkezi, Bor Karbür, Küçük Modüler Reaktör & Hidrojen',
      projects: [
        {
          id: 'proj_trakya_gaz_merkezi',
          name: 'Trakya Uluslararası Doğal Gaz Ticaret Merkezi (Gas Hub)',
          description:
            'TANAP, TürkAkım ve LNG terminallerini ortak enerji borsasında birleştirerek Türkiye’yi Avrupa’nın enerji fiyatlama merkezi yapar.',
          imageUrl: PROJECT_PHOTOS.botasGas,
          fallbackTheme: 'energy',
          ppCost: 75,
          treasuryCost: 240,
          durationDays: 40,
          effects: [
            { label: '+$26M/gün Transit & Borsa Geliri', kind: 'positive' },
            { label: '+0,6/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 26, dailyPoliticalPowerFlat: 0.6 },
        },
        {
          id: 'proj_bor_karbur_lityum',
          name: 'Bandırma Bor Karbür Zırh ve Yerli Lityum Karbonat Tesisi',
          description:
            'Savunma sanayii için zırh seramiği bor karbür ve TOGG bataryaları için bor atıklarından yerli lityum üretir.',
          imageUrl: PROJECT_PHOTOS.botasRare,
          fallbackTheme: 'energy',
          ppCost: 65,
          treasuryCost: 190,
          durationDays: 35,
          effects: [
            { label: '+20/gün Nadir Element', kind: 'positive' },
            { label: '+8% Savunma & Sanayi Gücü', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { rare_earth: 20 }, militaryOutputPct: 8 },
        },
        {
          id: 'proj_tenmak_smr',
          name: 'TENMAK Küçük Modüler Nükleer Reaktör (SMR) & Hidrojen Vadisi',
          description:
            'OSB’ler için yerli küçük modüler reaktör Ar-Ge’si ve Güney Marmara yeşil hidrojen üretim vadisini hayata geçirir.',
          imageUrl: PROJECT_PHOTOS.akkuyu,
          fallbackTheme: 'tech',
          ppCost: 80,
          treasuryCost: 270,
          durationDays: 45,
          effects: [
            { label: '+14% Enerji Teknolojisi', kind: 'positive' },
            { label: '+8% Sivil Sanayi Verimi', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 14, civilianSpeedPct: 8 },
        },
        {
          id: 'proj_tuz_golu_depolama',
          name: 'Tuz Gölü ve Silivri Yeraltı Gaz Depolama Genişletme Faz-3',
          description:
            'Kış ayları ve küresel enerji krizlerine karşı 12 milyar m³ yeraltı stratejik doğal gaz rezerv kapasitesine ulaşır.',
          imageUrl: PROJECT_PHOTOS.botasGas,
          fallbackTheme: 'energy',
          ppCost: 60,
          treasuryCost: 210,
          durationDays: 35,
          effects: [
            { label: '+8% Enerji Arz Güvenliği & İstikrar', kind: 'positive' },
            { label: '+$14M/gün Arz Tasarrufu', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, dailyTreasuryDeltaFlat: 14 },
        },
      ],
    },
  ],

  // 7. Ulaştırma ve Altyapı Bakanlığı (2 Institutions, 8 Projects)
  transport: [
    {
      id: 'inst_tcdd_kgm_dhmi',
      name: 'TCDD, KGM & DHMİ',
      shortName: 'TCDD/DHMİ',
      role: 'Kalkınma Yolu, Ankara-İzmir YHT, Orta Koridor & İGA Havalimanı',
      projects: [
        {
          id: 'proj_kalkinma_yolu',
          name: 'Irak-Türkiye Kalkınma Yolu Projesi (Basra-Avrupa Koridoru)',
          description:
            'Basra Körfezi’nden Ovaköy üzerinden Türkiye’ye ve Avrupa’ya uzanan 1.200 km’lik kesintisiz demiryolu ve otoyol ticaret hattı.',
          imageUrl: PROJECT_PHOTOS.tcddYht,
          fallbackTheme: 'rail',
          ppCost: 90,
          treasuryCost: 380,
          durationDays: 55,
          effects: [
            { label: '+18% Ticaret & Transit Geliri', kind: 'positive' },
            { label: '+$24M/gün Koridor Geliri', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 14, dailyTreasuryDeltaFlat: 24 },
        },
        {
          id: 'proj_ankara_izmir_yht',
          name: 'Ankara-İzmir 508 km Yüksek Hızlı Tren Hattı',
          description:
            'Başkent ile Ege’nin ihracat kapısı İzmir arasını 3,5 saate indiren elektrikli yüksek hızlı yolcu ve yük demiryolu koridoru.',
          imageUrl: PROJECT_PHOTOS.tcddYht,
          fallbackTheme: 'rail',
          ppCost: 75,
          treasuryCost: 320,
          durationDays: 45,
          effects: [
            { label: '+12% Sivil İnşaat & Lojistik', kind: 'positive' },
            { label: '+18/gün Beton Verimi', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 12, resourceFlat: { concrete: 18 } },
        },
        {
          id: 'proj_orta_koridor_zengezur',
          name: 'Orta Koridor & Zengezur Bağlantısı (Kars-Iğdır-Nahçıvan)',
          description:
            'Bakü-Tiflis-Kars hattını Kars-Iğdır-Dilucu demiryoluyla takviye ederek Türk Dünyası ve Çin-Avrupa transit ticaretini katlar.',
          imageUrl: PROJECT_PHOTOS.zengezurRail,
          fallbackTheme: 'rail',
          ppCost: 80,
          treasuryCost: 290,
          durationDays: 45,
          effects: [
            { label: '+1,0/g Politik Puan', kind: 'positive' },
            { label: '+$22M/gün Transit Ticaret', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 1.0, dailyTreasuryDeltaFlat: 22 },
        },
        {
          id: 'proj_iga_yeni_pist',
          name: 'İGA İstanbul Havalimanı Yeni Pist & Kargo Üssü Faz-3',
          description:
            'Eş zamanlı üçlü bağımsız iniş-kalkış pisti ve küresel hava kargo terminaliyle İstanbul’u dünyanın 1 numaralı aktarma merkezi yapar.',
          imageUrl: PROJECT_PHOTOS.igaAirport,
          fallbackTheme: 'air',
          ppCost: 70,
          treasuryCost: 280,
          durationDays: 40,
          effects: [
            { label: '+$26M/gün Havacılık & Kargo Geliri', kind: 'positive' },
            { label: '+6% İstikrar & Prestij', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 26, stabilityDelta: 6 },
        },
      ],
    },
    {
      id: 'inst_kgm',
      name: 'Karayolları (KGM) & Denizcilik',
      shortName: 'KGM',
      role: 'Otoyol Ağları, Filyos/Mersin Konteyner Limanları & 5G Fiber',
      projects: [
        {
          id: 'proj_kgm_otoyol',
          name: 'Kuzey Marmara, YSS Demiryolu ve Anadolu Otoyol Ağı',
          description:
            'Yavuz Sultan Selim Köprüsü demiryolu geçişi ve kesintisiz otoyol bağlantılarıyla lojistik ve ağır sanayi sevkiyatını hızlandırır.',
          imageUrl: PROJECT_PHOTOS.kgmHighway,
          fallbackTheme: 'rail',
          ppCost: 70,
          treasuryCost: 270,
          durationDays: 40,
          effects: [
            { label: '+15/gün Beton Verimi', kind: 'positive' },
            { label: '+10% Fabrika İnşa Hızı', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { concrete: 15 }, civilianSpeedPct: 10 },
        },
        {
          id: 'proj_mersin_filyos_liman',
          name: 'Mersin & Filyos Mega Konteyner Liman Genişletme',
          description:
            'Doğu Akdeniz ve Karadeniz’in en büyük derin deniz konteyner terminalleriyle ihracat ve sanayi hammadde akışını büyütür.',
          imageUrl: PROJECT_PHOTOS.mersinPort,
          fallbackTheme: 'rail',
          ppCost: 75,
          treasuryCost: 290,
          durationDays: 45,
          effects: [
            { label: '+12% Dış Ticaret Geliri', kind: 'positive' },
            { label: '+12/gün Demir-Çelik İkmal', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 12, resourceFlat: { steel: 12 } },
        },
        {
          id: 'proj_5g_ulusal_fiber',
          name: 'Yerli 5G Çekirdek Şebeke ve 81 İl Fiber Omurga',
          description:
            'ULAK yerli baz istasyonları ve tam fiber omurgayla sanayi, lojistik ve kamu hizmetlerini ultra düşük gecikmeye geçirir.',
          imageUrl: PROJECT_PHOTOS.egmCyber,
          fallbackTheme: 'tech',
          ppCost: 65,
          treasuryCost: 210,
          durationDays: 35,
          effects: [
            { label: '+12% Teknoloji Hızı', kind: 'positive' },
            { label: '+8% Sivil Üretim Verimi', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 12, civilianSpeedPct: 8 },
        },
        {
          id: 'proj_milli_elektrikli_tren',
          name: 'TÜRASAŞ Millî Hızlı Tren (225 km/s) Seri Üretim Hattı',
          description:
            'Sakarya ve Eskişehir tesislerinde yüzde 80+ yerlilikle üretilen millî elektrikli hızlı tren setlerini tüm hatlara yayar.',
          imageUrl: PROJECT_PHOTOS.bosphorusBridge,
          fallbackTheme: 'rail',
          ppCost: 60,
          treasuryCost: 200,
          durationDays: 35,
          effects: [
            { label: '+10% Sanayi & Lojistik', kind: 'positive' },
            { label: '+$14M/gün İthalat Tasarrufu', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 10, dailyTreasuryDeltaFlat: 14 },
        },
      ],
    },
  ],

  // 8. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı (1 Institution, 4 Projects)
  environment: [
    {
      id: 'inst_toki',
      name: 'TOKİ (Toplu Konut İdaresi)',
      shortName: 'TOKİ',
      role: 'Yüzyılın Kentsel Dönüşümü, Yeşil İklim & Sıfır Atık Şehirleri',
      projects: [
        {
          id: 'proj_toki_konut',
          name: 'Yüzyılın Konut ve Kentsel Dönüşüm Seferberliği',
          description:
            'İstanbul ve deprem kuşağındaki illerde yüz binlerce depreme dayanıklı sosyal konut üreterek halk güvenliğini yükseltir.',
          imageUrl: PROJECT_PHOTOS.tokiHousing,
          fallbackTheme: 'urban',
          ppCost: 70,
          treasuryCost: 280,
          durationDays: 45,
          effects: [
            { label: '+12% İstikrar & Halk Refahı', kind: 'positive' },
            { label: '+10% İnşaat Hızı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 12, civilianSpeedPct: 10 },
        },
        {
          id: 'proj_yesil_mutabakat',
          name: 'Sıfır Atık & Yeşil Sanayi Karbon Uyum Programı',
          description:
            'İhracatçı fabrikaları Avrupa sınırda karbon vergisine tam uyumlu temiz enerji ve geri dönüşüm standartlarına geçirir.',
          imageUrl: PROJECT_PHOTOS.tokiGreen,
          fallbackTheme: 'nature',
          ppCost: 60,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+10% İhracat & Teknoloji', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 8, treasuryIncomePct: 6, stabilityDelta: 4 },
        },
        {
          id: 'proj_deprem_bolgesi_ihya',
          name: 'Deprem Bölgesi Kalıcı Konut ve Yeni Sanayi Siteleri İhyası',
          description:
            '11 ilde yeni yerleşim alanları, modern organize sanayi siteleri ve altyapıyı eksiksiz tamamlayarak bölgesel üretimi canlandırır.',
          imageUrl: PROJECT_PHOTOS.tokiHousing,
          fallbackTheme: 'urban',
          ppCost: 75,
          treasuryCost: 300,
          durationDays: 45,
          effects: [
            { label: '+10% İstikrar', kind: 'positive' },
            { label: '+18/gün Beton & Sanayi', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 10, resourceFlat: { concrete: 18 }, civilianSpeedPct: 6 },
        },
        {
          id: 'proj_akilli_su_iklim',
          name: 'Ulusal İklim Kanunu, Su Verimliliği ve Millet Bahçeleri Ağı',
          description:
            'Büyükşehirlerde yağmur suyu hasadı, gri su arıtma ve yeşil koridorlarla iklim direncini ve yaşam kalitesini yükseltir.',
          imageUrl: PROJECT_PHOTOS.tokiGreen,
          fallbackTheme: 'nature',
          ppCost: 50,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+7% Halk Refahı & İstikrar', kind: 'positive' },
            { label: '+6% İnsan Gücü Sağlığı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 7, manpowerPct: 6 },
        },
      ],
    },
  ],

  // 9. Tarım ve Orman Bakanlığı (2 Institutions, 8 Projects)
  agriculture: [
    {
      id: 'inst_ogm',
      name: 'Orman Genel Müdürlüğü (OGM)',
      shortName: 'OGM',
      role: 'Yangınla Mücadele Hava Filosu, Yeşil Vatan & Endüstriyel Ormancılık',
      projects: [
        {
          id: 'proj_ogm_yangin_filo',
          name: 'Yangınla Mücadele İHA/Amfibik Uçak Filosu & Yeşil Vatan',
          description:
            'İnsansız gözetleme İHA’ları, amfibik uçaklar ve milyonlarca yeni fidanla orman varlığını ve kereste arzını güvenceye alır.',
          imageUrl: PROJECT_PHOTOS.ogmForest,
          fallbackTheme: 'nature',
          ppCost: 55,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+30/gün Kereste Üretimi', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { timber: 30 }, stabilityDelta: 5 },
        },
        {
          id: 'proj_ogm_endustriyel',
          name: 'Endüstriyel Ormancılık ve Akıllı Kereste İşleme Tesisleri',
          description:
            'Hızlı gelişen sürdürülebilir orman alanlarıyla inşaat ve mobilya sanayiinin ham kereste ihtiyacını tam yerli karşılar.',
          imageUrl: PROJECT_PHOTOS.ogmForest,
          fallbackTheme: 'nature',
          ppCost: 50,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+35/gün Kereste Üretimi', kind: 'positive' },
            { label: '+6% İnşaat Hızı', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { timber: 35 }, civilianSpeedPct: 6 },
        },
        {
          id: 'proj_ogm_eko_koridor',
          name: 'Anadolu Biyoçeşitlilik & Erozyon Önleme Kuşağı',
          description:
            'İç Anadolu ve Güneydoğu’da yeşil kuşak ağaçlandırmalarıyla tarımsal verimi ve kırsal istikrarı güçlendirir.',
          imageUrl: PROJECT_PHOTOS.tmoGap,
          fallbackTheme: 'nature',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+15/gün Kereste Üretimi', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { timber: 15 }, stabilityDelta: 6 },
        },
        {
          id: 'proj_ogm_erken_uyari',
          name: 'Yapay Zekâlı Yangın Kulesi ve Uydu Termal İzleme Sistemi',
          description:
            'Orman yangınlarını ilk 2 dakikada tespit edip su tankerleri ve helikopterleri otomatik yönlendirir.',
          imageUrl: PROJECT_PHOTOS.hursatSat,
          fallbackTheme: 'tech',
          ppCost: 50,
          treasuryCost: 135,
          durationDays: 25,
          effects: [
            { label: '+18/gün Kereste Koruması', kind: 'positive' },
            { label: '+4% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { resourceFlat: { timber: 18 }, dailyTechPct: 4 },
        },
      ],
    },
    {
      id: 'inst_tmo_dsi',
      name: 'TMO & DSİ',
      shortName: 'TMO/DSİ',
      role: 'GAP/KOP Sulama, Yusufeli Barajı, Akıllı Tarım & Stratejik Tahıl Stoku',
      projects: [
        {
          id: 'proj_dsi_gap_kop',
          name: 'GAP & KOP Kapalı Sistem Akıllı Sulama Kanalları',
          description:
            'Milyonlarca hektar verimli ovayı basınçlı kapalı sulamaya kavuşturarak gıda arz güvenliğini ve tarım ihracatını katlar.',
          imageUrl: PROJECT_PHOTOS.tmoGap,
          fallbackTheme: 'nature',
          ppCost: 65,
          treasuryCost: 230,
          durationDays: 40,
          effects: [
            { label: '+15% Gıda & Nüfus Refahı', kind: 'positive' },
            { label: '+$15M/gün Tarım İhracatı', kind: 'positive' },
          ],
          modifiers: { manpowerPct: 10, stabilityDelta: 5, dailyTreasuryDeltaFlat: 15 },
        },
        {
          id: 'proj_dsi_baraj_hes',
          name: 'Yusufeli & Yeni Nesil Çok Amaçlı Barajlar Programı',
          description:
            'Dev hidroelektrik ve içme-sulama barajlarıyla temiz elektrik üretimi ve tarımsal su güvenliğini kalıcı olarak güvenceye alır.',
          imageUrl: PROJECT_PHOTOS.yusufeliDam,
          fallbackTheme: 'energy',
          ppCost: 70,
          treasuryCost: 260,
          durationDays: 45,
          effects: [
            { label: '+$20M/gün HES Enerji Geliri', kind: 'positive' },
            { label: '+12/gün Beton & Altyapı', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 20, resourceFlat: { concrete: 12 } },
        },
        {
          id: 'proj_tmo_akilli_silo',
          name: 'TMO Stratejik Tahıl Lisanslı Depoculuk ve Soğuk Zincir Ağı',
          description:
            'Küresel gıda krizlerine karşı tam otomasyonlu tahıl siloları ve stratejik stok yönetimiyle gıda enflasyonunu frenler.',
          imageUrl: PROJECT_PHOTOS.agriHarvester,
          fallbackTheme: 'nature',
          ppCost: 55,
          treasuryCost: 170,
          durationDays: 30,
          effects: [
            { label: '+9% İstikrar & Gıda Güvencesi', kind: 'positive' },
            { label: '+5% Bütçe Dengesi', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 9, treasuryIncomePct: 5 },
        },
        {
          id: 'proj_tarim_jeotermal_sera',
          name: 'Organize Jeotermal Sera ve Akıllı Tarım Makineleri Hamlesi',
          description:
            'Dört mevsim yüksek verimli jeotermal tarım bölgeleri ve yerli traktör/sensör filosuyla ihracatı büyütür.',
          imageUrl: PROJECT_PHOTOS.agriHarvester,
          fallbackTheme: 'nature',
          ppCost: 55,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+$18M/gün Tarım İhracatı', kind: 'positive' },
            { label: '+6% İnsan Gücü Refahı', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 18, manpowerPct: 6 },
        },
      ],
    },
  ],

  // 10. Adalet Bakanlığı (1 Institution, 4 Projects)
  justice: [
    {
      id: 'inst_uyap',
      name: 'UYAP & Adalet Akademisi',
      shortName: 'UYAP',
      role: 'Yapay Zekâ UYAP, Ticaret Mahkemeleri & Arabuluculuk Reformu',
      projects: [
        {
          id: 'proj_uyap_ai',
          name: 'Yapay Zekâ Destekli UYAP Yargı Hızlandırma Reformu',
          description:
            'Dava dosyalarında yapay zekâ özetleme, e-duruşma ve akıllı içtihat sistemiyle yargı süreçlerini hızlandırıp hukuki güveni artırır.',
          imageUrl: PROJECT_PHOTOS.uyapJustice,
          fallbackTheme: 'justice',
          ppCost: 55,
          treasuryCost: 130,
          durationDays: 30,
          effects: [
            { label: '+12% Bürokrasi Verimliliği', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 0.6, stabilityDelta: 6 },
        },
        {
          id: 'proj_ticari_tahkim',
          name: 'İstanbul Uluslararası Ticari Tahkim ve İhtisas Mahkemeleri',
          description:
            'Sözleşme ve fikrî mülkiyet uyuşmazlıklarında hızlı karar veren ihtisas mahkemeleriyle yabancı yatırımcı güvenini artırır.',
          imageUrl: PROJECT_PHOTOS.uyapJustice,
          fallbackTheme: 'finance',
          ppCost: 60,
          treasuryCost: 150,
          durationDays: 35,
          effects: [
            { label: '+8% Yatırım & Hazine Geliri', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { treasuryIncomePct: 8, stabilityDelta: 5 },
        },
        {
          id: 'proj_arabuluculuk_agi',
          name: 'Ulusal Dijital Arabuluculuk ve Hızlı Uzlaşma Merkezi',
          description:
            'Ticari ve bireysel uyuşmazlıkları mahkeme yüküne dönüşmeden haftalar içinde çözerek kamu düzenini ve hızını büyütür.',
          imageUrl: PROJECT_PHOTOS.gibTax,
          fallbackTheme: 'justice',
          ppCost: 45,
          treasuryCost: 120,
          durationDays: 25,
          effects: [
            { label: '+0,5/g Politik Puan', kind: 'positive' },
            { label: '+6% Sivil İşlem Hızı', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 0.5, civilianSpeedPct: 6 },
        },
        {
          id: 'proj_adli_bilisim_lab',
          name: 'Adli Tıp & Siber Adli Bilişim Mükemmeliyet Merkezleri',
          description:
            'Kriminal analiz, DNA ve dijital delil laboratuvarlarını en üst teknolojiyle yenileyerek adalet hızını güvenceye alır.',
          imageUrl: PROJECT_PHOTOS.egmCyber,
          fallbackTheme: 'tech',
          ppCost: 55,
          treasuryCost: 145,
          durationDays: 30,
          effects: [
            { label: '+7% Hukuk Güvenliği & İstikrar', kind: 'positive' },
            { label: '+5% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 7, dailyTechPct: 5 },
        },
      ],
    },
  ],

  // 11. Sağlık Bakanlığı (1 Institution, 4 Projects)
  health: [
    {
      id: 'inst_tuseb',
      name: 'TÜSEB & Şehir Hastaneleri',
      shortName: 'TÜSEB',
      role: 'Yerli Aşı/Biyoteknoloji, Şehir Hastaneleri, Sağlık Turizmi & Tıbbi Cihaz',
      projects: [
        {
          id: 'proj_tuseb_asi_ilac',
          name: 'TÜSEB Yerli Aşı, Biyoteknoloji ve Gen Merkezi',
          description:
            'Millî aşı, biyobenzer kanser ilaçları ve yerli MR/tomografi cihazı üretimiyle sağlıkta stratejik bağımsızlık kurar.',
          imageUrl: PROJECT_PHOTOS.tusebVaccine,
          fallbackTheme: 'health',
          ppCost: 65,
          treasuryCost: 210,
          durationDays: 40,
          effects: [
            { label: '+12% Nüfus Sağlığı & İnsan Gücü', kind: 'positive' },
            { label: '+8% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { manpowerPct: 12, dailyTechPct: 8 },
        },
        {
          id: 'proj_sehir_hastaneleri',
          name: 'Yeni Nesil Şehir Hastaneleri ve e-Nabız Yapay Zekâ Teşhis',
          description:
            'Bölgesel şehir hastaneleri kapasitesini ve e-Nabız yapay zekâ destekli erken tanı altyapısını 81 ilde yaygınlaştırır.',
          imageUrl: PROJECT_PHOTOS.healthHospital,
          fallbackTheme: 'health',
          ppCost: 60,
          treasuryCost: 220,
          durationDays: 35,
          effects: [
            { label: '+10% İstikrar & Halk Sağlığı', kind: 'positive' },
            { label: '+8% İnsan Gücü', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 10, manpowerPct: 8 },
        },
        {
          id: 'proj_saglik_turizmi',
          name: 'HealthTürkiye Küresel Sağlık Turizmi Mükemmeliyet Ağı',
          description:
            'Akredite hastaneler ve uluslararası hasta koridorlarıyla Türkiye’yi dünyanın önde gelen sağlık turizmi merkezine dönüştürür.',
          imageUrl: PROJECT_PHOTOS.healthHospital,
          fallbackTheme: 'health',
          ppCost: 55,
          treasuryCost: 170,
          durationDays: 30,
          effects: [
            { label: '+$22M/gün Sağlık Turizmi Döviz Geliri', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 22, stabilityDelta: 4 },
        },
        {
          id: 'proj_yerli_tibbi_cihaz',
          name: 'ASELSAN-TÜSEB Yerli MR, Solunum ve Robotik Cerrahi Hattı',
          description:
            'İleri görüntüleme ve cerrahi cihazları yerli üreterek hastane ithalat faturasını düşürür ve tıbbi teknolojiyi büyütür.',
          imageUrl: PROJECT_PHOTOS.tusebVaccine,
          fallbackTheme: 'tech',
          ppCost: 60,
          treasuryCost: 185,
          durationDays: 35,
          effects: [
            { label: '+10% Biyomedikal Teknoloji', kind: 'positive' },
            { label: '+$12M/gün İthalat Tasarrufu', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 10, dailyTreasuryDeltaFlat: 12 },
        },
      ],
    },
  ],

  // 12. Millî Eğitim Bakanlığı (1 Institution, 4 Projects)
  education: [
    {
      id: 'inst_meb',
      name: 'MEB Mesleki ve Dijital Eğitim',
      shortName: 'MEB',
      role: 'OSB Teknik Liseleri, FATİH YZ, Türkiye Yüzyılı Maarif & Bilim Merkezleri',
      projects: [
        {
          id: 'proj_meb_osb_lise',
          name: 'OSB Mesleki ve Teknik Liseler Sanayi Entegrasyonu',
          description:
            'Organize sanayi bölgeleri içinde açılan teknik kolejlerle savunma ve imalat fabrikalarına doğrudan nitelikli teknisyen yetiştirir.',
          imageUrl: PROJECT_PHOTOS.mebVocational,
          fallbackTheme: 'education',
          ppCost: 55,
          treasuryCost: 160,
          durationDays: 35,
          effects: [
            { label: '+14% Sivil & Askeri Fabrika Verimi', kind: 'positive' },
            { label: '+6% İnsan Gücü', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 10, militaryOutputPct: 6, manpowerPct: 6 },
        },
        {
          id: 'proj_meb_fatih_yz',
          name: 'FATİH-2 Yapay Zekâ ve Kodlama Sınıfları',
          description:
            'Tüm fen ve Anadolu liselerine robotik kodlama atölyeleri ile kişiselleştirilmiş yapay zekâ eğitim platformu kazandırır.',
          imageUrl: PROJECT_PHOTOS.mebFatih,
          fallbackTheme: 'education',
          ppCost: 60,
          treasuryCost: 170,
          durationDays: 35,
          effects: [
            { label: '+16% Araştırma Hızı', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 16, stabilityDelta: 4 },
        },
        {
          id: 'proj_meb_savunma_liseleri',
          name: 'ASELSAN, TUSAŞ & Teknopark Odaklı Özel Fen Liseleri Ağı',
          description:
            'Üstün yetenekli gençleri lise çağından itibaren havacılık, çip ve yapay zekâ laboratuvarlarıyla buluşturur.',
          imageUrl: PROJECT_PHOTOS.mebFatih,
          fallbackTheme: 'tech',
          ppCost: 60,
          treasuryCost: 180,
          durationDays: 35,
          effects: [
            { label: '+14% Teknoloji Hızı', kind: 'positive' },
            { label: '+6% Savunma Ar-Ge', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 14, militaryOutputPct: 6 },
        },
        {
          id: 'proj_meb_okul_oncesi',
          name: '81 İl Okul Öncesi Eğitim ve Öğretmen Akademisi Reformu',
          description:
            'Erken çocukluk eğitimini ülke genelinde yaygınlaştırır, modern öğretmen akademileriyle eğitim kalitesini yükseltir.',
          imageUrl: PROJECT_PHOTOS.familySupport,
          fallbackTheme: 'education',
          ppCost: 50,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+8% İstikrar & Toplumsal Refah', kind: 'positive' },
            { label: '+6% İşgücü Verimliliği', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, civilianSpeedPct: 6 },
        },
      ],
    },
  ],

  // 13. Kültür ve Turizm Bakanlığı (1 Institution, 4 Projects)
  culture: [
    {
      id: 'inst_tga',
      name: 'TGA (Türkiye Turizm Tanıtım Ajansı)',
      shortName: 'TGA',
      role: 'Taş Tepeler, Gece Müzeciliği, Kültür Yolu & Küresel Dizi/Marka',
      projects: [
        {
          id: 'proj_tga_tas_tepeler',
          name: 'Taş Tepeler, Göbeklitepe ve Kültür Yolu Festivalleri',
          description:
            '12 bin yıllık insanlık mirası Taş Tepeler kazıları ve 20 şehirlik Kültür Yolu festivalleriyle küresel turizm gelirini rekor düzeye çıkarır.',
          imageUrl: PROJECT_PHOTOS.tgaGobeklitepe,
          fallbackTheme: 'culture',
          ppCost: 50,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+$24M/gün Turizm Geliri', kind: 'positive' },
            { label: '+0,5/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 24, dailyPoliticalPowerFlat: 0.5 },
        },
        {
          id: 'proj_gece_muzeciligi',
          name: 'Efes & Geleceğe Miras Gece Müzeciliği Programı',
          description:
            'Efes, Hierapolis, Patara ve Aspendos gibi antik kentleri ışıklandırıp gece ziyaretine açarak yüksek harcamalı kültür turizmini büyütür.',
          imageUrl: PROJECT_PHOTOS.ephesus,
          fallbackTheme: 'culture',
          ppCost: 50,
          treasuryCost: 140,
          durationDays: 25,
          effects: [
            { label: '+$20M/gün Kültür Turizmi', kind: 'positive' },
            { label: '+4% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 20, stabilityDelta: 4 },
        },
        {
          id: 'proj_kapadokya_dort_mevsim',
          name: 'Kapadokya, Gastronomi & Dört Mevsim Turizm Koridoru',
          description:
            'Turizmi 12 aya ve 81 ile yayarak kış, gastronomi ve inanç turizminden sürekli döviz akışı sağlar.',
          imageUrl: PROJECT_PHOTOS.cappadocia,
          fallbackTheme: 'culture',
          ppCost: 55,
          treasuryCost: 165,
          durationDays: 30,
          effects: [
            { label: '+$26M/gün Döviz Geliri', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 26, stabilityDelta: 5 },
        },
        {
          id: 'proj_turk_dizi_yumusak_guc',
          name: 'Türk Sinema, Dizi ve Dijital Kültür İhracatı Platformu',
          description:
            '170+ ülkeye ulaşan Türk yapımlarını küresel dijital platolarda destekleyerek yumuşak güç prestijini ve turizm talebini katlar.',
          imageUrl: PROJECT_PHOTOS.familySupport,
          fallbackTheme: 'culture',
          ppCost: 45,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+0,9/g Politik Puan & Prestij', kind: 'positive' },
            { label: '+$14M/gün İhracat Geliri', kind: 'positive' },
          ],
          modifiers: { dailyPoliticalPowerFlat: 0.9, dailyTreasuryDeltaFlat: 14 },
        },
      ],
    },
  ],

  // 14. Aile ve Sosyal Hizmetler Bakanlığı (1 Institution, 4 Projects)
  family: [
    {
      id: 'inst_aile_fonu',
      name: 'Aile ve Gençlik Fonu',
      shortName: 'Aile Fonu',
      role: 'Evlilik Kredisi, Nüfus Destek Paketi, Kreş & Sosyal Koruma',
      projects: [
        {
          id: 'proj_aile_destek',
          name: 'Evlilik ve Genç Aile Destek Paketi',
          description:
            'Faizsiz evlilik kredisi, çok çocuklu aile desteği ve yaygın kreş ağıyla demografik dinamizmi ve insan gücü artışını hızlandırır.',
          imageUrl: PROJECT_PHOTOS.familySupport,
          fallbackTheme: 'urban',
          ppCost: 55,
          treasuryCost: 190,
          durationDays: 30,
          effects: [
            { label: '+16% Nüfus Artış Hızı', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
            { label: '-$8M/gün Hazine Gideri', kind: 'negative' },
          ],
          modifiers: { manpowerPct: 16, stabilityDelta: 6, dailyTreasuryDeltaFlat: -8 },
        },
        {
          id: 'proj_mahalle_kres',
          name: '81 İl Ücretsiz Mahalle Kreşleri & Kadın İstihdam Desteği',
          description:
            'Çalışan ailelere yaygın çocuk bakım desteği sunarak işgücü katılımını ve sivil üretim hızını yükseltir.',
          imageUrl: PROJECT_PHOTOS.tokiHousing,
          fallbackTheme: 'urban',
          ppCost: 50,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+10% Sivil Üretim Hızı', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 10, stabilityDelta: 6 },
        },
        {
          id: 'proj_aile_kalkan_dijital',
          name: 'Dijital Sosyal Yardım Bütünleşik Veri & Vatandaşlık Maaşı',
          description:
            'İhtiyaç sahiplerini anlık tespit edip nokta atışı sosyal koruma sağlayan akıllı refah kalkanı.',
          imageUrl: PROJECT_PHOTOS.gibTax,
          fallbackTheme: 'urban',
          ppCost: 55,
          treasuryCost: 175,
          durationDays: 30,
          effects: [
            { label: '+10% Toplumsal İstikrar', kind: 'positive' },
            { label: '-$5M/gün Sosyal Bütçe', kind: 'negative' },
          ],
          modifiers: { stabilityDelta: 10, dailyTreasuryDeltaFlat: -5 },
        },
        {
          id: 'proj_yasli_bakim_agi',
          name: 'Aktif Yaşlanma ve Evde Bakım Sağlık-Sosyal Kampüsleri',
          description:
            'Yaşlı ve engelli bakım merkezlerini modern sağlık altyapısıyla birleştirerek toplumsal dayanışmayı pekiştirir.',
          imageUrl: PROJECT_PHOTOS.healthHospital,
          fallbackTheme: 'health',
          ppCost: 45,
          treasuryCost: 140,
          durationDays: 25,
          effects: [
            { label: '+8% İstikrar', kind: 'positive' },
            { label: '+5% İnsan Gücü Refahı', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, manpowerPct: 5 },
        },
      ],
    },
  ],

  // 15. Çalışma ve Sosyal Güvenlik Bakanlığı (1 Institution, 4 Projects)
  labor: [
    {
      id: 'inst_iskur_sgk',
      name: 'İŞKUR & SGK',
      shortName: 'İŞKUR/SGK',
      role: 'Nitelikli İş Gücü, Genç İstihdamı, İş Güvenliği & SGK Dijitalleşme',
      projects: [
        {
          id: 'proj_iskur_istihdam',
          name: 'Nitelikli İş Gücü ve Sanayi İstihdam Paketi',
          description:
            'Stratejik imalat ve teknoloji fabrikalarında işbaşı eğitim ve SGK prim desteğiyle sivil ve askeri üretim verimliliğini artırır.',
          imageUrl: PROJECT_PHOTOS.laborIndustry,
          fallbackTheme: 'tech',
          ppCost: 55,
          treasuryCost: 150,
          durationDays: 30,
          effects: [
            { label: '+14% Fabrika Verimliliği', kind: 'positive' },
            { label: '+5% Askeri Üretim', kind: 'positive' },
          ],
          modifiers: { civilianSpeedPct: 14, militaryOutputPct: 5 },
        },
        {
          id: 'proj_genc_istihdam_kalkan',
          name: 'Üniversiteli Genç İstihdamı & Ulusal Staj Seferberliği',
          description:
            'Yeni mezun mühendis ve yazılımcıların ilk 2 yıl sigorta primini üstlenerek beyin göçünü tersine çevirir.',
          imageUrl: PROJECT_PHOTOS.mebFatih,
          fallbackTheme: 'tech',
          ppCost: 50,
          treasuryCost: 145,
          durationDays: 30,
          effects: [
            { label: '+10% Teknoloji Hızı', kind: 'positive' },
            { label: '+8% İnsan Gücü Verimi', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 10, manpowerPct: 8 },
        },
        {
          id: 'proj_sgk_dijital_denetim',
          name: 'SGK Aktüeryal Denge ve Dijital Kayıtlı İstihdam Sistemi',
          description:
            'Kayıt dışı istihdamı yapay zekâyla önleyerek sosyal güvenlik bütçesini güçlendirir ve işçi haklarını güvenceye alır.',
          imageUrl: PROJECT_PHOTOS.tcmbDigital,
          fallbackTheme: 'finance',
          ppCost: 55,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+$18M/gün SGK Geliri', kind: 'positive' },
            { label: '+5% İstikrar', kind: 'positive' },
          ],
          modifiers: { dailyTreasuryDeltaFlat: 18, stabilityDelta: 5 },
        },
        {
          id: 'proj_is_guvenligi_sifir',
          name: 'Ağır Sanayi ve Madenlerde Akıllı İş Güvenliği Sensör Ağı',
          description:
            'Maden ve fabrikalarda IoT tabanlı erken uyarı sistemleriyle iş kazalarını önleyip çalışma barışını yükseltir.',
          imageUrl: PROJECT_PHOTOS.mebVocational,
          fallbackTheme: 'security',
          ppCost: 45,
          treasuryCost: 130,
          durationDays: 25,
          effects: [
            { label: '+8% İstikrar', kind: 'positive' },
            { label: '+6% Maden & Sanayi Verimi', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 8, civilianSpeedPct: 6 },
        },
      ],
    },
  ],

  // 16. Gençlik ve Spor Bakanlığı (1 Institution, 4 Projects)
  youth: [
    {
      id: 'inst_teknofest',
      name: 'TEKNOFEST & Gençlik Merkezleri',
      shortName: 'TEKNOFEST',
      role: 'TEKNOFEST Kuşağı, Deneyap Atölyeleri, Olimpik Tesisler & KYK',
      projects: [
        {
          id: 'proj_teknofest_agi',
          name: 'TEKNOFEST Teknoloji Takımları ve Gençlik Kampları Ağı',
          description:
            'Roket, İHA, yapay zekâ ve otonom araç takımlarına 81 ilde atölye ve malzeme desteği vererek genç insan gücünü ve teknoloji hızını büyütür.',
          imageUrl: PROJECT_PHOTOS.youthTeknofest,
          fallbackTheme: 'air',
          ppCost: 50,
          treasuryCost: 140,
          durationDays: 30,
          effects: [
            { label: '+15% İnsan Gücü Kazanımı', kind: 'positive' },
            { label: '+10% Teknoloji Hızı', kind: 'positive' },
          ],
          modifiers: { manpowerPct: 15, dailyTechPct: 10 },
        },
        {
          id: 'proj_deneyap_81_il',
          name: 'Deneyap Teknoloji Atölyeleri & Genç Girişim Kuluçka Ağı',
          description:
            'Her ilde genç mucitlere ücretsiz 3D yazıcı, çip tasarım ve yazılım laboratuvarı sağlayarak mühendislik havuzunu büyütür.',
          imageUrl: PROJECT_PHOTOS.tubitakChip,
          fallbackTheme: 'tech',
          ppCost: 50,
          treasuryCost: 135,
          durationDays: 30,
          effects: [
            { label: '+12% Teknoloji Hızı', kind: 'positive' },
            { label: '+5% Savunma & Sanayi Yeteneği', kind: 'positive' },
          ],
          modifiers: { dailyTechPct: 12, militaryOutputPct: 5 },
        },
        {
          id: 'proj_olimpik_spor_kampus',
          name: '2032 Olimpik Hazırlık Merkezleri ve Spor Vadileri',
          description:
            'Atletizm, yüzme ve takım sporlarında uluslararası kampüslerle genç nüfusun fiziksel direncini ve ulusal prestiji yükseltir.',
          imageUrl: PROJECT_PHOTOS.olympicStadium,
          fallbackTheme: 'culture',
          ppCost: 50,
          treasuryCost: 160,
          durationDays: 30,
          effects: [
            { label: '+10% İnsan Gücü & Moral', kind: 'positive' },
            { label: '+6% İstikrar', kind: 'positive' },
          ],
          modifiers: { manpowerPct: 10, stabilityDelta: 6 },
        },
        {
          id: 'proj_kyk_yeni_nesil',
          name: 'Yeni Nesil KYK Öğrenci Yurtları ve Dijital Gençlik Kartı',
          description:
            'Üniversite öğrencilerine modern barınma, yüksek hızlı internet ve kültür-spor erişimi sunarak toplumsal memnuniyeti artırır.',
          imageUrl: PROJECT_PHOTOS.tokiHousing,
          fallbackTheme: 'urban',
          ppCost: 45,
          treasuryCost: 150,
          durationDays: 25,
          effects: [
            { label: '+9% İstikrar', kind: 'positive' },
            { label: '+0,5/g Politik Puan', kind: 'positive' },
          ],
          modifiers: { stabilityDelta: 9, dailyPoliticalPowerFlat: 0.5 },
        },
      ],
    },
  ],
};
