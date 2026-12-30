"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { clamp01, mulberry32, stage, type ProgressRef } from "@/lib/animation";

/** Soft round sprite so points render as glowing dots, not squares. */
function makeDotTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/** Soft golden dust drifting through the whole scene. */
export function AmbientParticles({ progressRef }: { progressRef: ProgressRef }) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.PointsMaterial>(null);

  const dot = useMemo(makeDotTexture, []);
  const positions = useMemo(() => {
    const rand = mulberry32(2027);
    const count = 380;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 15;
      arr[i * 3 + 1] = rand() * 6 - 0.4;
      arr[i * 3 + 2] = (rand() - 0.5) * 10 - 1;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!points.current || !material.current) return;
    const t = state.clock.elapsedTime;
    points.current.rotation.y = t * 0.018;
    points.current.position.y = Math.sin(t * 0.16) * 0.12;
    material.current.opacity = 0.5 + stage(progressRef.current, 0.84, 1) * 0.35;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={material}
        map={dot}
        color="#ffd97a"
        size={0.07}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Sparks that rise out of the open box (stage 4+).
 * Rendered as a child of the animated box group, so local coords.
 */
export function RisingGlowParticles({ progressRef }: { progressRef: ProgressRef }) {
  const material = useRef<THREE.PointsMaterial>(null);
  const geometry = useRef<THREE.BufferGeometry>(null);

  const dot = useMemo(makeDotTexture, []);
  const { positions, seeds } = useMemo(() => {
    const rand = mulberry32(99);
    const count = 110;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3); // baseX, baseZ, phase
    for (let i = 0; i < count; i++) {
      seeds[i * 3] = (rand() - 0.5) * 2.6;
      seeds[i * 3 + 1] = (rand() - 0.5) * 1.8;
      seeds[i * 3 + 2] = rand();
    }
    return { positions, seeds };
  }, []);

  useFrame((state) => {
    if (!material.current || !geometry.current) return;
    const t = state.clock.elapsedTime;
    const glow = stage(progressRef.current, 0.54, 0.72);
    material.current.opacity = glow * 0.95;
    if (glow <= 0.001) return;

    const attr = geometry.current.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const count = seeds.length / 3;
    for (let i = 0; i < count; i++) {
      const u = (t * 0.22 + seeds[i * 3 + 2]) % 1;
      arr[i * 3] = seeds[i * 3] * (1 - u * 0.25) + Math.sin(t * 1.4 + seeds[i * 3 + 2] * 20) * 0.07;
      arr[i * 3 + 1] = 0.3 + u * 3.1;
      arr[i * 3 + 2] = seeds[i * 3 + 1] * (1 - u * 0.25);
    }
    attr.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={material}
        map={dot}
        color="#ffcf6e"
        size={0.09}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

interface BurstDef {
  position: [number, number, number];
  delay: number;
  color: string;
  seed: number;
}

function FireworkBurst({ def, progressRef }: { def: BurstDef; progressRef: ProgressRef }) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const geometry = useRef<THREE.BufferGeometry>(null);

  const dot = useMemo(makeDotTexture, []);
  const { positions, dirs, speeds } = useMemo(() => {
    const rand = mulberry32(def.seed);
    const count = 140;
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // uniform-ish direction on a sphere
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      dirs[i * 3] = Math.cos(phi) * r;
      dirs[i * 3 + 1] = u;
      dirs[i * 3 + 2] = Math.sin(phi) * r;
      speeds[i] = 0.9 + rand() * 0.9;
    }
    return { positions, dirs, speeds };
  }, [def.seed]);

  useFrame((state) => {
    if (!group.current || !material.current || !geometry.current) return;
    const strength = stage(progressRef.current, 0.86, 0.96);
    group.current.visible = strength > 0.02;
    if (!group.current.visible) return;

    const t = state.clock.elapsedTime;
    const cycle = (t * 0.42 + def.delay) % 1;
    const fadeIn = clamp01(cycle / 0.06);
    material.current.opacity = strength * fadeIn * Math.max(0, 1 - cycle) * 1.4;

    const attr = geometry.current.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const count = speeds.length;
    const dist = cycle * 2.4;
    for (let i = 0; i < count; i++) {
      const d = dist * speeds[i];
      arr[i * 3] = dirs[i * 3] * d;
      arr[i * 3 + 1] = dirs[i * 3 + 1] * d - cycle * cycle * 1.1;
      arr[i * 3 + 2] = dirs[i * 3 + 2] * d;
    }
    attr.needsUpdate = true;
  });

  return (
    <group ref={group} position={def.position}>
      <points frustumCulled={false}>
        <bufferGeometry ref={geometry}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={material}
          map={dot}
          color={def.color}
          size={0.1}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

/** Looping golden firework bursts for the finale (stage 6). */
export function Fireworks({ progressRef }: { progressRef: ProgressRef }) {
  const bursts: BurstDef[] = [
    { position: [-3.4, 4.6, -2.2], delay: 0, color: "#ffd97a", seed: 5 },
    { position: [3.6, 5.0, -1.8], delay: 0.3, color: "#ffb347", seed: 17 },
    { position: [0.2, 5.8, -3.2], delay: 0.55, color: "#fff1b8", seed: 29 },
    { position: [-2.0, 3.9, -3.4], delay: 0.75, color: "#f5c542", seed: 43 },
    { position: [2.4, 4.1, -2.8], delay: 0.9, color: "#ffe9a3", seed: 61 },
  ];
  return (
    <>
      {bursts.map((b, i) => (
        <FireworkBurst key={i} def={b} progressRef={progressRef} />
      ))}
    </>
  );
}
