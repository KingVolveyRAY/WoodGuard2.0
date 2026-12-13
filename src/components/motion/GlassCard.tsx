"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  hoverLift?: boolean;
  strong?: boolean;
}

const SNAPPY_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 28,
};

export function GlassCard({
  children,
  className = "",
  delay = 0,
  hoverLift = true,
  strong = false,
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        ...SNAPPY_SPRING,
        delay,
      }}
      whileHover={
        hoverLift
          ? {
              y: -3,
              transition: SNAPPY_SPRING,
            }
          : undefined
      }
      className={`${strong ? "wg-glass-strong" : "wg-glass"} ${
        hoverLift ? "wg-glass-interactive" : ""
      } rounded-3xl ${className}`}
    >
      {children}
    </motion.div>
  );
}
