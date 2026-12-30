"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Center, Text3D } from "@react-three/drei";
import { easeInOut, lerp, stage, type ProgressRef } from "@/lib/animation";
import { BOX } from "./CardboardBox";

interface GoldenNumbersProps {
  progressRef: ProgressRef;
}

/**
 * Extruded metallic-gold "2027" that rises out of the opened box during
 * stage 5 and floats gently through the celebration.
 */
export default function GoldenNumbers({ progressRef }: GoldenNumbersProps) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    if (!group.current) return;

    const rise = stage(p, 0.66, 0.84, easeInOut);
    const celebration = stage(p, 0.84, 1);
    // box lifts then settles; numbers live in world space above the rim
    const boxTop = BOX.H + lerp(0, 0.55, stage(p, 0.38, 0.52)) - lerp(0, 0.28, stage(p, 0.66, 0.84));

    group.current.position.y =
      lerp(BOX.H * 0.52, boxTop + 0.62, rise) + Math.sin(t * 0.9) * 0.05 * celebration;
    group.current.rotation.x = lerp(0.1, -0.05, rise);
    group.current.rotation.y = Math.sin(t * 0.45) * 0.055 * celebration;
    group.current.scale.setScalar(lerp(0.94, 1, rise));
    group.current.visible = rise > 0.001;

    if (material.current) {
      material.current.emissiveIntensity =
        0.1 + celebration * (0.22 + Math.sin(t * 1.8) * 0.05);
    }
  });

  return (
    <group ref={group} position={[0, BOX.H * 0.52, 0]}>
      <Center>
        <Text3D
          font="/fonts/helvetiker_bold.typeface.json"
          size={0.9}
          height={0.34}
          bevelEnabled
          bevelThickness={0.035}
          bevelSize={0.02}
          bevelSegments={4}
          curveSegments={10}
          castShadow
        >
          2027
          <meshPhysicalMaterial
            ref={material}
            color={new THREE.Color("#e9bc4f")}
            metalness={1}
            roughness={0.2}
            clearcoat={0.6}
            clearcoatRoughness={0.25}
            envMapIntensity={1.6}
            emissive={new THREE.Color("#8a5f10")}
            emissiveIntensity={0.1}
          />
        </Text3D>
      </Center>
    </group>
  );
}
