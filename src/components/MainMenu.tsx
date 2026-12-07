import React, { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import type { LiveDataBundle } from '../types/game';

interface MainMenuProps {
  bundle: LiveDataBundle;
  hasSavedGames: boolean;
  isCheckingUpdate: boolean;
  updateFeedback: string | null;
  onNewGame: () => void;
  onOpenSaves: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onExit: () => void;
  onCheckUpdates: () => void;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  bundle,
  hasSavedGames,
  isCheckingUpdate,
  updateFeedback,
  onNewGame,
  onOpenSaves,
  onOpenSettings,
  onOpenAbout,
  onExit,
  onCheckUpdates,
}) => {
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Subtle floating war-room embers matching the reference image atmosphere
  useEffect(() => {
    const canvas = emberCanvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener('resize', resize);

    const pool: EmberParticle[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * Math.max(width, 800),
      y: Math.random() * Math.max(height, 600),
      vx: (Math.random() - 0.35) * 14,
      vy: -(12 + Math.random() * 24),
      size: 1.2 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.55,
      life: Math.random() * 5,
      maxLife: 4 + Math.random() * 4,
    }));

    let lastTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - lastTime;
      if (elapsed < 33) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(elapsed / 1000, 0.06);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of pool) {
        p.life += dt;
        p.x += p.vx * dt + Math.sin(p.life * 2.2) * 4 * dt;
        p.y += p.vy * dt;

        if (p.y < -12 || p.life >= p.maxLife) {
          p.x = Math.random() * width;
          p.y = height + 8 + Math.random() * 40;
          p.life = 0;
          p.maxLife = 4 + Math.random() * 4;
        }

        const fade = Math.sin((p.life / p.maxLife) * Math.PI);
        ctx.fillStyle = `rgba(235, 98, 46, ${(p.alpha * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const sourceLabel =
    bundle.source === 'remote'
      ? 'Canlı Veri Aktif'
      : bundle.source === 'cache'
        ? 'Çevrimdışı Önbellek'
        : 'Yerel Veri Paketi';

  return (
    <main className="relative flex h-full w-full overflow-hidden bg-[#080a0e]">
      {/* Right Crisis War-Room Backdrop — cropped strictly to the right 61% so zero baked-in menu buttons appear */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 sm:left-[340px] md:left-[380px] lg:left-[420px] overflow-hidden">
          <img
            src="/assets/aistudio/1796668770364_a23d8aae.jpg"
            alt="İktidar Gölge Kriz Odası"
            referrerPolicy="no-referrer"
            className="absolute right-0 top-0 h-full w-[166%] max-w-none object-cover object-right select-none"
          />
          {/* Subtle atmospheric edge blends */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#080a0e] via-[#080a0e]/25 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080a0e]/85 via-transparent to-[#080a0e]/35" />
        </div>

        {/* Left base backdrop fill on desktop & full dark scrim on narrow mobile screens */}
        <div className="absolute inset-y-0 left-0 w-full sm:w-[345px] md:w-[385px] lg:w-[425px] bg-gradient-to-b from-[#0a0d13]/92 via-[#0b0f16]/88 to-[#090c11]/95 sm:bg-[#090c12]" />
        <canvas
          ref={emberCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
      </div>

      {/* Left Glassmorphism Command Rail */}
      <aside
        aria-label="Ana Menü"
        className="relative z-10 flex h-full w-full sm:w-[360px] md:w-[400px] lg:w-[440px] shrink-0 flex-col justify-between sm:justify-center border-r border-[#8cc4df]/15 bg-[#090c12]/86 px-6 py-5 sm:px-8 sm:py-8 backdrop-blur-md overflow-y-auto custom-scroll"
      >
        <div className="flex flex-col items-center">
          {/* Emblem Logo from User Attachment — soft elliptical vignette dissolves seamlessly into rail */}
          <div className="relative mb-5 sm:mb-7 w-full max-w-[270px] sm:max-w-[325px]">
            <img
              src="/assets/aistudio/1796668661809_77125129.jpg"
              alt="İktidar Gölge Logosu"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain select-none mix-blend-lighten"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 68% 66% at 50% 50%, #000 38%, rgba(0,0,0,0.65) 66%, transparent 94%)',
                maskImage:
                  'radial-gradient(ellipse 68% 66% at 50% 50%, #000 38%, rgba(0,0,0,0.65) 66%, transparent 94%)',
              }}
            />
          </div>

          {/* 5 Soft Glassmorphism Menu Buttons */}
          <nav className="flex w-full flex-col gap-3.5" aria-label="Oyun Menü Seçenekleri">
            <button
              type="button"
              data-start="true"
              onClick={onNewGame}
              className="menu-glass-btn menu-glass-btn-primary flex min-h-[56px] w-full items-center justify-center rounded-xl px-5 py-3 text-base sm:text-lg font-semibold tracking-[0.06em] text-[#eef5fc] cursor-pointer"
            >
              YENİ OYUN
            </button>

            <button
              type="button"
              onClick={onOpenSaves}
              className="menu-glass-btn flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-base sm:text-[17px] font-medium tracking-[0.05em] text-[#dce6f0] cursor-pointer"
            >
              <span>KAYITLI OYUN</span>
              {hasSavedGames && (
                <span className="text-xs font-normal tracking-normal text-[#8cc4df]">
                  · Hazır
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="menu-glass-btn flex min-h-[54px] w-full items-center justify-center rounded-xl px-5 py-3 text-base sm:text-[17px] font-medium tracking-[0.05em] text-[#dce6f0] cursor-pointer"
            >
              AYARLAR
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              className="menu-glass-btn flex min-h-[54px] w-full items-center justify-center rounded-xl px-4 py-2.5 text-center text-sm sm:text-[15px] font-medium tracking-[0.04em] leading-snug text-[#dce6f0] cursor-pointer"
            >
              İKTİDAR GÖLGE HAKKINDA
            </button>

            <button
              type="button"
              onClick={onExit}
              className="menu-glass-btn flex min-h-[52px] w-full items-center justify-center rounded-xl px-5 py-2.5 text-base sm:text-[17px] font-medium tracking-[0.05em] text-[#c7d2de] hover:text-white cursor-pointer"
            >
              ÇIKIŞ
            </button>
          </nav>
        </div>

        {/* Mobile OTA footer inside rail on narrow portrait viewports */}
        <div className="mt-5 flex flex-col gap-2 border-t border-white/10 pt-3 sm:hidden">
          <div className="flex items-center justify-between gap-2 text-xs text-[#9fb0c4]">
            <span className="font-mono-num">
              v{bundle.manifest.version} · {sourceLabel}
            </span>
            <button
              type="button"
              onClick={onCheckUpdates}
              disabled={isCheckingUpdate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8cc4df]/35 bg-[#121923] px-3 py-1.5 text-xs font-medium text-[#d8e6f3] hover:border-[#8cc4df] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>Güncellemeleri Denetle</span>
            </button>
          </div>
          {updateFeedback && (
            <p className="text-xs text-[#8cc4df]" role="status">
              {updateFeedback}
            </p>
          )}
        </div>
      </aside>

      {/* Right War-Room Stage Overlay: Bottom-right Live Data Version & Manual OTA Update */}
      <div className="relative z-10 hidden sm:flex flex-1 flex-col items-end justify-end p-6 lg:p-8 pointer-events-none">
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {updateFeedback && (
            <div
              role="status"
              className="rounded-lg border border-[#8cc4df]/30 bg-[#0c1118]/92 px-3.5 py-2 text-xs text-[#d6e7f5] shadow-lg"
            >
              {updateFeedback}
            </div>
          )}

          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#0b1017]/88 px-4 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.6)]">
            <div className="text-right">
              <p className="text-xs font-medium text-[#dce7f2] font-mono-num">
                v{bundle.manifest.version} — {sourceLabel}
              </p>
              <p className="text-[11px] text-[#8395a9]">
                {bundle.countries.length} Ülke · {bundle.cities.length} Bölge ·{' '}
                {bundle.events.length} Senaryo
              </p>
            </div>

            <button
              type="button"
              onClick={onCheckUpdates}
              disabled={isCheckingUpdate}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#8cc4df]/45 bg-[#141e2b] px-3.5 py-2 text-xs font-semibold text-[#e6f0fa] hover:border-[#a2d5ee] hover:bg-[#1a2738] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>{isCheckingUpdate ? 'Denetleniyor...' : 'Güncellemeleri Denetle'}</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
