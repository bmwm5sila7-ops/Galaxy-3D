export type CelestialCategory =
  | 'Yulduz'
  | 'Yer guruhi sayyorasi'
  | 'Gaz giganti'
  | 'Muz giganti';

export interface AtmosphereComponent {
  name: string;
  formula: string;
  percentage: number;
}

export interface MoonVisualSpec {
  name: string;
  radius: number;
  distance: number;
  speed: number;
  color: string;
}

export interface RingVisualSpec {
  innerRadius: number;
  outerRadius: number;
  tilt?: number;
  opacity: number;
  palette: 'saturn' | 'uranus';
}

export interface CelestialBodyData {
  id: string;
  order: number;
  name: string;
  latinName: string;
  category: CelestialCategory;
  accentColor: string;
  tagline: string;
  description: string;

  // Real NASA/JPL scientific figures
  diameterKm: number;
  distanceMillionKm: number; // 0 for Sun
  distanceAU: number;
  orbitalPeriodLabel: string;
  orbitalPeriodDays: number;
  rotationPeriodLabel: string;
  orbitalSpeedKmS: number;
  gravityMs2: number;
  avgTempC: number;
  moonsCount: number;
  axialTiltDeg: number;
  massRelativeToEarth: string;

  atmosphere: AtmosphereComponent[];
  structureSummary: string;
  scientificFacts: string[];

  // 3D Scene scaled representation (non-linear visual scale for browser usability)
  visual: {
    radius: number;
    orbitRadius: number;
    orbitSpeed: number; // radians per sec at 1x speed
    rotationSpeed: number; // radians per sec at 1x speed
    initialAngle: number;
    orbitInclinationDeg: number;
    hasAtmosphereGlow: boolean;
    atmosphereColor: string;
    hasClouds?: boolean;
    rings?: RingVisualSpec;
    moons?: MoonVisualSpec[];
  };
}

export type QualityMode = 'auto' | 'high' | 'balanced' | 'low';

export interface SceneSettings {
  showOrbits: boolean;
  showLabels: boolean;
  showStars: boolean;
  showNebula: boolean;
  showAsteroids: boolean;
  sunLightIntensity: number; // 0.6 to 2.0
  ambientIntensity: number; // 0.1 to 0.9
  autoRotateCamera: boolean;
  quality: QualityMode;
}
