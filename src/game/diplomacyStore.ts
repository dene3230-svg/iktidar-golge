import type { CountryData } from '../types/game';
import { getDiplomaticRelation } from './mapModes';

export type CasusBelliTypeId =
  | 'border_security'
  | 'historical_claim'
  | 'energy_dispute'
  | 'regime_intervention';

export interface CasusBelliOption {
  id: CasusBelliTypeId;
  title: string;
  description: string;
  ppCost: number;
  prepDays: number;
}

export const CASUS_BELLI_OPTIONS: CasusBelliOption[] = [
  {
    id: 'border_security',
    title: 'Sınır İhlali & Güvenlik Koridoru',
    description: 'Sınır hattındaki ihlallere karşı askeri güvenlik kuşağı oluşturma gerekçesi.',
    ppCost: 50,
    prepDays: 20,
  },
  {
    id: 'energy_dispute',
    title: 'Enerji & Kaynak Anlaşmazlığı',
    description: 'Deniz yetki alanı, doğal gaz veya stratejik maden sahaları üzerindeki hak çatışması.',
    ppCost: 60,
    prepDays: 20,
  },
  {
    id: 'historical_claim',
    title: 'Tarihi Hak İddiası',
    description: 'Tarihi ve kültürel bağlara dayanan meşru toprak ve nüfuz talebi.',
    ppCost: 70,
    prepDays: 20,
  },
  {
    id: 'regime_intervention',
    title: 'Rejim Değişikliği / Müdahale',
    description: 'Bölgesel tehdit oluşturan yönetime karşı kapsamlı stratejik müdahale gerekçesi.',
    ppCost: 80,
    prepDays: 20,
  },
];

export const CASUS_BELLI_BY_ID: Record<CasusBelliTypeId, CasusBelliOption> = Object.fromEntries(
  CASUS_BELLI_OPTIONS.map((opt) => [opt.id, opt])
) as Record<CasusBelliTypeId, CasusBelliOption>;

export interface ActiveCasusBelli {
  typeId: CasusBelliTypeId;
  title: string;
  startedDay: number;
  progressDays: number;
  totalDays: number;
  ready: boolean;
  expiresDay: number;
}

export interface OccupiedProvinceRecord {
  provinceId: string;
  provinceName: string;
  originalOwnerIso3: string;
  occupierIso3: string;
  lon: number;
  lat: number;
  warScoreCost: number;
}

export interface AnnexedProvinceRecord {
  provinceId: string;
  provinceName: string;
  previousOwnerIso3: string;
  newOwnerIso3: string;
  lon: number;
  lat: number;
}

export type DiplomaticStatusKey =
  | 'war'
  | 'vassal'
  | 'ally'
  | 'trade_partner'
  | 'peace';

export interface CountryDiplomacyRecord {
  countryId: string;
  isoNumeric: string;
  relationScore: number; // -100 .. +100
  nonAggressionPact: boolean;
  militaryAlliance: boolean;
  militaryAccess: boolean;
  tradeAgreement: boolean;
  sanctioned: boolean;
  isVassal: boolean;
  vassalDailyTreasury: number;
  vassalDailyResource: number;
  reparationsDaysLeft: number;
  reparationsDailyTreasury: number;
  demilitarizedDaysLeft: number;
  casusBelli: ActiveCasusBelli | null;
  truceDaysLeft: number;
}

export interface DiplomacyActionResult {
  ok: boolean;
  message: string;
  usedCasusBelli?: boolean;
}

export interface PeaceTreatyTerms {
  enemyCountryId: string;
  whitePeace: boolean;
  annexProvinceIds: string[];
  makeVassal: boolean;
  warReparations: boolean;
}

export interface DiplomacyEconomyBridge {
  getSnapshot: () => {
    politicalPower: number;
    treasury: number;
    stability: number;
  };
  spendResources: (ppCost: number, treasuryCost: number) => boolean;
  addTreasury: (amount: number) => void;
  applyStabilityDelta: (delta: number) => void;
  signTradeAgreement: (partnerCountryId: string) => { ok: boolean; detail?: string };
  cancelTradeAgreement?: (partnerCountryId: string) => void;
  applyDiplomaticTribute?: (treasuryAmount: number, resourceBonus: number) => void;
}

