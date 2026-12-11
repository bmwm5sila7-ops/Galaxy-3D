import * as THREE from 'three';

// Deterministic pseudo-random & 2D fractal noise utilities for rich procedural planetary maps
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 19.3);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getTextureResolution(lowRes: boolean): { width: number; height: number } {
  return lowRes ? { width: 512, height: 256 } : { width: 1024, height: 512 };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  cacheKey: string,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  textureCache.set(cacheKey, tex);
  return tex;
}

export function createPlanetTexture(
  planetId: string,
  lowRes: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const { width, height } = getTextureResolution(lowRes);
  const key = `${planetId}_${width}x${height}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let py = 0; py < height; py++) {
    const v = py / height;
    const lat = (v - 0.5) * Math.PI; // -pi/2 .. pi/2
    const cosLat = Math.cos(lat);

    for (let px = 0; px < width; px++) {
      const u = px / width;
      // Seamless horizontal wrapping approximation via polar coordinates
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * cosLat * 2.2 + 4.0;
      const ny = Math.sin(angle) * cosLat * 2.2 + 4.0;
      const nz = Math.sin(lat) * 2.2 + 4.0;

      const idx = (py * width + px) * 4;
      let r = 128;
      let g = 128;
      let b = 128;

      if (planetId === 'sun') {
        const gran = fbm(nx * 2.8 + nz * 0.7, ny * 2.8 + nz * 0.5, 11, 5);
        const flare = fbm(nx * 1.4, ny * 1.4 + nz, 29, 4);
        const heat = Math.min(1, Math.max(0, gran * 0.75 + flare * 0.35));
        r = Math.round(220 + heat * 35);
        g = Math.round(85 + Math.pow(heat, 1.2) * 145);
        b = Math.round(12 + Math.pow(heat, 2.4) * 95);
      } else if (planetId === 'mercury') {
        const terrain = fbm(nx * 2.2, ny * 2.2 + nz, 3, 5);
        const crater = fbm(nx * 6.5, ny * 6.5 + nz * 2.0, 41, 3);
        const shade = 0.38 + terrain * 0.42 - (crater > 0.66 ? 0.14 : 0);
        r = Math.round(158 * shade);
        g = Math.round(148 * shade);
        b = Math.round(140 * shade);
      } else if (planetId === 'venus') {
        const band = Math.sin(lat * 8 + fbm(nx * 1.5, ny * 1.5 + nz, 7, 4) * 4.5) * 0.5 + 0.5;
        const swirl = fbm(nx * 2.1 + v * 2.0, ny * 2.1 + nz, 17, 4);
        const mix = band * 0.55 + swirl * 0.45;
        r = Math.round(195 + mix * 52);
        g = Math.round(145 + mix * 64);
        b = Math.round(78 + mix * 55);
      } else if (planetId === 'earth') {
        const cont = fbm(nx * 1.35, ny * 1.35 + nz * 1.15, 22, 5);
        const detail = fbm(nx * 4.2, ny * 4.2 + nz, 55, 3);
        const ice = Math.abs(v - 0.5) * 2 > 0.84 - detail * 0.08;
        if (ice) {
          r = 232;
          g = 242;
          b = 252;
        } else if (cont > 0.51) {
          // Landmass: lush green to arid ochre
          const arid = fbm(nx * 2.4 + 3, ny * 2.4 + nz, 73, 3);
          if (arid > 0.58 && Math.abs(v - 0.5) < 0.25) {
            r = Math.round(158 + detail * 40);
            g = Math.round(138 + detail * 35);
            b = Math.round(92 + detail * 20);
          } else {
            r = Math.round(36 + detail * 44);
            g = Math.round(105 + detail * 65);
            b = Math.round(48 + detail * 32);
          }
        } else {
          // Ocean depth gradient
          const depth = Math.max(0, Math.min(1, cont / 0.51));
          r = Math.round(10 + depth * 18);
          g = Math.round(44 + depth * 64);
          b = Math.round(115 + depth * 88);
        }
      } else if (planetId === 'mars') {
        const dust = fbm(nx * 1.9, ny * 1.9 + nz, 88, 5);
        const dark = fbm(nx * 3.1, ny * 3.1 + nz, 102, 3);
        const polar = Math.abs(v - 0.5) * 2 > 0.9 - dust * 0.04;
        if (polar) {
          r = 235;
          g = 228;
          b = 224;
        } else {
          const factor = 0.55 + dust * 0.45 - (dark > 0.6 ? 0.22 : 0);
          r = Math.round(Math.min(255, 212 * factor));
          g = Math.round(Math.min(255, 96 * factor));
          b = Math.round(Math.min(255, 58 * factor));
        }
      } else if (planetId === 'jupiter') {
        const turb = fbm(nx * 2.8, ny * 2.8 + nz * 1.2, 31, 4) * 0.12;
        const yBand = v + turb;
        const stripe = Math.sin(yBand * Math.PI * 16) * 0.5 + 0.5;
        const fine = Math.sin(yBand * Math.PI * 34 + 1.2) * 0.5 + 0.5;
        // Great Red Spot
        const spotDx = ((u - 0.38 + 1.5) % 1) - 0.5;
        const spotDy = v - 0.62;
        const spotDist = Math.sqrt((spotDx * 2.2) ** 2 + (spotDy * 5.2) ** 2);
        if (spotDist < 0.22) {
          const sMix = 1 - spotDist / 0.22;
          r = Math.round(202 + sMix * 28);
          g = Math.round(102 - sMix * 22);
          b = Math.round(64 - sMix * 16);
        } else {
          const bandMix = stripe * 0.7 + fine * 0.3;
          r = Math.round(168 + bandMix * 68);
          g = Math.round(132 + bandMix * 64);
          b = Math.round(98 + bandMix * 56);
        }
      } else if (planetId === 'saturn') {
        const turb = fbm(nx * 2.0, ny * 2.0 + nz, 61, 3) * 0.06;
        const band = Math.sin((v + turb) * Math.PI * 18) * 0.5 + 0.5;
        const subtle = Math.cos((v + turb) * Math.PI * 9) * 0.5 + 0.5;
        const mix = band * 0.6 + subtle * 0.4;
        r = Math.round(196 + mix * 46);
        g = Math.round(170 + mix * 44);
        b = Math.round(118 + mix * 42);
      } else if (planetId === 'uranus') {
        const band = Math.sin(v * Math.PI * 8) * 0.5 + 0.5;
        const haze = fbm(nx * 1.4, ny * 1.4 + nz, 94, 3);
        const mix = band * 0.45 + haze * 0.55;
        r = Math.round(108 + mix * 54);
        g = Math.round(205 + mix * 38);
        b = Math.round(220 + mix * 30);
      } else if (planetId === 'neptune') {
        const turb = fbm(nx * 2.5, ny * 2.5 + nz, 121, 4) * 0.08;
        const band = Math.sin((v + turb) * Math.PI * 12) * 0.5 + 0.5;
        const streak = fbm(nx * 4.5, ny * 1.2 + nz, 137, 3);
        const bright = streak > 0.68 ? (streak - 0.68) * 1.8 : 0;
        r = Math.round(32 + band * 26 + bright * 120);
        g = Math.round(78 + band * 52 + bright * 125);
        b = Math.round(195 + band * 48 + bright * 45);
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, key, maxAnisotropy, true);
}

export function createEarthCloudsTexture(
  lowRes: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const { width, height } = getTextureResolution(lowRes);
  const key = `earth_clouds_${width}x${height}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let py = 0; py < height; py++) {
    const v = py / height;
    const lat = (v - 0.5) * Math.PI;
    const cosLat = Math.cos(lat);
    for (let px = 0; px < width; px++) {
      const angle = (px / width) * Math.PI * 2;
      const nx = Math.cos(angle) * cosLat * 2.5 + 5.0;
      const ny = Math.sin(angle) * cosLat * 2.5 + 5.0;
      const nz = Math.sin(lat) * 2.5 + 5.0;
      const cloud = fbm(nx * 1.9, ny * 1.9 + nz, 204, 4);
      const alpha = cloud > 0.54 ? Math.min(220, Math.round(((cloud - 0.54) / 0.35) * 220)) : 0;
      const idx = (py * width + px) * 4;
      data[idx] = 245;
      data[idx + 1] = 250;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, key, maxAnisotropy, true);
}

