"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowClockwise,
  BugBeetle,
  Camera,
  VideoCamera,
  VideoCameraSlash,
} from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import type { DetectionBox, HealthData, OverviewData } from "@/lib/types";

interface LiveCameraPanelProps {
  overview: OverviewData | null;
  health: HealthData | null;
  onDetectionComplete?: () => void;
}

export function LiveCameraPanel({
  overview,
  health,
  onDetectionComplete,
}: LiveCameraPanelProps) {
  const [useWebcam, setUseWebcam] = useState(false);
  const [simulatePestInWebcam, setSimulatePestInWebcam] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streamKey, setStreamKey] = useState(0);
  const [espStreamEnabled, setEspStreamEnabled] = useState(false);
  const [streamFailed, setStreamFailed] = useState(false);
  const [lastScanNote, setLastScanNote] = useState<string>("Siap memindai frame kamera");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simulateRef = useRef(simulatePestInWebcam);

  useEffect(() => {
    simulateRef.current = simulatePestInWebcam;
  }, [simulatePestInWebcam]);

  const stopWebcam = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setUseWebcam(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    return () => stopWebcam();
  }, [stopWebcam]);

  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const offscreen = document.createElement("canvas");
    offscreen.width = Math.min(640, video.videoWidth);
    offscreen.height = Math.round(
      (offscreen.width / video.videoWidth) * video.videoHeight
    );
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;
    offCtx.drawImage(video, 0, 0, offscreen.width, offscreen.height);

    offscreen.toBlob(
      async (blob) => {
        if (!blob) return;
        const formData = new FormData();
        formData.append("file", blob, "webcam.jpg");
        if (simulateRef.current) {
          formData.append("simulate_pest", "true");
        }
        try {
          const res = await fetch("/api/camera/detect", {
            method: "POST",
            body: formData,
          });
          const data = (await res.json()) as {
            success: boolean;
            detected: boolean;
            label?: string | null;
            confidence?: number;
            boxes?: DetectionBox[];
          };

          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const scaleX = canvas.width / offscreen.width;
          const scaleY = canvas.height / offscreen.height;

          if (data.success && data.detected && Array.isArray(data.boxes)) {
            setLastScanNote(
              `Terdeteksi ${data.label ?? "hama"} (${Math.round((data.confidence ?? 0) * 100)}%)`
            );
            for (const b of data.boxes) {
              const [x1, y1, x2, y2] = b.box;
              const rx = x1 * scaleX;
              const ry = y1 * scaleY;
              const rw = (x2 - x1) * scaleX;
              const rh = (y2 - y1) * scaleY;

              ctx.strokeStyle = "#ef4444";
              ctx.lineWidth = 4;
              ctx.strokeRect(rx, ry, rw, rh);

              const tag = `${b.label.toUpperCase()} ${Math.round(b.confidence * 100)}%`;
              ctx.font = "bold 18px sans-serif";
              const tw = ctx.measureText(tag).width + 16;
              ctx.fillStyle = "#dc2626";
              ctx.fillRect(rx, Math.max(0, ry - 30), tw, 28);
              ctx.fillStyle = "#ffffff";
              ctx.fillText(tag, rx + 8, Math.max(20, ry - 10));
            }
          } else {
            setLastScanNote("Frame dipindai: tidak ada hama terdeteksi");
          }
          onDetectionComplete?.();
        } catch {
          setLastScanNote("Gagal memindai frame kamera");
        }
      },
      "image/jpeg",
      0.75
    );
  }, [onDetectionComplete]);

  const toggleWebcam = async () => {
    setCameraError(null);
    if (useWebcam) {
      stopWebcam();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setUseWebcam(true);
      timerRef.current = setInterval(processFrame, 2400);
    } catch {
      setCameraError(
        "Izin kamera tidak tersedia di perangkat ini. Anda tetap dapat menguji deteksi melalui tombol Simulasikan Hama."
      );
    }
  };

  return (
    <section aria-label="Kamera live dan deteksi visual" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Penglihatan ESP32-CAM
          </p>
          <WordReveal
            as="h2"
            text="Kamera Live & Pemindai Hama"
            className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEspStreamEnabled(true);
              setStreamFailed(false);
              setStreamKey((k) => k + 1);
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
          >
            <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
            <span>{espStreamEnabled ? "Muat Ulang" : "Hubungkan ESP32-CAM"}</span>
          </button>

          <button
            type="button"
            onClick={toggleWebcam}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-[background-color,color,transform] duration-200 active:scale-95 ${
              useWebcam
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {useWebcam ? (
              <VideoCameraSlash size={16} weight="fill" aria-hidden="true" />
            ) : (
              <VideoCamera size={16} weight="fill" aria-hidden="true" />
            )}
            <span>{useWebcam ? "Matikan Webcam" : "Uji dengan Webcam"}</span>
          </button>

          <Link
            href="/hama"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-emerald-500/40"
          >
            <span>Galeri Deteksi</span>
          </Link>
        </div>
      </div>

      <GlassCard hoverLift={false} className="overflow-hidden p-4 sm:p-5">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#07130e] ring-1 ring-white/10">
          {/* Webcam Video + Bounding Box Canvas */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${useWebcam ? "block" : "hidden"}`}
          />
          <canvas
            ref={canvasRef}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
              useWebcam ? "block" : "hidden"
            }`}
          />

          {/* ESP32-CAM Stream or Botanical Studio Viewfinder */}
          {!useWebcam && (
            <>
              {(espStreamEnabled || health?.detector_mode === "yolov8") &&
              health?.camera === "online" &&
              !streamFailed ? (
                <img
                  key={streamKey}
                  src={`/api/camera/stream?t=${streamKey}`}
                  alt="Siaran langsung ESP32-CAM WoodGuard"
                  onError={() => setStreamFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="relative flex h-full w-full items-center justify-center">
                  <img
                    src="/brand/wogu-hero.jpg"
                    alt="Pratinjau area patroli rumah kaca WoodGuard"
                    className="absolute inset-0 h-full w-full object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06100c]/90 via-[#06100c]/45 to-[#06100c]/20" />
                  <div className="relative z-10 mx-auto max-w-md px-6 text-center text-white">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md">
                      <Camera size={24} weight="duotone" aria-hidden="true" />
                    </div>
                    <p className="font-display mt-3 text-lg font-bold">
                      Pratinjau Kamera ESP32-CAM Siaga
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                      Hubungkan IP kamera ESP32-CAM di halaman Pengaturan, atau klik &ldquo;Uji dengan Webcam&rdquo; untuk memindai langsung dari browser Anda.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* HUD Overlay: Live Status Badge & Pest Overlay */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/60 px-3 py-1.5 font-mono-num text-xs font-semibold text-emerald-200 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {useWebcam
                ? "WEBCAM AKTIF"
                : overview?.active_plant
                  ? `FOKUS ${overview.active_plant}`
                  : "ESP32-CAM PROXY"}
            </span>
          </div>

          {overview?.pest_active && (
            <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-2 rounded-xl bg-red-600/90 px-3.5 py-2 text-xs font-extrabold text-white shadow-lg backdrop-blur-md">
              <BugBeetle size={16} weight="fill" className="animate-bounce" aria-hidden="true" />
              <span>
                HAMA TERDETEKSI · {overview.pest_label?.toUpperCase() || "PERINGATAN"}
              </span>
            </div>
          )}

          {/* Simulated Bounding Box when pest_active and not in webcam mode */}
          {!useWebcam && overview?.pest_active && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[24%] left-[32%] h-[42%] w-[34%] rounded-lg border-2 border-red-500 shadow-[0_0_24px_rgba(239,68,68,0.45)]"
            >
              <span className="inline-block rounded-br-md bg-red-600 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                {overview.pest_label ?? "ulat_daun"}{" "}
                {Math.round((overview.pest_confidence ?? 0.92) * 100)}%
              </span>
            </div>
          )}
        </div>

        {/* Bottom Camera Controls Strip */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[var(--ink-secondary)]">
            {cameraError ? (
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                {cameraError}
              </span>
            ) : (
              lastScanNote
            )}
          </span>

          {useWebcam && (
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={simulatePestInWebcam}
                onChange={(e) => setSimulatePestInWebcam(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>Simulasikan deteksi hama di frame webcam</span>
            </label>
          )}
        </div>
      </GlassCard>
    </section>
  );
}