export interface DiplomacySnapshot {
  playerCountryId: string;
  playerIsoNumeric: string;
  currentDay: number;
  records: Record<string, CountryDiplomacyRecord>;
  annexedProvinces: Record<string, AnnexedProvinceRecord>;
  vassalCount: number;
  dailyTributeTreasury: number;
  dailyReparationsTreasury: number;
  version: number;
}

function clampRelation(score: number): number {
  return Math.max(-100, Math.min(100, Math.round(score)));
}

export function computeDiplomaticStatus(
  rec: CountryDiplomacyRecord,
  isAtWar: boolean
): { key: DiplomaticStatusKey; label: string } {
  if (isAtWar) return { key: 'war', label: 'SAVAŞ HALİ' };
  if (rec.isVassal) return { key: 'vassal', label: 'Vasal / Himaye' };
  if (rec.militaryAlliance) return { key: 'ally', label: 'Müttefik' };
  if (rec.tradeAgreement) return { key: 'trade_partner', label: 'Ticaret Ortağı' };
  return { key: 'peace', label: 'Barış' };
}

export function computeRelationColor(score: number, isAtWar: boolean, isVassal: boolean): string {
  if (isAtWar) return '#dc2626';
  if (isVassal) return '#8b5cf6';
  if (score >= 75) return '#16a34a';
  if (score >= 45) return '#4ade80';
  if (score >= 10) return '#2dd4bf';
  if (score >= -15) return '#64748b';
  if (score >= -50) return '#f97316';
  return '#b91c1c';
}

export class DiplomacyStore {
  private playerCountry: CountryData;
  private allCountries: CountryData[] = [];
  private countryById = new Map<string, CountryData>();
  private countryByIsoNum = new Map<string, CountryData>();
  private records = new Map<string, CountryDiplomacyRecord>();
  private annexedProvinces = new Map<string, AnnexedProvinceRecord>();
  private currentDay = 0;
  private version = 1;
  private economyBridge: DiplomacyEconomyBridge | null;
  private listeners = new Set<() => void>();
  private cachedSnapshot: DiplomacySnapshot | null = null;

