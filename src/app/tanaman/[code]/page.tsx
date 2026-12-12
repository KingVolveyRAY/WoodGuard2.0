"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BugBeetle,
  DropHalfBottom,
  MapPin,
  Thermometer,
} from "@phosphor-icons/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import {
  formatDateTimeWIB,
  formatRelativeID,
  formatShortTimeWIB,
} from "@/lib/format";
import type { DetectionRecord, PlantWithState, ReadingRecord } from "@/lib/types";

export default function PlantDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const [plant, setPlant] = useState<PlantWithState | null>(null);
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [detections, setDetections] = useState<DetectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, rRes, dRes] = await Promise.all([
        fetch(`/api/plants/${encodeURIComponent(code)}`, { cache: "no-store" }),
        fetch(`/api/plants/${encodeURIComponent(code)}/readings?limit=120`, {
          cache: "no-store",
        }),
        fetch(`/api/detections?plant=${encodeURIComponent(code)}&limit=12`, {
          cache: "no-store",
        }),
      ]);
      if (!pRes.ok) {
        throw new Error(`Tanaman ${code.toUpperCase()} tidak ditemukan`);
      }
      const [pData, rData, dData] = await Promise.all([
        pRes.json(),
        rRes.json(),
        dRes.json(),
      ]);
      setPlant(pData as PlantWithState);
      setReadings(Array.isArray(rData) ? (rData as ReadingRecord[]) : []);
      setDetections(Array.isArray(dData?.items) ? (dData.items as DetectionRecord[]) : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data tanaman");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const chartData = readings.map((r) => ({
    time: formatShortTimeWIB(r.created_at),
    suhu: r.temp_c !== null ? Number(r.temp_c.toFixed(1)) : null,
    tanah: Math.round(r.soil_pct),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
        >
          <ArrowLeft size={15} weight="bold" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-5">
          <div className="wg-glass h-40 animate-pulse rounded-3xl" />
          <div className="wg-glass h-72 animate-pulse rounded-3xl" />
        </div>
      ) : error || !plant ? (
        <GlassCard hoverLift={false} className="p-10 text-center">
          <p className="font-display text-xl font-bold text-[var(--ink-primary)]">
            {error || "Tanaman tidak ditemukan"}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            Ke Dashboard Utama
          </Link>
        </GlassCard>
      ) : (
        <>
          <GlassCard strong hoverLift={false} className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 font-mono-num text-lg font-extrabold text-white shadow-md">
                  {plant.code}
                </span>
                <div>
                  <WordReveal
                    as="h1"
                    immediate
                    text={plant.name}
                    className="font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl"
                  />
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
                    <MapPin size={15} aria-hidden="true" />
                    <span>
                      {plant.location || "Lokasi belum diatur"} · Diperiksa{" "}
                      {formatRelativeID(plant.state.last_reading_at)}
                    </span>
                  </p>
                </div>
              </div>

              <span
                className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                  plant.state.status === "Perlu perhatian"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-200"
                    : plant.state.status === "Normal"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                      : "border-slate-400/30 bg-slate-500/10 text-[var(--ink-secondary)]"
                }`}
              >
                Status: {plant.state.status}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-[var(--bg-subtle)]/80 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  <DropHalfBottom size={16} weight="duotone" className="text-emerald-600" aria-hidden="true" />
                  Kelembapan Tanah
                </p>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-[var(--ink-primary)]">
                  {plant.state.soil_pct !== null
                    ? `${Math.round(plant.state.soil_pct)}%`
                    : "-"}
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-subtle)]/80 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  <Thermometer size={16} weight="duotone" className="text-amber-600" aria-hidden="true" />
                  Suhu Sekitar
                </p>
                <p className="font-mono-num mt-2 text-2xl font-extrabold text-[var(--ink-primary)]">
                  {plant.state.temp_c !== null
                    ? `${plant.state.temp_c.toFixed(1)}°C`
                    : "-"}
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-subtle)]/80 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  <BugBeetle size={16} weight="duotone" className="text-red-500" aria-hidden="true" />
                  Status Hama
                </p>
                <p className="mt-2 text-xl font-extrabold text-[var(--ink-primary)]">
                  {plant.state.pest_detected === true
                    ? `Terdeteksi (${plant.state.pest_label ?? "hama"})`
                    : plant.state.pest_detected === false
                      ? "Tidak terdeteksi"
                      : "Belum diperiksa"}
                </p>
              </div>
            </div>
          </GlassCard>

          <GlassCard hoverLift={false} className="p-6">
            <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
              Grafik Riwayat Sensor {plant.code}
            </h2>
            <div className="mt-4 h-72 w-full">
              {chartData.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[var(--border-glass)] text-sm text-[var(--ink-secondary)]">
                  Belum ada riwayat pembacaan valid untuk tanaman ini.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="time" tick={{ fill: "var(--chart-axis)", fontSize: 11 }} />
                    <YAxis tick={{ fill: "var(--chart-axis)", fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface-glass-strong)",
                        borderColor: "var(--border-glass)",
                        borderRadius: "12px",
                        color: "var(--ink-primary)",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="tanah"
                      name="Tanah (%)"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.22}
                    />
                    <Area
                      type="monotone"
                      dataKey="suhu"
                      name="Suhu (°C)"
                      stroke="#d97706"
                      fill="#d97706"
                      fillOpacity={0.18}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </GlassCard>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <GlassCard hoverLift={false} className="p-6">
              <h2 className="font-display text-lg font-extrabold text-[var(--ink-primary)]">
                Tabel Bacaan Sensor Terbaru
              </h2>
              <div className="mt-4 overflow-x-auto">
                {readings.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-secondary)]">
                    Belum ada catatan bacaan.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--border-glass)] text-[var(--ink-secondary)]">
                      <tr>
                        <th className="py-2 pr-3">Waktu (WIB)</th>
                        <th className="py-2 pr-3">Tanah</th>
                        <th className="py-2 pr-3">Suhu</th>
                        <th className="py-2">Pompa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-glass)] font-mono-num">
                      {readings
                        .slice(-15)
                        .reverse()
                        .map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">
                              {formatDateTimeWIB(r.created_at)}
                            </td>
                            <td className="py-2.5 pr-3 font-bold text-[var(--ink-primary)]">
                              {Math.round(r.soil_pct)}%
                            </td>
                            <td className="py-2.5 pr-3">
                              {r.temp_c !== null ? `${r.temp_c.toFixed(1)}°C` : "-"}
                            </td>
                            <td className="py-2.5">{r.pump_on ? "NYALA" : "MATI"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </GlassCard>

            <GlassCard hoverLift={false} className="p-6">
              <h2 className="font-display text-lg font-extrabold text-[var(--ink-primary)]">
                Riwayat Deteksi Hama ({plant.code})
              </h2>
              <div className="mt-4 space-y-3">
                {detections.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-secondary)]">
                    Belum ada catatan deteksi hama untuk tanaman ini.
                  </p>
                ) : (
                  detections.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[var(--ink-primary)]">
                          {d.detected
                            ? `Terdeteksi: ${d.label ?? "Hama"}`
                            : "Aman (Tidak terdeteksi)"}
                        </p>
                        <p className="mt-0.5 text-[var(--ink-secondary)]">
                          {formatDateTimeWIB(d.created_at)} · Sumber: {d.source}
                        </p>
                      </div>
                      <span
                        className={`font-mono-num rounded-lg px-2.5 py-1 font-bold ${
                          d.detected
                            ? "bg-red-500/15 text-red-700 dark:text-red-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {Math.round(d.confidence * 100)}%
                      </span>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
