import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CELESTIAL_BODIES } from '../data/planets';
import { Planet } from './Planet';

interface SearchPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  selectedPlanetId: string | null;
  onSelectPlanet: (planetId: string) => void;
}

type FilterGroup = 'all' | 'terrestrial' | 'giant';

export function SearchPanel({
  isOpen,
  onToggle,
  selectedPlanetId,
  onSelectPlanet,
}: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterGroup>('all');

  const filteredBodies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CELESTIAL_BODIES.filter((body) => {
      if (filter === 'terrestrial' && body.category !== 'Yer guruhi sayyorasi') {
        return false;
      }
      if (
        filter === 'giant' &&
        body.category !== 'Gaz giganti' &&
        body.category !== 'Muz giganti'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        body.name.toLowerCase().includes(q) ||
        body.latinName.toLowerCase().includes(q) ||
        body.category.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  return (
    <>
      {/* Edge handle button when panel is collapsed */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Sayyoralar panelini ochish"
          className="fixed left-3 top-[72px] z-20 inline-flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#080D1E]/90 border border-cyan-500/25 text-xs font-medium text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors cursor-pointer min-h-[40px]"
        >
          <Search className="w-3.5 h-3.5 text-cyan-400" />
          <span className="whitespace-nowrap">Sayyoralar</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}

      {/* Collapsible Left Drawer */}
      <aside
        aria-label="Sayyoralar va qidiruv paneli"
        className={`fixed left-3 top-[70px] bottom-[96px] z-20 w-[min(305px,calc(100vw-24px))] flex flex-col rounded-xl bg-[#070B1A]/92 border border-cyan-500/20 shadow-[0_12px_40px_rgba(2,6,23,0.75)] transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-[115%] pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              Koinot jismlari
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tanlash uchun sayyorani bosing
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Panelni yopish"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 pt-3 pb-2 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sayyora nomini qidiring..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-lg bg-[#0D1429] border border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Qidiruvni tozalash"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Interactive Filter Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B1122] border border-slate-800/70">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Barchasi
            </button>
            <button
              type="button"
              onClick={() => setFilter('terrestrial')}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'terrestrial'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Toshloq
            </button>
            <button
              type="button"
              onClick={() => setFilter('giant')}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'giant'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Gigantlar
            </button>
          </div>
        </div>

        {/* Planet List */}
        <div className="flex-1 overflow-y-auto cosmic-scroll px-3 pb-3 space-y-1">
          {filteredBodies.length === 0 ? (
            <div className="py-10 px-3 text-center space-y-1.5">
              <p className="text-xs font-medium text-slate-300">
                Mos sayyora topilmadi
              </p>
              <p className="text-[11px] text-slate-500">
                Boshqa nom kiriting yoki filtrni o‘zgartiring.
              </p>
            </div>
          ) : (
            filteredBodies.map((body) => {
              const isSelected = selectedPlanetId === body.id;
              return (
                <button
                  key={body.id}
                  type="button"
                  onClick={() => onSelectPlanet(body.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/45 text-white'
                      : 'bg-transparent border-transparent hover:bg-slate-800/50 hover:border-slate-700/60 text-slate-200'
                  }`}
                >
                  <Planet planet={body} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{body.name}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        {body.distanceAU === 0 ? 'Markaz' : `${body.distanceAU} a.b.`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 truncate">
                      <span>{body.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {body.diameterKm.toLocaleString('uz-UZ')} km
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
