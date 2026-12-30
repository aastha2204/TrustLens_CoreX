import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

function useRoundedGeo(w, h, d, r = 0.08) {
  return useMemo(() => new RoundedBoxGeometry(w, h, d, 3, r), [w, h, d, r]);
}

function WarningBadge({ position = [0.68, 0.52, 0.32], color = "#B91C1C" }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <coneGeometry args={[0.25, 0.4, 3]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.12} />
      </mesh>
      <mesh position={[0, -0.02, 0.14]}>
        <boxGeometry args={[0.045, 0.13, 0.03]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.12, 0.14]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>
    </group>
  );
}

function EmailPhishingModel() {
  const body = useRoundedGeo(1.75, 1.12, 0.18, 0.08);
  const flapShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.84, 0);
    s.lineTo(0.84, 0);
    s.lineTo(0, -0.58);
    s.closePath();
    return s;
  }, []);

  return (
    <group>
      {/* Envelope body */}
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FBFBF9" roughness={0.42} clearcoat={0.15} />
      </mesh>
      {/* Folded flap */}
      <mesh position={[0, 0.52, 0.095]} rotation={[-0.22, 0, 0]} castShadow>
        <extrudeGeometry args={[flapShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01 }]} />
        <meshPhysicalMaterial color="#E7ECEA" roughness={0.45} />
      </mesh>
      {/* Teal wax seal */}
      <mesh position={[0, -0.06, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.15, 0.05, 24]} />
        <meshStandardMaterial color="#0F766E" roughness={0.3} metalness={0.25} />
      </mesh>
      {/* Interlinked suspicious link rings */}
      <group position={[0.68, 0.42, 0.28]} rotation={[0.25, -0.3, -0.6]}>
        <mesh castShadow>
          <torusGeometry args={[0.19, 0.055, 12, 24]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.28} metalness={0.35} />
        </mesh>
        <mesh position={[0.24, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.19, 0.055, 12, 24]} />
          <meshStandardMaterial color="#0F172A" roughness={0.28} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function OtpPhoneModel() {
  const chassis = useRoundedGeo(1.06, 1.88, 0.16, 0.11);
  const screen = useRoundedGeo(0.92, 1.72, 0.04, 0.07);
  return (
    <group rotation={[0, -0.22, 0.04]}>
      <mesh geometry={chassis} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0F172A" roughness={0.22} metalness={0.65} clearcoat={0.4} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, 0.08]} receiveShadow>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} clearcoat={0.5} />
      </mesh>
      {/* Speaker pill */}
      <mesh position={[0, 0.72, 0.11]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.022, 0.18, 6, 10]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      {/* Teal OTP lock header block */}
      <mesh position={[0, 0.34, 0.11]}>
        <boxGeometry args={[0.64, 0.24, 0.025]} />
        <meshStandardMaterial color="#0F766E" roughness={0.3} />
      </mesh>
      {/* 4 OTP digit pills */}
      {[-0.24, -0.08, 0.08, 0.24].map((x) => (
        <mesh key={x} position={[x, -0.05, 0.11]}>
          <boxGeometry args={[0.12, 0.16, 0.025]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.35} />
        </mesh>
      ))}
      <WarningBadge position={[0.48, 0.62, 0.28]} />
    </group>
  );
}

