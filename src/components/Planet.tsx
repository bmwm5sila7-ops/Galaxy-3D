import * as THREE from 'three';
import { CelestialBodyData } from '../types/planet';
import {
  createEarthCloudsTexture,
  createPlanetTexture,
  createRadialGlowTexture,
  createRingTexture,
} from '../three/textures';

export interface CelestialRig {
  data: CelestialBodyData;
  orbitPlane: THREE.Group;
  bodyRoot: THREE.Group;
  spinGroup: THREE.Group;
  surfaceMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  cloudMesh?: THREE.Mesh;
  orbitLine?: THREE.LineLoop;
  moonRigs: { pivot: THREE.Group; speed: number; mesh: THREE.Mesh }[];
  orbitAngle: number;
  update: (delta: number, speedMultiplier: number, isPlaying: boolean) => void;
  setSelectedVisual: (selected: boolean) => void;
  dispose: () => void;
}

function createAtmosphereShell(radius: number, colorHex: string, isSun: boolean): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius * (isSun ? 1.14 : 1.07), 36, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(colorHex) },
      intensity: { value: isSun ? 1.15 : 0.72 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.8);
        gl_FragColor = vec4(glowColor, fresnel * intensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

function createPlanetaryRing(
  innerRadius: number,
  outerRadius: number,
  palette: 'saturn' | 'uranus',
  opacity: number,
  maxAnisotropy: number
): THREE.Mesh {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, 96, 1);
  // Remap UVs radially (u = 0 at innerRadius, u = 1 at outerRadius)
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const dist = v3.length();
    const u = (dist - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;

  const ringTex = createRingTexture(palette, maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map: ringTex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.05,
    depthWrite: false,
  });

  const ringMesh = new THREE.Mesh(geo, mat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.renderOrder = 1;
  return ringMesh;
}

function createOrbitLoop(radius: number, accentColor: string): THREE.LineLoop {
  const segments = 128;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color: new THREE.Color(accentColor),
    transparent: true,
    opacity: 0.24,
  });
  return new THREE.LineLoop(geo, mat);
}

/**
 * Builds a complete multi-part 3D celestial body (surface, axial tilt, atmosphere,
 * cloud deck, ring system, moons, corona sprites, orbit curve, and raycast hit proxy).
 */
