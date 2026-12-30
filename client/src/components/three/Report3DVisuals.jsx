import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

const RISK_HEX = {
  low: "#15803D",
  moderate: "#B45309",
  high: "#B91C1C",
  critical: "#881337",
  unknown: "#64748B",
};

const RISK_LABEL = {
  low: "Low Risk",
  moderate: "Moderate",
  high: "High Risk",
  critical: "Critical",
  unknown: "Unverified",
};

/* ---------------- 1. 3D Layered Risk Gauge ---------------- */

function RiskGaugeMesh({ score, riskLevel, hovered, reducedMotion }) {
  const groupRef = useRef();
  const hasScore = score !== null && score !== undefined && !Number.isNaN(Number(score));
  const clamped = hasScore ? Math.max(0, Math.min(100, Number(score))) : 0;
  const arc = (clamped / 100) * Math.PI * 2;
  const color = RISK_HEX[riskLevel] || RISK_HEX.unknown;

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    const targetX = hovered ? -state.pointer.y * 0.25 : 0.14 + Math.sin(t * 0.9) * 0.04;
    const targetY = hovered ? state.pointer.x * 0.35 : Math.sin(t * 0.6) * 0.14;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, Math.min(1, delta * 5));
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, Math.min(1, delta * 5));
  });

  return (
    <group ref={groupRef} rotation={[0.14, 0, 0]}>
      {/* Rear slate housing disc */}
      <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.24, 0.16, 48]} />
        <meshPhysicalMaterial color="#0F172A" roughness={0.32} metalness={0.45} clearcoat={0.3} />
      </mesh>
      {/* Cream inner face */}
      <mesh position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <cylinderGeometry args={[0.92, 0.92, 0.08, 48]} />
        <meshPhysicalMaterial color="#FBFBF9" roughness={0.4} clearcoat={0.2} />
      </mesh>
      {/* Track torus */}
      <mesh position={[0, 0, 0.06]} receiveShadow>
        <torusGeometry args={[1.02, 0.11, 20, 64]} />
        <meshStandardMaterial color="#E2E6E4" roughness={0.42} metalness={0.1} />
      </mesh>
      {/* Active score arc (driven strictly by real score) */}
      {hasScore && clamped > 0 && (
        <mesh position={[0, 0, 0.09]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <torusGeometry args={[1.02, 0.125, 22, 64, arc]} />
          <meshPhysicalMaterial
            color={color}
            roughness={0.22}
            metalness={0.28}
            clearcoat={0.65}
          />
        </mesh>
      )}
      {/* Brushed teal inner bezel */}
      <mesh position={[0, 0, 0.03]}>
        <torusGeometry args={[0.84, 0.025, 12, 64]} />
        <meshStandardMaterial color="#0F766E" roughness={0.28} metalness={0.55} />
      </mesh>
    </group>
  );
}