function GiftBoxModel() {
  const box = useRoundedGeo(1.22, 1.0, 1.22, 0.09);
  const lid = useRoundedGeo(1.34, 0.28, 1.34, 0.07);
  return (
    <group position={[0, -0.1, 0]}>
      <mesh geometry={box} castShadow receiveShadow>
        <meshPhysicalMaterial color="#F7F7F5" roughness={0.38} clearcoat={0.2} />
      </mesh>
      {/* Vertical ribbon */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.2, 1.02, 1.26]} />
        <meshStandardMaterial color="#0F766E" roughness={0.32} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[1.26, 1.02, 0.2]} />
        <meshStandardMaterial color="#0F766E" roughness={0.32} metalness={0.18} />
      </mesh>
      {/* Slightly tilted lid */}
      <group position={[0, 0.58, 0]} rotation={[0.08, 0.12, -0.08]}>
        <mesh geometry={lid} castShadow receiveShadow>
          <meshPhysicalMaterial color="#0F172A" roughness={0.3} metalness={0.35} />
        </mesh>
        {/* Bow loops */}
        <mesh position={[-0.22, 0.22, 0]} rotation={[0, 0, 0.55]} castShadow>
          <torusGeometry args={[0.18, 0.05, 10, 22]} />
          <meshStandardMaterial color="#0F766E" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0.22, 0.22, 0]} rotation={[0, 0, -0.55]} castShadow>
          <torusGeometry args={[0.18, 0.05, 10, 22]} />
          <meshStandardMaterial color="#0F766E" roughness={0.3} metalness={0.2} />
        </mesh>
      </group>
      <WarningBadge position={[0.72, 0.72, 0.35]} color="#D97706" />
    </group>
  );
}

function IdentityShieldModel() {
  const card = useRoundedGeo(1.75, 1.12, 0.1, 0.09);
  const shieldShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.42);
    s.lineTo(0.34, 0.28);
    s.lineTo(0.3, -0.08);
    s.quadraticCurveTo(0.24, -0.34, 0, -0.46);
    s.quadraticCurveTo(-0.24, -0.34, -0.3, -0.08);
    s.lineTo(-0.34, 0.28);
    s.closePath();
    return s;
  }, []);

  return (
    <group>
      <mesh geometry={card} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FBFBF9" roughness={0.36} clearcoat={0.2} />
      </mesh>
      {/* Navy top header */}
      <mesh position={[0, 0.38, 0.058]}>
        <boxGeometry args={[1.64, 0.22, 0.025]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} />
      </mesh>
      {/* Photo placeholder */}
      <mesh position={[-0.48, -0.08, 0.06]}>
        <boxGeometry args={[0.42, 0.48, 0.025]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
      </mesh>
      {/* ID text bars */}
      {[0.08, -0.08, -0.24].map((y, idx) => (
        <mesh key={y} position={[0.16, y, 0.06]}>
          <boxGeometry args={[idx === 2 ? 0.5 : 0.68, 0.075, 0.022]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} />
        </mesh>
      ))}
      {/* Protective translucent teal shield */}
      <mesh position={[0.62, -0.18, 0.2]} rotation={[0, -0.24, 0]} castShadow>
        <extrudeGeometry args={[shieldShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02 }]} />
        <meshPhysicalMaterial
          color="#0F766E"
          roughness={0.18}
          metalness={0.25}
          clearcoat={0.85}
          transparent
          opacity={0.94}
        />
      </mesh>
    </group>
  );
}

function BankCardModel() {
  const card = useRoundedGeo(1.88, 1.18, 0.09, 0.09);
  const chip = useRoundedGeo(0.28, 0.22, 0.03, 0.03);
  return (
    <group rotation={[-0.08, -0.25, 0.05]}>
      <mesh geometry={card} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0F172A" roughness={0.24} metalness={0.62} clearcoat={0.55} />
      </mesh>
      {/* Subtle teal stripe */}
      <mesh position={[0, 0.3, 0.05]}>
        <boxGeometry args={[1.82, 0.16, 0.015]} />
        <meshStandardMaterial color="#0F766E" roughness={0.28} metalness={0.4} />
      </mesh>
      {/* Metallic EMV chip */}
      <mesh geometry={chip} position={[-0.56, -0.02, 0.055]} castShadow>
        <meshStandardMaterial color="#E5C77B" roughness={0.26} metalness={0.85} />
      </mesh>
      {/* Card number line accents */}
      {[-0.4, -0.06, 0.28, 0.56].map((x) => (
        <mesh key={x} position={[x, -0.32, 0.055]}>
          <boxGeometry args={[0.24, 0.055, 0.015]} />
          <meshStandardMaterial color="#64748B" roughness={0.4} />
        </mesh>
      ))}
      <WarningBadge position={[0.72, 0.44, 0.28]} />
    </group>
  );
}

