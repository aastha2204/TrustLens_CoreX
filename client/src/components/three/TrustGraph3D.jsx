import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { ThreeStage, usePrefersReducedMotion } from "./ThreeStage.jsx";

const KIND_HEX = {
  submission: "#22D3EE",
  domain: "#60A5FA",
  source: "#10B981",
  claim: "#F59E0B",
  signal: "#F43F5E",
  entity: "#A78BFA",
};

const KIND_RADIUS = {
  submission: 0,
  domain: 1.55,
  source: 2.05,
  claim: 2.35,
  signal: 1.75,
  entity: 2.65,
};

function compute3DPositions(nodes) {
  const map = new Map();
  const center = nodes.find((n) => n.kind === "submission") || nodes[0];
  if (center) map.set(center.id, [0, 0, 0]);

  const others = nodes.filter((n) => n.id !== center?.id);
  const count = others.length;
  others.forEach((n, idx) => {
    const angle = (idx / Math.max(1, count)) * Math.PI * 2;
    const r = KIND_RADIUS[n.kind] ?? 2.1;
    const y = Math.sin(idx * 1.9) * 0.95;
    map.set(n.id, [Math.cos(angle) * r, y, Math.sin(angle) * r]);
  });
  return map;
}

function CurvedEdge3D({ start, end, color, dimmed, highlighted }) {
  const packetRef = useRef();

  const curve = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 0.35;
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  }, [start, end]);

  const tubeGeo = useMemo(
    () => new THREE.TubeGeometry(curve, 24, highlighted ? 0.02 : 0.012, 6, false),
    [curve, highlighted]
  );

  useFrame((state) => {
    if (!packetRef.current || dimmed) return;
    const t = (state.clock.getElapsedTime() * 0.35 + start[0] * 0.2) % 1;
    const pos = curve.getPoint(t);
    packetRef.current.position.copy(pos);
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dimmed ? 0.08 : highlighted ? 0.85 : 0.38}
        />
      </mesh>
      {!dimmed && (
        <mesh ref={packetRef}>
          <sphereGeometry args={[highlighted ? 0.05 : 0.032, 10, 10]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      )}
    </group>
  );
}

function GraphNode3D({ node, position, isSelected, dimmed, onSelect }) {
  const ref = useRef();
  const [hovered, setHovered] = useState(false);
  const color = KIND_HEX[node.kind] || "#5EEAD4";
  const isCore = node.kind === "submission";

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    ref.current.position.y = position[1] + (isCore ? 0 : Math.sin(t * 1.4 + position[0]) * 0.06);
    const target = isSelected ? 1.45 : hovered ? 1.28 : 1;
    ref.current.scale.lerp(new THREE.Vector3(target, target, target), 0.14);
  });

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(node);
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
        {isCore ? (
          <icosahedronGeometry args={[0.3, 1]} />
        ) : node.kind === "signal" ? (
          <octahedronGeometry args={[0.17, 0]} />
        ) : (
          <sphereGeometry args={[0.16, 20, 20]} />
        )}
        <meshStandardMaterial
          color={isCore ? "#FFFFFF" : color}
          emissive={color}
          emissiveIntensity={dimmed ? 0.1 : isSelected || hovered ? 1.25 : 0.65}
          transparent
          opacity={dimmed ? 0.22 : 1}
          roughness={0.22}
          metalness={0.45}
        />
      </mesh>
      {(isCore || isSelected) && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[isCore ? 0.44 : 0.27, 0.014, 12, 36]} />
          <meshBasicMaterial color={color} transparent opacity={0.75} />
        </mesh>
      )}
    </group>
  );
}

function ConstellationScene({ nodes, edges, selectedId, onSelectNode, rotRef, zoomRef }) {
  const groupRef = useRef();

  const positions = useMemo(() => compute3DPositions(nodes), [nodes]);

  const connectedSet = useMemo(() => {
    if (!selectedId) return null;
    const set = new Set([selectedId]);
    edges.forEach((e) => {
      if (e.from === selectedId) set.add(e.to);
      if (e.to === selectedId) set.add(e.from);
    });
    return set;
  }, [edges, selectedId]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      if (!rotRef.current.dragging) {
        rotRef.current.y += delta * 0.08;
      }
      groupRef.current.rotation.y += (rotRef.current.y - groupRef.current.rotation.y) * 0.1;
      groupRef.current.rotation.x += (rotRef.current.x - groupRef.current.rotation.x) * 0.1;
    }
    state.camera.position.z += (zoomRef.current - state.camera.position.z) * 0.12;
  });

  return (
    <group ref={groupRef}>
      {/* Faint concentric spatial guides */}
      {[1.55, 2.35].map((r) => (
        <mesh key={r} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.008, r + 0.008, 72]} />
          <meshBasicMaterial color="#5EEAD4" transparent opacity={0.14} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {edges.map((edge, idx) => {
        const s = positions.get(edge.from);
        const e = positions.get(edge.to);
        if (!s || !e) return null;
        const isHit = selectedId && (edge.from === selectedId || edge.to === selectedId);
        const dimmed = Boolean(selectedId && !isHit);
        const targetNode = nodes.find((n) => n.id === edge.to);
        return (
          <CurvedEdge3D
            key={`${edge.from}-${edge.to}-${idx}`}
            start={s}
            end={e}
            color={KIND_HEX[targetNode?.kind] || "#5EEAD4"}
            dimmed={dimmed}
            highlighted={Boolean(isHit)}
          />
        );
      })}

      {nodes.map((node) => {
        const pos = positions.get(node.id);
        if (!pos) return null;
        const dimmed = Boolean(connectedSet && !connectedSet.has(node.id));
        return (
          <GraphNode3D
            key={node.id}
            node={node}
            position={pos}
            isSelected={selectedId === node.id}
            dimmed={dimmed}
            onSelect={onSelectNode}
          />
        );
      })}
    </group>
  );
}

