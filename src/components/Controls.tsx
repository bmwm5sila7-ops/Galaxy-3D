import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { QualityMode, SceneSettings } from '../types/planet';

interface ControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  speedMultiplier: number;
  onChangeSpeed: (speed: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  settings: SceneSettings;
  onUpdateSettings: (partial: Partial<SceneSettings>) => void;
  isHudCollapsed: boolean;
  onToggleHudCollapsed: () => void;
}

const SPEED_PRESETS = [0.5, 1, 2, 4];

export function Controls({
  isPlaying,
  onTogglePlay,
  speedMultiplier,
  onChangeSpeed,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  settings,
  onUpdateSettings,
  isHudCollapsed,
  onToggleHudCollapsed,
}: ControlsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20 w-[min(860px,94vw)] flex flex-col items-center pointer-events-none">
      {/* Collapse / Expand Handle (Zen Mode) */}
      <button
        type="button"
        onClick={() => {
          setSettingsOpen(false);
          onToggleHudCollapsed();
        }}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg rounded-b-md bg-[#070B1A]/90 border border-cyan-500/25 text-[11px] font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
      >
        {isHudCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Boshqaruvni ochish</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Boshqaruvni yashirish</span>
          </>
        )}
      </button>

      {/* Main Unified Control Dock */}
      <div
        className={`w-full transition-all duration-200 ease-out ${
          isHudCollapsed
            ? 'translate-y-[140%] opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        {/* Lighting & Scene Effects Popover */}
        {settingsOpen && !isHudCollapsed && (
          <div className="mb-2.5 p-4 rounded-xl bg-[#070C1D]/95 border border-cyan-500/25 shadow-[0_14px_45px_rgba(2,6,23,0.85)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* Layer Toggles */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-200 mb-1">Sahna elementlari</div>
              <ToggleRow
                label="Orbital chiziqlar"
                checked={settings.showOrbits}
                onChange={(v) => onUpdateSettings({ showOrbits: v })}
              />
              <ToggleRow
                label="Sayyora nomlari"
                checked={settings.showLabels}
                onChange={(v) => onUpdateSettings({ showLabels: v })}
              />
              <ToggleRow
                label="Yulduzlar maydoni"
                checked={settings.showStars}
                onChange={(v) => onUpdateSettings({ showStars: v })}
              />
              <ToggleRow
                label="Kosmik tumanlik"
                checked={settings.showNebula}
                onChange={(v) => onUpdateSettings({ showNebula: v })}
              />
              <ToggleRow
                label="Asteroid kamari"
                checked={settings.showAsteroids}
                onChange={(v) => onUpdateSettings({ showAsteroids: v })}
              />
            </div>

            {/* Lighting Sliders */}
            <div className="space-y-3">
              <div className="font-semibold text-slate-200 mb-1">Yoritish sozlamalari</div>
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Quyosh yorug‘ligi</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    {Math.round(settings.sunLightIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={settings.sunLightIntensity}
                  onChange={(e) =>
                    onUpdateSettings({ sunLightIntensity: parseFloat(e.target.value) })
                  }
                  className="w-full cosmic-slider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Atrof yoritilishi</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    {Math.round(settings.ambientIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={settings.ambientIntensity}
                  onChange={(e) =>
                    onUpdateSettings({ ambientIntensity: parseFloat(e.target.value) })
                  }
                  className="w-full cosmic-slider"
                />
              </div>

              <ToggleRow
                label="Kamera avto-aylanishi"
                checked={settings.autoRotateCamera}
                onChange={(v) => onUpdateSettings({ autoRotateCamera: v })}
              />
            </div>

            {/* Graphics Quality */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-200 mb-1">Grafika sifati</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Avto' },
                    { id: 'high', label: 'Yuqori' },
                    { id: 'balanced', label: 'O‘rtacha' },
                    { id: 'low', label: 'Tejamkor' },
                  ] as { id: QualityMode; label: string }[]
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onUpdateSettings({ quality: q.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      settings.quality === q.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                        : 'bg-[#0B1226] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                FPS pasayganda «Avto» rejimi yulduzlar va zarrachalarni avtomatik moslaydi.
              </p>
            </div>
          </div>
        )}

        {/* Control Bar */}
        <div className="px-3 sm:px-4 py-2.5 rounded-xl bg-[#070B1A]/92 border border-cyan-500/25 shadow-[0_12px_40px_rgba(2,6,23,0.85)] flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          {/* Play / Pause + Reset */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>To‘xtatish</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Davom ettirish</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetCamera}
              title="Umumiy ko‘rinishga qaytish"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#0E152B] border border-slate-700/80 text-slate-200 hover:text-white hover:border-cyan-400/50 transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Tiklash</span>
            </button>
          </div>

          {/* Speed Slider & Presets */}
          <div className="flex items-center gap-2.5 flex-1 min-w-[190px] max-w-xs">
            <span className="text-[11px] text-slate-400 whitespace-nowrap">Tezlik:</span>
            <input
              type="range"
              min={0.1}
              max={5.0}
              step={0.1}
              value={speedMultiplier}
              onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
              aria-label="Animatsiya tezligi"
              className="w-full cosmic-slider"
            />
            <span className="text-xs font-mono tabular-nums text-cyan-300 w-10 text-right shrink-0">
              {speedMultiplier.toFixed(1)}×
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-1">
            {SPEED_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeSpeed(preset)}
                className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                  Math.abs(speedMultiplier - preset) < 0.05
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {preset}×
              </button>
            ))}
          </div>

          {/* Zoom + Effects Button */}
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Yaqinlashtirish"
              title="Yaqinlashtirish"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#0E152B] border border-slate-700/80 text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Uzoqlashtirish"
              title="Uzoqlashtirish"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#0E152B] border border-slate-700/80 text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-label="Yorug‘lik va effektlar"
              title="Yorug‘lik va sahna effektlari"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                settingsOpen
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-[#0E152B] border-slate-700/80 text-slate-200 hover:text-white hover:border-cyan-400/50'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Effektlar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer select-none py-0.5">
      <span className="text-slate-300">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
          checked ? 'bg-cyan-500' : 'bg-slate-700'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}
