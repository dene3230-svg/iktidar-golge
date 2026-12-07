import React, { useState } from 'react';
import { X, Volume2, Music, Bell, Database, RotateCcw } from 'lucide-react';
import type { GameSettings } from '../types/game';
import { DEFAULT_LOCAL_BASE_URL } from '../services/UpdateManager';

interface SettingsModalProps {
  settings: GameSettings;
  dataVersion: string;
  onUpdateSettings: (next: GameSettings) => void;
  onResetCache: () => Promise<void>;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  dataVersion,
  onUpdateSettings,
  onResetCache,
  onClose,
}) => {
  const [remoteUrlDraft, setRemoteUrlDraft] = useState(settings.remoteBaseUrl);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const handleSaveRemoteUrl = () => {
    const cleaned = remoteUrlDraft.trim() || DEFAULT_LOCAL_BASE_URL;
    onUpdateSettings({ ...settings, remoteBaseUrl: cleaned });
    setCacheMessage('OTA veri kaynağı güncellendi. Ana menüden "Güncellemeleri Denetle" ile senkronize edebilirsiniz.');
  };

  const handleResetCache = async () => {
    setIsResetting(true);
    try {
      await onResetCache();
      setCacheMessage('Cihaz veri önbelleği sıfırlandı ve güncel paket yeniden indirildi.');
    } catch {
      setCacheMessage('Önbellek sıfırlanırken bir sorun oluştu.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#8cc4df]/25 bg-[#0d121a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="settings-title" className="font-display text-lg font-bold text-white">
            Ayarlar ve Canlı Veri Yapılandırması
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#151c27] text-[#b4c2d1] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto custom-scroll p-6">
          {/* Audio & Notifications */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#8ba1b8]">SES VE BİLDİRİMLER</h3>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-4 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Volume2 className="h-4 w-4 text-[#8cc4df]" />
                  <div>
                    <p className="text-sm font-medium text-white">Ses Efektleri</p>
                    <p className="text-xs text-[#7e91a6]">Buton, radar ve operasyon sesleri</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.sfxEnabled}
                  onClick={() =>
                    onUpdateSettings({ ...settings, sfxEnabled: !settings.sfxEnabled })
                  }
                  className={`min-h-[36px] min-w-[72px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    settings.sfxEnabled
                      ? 'border-[#8cc4df]/60 bg-[#1a2c40] text-[#e2f1fc]'
                      : 'border-white/10 bg-[#0d1219] text-[#7c8ea3]'
                  }`}
                >
                  {settings.sfxEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Music className="h-4 w-4 text-[#8cc4df]" />
                  <div>
                    <p className="text-sm font-medium text-white">Kriz Odası Müziği</p>
                    <p className="text-xs text-[#7e91a6]">Prosedürel düşük frekanslı ambiyans</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.musicEnabled}
                  onClick={() =>
                    onUpdateSettings({ ...settings, musicEnabled: !settings.musicEnabled })
                  }
                  className={`min-h-[36px] min-w-[72px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    settings.musicEnabled
                      ? 'border-[#8cc4df]/60 bg-[#1a2c40] text-[#e2f1fc]'
                      : 'border-white/10 bg-[#0d1219] text-[#7c8ea3]'
                  }`}
                >
                  {settings.musicEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Bell className="h-4 w-4 text-[#8cc4df]" />
                  <div>
                    <p className="text-sm font-medium text-white">Kriz Bildirimleri</p>
                    <p className="text-xs text-[#7e91a6]">Operasyon ve güncelleme bildirim çubuğu</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.notificationsEnabled}
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      notificationsEnabled: !settings.notificationsEnabled,
                    })
                  }
                  className={`min-h-[36px] min-w-[72px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    settings.notificationsEnabled
                      ? 'border-[#8cc4df]/60 bg-[#1a2c40] text-[#e2f1fc]'
                      : 'border-white/10 bg-[#0d1219] text-[#7c8ea3]'
                  }`}
                >
                  {settings.notificationsEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>
            </div>
          </section>

          {/* OTA Remote Config */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#8ba1b8]">
              CANLI GÜNCELLEME (OTA) VE ÖNBELLEK
            </h3>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs text-[#9cb0c5]">
                <Database className="h-4 w-4 text-[#cf3d26]" />
                <span className="font-mono-num">Aktif Veri Sürümü: v{dataVersion}</span>
              </div>

              <div>
                <label htmlFor="ota-url-input" className="block text-xs font-medium text-[#b9c8d8] mb-1.5">
                  GitHub Raw Veri Kaynağı URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="ota-url-input"
                    type="text"
                    value={remoteUrlDraft}
                    onChange={(e) => setRemoteUrlDraft(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/KULLANICI/REPO/main/live-data/"
                    className="flex-1 rounded-lg border border-white/12 bg-[#0a0e15] px-3 py-2 text-xs text-white font-mono-num focus:border-[#8cc4df] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveRemoteUrl}
                    className="min-h-[40px] rounded-lg border border-[#8cc4df]/45 bg-[#172334] px-3.5 text-xs font-semibold text-white hover:border-[#8cc4df] whitespace-nowrap cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[#78899c]">
                  Varsayılan yerel kaynak <span className="font-mono-num">/live-data/</span> olarak
                  çalışır; GitHub Raw URL girildiğinde APK güncellemeden yeni JSON verileri çeker.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
                <div>
                  <p className="text-sm font-medium text-white">Veri Önbelleğini Sıfırla</p>
                  <p className="text-xs text-[#7e91a6]">
                    IndexedDB ve localStorage canlı veri önbelleğini temizler.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetCache}
                  disabled={isResetting}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#cf3d26]/60 bg-[#cf3d26]/15 px-3.5 py-2 text-xs font-semibold text-[#f38571] hover:bg-[#cf3d26]/25 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                  <span>{isResetting ? 'Sıfırlanıyor...' : 'Veri Önbelleğini Sıfırla'}</span>
                </button>
              </div>

              {cacheMessage && (
                <p role="status" className="text-xs text-[#8cc4df] pt-1">
                  {cacheMessage}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-white/15 bg-[#17202d] px-5 text-sm font-semibold text-white hover:bg-[#1f2c3d] cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};
