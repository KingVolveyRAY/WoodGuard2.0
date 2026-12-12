"use client";

import Link from "next/link";
import {
  ArrowRight,
  BugBeetle,
  DropHalfBottom,
  Leaf,
  MapPin,
  Thermometer,
  WarningCircle,
} from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import { formatRelativeID } from "@/lib/format";
import type { PlantWithState } from "@/lib/types";

interface PlantMonitorGridProps {
  plants: PlantWithState[];
  activePlantCode: string | null;
  loading: boolean;
}

export function PlantMonitorGrid({
  plants,
  activePlantCode,
  loading,
}: PlantMonitorGridProps) {
  return (
    <section aria-label="Monitoring kondisi tanaman" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Ringkasan Per Stasiun
          </p>
          <WordReveal
            as="h2"
            text="Monitoring Kondisi Tanaman"
            className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
          />
        </div>
        <Link
          href="/pengaturan"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
        >
          <span>Kelola Daftar Tanaman</span>
          <ArrowRight size={14} weight="bold" aria-hidden="true" />
        </Link>
      </div>

      {loading && plants.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="wg-glass h-56 animate-pulse rounded-3xl p-6"
            />
          ))}
        </div>
      ) : plants.length === 0 ? (
        <GlassCard hoverLift={false} className="p-10 text-center">
          <Leaf
            size={40}
            weight="duotone"
            className="mx-auto text-emerald-600/60"
            aria-hidden="true"
          />
          <p className="mt-3 font-display text-lg font-bold text-[var(--ink-primary)]">
            Belum ada tanaman terdaftar
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Tambahkan tanaman pertama Anda di halaman Pengaturan untuk mulai berpatroli.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plants.map((plant, idx) => {
            const st = plant.state;
            const isBeingInspected = activePlantCode === plant.code;
            const hasPest = st.pest_detected === true;
            const needsAttention = st.status === "Perlu perhatian";

            const statusBadgeClass = hasPest
              ? "bg-red-600/15 text-red-700 border-red-500/30 dark:bg-red-500/20 dark:text-red-300"
              : needsAttention
                ? "bg-amber-500/18 text-amber-900 border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-300"
                : st.status === "Normal"
                  ? "bg-emerald-500/15 text-emerald-800 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-slate-500/12 text-[var(--ink-secondary)] border-slate-400/25";

            return (
              <GlassCard
                key={plant.id}
                delay={idx * 0.05}
                className={`flex flex-col justify-between p-6 ${
                  isBeingInspected
                    ? "ring-2 ring-emerald-500/70"
                    : hasPest
                      ? "ring-1 ring-red-500/45"
                      : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 font-mono-num text-sm font-extrabold text-white shadow-sm">
                        {plant.code}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--ink-primary)]">
                          {plant.name}
                        </h3>
                        <p className="flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
                          <MapPin size={12} aria-hidden="true" />
                          <span>
                            {plant.location ||
                              (plant.route_order
                                ? `Urutan rute #${plant.route_order}`
                                : "Di luar rute patroli")}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${statusBadgeClass}`}
                    >
                      {needsAttention && (
                        <WarningCircle size={13} weight="fill" aria-hidden="true" />
                      )}
                      {st.status}
                    </span>
                  </div>

                  {/* Required PRD §3 metrics block */}
                  <dl className="mt-5 space-y-2.5 rounded-2xl bg-[var(--bg-subtle)]/75 p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="flex items-center gap-2 text-[var(--ink-secondary)]">
                        <DropHalfBottom size={16} weight="duotone" className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        Kelembapan tanah
                      </dt>
                      <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                        {st.soil_pct !== null ? `${Math.round(st.soil_pct)}%` : "-"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between">
                      <dt className="flex items-center gap-2 text-[var(--ink-secondary)]">
                        <Thermometer size={16} weight="duotone" className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        Suhu sekitar
                      </dt>
                      <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                        {st.temp_c !== null ? `${st.temp_c.toFixed(1)}°C` : "-"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between">
                      <dt className="flex items-center gap-2 text-[var(--ink-secondary)]">
                        <BugBeetle size={16} weight="duotone" className={hasPest ? "text-red-500" : "text-[var(--ink-secondary)]"} aria-hidden="true" />
                        Hama
                      </dt>
                      <dd
                        className={`font-semibold ${
                          hasPest
                            ? "text-red-600 dark:text-red-400"
                            : st.pest_detected === false
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-[var(--ink-secondary)]"
                        }`}
                      >
                        {st.pest_detected === true
                          ? "Terdeteksi"
                          : st.pest_detected === false
                            ? "Tidak terdeteksi"
                            : "Belum diperiksa"}
                      </dd>
                    </div>
                  </dl>

                  {st.reasons.length > 0 && (
                    <p className="mt-3 text-xs font-semibold text-amber-900 dark:text-amber-300">
                      Catatan: {st.reasons.join("; ")}
                    </p>
                  )}
                  {st.incomplete && (
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      Pemeriksaan tidak lengkap (batas waktu tercapai)
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-glass)] pt-3.5 text-xs">
                  <span className="text-[var(--ink-secondary)]">
                    Diperiksa: {formatRelativeID(st.last_reading_at)}
                  </span>
                  <Link
                    href={`/tanaman/${plant.code}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 font-bold text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400"
                  >
                    <span>Detail</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </Link>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
