"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { PatrolCommandHero } from "./PatrolCommandHero";
import { TelemetryCards } from "./TelemetryCards";
import { PlantMonitorGrid } from "./PlantMonitorGrid";
import { LiveCameraPanel } from "./LiveCameraPanel";
import { AnalyticsAndEvents } from "./AnalyticsAndEvents";
import type {
  ActiveMissionData,
  EventRecord,
  HealthData,
  OverviewData,
  PlantWithState,
  ReadingRecord,
} from "@/lib/types";

interface ToastMessage {
  kind: "success" | "error";
  text: string;
}

export function DashboardClient() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [mission, setMission] = useState<ActiveMissionData | null>(null);
  const [plants, setPlants] = useState<PlantWithState[]>([]);
  const [route, setRoute] = useState<string[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [range, setRange] = useState<"1h" | "24h" | "7d">("1h");

  const [loading, setLoading] = useState(true);
  const [loadingReadings, setLoadingReadings] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [simRunning, setSimRunning] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((kind: "success" | "error", text: string) => {
    setToast({ kind, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchAll = useCallback(async () => {
    try {
      const [ovRes, hlRes, miRes, plRes, rtRes, evRes] = await Promise.all([
        fetch("/api/overview", { cache: "no-store" }),
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/mission", { cache: "no-store" }),
        fetch("/api/plants", { cache: "no-store" }),
        fetch("/api/route", { cache: "no-store" }),
        fetch("/api/events?limit=50", { cache: "no-store" }),
      ]);

      if (!ovRes.ok) throw new Error("Gagal mengambil status overview");

      const [ovData, hlData, miData, plData, rtData, evData] = await Promise.all([
        ovRes.json(),
        hlRes.json(),
        miRes.json(),
        plRes.json(),
        rtRes.json(),
        evRes.json(),
      ]);

      setOverview(ovData as OverviewData);
      setHealth(hlData as HealthData);
      setMission(miData as ActiveMissionData | null);
      setPlants(Array.isArray(plData) ? (plData as PlantWithState[]) : []);
      setRoute(Array.isArray(rtData?.plants) ? (rtData.plants as string[]) : []);
      setEvents(Array.isArray(evData) ? (evData as EventRecord[]) : []);
      setFetchError(null);
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server WoodGuard"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReadings = useCallback(async (selectedRange: "1h" | "24h" | "7d") => {
    setLoadingReadings(true);
    try {
      const res = await fetch(`/api/readings?range=${selectedRange}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as ReadingRecord[];
        setReadings(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoadingReadings(false);
    }
  }, []);

  // Initial fetch + SSE + fallback polling (FR-09)
  useEffect(() => {
    void fetchAll();
    const poll = setInterval(() => {
      void fetchAll();
    }, 4500);

    let sse: EventSource | null = null;
    try {
      sse = new EventSource("/api/stream/events");
      sse.addEventListener("overview", (e) => {
        try {
          setOverview(JSON.parse((e as MessageEvent).data) as OverviewData);
        } catch {
          // ignore malformed event
        }
      });
      sse.addEventListener("mission", (e) => {
        try {
          setMission(JSON.parse((e as MessageEvent).data) as ActiveMissionData | null);
        } catch {
          // ignore
        }
      });
      sse.addEventListener("plants", (e) => {
        try {
          const pl = JSON.parse((e as MessageEvent).data) as PlantWithState[];
          if (Array.isArray(pl)) setPlants(pl);
        } catch {
          // ignore
        }
      });
    } catch {
      // Fallback polling stays active
    }

    return () => {
      clearInterval(poll);
      sse?.close();
    };
  }, [fetchAll]);

  useEffect(() => {
    void fetchReadings(range);
  }, [range, fetchReadings]);

  // Built-in Demo Patrol Simulator tick loop (runs only when user activates Simulasi)
  useEffect(() => {
    if (!simRunning) return;
    const tick = async () => {
      try {
        await fetch("/api/simulator/step", { method: "POST" });
        await Promise.all([fetchAll(), fetchReadings(range)]);
      } catch {
        // ignore transient tick errors
      }
    };
    void tick();
    const timer = setInterval(() => {
      void tick();
    }, 2600);
    return () => clearInterval(timer);
  }, [simRunning, fetchAll, fetchReadings, range]);

  const callAction = async (
    actionName: string,
    url: string,
    body?: Record<string, unknown>,
    successMsg?: string
  ) => {
    setBusyAction(actionName);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast("error", data?.message || "Aksi ditolak oleh sistem");
        return false;
      }
      if (successMsg) showToast("success", successMsg);
      await Promise.all([fetchAll(), fetchReadings(range)]);
      return true;
    } catch {
      showToast("error", "Gagal menghubungi server");
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-10">
      {/* Live Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            className={`fixed right-5 bottom-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl backdrop-blur-xl ${
              toast.kind === "success"
                ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-50"
                : "border-red-500/40 bg-red-950/90 text-red-50"
            }`}
          >
            {toast.kind === "success" ? (
              <CheckCircle size={18} weight="fill" className="shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <WarningCircle size={18} weight="fill" className="shrink-0 text-red-400" aria-hidden="true" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State Banner (R-27) */}
      {fetchError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-5 py-4 text-sm text-red-900 dark:text-red-200"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <WarningCircle size={20} weight="fill" aria-hidden="true" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchAll()}
            className="min-h-[38px] cursor-pointer rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* 1. Asymmetric Hero + Patrol Control + Mascot Companion */}
      <PatrolCommandHero
        overview={overview}
        mission={mission}
        health={health}
        route={route}
        busyAction={busyAction}
        simRunning={simRunning}
        onStartMission={async () => {
          const ok = await callAction(
            "start",
            "/api/mission/start",
            undefined,
            "Patroli dimulai. Robot bergerak menuju tanaman pertama."
          );
          if (ok && health?.robot !== "online") {
            setSimRunning(true);
          }
        }}
        onPauseMission={() =>
          void callAction("pause", "/api/mission/pause", undefined, "Patroli dijeda.")
        }
        onResumeMission={() =>
          void callAction("resume", "/api/mission/resume", undefined, "Patroli dilanjutkan.")
        }
        onReturnHome={() =>
          void callAction(
            "return-home",
            "/api/mission/return-home",
            undefined,
            "Perintah kembali ke Home dikirim."
          )
        }
        onToggleSim={() => {
          setSimRunning((prev) => {
            const next = !prev;
            showToast(
              "success",
              next
                ? "Simulasi robot aktif. Telemetri & progres patroli berjalan otomatis."
                : "Simulasi robot dihentikan."
            );
            return next;
          });
        }}
        onToggleMockPest={() =>
          void callAction(
            "mock-pest",
            "/api/detections/mock",
            { detected: !overview?.pest_active },
            !overview?.pest_active
              ? "Simulasi hama diaktifkan. Buzzer dan peringatan menyala."
              : "Simulasi hama dimatikan. Status kembali aman."
          )
        }
      />

      {/* 2. 4-Card Live Telemetry Strip */}
      <TelemetryCards
        overview={overview}
        busyAction={busyAction}
        onPumpModeChange={(mode) =>
          void callAction(
            "pump",
            "/api/pump",
            { mode },
            `Mode pompa diubah ke ${mode === "auto" ? "Otomatis" : "Manual"}.`
          )
        }
        onPumpToggle={(nextOn) =>
          void callAction(
            "pump",
            "/api/pump",
            { mode: "manual", on: nextOn },
            nextOn ? "Pompa dinyalakan manual." : "Pompa dimatikan."
          )
        }
        onMuteBuzzer={() =>
          void callAction(
            "mute",
            "/api/buzzer/mute",
            { seconds: 60 },
            "Buzzer dibisukan selama 60 detik."
          )
        }
      />

      {/* 3. Plant Monitoring Cards Grid */}
      <PlantMonitorGrid
        plants={plants}
        activePlantCode={overview?.active_plant ?? null}
        loading={loading}
      />

      {/* 4. Live Camera & Webcam Pest Scanner */}
      <LiveCameraPanel
        overview={overview}
        health={health}
        onDetectionComplete={() => void fetchAll()}
      />

      {/* 5. Environmental Charts + Event Log */}
      <AnalyticsAndEvents
        readings={readings}
        events={events}
        range={range}
        onRangeChange={setRange}
        loadingReadings={loadingReadings}
      />
    </div>
  );
}
