"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BugBeetle,
  ClockCounterClockwise,
  Compass,
  DownloadSimple,
  Waves,
} from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import {
  formatShortTimeWIB,
  formatTimeWIB,
  getEventTypeLabel,
} from "@/lib/format";
import type { EventRecord, ReadingRecord } from "@/lib/types";

interface AnalyticsAndEventsProps {
  readings: ReadingRecord[];
  events: EventRecord[];
  range: "1h" | "24h" | "7d";
  onRangeChange: (next: "1h" | "24h" | "7d") => void;
  loadingReadings: boolean;
}

type EventFilter = "all" | "patrol" | "pest" | "pump";

export function AnalyticsAndEvents({
  readings,
  events,
  range,
  onRangeChange,
  loadingReadings,
}: AnalyticsAndEventsProps) {
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");

  const chartData = readings.map((r) => ({
    time: formatShortTimeWIB(r.created_at),
    suhu: r.temp_c !== null ? Number(r.temp_c.toFixed(1)) : null,
    udara: r.air_humidity_pct !== null ? Math.round(r.air_humidity_pct) : null,
    tanah: Math.round(r.soil_pct),
  }));

  const filteredEvents = events.filter((ev) => {
    if (eventFilter === "all") return true;
    if (eventFilter === "pest") return ev.type.includes("pest") || ev.type.includes("buzzer");
    if (eventFilter === "pump") return ev.type.includes("pump");
    if (eventFilter === "patrol") {
      return (
        ev.type.includes("mission") ||
        ev.type.includes("station") ||
        ev.type.includes("robot") ||
        ev.type.includes("line")
      );
    }
    return true;
  });

  return (
    <section
      aria-label="Grafik lingkungan dan log kejadian"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left 7 cols: Environmental Trend Chart */}
      <GlassCard hoverLift={false} className="p-6 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Analitik Sensor
            </p>
            <WordReveal
              as="h2"
              text="Grafik Suhu & Kelembapan"
              className="font-display mt-1 text-xl font-extrabold text-[var(--ink-primary)] sm:text-2xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Rentang waktu grafik"
              className="flex rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-bold"
            >
              {(
                [
                  { id: "1h", label: "1 Jam" },
                  { id: "24h", label: "24 Jam" },
                  { id: "7d", label: "7 Hari" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRangeChange(opt.id)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-3 transition-colors ${
                    range === opt.id
                      ? "bg-white text-emerald-900 shadow-sm dark:bg-emerald-500/25 dark:text-emerald-100"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <a
              href={`/api/readings?range=${range}&format=csv`}
              download
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
            >
              <DownloadSimple size={15} weight="bold" aria-hidden="true" />
              <span>CSV</span>
            </a>
          </div>
        </div>

        <div className="mt-5 h-72 w-full">
          {loadingReadings && chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--ink-secondary)]">
              Memuat grafik telemetri...
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] p-6 text-center">
              <p className="font-display font-bold text-[var(--ink-primary)]">
                Belum ada data grafik untuk rentang ini
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Aktifkan Simulasi Patroli atau kirim data dari ESP32 agar tren suhu dan kelembapan mulai terekam.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSoil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="time"
                  tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface-glass-strong)",
                    borderColor: "var(--border-glass)",
                    borderRadius: "14px",
                    color: "var(--ink-primary)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="tanah"
                  name="Kelembapan Tanah (%)"
                  stroke="#10b981"
                  strokeWidth={2.3}
                  fill="url(#gradSoil)"
                />
                <Area
                  type="monotone"
                  dataKey="suhu"
                  name="Suhu (°C)"
                  stroke="#d97706"
                  strokeWidth={2.2}
                  fill="url(#gradTemp)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Kelembapan Tanah (%)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Suhu Udara (°C)
          </span>
        </div>
      </GlassCard>

      {/* Right 5 cols: Live Event Log */}
      <GlassCard delay={0.06} hoverLift={false} className="flex flex-col p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Riwayat Aktivitas
            </p>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-[var(--ink-primary)]">
              Log Kejadian Terbaru
            </h2>
          </div>
          <ClockCounterClockwise
            size={22}
            weight="duotone"
            className="text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-bold">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "patrol", label: "Patroli" },
              { id: "pest", label: "Hama" },
              { id: "pump", label: "Pompa" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEventFilter(tab.id)}
              className={`min-h-[34px] cursor-pointer rounded-xl px-3 py-1 transition-colors ${
                eventFilter === tab.id
                  ? "bg-emerald-600 text-white"
                  : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-4 max-h-72 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {filteredEvents.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] p-4 text-center text-xs text-[var(--ink-secondary)]">
              Belum ada catatan kejadian pada kategori ini.
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const isAlert =
                ev.type.includes("pest") ||
                ev.type.includes("blocked") ||
                ev.type.includes("lost") ||
                ev.type.includes("failed");
              const isPump = ev.type.includes("pump");

              return (
                <div
                  key={ev.id}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-3"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isAlert
                        ? "bg-red-500/15 text-red-600 dark:text-red-400"
                        : isPump
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {isAlert ? (
                      <BugBeetle size={16} weight="duotone" aria-hidden="true" />
                    ) : isPump ? (
                      <Waves size={16} weight="duotone" aria-hidden="true" />
                    ) : (
                      <Compass size={16} weight="duotone" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ink-primary)]">
                        {getEventTypeLabel(ev.type)}
                      </span>
                      <span className="font-mono-num shrink-0 text-[11px] text-[var(--ink-muted)]">
                        {formatTimeWIB(ev.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-snug text-[var(--ink-secondary)]">
                      {ev.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </GlassCard>
    </section>
  );
}
