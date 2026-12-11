import { Info, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controls } from './components/Controls';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PlanetInfo } from './components/PlanetInfo';
import { SearchPanel } from './components/SearchPanel';
import { SolarSystem } from './components/SolarSystem';
import { CELESTIAL_BODIES, SCALE_DISCLAIMER } from './data/planets';
import { SceneSettings } from './types/planet';

const INITIAL_SETTINGS: SceneSettings = {
  showOrbits: true,
  showLabels: true,
  showStars: true,
  showNebula: true,
  showAsteroids: true,
  sunLightIntensity: 1.15,
  ambientIntensity: 0.45,
  autoRotateCamera: true,
  quality: 'auto',
};

export default function App() {
  const [selectedPlanetId, setSelectedPlanetId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [settings, setSettings] = useState<SceneSettings>(INITIAL_SETTINGS);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isEncyclopediaOpen, setIsEncyclopediaOpen] = useState(false);
  const [isScaleModalOpen, setIsScaleModalOpen] = useState(false);
  const [isHudCollapsed, setIsHudCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [zoomSignal, setZoomSignal] = useState<{ delta: number; seq: number } | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const selectedPlanet = useMemo(
    () => CELESTIAL_BODIES.find((b) => b.id === selectedPlanetId) ?? null,
    [selectedPlanetId]
  );

  // Sync browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        // Ignore if blocked by iframe policy
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedPlanetId(null);
    setIsEncyclopediaOpen(false);
    setResetSignal((s) => s + 1);
  }, []);

  const handleSelectPlanet = useCallback((planetId: string | null) => {
    setSelectedPlanetId(planetId);
    if (window.innerWidth < 768) {
      setIsSearchOpen(false);
    }
  }, []);

  const handleOpenEncyclopedia = useCallback(() => {
    if (!selectedPlanetId) {
      setSelectedPlanetId('earth');
    }
    setIsEncyclopediaOpen(true);
  }, [selectedPlanetId]);

  const handleUpdateSettings = useCallback((partial: Partial<SceneSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'h' || e.key === 'H') {
        setIsHudCollapsed((c) => !c);
      } else if (e.key === 'Escape') {
        if (isScaleModalOpen) {
          setIsScaleModalOpen(false);
        } else if (isEncyclopediaOpen) {
          setIsEncyclopediaOpen(false);
        } else if (selectedPlanetId) {
          setSelectedPlanetId(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isScaleModalOpen, isEncyclopediaOpen, selectedPlanetId]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050711] text-slate-100 select-none">
      {/* Top 3-Zone Navigation Bar */}
      <Header
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onResetView={handleResetView}
        isSearchOpen={isSearchOpen}
        onToggleSearch={() => setIsSearchOpen((v) => !v)}
        onOpenEncyclopedia={handleOpenEncyclopedia}
        onOpenScaleModal={() => setIsScaleModalOpen(true)}
      />

      {/* Full-Viewport 3D Solar System Canvas */}
      <main className="w-full h-full">
        <SolarSystem
          selectedPlanetId={selectedPlanetId}
          onSelectPlanet={handleSelectPlanet}
          isPlaying={isPlaying}
          speedMultiplier={speedMultiplier}
          settings={settings}
          zoomSignal={zoomSignal}
          resetSignal={resetSignal}
        />
      </main>

      {/* Left Collapsible Planet Search & Selection Panel */}
      <SearchPanel
        isOpen={isSearchOpen}
        onToggle={() => setIsSearchOpen((v) => !v)}
        selectedPlanetId={selectedPlanetId}
        onSelectPlanet={(id) => handleSelectPlanet(id)}
      />

      {/* Right Planet Telemetry Inspector & Full Detailed Encyclopedia View */}
      <PlanetInfo
        planet={selectedPlanet}
        isFullPageOpen={isEncyclopediaOpen}
        onOpenFullPage={() => setIsEncyclopediaOpen(true)}
        onCloseFullPage={() => setIsEncyclopediaOpen(false)}
        onCloseInspector={() => setSelectedPlanetId(null)}
        onSelectPlanet={(id) => setSelectedPlanetId(id)}
      />

      {/* Unified Collapsible Bottom Control Dock */}
      <Controls
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        speedMultiplier={speedMultiplier}
        onChangeSpeed={setSpeedMultiplier}
        onZoomIn={() => setZoomSignal((prev) => ({ delta: -1, seq: (prev?.seq ?? 0) + 1 }))}
        onZoomOut={() => setZoomSignal((prev) => ({ delta: 1, seq: (prev?.seq ?? 0) + 1 }))}
        onResetCamera={handleResetView}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        isHudCollapsed={isHudCollapsed}
        onToggleHudCollapsed={() => setIsHudCollapsed((c) => !c)}
      />

      {/* Minimal Footer */}
      <Footer onOpenScaleModal={() => setIsScaleModalOpen(true)} />

      {/* Scientific Scale Explanation Modal */}
      {isScaleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={SCALE_DISCLAIMER.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
        >
          <div className="max-w-lg w-full rounded-xl bg-[#080D1E] border border-cyan-500/30 shadow-[0_20px_60px_rgba(2,6,23,0.9)] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-cyan-400 shrink-0" />
                <h2 className="font-display text-lg font-semibold text-white">
                  {SCALE_DISCLAIMER.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsScaleModalOpen(false)}
                aria-label="Yopish"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {SCALE_DISCLAIMER.summary}
            </p>

            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              {SCALE_DISCLAIMER.details.map((item, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-lg bg-[#0D142B] border border-slate-800/90"
                >
                  <span className="font-mono text-cyan-400 mr-2">0{idx + 1}.</span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsScaleModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                Tushunarli
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
