"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface Card3DProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glare?: boolean;
  onClick?: () => void;
}

/**
 * High-performance, lightweight card container with smooth CSS acceleration.
 * Replaces expensive JavaScript spring/tilt physics for instant rendering.
 */
export function Card3D({
  children,
  className,
  onClick,
  ...props
}: Card3DProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "relative rounded-2xl cursor-pointer select-none transition-all duration-150 hover:-translate-y-1 hover:shadow-md",
        className
      )}
      {...props}
    >
      <div className="relative h-full w-full rounded-2xl">
        {children}
      </div>
    </div>
  );
}
