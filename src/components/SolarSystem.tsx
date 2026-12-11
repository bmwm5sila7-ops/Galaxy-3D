import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CELESTIAL_BODIES } from '../data/planets';
import { CelestialBodyData, SceneSettings } from '../types/planet';
import { buildCelestialObject, CelestialRig } from './Planet';
import { CosmicBackdrop, createCosmicBackdrop } from '../three/starfield';
import { disposeTextureCache } from '../three/textures';
import { AlertTriangle, Sparkles } from 'lucide-react';

interface SolarSystemProps {
  selectedPlanetId: string | null;
  onSelectPlanet: (planetId: string | null) => void;
  isPlaying: boolean;
  speedMultiplier: number;
  settings: SceneSettings;
  zoomSignal: { delta: number; seq: number } | null;
  resetSignal: number;
}

// Pre-allocated math helpers outside render loop to ensure zero GC pressure
const _worldPos = new THREE.Vector3();
const _prevTargetPos = new THREE.Vector3();
const _deltaMove = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export function SolarSystem({
  selectedPlanetId,
  onSelectPlanet,
  isPlaying,
  speedMultiplier,
  settings,
  zoomSignal,
  resetSignal,
}: SolarSystemProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Mutable refs so React state changes never tear down the WebGL context
  const selectedIdRef = useRef<string | null>(selectedPlanetId);
  const onSelectRef = useRef(onSelectPlanet);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speedMultiplier);
  const settingsRef = useRef(settings);

  const flyStateRef = useRef<{
    isFlying: boolean;
    followId: string | null;
    hasPrevPos: boolean;
  }>({
    isFlying: false,
    followId: selectedPlanetId,
    hasPrevPos: false,
  });

  const sceneHandlesRef = useRef<{
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    sunLight?: THREE.PointLight;
    hemiLight?: THREE.HemisphereLight;
    backdrop?: CosmicBackdrop;
    rigs?: CelestialRig[];
    isSoftwareGl?: boolean;
  }>({});

  useEffect(() => {
    onSelectRef.current = onSelectPlanet;
  }, [onSelectPlanet]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    settingsRef.current = settings;
    const handles = sceneHandlesRef.current;
    if (handles.sunLight) {
      handles.sunLight.intensity = settings.sunLightIntensity * 3.2;
    }
    if (handles.hemiLight) {
      handles.hemiLight.intensity = settings.ambientIntensity * 1.4;
    }
    if (handles.backdrop) {
      handles.backdrop.starsPrimary.visible = settings.showStars;
      handles.backdrop.starsSecondary.visible = settings.showStars;
      handles.backdrop.nebulaGroup.visible = settings.showNebula;
      handles.backdrop.asteroidBelt.visible = settings.showAsteroids;
      const densityMap = {
        auto: window.innerWidth < 768 ? 0.65 : 1.0,
        high: 1.0,
        balanced: 0.72,
        low: 0.4,
      };
      handles.backdrop.setDensityFactor(densityMap[settings.quality]);
    }
    if (handles.rigs) {
      handles.rigs.forEach((rig) => {
        if (rig.orbitLine) {
          rig.orbitLine.visible = settings.showOrbits;
        }
      });
    }
    if (handles.controls && !handles.isSoftwareGl) {
      handles.controls.autoRotate = settings.autoRotateCamera && !selectedIdRef.current;
    }
  }, [settings]);

  // Trigger camera fly-to when selectedPlanetId changes
  useEffect(() => {
    selectedIdRef.current = selectedPlanetId;
    flyStateRef.current.followId = selectedPlanetId;
    flyStateRef.current.hasPrevPos = false;
    flyStateRef.current.isFlying = Boolean(selectedPlanetId);

    const handles = sceneHandlesRef.current;
    if (handles.rigs) {
      handles.rigs.forEach((rig) => {
        rig.setSelectedVisual(rig.data.id === selectedPlanetId);
      });
    }
    if (handles.controls && !handles.isSoftwareGl) {
      handles.controls.autoRotate = settingsRef.current.autoRotateCamera && !selectedPlanetId;
    }
  }, [selectedPlanetId]);

  // Handle programmatic zoom in / out buttons
  useEffect(() => {
    if (!zoomSignal) return;
    const { camera, controls } = sceneHandlesRef.current;
    if (!camera || !controls) return;

    flyStateRef.current.isFlying = false;
    const offset = camera.position.clone().sub(controls.target);
    const currentDist = offset.length();
    const nextDist = THREE.MathUtils.clamp(
      currentDist * (zoomSignal.delta < 0 ? 0.78 : 1.28),
      controls.minDistance,
      controls.maxDistance
    );
    offset.normalize().multiplyScalar(nextDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, [zoomSignal]);

  // Handle camera reset to solar system overview
  useEffect(() => {
    if (resetSignal === 0) return;
    const { camera, controls } = sceneHandlesRef.current;
    if (!camera || !controls) return;

    flyStateRef.current.followId = null;
    flyStateRef.current.hasPrevPos = false;
    flyStateRef.current.isFlying = true;
    selectedIdRef.current = null;
    if (controls && !sceneHandlesRef.current.isSoftwareGl) {
      controls.autoRotate = settingsRef.current.autoRotateCamera;
    }
  }, [resetSignal]);

  // Main Three.js setup & render lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setWebglError(
        'Brauzeringiz yoki qurilmangizda WebGL 3D grafikasi qo‘llab-quvvatlanmadi. Quyida interaktiv 2D sxemadan foydalanishingiz mumkin.'
      );
      return;
    }

    const isMobileViewport = window.innerWidth < 768;
    const lowQualityInit = isSoftwareGl || isMobileViewport || settingsRef.current.quality === 'low';

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        '3D WebGL kontekstini ishga tushirib bo‘lmadi. Zaxira 2D kosmik xarita faollashtirildi.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D grafik xotirasi uzildi (WebGL context lost). Zaxira ko‘rinish yoqildi.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050711');
    scene.fog = new THREE.FogExp2('#050711', 0.0022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      650
    );
    camera.position.set(0, 34, 62);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.minDistance = 2.4;
    controls.maxDistance = 175;
    controls.enablePan = true;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.95;
    controls.autoRotate = !isSoftwareGl && settingsRef.current.autoRotateCamera;
    controls.autoRotateSpeed = 0.35;

    const handleControlStart = () => {
      flyStateRef.current.isFlying = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Three-point / Solar cosmic lighting rig
    const sunLight = new THREE.PointLight(
      '#FFF3D6',
      settingsRef.current.sunLightIntensity * 3.2,
      0,
      0.28
    );
    sunLight.position.set(0, 0, 0);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(
      '#60A5FA',
      '#1E1B4B',
      settingsRef.current.ambientIntensity * 1.4
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.38);
    rimLight.position.set(-40, 28, -55);
    scene.add(rimLight);

    // Cosmic Backdrop
    const backdrop = createCosmicBackdrop(lowQualityInit);
    backdrop.starsPrimary.visible = settingsRef.current.showStars;
    backdrop.starsSecondary.visible = settingsRef.current.showStars;
    backdrop.nebulaGroup.visible = settingsRef.current.showNebula;
    backdrop.asteroidBelt.visible = settingsRef.current.showAsteroids;
    scene.add(backdrop.group);

    // Build all celestial bodies
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const rigs: CelestialRig[] = CELESTIAL_BODIES.map((body) => {
      const rig = buildCelestialObject(body, {
        lowRes: lowQualityInit,
        maxAnisotropy,
      });
      if (rig.orbitLine) {
        rig.orbitLine.visible = settingsRef.current.showOrbits;
      }
      rig.setSelectedVisual(body.id === selectedIdRef.current);
      scene.add(rig.orbitPlane);
      return rig;
    });

    const hitMeshes = rigs.map((r) => r.hitMesh);
    const rigById = new Map<string, CelestialRig>(rigs.map((r) => [r.data.id, r]));

    sceneHandlesRef.current = {
      camera,
      controls,
      sunLight,
      hemiLight,
      backdrop,
      rigs,
      isSoftwareGl,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting (click & throttled hover)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return; // Dragged camera, not a click

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as string | undefined;
        if (pid) {
          onSelectRef.current(pid);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as string;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredId((prev) => (prev === pid ? prev : pid));
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredId((prev) => (prev === null ? prev : null));
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Responsive ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop + FPS adaptive quality guard
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lowFpsAccum = 0;
    let densityDowngraded = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const updatePlanetLabels = () => {
      const show = settingsRef.current.showLabels;
      const width = container.clientWidth;
      const height = container.clientHeight;

      for (let i = 0; i < rigs.length; i++) {
        const rig = rigs[i];
        const btn = labelRefs.current[rig.data.id];
        if (!btn) continue;

        if (!show) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }

        rig.bodyRoot.getWorldPosition(_projVec);
        _projVec.y += rig.data.visual.radius * 1.35 + 0.45;
        _projVec.project(camera);

        const isInFront = _projVec.z < 1 && _projVec.z > -1;
        const x = ((_projVec.x + 1) / 2) * width;
        const y = ((-_projVec.y + 1) / 2) * height;
        const inBounds = x > 20 && x < width - 20 && y > 60 && y < height - 60;

        if (isInFront && inBounds) {
          btn.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
        } else {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
        }
      }
    };

    const tick = () => {
      if (disposed) return;

      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.08);

      // Adaptive FPS optimization on GPU devices when auto quality is active
      if (!isSoftwareGl && settingsRef.current.quality === 'auto' && !densityDowngraded) {
        if (rawDelta > 0.036) {
          lowFpsAccum += rawDelta;
          if (lowFpsAccum > 2.4) {
            backdrop.setDensityFactor(0.55);
            densityDowngraded = true;
          }
        } else {
          lowFpsAccum = Math.max(0, lowFpsAccum - rawDelta * 0.5);
        }
      }

      // Advance orbits and rotations
      const playing = isPlayingRef.current;
      const speed = speedRef.current;
      for (let i = 0; i < rigs.length; i++) {
        rigs[i].update(delta, speed, playing);
      }
      backdrop.update(delta, speed, playing);

      // Camera planet tracking + smooth exponential damping fly-to
      const followId = flyStateRef.current.followId;
      if (followId) {
        const targetRig = rigById.get(followId);
        if (targetRig) {
          targetRig.bodyRoot.getWorldPosition(_worldPos);

          if (!flyStateRef.current.isFlying) {
            // Keep camera tethered to moving planet while allowing free manual orbit
            if (flyStateRef.current.hasPrevPos) {
              _deltaMove.copy(_worldPos).sub(_prevTargetPos);
              camera.position.add(_deltaMove);
              controls.target.add(_deltaMove);
            }
            _prevTargetPos.copy(_worldPos);
            flyStateRef.current.hasPrevPos = true;
          } else {
            // Smooth fly-to transition
            const viewDist =
              targetRig.data.id === 'sun'
                ? 18
                : targetRig.data.visual.radius * 4.2 + (targetRig.data.visual.rings ? 4.2 : 2.6);

            _desiredTarget.copy(_worldPos);
            // Compute scenic approach vector from Sun-to-planet outward or current angle
            if (targetRig.data.id === 'sun') {
              _desiredCamPos.set(0, 8, 19);
            } else {
              _deltaMove.copy(_worldPos).normalize();
              if (_deltaMove.lengthSq() < 0.001) _deltaMove.set(0, 0, 1);
              _desiredCamPos
                .copy(_worldPos)
                .addScaledVector(_deltaMove, viewDist * 0.78)
                .add(new THREE.Vector3(viewDist * 0.42, viewDist * 0.44, viewDist * 0.35));
            }

            const dampLambda = isSoftwareGl ? 12 : 4.8;
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              _desiredTarget.x,
              dampLambda,
              delta
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              _desiredTarget.y,
              dampLambda,
              delta
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              _desiredTarget.z,
              dampLambda,
              delta
            );

            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              _desiredCamPos.x,
              dampLambda,
              delta
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              _desiredCamPos.y,
              dampLambda,
              delta
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              _desiredCamPos.z,
              dampLambda,
              delta
            );

            _prevTargetPos.copy(_worldPos);
            flyStateRef.current.hasPrevPos = true;

            if (
              controls.target.distanceTo(_desiredTarget) < 0.08 &&
              camera.position.distanceTo(_desiredCamPos) < 0.16
            ) {
              flyStateRef.current.isFlying = false;
            }
          }
        }
      } else if (flyStateRef.current.isFlying) {
        // Flying back to Solar System overview
        _desiredTarget.set(0, 0, 0);
        _desiredCamPos.set(0, 34, 62);
        const dampLambda = isSoftwareGl ? 12 : 4.5;

        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, dampLambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0, dampLambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, dampLambda, delta);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, dampLambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 34, dampLambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 62, dampLambda, delta);

        if (
          controls.target.distanceTo(_desiredTarget) < 0.15 &&
          camera.position.distanceTo(_desiredCamPos) < 0.3
        ) {
          flyStateRef.current.isFlying = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      updatePlanetLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      updatePlanetLabels();
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      rigs.forEach((rig) => rig.dispose());
      backdrop.dispose();
      envTarget.dispose();
      disposeTextureCache();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneHandlesRef.current = {};
    };
  }, []);

  if (webglError) {
    return (
      <WebGLFallbackView
        errorMessage={webglError}
        selectedPlanetId={selectedPlanetId}
        onSelectPlanet={onSelectPlanet}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050711]">
      {/* Dedicated empty Three.js WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Semantic 3D-projected HTML labels */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {CELESTIAL_BODIES.map((body) => {
          const isSelected = selectedPlanetId === body.id;
          const isHovered = hoveredId === body.id;
          return (
            <button
              key={body.id}
              ref={(el) => {
                labelRefs.current[body.id] = el;
              }}
              type="button"
              onClick={() => onSelectPlanet(body.id)}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 px-2 py-0.5 text-[11px] font-medium tracking-wide rounded border transition-colors duration-150 whitespace-nowrap select-none cursor-pointer ${
                isSelected
                  ? 'bg-[#081024]/95 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                  : isHovered
                    ? 'bg-[#081024]/90 border-sky-400/60 text-white'
                    : 'bg-[#070B19]/75 border-slate-700/70 text-slate-200 hover:border-cyan-400/70 hover:text-white'
              }`}
            >
              {body.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface WebGLFallbackViewProps {
  errorMessage: string;
  selectedPlanetId: string | null;
  onSelectPlanet: (planetId: string | null) => void;
}

function WebGLFallbackView({
  errorMessage,
  selectedPlanetId,
  onSelectPlanet,
}: WebGLFallbackViewProps) {
  return (
    <div className="w-full h-full overflow-y-auto cosmic-scroll bg-[#050711] px-4 pt-20 pb-28 flex flex-col items-center justify-center">
      <div className="max-w-3xl w-full bg-[#0A0F24] border border-cyan-500/25 rounded-xl p-6 space-y-6">
        <div className="flex items-start gap-3 text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-amber-200">
              WebGL 3D rejimi vaqtincha mavjud emas
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">{errorMessage}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
            <Sparkles className="w-4 h-4" />
            <span>2D Interaktiv Quyosh Tizimi Zaxira Xaritasi</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {CELESTIAL_BODIES.map((body: CelestialBodyData) => {
              const active = selectedPlanetId === body.id;
              return (
                <button
                  key={body.id}
                  type="button"
                  onClick={() => onSelectPlanet(body.id)}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-200 hover:border-cyan-500/40'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0"
                    style={{ background: body.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{body.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {body.distanceAU === 0 ? 'Markaz' : `${body.distanceAU} a.b.`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
