import type { MissionState, NavState } from "./types";

const WIB_TZ = "Asia/Jakarta";

export function formatTimeWIB(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatShortTimeWIB(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatDateTimeWIB(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return `${new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d)} WIB`;
}

export function formatRelativeID(iso: string | null | undefined): string {
  if (!iso) return "Belum pernah";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum pernah";
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 10) return "Baru saja";
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

export function formatDurationID(startIso: string, endIso: string | null): string {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const sec = Math.max(0, Math.floor((end - start) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} dtk`;
  return `${m} mnt ${s} dtk`;
}

export function getNavStateLabel(state: NavState, activePlant?: string | null): string {
  switch (state) {
    case "idle_home":
      return "Siaga di Home";
    case "following":
      return "Menuju tanaman berikutnya";
    case "at_station":
      return activePlant ? `Memeriksa ${activePlant}` : "Memeriksa tanaman";
    case "turning":
      return "Berputar arah";
    case "returning":
      return "Kembali ke Home";
    case "paused":
      return "Patroli dijeda";
    case "blocked":
      return "Terhalang rintangan";
    case "lost_line":
      return "Kehilangan jalur";
    case "error":
      return "Gangguan sistem";
    case "offline":
    default:
      return "Robot Offline";
  }
}

export function getMissionStateLabel(state: MissionState): string {
  switch (state) {
    case "starting":
      return "Memulai";
    case "running":
      return "Berjalan";
    case "paused":
      return "Dijeda";
    case "returning":
      return "Pulang ke Home";
    case "completed":
      return "Selesai";
    case "returned":
      return "Kembali Paksa";
    case "failed":
      return "Gagal";
    default:
      return state;
  }
}

export function getEventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    pest_detected: "Hama Terdeteksi",
    pest_cleared: "Hama Hilang",
    pump_on: "Pompa Menyala",
    pump_off: "Pompa Mati",
    mission_started: "Patroli Dimulai",
    mission_completed: "Patroli Selesai",
    mission_returned: "Kembali ke Home",
    mission_failed: "Patroli Gagal",
    mission_paused: "Patroli Dijeda",
    mission_resumed: "Patroli Dilanjut",
    station_arrived: "Tiba di Tanaman",
    station_left: "Meninggalkan Tanaman",
    inspection_timeout: "Batas Waktu Periksa",
    robot_blocked: "Robot Terhalang",
    robot_unblocked: "Jalur Bebas",
    line_lost: "Kehilangan Jalur",
    device_offline: "Robot Offline",
    device_online: "Robot Online",
    camera_offline: "Kamera Offline",
    camera_online: "Kamera Online",
    notification_failed: "Notifikasi Gagal",
    calibration_updated: "Kalibrasi Sensor",
  };
  return map[type] ?? type;
}