/**
 * Interactive 3D orbital Trust Graph using real `graphNodes` and `graphEdges`.
 */
export function TrustGraph3D({
  nodes = [],
  edges = [],
  selectedId = null,
  onSelectNode,
  visibleKinds,
}) {
  const reduced = usePrefersReducedMotion();
  const containerRef = useRef(null);
  const rotRef = useRef({ x: 0.34, y: 0, dragging: false, lastX: 0, lastY: 0 });
  const zoomRef = useRef(6.4);
  const [zoomLabel, setZoomLabel] = useState(100);

  const filteredNodes = useMemo(
    () => (visibleKinds ? nodes.filter((n) => visibleKinds.has(n.kind)) : nodes),
    [nodes, visibleKinds]
  );

  const filteredEdges = useMemo(() => {
    const ids = new Set(filteredNodes.map((n) => n.id));
    return edges.filter((e) => ids.has(e.from) && ids.has(e.to));
  }, [edges, filteredNodes]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const next = Math.max(3.6, Math.min(9.5, zoomRef.current + (e.deltaY > 0 ? 0.45 : -0.45)));
      zoomRef.current = next;
      setZoomLabel(Math.round((6.4 / next) * 100));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (e) => {
    if (e.target.closest("[data-tg3d-btn]")) return;
    rotRef.current.dragging = true;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
  };

  const onPointerMove = (e) => {
    if (!rotRef.current.dragging) return;
    const dx = e.clientX - rotRef.current.lastX;
    const dy = e.clientY - rotRef.current.lastY;
    rotRef.current.y += dx * 0.008;
    rotRef.current.x = Math.max(-1.1, Math.min(1.1, rotRef.current.x + dy * 0.008));
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
  };

  const onPointerUp = () => {
    rotRef.current.dragging = false;
  };

  const resetCamera = () => {
    rotRef.current.x = 0.34;
    rotRef.current.y = 0;
    zoomRef.current = 6.4;
    setZoomLabel(100);
  };

  const stepZoom = (delta) => {
    const next = Math.max(3.6, Math.min(9.5, zoomRef.current + delta));
    zoomRef.current = next;
    setZoomLabel(Math.round((6.4 / next) * 100));
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      className="relative h-[460px] w-full rounded-2xl border border-teal-500/35 tl-spatial-void overflow-hidden cursor-grab active:cursor-grabbing select-none"
    >
      <div className="pointer-events-none absolute inset-0 tl-spatial-grid opacity-30" />

      <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-full tl-glass-dark px-3 py-1 font-mono text-[10px] text-teal-200">
        {zoomLabel}% · Drag to orbit · Click node
      </div>

      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 rounded-xl tl-glass-dark p-1">
        <button
          type="button"
          data-tg3d-btn="zoom-in"
          aria-label="Zoom in 3D graph"
          onClick={() => stepZoom(-0.7)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          data-tg3d-btn="zoom-out"
          aria-label="Zoom out 3D graph"
          onClick={() => stepZoom(0.7)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          data-tg3d-btn="reset"
          aria-label="Reset 3D camera"
          onClick={resetCamera}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <ThreeStage
        camera={[0, 0.4, 6.4]}
        fov={42}
        reducedMotion={reduced}
        className="w-full h-full"
        fallback={
          <div className="flex h-full items-center justify-center text-xs font-mono text-slate-300">
            WebGL unavailable — switch to 2D Map above.
          </div>
        }
      >
        <pointLight position={[3, 4, 4]} intensity={1.7} color="#5EEAD4" />
        <pointLight position={[-4, -2, -3]} intensity={0.9} color="#22D3EE" />
        <ConstellationScene
          nodes={filteredNodes}
          edges={filteredEdges}
          selectedId={selectedId}
          onSelectNode={onSelectNode}
          rotRef={rotRef}
          zoomRef={zoomRef}
        />
      </ThreeStage>

      {/* Bottom category legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-center gap-3 rounded-full tl-glass-dark px-4 py-1.5 font-mono text-[10px] text-slate-200">
        {Object.entries(KIND_HEX).map(([k, hex]) => (
          <span key={k} className="inline-flex items-center gap-1.5 capitalize">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hex, boxShadow: `0 0 8px ${hex}` }} />
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}

export default TrustGraph3D;
