import * as THREE from 'three';
import { createRadialGlowTexture } from './textures';

export interface CosmicBackdrop {
  group: THREE.Group;
  starsPrimary: THREE.Points;
  starsSecondary: THREE.Points;
  nebulaGroup: THREE.Group;
  asteroidBelt: THREE.InstancedMesh;
  maxPrimaryStars: number;
  maxSecondaryStars: number;
  maxAsteroids: number;
  update: (delta: number, speedMultiplier: number, isPlaying: boolean) => void;
  setDensityFactor: (factor: number) => void;
  dispose: () => void;
}

function createStarBuffer(count: number, minRadius: number, maxRadius: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color('#E0F2FE'), // Blue-white
    new THREE.Color('#BAE6FD'), // Cyan tint
    new THREE.Color('#F8FAFC'), // Crisp white
    new THREE.Color('#DDD6FE'), // Soft violet
    new THREE.Color('#FDE68A'), // Warm amber giant
  ];

  for (let i = 0; i < count; i++) {
    // Distribute mostly across full sphere, slightly denser near galactic plane
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    let phi = Math.acos(2 * v - 1);
    if (i % 3 === 0) {
      // Galactic band concentration
      phi = Math.PI / 2 + (Math.random() - 0.5) * 0.48;
    }
    const r = minRadius + Math.random() * (maxRadius - minRadius);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = palette[Math.floor(Math.random() * palette.length)];
    const brightness = 0.55 + Math.random() * 0.45;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function createCosmicBackdrop(isLowQuality: boolean): CosmicBackdrop {
  const group = new THREE.Group();

  const maxPrimaryStars = isLowQuality ? 1800 : 4200;
  const maxSecondaryStars = isLowQuality ? 900 : 2200;
  const maxAsteroids = isLowQuality ? 180 : 420;

  const starSprite = createRadialGlowTexture('#FFFFFF');

  const primaryGeo = createStarBuffer(maxPrimaryStars, 130, 320);
  const primaryMat = new THREE.PointsMaterial({
    size: 1.05,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const starsPrimary = new THREE.Points(primaryGeo, primaryMat);
  group.add(starsPrimary);

  const secondaryGeo = createStarBuffer(maxSecondaryStars, 95, 250);
  const secondaryMat = new THREE.PointsMaterial({
    size: 0.55,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const starsSecondary = new THREE.Points(secondaryGeo, secondaryMat);
  group.add(starsSecondary);

  // Subtle deep cosmic nebula clouds (blue, indigo, cyan, purple)
  const nebulaGroup = new THREE.Group();
  const nebulaConfigs = [
    { color: '#1D4ED8', pos: [-95, 22, -135], scale: 120, opacity: 0.16 },
    { color: '#6D28D9', pos: [110, -18, -120], scale: 130, opacity: 0.14 },
    { color: '#0891B2', pos: [-120, -24, 95], scale: 115, opacity: 0.13 },
    { color: '#4338CA', pos: [95, 28, 115], scale: 125, opacity: 0.12 },
    { color: '#0E7490', pos: [0, -35, -155], scale: 145, opacity: 0.11 },
  ];

  const nebulaMaterials: THREE.SpriteMaterial[] = [];
  nebulaConfigs.forEach((cfg) => {
    const tex = createRadialGlowTexture(cfg.color);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: cfg.opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    nebulaMaterials.push(mat);
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    sprite.scale.set(cfg.scale, cfg.scale * 0.65, 1);
    nebulaGroup.add(sprite);
  });
  group.add(nebulaGroup);

  // Main Asteroid Belt between Mars (21.2) and Jupiter (29.0)
  const asteroidGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    roughness: 0.88,
    metalness: 0.12,
  });
  const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, maxAsteroids);
  const dummy = new THREE.Object3D();
  const rockColor = new THREE.Color();

  for (let i = 0; i < maxAsteroids; i++) {
    const angle = (i / maxAsteroids) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const radius = 24.1 + Math.random() * 2.1;
    const yOffset = (Math.random() - 0.5) * 1.1;

    dummy.position.set(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const scale = 0.55 + Math.random() * 1.15;
    dummy.scale.set(scale, scale * (0.7 + Math.random() * 0.5), scale);
    dummy.updateMatrix();
    asteroidBelt.setMatrixAt(i, dummy.matrix);

    const shade = 0.45 + Math.random() * 0.35;
    rockColor.setRGB(shade, shade * 0.95, shade * 0.9);
    asteroidBelt.setColorAt(i, rockColor);
  }
  asteroidBelt.instanceMatrix.needsUpdate = true;
  if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
  asteroidBelt.computeBoundingSphere();
  group.add(asteroidBelt);

  return {
    group,
    starsPrimary,
    starsSecondary,
    nebulaGroup,
    asteroidBelt,
    maxPrimaryStars,
    maxSecondaryStars,
    maxAsteroids,
    update(delta: number, speedMultiplier: number, isPlaying: boolean) {
      if (isPlaying) {
        asteroidBelt.rotation.y += delta * 0.045 * speedMultiplier;
      }
      starsPrimary.rotation.y += delta * 0.004;
    },
    setDensityFactor(factor: number) {
      const clamped = Math.max(0.25, Math.min(1, factor));
      primaryGeo.setDrawRange(0, Math.floor(maxPrimaryStars * clamped));
      secondaryGeo.setDrawRange(0, Math.floor(maxSecondaryStars * clamped));
      asteroidBelt.count = Math.floor(maxAsteroids * clamped);
    },
    dispose() {
      primaryGeo.dispose();
      primaryMat.dispose();
      secondaryGeo.dispose();
      secondaryMat.dispose();
      nebulaMaterials.forEach((m) => m.dispose());
      asteroidGeo.dispose();
      asteroidMat.dispose();
    },
  };
}
