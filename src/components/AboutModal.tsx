import React from 'react';
import { X, Smartphone, CloudDownload, Layers } from 'lucide-react';
import type { LiveDataBundle } from '../types/game';

interface AboutModalProps {
  bundle: LiveDataBundle;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ bundle, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#8cc4df]/25 bg-[#0d121a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="about-title" className="font-display text-lg font-bold text-white">
            İktidar Gölge Hakkında
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#151c27] text-[#b4c2d1] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto custom-scroll p-6 text-sm text-[#bcc8d6]">
          <p className="leading-relaxed">
            <strong className="text-white">İktidar Gölge</strong>, görünür devlet bütçesi ile perde
            arkasındaki istihbarat ağlarını aynı anda yönettiğiniz 2D jeopolitik derin devlet
            strateji oyunudur. Ekonomik dengeyi, toplumsal istikrarı ve gizli hücre nüfuzunu
            yöneterek küresel gölge hegemonyasına ulaşın.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/8 bg-[#121822] p-3.5">
              <Smartphone className="h-4 w-4 text-[#8cc4df] mb-2" />
              <p className="text-xs font-semibold text-white">Android APK Kimliği</p>
              <p className="mt-1 font-mono-num text-xs text-[#9cb0c5]">com.iktidargolge.app</p>
              <p className="mt-1 text-[11px] text-[#7c8ea3]">Capacitor / WebView yatay uyumlu</p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-3.5">
              <CloudDownload className="h-4 w-4 text-[#cf3d26] mb-2" />
              <p className="text-xs font-semibold text-white">Canlı OTA Altyapısı</p>
              <p className="mt-1 font-mono-num text-xs text-[#9cb0c5]">v{bundle.manifest.version}</p>
              <p className="mt-1 text-[11px] text-[#7c8ea3]">
                APK derlemeden JSON veri güncellemesi
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#121822] p-3.5">
              <Layers className="h-4 w-4 text-[#5bb388] mb-2" />
              <p className="text-xs font-semibold text-white">2D Zoom Culling</p>
              <p className="mt-1 font-mono-num text-xs text-[#9cb0c5]">HTML5 Canvas 60 FPS</p>
              <p className="mt-1 text-[11px] text-[#7c8ea3]">3 kademeli dinamik şehir yükleme</p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#090d14] p-4">
            <p className="text-xs font-semibold text-white mb-2">
              GitHub Canlı Veri Klasör Yapısı (live-data/)
            </p>
            <pre className="overflow-x-auto text-xs font-mono-num text-[#9bc4de] leading-relaxed">
{`live-data/
├── version.json     # Sürüm kontrolü (v${bundle.manifest.version})
├── countries.json   # Ülkeler, sınır poligonları, başlangıç bütçeleri
├── cities.json      # Tier 1 Başkent · Tier 2 Şehir · Tier 3 Stratejik Üs
├── events.json      # Kriz senaryoları ve karar kartları
└── config.json      # Yasa, gizli operasyon ve denge parametreleri`}
            </pre>
            <p className="mt-2 text-xs text-[#7c8fa3]">
              Güncelleme Notu: {bundle.manifest.changelog}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-white/15 bg-[#17202d] px-5 text-sm font-semibold text-white hover:bg-[#1f2c3d] cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