export function buildCelestialObject(
  data: CelestialBodyData,
  options: { lowRes: boolean; maxAnisotropy: number }
): CelestialRig {
  const { lowRes, maxAnisotropy } = options;
  const isSun = data.id === 'sun';

  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.z = THREE.MathUtils.degToRad(data.visual.orbitInclinationDeg);

  const bodyRoot = new THREE.Group();
  orbitPlane.add(bodyRoot);

  // Axial tilt wrapper
  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.axialTiltDeg);
  bodyRoot.add(tiltGroup);

  const spinGroup = new THREE.Group();
  tiltGroup.add(spinGroup);

  const segW = lowRes ? 32 : 56;
  const segH = lowRes ? 24 : 36;
  const sphereGeo = new THREE.SphereGeometry(data.visual.radius, segW, segH);
  const planetTex = createPlanetTexture(data.id, lowRes, maxAnisotropy);

  let surfaceMat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  if (isSun) {
    surfaceMat = new THREE.MeshBasicMaterial({
      map: planetTex,
      color: new THREE.Color('#FFF7ED'),
    });
  } else {
    surfaceMat = new THREE.MeshStandardMaterial({
      map: planetTex,
      roughness: data.category === 'Yer guruhi sayyorasi' ? 0.82 : 0.65,
      metalness: data.id === 'earth' ? 0.12 : 0.04,
      emissive: new THREE.Color(data.accentColor),
      emissiveIntensity: 0.03,
    });
  }

  const surfaceMesh = new THREE.Mesh(sphereGeo, surfaceMat);
  surfaceMesh.castShadow = !isSun;
  surfaceMesh.receiveShadow = !isSun;
  spinGroup.add(surfaceMesh);

  const disposableGeos: THREE.BufferGeometry[] = [sphereGeo];
  const disposableMats: THREE.Material[] = [surfaceMat];

  // Optional Earth clouds layer
  let cloudMesh: THREE.Mesh | undefined;
  if (data.visual.hasClouds) {
    const cloudGeo = new THREE.SphereGeometry(data.visual.radius * 1.018, segW, segH);
    const cloudTex = createEarthCloudsTexture(lowRes, maxAnisotropy);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      roughness: 0.9,
    });
    cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    spinGroup.add(cloudMesh);
    disposableGeos.push(cloudGeo);
    disposableMats.push(cloudMat);
  }

  // Atmospheric Fresnel glow or Solar corona
  if (data.visual.hasAtmosphereGlow) {
    const atmoMesh = createAtmosphereShell(
      data.visual.radius,
      data.visual.atmosphereColor,
      isSun
    );
    bodyRoot.add(atmoMesh);
    disposableGeos.push(atmoMesh.geometry);
    disposableMats.push(atmoMesh.material as THREE.Material);
  }

  if (isSun) {
    const coronaTex = createRadialGlowTexture('#F59E0B');
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coronaSprite = new THREE.Sprite(coronaMat);
    coronaSprite.scale.set(data.visual.radius * 4.2, data.visual.radius * 4.2, 1);
    bodyRoot.add(coronaSprite);
    disposableMats.push(coronaMat);
  }

  // Ring system (Saturn, Uranus)
  if (data.visual.rings) {
    const ringMesh = createPlanetaryRing(
      data.visual.rings.innerRadius,
      data.visual.rings.outerRadius,
      data.visual.rings.palette,
      data.visual.rings.opacity,
      maxAnisotropy
    );
    tiltGroup.add(ringMesh);
    disposableGeos.push(ringMesh.geometry);
    disposableMats.push(ringMesh.material as THREE.Material);
  }

  // Moons
  const moonRigs: { pivot: THREE.Group; speed: number; mesh: THREE.Mesh }[] = [];
  if (data.visual.moons && data.visual.moons.length > 0) {
    data.visual.moons.forEach((m) => {
      const pivot = new THREE.Group();
      pivot.rotation.y = Math.random() * Math.PI * 2;
      const mGeo = new THREE.SphereGeometry(m.radius, 18, 14);
      const mMat = new THREE.MeshStandardMaterial({
        color: m.color,
        roughness: 0.9,
        metalness: 0.05,
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.position.set(m.distance, 0, 0);
      pivot.add(mMesh);
      bodyRoot.add(pivot);
      moonRigs.push({ pivot, speed: m.speed, mesh: mMesh });
      disposableGeos.push(mGeo);
      disposableMats.push(mMat);
    });
  }

  // Raycast hit proxy (slightly larger than small planets for effortless clicking)
  const hitRadius = Math.max(data.visual.radius * 1.45, 1.05);
  const hitGeo = new THREE.SphereGeometry(hitRadius, 12, 10);
  const hitMat = new THREE.MeshBasicMaterial({
    visible: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.layers.set(1);
  hitMesh.userData.planetId = data.id;
  bodyRoot.add(hitMesh);
  disposableGeos.push(hitGeo);
  disposableMats.push(hitMat);

  // Orbit ring
  let orbitLine: THREE.LineLoop | undefined;
  if (data.visual.orbitRadius > 0) {
    orbitLine = createOrbitLoop(data.visual.orbitRadius, data.accentColor);
    orbitPlane.add(orbitLine);
    disposableGeos.push(orbitLine.geometry);
    disposableMats.push(orbitLine.material as THREE.Material);
  }

  let orbitAngle = data.visual.initialAngle;
  if (data.visual.orbitRadius > 0) {
    bodyRoot.position.set(
      Math.cos(orbitAngle) * data.visual.orbitRadius,
      0,
      Math.sin(orbitAngle) * data.visual.orbitRadius
    );
  }

  return {
    data,
    orbitPlane,
    bodyRoot,
    spinGroup,
    surfaceMesh,
    hitMesh,
    cloudMesh,
    orbitLine,
    moonRigs,
    orbitAngle,
    update(delta: number, speedMultiplier: number, isPlaying: boolean) {
      if (!isPlaying) return;

      const dt = delta * speedMultiplier;
      spinGroup.rotation.y += data.visual.rotationSpeed * dt;
      if (cloudMesh) {
        cloudMesh.rotation.y += data.visual.rotationSpeed * 0.22 * dt;
      }

      if (data.visual.orbitRadius > 0) {
        orbitAngle += data.visual.orbitSpeed * dt;
        bodyRoot.position.set(
          Math.cos(orbitAngle) * data.visual.orbitRadius,
          0,
          Math.sin(orbitAngle) * data.visual.orbitRadius
        );
      }

      for (let i = 0; i < moonRigs.length; i++) {
        moonRigs[i].pivot.rotation.y += moonRigs[i].speed * dt;
      }
    },
    setSelectedVisual(selected: boolean) {
      if (orbitLine) {
        const mat = orbitLine.material as THREE.LineBasicMaterial;
        mat.opacity = selected ? 0.72 : 0.24;
      }
      if (!isSun && surfaceMat instanceof THREE.MeshStandardMaterial) {
        surfaceMat.emissiveIntensity = selected ? 0.14 : 0.03;
      }
    },
    dispose() {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Optional React planetary emblem swatch used in SearchPanel and PlanetInfo headers.
 */
interface PlanetBadgeProps {
  planet: CelestialBodyData;
  size?: 'sm' | 'md' | 'lg';
}

export function Planet({ planet, size = 'md' }: PlanetBadgeProps) {
  const dims =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-11 h-11' : 'w-6 h-6';

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 ${dims}`}
      style={{
        background: `radial-gradient(circle at 32% 30%, #ffffff99 0%, ${planet.accentColor} 45%, #090d1e 100%)`,
        boxShadow: `0 0 12px ${planet.accentColor}55`,
      }}
      aria-hidden="true"
    >
      {planet.visual.rings && (
        <span
          className="absolute inset-[-25%] rounded-full border border-amber-200/50 pointer-events-none"
          style={{ transform: 'rotateX(68deg) rotateZ(-18deg)' }}
        />
      )}
    </span>
  );
}
