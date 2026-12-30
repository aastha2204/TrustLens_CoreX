import { Component, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";

let cachedWebGLSupport = null;

export function supportsWebGL() {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    cachedWebGLSupport = Boolean(gl);
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e) => setReduced(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  return reduced;
}

export class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully fall back without crashing the page
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

/**
 * Clean studio lighting rig matching TrustLens's warm off-white, navy & teal identity.
 */
export function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.62} color="#F7F7F5" />
      <hemisphereLight args={["#FFFFFF", "#DCE3DF", 0.55]} />
      <directionalLight
        position={[4.5, 6, 5]}
        intensity={1.55}
        color="#FFFDF8"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-4.5, 2.2, -3]} intensity={0.65} color="#5EEAD4" />
      <directionalLight position={[2, -3, 3]} intensity={0.35} color="#CBD5E1" />
    </>
  );
}

/**
 * Lightweight, fault-tolerant R3F Canvas wrapper with automatic fallback & context-loss handling.
 */
export function ThreeStage({
  camera = [0, 0.35, 4.2],
  fov = 34,
  className = "",
  fallback = null,
  reducedMotion = false,
  children,
}) {
  const [ok, setOk] = useState(() => supportsWebGL());

  if (!ok) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className={className}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          frameloop={reducedMotion ? "demand" : "always"}
          camera={{ position: camera, fov }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "low-power",
          }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            const onLost = (e) => {
              e.preventDefault();
              setOk(false);
            };
            el.addEventListener("webglcontextlost", onLost, false);
          }}
        >
          <StudioLights />
          {children}
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
