"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import styles from './FluxCapacitorSplash.module.css';

export interface FluxCapacitorSplashProps {
  onComplete: () => void;
  rotateDurationMs?: number;
  settleDurationMs?: number;
  fadeDurationMs?: number;
}

const FIRE_PROFILE = {
  heavyNode: '#6E1414',
  primaryCore: '#E52B20',
  radiantFlow: '#FF7A00',
  kineticPulse: '#FFB300',
  terminalGlow: '#B71C1C',
  conduitTint: '#FF6E50',
  lightColor: '#FF3C00',
  focalCore: '#FFFAF0',
};

const TOTAL_SPIN_RAD = 3 * 2 * Math.PI; // 3 full rotations (1080 deg)

interface PlasmaVoxel {
  x: number;
  y: number;
  z: number;
  factor: number;
}

function createInstancedMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  coords: [number, number, number][]
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, mat, coords.length);
  const dummy = new THREE.Object3D();
  coords.forEach((c, idx) => {
    dummy.position.set(c[0], c[1], c[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

function setLightSpherical(
  lightObj: THREE.Object3D,
  azimDeg: number,
  elevDeg: number,
  radius: number
) {
  const az = THREE.MathUtils.degToRad(azimDeg);
  const el = THREE.MathUtils.degToRad(elevDeg);
  const cosEl = Math.cos(el);
  lightObj.position.set(
    radius * cosEl * Math.sin(az),
    radius * Math.sin(el),
    radius * cosEl * Math.cos(az)
  );
}

/**
 * Fullscreen 3D Voxel Flux Capacitor loading splash screen.
 * Plays a 3-second dual-axis rotational spin followed by a front-facing
 * settling phase before transitioning into the Flux login screen.
 */
export function FluxCapacitorSplash({
  onComplete,
  rotateDurationMs = 3000,
  settleDurationMs = 1200,
  fadeDurationMs = 400,
}: FluxCapacitorSplashProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const [phase, setPhase] = useState<'spinning' | 'settled' | 'fading'>('spinning');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const finishSplash = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) return;
    setPhase('fading');
    window.setTimeout(finishSplash, 200);
  }, [finishSplash]);

  // Sequence timer: 3s spin -> front-facing settling -> fade -> login
  useEffect(() => {
    const settleTimer = window.setTimeout(() => {
      setPhase('settled');
    }, rotateDurationMs);

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, rotateDurationMs + settleDurationMs);

    const doneTimer = window.setTimeout(() => {
      finishSplash();
    }, rotateDurationMs + settleDurationMs + fadeDurationMs);

    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [rotateDurationMs, settleDurationMs, fadeDurationMs, finishSplash]);

  // Three.js 3D Voxel Flux Capacitor scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let composer: EffectComposer | null = null;
    let frameId = 0;

    try {
      const width = container.clientWidth || window.innerWidth || 1280;
      const height = container.clientHeight || window.innerHeight || 720;

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x05070b, 300, 1000);

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
      camera.position.set(0, 0, 96);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      container.appendChild(renderer.domElement);

      // Studio lighting rig
      const hemiLight = new THREE.HemisphereLight(0x9bb8ff, 0x0c101b, 0.55);
      scene.add(hemiLight);

      const ambientLight = new THREE.AmbientLight(0x111624, 0.4);
      scene.add(ambientLight);

      const frontLight = new THREE.DirectionalLight(0xffffff, 1.15);
      setLightSpherical(frontLight, 35, 35, 72);
      scene.add(frontLight);

      const rearLight = new THREE.DirectionalLight(0xc2dcff, 0.72);
      setLightSpherical(rearLight, 215, 30, 72);
      scene.add(rearLight);

      const rimLight = new THREE.DirectionalLight(
        new THREE.Color(FIRE_PROFILE.heavyNode),
        0.9
      );
      setLightSpherical(rimLight, -105, -20, 65);
      scene.add(rimLight);

      const accentSpot = new THREE.SpotLight(0xffffff, 0.4, 220, Math.PI / 4, 0.55, 1.0);
      setLightSpherical(accentSpot, 10, 65, 85);
      accentSpot.target.position.set(0, 0, 0);
      scene.add(accentSpot);
      scene.add(accentSpot.target);

      const coreLight = new THREE.PointLight(
        new THREE.Color(FIRE_PROFILE.lightColor),
        3.2,
        65,
        2
      );
      coreLight.position.set(0, 0, 0);
      scene.add(coreLight);

      // Post-processing bloom composer
      const renderScene = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        1.3,
        0.5,
        0.52
      );
      composer = new EffectComposer(renderer);
      composer.addPass(renderScene);
      composer.addPass(bloomPass);

      // Voxel materials & dual glass domes
      const voxelBoxGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);

      const matWallOuter = new THREE.MeshStandardMaterial({
        color: 0x222836,
        metalness: 0.88,
        roughness: 0.38,
      });

      const matWallInner = new THREE.MeshStandardMaterial({
        color: 0x141822,
        metalness: 0.92,
        roughness: 0.25,
      });

      const matTerminal = new THREE.MeshStandardMaterial({
        color: new THREE.Color(FIRE_PROFILE.heavyNode),
        metalness: 0.65,
        roughness: 0.35,
        emissive: new THREE.Color(FIRE_PROFILE.terminalGlow),
        emissiveIntensity: 0.55,
      });

      const matGlassConduit = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(FIRE_PROFILE.conduitTint),
        transparent: true,
        opacity: 0.18,
        roughness: 0.05,
        metalness: 0.05,
        transmission: 0.9,
        ior: 1.45,
      });

      const matPlasma = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const matCore = new THREE.MeshBasicMaterial({ color: 0xffffff });

      const matGlassCover = new THREE.MeshPhysicalMaterial({
        color: 0xe0f7fa,
        transparent: true,
        opacity: 0.24,
        roughness: 0.05,
        metalness: 0.15,
        transmission: 0.93,
        ior: 1.52,
        reflectivity: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const glassDomeGroup = new THREE.Group();
      const glassDomeGeoFront = new THREE.SphereGeometry(22.8, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.38);
      glassDomeGeoFront.rotateX(Math.PI * 0.5);
      glassDomeGeoFront.translate(0, 0, 1.8);
      glassDomeGroup.add(new THREE.Mesh(glassDomeGeoFront, matGlassCover));

      const glassDomeGeoBack = new THREE.SphereGeometry(22.8, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.38);
      glassDomeGeoBack.rotateX(-Math.PI * 0.5);
      glassDomeGeoBack.translate(0, 0, -1.8);
      glassDomeGroup.add(new THREE.Mesh(glassDomeGeoBack, matGlassCover));

      // Procedural voxelation
      const wallOuterCoords: [number, number, number][] = [];
      const wallInnerCoords: [number, number, number][] = [];
      const conduitCoords: [number, number, number][] = [];
      const terminalCoords: [number, number, number][] = [];
      const coreCoords: [number, number, number][] = [];

      const R_OUTER = 25.5;
      const R_INNER = 22.8;
      const R_CHAMBER = 21.0;
      const Z_DEPTH = 3;

      for (let x = -28; x <= 28; x++) {
        for (let y = -28; y <= 28; y++) {
          const dist = Math.hypot(x, y);
          for (let z = -Z_DEPTH; z <= Z_DEPTH; z++) {
            if (dist >= R_INNER + 0.8 && dist <= R_OUTER) {
              wallOuterCoords.push([x, y, z]);
            } else if (dist >= R_CHAMBER && dist <= R_INNER) {
              wallInnerCoords.push([x, y, z]);
            }
          }
        }
      }

      const angles = [
        (210 * Math.PI) / 180,
        (330 * Math.PI) / 180,
        (90 * Math.PI) / 180,
      ];
      const R_LEG = 18.5;
      const plasmaPuffGroups: PlasmaVoxel[][] = [];

      angles.forEach((theta) => {
        const endX = Math.cos(theta) * R_LEG;
        const endY = Math.sin(theta) * R_LEG;

        for (let tx = -2; tx <= 2; tx++) {
          for (let ty = -2; ty <= 2; ty++) {
            for (let tz = -1; tz <= 1; tz++) {
              if (Math.hypot(tx, ty) <= 2.2) {
                terminalCoords.push([endX + tx, endY + ty, tz]);
              }
            }
          }
        }

        const steps = 22;
        const legPlasmaVoxels: PlasmaVoxel[] = [];
        for (let s = 1; s < steps; s++) {
          const factor = s / steps;
          const px = endX * factor;
          const py = endY * factor;
          for (let cz = -1; cz <= 1; cz++) {
            conduitCoords.push([px, py, cz]);
          }
          legPlasmaVoxels.push({ x: px, y: py, z: 0, factor });
        }
        plasmaPuffGroups.push(legPlasmaVoxels);
      });

      for (let cx = -2; cx <= 2; cx++) {
        for (let cy = -2; cy <= 2; cy++) {
          for (let cz = -1; cz <= 1; cz++) {
            if (Math.hypot(cx, cy) <= 2.0) {
              coreCoords.push([cx, cy, cz]);
            }
          }
        }
      }

      const fcGroup = new THREE.Group();
      fcGroup.add(glassDomeGroup);
      fcGroup.add(createInstancedMesh(voxelBoxGeo, matWallOuter, wallOuterCoords));
      fcGroup.add(createInstancedMesh(voxelBoxGeo, matWallInner, wallInnerCoords));
      fcGroup.add(createInstancedMesh(voxelBoxGeo, matTerminal, terminalCoords));
      fcGroup.add(createInstancedMesh(voxelBoxGeo, matGlassConduit, conduitCoords));
      fcGroup.add(createInstancedMesh(voxelBoxGeo, matCore, coreCoords));

      const totalPlasmaVoxels = plasmaPuffGroups.reduce((acc, g) => acc + g.length, 0);
      const plasmaInstanced = new THREE.InstancedMesh(voxelBoxGeo, matPlasma, totalPlasmaVoxels);
      plasmaInstanced.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(totalPlasmaVoxels * 3),
        3
      );
      fcGroup.add(plasmaInstanced);
      scene.add(fcGroup);

      // Color helpers
      const colorHeavyNode = new THREE.Color(FIRE_PROFILE.heavyNode);
      const colorCore = new THREE.Color(FIRE_PROFILE.primaryCore);
      const colorRadiant = new THREE.Color(FIRE_PROFILE.radiantFlow);
      const colorKinetic = new THREE.Color(FIRE_PROFILE.kineticPulse);
      const colorHot = new THREE.Color(FIRE_PROFILE.focalCore);

      const dummy = new THREE.Object3D();
      const tempVoxelColor = new THREE.Color();
      const baseArmColor = new THREE.Color();
      const surgeFlash = new THREE.Color();

      const rotateDurationSec = rotateDurationMs / 1000;
      const clock = new THREE.Clock();

      const animate = () => {
        frameId = window.requestAnimationFrame(animate);
        const time = clock.getElapsedTime();

        // 3-second dual-axis rotational animation followed by front-facing settling
        let spinMidFlare = 0.0;
        if (time < rotateDurationSec) {
          const progress = Math.min(1.0, time / rotateDurationSec);
          const ease =
            progress < 0.5
              ? 16 * Math.pow(progress, 5)
              : 1 - Math.pow(-2 * progress + 2, 5) / 2;

          fcGroup.rotation.y = TOTAL_SPIN_RAD * ease;
          fcGroup.rotation.x = TOTAL_SPIN_RAD * ease;
          spinMidFlare = Math.sin(progress * Math.PI) * 4.0;
        } else {
          fcGroup.rotation.set(0, 0, 0);
        }

        // Inward plasma surges
        let plasmaIdx = 0;
        const surgeSpeed = 1.6;
        plasmaPuffGroups.forEach((group) => {
          group.forEach((v) => {
            const u = 1.0 - v.factor;
            if (u < 0.35) {
              baseArmColor.lerpColors(colorHeavyNode, colorCore, u / 0.35);
            } else if (u < 0.7) {
              baseArmColor.lerpColors(colorCore, colorRadiant, (u - 0.35) / 0.35);
            } else {
              baseArmColor.lerpColors(colorRadiant, colorKinetic, (u - 0.7) / 0.3);
            }

            const travelPhase = (time * surgeSpeed + v.factor * 1.5) % 1.0;
            const distToPulse = Math.abs(v.factor - (1.0 - travelPhase));
            const pulseShape = Math.max(0.0, Math.exp(-Math.pow(distToPulse * 5.5, 2)));
            const surgeBrilliance = 0.4 + u * 0.6;
            const surgeEnergy = pulseShape * surgeBrilliance;

            dummy.position.set(v.x, v.y, v.z);
            dummy.scale.setScalar(0.7 + surgeEnergy * 0.5);
            dummy.updateMatrix();
            plasmaInstanced.setMatrixAt(plasmaIdx, dummy.matrix);

            tempVoxelColor.copy(baseArmColor);
            if (surgeEnergy > 0.06) {
              if (u > 0.55) {
                surgeFlash.lerpColors(colorKinetic, colorHot, (u - 0.55) / 0.45);
              } else {
                surgeFlash.lerpColors(colorCore, colorRadiant, u / 0.55);
              }
              tempVoxelColor.lerp(surgeFlash, Math.min(1.0, (surgeEnergy - 0.06) * 1.55));
            }

            plasmaInstanced.setColorAt(plasmaIdx, tempVoxelColor);
            plasmaIdx++;
          });
        });

        plasmaInstanced.instanceMatrix.needsUpdate = true;
        if (plasmaInstanced.instanceColor) {
          plasmaInstanced.instanceColor.needsUpdate = true;
        }

        const corePulse = 0.88 + 0.22 * Math.sin(time * 6.5);
        coreLight.intensity = 2.4 + corePulse * 2.2 + spinMidFlare;

        composer?.render();
      };

      animate();

      const handleResize = () => {
        if (!container || !renderer || !composer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        window.cancelAnimationFrame(frameId);
        voxelBoxGeo.dispose();
        glassDomeGeoFront.dispose();
        glassDomeGeoBack.dispose();
        matWallOuter.dispose();
        matWallInner.dispose();
        matTerminal.dispose();
        matGlassConduit.dispose();
        matPlasma.dispose();
        matCore.dispose();
        matGlassCover.dispose();
        composer?.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      // Fallback for environments without WebGL (e.g., headless tests)
      setWebglUnavailable(true);
      return undefined;
    }
  }, [rotateDurationMs]);

  return (
    <div
      className={`${styles.overlay} ${phase === 'fading' ? styles.overlayFading : ''}`}
      data-testid="flux-capacitor-splash"
      data-phase={phase}
      role="status"
      aria-label="vtrFlux Loading Screen"
    >
      <div className={styles.hudHeader}>
        <div className={styles.hudTitle}>
          <span className={styles.vtrPrefix}>vtr</span>
          <span className={styles.fluxSuffix}>Flux</span>
        </div>
      </div>

      <div ref={containerRef} className={styles.canvasContainer} />

      {webglUnavailable && (
        <div className={styles.fallbackCenter} aria-hidden="true">
          <div className={styles.fallbackEmblem} />
        </div>
      )}

      <div className={styles.bottomBar}>
        <span className={`${styles.statusText} ${phase !== 'spinning' ? styles.statusSettled : ''}`}>
          {phase === 'spinning'
            ? 'Initializing Flux Capacitor...'
            : 'Core Stabilized • Ready for Authentication'}
        </span>
        <button
          type="button"
          className={styles.skipBtn}
          onClick={handleSkip}
        >
          Skip Intro &rarr;
        </button>
      </div>
    </div>
  );
}
