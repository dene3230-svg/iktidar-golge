import React from 'react';
import { X, Save, FolderOpen, Trash2 } from 'lucide-react';
import type { SaveSlotMeta } from '../types/game';

interface SaveSlotsModalProps {
  mode: 'load' | 'manage';
  slots: (SaveSlotMeta | null)[];
  onLoadSlot: (slotId: number) => void;
  onSaveSlot?: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onClose: () => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  mode,
  slots,
  onLoadSlot,
  onSaveSlot,
  onDeleteSlot,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-slots-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#8cc4df]/25 bg-[#0d121a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="save-slots-title" className="font-display text-lg font-bold text-white">
              {mode === 'manage' ? 'Kayıt Slotları — Kaydet / Yükle' : 'Kayıtlı Oyunlar'}
            </h2>
            <p className="text-xs text-[#8c9db0]">
              Cihaz belleğinde 4 bağımsız operasyon kaydı saklanabilir.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#151c27] text-[#b4c2d1] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto custom-scroll p-5">
          {slots.map((slot, index) => {
            const slotId = index + 1;
            return (
              <div
                key={slotId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121822] p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#8cc4df]">
                    <span className="font-mono-num font-semibold">SLOT {slotId}</span>
                    {slot && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{slot.dateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">Tur {slot.turn}</span>
                      </>
                    )}
                  </div>

                  {slot ? (
                    <div className="mt-1">
                      <p className="text-base font-semibold text-white">{slot.countryName}</p>
                      <p className="mt-0.5 text-xs text-[#91a2b6] font-mono-num">
                        Hazine ${slot.treasury}B · İstikrar %{slot.stability} · Gölge %
                        {slot.shadowInfluence} · v{slot.dataVersion}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-[#6d7d91]">Boş Kayıt Slotu</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {mode === 'manage' && onSaveSlot && (
                    <button
                      type="button"
                      onClick={() => onSaveSlot(slotId)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#e35c42]/70 bg-[#c93b24]/90 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#d9462e] cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{slot ? 'Üzerine Yaz' : 'Kaydet'}</span>
                    </button>
                  )}

                  {slot && (
                    <>
                      <button
                        type="button"
                        onClick={() => onLoadSlot(slotId)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#8cc4df]/45 bg-[#172334] px-3.5 py-2 text-xs font-semibold text-[#e6f1fc] hover:border-[#8cc4df] cursor-pointer"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Yükle</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSlot(slotId)}
                        aria-label={`Slot ${slotId} kaydını sil`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-[#181f2b] text-[#9eb0c4] hover:border-[#cf3d26]/60 hover:text-[#f06e58] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
