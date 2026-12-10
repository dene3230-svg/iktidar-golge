import milBallisticMissile from '../assets/images/mil_ballistic_missile_1796892888693.jpg';
import milF16Fighter from '../assets/images/mil_f16_fighter_1796892900605.jpg';
import milLhdAnadolu from '../assets/images/mil_lhd_anadolu_1796892889723.jpg';
import milMechanizedInfantry from '../assets/images/mil_mechanized_infantry_1796892889751.jpg';
import milSpecialForces from '../assets/images/mil_special_forces_1796892890520.jpg';
import milUsvFastAttack from '../assets/images/mil_usv_fast_attack_1796892891312.jpg';
import type { MilitaryUnitId } from '../game/militaryData';

export interface MilitaryPhotoAsset {
  src: string;
  fallbackSrc: string;
  alt: string;
}

/**
 * Photorealistic & authentic military equipment photography for all 17 units.
 * Every external Wikimedia Commons URL has a guaranteed local generated photographic fallback.
 */
export const MILITARY_UNIT_PHOTOS: Record<MilitaryUnitId, MilitaryPhotoAsset> = {
  // 1. Kara Kuvvetleri
  mechanized: {
    src: milMechanizedInfantry,
    fallbackSrc: milMechanizedInfantry,
    alt: 'Mekanize Piyade Taburu Zırhlı Muharebe Araçları',
  },
  commando: {
    src: milSpecialForces,
    fallbackSrc: milSpecialForces,
    alt: 'Özel Kuvvetler Bordo Bereliler Dağ Komando Taburu',
  },
  altay: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Altay_Tank.jpg/500px-Altay_Tank.jpg',
    fallbackSrc: milMechanizedInfantry,
    alt: 'ALTAY Ana Muharebe Tank Taburu',
  },
  firtina: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/T-155F%C4%B1rt%C4%B1na_%281%29.jpg/500px-T-155F%C4%B1rt%C4%B1na_%281%29.jpg',
    fallbackSrc: milBallisticMissile,
    alt: 'T-155 FIRTINA-2 Kundağı Motorlu Topçu ve ÇNRA Bataryası',
  },
  pars: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Bangladesh_Army_Otokar_Cobra_%2823317168980%29.jpg/500px-Bangladesh_Army_Otokar_Cobra_%2823317168980%29.jpg',
    fallbackSrc: milMechanizedInfantry,
    alt: 'PARS / ALTUĞ Zırhlı Tanksavar ve Keşif Bölüğü',
  },

  // 2. Hava Kuvvetleri
  kaan: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/IMG-TAI-TFX.jpg/500px-IMG-TAI-TFX.jpg',
    fallbackSrc: milF16Fighter,
    alt: 'KAAN 5. Nesil Milli Muharip Uçak Filosu',
  },
  f16: {
    src: milF16Fighter,
    fallbackSrc: milF16Fighter,
    alt: 'F-16 Blok 70 Çok Maksatlı Av-Bombardıman Filosu',
  },
  siha: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/H%C3%BCrjet%2C_Anka-3_ve_H%C3%BCrku%C5%9F.jpg/500px-H%C3%BCrjet%2C_Anka-3_ve_H%C3%BCrku%C5%9F.jpg',
    fallbackSrc: milF16Fighter,
    alt: 'AKINCI / KIZILELMA / ANKA-3 Taarruz SİHA Filosu',
  },
  atak: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/TAI_ATAK-2_Teknofest2019_%281%29.jpg/500px-TAI_ATAK-2_Teknofest2019_%281%29.jpg',
    fallbackSrc: milF16Fighter,
    alt: 'ATAK / ATAK-2 Ağır Taarruz Helikopter Filosu',
  },

  // 3. Deniz Kuvvetleri
  frigate: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/TCG_Istanbul.jpg/500px-TCG_Istanbul.jpg',
    fallbackSrc: milLhdAnadolu,
    alt: 'TCG İSTANBUL İSTİF Sınıfı Fırkateyn',
  },
  submarine: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/ROKS_Yun_Bonggil_%28SS_077%29_190605-N-SS370-0028.jpg/500px-ROKS_Yun_Bonggil_%28SS_077%29_190605-N-SS370-0028.jpg',
    fallbackSrc: milUsvFastAttack,
    alt: 'REİS / MİLDEN Sınıfı AIP Denizaltı',
  },
  anadolu: {
    src: milLhdAnadolu,
    fallbackSrc: milLhdAnadolu,
    alt: 'TCG ANADOLU Çok Maksatlı Amfibi Hücum SİHA Gemisi',
  },
  usv: {
    src: milUsvFastAttack,
    fallbackSrc: milUsvFastAttack,
    alt: 'ULAQ / MARLİN Hücumbot ve SİDA Sürü Filosu',
  },

  // 4. Hava ve Füze Savunma Sistemleri
  siper: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/U-s-service-members-stand-by-a-patriot-missile-battery-in-gaziantep-turkey.jpg/500px-U-s-service-members-stand-by-a-patriot-missile-battery-in-gaziantep-turkey.jpg',
    fallbackSrc: milBallisticMissile,
    alt: 'Çelik Kubbe SİPER Uzun Menzilli Hava Savunma Bataryası',
  },
  hisar: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Missile_Rocketsan_Teknofest2023_%281%29.jpg/500px-Missile_Rocketsan_Teknofest2023_%281%29.jpg',
    fallbackSrc: milBallisticMissile,
    alt: 'HİSAR-O+ / HİSAR-A+ Hava Savunma Sistemi',
  },
  korkut: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/ZSU-23-4-Camp-Pendleton.jpg/500px-ZSU-23-4-Camp-Pendleton.jpg',
    fallbackSrc: milMechanizedInfantry,
    alt: 'KORKUT & EJDERHA Anti-İHA Yakın Hava Savunma Sistemi',
  },
  tayfun: {
    src: milBallisticMissile,
    fallbackSrc: milBallisticMissile,
    alt: 'TAYFUN / BORA Taktik Balistik Füze Bataryası',
  },
};
