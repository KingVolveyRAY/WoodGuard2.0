"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowCounterClockwise,
  BugBeetle,
  CheckCircle,
  HouseLine,
  Pause,
  Play,
  Robot,
  SlidersHorizontal,
  Sparkle,
} from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import { formatRelativeID, getMissionStateLabel, getNavStateLabel } from "@/lib/format";
import type { ActiveMissionData, HealthData, OverviewData } from "@/lib/types";

interface PatrolCommandHeroProps {
  overview: OverviewData | null;
  mission: ActiveMissionData | null;
  health: HealthData | null;
  route: string[];
  busyAction: string | null;
  simRunning: boolean;
  onStartMission: () => void;
  onPauseMission: () => void;
  onResumeMission: () => void;
  onReturnHome: () => void;
  onToggleSim: () => void;
  onToggleMockPest: () => void;
}

function getWoguMessage(
  overview: OverviewData | null,
  mission: ActiveMissionData | null,
  simRunning: boolean
): string {
  if (!overview) {
    return "Menghubungkan ke database Neon Postgres untuk membaca kondisi kebun...";
  }
  if (overview.pest_active) {
    return `Siaga! Hama (${overview.pest_label ?? "terdeteksi"}) muncul${
      overview.active_plant ? ` di ${overview.active_plant}` : ""
    }. Buzzer aktif dan notifikasi sudah dicatat.`;
  }
  if (overview.pump_on) {
    return `Sedang menyiram ${overview.active_plant ?? "tanaman"} secara otomatis sampai kelembapan tanah kembali optimal.`;
  }
  if (overview.nav_state === "at_station" && overview.active_plant) {
    return `Berhenti di ${overview.active_plant}. Sensor tanah, DHT11, dan kamera sedang memeriksa kondisi tanaman.`;
  }
  if (mission && (mission.state === "running" || mission.state === "starting")) {
    return `Patroli #${mission.id} berjalan (${mission.stations_done}/${mission.stations_total} selesai). Mengikuti garis menuju titik berikutnya.`;
  }
  if (mission && mission.state === "paused") {
    return "Patroli sedang dijeda. Motor berhenti aman dan siap dilanjutkan kapan saja.";
  }
  if (simRunning) {
    return "Mode simulasi aktif! Tekan Mulai Patroli untuk melihat saya memeriksa setiap tanaman secara otomatis.";
  }
  return "Saya Wogu, robot patroli WoodGuard. Siap berkeliling memeriksa kelembapan tanah, suhu, dan hama tanaman Anda.";
}

