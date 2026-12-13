"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import {
  BugBeetle,
  Compass,
  Gauge,
  List,
  MoonStars,
  SlidersHorizontal,
  SunHorizon,
  X,
} from "@phosphor-icons/react";
import { useTheme } from "./ThemeProvider";
import type { HealthData } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/patroli", label: "Patroli", icon: Compass },
  { href: "/hama", label: "Deteksi Hama", icon: BugBeetle },
  { href: "/pengaturan", label: "Pengaturan", icon: SlidersHorizontal },
] as const;

export function AdaptiveNavbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthData | null>(null);

  const onLenisScroll = useCallback(({ scroll }: { scroll: number }) => {
    setScrolled(scroll > 34);
  }, []);

  useLenis(onLenisScroll);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 34);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (res.ok && active) {
          setHealth((await res.json()) as HealthData);
        }
      } catch {
        // Keep previous indicator on transient fetch failures
      }
    };
    void poll();
    const timer = setInterval(poll, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const robotOnline = health?.robot === "online";
  const cameraOnline = health?.camera === "online";

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div
        className={`mx-auto transition-[max-width,border-radius,padding,box-shadow,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? "max-w-6xl rounded-2xl wg-glass-strong px-4 py-2 shadow-xl"
            : "max-w-7xl rounded-3xl wg-glass px-4 py-3 sm:px-6"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Brand Lockup */}
          <Link
            href="/"
            className="group flex items-center gap-3 rounded-xl py-1 pr-2 transition-opacity hover:opacity-95"
          >
            <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-amber-700 p-1 shadow-md ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105">
              <img
                src="/brand/wogu-mascot.png"
                alt="Maskot Wogu WoodGuard"
                className="h-full w-full object-contain drop-shadow"
              />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-xl">
                  WoodGuard
                </span>
                <span className="rounded-md bg-emerald-600/15 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                  2.0
                </span>
              </div>
              {!scrolled && (
                <p className="hidden text-[11px] font-medium text-[var(--ink-secondary)] sm:block">
                  Patroli Tanaman Otomatis
                </p>
              )}
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-2xl bg-[var(--bg-subtle)]/75 p-1 md:flex"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === "/"
                  ? pathname === "/" || pathname.startsWith("/tanaman")
                  : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "text-emerald-900 dark:text-emerald-50"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="wg-nav-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm ring-1 ring-emerald-700/10 dark:bg-emerald-500/20 dark:ring-emerald-400/30"
                    />
                  )}
                  <Icon
                    size={18}
                    weight={isActive ? "duotone" : "regular"}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Live Status + Theme Switch + Mobile Menu */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 lg:flex">
              <span
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                  robotOnline
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-amber-600/25 bg-amber-500/10 text-amber-900 dark:text-amber-300"
                }`}
                title="Status koneksi telemetri robot"
              >
                <span className="relative flex h-2 w-2">
                  {robotOnline && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      robotOnline ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                </span>
                Robot {robotOnline ? "Online" : "Siaga"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                  cameraOnline
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-slate-500/20 bg-slate-500/10 text-[var(--ink-secondary)]"
                }`}
                title="Status koneksi kamera ESP32-CAM"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    cameraOnline ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                Kamera
              </span>
            </div>

            {/* Harmonious Dark/Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Aktifkan mode terang Botanical Mist"
                  : "Aktifkan mode gelap Nocturnal Conservatory"
              }
              title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              className="group relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-primary)] transition-[border-color,background-color,color,transform] duration-200 hover:border-emerald-500/40 hover:scale-[1.03] active:scale-95"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === "dark" ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.2 }}
                    className="text-amber-400"
                  >
                    <SunHorizon size={20} weight="duotone" aria-hidden="true" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 45, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -45, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.2 }}
                    className="text-emerald-800"
                  >
                    <MoonStars size={20} weight="duotone" aria-hidden="true" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-primary)] md:hidden"
            >
              {mobileOpen ? (
                <X size={20} weight="bold" aria-hidden="true" />
              ) : (
                <List size={20} weight="bold" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer (GPU-only opacity + transform) */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              aria-label="Navigasi seluler"
              className="md:hidden"
            >
              <div className="mt-3 space-y-1.5 border-t border-[var(--border-glass)] pt-3">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const isActive =
                    href === "/"
                      ? pathname === "/" || pathname.startsWith("/tanaman")
                      : pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? "bg-emerald-600/15 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <Icon size={20} weight={isActive ? "duotone" : "regular"} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
                <div className="flex flex-wrap gap-2 pt-2 text-xs">
                  <span className="rounded-lg border border-[var(--border-glass)] px-2.5 py-1 text-[var(--ink-secondary)]">
                    Robot: <strong className="text-[var(--ink-primary)]">{robotOnline ? "Online" : "Siaga"}</strong>
                  </span>
                  <span className="rounded-lg border border-[var(--border-glass)] px-2.5 py-1 text-[var(--ink-secondary)]">
                    Kamera: <strong className="text-[var(--ink-primary)]">{cameraOnline ? "Online" : "Offline"}</strong>
                  </span>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