  constructor(initialPlayer?: CountryData, economyBridge?: DiplomacyEconomyBridge) {
    this.economyBridge = economyBridge ?? null;
    this.playerCountry = initialPlayer ?? {
      id: 'TUR',
      iso2: 'tr',
      isoNumeric: '792',
      name: 'Türkiye',
      code: 'TR',
      region: 'Avrasya',
      capitalId: 'ankara',
      leaderName: 'Recep Tayyip Erdoğan',
      leaderTitle: 'Cumhurbaşkanı',
      population: 85.8,
      manpower: 54400,
      gdp: 1520,
      treasury: 1800,
      techPoints: 14.5,
      stability: 72,
      color: '#a8331c',
      labelPoint: [35.1, 39.1],
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    this.version++;
    this.cachedSnapshot = null;
    for (const l of this.listeners) l();
  }

  resetForCountry(playerCountry: CountryData, allCountries: CountryData[] = []) {
    this.playerCountry = playerCountry;
    this.allCountries = allCountries;
    this.countryById.clear();
    this.countryByIsoNum.clear();
    for (const c of allCountries) {
      this.countryById.set(c.id, c);
      this.countryByIsoNum.set(c.isoNumeric, c);
    }
    this.records.clear();
    this.annexedProvinces.clear();
    this.currentDay = 0;
    this.emit();
  }

  private ensureRecord(target: CountryData | { id: string; isoNumeric: string }): CountryDiplomacyRecord {
    const existing = this.records.get(target.id);
    if (existing) return existing;

    const baseRel = getDiplomaticRelation(this.playerCountry.isoNumeric, target.isoNumeric);
    const created: CountryDiplomacyRecord = {
      countryId: target.id,
      isoNumeric: target.isoNumeric,
      relationScore: clampRelation(baseRel.score),
      nonAggressionPact: baseRel.score >= 60,
      militaryAlliance: baseRel.score >= 82,
      militaryAccess: baseRel.score >= 82,
      tradeAgreement: baseRel.score >= 15,
      sanctioned: false,
      isVassal: false,
      vassalDailyTreasury: 0,
      vassalDailyResource: 0,
      reparationsDaysLeft: 0,
      reparationsDailyTreasury: 0,
      demilitarizedDaysLeft: 0,
      casusBelli: null,
      truceDaysLeft: 0,
    };
    this.records.set(target.id, created);
    return created;
  }

  getRecord(country: CountryData | { id: string; isoNumeric: string }): CountryDiplomacyRecord {
    return this.ensureRecord(country);
  }

  getRecordById(countryId: string): CountryDiplomacyRecord | null {
    const found = this.records.get(countryId);
    if (found) return found;
    const country = this.countryById.get(countryId);
    if (country) return this.ensureRecord(country);
    return null;
  }

  getLiveRelationByIsoNumeric(
    targetIsoNumeric: string,
    isAtWar = false
  ): {
    score: number;
    isVassal: boolean;
    isAlly: boolean;
    color: string;
    statusLabel: string;
    isFocus: boolean;
  } {
    if (targetIsoNumeric === this.playerCountry.isoNumeric) {
      return {
        score: 100,
        isVassal: false,
        isAlly: false,
        color: '#2563eb',
        statusLabel: 'Seçili Ülke',
        isFocus: true,
      };
    }
    const country = this.countryByIsoNum.get(targetIsoNumeric);
    if (!country) {
      const base = getDiplomaticRelation(this.playerCountry.isoNumeric, targetIsoNumeric);
      return {
        score: isAtWar ? -100 : base.score,
        isVassal: false,
        isAlly: !isAtWar && base.score >= 80,
        color: computeRelationColor(base.score, isAtWar, false),
        statusLabel: isAtWar ? 'SAVAŞ HALİ' : base.statusLabel,
        isFocus: false,
      };
    }
    const rec = this.ensureRecord(country);
    const st = computeDiplomaticStatus(rec, isAtWar);
    return {
      score: isAtWar ? -100 : rec.relationScore,
      isVassal: rec.isVassal,
      isAlly: rec.militaryAlliance,
      color: computeRelationColor(rec.relationScore, isAtWar, rec.isVassal),
      statusLabel: st.label,
      isFocus: false,
    };
  }

  canTraverseCountry(countryIso3: string): boolean {
    if (countryIso3 === this.playerCountry.id) return true;
    const rec = this.getRecordById(countryIso3);
    if (!rec) return false;
    return rec.isVassal || rec.militaryAccess || rec.militaryAlliance;
  }

  getProvinceOwner(provinceId: string, defaultCountryIso3: string): string {
    const annexed = this.annexedProvinces.get(provinceId);
    return annexed ? annexed.newOwnerIso3 : defaultCountryIso3;
  }

  getVassalIds(): string[] {
    const ids: string[] = [];
    for (const rec of this.records.values()) {
      if (rec.isVassal) ids.push(rec.countryId);
    }
    return ids;
  }

  getAllySupportBonusPower(): number {
    let bonus = 0;
    for (const rec of this.records.values()) {
      if (rec.isVassal) bonus += 42;
      else if (rec.militaryAlliance) bonus += 24;
    }
    return Math.min(240, bonus);
  }

  // --- PEACETIME DIPLOMACY ACTIONS ---

  improveRelations(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    const ppCost = 25;
    if (this.economyBridge && !this.economyBridge.spendResources(ppCost, 0)) {
      return { ok: false, message: `Yetersiz Politik Puan (${ppCost} PP gerekli).` };
    }
    rec.relationScore = clampRelation(rec.relationScore + 15);
    this.emit();
    return {
      ok: true,
      message: `${target.name} nezdinde diplomatik heyet gönderildi (+15 İlişki).`,
    };
  }

  sendDiplomaticNote(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    const ppCost = 15;
    if (this.economyBridge && !this.economyBridge.spendResources(ppCost, 0)) {
      return { ok: false, message: `Yetersiz Politik Puan (${ppCost} PP gerekli).` };
    }
    rec.relationScore = clampRelation(rec.relationScore - 20);
    if (rec.relationScore < 40) rec.nonAggressionPact = false;
    if (rec.relationScore < 60) {
      rec.militaryAlliance = false;
      rec.militaryAccess = false;
    }
    this.emit();
    return {
      ok: true,
      message: `${target.name} yönetimine sert diplomatik nota verildi (-20 İlişki).`,
    };
  }

  signNonAggressionPact(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.nonAggressionPact) {
      return { ok: false, message: `${target.name} ile Saldırmazlık Paktı zaten yürürlükte.` };
    }
    if (rec.relationScore < 50) {
      return {
        ok: false,
        message: `Saldırmazlık Paktı için en az +50 ilişki puanı gerekli (Mevcut: ${rec.relationScore}).`,
      };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(20, 0)) {
      return { ok: false, message: 'Yetersiz Politik Puan (20 PP gerekli).' };
    }
    rec.nonAggressionPact = true;
    rec.relationScore = clampRelation(rec.relationScore + 6);
    this.emit();
    return { ok: true, message: `${target.name} ile Saldırmazlık Paktı imzalandı.` };
  }

