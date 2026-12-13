"use client";

import { useCallback, useEffect, useState } from "react";
import { Compass, CheckCircle, Clock, WarningCircle } from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import {
  formatDateTimeWIB,
  formatDurationID,
  getMissionStateLabel,
} from "@/lib/format";
import type { MissionState, MissionStopRecord } from "@/lib/types";

interface MissionSummary {
  id: number;
  state: MissionState;
  trigger: "manual" | "schedule";
  route: string[];
  stations_total: number;
  stations_done: number;
  started_at: string;
  ended_at: string | null;
  result_note: string | null;
}

export default function PatrolHistoryPage() {
  const [missions, setMissions] = useState<MissionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [stops, setStops] = useState<MissionStopRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadMissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/missions?limit=40", { cache: "no-store" });
      const data = await res.json();
      const list = Array.isArray(data?.items) ? (data.items as MissionSummary[]) : [];
      setMissions(list);
      if (list.length > 0 && selectedId === null) {
        setSelectedId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadMissions();
  }, [loadMissions]);

  useEffect(() => {
    if (selectedId === null) return;
    let active = true;
    setLoadingDetail(true);
    fetch(`/api/missions/${selectedId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d?.stops)) {
          setStops(d.stops as MissionStopRecord[]);
        }
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Log Ekspedisi Robot
        </p>
        <WordReveal
          as="h1"
          immediate
          text="Riwayat Patroli Otomatis"
          className="font-display mt-1 text-3xl font-extrabold text-[var(--ink-primary)] sm:text-4xl"
        />
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Telusuri daftar misi patroli yang pernah dijalankan beserta laporan pemeriksaan di setiap stasiun tanaman.
        </p>
      </div>

      {loading ? (
        <div className="wg-glass h-64 animate-pulse rounded-3xl" />
      ) : missions.length === 0 ? (
        <GlassCard hoverLift={false} className="p-12 text-center">
          <Compass
            size={44}
            weight="duotone"
            className="mx-auto text-emerald-600/70"
            aria-hidden="true"
          />
          <p className="font-display mt-3 text-xl font-bold text-[var(--ink-primary)]">
            Belum ada riwayat misi patroli
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Mulai patroli pertama dari halaman Dashboard untuk merekam riwayat pemeriksaan tanaman.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Mission List */}
          <div className="space-y-3 lg:col-span-5">
            {missions.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`wg-glass w-full cursor-pointer rounded-2xl p-4 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
                    active
                      ? "ring-2 ring-emerald-500/70"
                      : "hover:border-emerald-500/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-extrabold text-[var(--ink-primary)]">
                      Patroli #{m.id}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                        m.state === "completed"
                          ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                          : m.state === "running" || m.state === "starting"
                            ? "bg-amber-500/18 text-amber-900 dark:text-amber-300"
                            : "bg-slate-500/15 text-[var(--ink-secondary)]"
                      }`}
                    >
                      {getMissionStateLabel(m.state)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono-num text-xs text-[var(--ink-secondary)]">
                    {formatDateTimeWIB(m.started_at)}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--ink-secondary)]">
                      Pemicu: <strong className="text-[var(--ink-primary)]">{m.trigger === "manual" ? "Manual" : "Jadwal"}</strong>
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                      {m.stations_done}/{m.stations_total} titik ·{" "}
                      {formatDurationID(m.started_at, m.ended_at)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Mission Stop Breakdown */}
          <GlassCard hoverLift={false} className="p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
                Rincian Pemeriksaan Patroli #{selectedId}
              </h2>
              <Clock size={20} weight="duotone" className="text-emerald-600" aria-hidden="true" />
            </div>

            {loadingDetail ? (
              <div className="mt-6 space-y-3">
                <div className="h-20 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
                <div className="h-20 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
              </div>
            ) : stops.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-glass)] p-8 text-center text-sm text-[var(--ink-secondary)]">
                Belum ada stasiun yang selesai diperiksa pada misi ini.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {stops.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg bg-emerald-600 px-2.5 py-1 font-mono-num text-xs font-extrabold text-white">
                          {s.plant_code}
                        </span>
                        <span className="font-bold text-[var(--ink-primary)]">
                          {s.plant_name}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          s.status === "Perlu perhatian"
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {s.status === "Perlu perhatian" ? (
                          <WarningCircle size={15} weight="fill" aria-hidden="true" />
                        ) : (
                          <CheckCircle size={15} weight="fill" aria-hidden="true" />
                        )}
                        {s.status ?? (s.complete ? "Selesai" : "Sedang diperiksa")}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[var(--ink-secondary)]">Tanah</span>
                        <p className="font-mono-num font-bold text-[var(--ink-primary)]">
                          {s.soil_pct !== null ? `${Math.round(s.soil_pct)}%` : "-"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--ink-secondary)]">Suhu</span>
                        <p className="font-mono-num font-bold text-[var(--ink-primary)]">
                          {s.temp_c !== null ? `${s.temp_c.toFixed(1)}°C` : "-"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--ink-secondary)]">Hama</span>
                        <p className="font-bold text-[var(--ink-primary)]">
                          {s.pest_detected ? "Terdeteksi" : "Aman"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--ink-secondary)]">Pompa</span>
                        <p className="font-bold text-[var(--ink-primary)]">
                          {s.pump_ran ? "Menyiram" : "Tidak aktif"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
