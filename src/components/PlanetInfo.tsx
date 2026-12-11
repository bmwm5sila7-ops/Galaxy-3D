import { ArrowLeft, ArrowRight, BookOpen, Compass, X } from 'lucide-react';
import { CELESTIAL_BODIES } from '../data/planets';
import { CelestialBodyData } from '../types/planet';
import { Planet } from './Planet';

interface PlanetInfoProps {
  planet: CelestialBodyData | null;
  isFullPageOpen: boolean;
  onOpenFullPage: () => void;
  onCloseFullPage: () => void;
  onCloseInspector: () => void;
  onSelectPlanet: (planetId: string) => void;
}

export function PlanetInfo({
  planet,
  isFullPageOpen,
  onOpenFullPage,
  onCloseFullPage,
  onCloseInspector,
  onSelectPlanet,
}: PlanetInfoProps) {
  if (!planet) return null;

  const currentIdx = CELESTIAL_BODIES.findIndex((b) => b.id === planet.id);
  const prevPlanet =
    CELESTIAL_BODIES[(currentIdx - 1 + CELESTIAL_BODIES.length) % CELESTIAL_BODIES.length];
  const nextPlanet = CELESTIAL_BODIES[(currentIdx + 1) % CELESTIAL_BODIES.length];

  return (
    <>
      {/* Floating Compact Planet Telemetry Card (Docked right, unobstructive) */}
      {!isFullPageOpen && (
        <section
          aria-label={`${planet.name} ma'lumotlari`}
          className="fixed right-3 top-[70px] z-20 w-[min(330px,calc(100vw-24px))] max-h-[calc(100vh-175px)] overflow-y-auto cosmic-scroll rounded-xl bg-[#070B1A]/92 border border-cyan-500/25 shadow-[0_14px_45px_rgba(2,6,23,0.8)] p-4 space-y-4"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Planet planet={planet} size="lg" />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-white leading-tight truncate">
                  {planet.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {planet.category} · {planet.latinName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseInspector}
              aria-label="Ma'lumot panelini yopish"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{planet.tagline}</p>

          {/* Scientific Metrics Grid */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 pt-2 border-t border-slate-800/80">
            <MetricCell
              label="Diametri"
              value={`${planet.diameterKm.toLocaleString('uz-UZ')} km`}
            />
            <MetricCell
              label="Quyoshdan masofa"
              value={
                planet.distanceMillionKm === 0
                  ? 'Markaz (0)'
                  : `${planet.distanceMillionKm.toLocaleString('uz-UZ')} mln km`
              }
            />
            <MetricCell label="Orbital davri" value={planet.orbitalPeriodLabel} />
            <MetricCell label="O‘z o‘qi aylanishi" value={planet.rotationPeriodLabel} />
            <MetricCell
              label="O‘rtacha harorat"
              value={`${planet.avgTempC > 0 ? '+' : ''}${planet.avgTempC} °C`}
            />
            <MetricCell
              label="Tortishish kuchi"
              value={`${planet.gravityMs2.toFixed(2)} m/s²`}
            />
          </div>

          {/* Quick Actions */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFullPage}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-cyan-500/20 text-cyan-100 border border-cyan-400/40 hover:bg-cyan-500/30 transition-colors cursor-pointer min-h-[40px]"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Batafsil ma’lumot</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPlanet(nextPlanet.id)}
              title={`Keyingi: ${nextPlanet.name}`}
              aria-label={`Keyingi sayyora: ${nextPlanet.name}`}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Full Detailed Planet Encyclopedia Page */}
      {isFullPageOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${planet.name} batafsil ensiklopediya sahifasi`}
          className="fixed inset-0 z-40 bg-[#04060F]/97 overflow-y-auto cosmic-scroll"
        >
          {/* Sticky Top Bar */}
          <div className="sticky top-0 z-10 border-b border-cyan-500/15 bg-[#060916]/95 px-4 sm:px-8 py-3.5">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={onCloseFullPage}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>3D sahnaga qaytish</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectPlanet(prevPlanet.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700/80 text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{prevPlanet.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPlanet(nextPlanet.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700/80 text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors cursor-pointer"
                >
                  <span className="hidden sm:inline">{nextPlanet.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onCloseFullPage}
                  aria-label="Sahifani yopish"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Encyclopedia Body */}
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
            {/* Hero Section */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 items-center pb-8 border-b border-slate-800/80">
              <div className="space-y-4">
                <div className="text-xs font-medium text-cyan-300">
                  {planet.order === 0
                    ? 'Markaziy yulduz'
                    : `${planet.order}-sayyora`}{' '}
                  · {planet.category} · {planet.latinName}
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight text-balance">
                  {planet.name}
                </h1>
                <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                  {planet.description}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onCloseFullPage}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    <span>3D sahnada kuzatish</span>
                  </button>
                </div>
              </div>

              {/* Stylized Planet Illustration */}
              <div className="flex items-center justify-center p-6 rounded-2xl bg-[#090E21] border border-slate-800/90">
                <div
                  className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 30% 28%, #ffffffaa 0%, ${planet.accentColor} 42%, #090d1f 92%)`,
                    boxShadow: `0 0 55px ${planet.accentColor}44, inset -16px -18px 34px rgba(0,0,0,0.72)`,
                  }}
                >
                  {planet.visual.rings && (
                    <div
                      className="absolute inset-[-26%] rounded-full border-[6px] border-amber-200/45 pointer-events-none"
                      style={{ transform: 'rotateX(70deg) rotateZ(-16deg)' }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Complete Physical & Orbital Parameters */}
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-white">
                Asosiy fizik va orbital ko‘rsatkichlar
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Ekvatorial diametri"
                  value={`${planet.diameterKm.toLocaleString('uz-UZ')} km`}
                />
                <StatCard
                  label="Quyoshdan masofasi"
                  value={
                    planet.distanceMillionKm === 0
                      ? '0 km (Markaz)'
                      : `${planet.distanceMillionKm.toLocaleString('uz-UZ')} mln km`
                  }
                  subValue={planet.distanceAU > 0 ? `${planet.distanceAU} a.b.` : undefined}
                />
                <StatCard label="Orbital davri" value={planet.orbitalPeriodLabel} />
                <StatCard label="O‘z o‘qi atrofida" value={planet.rotationPeriodLabel} />
                <StatCard
                  label="Orbital tezligi"
                  value={`${planet.orbitalSpeedKmS} km/s`}
                />
                <StatCard
                  label="Erkin tushish tezlanishi"
                  value={`${planet.gravityMs2} m/s²`}
                />
                <StatCard
                  label="O‘rtacha harorat"
                  value={`${planet.avgTempC > 0 ? '+' : ''}${planet.avgTempC} °C`}
                />
                <StatCard label="Massasi" value={planet.massRelativeToEarth} />
                <StatCard
                  label="O‘q og‘ish burchagi"
                  value={`${planet.axialTiltDeg}°`}
                />
                <StatCard
                  label="Ma’lum yo‘ldoshlari"
                  value={`${planet.moonsCount} ta`}
                />
              </div>
            </section>

            {/* Atmosphere & Internal Structure */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="p-6 rounded-xl bg-[#090F22] border border-slate-800/80 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Atmosfera tarkibi
                </h2>
                <div className="space-y-3.5">
                  {planet.atmosphere.map((gas) => (
                    <div key={gas.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-medium">
                          {gas.name}{' '}
                          <span className="font-mono text-slate-400">({gas.formula})</span>
                        </span>
                        <span className="font-mono tabular-nums text-cyan-300">
                          {gas.percentage}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500"
                          style={{ width: `${Math.max(2, gas.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="p-6 rounded-xl bg-[#090F22] border border-slate-800/80 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Ichki tuzilishi va Yer bilan taqqoslash
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {planet.structureSummary}
                </p>

                {planet.id !== 'earth' && (
                  <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Diametr nisbati (Yer = 1,00×)</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {(planet.diameterKm / 12742).toFixed(2)}× Yer
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Tortishish kuchi nisbati (Yer = 1,00 g)</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {(planet.gravityMs2 / 9.81).toFixed(2)} g
                      </span>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Scientific Facts */}
            <section className="p-6 rounded-xl bg-[#090F22] border border-slate-800/80 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Qiziqarli ilmiy faktlar
              </h2>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {planet.scientificFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="p-4 rounded-lg bg-[#0C142C] border border-slate-800/90 text-sm text-slate-300 leading-relaxed"
                  >
                    <span className="font-mono text-xs text-cyan-400 mr-2">
                      0{idx + 1}.
                    </span>
                    {fact}
                  </li>
                ))}
              </ul>
            </section>

            {/* Quick Planet Switcher */}
            <section className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold text-slate-400">
                Boshqa koinot jismlariga o‘tish
              </h3>
              <div className="flex flex-wrap gap-2">
                {CELESTIAL_BODIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectPlanet(item.id)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      item.id === planet.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-[#090E20] border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-white'
                    }`}
                  >
                    <Planet planet={item} size="sm" />
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5 min-w-0">
      <div className="text-[11px] text-slate-400 truncate">{label}</div>
      <div className="text-xs font-mono tabular-nums font-medium text-slate-100 truncate">
        {value}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  subValue,
}: {
  label: string;
  value: string;
  subValue?: string;
}) {
  return (
    <div className="p-4 rounded-xl bg-[#090F22] border border-slate-800/80 space-y-1">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-base sm:text-lg font-mono tabular-nums font-semibold text-white">
        {value}
      </div>
      {subValue && (
        <div className="text-xs font-mono tabular-nums text-cyan-300">{subValue}</div>
      )}
    </div>
  );
}
