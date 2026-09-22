"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";

/**
 * Lightweight CSS-perspective tilt scene for the auth screens.
 * Deliberately avoids a full WebGL scene here — this page needs to load
 * instantly and the effect is purely atmospheric.
 */
export function AuthCardScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -6, y: px * 8 });
  }

  function handleLeave() {
    setTilt({ x: 0, y: 0 });
  }

  const stats = [
    { label: "Pipeline Value", value: "₹48.2L", accent: "chart-1" },
    { label: "Won This Month", value: "₹12.6L", accent: "chart-2" },
    { label: "Conversion Rate", value: "18.4%", accent: "chart-4" },
  ];

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative hidden lg:flex flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_20%_20%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_55%),radial-gradient(circle_at_80%_75%,color-mix(in_oklch,var(--chart-2)_14%,transparent),transparent_50%)]"
      style={{ perspective: 1400 }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom_right,transparent,var(--background))]" />

      <motion.div
        animate={{ rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ type: "spring", stiffness: 120, damping: 14 }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative z-10 w-[26rem]"
      >
        <motion.div
          style={{ transform: "translateZ(40px)" }}
          className="rounded-2xl border border-border/60 bg-card/90 glass-surface card-elevated p-6"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-sm text-muted-foreground">Sales Command Center</p>
          <h3 className="mt-1 text-2xl font-semibold tracking-tight">Every lead, one clear next step.</h3>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                style={{ transform: `translateZ(${20 + i * 10}px)` }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.08 }}
                className="rounded-xl bg-secondary/70 border border-border/60 p-3"
              >
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
                <p className="mt-1 text-lg font-semibold" style={{ color: `var(--${s.accent})` }}>
                  {s.value}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          style={{ transform: "translateZ(70px)" }}
          initial={{ opacity: 0, x: -16, y: 30 }}
          animate={{ opacity: 1, x: -28, y: 30 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="absolute -bottom-8 left-4 w-56 rounded-xl border border-border/60 bg-card/95 glass-surface card-elevated p-4"
        >
          <p className="text-[11px] text-muted-foreground">Deal moved to Negotiation</p>
          <p className="mt-1 text-sm font-medium">Bluewave Logistics · ₹12.0L</p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={{ width: "20%" }}
              animate={{ width: "75%" }}
              transition={{ duration: 1, delay: 0.6 }}
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
