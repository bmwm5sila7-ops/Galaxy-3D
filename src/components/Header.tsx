import { Maximize2, Minimize2, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResetView: () => void;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  onOpenEncyclopedia: () => void;
  onOpenScaleModal: () => void;
}

export function Header({
  isFullscreen,
  onToggleFullscreen,
  onResetView,
  isSearchOpen,
  onToggleSearch,
  onOpenEncyclopedia,
  onOpenScaleModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 border-b border-cyan-500/15 bg-[#060916]/90">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={onResetView}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Galaxy 3D
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Asosiy navigatsiya"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={onResetView}
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-cyan-400/60"
          >
            Quyosh tizimi
          </button>
          <button
            type="button"
            onClick={onToggleSearch}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b ${
              isSearchOpen
                ? 'text-cyan-300 border-cyan-400'
                : 'border-transparent hover:text-cyan-300 hover:border-cyan-400/60'
            }`}
          >
            Sayyoralar
          </button>
          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-cyan-400/60"
          >
            Ensiklopediya
          </button>
          <button
            type="button"
            onClick={onOpenScaleModal}
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-cyan-400/60"
          >
            Masshtab izohi
          </button>
        </nav>

        {/* Zone 3: Single primary action (Fullscreen) + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran rejimi'}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-cyan-500/15 text-cyan-200 border border-cyan-400/35 hover:bg-cyan-500/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chiqish</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">To‘liq ekran</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menyuni ochish"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-200 hover:text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-cyan-500/15 bg-[#060916]/95 px-4 py-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              onResetView();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-cyan-300 rounded-lg hover:bg-slate-800/50 cursor-pointer"
          >
            Quyosh tizimi
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleSearch();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-cyan-300 rounded-lg hover:bg-slate-800/50 cursor-pointer"
          >
            Sayyoralar va qidiruv
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenEncyclopedia();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-cyan-300 rounded-lg hover:bg-slate-800/50 cursor-pointer"
          >
            Ensiklopediya
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenScaleModal();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-cyan-300 rounded-lg hover:bg-slate-800/50 cursor-pointer"
          >
            Masshtab izohi
          </button>
        </div>
      )}
    </header>
  );
}
