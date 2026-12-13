"use client";

import {
  BellRinging,
  BellSlash,
  BugBeetle,
  Drop,
  DropHalfBottom,
  ShieldCheck,
  Thermometer,
  Waves,
} from "@phosphor-icons/react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { GlassCard } from "@/components/motion/GlassCard";
import { formatTimeWIB } from "@/lib/format";
import type { OverviewData } from "@/lib/types";

interface TelemetryCardsProps {
  overview: OverviewData | null;
  busyAction: string | null;
  onPumpModeChange: (mode: "auto" | "manual") => void;
  onPumpToggle: (nextOn: boolean) => void;
  onMuteBuzzer: () => void;
}

export function TelemetryCards({
  overview,
  busyAction,
  onPumpModeChange,
  onPumpToggle,
  onMuteBuzzer,
}: TelemetryCardsProps) {
  const tempDisplay =
    overview?.temp_c !== null && overview?.temp_c !== undefined
      ? `${overview.temp_c.toFixed(1)}°C`
      : "-";
  const humidityDisplay =
    overview?.air_humidity_pct !== null && overview?.air_humidity_pct !== undefined
      ? `${Math.round(overview.air_humidity_pct)}%`
      : "-";

  const soilPct = overview?.soil_valid ? overview.soil_pct : null;
  const soilLabel = overview?.soil_label;

  return (
    <section
      aria-label="Telemetri sensor terkini"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Suhu & Kelembapan Udara (DHT11) + Sparkline */}
      <GlassCard delay={0.03} className="flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Suhu Udara (DHT11)
            </p>
            <p className="font-mono-num mt-1.5 text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
              {tempDisplay}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400">
            <Thermometer size={24} weight="duotone" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-3 h-12 w-full">
          {overview && overview.sparkline_temp.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.sparkline_temp}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#d97706"
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center text-xs text-[var(--ink-muted)]">
              Menunggu tren 30 menit...
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-glass)] pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
            <Drop size={15} weight="duotone" className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Udara: <span className="font-mono-num">{humidityDisplay}</span>
          </span>
          <span className="font-mono-num text-[var(--ink-secondary)]">
            {formatTimeWIB(overview?.last_telemetry_at)}
          </span>
        </div>
      </GlassCard>

      {/* 2. Kelembapan Tanah (Soil Capacitive) with Moisture Gauge */}
      <GlassCard delay={0.07} className="flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Kelembapan Tanah
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p className="font-mono-num text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                {soilPct !== null ? `${Math.round(soilPct)}%` : "-"}
              </p>
              {soilLabel && (
                <span
                  className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                    soilLabel === "Kering"
                      ? "bg-amber-500/18 text-amber-800 dark:text-amber-300"
                      : soilLabel === "Basah"
                        ? "bg-emerald-600/20 text-emerald-900 dark:text-emerald-200"
                        : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                  }`}
                >
                  {soilLabel}
                </span>
              )}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
            <DropHalfBottom size={24} weight="duotone" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-950/10 dark:bg-emerald-100/10">
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-500 ${
                soilLabel === "Kering"
                  ? "bg-gradient-to-r from-amber-600 to-amber-400"
                  : "bg-gradient-to-r from-emerald-600 to-emerald-400"
              }`}
              style={{
                transform: `scaleX(${
                  soilPct !== null ? Math.min(1, Math.max(0.04, soilPct / 100)) : 0
                })`,
              }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>Kering</span>
            <span>Lembap</span>
            <span>Basah</span>
          </div>
        </div>

        <div className="mt-3 border-t border-[var(--border-glass)] pt-3 text-xs text-[var(--ink-secondary)]">
          {overview?.soil_valid
            ? `Valid di ${overview.active_plant ?? "stasiun"} (ADC ${overview.soil_raw ?? "-"})`
            : "Menunggu robot stabil di tanaman"}
        </div>
      </GlassCard>

      {/* 3. Status Pompa + Interlock & Mode Switch */}
      <GlassCard delay={0.11} className="flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Status Pompa Relay
            </p>
            <p
              className={`font-display mt-1.5 text-2xl font-extrabold ${
                overview?.pump_on
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--ink-primary)]"
              }`}
            >
              {overview?.pump_on ? "NYALA" : "MATI"}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
              overview?.pump_on
                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                : "bg-slate-500/12 text-[var(--ink-secondary)]"
            }`}
          >
            <Waves size={24} weight="duotone" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => onPumpModeChange("auto")}
            disabled={busyAction === "pump"}
            className={`min-h-[36px] flex-1 cursor-pointer rounded-lg transition-[background-color,color,box-shadow] duration-200 ${
              (overview?.pump_mode ?? "auto") === "auto"
                ? "bg-white text-emerald-900 shadow-sm dark:bg-emerald-500/25 dark:text-emerald-100"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Auto
          </button>
          <button
            type="button"
            onClick={() => onPumpModeChange("manual")}
            disabled={busyAction === "pump"}
            className={`min-h-[36px] flex-1 cursor-pointer rounded-lg transition-[background-color,color,box-shadow] duration-200 ${
              overview?.pump_mode === "manual"
                ? "bg-white text-emerald-900 shadow-sm dark:bg-emerald-500/25 dark:text-emerald-100"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Manual
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onPumpToggle(!overview?.pump_on)}
            disabled={
              busyAction === "pump" ||
              (!overview?.pump_on && Boolean(overview?.pump_blocked_reason))
            }
            className={`min-h-[40px] w-full cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition-[background-color,color,transform] duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
              overview?.pump_on
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {overview?.pump_on
              ? `Matikan Pompa (Sisa ${overview.pump_remaining_s} dtk)`
              : "Nyalakan Pompa Manual"}
          </button>
          {overview?.pump_blocked_reason && !overview.pump_on && (
            <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
              Interlock: {overview.pump_blocked_reason}
            </p>
          )}
        </div>
      </GlassCard>

      {/* 4. Status Hama & Buzzer Alert */}
      <GlassCard
        delay={0.15}
        className={`flex flex-col justify-between p-5 ${
          overview?.pest_active
            ? "ring-2 ring-red-500/60 dark:ring-red-400/60"
            : ""
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Deteksi Hama &amp; Buzzer
            </p>
            <p
              className={`font-display mt-1.5 text-2xl font-extrabold ${
                overview?.pest_active
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {overview?.pest_active ? "TERDETEKSI" : "AMAN"}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
              overview?.pest_active
                ? "animate-pulse bg-red-500/20 text-red-600 dark:text-red-400"
                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {overview?.pest_active ? (
              <BugBeetle size={24} weight="fill" aria-hidden="true" />
            ) : (
              <ShieldCheck size={24} weight="duotone" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="mt-3 space-y-1 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Label / Skor</span>
            <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
              {overview?.pest_active && overview.pest_label
                ? `${overview.pest_label} (${Math.round((overview.pest_confidence ?? 0) * 100)}%)`
                : "Tidak terdeteksi"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Buzzer Alarm</span>
            <span
              className={`inline-flex items-center gap-1 font-bold ${
                overview?.buzzer_on
                  ? "text-red-600 dark:text-red-400"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              <BellRinging size={14} weight="fill" aria-hidden="true" />
              {overview?.buzzer_on
                ? "Aktif"
                : overview?.buzzer_muted_until
                  ? "Dibisukan"
                  : "Mati"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onMuteBuzzer}
          disabled={busyAction === "mute" || !overview?.buzzer_on}
          className="mt-3 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)] transition-[border-color,background-color,transform] duration-200 hover:border-amber-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <BellSlash size={15} weight="duotone" aria-hidden="true" />
          <span>Bisukan Buzzer (60 dtk)</span>
        </button>
      </GlassCard>
    </section>
  );
}
