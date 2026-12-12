"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle,
  FloppyDisk,
  PaperPlaneTilt,
  Plus,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import { GlassCard } from "@/components/motion/GlassCard";
import { WordReveal } from "@/components/motion/WordReveal";
import { formatDateTimeWIB } from "@/lib/format";
import {
  DEFAULT_SETTINGS,
  type HealthData,
  type NotificationRecord,
  type OverviewData,
  type PlantWithState,
  type WoodGuardSettings,
} from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<WoodGuardSettings>(DEFAULT_SETTINGS);
  const [plants, setPlants] = useState<PlantWithState[]>([]);
  const [route, setRoute] = useState<string[]>([]);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    const [sRes, pRes, rRes, oRes, hRes, nRes] = await Promise.all([
      fetch("/api/settings", { cache: "no-store" }),
      fetch("/api/plants", { cache: "no-store" }),
      fetch("/api/route", { cache: "no-store" }),
      fetch("/api/overview", { cache: "no-store" }),
      fetch("/api/health", { cache: "no-store" }),
      fetch("/api/notifications?limit=25", { cache: "no-store" }),
    ]);
    const [sData, pData, rData, oData, hData, nData] = await Promise.all([
      sRes.json(),
      pRes.json(),
      rRes.json(),
      oRes.json(),
      hRes.json(),
      nRes.json(),
    ]);
    setSettings({ ...DEFAULT_SETTINGS, ...sData });
    setPlants(Array.isArray(pData) ? (pData as PlantWithState[]) : []);
    setRoute(Array.isArray(rData?.plants) ? (rData.plants as string[]) : []);
    setOverview(oData as OverviewData);
    setHealth(hData as HealthData);
    setNotifications(Array.isArray(nData) ? (nData as NotificationRecord[]) : []);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const notify = (kind: "ok" | "err", text: string) => {
    setFeedback({ kind, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Gagal menyimpan pengaturan");
      setSettings(data as WoodGuardSettings);
      notify("ok", "Pengaturan sistem berhasil disimpan ke Neon Postgres.");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const calibrate = async (point: "dry" | "wet") => {
    const res = await fetch("/api/calibration/soil", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ point }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data?.message || "Kalibrasi gagal");
      return;
    }
    setSettings(data as WoodGuardSettings);
    notify(
      "ok",
      `Kalibrasi titik ${point === "dry" ? "KERING" : "BASAH"} diperbarui dari sensor terkini.`
    );
  };

  const addPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/plants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCode.trim().toUpperCase(),
        name: newName.trim() || undefined,
        location: newLocation.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data?.message || "Gagal menambah tanaman");
      return;
    }
    setNewCode("");
    setNewName("");
    setNewLocation("");
    await loadAll();
    notify("ok", `Tanaman ${data.code} berhasil ditambahkan.`);
  };

  const removePlant = async (code: string) => {
    const res = await fetch(`/api/plants/${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify("err", data?.message || "Gagal menghapus tanaman");
      return;
    }
    await loadAll();
    notify("ok", `Tanaman ${code} dihapus.`);
  };

  const togglePlantInRoute = (code: string) => {
    setRoute((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const moveRouteItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= route.length) return;
    const next = [...route];
    [next[idx], next[target]] = [next[target], next[idx]];
    setRoute(next);
  };

  const saveRoute = async () => {
    const res = await fetch("/api/route", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plants: route }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data?.message || "Gagal menyimpan rute");
      return;
    }
    setRoute(data.plants as string[]);
    await loadAll();
    notify("ok", "Urutan rute patroli berhasil disimpan.");
  };

  const sendTestTelegram = async () => {
    const res = await fetch("/api/notifications/test", { method: "POST" });
    const data = await res.json();
    await loadAll();
    if (data?.status === "sent") {
      notify("ok", "Pesan tes berhasil dikirim ke Telegram.");
    } else {
      notify(
        "ok",
        `Pesan tes dicatat (${data?.status ?? "dry-run"}): ${data?.error ?? "selesai"}.`
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Konfigurasi Sistem
        </p>
        <WordReveal
          as="h1"
          immediate
          text="Pengaturan, Kalibrasi & Rute"
          className="font-display mt-1 text-3xl font-extrabold text-[var(--ink-primary)] sm:text-4xl"
        />
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Sesuaikan ambang sensor, kalibrasi probe tanah capacitive, parameter keselamatan pompa, rute patroli, dan notifikasi Telegram.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.kind === "ok"
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200"
              : "border-red-500/40 bg-red-500/12 text-red-900 dark:text-red-200"
          }`}
        >
          {feedback.kind === "ok" ? (
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
          ) : (
            <WarningCircle size={18} weight="fill" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. Soil Calibration Live Helper */}
      <GlassCard hoverLift={false} className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
              Kalibrasi Sensor Tanah (Soil Capacitive)
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Bacaan ADC mentah terkini:{" "}
              <strong className="font-mono-num text-[var(--ink-primary)]">
                {overview?.soil_raw ?? "Belum tersedia"}
              </strong>{" "}
              · Kering = <span className="font-mono-num">{settings.soil_raw_dry}</span> · Basah ={" "}
              <span className="font-mono-num">{settings.soil_raw_wet}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void calibrate("dry")}
              className="min-h-[42px] cursor-pointer rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              Set sebagai KERING
            </button>
            <button
              type="button"
              onClick={() => void calibrate("wet")}
              className="min-h-[42px] cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Set sebagai BASAH
            </button>
          </div>
        </div>
      </GlassCard>

      {/* 2. Thresholds, Pump, Camera, Schedule Form */}
      <form onSubmit={saveSettings}>
        <GlassCard hoverLift={false} className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
              Ambang Batas, Pompa &amp; Jadwal Patroli
            </h2>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <FloppyDisk size={16} weight="bold" aria-hidden="true" />
              <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                { key: "soil_dry_pct", label: "Batas Tanah Kering (%)" },
                { key: "soil_wet_pct", label: "Batas Tanah Basah (%)" },
                { key: "temp_high_c", label: "Batas Suhu Tinggi (°C)" },
                { key: "pump_on_below_pct", label: "Pompa Auto Nyala (< %)" },
                { key: "pump_off_above_pct", label: "Pompa Auto Mati (>= %)" },
                { key: "pump_max_run_s", label: "Durasi Maks Pompa (detik)" },
                { key: "pump_cooldown_s", label: "Cooldown Pompa (detik)" },
                { key: "patrol_interval_min", label: "Interval Patroli Otomatis (menit, 0=mati)" },
                { key: "notify_cooldown_s", label: "Cooldown Anti-Spam Notifikasi (detik)" },
              ] as const
            ).map(({ key, label }) => (
              <label key={key} className="block space-y-1.5 text-xs">
                <span className="font-semibold text-[var(--ink-secondary)]">{label}</span>
                <input
                  type="number"
                  value={settings[key]}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value),
                    }))
                  }
                  className="font-mono-num min-h-[42px] w-full rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-primary)]"
                />
              </label>
            ))}

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--ink-secondary)]">
                IP / Host Kamera ESP32-CAM
              </span>
              <input
                type="text"
                value={settings.cam_host}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, cam_host: e.target.value }))
                }
                className="font-mono-num min-h-[42px] w-full rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-primary)]"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--ink-secondary)]">
                Jam Aktif Patroli (Mulai WIB)
              </span>
              <input
                type="time"
                value={settings.patrol_active_from}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    patrol_active_from: e.target.value,
                  }))
                }
                className="font-mono-num min-h-[42px] w-full rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-primary)]"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--ink-secondary)]">
                Jam Aktif Patroli (Selesai WIB)
              </span>
              <input
                type="time"
                value={settings.patrol_active_to}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    patrol_active_to: e.target.value,
                  }))
                }
                className="font-mono-num min-h-[42px] w-full rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-primary)]"
              />
            </label>
          </div>

          <div className="border-t border-[var(--border-glass)] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Jenis Notifikasi Telegram
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  { key: "notify_enabled", label: "Aktifkan semua notifikasi" },
                  { key: "notify_pest", label: "Peringatan hama terdeteksi" },
                  { key: "notify_soil_low", label: "Kelembapan tanah rendah" },
                  { key: "notify_robot_issue", label: "Robot terhalang / hilang jalur" },
                  { key: "notify_mission_done", label: "Ringkasan patroli selesai" },
                  { key: "notify_device_offline", label: "Robot offline" },
                ] as const
              ).map(({ key, label }) => (
                <label
                  key={key}
                  className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </GlassCard>
      </form>

      {/* 3. Plants CRUD & Patrol Route Order */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard hoverLift={false} className="space-y-4 p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
            Kelola Daftar Tanaman
          </h2>

          <form onSubmit={addPlant} className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Kode (P04)"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="font-mono-num min-h-[42px] rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 text-xs font-bold uppercase text-[var(--ink-primary)]"
            />
            <input
              type="text"
              placeholder="Nama (Tanaman 04)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 text-xs text-[var(--ink-primary)]"
            />
            <input
              type="text"
              placeholder="Lokasi (Rak B1)"
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 text-xs text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </form>

          <div className="space-y-2">
            {plants.map((p) => {
              const inRoute = route.includes(p.code);
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num rounded-lg bg-emerald-600/15 px-2.5 py-1 font-extrabold text-emerald-800 dark:text-emerald-300">
                      {p.code}
                    </span>
                    <div>
                      <p className="font-bold text-[var(--ink-primary)]">{p.name}</p>
                      <p className="text-[var(--ink-secondary)]">
                        {p.location || "Tanpa catatan lokasi"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePlantInRoute(p.code)}
                      className={`min-h-[36px] cursor-pointer rounded-xl px-3 font-bold transition-colors ${
                        inRoute
                          ? "bg-emerald-600 text-white"
                          : "border border-[var(--border-glass)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {inRoute ? "Ikut Rute" : "Tambah ke Rute"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removePlant(p.code)}
                      aria-label={`Hapus tanaman ${p.code}`}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-red-500/25 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    >
                      <Trash size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard hoverLift={false} className="flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
              Urutan Rute Patroli
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Penanda ke-1 sampai ke-N mengikuti urutan ini saat robot meninggalkan Home.
            </p>

            <div className="mt-4 space-y-2">
              {route.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-glass)] p-5 text-center text-xs text-[var(--ink-secondary)]">
                  Belum ada tanaman dipilih untuk rute patroli.
                </p>
              ) : (
                route.map((code, idx) => (
                  <div
                    key={code}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-mono-num font-bold text-[var(--ink-primary)]">
                      #{idx + 1} · {code}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveRouteItem(idx, -1)}
                        aria-label={`Naikkan ${code}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-glass)] disabled:opacity-35"
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === route.length - 1}
                        onClick={() => moveRouteItem(idx, 1)}
                        aria-label={`Turunkan ${code}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-glass)] disabled:opacity-35"
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void saveRoute()}
            className="mt-4 min-h-[44px] w-full cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            Simpan Urutan Rute
          </button>
        </GlassCard>
      </div>

      {/* 4. Telegram Status & Notification History */}
      <GlassCard hoverLift={false} className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--ink-primary)]">
              <Bell size={22} weight="duotone" className="text-emerald-600" aria-hidden="true" />
              Notifikasi Telegram &amp; Riwayat
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Status konfigurasi bot:{" "}
              <strong className="text-[var(--ink-primary)]">
                {health?.telegram === "configured"
                  ? "Terkonfigurasi"
                  : "Belum dikonfigurasi (mode dry-run aktif)"}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void sendTestTelegram()}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <PaperPlaneTilt size={16} weight="fill" aria-hidden="true" />
            <span>Kirim Pesan Tes</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          {notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--ink-secondary)]">
              Belum ada riwayat pengiriman notifikasi.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-glass)] text-[var(--ink-secondary)]">
                <tr>
                  <th className="py-2 pr-3">Waktu (WIB)</th>
                  <th className="py-2 pr-3">Jenis</th>
                  <th className="py-2 pr-3">Pesan</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-glass)]">
                {notifications.map((n) => (
                  <tr key={n.id}>
                    <td className="font-mono-num py-2.5 pr-3 whitespace-nowrap text-[var(--ink-secondary)]">
                      {formatDateTimeWIB(n.created_at)}
                    </td>
                    <td className="font-mono-num py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                      {n.type}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--ink-primary)]">{n.message}</td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-lg px-2 py-0.5 font-bold uppercase ${
                          n.status === "sent"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : n.status === "failed"
                              ? "bg-red-500/15 text-red-700 dark:text-red-300"
                              : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {n.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
