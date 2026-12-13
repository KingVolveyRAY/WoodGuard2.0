"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionConfig } from "motion/react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

const LENIS_OPTIONS = {
  autoRaf: false,
  lerp: 0.09,
  smoothWheel: true,
  syncTouch: false,
} as const;

function ScrollBridge() {
  const pathname = usePathname();
  const lenis = useLenis();

  const onScroll = useCallback(() => {
    ScrollTrigger.update();
  }, []);

  useLenis(onScroll);

  useEffect(() => {
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [pathname, lenis]);

  return null;
}

function LenisTicker({ lenisRef }: { lenisRef: React.RefObject<LenisRef | null> }) {
  useEffect(() => {
    const updateLenis = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(updateLenis);
    };
  }, [lenisRef]);

  return null;
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const [enableLenis, setEnableLenis] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setEnableLenis(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {enableLenis ? (
        <ReactLenis root ref={lenisRef} options={LENIS_OPTIONS}>
          <LenisTicker lenisRef={lenisRef} />
          <ScrollBridge />
          {children}
        </ReactLenis>
      ) : (
        <>{children}</>
      )}
    </MotionConfig>
  );
}
