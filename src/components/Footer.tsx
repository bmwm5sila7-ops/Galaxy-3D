interface FooterProps {
  onOpenScaleModal: () => void;
}

export function Footer({ onOpenScaleModal }: FooterProps) {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-10 h-7 px-4 sm:px-6 bg-[#050711]/85 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400">
      <div className="flex items-center gap-2 truncate">
        <span className="font-medium text-slate-300">Galaxy 3D</span>
        <span aria-hidden="true">·</span>
        <span className="hidden sm:inline">NASA/JPL ilmiy ma’lumotlari asosida</span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden md:inline text-slate-500">
          Sichqoncha: Aylantirish · G‘ildirak: Zoom · H: Boshqaruv
        </span>
        <button
          type="button"
          onClick={onOpenScaleModal}
          className="text-cyan-400/90 hover:text-cyan-300 underline-offset-2 hover:underline cursor-pointer whitespace-nowrap"
        >
          Masshtab izohi
        </button>
      </div>
    </footer>
  );
}