  proposeMilitaryAlliance(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.militaryAlliance) {
      return { ok: false, message: `${target.name} ile Askeri İttifak zaten aktif.` };
    }
    if (rec.relationScore < 75) {
      return {
        ok: false,
        message: `Askeri İttifak için en az +75 ilişki puanı gerekli (Mevcut: ${rec.relationScore}).`,
      };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(35, 0)) {
      return { ok: false, message: 'Yetersiz Politik Puan (35 PP gerekli).' };
    }
    rec.militaryAlliance = true;
    rec.nonAggressionPact = true;
    rec.militaryAccess = true;
    rec.relationScore = clampRelation(rec.relationScore + 10);
    this.emit();
    return {
      ok: true,
      message: `${target.name} ile stratejik Askeri İttifak kuruldu! Askeri geçiş izni açıldı.`,
    };
  }

  requestMilitaryAccess(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.militaryAccess) {
      return { ok: false, message: `${target.name} topraklarında askeri geçiş izni zaten mevcut.` };
    }
    if (rec.relationScore < 25 && !rec.isVassal) {
      return {
        ok: false,
        message: `Askeri geçiş izni için en az +25 ilişki gerekli (Mevcut: ${rec.relationScore}).`,
      };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(15, 0)) {
      return { ok: false, message: 'Yetersiz Politik Puan (15 PP gerekli).' };
    }
    rec.militaryAccess = true;
    rec.relationScore = clampRelation(rec.relationScore + 4);
    this.emit();
    return {
      ok: true,
      message: `${target.name} askeri geçiş iznini onayladı — tugaylarınız bu ülkeden geçebilir.`,
    };
  }

  sendAid(target: CountryData, treasuryAmount = 120): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (this.economyBridge && !this.economyBridge.spendResources(10, treasuryAmount)) {
      return {
        ok: false,
        message: `Yardım paketi için $${treasuryAmount}M Hazine ve 10 PP gerekli.`,
      };
    }
    rec.relationScore = clampRelation(rec.relationScore + 18);
    this.emit();
    return {
      ok: true,
      message: `${target.name} için $${treasuryAmount}M ekonomik & askeri yardım gönderildi (+18 İlişki).`,
    };
  }

  // --- TRADE & DIPLOMATIC VASSALAGE ---

  toggleTradeAgreement(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.tradeAgreement) {
      rec.tradeAgreement = false;
      rec.relationScore = clampRelation(rec.relationScore - 8);
      this.economyBridge?.cancelTradeAgreement?.(target.id);
      this.emit();
      return {
        ok: true,
        message: `${target.name} ile Ticaret Anlaşması iptal edildi.`,
      };
    }

    if (rec.sanctioned) {
      return {
        ok: false,
        message: 'Ekonomik yaptırım uygulanan ülkeyle ticaret anlaşması imzalanamaz; önce yaptırımı kaldırın.',
      };
    }
    if (rec.relationScore < -15) {
      return {
        ok: false,
        message: `Ticaret anlaşması için ilişkinin en az -15 üzerinde olması gerekir (Mevcut: ${rec.relationScore}).`,
      };
    }
    if (this.economyBridge) {
      const econRes = this.economyBridge.signTradeAgreement(target.id);
      if (!econRes.ok && econRes.detail && !econRes.detail.includes('bulunamadı')) {
        // Still allow universal diplomatic trade agreement for all 195+ countries if PP/Treasury permits
        if (!this.economyBridge.spendResources(15, 0)) {
          return { ok: false, message: 'Ticaret anlaşması için 15 PP gerekli.' };
        }
      }
    }
    rec.tradeAgreement = true;
    rec.relationScore = clampRelation(rec.relationScore + 10);
    this.emit();
    return {
      ok: true,
      message: `${target.name} ile serbest Ticaret Anlaşması imzalandı — Otomatik ithalat/ihracat açıldı.`,
    };
  }

  toggleEconomicSanctions(target: CountryData): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.sanctioned) {
      rec.sanctioned = false;
      rec.relationScore = clampRelation(rec.relationScore + 10);
      this.emit();
      return { ok: true, message: `${target.name} üzerindeki ekonomik yaptırımlar kaldırıldı.` };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(20, 0)) {
      return { ok: false, message: 'Ekonomik yaptırım kararı için 20 PP gerekli.' };
    }
    rec.sanctioned = true;
    rec.tradeAgreement = false;
    rec.relationScore = clampRelation(rec.relationScore - 28);
    this.economyBridge?.cancelTradeAgreement?.(target.id);
    this.emit();
    return {
      ok: true,
      message: `${target.name} ekonomisine ağır yaptırımlar uygulandı (-28 İlişki, ticaret askıya alındı).`,
    };
  }

  proposeDiplomaticVassalage(
    target: CountryData,
    playerCombatPower: number
  ): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    if (rec.isVassal) {
      return { ok: false, message: `${target.name} zaten himayeniz altında bir vasal devlet.` };
    }
    if (rec.relationScore < 80) {
      return {
        ok: false,
        message: `Diplomatik Vasallık (Himaye) teklifi için en az +80 ilişki gerekli (Mevcut: ${rec.relationScore}).`,
      };
    }

    const gdpRatio = this.playerCountry.gdp / Math.max(15, target.gdp);
    const estTargetMilitary = Math.max(120, Math.round(98 + Math.sqrt(Math.max(25, target.gdp) / 100) * 74));
    const milRatio = playerCombatPower / estTargetMilitary;

    if (gdpRatio < 1.8 && milRatio < 2.0) {
      return {
        ok: false,
        message: `${target.name} himaye teklifini reddetti — ekonomik veya askeri gücünüz hedef ülkeden belirgin biçimde üstün olmalı.`,
      };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(60, 0)) {
      return { ok: false, message: 'Diplomatik vasallık antlaşması için 60 PP gerekli.' };
    }

    this.convertToVassal(target);
    this.emit();
    return {
      ok: true,
      message: `${target.name} diplomatik himayenizi kabul ederek Vasal Devlet oldu! Günlük vergi ve kaynak akışı başladı.`,
    };
  }

  private convertToVassal(target: CountryData) {
    const rec = this.ensureRecord(target);
    rec.isVassal = true;
    rec.militaryAlliance = true;
    rec.militaryAccess = true;
    rec.nonAggressionPact = true;
    rec.tradeAgreement = true;
    rec.sanctioned = false;
    rec.casusBelli = null;
    rec.relationScore = clampRelation(Math.max(rec.relationScore, 65));
    rec.vassalDailyTreasury = Math.max(4, Math.min(48, Math.round(target.gdp * 0.032)));
    rec.vassalDailyResource = Math.max(2, Math.min(18, Math.round(Math.sqrt(target.gdp) * 0.45)));
  }

  // --- CASUS BELLI & WAR DECLARATION ---

  startCasusBelli(target: CountryData, typeId: CasusBelliTypeId): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    const opt = CASUS_BELLI_BY_ID[typeId];
    if (!opt) return { ok: false, message: 'Geçersiz savaş sebebi.' };
    if (rec.isVassal) {
      return { ok: false, message: 'Kendi vasal devletinize karşı savaş sebebi oluşturamazsınız.' };
    }
    if (rec.casusBelli) {
      return {
        ok: false,
        message: `${target.name} için aktif savaş sebebi hazırlığı zaten mevcut.`,
      };
    }
    if (this.economyBridge && !this.economyBridge.spendResources(opt.ppCost, 0)) {
      return { ok: false, message: `Yetersiz Politik Puan (${opt.ppCost} PP gerekli).` };
    }
    rec.casusBelli = {
      typeId: opt.id,
      title: opt.title,
      startedDay: this.currentDay,
      progressDays: 0,
      totalDays: opt.prepDays,
      ready: false,
      expiresDay: this.currentDay + opt.prepDays + 90,
    };
    rec.relationScore = clampRelation(rec.relationScore - 22);
    this.emit();
    return {
      ok: true,
      message: `${target.name} için "${opt.title}" savaş sebebi hazırlığı başladı (${opt.prepDays} gün).`,
    };
  }

  /**
   * Called when war is declared (from CountryInfoCard or MilitaryPanel).
   * Cancels all treaties/trade agreements and applies -25% stability shock if no ready Casus Belli exists.
   */
  onWarDeclared(
    target: CountryData,
    allowNoCasusBelli: boolean
  ): DiplomacyActionResult {
    const rec = this.ensureRecord(target);
    const hasReadyCB = Boolean(rec.casusBelli?.ready);

    if (!hasReadyCB && !allowNoCasusBelli) {
      return {
        ok: false,
        message: 'Önce 20 günlük Savaş Sebebi (Casus Belli) hazırlığını tamamlayın veya gerekçesiz ani savaş seçeneğini onaylayın.',
      };
    }

    // Break all bilateral treaties
    rec.nonAggressionPact = false;
    rec.militaryAlliance = false;
    rec.militaryAccess = false;
    rec.tradeAgreement = false;
    rec.isVassal = false;
    rec.vassalDailyTreasury = 0;
    rec.vassalDailyResource = 0;
    rec.casusBelli = null;
    rec.relationScore = -100;
    this.economyBridge?.cancelTradeAgreement?.(target.id);

    if (!hasReadyCB) {
      // Heavy sudden war penalty: -25% Stability + diplomatic fallout across other nations
      this.economyBridge?.applyStabilityDelta(-25);
      for (const other of this.records.values()) {
        if (other.countryId !== target.id && !other.isVassal) {
          other.relationScore = clampRelation(other.relationScore - 15);
        }
      }
      this.emit();
      return {
        ok: true,
        usedCasusBelli: false,
        message: `${target.name} ülkesine gerekçesiz ani savaş ilan edildi! (-%25 İstikrar ve küresel diplomatik yaptırım)`,
      };
    }

    this.emit();
    return {
      ok: true,
      usedCasusBelli: true,
      message: `${target.name} ülkesine meşru savaş sebebiyle savaş ilan edildi!`,
    };
  }

  /**
   * Finalizes a Peace Treaty from PeaceTreatyModal:
   * - White Peace (no changes)
   * - Annex selected occupied provinces permanently to player's borders
   * - Convert defeated country into a Vassal (requires >= 75% war score)
   * - Impose 365-day daily Treasury War Reparations & Demilitarization
   */
  applyPeaceTreaty(
    target: CountryData,
    terms: PeaceTreatyTerms,
    warScorePct: number,
    occupiedProvinces: OccupiedProvinceRecord[]
  ): DiplomacyActionResult {
    const rec = this.ensureRecord(target);

    if (terms.whitePeace) {
      rec.truceDaysLeft = 90;
      rec.relationScore = clampRelation(Math.max(rec.relationScore, -45));
      this.emit();
      return {
        ok: true,
        message: `${target.name} ile Beyaz Barış (Ateşkes) imzalandı. Sınırlar korundu.`,
      };
    }

    // Calculate required war score cost
    const selectedProvs = occupiedProvinces.filter(
      (p) =>
        p.originalOwnerIso3 === target.id && terms.annexProvinceIds.includes(p.provinceId)
    );
    const annexCost = selectedProvs.reduce((acc, p) => acc + p.warScoreCost, 0);
    const vassalCost = terms.makeVassal ? 75 : 0;
    const repCost = terms.warReparations ? 20 : 0;
    const totalCost = annexCost + vassalCost + repCost;

    if (terms.makeVassal && warScorePct < 75) {
      return {
        ok: false,
        message: `Vasal / Uydu Devlet şartı için en az +%75 Savaş Skoru gerekli (Mevcut: %${Math.round(warScorePct)}).`,
      };
    }
    if (totalCost > Math.max(0, Math.round(warScorePct)) && totalCost > 0) {
      return {
        ok: false,
        message: `Seçili barış şartları (${totalCost} puan) mevcut Savaş Skorunuzu (%${Math.round(warScorePct)}) aşıyor.`,
      };
    }

    const summaryParts: string[] = [];

    if (selectedProvs.length > 0) {
      for (const prov of selectedProvs) {
        this.annexedProvinces.set(prov.provinceId, {
          provinceId: prov.provinceId,
          provinceName: prov.provinceName,
          previousOwnerIso3: target.id,
          newOwnerIso3: this.playerCountry.id,
          lon: prov.lon,
          lat: prov.lat,
        });
      }
      summaryParts.push(`${selectedProvs.length} il ilhak edildi`);
    }

    if (terms.makeVassal) {
      this.convertToVassal(target);
      summaryParts.push(`${target.name} Vasal Devlet oldu`);
    } else {
      rec.relationScore = clampRelation(-55);
    }

    if (terms.warReparations) {
      rec.reparationsDaysLeft = 365;
      rec.reparationsDailyTreasury = Math.max(6, Math.min(55, Math.round(target.gdp * 0.04)));
      rec.demilitarizedDaysLeft = 365;
      summaryParts.push(`1 yıllık günlük $${rec.reparationsDailyTreasury}M savaş tazminatı`);
    }

    rec.truceDaysLeft = 120;
    this.emit();
    return {
      ok: true,
      message: `${target.name} ile Barış Antlaşması imzalandı: ${
        summaryParts.length > 0 ? summaryParts.join(' · ') : 'Ateşkes sağlandı'
      }.`,
    };
  }

  tickDay() {
    this.currentDay++;
    let changed = false;
    let totalTribute = 0;
    let totalResourceTribute = 0;
    let totalReparations = 0;

    for (const rec of this.records.values()) {
      // Advance active Casus Belli 20-day fabrication
      if (rec.casusBelli) {
        if (!rec.casusBelli.ready) {
          rec.casusBelli.progressDays++;
          if (rec.casusBelli.progressDays >= rec.casusBelli.totalDays) {
            rec.casusBelli.progressDays = rec.casusBelli.totalDays;
            rec.casusBelli.ready = true;
          }
          changed = true;
        } else if (this.currentDay > rec.casusBelli.expiresDay) {
          rec.casusBelli = null;
          changed = true;
        }
      }

      if (rec.truceDaysLeft > 0) {
        rec.truceDaysLeft--;
        changed = true;
      }

      if (rec.demilitarizedDaysLeft > 0) {
        rec.demilitarizedDaysLeft--;
        changed = true;
      }

      if (rec.isVassal) {
        totalTribute += rec.vassalDailyTreasury;
        totalResourceTribute += rec.vassalDailyResource;
      }

      if (rec.reparationsDaysLeft > 0) {
        rec.reparationsDaysLeft--;
        totalReparations += rec.reparationsDailyTreasury;
        if (rec.reparationsDaysLeft === 0) {
          rec.reparationsDailyTreasury = 0;
        }
        changed = true;
      }
    }

    if (this.economyBridge && (totalTribute > 0 || totalReparations > 0)) {
      if (this.economyBridge.applyDiplomaticTribute) {
        this.economyBridge.applyDiplomaticTribute(
          totalTribute + totalReparations,
          totalResourceTribute
        );
      } else {
        this.economyBridge.addTreasury(totalTribute + totalReparations);
      }
    }

    if (changed) {
      this.emit();
    }
  }

  getSnapshot = (): DiplomacySnapshot => {
    if (this.cachedSnapshot) return this.cachedSnapshot;
    const recordsObj: Record<string, CountryDiplomacyRecord> = {};
    let vassalCount = 0;
    let dailyTributeTreasury = 0;
    let dailyReparationsTreasury = 0;

    for (const [k, v] of this.records.entries()) {
      recordsObj[k] = {
        ...v,
        casusBelli: v.casusBelli ? { ...v.casusBelli } : null,
      };
      if (v.isVassal) {
        vassalCount++;
        dailyTributeTreasury += v.vassalDailyTreasury;
      }
      if (v.reparationsDaysLeft > 0) {
        dailyReparationsTreasury += v.reparationsDailyTreasury;
      }
    }

    const annexedObj: Record<string, AnnexedProvinceRecord> = {};
    for (const [k, v] of this.annexedProvinces.entries()) {
      annexedObj[k] = { ...v };
    }

    this.cachedSnapshot = {
      playerCountryId: this.playerCountry.id,
      playerIsoNumeric: this.playerCountry.isoNumeric,
      currentDay: this.currentDay,
      records: recordsObj,
      annexedProvinces: annexedObj,
      vassalCount,
      dailyTributeTreasury,
      dailyReparationsTreasury,
      version: this.version,
    };
    return this.cachedSnapshot;
  }
}
