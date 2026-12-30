import { useRef, useState } from "react";
import { cn } from "../../lib/cn.js";

/**
 * Lightweight, GPU-accelerated CSS 3D perspective tilt wrapper with dynamic specular glare.
 * Automatically disables motion for reduced-motion preferences or coarse (touch) pointers.
 */
export function Tilt3D({
  children,
  className = "",
  maxTilt = 6,
  glare = true,
  glareColor = "rgba(34, 211, 238, 0.16)",
}) {
  const ref = useRef(null);
  const [style, setStyle] = useState({
    transform: "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)",
    glareX: 50,
    glareY: 50,
    active: false,
  });

  const isMotionDisabled = () => {
    if (typeof window === "undefined") return true;
    return (
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ||
      window.matchMedia?.("(pointer: coarse)")?.matches
    );
  };

  const handleMove = (e) => {
    if (isMotionDisabled() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    setStyle({
      transform: `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(4px)`,
      glareX: px * 100,
      glareY: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setStyle({
      transform: "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)",
      glareX: 50,
      glareY: 50,
      active: false,
    });
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn("relative transition-transform duration-200 ease-out will-change-transform", className)}
      style={{ transform: style.transform, transformStyle: "preserve-3d" }}
    >
      {children}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: style.active ? 1 : 0,
            background: `radial-gradient(circle at ${style.glareX}% ${style.glareY}%, ${glareColor} 0%, transparent 58%)`,
          }}
        />
      )}
    </div>
  );
}
