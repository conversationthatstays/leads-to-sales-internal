"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

export function AmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    const isDark = resolvedTheme === "dark";

    // Particles configuration
    const particleCount = Math.min(width > 768 ? 45 : 20, 60);
    const particles: Array<{
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      radius: number;
      color: string;
      alpha: number;
    }> = [];

    const colors = isDark
      ? ["#6366f1", "#8b5cf6", "#3b82f6", "#10b981", "#ec4899"]
      : ["#4f46e5", "#7c3aed", "#2563eb", "#059669", "#db2777"];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random() * 400 + 100,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        vz: (Math.random() - 0.5) * 0.2,
        radius: Math.random() * 2 + 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: Math.random() * 0.4 + 0.15,
      });
    }

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener("mousemove", handleMouseMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw subtle background radial gradient that follows mouse
      const gradient = ctx.createRadialGradient(
        mouseX,
        mouseY,
        50,
        mouseX,
        mouseY,
        width * 0.6
      );
      if (isDark) {
        gradient.addColorStop(0, "rgba(99, 102, 241, 0.06)");
        gradient.addColorStop(0.5, "rgba(139, 92, 246, 0.02)");
        gradient.addColorStop(1, "transparent");
      } else {
        gradient.addColorStop(0, "rgba(99, 102, 241, 0.035)");
        gradient.addColorStop(0.5, "rgba(59, 130, 246, 0.015)");
        gradient.addColorStop(1, "transparent");
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Connect near particles
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];

        // Subtle mouse attraction
        const dxMouse = mouseX - p1.x;
        const dyMouse = mouseY - p1.y;
        const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
        if (distMouse < 250) {
          p1.x += (dxMouse / distMouse) * 0.15;
          p1.y += (dyMouse / distMouse) * 0.15;
        }

        // Update positions
        p1.x += p1.vx;
        p1.y += p1.vy;
        p1.z += p1.vz;

        if (p1.x < 0) p1.x = width;
        if (p1.x > width) p1.x = 0;
        if (p1.y < 0) p1.y = height;
        if (p1.y > height) p1.y = 0;
        if (p1.z < 50 || p1.z > 500) p1.vz *= -1;

        // Draw particle with depth scaling
        const scale = 300 / p1.z;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.radius * scale, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.globalAlpha = p1.alpha * Math.min(1, scale);
        ctx.fill();

        // Connect particles
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = p1.color;
            ctx.globalAlpha = (1 - dist / 130) * 0.15;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [resolvedTheme]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-70 transition-opacity duration-700"
    />
  );
}
