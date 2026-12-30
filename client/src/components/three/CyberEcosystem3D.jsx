import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

const RISK_HEX = {
  critical: "#F43F5E",
  high: "#EF4444",
  moderate: "#F59E0B",
  low: "#10B981",
  unknown: "#94A3B8",
};

const RISK_DIST = {
  critical: 0.72,
  high: 1.05,
  moderate: 1.48,
  low: 1.88,
  unknown: 1.65,
};

function stableAngle(id, idx) {
  let hash = 0;
  const s = String(id || "");
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) % 360;
  }
  return ((hash * Math.PI) / 180) + idx * 0.31;
}

function CurvedBeam({ to, color }) {
  const geo = useMemo(() => {
    const start = new THREE.Vector3(0, 0.06, 0);
    const end = new THREE.Vector3(to[0], to[1], to[2]);
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.28 + end.length() * 0.08;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return new THREE.TubeGeometry(curve, 24, 0.011, 6, false);
  }, [to]);

  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={color} transparent opacity={0.42} />
    </mesh>
  );
}

function NebulaParticles() {
  const ref = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      // Deterministic pseudo-random distribution (no flicker on re-render)
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 45.164) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      const angle = r1 * Math.PI * 2;
      const radius = 0.65 + r2 * 2.1;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = (r3 - 0.5) * 0.9;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.04;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={positions.length / 3}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#5EEAD4"
        size={0.032}
        transparent
        opacity={0.62}
        sizeAttenuation
      />
    </points>
  );
}

function RadarSweepArc() {
  const sweepRef = useRef();

  const wedgeGeo = useMemo(() => {
    const geo = new THREE.RingGeometry(0.06, 2.22, 48, 1, 0, Math.PI / 3.4);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  useFrame((_, delta) => {
    if (sweepRef.current) sweepRef.current.rotation.y -= delta * 1.45;
  });

  return (
    <group ref={sweepRef} position={[0, 0.025, 0]}>
      <mesh geometry={wedgeGeo}>
        <meshBasicMaterial
          color="#22D3EE"
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Crisp glowing leading edge needle */}
      <mesh position={[1.11, 0.015, 0]}>
        <boxGeometry args={[2.22, 0.014, 0.028]} />
        <meshBasicMaterial color="#A5F3FC" transparent opacity={0.95} />
      </mesh>
    </group>
  );
}

function EcosystemNode({ item, position, color, selected, onSelect }) {
  const meshRef = useRef();
  const ringRef = useRef();
  const [hovered, setHovered] = useState(false);
  const isAlert = item.riskLevel === "critical" || item.riskLevel === "high";

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(t * 2.2 + position[0] * 2) * 0.055;
      const targetScale = selected ? 1.45 : hovered ? 1.28 : 1;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.16);
    }
    if (ringRef.current && isAlert) {
      const p = (t * 0.8 + position[0]) % 1;
      ringRef.current.scale.setScalar(1 + p * 1.6);
      ringRef.current.material.opacity = (1 - p) * 0.7;
    }
  });

  return (
    <group>
      <CurvedBeam to={position} color={color} />
      <group
        ref={meshRef}
        position={position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(selected ? null : item);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <mesh>
          <sphereGeometry args={[0.105, 18, 18]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={color}
            emissiveIntensity={selected || hovered ? 1.3 : 0.85}
            roughness={0.18}
            metalness={0.35}
          />
        </mesh>
        {isAlert && (
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.12, 0.155, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
}

function RadarScene({ blips, selectedId, onSelect }) {
  const rootRef = useRef();
  const outerRingRef = useRef();
  const coreRef = useRef();

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (rootRef.current) {
      // Smooth pointer-driven 3D parallax
      const targetRotX = 0.56 - state.pointer.y * 0.16;
      const targetRotZ = state.pointer.x * 0.12;
      rootRef.current.rotation.x += (targetRotX - rootRef.current.rotation.x) * 0.08;
      rootRef.current.rotation.z += (targetRotZ - rootRef.current.rotation.z) * 0.08;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.12;
    }
    if (coreRef.current) {
      coreRef.current.scale.setScalar(1 + Math.sin(t * 2.6) * 0.08);
    }
  });

  return (
    <group ref={rootRef} rotation={[0.56, 0, 0]} position={[0, -0.05, 0]}>
      {/* Concentric holographic orbital rings */}
      {[0.65, 1.15, 1.65, 2.2].map((radius, idx) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, idx * 0.008, 0]}>
          <ringGeometry args={[radius - 0.012, radius + 0.012, 96]} />
          <meshBasicMaterial
            color={idx === 3 ? "#22D3EE" : "#14B8A6"}
            transparent
            opacity={idx === 3 ? 0.65 : 0.28 + idx * 0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Subtle elevated tilted ecosystem orbit ring */}
      <mesh ref={outerRingRef} rotation={[Math.PI / 2.6, 0.2, 0]}>
        <torusGeometry args={[2.02, 0.01, 10, 96]} />
        <meshBasicMaterial color="#5EEAD4" transparent opacity={0.22} />
      </mesh>

      {/* Crosshair axis beams */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[4.4, 0.006, 0.01]} />
        <meshBasicMaterial color="#14B8A6" transparent opacity={0.25} />
      </mesh>
      <mesh position={[0, 0.006, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[4.4, 0.006, 0.01]} />
        <meshBasicMaterial color="#14B8A6" transparent opacity={0.25} />
      </mesh>

      {/* Dark subtle translucent base disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[2.22, 64]} />
        <meshBasicMaterial color="#041019" transparent opacity={0.85} />
      </mesh>

      {/* Rotating sweep beam */}
      <RadarSweepArc />

      {/* Central bioluminescent core hub */}
      <group ref={coreRef} position={[0, 0.09, 0]}>
        <mesh>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#22D3EE"
            emissiveIntensity={1.4}
            roughness={0.15}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.24, 0.275, 32]} />
          <meshBasicMaterial color="#5EEAD4" transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Distant drifting particle nebula */}
      <NebulaParticles />

      {/* Real investigation nodes connected via glowing curved beams */}
      {blips.map((blip) => (
        <EcosystemNode
          key={blip.id}
          item={blip}
          position={blip.pos3D}
          color={blip.hex}
          selected={selectedId === blip.id}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

/**
 * Interactive 3D circular Threat Radar & Living Investigation Ecosystem.
 * Uses only real `items` — never fabricates threat points.
 */
export function CyberEcosystem3D({
  items = [],
  selectedId = null,
  onSelect,
  fallback = null,
  className = "w-full h-full",
}) {
  const reduced = usePrefersReducedMotion();

  const blips = useMemo(() => {
    return items.slice(0, 24).map((item, idx) => {
      const hex = RISK_HEX[item.riskLevel] || RISK_HEX.unknown;
      const dist = RISK_DIST[item.riskLevel] || 1.4;
      const angle = stableAngle(item.id, idx);
      return {
        ...item,
        hex,
        pos3D: [Math.cos(angle) * dist, 0.14 + (idx % 3) * 0.12, Math.sin(angle) * dist],
      };
    });
  }, [items]);

  return (
    <ThreeStage
      camera={[0, 1.55, 5.15]}
      fov={42}
      reducedMotion={reduced}
      className={className}
      fallback={fallback}
    >
      <pointLight position={[0, 3.2, 2.5]} intensity={1.8} color="#5EEAD4" />
      <pointLight position={[-3, 1.2, -2]} intensity={0.9} color="#22D3EE" />
      <RadarScene blips={blips} selectedId={selectedId} onSelect={onSelect} />
    </ThreeStage>
  );
}

export default CyberEcosystem3D;