function BrowserLinkModel() {
  const frame = useRoundedGeo(1.86, 1.24, 0.14, 0.08);
  return (
    <group rotation={[-0.06, 0.18, 0]}>
      <mesh geometry={frame} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FBFBF9" roughness={0.35} clearcoat={0.22} />
      </mesh>
      {/* Top chrome bar */}
      <mesh position={[0, 0.44, 0.075]}>
        <boxGeometry args={[1.76, 0.26, 0.025]} />
        <meshStandardMaterial color="#0F172A" roughness={0.32} />
      </mesh>
      {/* Traffic dots */}
      {[-0.72, -0.6, -0.48].map((x, idx) => (
        <mesh key={x} position={[x, 0.44, 0.095]}>
          <sphereGeometry args={[0.036, 12, 12]} />
          <meshStandardMaterial color={idx === 0 ? "#EF4444" : idx === 1 ? "#F59E0B" : "#10B981"} roughness={0.3} />
        </mesh>
      ))}
      {/* Suspicious red address bar */}
      <mesh position={[0.14, 0.44, 0.092]}>
        <boxGeometry args={[0.96, 0.11, 0.02]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.35} />
      </mesh>
      {/* Content wireframe lines */}
      <mesh position={[-0.36, 0.02, 0.08]}>
        <boxGeometry args={[0.76, 0.12, 0.02]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.4} />
      </mesh>
      <mesh position={[-0.1, -0.2, 0.08]}>
        <boxGeometry args={[1.28, 0.09, 0.02]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
      </mesh>
      <mesh position={[-0.25, -0.37, 0.08]}>
        <boxGeometry args={[0.98, 0.09, 0.02]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
      </mesh>
      <WarningBadge position={[0.7, 0.0, 0.28]} />
    </group>
  );
}

function FloatingRig({ hovered, active, reducedMotion, children }) {
  const ref = useRef();

  useFrame((state, delta) => {
    if (!ref.current) return;
    if (reducedMotion) {
      ref.current.position.y = 0;
      ref.current.scale.setScalar(active ? 1.05 : 1);
      return;
    }

    const t = state.clock.getElapsedTime();
    ref.current.position.y = Math.sin(t * 1.55) * 0.065;
    const targetRotY = (hovered ? state.pointer.x * 0.42 : Math.sin(t * 0.7) * 0.16);
    const targetRotX = hovered ? -state.pointer.y * 0.24 : 0.08;
    const targetScale = hovered || active ? 1.08 : 1.0;

    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, targetRotY, Math.min(1, delta * 5));
    ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, targetRotX, Math.min(1, delta * 5));
    const s = THREE.MathUtils.lerp(ref.current.scale.x, targetScale, Math.min(1, delta * 6));
    ref.current.scale.setScalar(s);
  });

  return <group ref={ref}>{children}</group>;
}

const MODEL_MAP = {
  received: EmailPhishingModel,
  otp_password: OtpPhoneModel,
  downloaded: GiftBoxModel,
  personal_info: IdentityShieldModel,
  paid: BankCardModel,
  clicked: BrowserLinkModel,
};

export function SafetyObject3D({ scenarioKey, hovered = false, active = false, fallback = null }) {
  const reducedMotion = usePrefersReducedMotion();
  const Model = MODEL_MAP[scenarioKey] || EmailPhishingModel;

  return (
    <ThreeStage
      camera={[0, 0.2, 3.65]}
      fov={36}
      className="w-full h-full"
      reducedMotion={reducedMotion}
      fallback={fallback}
    >
      <FloatingRig hovered={hovered} active={active} reducedMotion={reducedMotion}>
        <Model />
      </FloatingRig>
      {/* Subtle studio shadow disc */}
      <mesh position={[0, -1.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.1, 32]} />
        <shadowMaterial opacity={0.14} />
      </mesh>
    </ThreeStage>
  );
}
export default SafetyObject3D;
