"use client";

import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import CardboardBox from "./CardboardBox";
import GoldenNumbers from "./GoldenNumbers";
import { AmbientParticles, Fireworks, RisingGlowParticles } from "./Particles";
import { lerp, stage, type ProgressRef } from "@/lib/animation";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Scroll-driven cinematic camera. Interpolates between keyframed positions
 * (initial 3/4 view → flap close-up → reveal pull-back → finale) and pulls
 * back on narrow screens so the box always fits.
 */
function CameraRig({ progressRef }: { progressRef: ProgressRef }) {
  const target = useRef(V(0, 1.25, 0));

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const camera = state.camera;

    const aspect = state.size.width / Math.max(1, state.size.height);
    const distFactor = aspect < 0.75 ? 1.65 : aspect < 1.05 ? 1.22 : 1;

    const pos = V(3.6, 2.75, 6.9);
    const tgt = V(0, 1.85, 0);

    const sUp = stage(p, 0.38, 0.52);
    pos.lerp(V(2.4, 3.6, 5.0), sUp);
    tgt.lerp(V(0, 1.95, 0), sUp);

    const sReveal = stage(p, 0.66, 0.84);
    pos.lerp(V(1.2, 2.7, 7.2), sReveal);
    tgt.lerp(V(0, 1.85, 0), sReveal);

    const sFinal = stage(p, 0.86, 1);
    pos.lerp(V(0.35, 2.7, 7.9), sFinal);
    tgt.lerp(V(0, 2.3, 0), sFinal);

    // whisper of idle drift so the scene never feels frozen
    pos.x += Math.sin(t * 0.3) * 0.06;
    pos.y += Math.sin(t * 0.22) * 0.04;

    camera.position.set(pos.x, pos.y, pos.z * distFactor);
    target.current.lerp(tgt, 0.18);
    camera.lookAt(target.current);
  });

  return null;
}

/** Warm radial glow on a backdrop plane (canvas sprite texture). */
function BackdropGlow() {
  const texture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,196,92,0.85)");
    g.addColorStop(0.35, "rgba(230,160,60,0.32)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <mesh position={[0, 3.2, -7.5]}>
      <planeGeometry args={[19, 11]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0.34}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}

function StageFloor() {
  // almost-black matte floor; fades into the backdrop, only catches shadows
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
      <circleGeometry args={[30, 64]} />
      <meshStandardMaterial color="#050403" roughness={1} metalness={0} />
    </mesh>
  );
}

/** Celebration spotlight that strengthens in the finale. */
function FinaleLight({ progressRef }: { progressRef: ProgressRef }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    if (!light.current) return;
    const s = stage(progressRef.current, 0.84, 1);
    light.current.intensity = s * 26 + Math.sin(state.clock.elapsedTime * 1.7) * s * 4;
  });
  return <pointLight ref={light} position={[0, 4.4, 2.5]} color="#ffd97a" intensity={0} distance={18} decay={1.8} />;
}

interface SceneProps {
  progressRef: ProgressRef;
}

export default function Scene({ progressRef }: SceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [3.6, 2.1, 6.9], fov: 42, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <fog attach="fog" args={["#050505", 13, 27]} />
        <CameraRig progressRef={progressRef} />

        {/* lighting */}
        <ambientLight intensity={0.32} color="#ffe9c0" />
        <directionalLight
          castShadow
          position={[6, 10, 5]}
          intensity={2.4}
          color="#ffe3b3"
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={8}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-6, 4, -6]} intensity={0.4} color="#ffe7c4" />
        <pointLight position={[0, 2.5, 6.5]} intensity={16} color="#ffdf9e" distance={22} decay={1.8} />
        <FinaleLight progressRef={progressRef} />

        {/* studio reflections for the metallic numbers — generated locally, no HDR download */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 0]}>
            <Lightformer form="circle" intensity={6} position={[0, 5, -9]} scale={2} color="#ffd97a" />
            <Lightformer form="rect" intensity={4} position={[-5, 1, -1]} scale={[3, 1.5]} color="#fff3d6" />
            <Lightformer form="rect" intensity={4} position={[5, -1, -1]} scale={[3, 1.5]} color="#ffb347" />
            <Lightformer form="rect" intensity={2} position={[0, 1, 6]} scale={[6, 2]} color="#ffffff" />
          </group>
        </Environment>

        <BackdropGlow />
        <StageFloor />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.65} scale={14} blur={2.4} far={4} resolution={512} color="#000000" />

        <CardboardBox progressRef={progressRef}>
          <RisingGlowParticles progressRef={progressRef} />
        </CardboardBox>

        <GoldenNumbers progressRef={progressRef} />
        <AmbientParticles progressRef={progressRef} />
        <Fireworks progressRef={progressRef} />
      </Suspense>
    </Canvas>
  );
}
