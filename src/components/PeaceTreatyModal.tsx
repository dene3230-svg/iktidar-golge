import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Check,
  Coins,
  Crown,
  Flag,
  MapPin,
  Scale,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { PeaceTreatyTerms } from '../game/diplomacyStore';
import type { MilitaryStore } from '../game/militaryStore';
import type { CountryData } from '../types/game';
import { CountryFlag } from './CountryFlag';

interface PeaceTreatyModalProps {
  playerCountry: CountryData;
  enemyCountry: CountryData;
  militaryStore: MilitaryStore;
  onClose: () => void;
  onTreatySigned?: (summary: string) => void;
}

export const PeaceTreatyModal: React.FC<PeaceTreatyModalProps> = ({
  playerCountry,
  enemyCountry,
  militaryStore,
  onClose,
  onTreatySigned,
}) => {
  const milSnap = useSyncExternalStore(militaryStore.subscribe, militaryStore.getSnapshot);
  const war = milSnap.wars.find((w) => w.enemyCountryId === enemyCountry.id) ?? null;

  const occupiedProvinces = useMemo(
    () => milSnap.occupiedProvinces.filter((p) => p.originalOwnerIso3 === enemyCountry.id),
    [milSnap.occupiedProvinces, enemyCountry.id]
  );

  const [whitePeace, setWhitePeace] = useState(true);
  const [selectedAnnexIds, setSelectedAnnexIds] = useState<string[]>([]);
  const [makeVassal, setMakeVassal] = useState(false);
  const [warReparations, setWarReparations] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!war) return null;

  const availableScore = Math.max(0, Math.round(war.warScorePct));
  const annexCost = occupiedProvinces
    .filter((p) => selectedAnnexIds.includes(p.provinceId))
    .reduce((sum, p) => sum + p.warScoreCost, 0);
  const vassalCost = makeVassal ? 75 : 0;
  const repCost = warReparations ? 20 : 0;
  const totalCost = whitePeace ? 0 : annexCost + vassalCost + repCost;
  const remainingBudget = availableScore - totalCost;
  const estDailyReparations = Math.max(6, Math.min(55, Math.round(enemyCountry.gdp * 0.04)));
  const estDailyTribute = Math.max(4, Math.min(48, Math.round(enemyCountry.gdp * 0.032)));

  const handleToggleWhitePeace = () => {
    setErrorMsg(null);
    setWhitePeace(true);
    setSelectedAnnexIds([]);
    setMakeVassal(false);
    setWarReparations(false);
  };

  const handleToggleProvince = (provId: string) => {
    setErrorMsg(null);
    setWhitePeace(false);
    setSelectedAnnexIds((prev) =>
      prev.includes(provId) ? prev.filter((id) => id !== provId) : [...prev, provId]
    );
  };

  const handleToggleVassal = () => {
    if (availableScore < 75) return;
    setErrorMsg(null);
    const next = !makeVassal;
    setMakeVassal(next);
    if (next) setWhitePeace(false);
  };

  const handleToggleReparations = () => {
    setErrorMsg(null);
    const next = !warReparations;
    setWarReparations(next);
    if (next) setWhitePeace(false);
  };

  const handleConfirm = () => {
    const terms: PeaceTreatyTerms = {
      enemyCountryId: enemyCountry.id,
      whitePeace:
        whitePeace || (!makeVassal && !warReparations && selectedAnnexIds.length === 0),
      annexProvinceIds: whitePeace ? [] : selectedAnnexIds,
      makeVassal: whitePeace ? false : makeVassal,
      warReparations: whitePeace ? false : warReparations,
    };

    const res = militaryStore.concludePeaceTreaty(enemyCountry.id, terms);
    if (!res.ok) {
      setErrorMsg(res.reason ?? 'Barış şartları kabul edilmedi.');
      return;
    }

    onTreatySigned?.(`${enemyCountry.name} ile Barış Antlaşması imzalandı.`);
    onClose();
  };

  return (
    <div
      data-testid="peace-treaty-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Barış Antlaşması ve Müzakere Penceresi"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-4"
    >
      <div className="hoi-panel flex max-h-[88vh] w-full max-w-[640px] flex-col overflow-hidden rounded-xl border border-slate-400/30 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-400/15 bg-slate-900/80 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Scale className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-sm font-bold tracking-wide text-slate-100">
                Barış Antlaşması &amp; Müzakere Masası
              </h2>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <CountryFlag
                    iso2={playerCountry.iso2}
                    title={playerCountry.name}
                    className="h-3.5 w-5 rounded-[2px] border border-white/20"
                  />
                  {playerCountry.name}
                </span>
                <span className="text-slate-500">↔</span>
                <span className="inline-flex items-center gap-1.5 text-rose-200">
                  <CountryFlag
                    iso2={enemyCountry.iso2}
                    title={enemyCountry.name}
                    className="h-3.5 w-5 rounded-[2px] border border-white/20"
                  />
                  {enemyCountry.name}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Müzakere Penceresini Kapat"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live War Score Budget Strip */}
        <div className="grid grid-cols-3 gap-3 border-b border-slate-400/15 bg-slate-950/55 px-5 py-2.5 text-xs">
          <div>
            <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              Mevcut Savaş Skoru
            </div>
            <div
              className={`font-mono-num mt-0.5 text-sm font-bold ${
                war.warScorePct >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {war.warScorePct >= 0 ? '+' : ''}
              {Math.round(war.warScorePct)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              Talep Maliyeti
            </div>
            <div className="font-mono-num mt-0.5 text-sm font-bold text-amber-300">
              {totalCost} puan
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              Kalan Skor Bütçesi
            </div>
            <div
              className={`font-mono-num mt-0.5 text-sm font-bold ${
                remainingBudget < 0 ? 'text-rose-400' : 'text-sky-300'
              }`}
            >
              {remainingBudget} puan
            </div>
          </div>
        </div>

        {/* Scrollable Negotiation Terms */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {/* 1. White Peace */}
          <button
            type="button"
            data-testid="peace-opt-white"
            onClick={handleToggleWhitePeace}
            className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
              whitePeace
                ? 'border-sky-400/60 bg-sky-500/15'
                : 'border-slate-400/20 bg-slate-900/60 hover:border-slate-300/35'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Flag className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div>
                <div className="text-xs font-bold text-slate-100">
                  1. Beyaz Barış (Ateşkes)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Mevcut sınırlar korunarak savaş derhal sonlandırılır ve 90 günlük ateşkes başlar.
                </p>
              </div>
            </div>
            <span className="font-mono-num shrink-0 text-xs font-semibold text-sky-300">
              0 puan
            </span>
          </button>

          {/* 2. Territorial Annexation */}
          <div className="rounded-lg border border-slate-400/20 bg-slate-900/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-300" />
                <span className="text-xs font-bold text-slate-100">
                  2. Toprak İlhakı (İşgal Edilen İl/Eyalet Talebi)
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">
                {occupiedProvinces.length} işgal bölgesi
              </span>
            </div>

            {occupiedProvinces.length === 0 ? (
              <p className="mt-2 text-[11px] text-slate-400">
                Henüz işgal edilmiş düşman ili bulunmuyor. Toprak ilhakı için önce düşman illerine
                taarruz ederek muharebe kazanın.
              </p>
            ) : (
              <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {occupiedProvinces.map((prov) => {
                  const checked = !whitePeace && selectedAnnexIds.includes(prov.provinceId);
                  return (
                    <button
                      key={prov.provinceId}
                      type="button"
                      data-testid={`peace-annex-${prov.provinceId}`}
                      onClick={() => handleToggleProvince(prov.provinceId)}
                      className={`flex cursor-pointer items-center justify-between rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                        checked
                          ? 'border-emerald-400/65 bg-emerald-500/18 text-emerald-100'
                          : 'border-slate-400/20 bg-slate-950/60 text-slate-300 hover:border-emerald-400/35'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                              : 'border-slate-500 bg-slate-900'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="truncate font-medium">{prov.provinceName}</span>
                      </span>
                      <span className="font-mono-num ml-2 shrink-0 text-[11px] text-amber-300">
                        {prov.warScoreCost}p
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Vassalization / Puppet State */}
          <button
            type="button"
            data-testid="peace-opt-vassal"
            disabled={availableScore < 75}
            onClick={handleToggleVassal}
            className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
              !whitePeace && makeVassal
                ? 'border-violet-400/70 bg-violet-500/18'
                : 'border-slate-400/20 bg-slate-900/60 hover:border-violet-400/40'
            } ${availableScore < 75 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
          >
            <div className="flex items-start gap-2.5">
              <Crown className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
              <div>
                <div className="text-xs font-bold text-slate-100">
                  3. Vasal / Uydu Devlet Yap (Kukla Hükümet Kur)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  En az +%75 Savaş Skoru gerekir. {enemyCountry.name} size bağlı vasal olur: günlük{' '}
                  <span className="font-mono-num text-emerald-300">+${estDailyTribute}M</span> vergi
                  ödemesi, askeri geçiş izni ve gelecekteki savaşlara müttefik katılımı sağlar.
                </p>
              </div>
            </div>
            <span className="font-mono-num shrink-0 text-xs font-semibold text-violet-300">
              75 puan
            </span>
          </button>

          {/* 4. War Reparations & Demilitarization */}
          <button
            type="button"
            data-testid="peace-opt-reparations"
            onClick={handleToggleReparations}
            className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
              !whitePeace && warReparations
                ? 'border-amber-400/65 bg-amber-500/15'
                : 'border-slate-400/20 bg-slate-900/60 hover:border-amber-400/40'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Coins className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <div className="text-xs font-bold text-slate-100">
                  4. Savaş Tazminatı &amp; Silahsızlanma
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  1 yıl (365 gün) boyunca Hazinenize günlük{' '}
                  <span className="font-mono-num text-amber-200">+${estDailyReparations}M</span>{' '}
                  tazminat ödenir ve düşman ordusu silahsızlanma kısıtlamasına girer.
                </p>
              </div>
            </div>
            <span className="font-mono-num shrink-0 text-xs font-semibold text-amber-300">
              20 puan
            </span>
          </button>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/55 px-3 py-2 text-xs text-rose-200">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-400/15 bg-slate-900/80 px-5 py-3">
          <div className="text-[11px] text-slate-400">
            {whitePeace
              ? 'Beyaz Barış seçili — sınır değişikliği yok.'
              : `Toplam talep: ${totalCost} / ${availableScore} Savaş Skoru`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-md border border-slate-400/25 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              İptal
            </button>
            <button
              type="button"
              data-testid="confirm-peace-treaty-btn"
              disabled={!whitePeace && remainingBudget < 0}
              onClick={handleConfirm}
              className="cursor-pointer rounded-md border border-emerald-400/60 bg-emerald-500/25 px-4 py-1.5 text-xs font-bold text-emerald-100 transition-colors hover:bg-emerald-500/35 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Barış Antlaşmasını İmzala
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
