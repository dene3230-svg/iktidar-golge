import React from 'react';
import type { CampaignState } from '../types/game';
import { formatTurnDate } from '../game/simulation';

interface StatusModalProps {
  variant: 'paused' | 'victory' | 'defeat' | 'exit';
  campaign?: CampaignState | null;
  onResume?: () => void;
  onOpenSaveManager?: () => void;
  onRestart?: () => void;
  onReturnToMenu?: () => void;
  onConfirmExit?: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  variant,
  campaign,
  onResume,
  onOpenSaveManager,
  onRestart,
  onReturnToMenu,
  onConfirmExit,
}) => {
  const player = campaign ? campaign.countries[campaign.playerCountryId] : null;

  if (variant === 'exit') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-title"
      >
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d121a] p-6 shadow-2xl">
          <h2 id="exit-title" className="font-display text-lg font-bold text-white">
            Oturumdan Çıkılsın mı?
          </h2>
          <p className="mt-2 text-sm text-[#a6b6c8]">
            Android APK ortamında uygulama kapatılır. Kaydedilmemiş ilerlemeniz varsa önce bir kayıt
            slotuna saklamanız önerilir.
          </p>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[42px] rounded-xl border border-white/15 bg-[#161f2c] px-4 text-sm font-medium text-[#d5e0ec] hover:bg-[#1f2b3c] cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={onConfirmExit}
              className="min-h-[42px] rounded-xl border border-[#e35c42] bg-[#c93b24] px-5 text-sm font-semibold text-white hover:bg-[#db472e] cursor-pointer"
            >
              Çıkışı Onayla
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isOutcome = variant === 'victory' || variant === 'defeat';
  const title =
    variant === 'paused'
      ? 'Operasyon Duraklatıldı'
      : variant === 'victory'
        ? 'Gölge Hegemonyası Kuruldu'
        : 'Rejim Çöküşü — Operasyon Sona Erdi';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#8cc4df]/28 bg-[#0c1118] p-6 shadow-2xl">
        <p
          className={`text-xs font-semibold tracking-wider ${
            variant === 'victory'
              ? 'text-[#67c998]'
              : variant === 'defeat'
                ? 'text-[#f06e58]'
                : 'text-[#8cc4df]'
          }`}
        >
          {variant === 'paused'
            ? 'KOMUTA MASASI'
            : variant === 'victory'
              ? 'ZAFER RAPORU'
              : 'KRİZ SONUÇ RAPORU'}
        </p>

        <h2 id="status-modal-title" className="mt-1 font-display text-2xl font-bold text-white">
          {title}
        </h2>

        {isOutcome && campaign?.outcomeReason && (
          <p className="mt-2 text-sm leading-relaxed text-[#b9c7d6]">{campaign.outcomeReason}</p>
        )}

        {campaign && player && (
          <div className="mt-5 grid grid-cols-3 gap-2.5 font-mono-num">
            <div className="rounded-xl border border-white/8 bg-[#121822] p-3">
              <span className="block text-[10px] text-[#7f93a8]">TUR / TARİH</span>
              <span className="mt-1 block text-sm font-semibold text-white">
                Tur {campaign.turn}
              </span>
              <span className="text-[10px] text-[#8395a9]">
                {formatTurnDate(campaign.year, campaign.month)}
              </span>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-3">
              <span className="block text-[10px] text-[#7f93a8]">GÖLGE GÜCÜ</span>
              <span className="mt-1 block text-sm font-semibold text-[#e85d44]">
                %{player.shadowInfluence}
              </span>
              <span className="text-[10px] text-[#8395a9]">
                {campaign.operationsCount} Operasyon
              </span>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-3">
              <span className="block text-[10px] text-[#7f93a8]">HAZİNE</span>
              <span className="mt-1 block text-sm font-semibold text-[#f0c770]">
                ${player.treasury}B
              </span>
              <span className="text-[10px] text-[#8395a9]">İstikrar %{player.stability}</span>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {variant === 'paused' && onResume && (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] w-full rounded-xl border border-[#8cc4df]/60 bg-[#172638] text-sm font-semibold text-white hover:bg-[#1f334a] cursor-pointer"
            >
              Oyuna Devam Et
            </button>
          )}

          {variant === 'paused' && onOpenSaveManager && (
            <button
              type="button"
              onClick={onOpenSaveManager}
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#141c27] text-sm font-medium text-[#dce7f2] hover:border-[#8cc4df]/45 cursor-pointer"
            >
              Kayıtlı Slotlara Kaydet / Yükle
            </button>
          )}

          {onRestart && (
            <button
              type="button"
              data-start={isOutcome ? 'true' : undefined}
              onClick={onRestart}
              className={`min-h-[44px] w-full rounded-xl text-sm font-semibold cursor-pointer ${
                isOutcome
                  ? 'border border-[#e35c42] bg-[#c93b24] text-white hover:bg-[#db472e]'
                  : 'border border-white/12 bg-[#141c27] text-[#dce7f2] hover:border-white/30'
              }`}
            >
              {isOutcome ? 'Yeni Operasyon Başlat' : 'Yeniden Başlat'}
            </button>
          )}

          {onReturnToMenu && (
            <button
              type="button"
              onClick={onReturnToMenu}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0f151f] text-sm font-medium text-[#aebfd1] hover:text-white cursor-pointer"
            >
              Ana Menüye Dön
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
