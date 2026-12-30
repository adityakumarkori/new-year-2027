"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { clamp01, easeInOut, lerp, mulberry32, stage, smooth, type ProgressRef } from "@/lib/animation";

/**
 * Procedurally modelled kraft shipping box: four walls, a floor and four
 * independently pivoting top flaps, all with generated cardboard textures.
 * Dimensions (metres-ish): W 3.2 × D 2.4 × H 2.0, wall thickness 0.07.
 */
export const BOX = { W: 3.2, D: 2.4, H: 2.0, T: 0.07 };

function paintKraft(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rand = mulberry32(seed);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#b58554");
  grad.addColorStop(0.5, "#a2753f");
  grad.addColorStop(1, "#96683a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // paper fibres / speckle
  for (let i = 0; i < 9000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 2 + rand() * 9;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(70,45,20,0.10)" : "rgba(232,196,140,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 2);
    ctx.stroke();
  }
  // faint vertical corrugation shading
  for (let x = 0; x < w; x += 7) {
    ctx.fillStyle = (x / 7) % 2 === 0 ? "rgba(60,38,16,0.045)" : "rgba(240,210,160,0.04)";
    ctx.fillRect(x, 0, 7, h);
  }
  // edge wear + vignette
  const edge = ctx.createLinearGradient(0, 0, 0, h);
  edge.addColorStop(0, "rgba(255,225,170,0.14)");
  edge.addColorStop(0.08, "rgba(0,0,0,0)");
  edge.addColorStop(0.92, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(40,24,8,0.35)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas: HTMLCanvasElement, repeat = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function drawUpArrows(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.fillStyle = "rgba(56,36,16,0.8)";
  for (const dx of [0, s * 0.55]) {
    ctx.beginPath();
    ctx.moveTo(x + dx + s * 0.22, y + s); // shaft
    ctx.lineTo(x + dx + s * 0.22, y + s * 0.42);
    ctx.lineTo(x + dx, y + s * 0.42);
    ctx.lineTo(x + dx + s * 0.22, y);
    ctx.lineTo(x + dx + s * 0.44, y + s * 0.42);
    ctx.lineTo(x + dx + s * 0.22, y + s * 0.42);
    ctx.lineTo(x + dx + s * 0.22, y + s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Outer wall texture with handling print. */
function createSideTexture(main: string, sub: string, stampText: string, seed: number) {
  const w = 1024;
  const h = 640;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  paintKraft(ctx, w, h, seed);

  const ink = "rgba(52,33,14,0.82)";
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;

  ctx.font = "800 58px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(main, 64, 140);
  ctx.font = "700 30px Arial, sans-serif";
  ctx.fillText(sub, 66, 192);

  // underline flourish
  ctx.fillRect(66, 214, 430, 5);

  drawUpArrows(ctx, 836, 76, 92);
  ctx.font = "700 25px Arial, sans-serif";
  ctx.fillText("THIS SIDE UP", 764, 218);

  // rotated delivery stamp
  ctx.save();
  ctx.translate(300, 460);
  ctx.rotate(-0.07);
  ctx.lineWidth = 7;
  ctx.strokeRect(-190, -62, 380, 124);
  ctx.font = "800 64px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(stampText, 0, 22);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.font = "700 27px Arial, sans-serif";
  ctx.fillText("NEW YEAR - HANDLE WITH CARE", 64, 584);

  // small printed squares (handling icons row)
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.strokeRect(800 + i * 56, 520, 40, 40);
  }
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText("2027", 806, 550);

  return toTexture(canvas);
}

function createPlainTexture(seed: number) {
  const canvas = makeCanvas(1024, 640);
  const ctx = canvas.getContext("2d")!;
  paintKraft(ctx, 1024, 640, seed);
  return toTexture(canvas);
}

/** Corrugated fluting visible on cut edges / flap thickness: vertical flute stripes. */
function createEdgeTexture() {
  const w = 512;
  const h = 64;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#a87c48";
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 14) {
    ctx.fillStyle = "rgba(84,55,24,0.26)";
    ctx.fillRect(x, 0, 6, h);
    ctx.fillStyle = "rgba(240,214,165,0.22)";
    ctx.fillRect(x + 7, 0, 3, h);
  }
  ctx.fillStyle = "rgba(255,230,180,0.18)";
  ctx.fillRect(0, 0, w, 5);
  ctx.fillStyle = "rgba(60,38,14,0.28)";
  ctx.fillRect(0, h - 6, w, 6);
  return toTexture(canvas, true);
}

/** White shipping label stuck on the front flap. */
function createLabelTexture() {
  const w = 512;
  const h = 300;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#efe6cf";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(60,40,18,0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#33240f";
  ctx.font = "800 34px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SPECIAL DELIVERY", 34, 62);
  ctx.font = "700 27px Arial, sans-serif";
  ctx.fillText("TO:   2027", 34, 118);
  ctx.fillText("FROM: THE OLD YEAR", 34, 162);
  ctx.font = "400 22px Arial, sans-serif";
  ctx.fillStyle = "rgba(51,36,15,0.75)";
  ctx.fillText("HANDLE WITH CARE - OPEN WITH JOY", 34, 202);

  // barcode
  const rand = mulberry32(77);
  let x = 34;
  ctx.fillStyle = "#221806";
  while (x < 330) {
    const bw = 2 + rand() * 7;
    ctx.fillRect(x, 226, bw, 46);
    x += bw + 2 + rand() * 5;
  }
  ctx.font = "700 30px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("2027", w - 34, 262);
  return toTexture(canvas);
}

interface CardboardBoxProps {
  progressRef: ProgressRef;
  children?: ReactNode;
}

export default function CardboardBox({ progressRef, children }: CardboardBoxProps) {
  const { W, D, H, T } = BOX;
  const group = useRef<THREE.Group>(null);
  const frontPivot = useRef<THREE.Group>(null);
  const backPivot = useRef<THREE.Group>(null);
  const leftPivot = useRef<THREE.Group>(null);
  const rightPivot = useRef<THREE.Group>(null);
  const innerLight = useRef<THREE.PointLight>(null);
  const glowDisc = useRef<THREE.MeshBasicMaterial>(null);

  const mats = useMemo(() => {
    const side = (main: string, sub: string, stamp: string, seed: number) =>
      new THREE.MeshStandardMaterial({
        map: createSideTexture(main, sub, stamp, seed),
        roughness: 0.94,
        metalness: 0,
      });
    const plain = new THREE.MeshStandardMaterial({
      map: createPlainTexture(41),
      roughness: 0.96,
      metalness: 0,
    });
    const inner = new THREE.MeshStandardMaterial({
      map: createPlainTexture(97),
      roughness: 0.98,
      metalness: 0,
      color: new THREE.Color(0xf3e2c2),
    });
    const edge = new THREE.MeshStandardMaterial({
      map: createEdgeTexture(),
      roughness: 0.95,
      metalness: 0,
    });
    // BoxGeometry material order: [+x, -x, +y, -y, +z, -z]
    const majorFlap = [edge, edge, plain, inner, edge, edge];
    const minorFlap = [edge, edge, inner, inner, edge, edge];
    const tape = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xc9a564),
      roughness: 0.38,
      metalness: 0.05,
      transparent: true,
      opacity: 0.55,
    });
    const label = new THREE.MeshStandardMaterial({
      map: createLabelTexture(),
      roughness: 0.85,
      metalness: 0,
    });
    const floor = new THREE.MeshStandardMaterial({
      map: createPlainTexture(13),
      roughness: 0.98,
      metalness: 0,
      color: new THREE.Color(0xe8d3ae),
    });
    return {
      front: side("FRAGILE", "HANDLE WITH CARE", "2027", 11),
      back: side("SPECIAL DELIVERY", "OPEN WITH JOY", "NEW YEAR", 23),
      left: side("KEEP DRY", "THIS SIDE UP", "2027", 37),
      right: side("FRAGILE", "HANDLE WITH CARE", "MMXXVII", 53),
      plain,
      inner,
      edge,
      majorFlap,
      minorFlap,
      tape,
      label,
      floor,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      const disposeMat = (m: THREE.Material) => {
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      };
      Object.values(mats).forEach((m) => {
        if (Array.isArray(m)) m.forEach(disposeMat);
        else disposeMat(m);
      });
    };
  }, [mats]);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    if (!group.current) return;

    // Stage 2 — full 360° rotation
    const rotate = stage(p, 0.14, 0.36, easeInOut);
    // Stage 3 — lift towards camera focus
    const lift = stage(p, 0.38, 0.52);
    // Stage 5 — settle back as the numbers rise
    const settle = stage(p, 0.66, 0.84);
    const celebration = stage(p, 0.84, 1);

    group.current.rotation.y =
      rotate * Math.PI * 2 + Math.sin(t * 0.5) * 0.012 * celebration;
    group.current.position.y = lerp(0, 0.55, lift) - lerp(0, 0.28, settle);
    const s = lerp(1, 0.985, lift);
    group.current.scale.setScalar(s);

    // Stage 4 — flaps open on their own pivots, slightly staggered, with a
    // brief overshoot that settles (sin bump vanishes at u=1, so it reverses cleanly).
    const openAngle = (u: number, target: number) => {
      const e = smooth(u);
      return target * e + Math.sin(clamp01(u) * Math.PI) * 0.09 * e;
    };
    if (frontPivot.current)
      frontPivot.current.rotation.x = openAngle((p - 0.52) / 0.14, 3.4);
    if (backPivot.current)
      backPivot.current.rotation.x = -openAngle((p - 0.535) / 0.14, 3.32);
    if (leftPivot.current)
      leftPivot.current.rotation.z = openAngle((p - 0.555) / 0.135, 3.22);
    if (rightPivot.current)
      rightPivot.current.rotation.z = -openAngle((p - 0.57) / 0.135, 3.18);

    // Warm light spilling from inside
    const glow = stage(p, 0.54, 0.72);
    if (innerLight.current)
      innerLight.current.intensity = glow * (26 + Math.sin(t * 6.3) * 2.2 * glow);
    if (glowDisc.current) glowDisc.current.opacity = glow * 0.8;
  });

  const minorDepth = D - 0.3;

  return (
    <group ref={group}>
      {/* ---- four vertical walls ---- */}
      <mesh position={[0, H / 2, D / 2 - T / 2]} material={mats.front} castShadow receiveShadow>
        <boxGeometry args={[W, H, T]} />
      </mesh>
      <mesh position={[0, H / 2, -D / 2 + T / 2]} material={mats.back} castShadow receiveShadow>
        <boxGeometry args={[W, H, T]} />
      </mesh>
      <mesh position={[-W / 2 + T / 2, H / 2, 0]} material={mats.left} castShadow receiveShadow>
        <boxGeometry args={[T, H, D - 2 * T]} />
      </mesh>
      <mesh position={[W / 2 - T / 2, H / 2, 0]} material={mats.right} castShadow receiveShadow>
        <boxGeometry args={[T, H, D - 2 * T]} />
      </mesh>

      {/* ---- floor ---- */}
      <mesh position={[0, T / 2, 0]} material={mats.floor} receiveShadow>
        <boxGeometry args={[W - 2 * T, T, D - 2 * T]} />
      </mesh>

      {/* ---- glow pool inside ---- */}
      <mesh position={[0, T + 0.02, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1.05, 48]} />
        <meshBasicMaterial
          ref={glowDisc}
          color="#ffbe55"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <pointLight ref={innerLight} position={[0, H - 0.25, 0]} color="#ffb347" intensity={0} distance={10} decay={1.7} />

      {/* ---- front flap (major, pivot on front top edge) ---- */}
      <group ref={frontPivot} position={[0, H, D / 2]}>
        <mesh position={[0, 0, -D / 4]} material={mats.majorFlap} castShadow receiveShadow>
          <boxGeometry args={[W, T, D / 2]} />
        </mesh>
        {/* tape half along the centre seam */}
        <mesh position={[0, T / 2 + 0.004, -(D / 2 - 0.09)]} material={mats.tape}>
          <boxGeometry args={[W * 0.99, 0.006, 0.18]} />
        </mesh>
        {/* shipping label */}
        <mesh position={[0.62, T / 2 + 0.006, -0.52]} rotation-x={-Math.PI / 2} material={mats.label}>
          <planeGeometry args={[1.15, 0.68]} />
        </mesh>
      </group>

      {/* ---- back flap (major) ---- */}
      <group ref={backPivot} position={[0, H, -D / 2]}>
        <mesh position={[0, 0, D / 4]} material={mats.majorFlap} castShadow receiveShadow>
          <boxGeometry args={[W, T, D / 2]} />
        </mesh>
        <mesh position={[0, T / 2 + 0.004, D / 2 - 0.09]} material={mats.tape}>
          <boxGeometry args={[W * 0.99, 0.006, 0.18]} />
        </mesh>
      </group>

      {/* ---- left flap (minor, sits just under the majors when closed) ---- */}
      <group ref={leftPivot} position={[-W / 2, H - T - 0.012, 0]}>
        <mesh position={[W / 4, 0, 0]} material={mats.minorFlap} castShadow receiveShadow>
          <boxGeometry args={[W / 2, T, minorDepth]} />
        </mesh>
      </group>

      {/* ---- right flap (minor) ---- */}
      <group ref={rightPivot} position={[W / 2, H - T - 0.012, 0]}>
        <mesh position={[-W / 4, 0, 0]} material={mats.minorFlap} castShadow receiveShadow>
          <boxGeometry args={[W / 2, T, minorDepth]} />
        </mesh>
      </group>

      {children}
    </group>
  );
}