export function RiskGauge3D({ score = null, riskLevel = "unknown", fallback = null }) {
  const [hovered, setHovered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const hasScore = score !== null && score !== undefined && !Number.isNaN(Number(score));
  const color = RISK_HEX[riskLevel] || RISK_HEX.unknown;

  return (
    <div
      className="relative h-40 w-40 shrink-0 mx-auto"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="img"
      aria-label={hasScore ? `3D risk gauge: ${score} out of 100 (${RISK_LABEL[riskLevel] || riskLevel})` : "3D risk gauge: score unavailable"}
    >
      <ThreeStage
        camera={[0, 0, 3.6]}
        fov={40}
        className="w-full h-full"
        reducedMotion={reducedMotion}
        fallback={fallback}
      >
        <RiskGaugeMesh
          score={score}
          riskLevel={riskLevel}
          hovered={hovered}
          reducedMotion={reducedMotion}
        />
      </ThreeStage>

      {/* Razor-sharp overlaid readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {hasScore ? (
          <div className="flex items-baseline gap-0.5 tabular-nums">
            <span className="font-mono text-2xl font-bold text-ink">{Math.round(score)}</span>
            <span className="font-mono text-[10px] text-ink-subtle">/100</span>
          </div>
        ) : (
          <span className="font-mono text-xl text-ink-subtle">--</span>
        )}
        <span
          className="text-[10px] font-semibold uppercase tracking-wider mt-0.5"
          style={{ color }}
        >
          {RISK_LABEL[riskLevel] || "Unverified"}
        </span>
      </div>
    </div>
  );
}

/* ---------------- 2. 3D Investigation Journey ---------------- */

function JourneyStepObject({ index, position, color, reducedMotion }) {
  const ref = useRef();
  const plinthGeo = useMemo(() => new RoundedBoxGeometry(0.92, 0.2, 0.92, 3, 0.05), []);
  const docGeo = useMemo(() => new RoundedBoxGeometry(0.46, 0.56, 0.09, 3, 0.04), []);

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    ref.current.position.y = 0.42 + Math.sin(t * 1.4 + index * 0.9) * 0.055;
    ref.current.rotation.y = Math.sin(t * 0.8 + index) * 0.28;
  });

  return (
    <group position={position}>
      {/* Studio plinth */}
      <mesh geometry={plinthGeo} position={[0, -0.1, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FBFBF9" roughness={0.42} clearcoat={0.18} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.03, 24]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.3} />
      </mesh>

      {/* Distinct symbolic 3D object per stage */}
      <group ref={ref} position={[0, 0.42, 0]}>
        {index === 0 && (
          <mesh geometry={docGeo} castShadow>
            <meshPhysicalMaterial color="#0F172A" roughness={0.28} metalness={0.45} clearcoat={0.35} />
          </mesh>
        )}
        {index === 1 && (
          <mesh castShadow>
            <torusGeometry args={[0.24, 0.07, 14, 32]} />
            <meshPhysicalMaterial color={color} roughness={0.25} metalness={0.42} clearcoat={0.5} />
          </mesh>
        )}
        {index === 2 && (
          <mesh castShadow rotation={[0.4, 0.6, 0.2]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshPhysicalMaterial color={color} roughness={0.24} metalness={0.35} clearcoat={0.5} />
          </mesh>
        )}
        {index === 3 && (
          <mesh castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.14, 32]} />
            <meshPhysicalMaterial color={color} roughness={0.24} metalness={0.45} clearcoat={0.55} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function Journey3D({ investigation, fallback = null }) {
  const reducedMotion = usePrefersReducedMotion();
  const hasFindings = (investigation?.findings || []).length > 0;
  const hasEvidence =
    (investigation?.sources || []).length > 0 ||
    (investigation?.findings || []).some((f) => f.origin === "observed" || f.origin === "external");
  const riskHex = RISK_HEX[investigation?.riskLevel] || "#0F766E";

  const steps = [
    { label: "Submission", color: "#0F172A", sub: investigation?.type || "input" },
    { label: "Analysis", color: "#1D4ED8", sub: hasFindings ? `${investigation.findings.length} checks` : "done" },
    { label: "Evidence", color: "#0F766E", sub: hasEvidence ? "collected" : "limited" },
    { label: "Verdict", color: riskHex, sub: RISK_LABEL[investigation?.riskLevel] || "done" },
  ];

  const xs = [-2.55, -0.85, 0.85, 2.55];

  return (
    <div className="rounded-xl border border-border bg-surface-subtle/50 overflow-hidden">
      <ThreeStage
        camera={[0, 1.35, 5.4]}
        fov={35}
        className="w-full h-36 sm:h-40"
        reducedMotion={reducedMotion}
        fallback={fallback}
      >
        {/* Connecting cylinders */}
        {[-1.7, 0, 1.7].map((cx) => (
          <mesh key={cx} position={[cx, -0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.85, 12]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.5} />
          </mesh>
        ))}

        {steps.map((s, idx) => (
          <JourneyStepObject
            key={s.label}
            index={idx}
            position={[xs[idx], -0.15, 0]}
            color={s.color}
            reducedMotion={reducedMotion}
          />
        ))}
      </ThreeStage>

      <div className="grid grid-cols-4 border-t border-border bg-surface/80 divide-x divide-border text-center py-2 px-1">
        {steps.map((s) => (
          <div key={s.label} className="px-1 min-w-0">
            <p className="text-[11px] font-semibold text-ink truncate">{s.label}</p>
            <p className="font-mono text-[9.5px] uppercase text-ink-muted truncate">{s.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 3. 3D Warning Signs Stage ---------------- */

function WarningSignMini({ finding, x, idx, reducedMotion }) {
  const ref = useRef();
  const txt = `${finding.title || ""} ${finding.category || ""}`.toLowerCase();
  const color = RISK_HEX[finding.severity] || "#B91C1C";

  let kind = "alert";
  if (txt.includes("url") || txt.includes("link") || txt.includes("domain") || txt.includes("http")) kind = "link";
  else if (txt.includes("urgency") || txt.includes("time")) kind = "clock";
  else if (txt.includes("impersonat") || txt.includes("brand")) kind = "shield";
  else if (txt.includes("otp") || txt.includes("password") || txt.includes("credential")) kind = "key";

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    ref.current.position.y = Math.sin(t * 1.5 + idx * 1.1) * 0.06;
    ref.current.rotation.y = t * 0.55 + idx;
  });

  return (
    <group position={[x, 0, 0]}>
      <group ref={ref}>
        {kind === "link" && (
          <group rotation={[0.3, 0, -0.5]}>
            <mesh castShadow>
              <torusGeometry args={[0.26, 0.075, 14, 28]} />
              <meshStandardMaterial color={color} roughness={0.28} metalness={0.4} />
            </mesh>
            <mesh position={[0.28, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.26, 0.075, 14, 28]} />
              <meshStandardMaterial color="#0F172A" roughness={0.28} metalness={0.55} />
            </mesh>
          </group>
        )}
        {kind === "clock" && (
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.14, 32]} />
            <meshPhysicalMaterial color={color} roughness={0.28} metalness={0.3} clearcoat={0.5} />
          </mesh>
        )}
        {kind === "shield" && (
          <mesh castShadow>
            <dodecahedronGeometry args={[0.36, 0]} />
            <meshPhysicalMaterial color={color} roughness={0.26} metalness={0.32} clearcoat={0.5} />
          </mesh>
        )}
        {kind === "key" && (
          <group rotation={[0.2, 0, -0.4]}>
            <mesh position={[-0.18, 0, 0]} castShadow>
              <torusGeometry args={[0.2, 0.065, 12, 24]} />
              <meshStandardMaterial color={color} roughness={0.25} metalness={0.55} />
            </mesh>
            <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.45, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.65} />
            </mesh>
          </group>
        )}
        {kind === "alert" && (
          <mesh castShadow>
            <coneGeometry args={[0.34, 0.56, 3]} />
            <meshPhysicalMaterial color={color} roughness={0.28} metalness={0.28} clearcoat={0.45} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function WarningSigns3D({ findings = [] }) {
  const reducedMotion = usePrefersReducedMotion();
  const top = findings.filter((f) => f.severity !== "info").slice(0, 3);
  if (top.length === 0) return null;

  const xs =
    top.length === 1 ? [0] : top.length === 2 ? [-1.35, 1.35] : [-2.2, 0, 2.2];

  return (
    <div className="rounded-xl border border-border bg-surface-subtle/50 overflow-hidden mb-3">
      <ThreeStage
        camera={[0, 0.25, 4.4]}
        fov={34}
        className="w-full h-28"
        reducedMotion={reducedMotion}
      >
        {top.map((f, idx) => (
          <WarningSignMini
            key={f.id || idx}
            finding={f}
            x={xs[idx]}
            idx={idx}
            reducedMotion={reducedMotion}
          />
        ))}
      </ThreeStage>
      <div
        className="grid border-t border-border bg-surface/80 divide-x divide-border text-center py-1.5 px-2"
        style={{ gridTemplateColumns: `repeat(${top.length}, minmax(0, 1fr))` }}
      >
        {top.map((f, idx) => (
          <span key={f.id || idx} className="text-[11px] font-medium text-ink truncate px-2">
            {f.title}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 4. 3D Evidence Constellation ---------------- */

const NODE_COLORS = {
  submission: "#0F172A",
  domain: "#1D4ED8",
  source: "#0F766E",
  claim: "#B45309",
  signal: "#B91C1C",
  entity: "#6D28D9",
};

function ConstellationScene({ nodes, edges, hovered, reducedMotion }) {
  const groupRef = useRef();

  const placed = useMemo(() => {
    const map = new Map();
    const center = nodes.find((n) => n.kind === "submission") || nodes[0];
    if (center) map.set(center.id, { ...center, pos: [0, 0, 0] });

    const others = nodes.filter((n) => n.id !== center?.id).slice(0, 12);
    const total = Math.max(1, others.length);
    others.forEach((n, idx) => {
      const phi = Math.acos(1 - (2 * (idx + 0.5)) / total);
      const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
      const r = 1.65;
      map.set(n.id, {
        ...n,
        pos: [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * 0.72,
          r * Math.sin(phi) * Math.sin(theta),
        ],
      });
    });
    return map;
  }, [nodes]);

  const edgeSegments = useMemo(() => {
    return edges
      .map((e) => {
        const a = placed.get(e.from);
        const b = placed.get(e.to);
        if (!a || !b) return null;
        const start = new THREE.Vector3(...a.pos);
        const end = new THREE.Vector3(...b.pos);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const len = start.distanceTo(end);
        const dir = end.clone().sub(start).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir
        );
        return { mid, len, quat, key: `${e.from}-${e.to}` };
      })
      .filter(Boolean);
  }, [edges, placed]);

  useFrame((_, delta) => {
    if (!groupRef.current || reducedMotion || hovered) return;
    groupRef.current.rotation.y += delta * 0.22;
  });

  return (
    <group ref={groupRef}>
      {edgeSegments.map((seg) => (
        <mesh key={seg.key} position={seg.mid} quaternion={seg.quat}>
          <cylinderGeometry args={[0.015, 0.015, seg.len, 8]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
      {[...placed.values()].map((n) => {
        const isCenter = n.kind === "submission";
        const color = NODE_COLORS[n.kind] || "#0F766E";
        return (
          <mesh key={n.id} position={n.pos} castShadow>
            {isCenter ? (
              <sphereGeometry args={[0.3, 28, 28]} />
            ) : n.kind === "signal" ? (
              <octahedronGeometry args={[0.19, 0]} />
            ) : (
              <sphereGeometry args={[0.17, 22, 22]} />
            )}
            <meshPhysicalMaterial
              color={color}
              roughness={0.25}
              metalness={isCenter ? 0.45 : 0.25}
              clearcoat={0.55}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function EvidenceNetwork3D({ investigation }) {
  const [hovered, setHovered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const { nodes, edges } = useMemo(() => {
    const baseNodes = [...(investigation?.graphNodes || [])];
    const baseEdges = [...(investigation?.graphEdges || [])];
    const rootId = baseNodes.find((n) => n.kind === "submission")?.id;
    (investigation?.sources || []).forEach((s, idx) => {
      const id = `src3d-${idx}`;
      baseNodes.push({ id, label: s.label, kind: "source" });
      if (rootId) baseEdges.push({ from: rootId, to: id });
    });
    return { nodes: baseNodes, edges: baseEdges };
  }, [investigation]);

  if (nodes.length < 2) return null;

  return (
    <div
      className="rounded-xl border border-border bg-surface-subtle/50 overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <ThreeStage
        camera={[0, 0.25, 4.5]}
        fov={38}
        className="w-full h-44"
        reducedMotion={reducedMotion}
      >
        <ConstellationScene
          nodes={nodes}
          edges={edges}
          hovered={hovered}
          reducedMotion={reducedMotion}
        />
      </ThreeStage>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/80 px-3 py-1.5 text-[10px] font-mono text-ink-muted">
        <div className="flex flex-wrap items-center gap-2.5">
          {["submission", "claim", "signal", "source", "domain"].map((k) => (
            <span key={k} className="inline-flex items-center gap-1 capitalize">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: NODE_COLORS[k] }} />
              {k}
            </span>
          ))}
        </div>
        <span>{nodes.length} nodes · hover to pause</span>
      </div>
    </div>
  );
}
