import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

const TONE = {
  low: { primary: "#10B981", ring: "#5EEAD4", core: "#064E3B" },
  moderate: { primary: "#F59E0B", ring: "#FCD34D", core: "#451A03" },
  high: { primary: "#EF4444", ring: "#FCA5A5", core: "#450A0A" },
  critical: { primary: "#F43F5E", ring: "#FDA4AF", core: "#4C0519" },
  unknown: { primary: "#64748B", ring: "#94A3B8", core: "#0F172A" },
};

function SealMesh({ riskLevel }) {
  const sealRef = useRef();
  const ringRef = useRef();
  const haloRef = useRef();
  const c = TONE[riskLevel] || TONE.unknown;

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (sealRef.current) {
      sealRef.current.rotation.y = Math.sin(t * 0.85) * 0.42;
      sealRef.current.rotation.x = Math.cos(t * 0.65) * 0.14;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.55;
    }
    if (haloRef.current) {
      haloRef.current.rotation.z -= delta * 0.32;
      haloRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.6) * 0.12;
    }
  });

  return (
    <group>
      {/* Orbital outer ring */}
      <mesh ref={haloRef}>
        <torusGeometry args={[1.08, 0.02, 16, 64]} />
        <meshStandardMaterial color={c.ring} emissive={c.ring} emissiveIntensity={0.65} transparent opacity={0.85} />
      </mesh>

      {/* Main layered octagonal trust medallion */}
      <group ref={sealRef}>
        <mesh rotation={[Math.PI / 2, Math.PI / 8, 0]}>
          <cylinderGeometry args={[0.78, 0.78, 0.16, 8]} />
          <meshStandardMaterial color={c.core} metalness={0.78} roughness={0.22} />
        </mesh>
        <mesh rotation={[Math.PI / 2, Math.PI / 8, 0]} position={[0, 0, 0.04]}>
          <cylinderGeometry args={[0.62, 0.62, 0.16, 8]} />
          <meshStandardMaterial color={c.primary} emissive={c.primary} emissiveIntensity={0.4} metalness={0.65} roughness={0.28} />
        </mesh>
        <mesh ref={ringRef} position={[0, 0, 0.13]}>
          <torusGeometry args={[0.42, 0.032, 16, 32]} />
          <meshStandardMaterial color="#FFFFFF" emissive={c.ring} emissiveIntensity={0.75} metalness={0.85} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.14]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#FFFFFF" emissive={c.primary} emissiveIntensity={0.9} metalness={0.9} roughness={0.12} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Dimensional 3D verdict medallion for Investigation Reports and Trust Receipts.
 */
export function VerdictSeal3D({ riskLevel = "unknown", className = "h-24 w-24" }) {
  const reduced = usePrefersReducedMotion();
  const c = TONE[riskLevel] || TONE.unknown;

  return (
    <ThreeStage
      camera={[0, 0.1, 2.95]}
      fov={42}
      reducedMotion={reduced}
      className={className}
      fallback={
        <div
          className={`${className} rounded-full border-2 flex items-center justify-center`}
          style={{ borderColor: c.primary, backgroundColor: `${c.primary}1a` }}
        >
          <div className="h-6 w-6 rounded-full" style={{ backgroundColor: c.primary }} />
        </div>
      }
    >
      <pointLight position={[2, 2.5, 3]} intensity={1.9} color={c.ring} />
      <SealMesh riskLevel={riskLevel} />
    </ThreeStage>
  );
}

export default VerdictSeal3D;
