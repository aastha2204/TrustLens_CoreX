import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

const MODE_PALETTE = {
  auto: { primary: "#14B8A6", accent: "#22D3EE", core: "#0F172A" },
  message: { primary: "#0EA5E9", accent: "#5EEAD4", core: "#0B1628" },
  url: { primary: "#2563EB", accent: "#22D3EE", core: "#071426" },
  image: { primary: "#14B8A6", accent: "#A78BFA", core: "#0F172A" },
  document: { primary: "#0F766E", accent: "#67E8F9", core: "#0B1628" },
  claim: { primary: "#D97706", accent: "#22D3EE", core: "#181410" },
  voice: { primary: "#06B6D4", accent: "#2DD4BF", core: "#05131E" },
};

function ModeGeometry({ mode }) {
  const outerRef = useRef();
  const midRef = useRef();
  const coreRef = useRef();
  const palette = MODE_PALETTE[mode] || MODE_PALETTE.auto;

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 0.45;
      outerRef.current.rotation.x = Math.sin(t * 0.7) * 0.25;
    }
    if (midRef.current) {
      midRef.current.rotation.z -= delta * 0.65;
      midRef.current.rotation.y += delta * 0.22;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.55;
      coreRef.current.rotation.x += delta * 0.3;
      const pulse = mode === "voice" ? 1 + Math.sin(t * 4.2) * 0.1 : 1 + Math.sin(t * 2) * 0.04;
      coreRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      {/* Outer holographic scan ring */}
      <group ref={outerRef}>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[1.05, 0.025, 16, 64]} />
          <meshStandardMaterial color={palette.accent} emissive={palette.accent} emissiveIntensity={0.6} roughness={0.2} metalness={0.8} />
        </mesh>
        <mesh position={[1.05, 0, 0]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" emissive={palette.accent} emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Middle tilted ring */}
      <group ref={midRef}>
        <mesh rotation={[0.9, 0.4, 0]}>
          <torusGeometry args={[0.8, 0.018, 12, 48]} />
          <meshStandardMaterial color={palette.primary} emissive={palette.primary} emissiveIntensity={0.45} transparent opacity={0.85} />
        </mesh>
      </group>

      {/* Mode-adaptive dimensional centerpiece */}
      <group ref={coreRef}>
        {mode === "url" ? (
          <mesh>
            <sphereGeometry args={[0.46, 18, 14]} />
            <meshStandardMaterial color={palette.primary} emissive={palette.accent} emissiveIntensity={0.35} wireframe />
          </mesh>
        ) : mode === "message" ? (
          <mesh>
            <boxGeometry args={[0.72, 0.5, 0.16]} />
            <meshStandardMaterial color={palette.core} emissive={palette.primary} emissiveIntensity={0.3} roughness={0.25} metalness={0.7} />
          </mesh>
        ) : mode === "document" ? (
          <group>
            <mesh position={[0, 0.08, -0.1]}>
              <boxGeometry args={[0.56, 0.72, 0.04]} />
              <meshStandardMaterial color={palette.primary} opacity={0.65} transparent roughness={0.3} />
            </mesh>
            <mesh position={[0.06, 0, 0.06]}>
              <boxGeometry args={[0.56, 0.72, 0.05]} />
              <meshStandardMaterial color={palette.core} emissive={palette.accent} emissiveIntensity={0.25} metalness={0.65} roughness={0.25} />
            </mesh>
          </group>
        ) : mode === "image" ? (
          <mesh>
            <torusKnotGeometry args={[0.3, 0.08, 64, 12]} />
            <meshStandardMaterial color={palette.accent} emissive={palette.primary} emissiveIntensity={0.4} metalness={0.7} roughness={0.2} />
          </mesh>
        ) : mode === "claim" ? (
          <mesh>
            <octahedronGeometry args={[0.48, 0]} />
            <meshStandardMaterial color={palette.primary} emissive={palette.primary} emissiveIntensity={0.42} metalness={0.6} roughness={0.25} />
          </mesh>
        ) : mode === "voice" ? (
          <group>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.065, 16, 48]} />
              <meshStandardMaterial color={palette.accent} emissive={palette.accent} emissiveIntensity={0.65} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.2, 24, 24]} />
              <meshStandardMaterial color="#FFFFFF" emissive={palette.primary} emissiveIntensity={1.0} />
            </mesh>
          </group>
        ) : (
          <mesh>
            <icosahedronGeometry args={[0.46, 0]} />
            <meshStandardMaterial color={palette.core} emissive={palette.primary} emissiveIntensity={0.42} metalness={0.78} roughness={0.22} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Compact 3D mode-adaptive scanner orb for New Investigation and Analysis Progress.
 */
export function ScannerOrb3D({ mode = "auto", className = "h-28 w-28" }) {
  const reduced = usePrefersReducedMotion();
  return (
    <ThreeStage
      camera={[0, 0.15, 3.1]}
      fov={42}
      reducedMotion={reduced}
      className={className}
      fallback={
        <div className={`${className} rounded-full border-2 border-teal-400/50 bg-[#07151D] flex items-center justify-center`}>
          <div className="h-8 w-8 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin" />
        </div>
      }
    >
      <pointLight position={[2.2, 2.2, 2.5]} intensity={1.8} color="#5EEAD4" />
      <ModeGeometry mode={mode} />
    </ThreeStage>
  );
}

export default ScannerOrb3D;
