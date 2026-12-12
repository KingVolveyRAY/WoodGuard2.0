"use client";

import { useCallback, useEffect, useState } from "react";
import { BugBeetle, Funnel, ShieldCheck } from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import { formatDateTimeWIB } from "@/lib/format";
import type { DetectionRecord, PlantWithState } from "@/lib/types";

export default function PestHistoryPage() {
  const [items, setItems] = useState<DetectionRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [plants, setPlants] = useState<PlantWithState[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<string>("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);

  const pageSize = 12;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: String(pageSize),
        offset: String(offset),
      });
      if (selectedPlant) qs.set("plant", selectedPlant);

      const [detRes, plRes] = await Promise.all([
        fetch(`/api/detections?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/plants", { cache: "no-store" }),
      ]);
      const [detData, plData] = await Promise.all([detRes.json(), plRes.json()]);
      setItems(Array.isArray(detData?.items) ? (detData.items as DetectionRecord[]) : []);
      setTotal(Number(detData?.total ?? 0));
      setPlants(Array.isArray(plData) ? (plData as PlantWithState[]) : []);
    } finally {
      setLoading(false);
    }
  }, [offset, selectedPlant]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const simulateDetection = async (detected: boolean) => {
    setTriggering(true);
    try {
      await fetch("/api/detections/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detected }),
      });
      setOffset(0);
      await loadData();
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Arsip Visual Kamera
          </p>
          <WordReveal
            as="h1"
            immediate
            text="Riwayat Deteksi Hama"
            className="font-display mt-1 text-3xl font-extrabold text-[var(--ink-primary)] sm:text-4xl"
          />
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Galeri frame deteksi hama lengkap dengan bounding box, skor keyakinan, dan stasiun tanaman.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 text-xs font-semibold text-[var(--ink-primary)]">
            <Funnel size={15} aria-hidden="true" />
            <select
              aria-label="Filter berdasarkan tanaman"
              value={selectedPlant}
              onChange={(e) => {
                setSelectedPlant(e.target.value);
                setOffset(0);
              }}
              className="bg-transparent py-2 outline-none"
            >
              <option value="">Semua Tanaman</option>
              {plants.map((p) => (
                <option key={p.code} value={p.code} className="text-slate-900">
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={triggering}
            onClick={() => void simulateDetection(true)}
            className="min-h-[42px] cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            Simulasi Deteksi Positif
          </button>

          <button
            type="button"
            disabled={triggering}
            onClick={() => void simulateDetection(false)}
            className="min-h-[42px] cursor-pointer rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-emerald-500/40 disabled:opacity-50"
          >
            Reset Status Aman
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="wg-glass h-64 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <GlassCard hoverLift={false} className="p-12 text-center">
          <ShieldCheck
            size={44}
            weight="duotone"
            className="mx-auto text-emerald-600"
            aria-hidden="true"
          />
          <p className="font-display mt-3 text-xl font-bold text-[var(--ink-primary)]">
            Belum ada riwayat deteksi
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Gunakan tombol &ldquo;Simulasi Deteksi Positif&rdquo; atau hubungkan ESP32-CAM untuk merekam hasil pemindaian.
          </p>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((det, idx) => (
              <GlassCard key={det.id} delay={idx * 0.03} className="overflow-hidden p-4">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#07130e]">
                  <img
                    src={det.image_data || "/brand/wogu-hero.jpg"}
                    alt={
                      det.detected
                        ? `Frame deteksi ${det.label ?? "hama"}`
                        : "Frame pemeriksaan tanaman"
                    }
                    className="h-full w-full object-cover opacity-85"
                  />

                  {/* SVG Bounding Box Overlay */}
                  {det.detected && det.boxes.length > 0 && (
                    <svg
                      viewBox="0 0 640 480"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {det.boxes.map((b, bIdx) => {
                        const [x1, y1, x2, y2] = b.box;
                        return (
                          <g key={bIdx}>
                            <rect
                              x={x1}
                              y={y1}
                              width={Math.max(20, x2 - x1)}
                              height={Math.max(20, y2 - y1)}
                              fill="rgba(239,68,68,0.14)"
                              stroke="#ef4444"
                              strokeWidth="5"
                              rx="8"
                            />
                            <text
                              x={x1 + 8}
                              y={Math.max(24, y1 - 8)}
                              fill="#ffffff"
                              fontSize="22"
                              fontWeight="bold"
                            >
                              {b.label.toUpperCase()} {Math.round(b.confidence * 100)}%
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold backdrop-blur-md ${
                      det.detected
                        ? "bg-red-600/90 text-white"
                        : "bg-emerald-700/85 text-white"
                    }`}
                  >
                    <BugBeetle size={13} weight="fill" aria-hidden="true" />
                    {det.detected ? det.label ?? "Hama" : "Aman"}
                  </span>

                  <span className="font-mono-num absolute right-2.5 bottom-2.5 rounded-lg bg-black/65 px-2 py-0.5 text-[11px] font-bold text-white">
                    {Math.round(det.confidence * 100)}%
                  </span>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[var(--ink-primary)]">
                      {det.plant_code
                        ? `${det.plant_code} (${det.plant_name ?? ""})`
                        : "Robot sedang bergerak"}
                    </p>
                    <p className="mt-0.5 text-[var(--ink-secondary)]">
                      {formatDateTimeWIB(det.created_at)}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 font-mono-num text-[11px] font-semibold uppercase text-[var(--ink-secondary)]">
                    {det.source}
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>

          {total > pageSize && (
            <div className="flex items-center justify-between pt-2 text-xs font-bold">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - pageSize))}
                className="min-h-[42px] cursor-pointer rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="font-mono-num text-[var(--ink-secondary)]">
                Menampilkan {offset + 1} sampai {Math.min(offset + pageSize, total)} dari {total}
              </span>
              <button
                type="button"
                disabled={offset + pageSize >= total}
                onClick={() => setOffset((o) => o + pageSize)}
                className="min-h-[42px] cursor-pointer rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