export function createRingTexture(
  palette: 'saturn' | 'uranus',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const key = `ring_${palette}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const width = 512;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  for (let x = 0; x < width; x++) {
    const t = x / width; // 0 = inner, 1 = outer
    let alpha = 0;
    let r = 220;
    let g = 200;
    let b = 165;

    if (palette === 'saturn') {
      // C ring, B ring, Cassini division (around 0.62-0.68), A ring
      const ripple = Math.sin(t * 95) * 0.12 + Math.cos(t * 210) * 0.06;
      if (t > 0.04 && t < 0.2) {
        alpha = 0.25 + ripple * 0.2;
        r = 175;
        g = 158;
        b = 132;
      } else if (t >= 0.2 && t < 0.61) {
        alpha = 0.84 + ripple * 0.15;
        r = 224 + ripple * 25;
        g = 198 + ripple * 20;
        b = 152 + ripple * 18;
      } else if (t >= 0.61 && t < 0.67) {
        // Cassini Division
        alpha = 0.05;
      } else if (t >= 0.67 && t < 0.96) {
        alpha = 0.65 + ripple * 0.15;
        r = 206;
        g = 186;
        b = 148;
      }
      // Fade outer/inner edges
      if (t < 0.04 || t > 0.96) alpha = 0;
    } else {
      // Uranus subtle narrow icy rings
      const bands = Math.sin(t * 50) * 0.5 + 0.5;
      alpha = t > 0.1 && t < 0.9 ? (bands > 0.65 ? 0.5 : 0.12) : 0;
      r = 140;
      g = 215;
      b = 235;
    }

    ctx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, Math.min(1, alpha))})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function createRadialGlowTexture(colorHex: string): THREE.CanvasTexture {
  const key = `glow_${colorHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const color = new THREE.Color(colorHex);
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`);
  grad.addColorStop(0.25, `rgba(${r}, ${g}, ${b}, 0.55)`);
  grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.16)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function disposeTextureCache(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
