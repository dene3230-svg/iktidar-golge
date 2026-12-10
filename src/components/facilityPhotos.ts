import thermalImg from '../assets/images/facility_thermal_power_1796891894881.jpg';
import gasPowerImg from '../assets/images/facility_gas_power_1796891896481.jpg';
import hydroDamImg from '../assets/images/facility_hydro_dam_1796891896909.jpg';
import foodProcessingImg from '../assets/images/facility_food_processing_1796891898895.jpg';
import textileMillImg from '../assets/images/facility_textile_mill_1796891896836.jpg';
import openpitMineImg from '../assets/images/facility_openpit_mine_1796891897423.jpg';
import type { MapBuildToolId } from '../game/economyData';

export interface FacilityPhotoSpec {
  id: MapBuildToolId;
  primaryUrl: string;
  fallbackUrl: string;
  alt: string;
  categoryLabel: string;
}

/**
 * Verified real-world Wikimedia Commons photography paired with high-resolution
 * local industrial photographs as instant zero-error fallbacks.
 */
export const FACILITY_PHOTOS: Record<MapBuildToolId, FacilityPhotoSpec> = {
  civilian: {
    id: 'civilian',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/8a/Automation_of_foundry_with_robot.jpg',
    fallbackUrl: textileMillImg,
    alt: 'Modern organize sanayi bölgesi üretim bandı ve sivil fabrika tesisi',
    categoryLabel: 'Organize Sanayi Bölgesi',
  },
  military: {
    id: 'military',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Altay_Tank.jpg/500px-Altay_Tank.jpg',
    fallbackUrl: gasPowerImg,
    alt: 'Savunma sanayii ağır zırhlı araç üretim hattı',
    categoryLabel: 'Savunma Sanayii',
  },
  shipyard: {
    id: 'shipyard',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/TCG_Istanbul.jpg/500px-TCG_Istanbul.jpg',
    fallbackUrl: hydroDamImg,
    alt: 'Denizcilik ve fırkateyn inşa tersanesi kuru havuz kompleksi',
    categoryLabel: 'Denizcilik & Gemi İnşa',
  },
  power_coal: {
    id: 'power_coal',
    primaryUrl: thermalImg,
    fallbackUrl: gasPowerImg,
    alt: 'Kömür ve linyit termik enerji santrali soğutma kuleleri',
    categoryLabel: 'Baz Yük Termik',
  },
  power_gas: {
    id: 'power_gas',
    primaryUrl: gasPowerImg,
    fallbackUrl: thermalImg,
    alt: 'Modern doğalgaz kombine çevrim türbin enerji santrali',
    categoryLabel: 'Doğalgaz Çevrim',
  },
  power_hydro: {
    id: 'power_hydro',
    primaryUrl: hydroDamImg,
    fallbackUrl: gasPowerImg,
    alt: 'Beton kemer hidroelektrik barajı ve türbin santrali',
    categoryLabel: 'Hidroelektrik Baraj',
  },
  power_solar_wind: {
    id: 'power_solar_wind',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/Wind_turbines_in_Bozcaada.jpg/500px-Wind_turbines_in_Bozcaada.jpg',
    fallbackUrl: hydroDamImg,
    alt: 'Yenilenebilir rüzgâr türbinleri ve güneş enerjisi santrali',
    categoryLabel: 'Yenilenebilir GES/RES',
  },
  power_nuclear: {
    id: 'power_nuclear',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Akkuyu_Nuclear_Power_Plant.jpg/500px-Akkuyu_Nuclear_Power_Plant.jpg',
    fallbackUrl: thermalImg,
    alt: 'Nükleer güç santrali reaktör kubbesi ve enerji kompleksi',
    categoryLabel: 'Nükleer Güç (NGS)',
  },
  factory_food: {
    id: 'factory_food',
    primaryUrl: foodProcessingImg,
    fallbackUrl: textileMillImg,
    alt: 'Modern et entegre ve hijyenik gıda işleme fabrikası üretim hattı',
    categoryLabel: 'Yiyecek & Et Üretimi',
  },
  factory_textile: {
    id: 'factory_textile',
    primaryUrl: textileMillImg,
    fallbackUrl: foodProcessingImg,
    alt: 'Endüstriyel otomatik dokuma ve tekstil konfeksiyon fabrikası',
    categoryLabel: 'Kıyafet & Tekstil',
  },
  factory_pharma: {
    id: 'factory_pharma',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Smallpox_vaccine.jpg/500px-Smallpox_vaccine.jpg',
    fallbackUrl: foodProcessingImg,
    alt: 'Steril farmasötik ilaç ve kimya üretim laboratuvarı',
    categoryLabel: 'İlaç & Kimya Sanayi',
  },
  oil: {
    id: 'oil',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/West_Texas_Pumpjack.JPG/500px-West_Texas_Pumpjack.JPG',
    fallbackUrl: openpitMineImg,
    alt: 'Petrol sondaj kulesi ve atbaşı ham petrol üretim sahası',
    categoryLabel: 'Petrol Sondaj Sahası',
  },
  natural_gas: {
    id: 'natural_gas',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Deep_Value_Driller_docked_at_Nedrev%C3%A5ge.jpg/500px-Deep_Value_Driller_docked_at_Nedrev%C3%A5ge.jpg',
    fallbackUrl: gasPowerImg,
    alt: 'Açık deniz doğalgaz sondaj gemisi ve boru hattı platformu',
    categoryLabel: 'Doğalgaz Platformu',
  },
  rare_earth: {
    id: 'rare_earth',
    primaryUrl: openpitMineImg,
    fallbackUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Boron_R105.jpg/500px-Boron_R105.jpg',
    alt: 'Açık maden bor işletmesi ve nadir toprak elementleri rafinerisi',
    categoryLabel: 'Bor & NTE Rafinerisi',
  },
  chrome: {
    id: 'chrome',
    primaryUrl: openpitMineImg,
    fallbackUrl: thermalImg,
    alt: 'Açık ocak krom madeni ve cevher zenginleştirme tesisi',
    categoryLabel: 'Krom Maden Ocağı',
  },
  steel: {
    id: 'steel',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/8a/Automation_of_foundry_with_robot.jpg',
    fallbackUrl: openpitMineImg,
    alt: 'Entegre demir-çelik döküm ve haddehane kompleksi',
    categoryLabel: 'Demir-Çelik Entegre',
  },
  timber: {
    id: 'timber',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/63850_Eskin-Bozova-%C5%9Eanl%C4%B1urfa%2C_Turkey_-_panoramio_%281%29.jpg/500px-63850_Eskin-Bozova-%C5%9Eanl%C4%B1urfa%2C_Turkey_-_panoramio_%281%29.jpg',
    fallbackUrl: hydroDamImg,
    alt: 'Endüstriyel ormancılık ve kereste işleme sahası',
    categoryLabel: 'Orman & Kereste',
  },
  concrete: {
    id: 'concrete',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Frac_job_in_process.JPG/500px-Frac_job_in_process.JPG',
    fallbackUrl: openpitMineImg,
    alt: 'Endüstriyel çimento klinker ve hazır beton üretim tesisi',
    categoryLabel: 'Çimento & Beton',
  },
  uranium: {
    id: 'uranium',
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Akkuyu_Nuclear_Power_Plant.jpg/500px-Akkuyu_Nuclear_Power_Plant.jpg',
    fallbackUrl: openpitMineImg,
    alt: 'Uranyum cevher işleme ve nükleer yakıt zenginleştirme kompleksi',
    categoryLabel: 'Uranyum & Nükleer Yakıt',
  },
};

export const ECONOMY_CATEGORY_THUMBS = {
  tax: {
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Central_Bank_of_the_Republic_of_Turkey_Tower%2C_Istanbul..jpg/500px-Central_Bank_of_the_Republic_of_Turkey_Tower%2C_Istanbul..jpg',
    fallbackUrl: gasPowerImg,
    alt: 'Merkez bankası ve ulusal maliye binası',
  },
  facilities: {
    primaryUrl: gasPowerImg,
    fallbackUrl: thermalImg,
    alt: 'Ulusal enerji santrali ve sanayi kompleksi',
  },
  resources: {
    primaryUrl: openpitMineImg,
    fallbackUrl: thermalImg,
    alt: 'Açık maden işletmesi ve enerji sahaları',
  },
  trade: {
    primaryUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/TCG_Istanbul.jpg/500px-TCG_Istanbul.jpg',
    fallbackUrl: hydroDamImg,
    alt: 'Uluslararası deniz ticareti ve tedarik zinciri',
  },
} as const;