export function PatrolCommandHero({
  overview,
  mission,
  health,
  route,
  busyAction,
  simRunning,
  onStartMission,
  onPauseMission,
  onResumeMission,
  onReturnHome,
  onToggleSim,
  onToggleMockPest,
}: PatrolCommandHeroProps) {
  const displayRoute = mission?.route?.length ? mission.route : route;
  const navState = overview?.nav_state ?? "offline";
  const activeStationIdx = overview?.station_index ?? 0;

  const progressPct =
    mission && mission.stations_total > 0
      ? Math.round((mission.stations_done / mission.stations_total) * 100)
      : 0;

  const woguSpeech = getWoguMessage(overview, mission, simRunning);

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 7 cols: Operational Command & Animated Patrol Route */}
      <GlassCard strong hoverLift={false} className="p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-600/12 px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Status Robot: {getNavStateLabel(navState, overview?.active_plant)}</span>
          </div>

          <span className="font-mono-num text-xs text-[var(--ink-secondary)]">
            Update terakhir: {formatRelativeID(overview?.last_telemetry_at)}
          </span>
        </div>

        <div className="mt-4">
          <WordReveal
            as="h1"
            immediate
            text="Kendali Patroli Tanaman Real-Time"
            className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]"
          />
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
            Pantau suhu udara, kelembapan tanah, penyiraman otomatis berinterlock, dan deteksi hama kamera dalam satu dek kendali berbasis Neon Postgres.
          </p>
        </div>

        {/* Interactive Animated Route Visualizer */}
        <div className="mt-6 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)]/75 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-[var(--ink-secondary)]">
              Lintasan Patroli Aktif
            </span>
            <span className="font-mono-num text-[var(--ink-primary)]">
              {mission
                ? `Misi #${mission.id} · ${getMissionStateLabel(mission.state)} (${mission.stations_done}/${mission.stations_total})`
                : `${displayRoute.length} titik tanaman siap`}
            </span>
          </div>

          {/* Route Nodes */}
          <div className="relative mt-5 flex items-center justify-between gap-1.5 pb-1 pt-2 sm:gap-2">
            {/* Connecting Line (GPU scaleX, never width) */}
            <div
              aria-hidden="true"
              className="absolute right-6 left-6 top-[26px] h-1 overflow-hidden rounded-full bg-emerald-950/12 dark:bg-emerald-100/12"
            >
              <motion.div
                className="relative h-full w-full origin-left overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 to-amber-500"
                initial={{ scaleX: 0 }}
                animate={{
                  scaleX:
                    displayRoute.length > 0
                      ? Math.min(1, activeStationIdx / displayRoute.length)
                      : 0,
                }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
              >
                <span className="animate-shimmer-sweep absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              </motion.div>
            </div>

            {/* HOME Node */}
            <div className="relative z-10 flex flex-1 flex-col items-center gap-1.5">
              <div
                className={`relative flex h-10 w-10 items-center justify-center rounded-2xl border text-xs font-bold transition-[background-color,border-color,color,box-shadow] duration-200 ${
                  activeStationIdx === 0 && navState !== "offline"
                    ? "border-emerald-500 bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                    : "border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-primary)]"
                }`}
              >
                {activeStationIdx === 0 && navState === "idle_home" && (
                  <span className="animate-sonar absolute inset-0 rounded-2xl border-2 border-emerald-400" />
                )}
                <HouseLine size={18} weight="duotone" aria-hidden="true" />
              </div>
              <span className="font-mono-num text-[11px] font-bold text-[var(--ink-primary)]">
                HOME
              </span>
            </div>

            {/* Station Nodes */}
            {displayRoute.map((code, i) => {
              const stationNum = i + 1;
              const stopInfo = mission?.stops_progress?.[i];
              const isDone = stopInfo?.status === "done";
              const isCurrent =
                activeStationIdx === stationNum &&
                (navState === "at_station" || navState === "following");

              return (
                <Link
                  key={code}
                  href={`/tanaman/${code}`}
                  className="group relative z-10 flex flex-1 flex-col items-center gap-1.5"
                >
                  <div
                    className={`relative flex h-10 w-10 items-center justify-center rounded-2xl border font-mono-num text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-200 group-hover:scale-105 ${
                      isCurrent
                        ? "border-amber-500 bg-gradient-to-br from-emerald-600 to-amber-600 text-white shadow-lg"
                        : isDone
                          ? "border-emerald-500/40 bg-emerald-500/18 text-emerald-800 dark:text-emerald-200"
                          : "border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {isCurrent && (
                      <span className="animate-sonar absolute inset-0 rounded-2xl border-2 border-amber-400" />
                    )}
                    {isDone ? (
                      <CheckCircle size={18} weight="fill" aria-hidden="true" />
                    ) : (
                      code
                    )}
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
                    {code}
                  </span>
                </Link>
              );
            })}
          </div>

          {mission && (
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-50/10">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                  animate={{ scaleX: Math.min(1, progressPct / 100) }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Mission Control Action Buttons */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {!mission ? (
            <button
              type="button"
              onClick={onStartMission}
              disabled={busyAction !== null || displayRoute.length === 0}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition-[background-color,box-shadow,transform] duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play size={18} weight="fill" aria-hidden="true" />
              <span>
                {busyAction === "start" ? "Memulai Patroli..." : "Mulai Patroli"}
              </span>
            </button>
          ) : (
            <>
              {mission.state === "paused" ? (
                <button
                  type="button"
                  onClick={onResumeMission}
                  disabled={busyAction !== null}
                  className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-[background-color,box-shadow,transform] duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
                >
                  <Play size={18} weight="fill" aria-hidden="true" />
                  <span>Lanjut</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPauseMission}
                  disabled={busyAction !== null || mission.state === "returning"}
                  className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-[background-color,box-shadow,transform] duration-200 hover:bg-amber-700 active:scale-[0.98] disabled:opacity-50"
                >
                  <Pause size={18} weight="fill" aria-hidden="true" />
                  <span>Jeda</span>
                </button>
              )}

              <button
                type="button"
                onClick={onReturnHome}
                disabled={busyAction !== null || mission.state === "returning"}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-5 py-3 text-sm font-bold text-[var(--ink-primary)] transition-[border-color,background-color,transform] duration-200 hover:border-emerald-500/40 active:scale-[0.98] disabled:opacity-50"
              >
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
                <span>Kembali ke Home</span>
              </button>
            </>
          )}
        </div>

        {/* Interactive Demo Mode Controls (PRD FR-14 & §12.2) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-emerald-700/25 bg-emerald-600/[0.05] px-4 py-3 dark:border-emerald-400/25 dark:bg-emerald-400/[0.06]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
            <Robot size={17} weight="duotone" className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              Mode Demo ({health?.detector_mode === "yolov8" ? "YOLOv8" : "Simulator Tanpa Hardware"})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSim}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,transform] duration-200 active:scale-95 ${
                simRunning
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-primary)] hover:border-emerald-500/50"
              }`}
            >
              <Sparkle size={14} weight="fill" aria-hidden="true" />
              <span>{simRunning ? "Simulasi Aktif" : "Aktifkan Simulasi"}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMockPest}
              disabled={busyAction === "mock-pest"}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,transform] duration-200 active:scale-95 ${
                overview?.pest_active
                  ? "bg-red-600 text-white shadow-sm hover:bg-red-700"
                  : "border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--ink-primary)] hover:border-red-500/40"
              }`}
            >
              <BugBeetle size={14} weight="fill" aria-hidden="true" />
              <span>
                {overview?.pest_active ? "Matikan Simulasi Hama" : "Simulasikan Hama"}
              </span>
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Right 5 cols: Wogu Mascot Live Companion Deck */}
      <GlassCard
        delay={0.08}
        className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Pendamping Patroli
            </p>
            <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
              Wogu Rover Unit-01
            </h2>
          </div>
          <Link
            href="/pengaturan"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
          >
            <SlidersHorizontal size={15} weight="duotone" aria-hidden="true" />
            <span>Atur Rute</span>
          </Link>
        </div>

        {/* Floating Animated Mascot Stage */}
        <div className="relative my-4 flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-500/12 via-transparent to-amber-600/10 py-5">
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
            whileHover={{ scale: 1.06, rotate: [-1, 2, 0] }}
            className="relative"
          >
            <img
              src="/brand/wogu-mascot.png"
              alt="Maskot Wogu WoodGuard 2.0"
              className="h-44 w-44 object-contain drop-shadow-[0_18px_22px_rgba(6,95,70,0.28)] sm:h-48 sm:w-48"
            />
          </motion.div>

          {/* Status Metrics Strip */}
          <div className="mt-3 flex flex-wrap justify-center gap-2 font-mono-num text-[11px] font-semibold">
            <span className="rounded-lg border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2.5 py-1 text-[var(--ink-primary)]">
              Wi-Fi: {overview?.rssi ? `${overview.rssi} dBm` : "Siaga"}
            </span>
            <span className="rounded-lg border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2.5 py-1 text-[var(--ink-primary)]">
              Jarak Depan: {overview?.obstacle_cm ? `${overview.obstacle_cm} cm` : "Bebas"}
            </span>
          </div>
        </div>

        {/* Live Dynamic Speech Bubble */}
        <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-4">
          <p className="text-sm leading-relaxed font-medium text-[var(--ink-primary)]">
            &ldquo;{woguSpeech}&rdquo;
          </p>
        </div>
      </GlassCard>
    </section>
  );
}
