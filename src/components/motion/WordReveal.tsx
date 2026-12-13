"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface WordRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  immediate?: boolean;
  delay?: number;
}

export function WordReveal({
  text,
  as: Tag = "h2",
  className = "",
  immediate = false,
  delay = 0,
}: WordRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = text.split(" ");

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;
      const targets = container.querySelectorAll(".wg-word-inner");
      if (!targets.length) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(targets, { yPercent: 0, opacity: 1 });
        return;
      }

      if (immediate) {
        gsap.fromTo(
          targets,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.68,
            delay,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "willChange",
          }
        );
      } else {
        gsap.fromTo(
          targets,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.68,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "willChange",
            scrollTrigger: {
              trigger: container,
              start: "top 92%",
              once: true,
            },
          }
        );
      }
    },
    { scope: containerRef, dependencies: [text, immediate, delay] }
  );

  return (
    <div ref={containerRef}>
      <Tag className={className} aria-label={text}>
        {words.map((word, idx) => (
          <span
            key={`${word}-${idx}`}
            className="mr-[0.28em] inline-block overflow-hidden align-bottom"
            aria-hidden="true"
          >
            <span className="wg-word-inner inline-block will-change-transform">
              {word}
            </span>
          </span>
        ))}
      </Tag>
    </div>
  );
}
