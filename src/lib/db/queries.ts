import { query } from "./index";
import { ensureSchema } from "./schema";
import {
  DEFAULT_SETTINGS,
  type ActiveMissionData,
  type DetectionBox,
  type DetectionRecord,
  type EventRecord,
  type HealthData,
  type MissionState,
  type MissionStopRecord,
  type NavState,
  type NotificationRecord,
  type OverviewData,
  type PlantStatusLabel,
  type PlantWithState,
  type ReadingRecord,
  type WoodGuardSettings,
} from "../types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function computeSoilPct(
  soilRaw: number,
  dryRaw: number,
  wetRaw: number
): number {
  if (dryRaw === wetRaw) return 0;
  const pct = ((dryRaw - soilRaw) / (dryRaw - wetRaw)) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)) * 10) / 10;
}

export function getSoilLabel(
  soilPct: number | null,
  settings: WoodGuardSettings
): "Kering" | "Lembap" | "Basah" | null {
  if (soilPct === null) return null;
  if (soilPct < settings.soil_dry_pct) return "Kering";
  if (soilPct > settings.soil_wet_pct) return "Basah";
  return "Lembap";
}

export function computePlantStatus(params: {
  lastReadingAt: string | null;
  pestDetected: boolean | null;
  soilPct: number | null;
  tempC: number | null;
  settings: WoodGuardSettings;
}): { status: PlantStatusLabel; reasons: string[] } {
  const { lastReadingAt, pestDetected, soilPct, tempC, settings } = params;
  if (!lastReadingAt) {
    return { status: "Belum diperiksa", reasons: [] };
  }
  const ageSec = (Date.now() - new Date(lastReadingAt).getTime()) / 1000;
  const reasons: string[] = [];
  if (pestDetected === true) reasons.push("Hama terdeteksi");
  if (soilPct !== null && soilPct < settings.soil_dry_pct)
    reasons.push("Tanah kering");
  if (tempC !== null && tempC > settings.temp_high_c)
    reasons.push("Suhu tinggi");

  if (ageSec > settings.plant_stale_after_s) {
    return { status: "Data lama", reasons };
  }
  return {
    status: reasons.length > 0 ? "Perlu perhatian" : "Normal",
    reasons,
  };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export async function getSettings(): Promise<WoodGuardSettings> {
  await ensureSchema();
  const { rows } = await query<{ key: string; value_json: unknown }>(
    `SELECT key, value_json FROM settings`
  );
  const merged = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS) {
      merged[row.key] = row.value_json;
    }
  }
  return merged as unknown as WoodGuardSettings;
}

export async function updateSettings(
  updates: Partial<WoodGuardSettings>
): Promise<WoodGuardSettings> {
  await ensureSchema();
  const current = await getSettings();
  const nextDry = updates.soil_raw_dry ?? current.soil_raw_dry;
  const nextWet = updates.soil_raw_wet ?? current.soil_raw_wet;
  if (nextDry === nextWet) {
    throw new Error("Nilai kalibrasi soil_raw_dry dan soil_raw_wet tidak boleh sama");
  }

  for (const [key, value] of Object.entries(updates)) {
    if (key in DEFAULT_SETTINGS && value !== undefined) {
      await query(
        `INSERT INTO settings (key, value_json)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json`,
        [key, JSON.stringify(value)]
      );
    }
  }

  if (updates.pump_mode) {
    await query(`UPDATE robot_runtime SET pump_mode = $1, updated_at = NOW() WHERE id = 1`, [
      updates.pump_mode,
    ]);
  }
  return getSettings();
}

// ---------------------------------------------------------------------------
// Events & Notifications
// ---------------------------------------------------------------------------
export async function logEvent(
  type: string,
  message: string,
  plantId: number | null = null
): Promise<void> {
  await ensureSchema();
  await query(
    `INSERT INTO events (type, message, plant_id) VALUES ($1, $2, $3)`,
    [type, message, plantId]
  );
}

export async function getEvents(limit = 50): Promise<EventRecord[]> {
  await ensureSchema();
  const safeLimit = Math.max(1, Math.min(200, limit));
  const { rows } = await query<{
    id: number;
    type: string;
    message: string;
    plant_id: number | null;
    plant_code: string | null;
    created_at: Date;
  }>(
    `SELECT e.id, e.type, e.message, e.plant_id, p.code AS plant_code, e.created_at
     FROM events e
     LEFT JOIN plants p ON p.id = e.plant_id
     ORDER BY e.created_at DESC
     LIMIT $1`,
    [safeLimit]
  );
  return rows.map((r) => ({
    ...r,
    created_at: r.created_at.toISOString(),
  }));
}

export async function sendTelegramNotification(params: {
  type: string;
  message: string;
  plantId?: number | null;
  force?: boolean;
}): Promise<NotificationRecord> {
  await ensureSchema();
  const settings = await getSettings();
  const { type, message, plantId = null, force = false } = params;

  // Anti-spam cooldown check unless forced (e.g. test message)
  if (!force) {
    if (!settings.notify_enabled) {
      const { rows } = await query<{ id: number; created_at: Date }>(
        `INSERT INTO notifications (type, plant_id, channel, message, status, error)
         VALUES ($1, $2, 'telegram', $3, 'dry-run', 'Notifikasi dinonaktifkan di pengaturan')
         RETURNING id, created_at`,
        [type, plantId, message]
      );
      return {
        id: rows[0].id,
        type,
        plant_id: plantId,
        plant_code: null,
        channel: "telegram",
        message,
        status: "dry-run",
        error: "Notifikasi dinonaktifkan di pengaturan",
        created_at: rows[0].created_at.toISOString(),
      };
    }

    const recent = await query<{ id: number }>(
      `SELECT id FROM notifications
       WHERE type = $1
         AND COALESCE(plant_id, -1) = COALESCE($2, -1)
         AND created_at > NOW() - ($3 || ' seconds')::interval
       LIMIT 1`,
      [type, plantId, String(settings.notify_cooldown_s)]
    );
    if (recent.rows.length > 0) {
      return {
        id: recent.rows[0].id,
        type,
        plant_id: plantId,
        plant_code: null,
        channel: "telegram",
        message,
        status: "dry-run",
        error: "Cooldown aktif",
        created_at: new Date().toISOString(),
      };
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatIds = (process.env.TELEGRAM_CHAT_ID || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const dryRun = process.env.NOTIFY_DRY_RUN === "true" || !token || chatIds.length === 0;

  let status: "sent" | "failed" | "dry-run" = "dry-run";
  let errorText: string | null = null;

  if (dryRun) {
    status = "dry-run";
    errorText =
      !token || chatIds.length === 0
        ? "Telegram belum dikonfigurasi (mode dry-run)"
        : "Mode dry-run aktif";
  } else {
    const apiBase = (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(
      /\/$/,
      ""
    );
    try {
      for (const chatId of chatIds) {
        const res = await fetch(`${apiBase}/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: message }),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${await res.text()}`);
        }
      }
      status = "sent";
    } catch (err) {
      status = "failed";
      errorText = err instanceof Error ? err.message : "Gagal menghubungi Telegram API";
      await logEvent("notification_failed", `Gagal kirim Telegram: ${errorText}`, plantId);
    }
  }

  const { rows } = await query<{ id: number; created_at: Date }>(
    `INSERT INTO notifications (type, plant_id, channel, message, status, error)
     VALUES ($1, $2, 'telegram', $3, $4, $5)
     RETURNING id, created_at`,
    [type, plantId, message, status, errorText]
  );

  return {
    id: rows[0].id,
    type,
    plant_id: plantId,
    plant_code: null,
    channel: "telegram",
    message,
    status,
    error: errorText,
    created_at: rows[0].created_at.toISOString(),
  };
}

export async function getNotifications(limit = 50): Promise<NotificationRecord[]> {
  await ensureSchema();
  const safeLimit = Math.max(1, Math.min(200, limit));
  const { rows } = await query<{
    id: number;
    type: string;
    plant_id: number | null;
    plant_code: string | null;
    channel: string;
    message: string;
    status: "sent" | "failed" | "dry-run";
    error: string | null;
    created_at: Date;
  }>(
    `SELECT n.id, n.type, n.plant_id, p.code AS plant_code, n.channel, n.message, n.status, n.error, n.created_at
     FROM notifications n
     LEFT JOIN plants p ON p.id = n.plant_id
     ORDER BY n.created_at DESC
     LIMIT $1`,
    [safeLimit]
  );
  return rows.map((r) => ({
    ...r,
    created_at: r.created_at.toISOString(),
  }));
}

// ---------------------------------------------------------------------------
// Plants & Route
// ---------------------------------------------------------------------------
export async function getPlantsWithState(): Promise<PlantWithState[]> {
  await ensureSchema();
  const settings = await getSettings();
  const { rows } = await query<{
    id: number;
    code: string;
    name: string;
    location: string | null;
    route_order: number | null;
    created_at: Date;
    temp_c: number | null;
    air_humidity_pct: number | null;
    soil_pct: number | null;
    soil_low: boolean | null;
    last_reading_at: Date | null;
    pest_detected: boolean | null;
    pest_label: string | null;
    pest_confidence: number | null;
    pest_checked_at: Date | null;
    incomplete: boolean | null;
  }>(
    `SELECT p.id, p.code, p.name, p.location, p.route_order, p.created_at,
            ps.temp_c, ps.air_humidity_pct, ps.soil_pct, ps.soil_low, ps.last_reading_at,
            ps.pest_detected, ps.pest_label, ps.pest_confidence, ps.pest_checked_at, ps.incomplete
     FROM plants p
     LEFT JOIN plant_state ps ON ps.plant_id = p.id
     ORDER BY p.route_order ASC NULLS LAST, p.code ASC`
  );

  return rows.map((r) => {
    const lastReadingIso = r.last_reading_at ? r.last_reading_at.toISOString() : null;
    const computed = computePlantStatus({
      lastReadingAt: lastReadingIso,
      pestDetected: r.pest_detected,
      soilPct: r.soil_pct,
      tempC: r.temp_c,
      settings,
    });
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      location: r.location,
      route_order: r.route_order,
      created_at: r.created_at.toISOString(),
      state: {
        plant_id: r.id,
        temp_c: r.temp_c,
        air_humidity_pct: r.air_humidity_pct,
        soil_pct: r.soil_pct,
        soil_low: Boolean(r.soil_low),
        last_reading_at: lastReadingIso,
        pest_detected: r.pest_detected,
        pest_label: r.pest_label,
        pest_confidence: r.pest_confidence,
        pest_checked_at: r.pest_checked_at ? r.pest_checked_at.toISOString() : null,
        incomplete: Boolean(r.incomplete),
        status: computed.status,
        reasons: computed.reasons,
      },
    };
  });
}

export async function getPlantByCode(code: string): Promise<PlantWithState | null> {
  const normalized = code.trim().toUpperCase();
  const all = await getPlantsWithState();
  return all.find((p) => p.code === normalized) ?? null;
}

export async function createPlant(input: {
  code: string;
  name?: string;
  location?: string | null;
  includeInRoute?: boolean;
}): Promise<PlantWithState> {
  await ensureSchema();
  const code = input.code.trim().toUpperCase();
  if (!/^P\d{2,3}$/.test(code)) {
    throw new Error("Kode tanaman wajib mengikuti format P01 sampai P999");
  }
  const name = (input.name?.trim() || `Tanaman ${code.slice(1)}`).slice(0, 80);
  const location = input.location?.trim() || null;

  let nextOrder: number | null = null;
  if (input.includeInRoute !== false) {
    const { rows: maxRows } = await query<{ max_order: number | null }>(
      `SELECT MAX(route_order) AS max_order FROM plants`
    );
    nextOrder = (maxRows[0]?.max_order ?? 0) + 1;
  }

  const { rows } = await query<{ id: number }>(
    `INSERT INTO plants (code, name, location, route_order)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [code, name, location, nextOrder]
  );
  await query(
    `INSERT INTO plant_state (plant_id, status, reasons_json)
     VALUES ($1, 'Belum diperiksa', '[]'::jsonb)`,
    [rows[0].id]
  );
  await logEvent("plant_created", `Tanaman baru ditambahkan: ${code} (${name})`, rows[0].id);
  const created = await getPlantByCode(code);
  if (!created) throw new Error("Gagal memuat tanaman yang baru dibuat");
  return created;
}

export async function updatePlant(
  code: string,
  input: { name?: string; location?: string | null }
): Promise<PlantWithState> {
  await ensureSchema();
  const normalized = code.trim().toUpperCase();
  const existing = await getPlantByCode(normalized);
  if (!existing) throw new Error("Tanaman tidak ditemukan");

  const name = input.name?.trim() || existing.name;
  const location = input.location !== undefined ? input.location : existing.location;

  await query(`UPDATE plants SET name = $1, location = $2 WHERE code = $3`, [
    name,
    location,
    normalized,
  ]);
  const updated = await getPlantByCode(normalized);
  if (!updated) throw new Error("Gagal memuat tanaman");
  return updated;
}

export async function deletePlant(code: string): Promise<void> {
  await ensureSchema();
  const normalized = code.trim().toUpperCase();
  const activeMission = await getActiveMission();
  if (activeMission && activeMission.route.includes(normalized)) {
    const err = new Error("Tanaman sedang dipakai pada rute misi aktif") as Error & {
      status?: number;
    };
    err.status = 409;
    throw err;
  }
  const { rowCount } = await query(`DELETE FROM plants WHERE code = $1`, [normalized]);
  if (!rowCount) {
    const err = new Error("Tanaman tidak ditemukan") as Error & { status?: number };
    err.status = 404;
    throw err;
  }
  await logEvent("plant_deleted", `Tanaman ${normalized} dihapus dari sistem`);
}

export async function getRoute(): Promise<string[]> {
  await ensureSchema();
  const { rows } = await query<{ code: string }>(
    `SELECT code FROM plants WHERE route_order IS NOT NULL ORDER BY route_order ASC`
  );
  return rows.map((r) => r.code);
}

export async function updateRoute(plantCodes: string[]): Promise<string[]> {
  await ensureSchema();
  const activeMission = await getActiveMission();
  if (activeMission) {
    const err = new Error("Rute tidak dapat diubah saat misi patroli sedang berjalan") as Error & {
      status?: number;
    };
    err.status = 409;
    throw err;
  }
  const uniqueCodes = Array.from(
    new Set(plantCodes.map((c) => c.trim().toUpperCase()).filter(Boolean))
  );
  await query(`UPDATE plants SET route_order = NULL`);
  for (let i = 0; i < uniqueCodes.length; i++) {
    await query(`UPDATE plants SET route_order = $1 WHERE code = $2`, [
      i + 1,
      uniqueCodes[i],
    ]);
  }
  await logEvent("route_updated", `Rute patroli diperbarui: ${uniqueCodes.join(" -> ") || "Kosong"}`);
  return getRoute();
}

// ---------------------------------------------------------------------------
// Robot Runtime, Overview & Health
// ---------------------------------------------------------------------------
interface RuntimeRow {
  device_id: string;
  nav_state: string;
  station_index: number;
  active_plant: string | null;
  moving: boolean;
  temp_c: number | null;
  air_humidity_pct: number | null;
  soil_raw: number | null;
  soil_pct: number | null;
  soil_valid: boolean;
  obstacle_cm: number | null;
  rssi: number | null;
  pump_on: boolean;
  pump_mode: "auto" | "manual";
  pump_started_at: Date | null;
  pump_cooldown_until: Date | null;
  pest_active: boolean;
  pest_label: string | null;
  pest_confidence: number | null;
  pest_last_at: Date | null;
  buzzer_on: boolean;
  buzzer_muted_until: Date | null;
  camera_online: boolean;
  last_telemetry_at: Date | null;
  station_arrived_at: Date | null;
  valid_readings_at_station: number;
  consecutive_dry_readings: number;
  consecutive_pest_pos: number;
  consecutive_pest_neg: number;
  command_mission_id: number | null;
  command_seq: number;
  command_action: string;
  command_route_json: string[];
  mock_pest_forced: boolean;
  updated_at: Date;
}

async function getRuntimeRow(): Promise<RuntimeRow> {
  await ensureSchema();
  const { rows } = await query<RuntimeRow>(`SELECT * FROM robot_runtime WHERE id = 1`);
  return rows[0];
}

export async function getHealth(): Promise<HealthData> {
  try {
    await ensureSchema();
    const [rt, settings] = await Promise.all([getRuntimeRow(), getSettings()]);
    const now = Date.now();
    const isRobotOnline =
      rt.last_telemetry_at !== null &&
      (now - rt.last_telemetry_at.getTime()) / 1000 <= settings.device_offline_after_s;
    const detectorMode = process.env.DETECTOR_URL ? "yolov8" : "mock";
    const telegramConfigured =
      Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()) &&
      Boolean(process.env.TELEGRAM_CHAT_ID?.trim());

    return {
      ok: true,
      database: "connected",
      detector_mode: detectorMode,
      telegram: telegramConfigured ? "configured" : "not_configured",
      robot: isRobotOnline ? "online" : "offline",
      camera: rt.camera_online || isRobotOnline ? "online" : "offline",
      server_time: new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      database: "error",
      detector_mode: "mock",
      telegram: "not_configured",
      robot: "offline",
      camera: "offline",
      server_time: new Date().toISOString(),
    };
  }
}

export async function getOverview(): Promise<OverviewData> {
  await ensureSchema();
  const [rt, settings, sparkRows] = await Promise.all([
    getRuntimeRow(),
    getSettings(),
    query<{ temp_c: number | null; soil_pct: number; created_at: Date }>(
      `SELECT temp_c, soil_pct, created_at
       FROM readings
       WHERE created_at >= NOW() - INTERVAL '30 minutes'
       ORDER BY created_at ASC
       LIMIT 36`
    ),
  ]);

  const now = Date.now();
  const isRobotOnline =
    rt.last_telemetry_at !== null &&
    (now - rt.last_telemetry_at.getTime()) / 1000 <= settings.device_offline_after_s;

  const navState: NavState = isRobotOnline ? (rt.nav_state as NavState) : "offline";
  const pumpRemaining =
    rt.pump_on && rt.pump_started_at
      ? Math.max(
          0,
          Math.ceil(settings.pump_max_run_s - (now - rt.pump_started_at.getTime()) / 1000)
        )
      : 0;
  const pumpCooldown =
    rt.pump_cooldown_until && rt.pump_cooldown_until.getTime() > now
      ? Math.ceil((rt.pump_cooldown_until.getTime() - now) / 1000)
      : 0;

  let pumpBlockedReason: string | null = null;
  if (!isRobotOnline) {
    pumpBlockedReason = "Robot sedang offline";
  } else if (navState !== "at_station" || rt.moving) {
    pumpBlockedReason = "Robot tidak sedang memeriksa tanaman";
  }

  const isMuted =
    rt.buzzer_muted_until !== null && rt.buzzer_muted_until.getTime() > now;

  const sparkline_temp = sparkRows.rows
    .filter((r) => r.temp_c !== null)
    .map((r) => ({
      time: r.created_at.toISOString(),
      value: Number(r.temp_c),
    }));

  const sparkline_soil = sparkRows.rows.map((r) => ({
    time: r.created_at.toISOString(),
    value: Number(r.soil_pct),
  }));

  return {
    temp_c: rt.temp_c,
    air_humidity_pct: rt.air_humidity_pct,
    soil_pct: rt.soil_valid ? rt.soil_pct : null,
    soil_raw: rt.soil_raw,
    soil_valid: rt.soil_valid,
    soil_label: rt.soil_valid ? getSoilLabel(rt.soil_pct, settings) : null,
    pump_on: isRobotOnline ? rt.pump_on : false,
    pump_mode: rt.pump_mode,
    pump_remaining_s: pumpRemaining,
    pump_cooldown_s: pumpCooldown,
    pump_blocked_reason: pumpBlockedReason,
    pest_active: rt.pest_active,
    pest_label: rt.pest_label,
    pest_confidence: rt.pest_confidence,
    pest_last_at: rt.pest_last_at ? rt.pest_last_at.toISOString() : null,
    buzzer_on: isRobotOnline && rt.pest_active && !isMuted,
    buzzer_muted_until: isMuted && rt.buzzer_muted_until ? rt.buzzer_muted_until.toISOString() : null,
    robot_connection: isRobotOnline ? "online" : "offline",
    camera_connection: rt.camera_online || isRobotOnline ? "online" : "offline",
    nav_state: navState,
    station_index: rt.station_index,
    active_plant: navState === "at_station" ? rt.active_plant : null,
    obstacle_cm: rt.obstacle_cm,
    rssi: rt.rssi,
    last_telemetry_at: rt.last_telemetry_at ? rt.last_telemetry_at.toISOString() : null,
    sparkline_temp,
    sparkline_soil,
  };
}

export async function getRobotState() {
  const ov = await getOverview();
  return {
    state: ov.nav_state,
    station_index: ov.station_index,
    active_plant: ov.active_plant,
    mission_id: (await getActiveMission())?.id ?? null,
    since: ov.last_telemetry_at,
  };
}

// ---------------------------------------------------------------------------
// Missions
// ---------------------------------------------------------------------------
export async function getActiveMission(): Promise<ActiveMissionData | null> {
  await ensureSchema();
  const { rows } = await query<{
    id: number;
    state: MissionState;
    trigger: "manual" | "schedule";
    route_json: string[];
    stations_total: number;
    stations_done: number;
    started_at: Date;
    ended_at: Date | null;
    result_note: string | null;
  }>(
    `SELECT * FROM missions WHERE ended_at IS NULL ORDER BY id DESC LIMIT 1`
  );
  if (rows.length === 0) return null;
  const m = rows[0];
  const rt = await getRuntimeRow();
  const plants = await getPlantsWithState();
  const nameMap = new Map(plants.map((p) => [p.code, p.name]));
  const route = Array.isArray(m.route_json) ? m.route_json : [];

  const stops_progress = route.map((code, idx) => {
    const stationNum = idx + 1;
    let status: "done" | "active" | "pending" = "pending";
    if (stationNum <= m.stations_done) {
      status = "done";
    } else if (
      rt.station_index === stationNum &&
      (rt.nav_state === "at_station" || rt.nav_state === "following")
    ) {
      status = "active";
    }
    return {
      code,
      name: nameMap.get(code) ?? code,
      status,
    };
  });

  return {
    id: m.id,
    state: m.state,
    trigger: m.trigger,
    route,
    stations_total: m.stations_total,
    stations_done: m.stations_done,
    started_at: m.started_at.toISOString(),
    ended_at: m.ended_at ? m.ended_at.toISOString() : null,
    result_note: m.result_note,
    stops_progress,
  };
}

export async function startMission(trigger: "manual" | "schedule" = "manual"): Promise<ActiveMissionData> {
  await ensureSchema();
  const active = await getActiveMission();
  if (active) {
    const err = new Error("Misi patroli masih berjalan") as Error & { status?: number };
    err.status = 409;
    throw err;
  }

  const route = await getRoute();
  if (route.length === 0) {
    const err = new Error("Rute patroli kosong. Tambahkan minimal satu tanaman ke rute.") as Error & {
      status?: number;
    };
    err.status = 409;
    throw err;
  }

  const { rows } = await query<{ id: number }>(
    `INSERT INTO missions (state, trigger, route_json, stations_total, stations_done)
     VALUES ('starting', $1, $2::jsonb, $3, 0)
     RETURNING id`,
    [trigger, JSON.stringify(route), route.length]
  );
  const missionId = rows[0].id;

  await query(
    `UPDATE robot_runtime
     SET command_mission_id = $1,
         command_seq = command_seq + 1,
         command_action = 'start',
         command_route_json = $2::jsonb,
         nav_state = CASE WHEN nav_state = 'idle_home' OR last_telemetry_at IS NULL THEN 'following' ELSE nav_state END,
         updated_at = NOW()
     WHERE id = 1`,
    [missionId, JSON.stringify(route)]
  );

  await logEvent(
    "mission_started",
    `Patroli #${missionId} dimulai (${trigger === "manual" ? "Manual" : "Terjadwal"}): ${route.join(" -> ")}`
  );

  const mission = await getActiveMission();
  if (!mission) throw new Error("Gagal membuat misi");
  return mission;
}

export async function pauseMission(): Promise<ActiveMissionData> {
  await ensureSchema();
  const active = await getActiveMission();
  if (!active) {
    const err = new Error("Tidak ada misi aktif untuk dijeda") as Error & { status?: number };
    err.status = 409;
    throw err;
  }
  await query(`UPDATE missions SET state = 'paused' WHERE id = $1`, [active.id]);
  await query(
    `UPDATE robot_runtime
     SET command_seq = command_seq + 1,
         command_action = 'pause',
         nav_state = 'paused',
         moving = FALSE,
         updated_at = NOW()
     WHERE id = 1`
  );
  await logEvent("mission_paused", `Patroli #${active.id} dijeda oleh operator`);
  return (await getActiveMission())!;
}

export async function resumeMission(): Promise<ActiveMissionData> {
  await ensureSchema();
  const active = await getActiveMission();
  if (!active) {
    const err = new Error("Tidak ada misi aktif untuk dilanjutkan") as Error & { status?: number };
    err.status = 409;
    throw err;
  }
  await query(`UPDATE missions SET state = 'running' WHERE id = $1`, [active.id]);
  await query(
    `UPDATE robot_runtime
     SET command_seq = command_seq + 1,
         command_action = 'resume',
         nav_state = 'following',
         moving = TRUE,
         updated_at = NOW()
     WHERE id = 1`
  );
  await logEvent("mission_resumed", `Patroli #${active.id} dilanjutkan`);
  return (await getActiveMission())!;
}

export async function returnMissionHome(): Promise<ActiveMissionData | null> {
  await ensureSchema();
  const active = await getActiveMission();
  if (!active) {
    const err = new Error("Tidak ada misi aktif") as Error & { status?: number };
    err.status = 409;
    throw err;
  }
  await query(`UPDATE missions SET state = 'returning' WHERE id = $1`, [active.id]);
  await query(
    `UPDATE robot_runtime
     SET command_seq = command_seq + 1,
         command_action = 'return_home',
         nav_state = 'returning',
         pump_on = FALSE,
         moving = TRUE,
         updated_at = NOW()
     WHERE id = 1`
  );
  await logEvent("mission_returned", `Perintah kembali ke Home dikirim untuk Patroli #${active.id}`);
  return getActiveMission();
}

export async function getMissionsHistory(limit = 30, offset = 0) {
  await ensureSchema();
  const safeLimit = Math.max(1, Math.min(100, limit));
  const safeOffset = Math.max(0, offset);
  const [{ rows }, { rows: countRows }] = await Promise.all([
    query<{
      id: number;
      state: MissionState;
      trigger: "manual" | "schedule";
      route_json: string[];
      stations_total: number;
      stations_done: number;
      started_at: Date;
      ended_at: Date | null;
      result_note: string | null;
    }>(
      `SELECT * FROM missions ORDER BY started_at DESC LIMIT $1 OFFSET $2`,
      [safeLimit, safeOffset]
    ),
    query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM missions`),
  ]);

  return {
    total: Number(countRows[0]?.total ?? 0),
    items: rows.map((m) => ({
      id: m.id,
      state: m.state,
      trigger: m.trigger,
      route: Array.isArray(m.route_json) ? m.route_json : [],
      stations_total: m.stations_total,
      stations_done: m.stations_done,
      started_at: m.started_at.toISOString(),
      ended_at: m.ended_at ? m.ended_at.toISOString() : null,
      result_note: m.result_note,
    })),
  };
}

export async function getMissionDetail(id: number): Promise<{
  mission: Omit<ActiveMissionData, "stops_progress">;
  stops: MissionStopRecord[];
} | null> {
  await ensureSchema();
  const { rows } = await query<{
    id: number;
    state: MissionState;
    trigger: "manual" | "schedule";
    route_json: string[];
    stations_total: number;
    stations_done: number;
    started_at: Date;
    ended_at: Date | null;
    result_note: string | null;
  }>(`SELECT * FROM missions WHERE id = $1`, [id]);

  if (rows.length === 0) return null;
  const m = rows[0];
  const { rows: stopRows } = await query<{
    id: number;
    mission_id: number;
    plant_id: number;
    plant_code: string;
    plant_name: string;
    arrived_at: Date;
    left_at: Date | null;
    temp_c: number | null;
    soil_pct: number | null;
    pest_detected: boolean | null;
    pump_ran: boolean;
    complete: boolean;
    status: string | null;
  }>(
    `SELECT ms.*, p.code AS plant_code, p.name AS plant_name
     FROM mission_stops ms
     JOIN plants p ON p.id = ms.plant_id
     WHERE ms.mission_id = $1
     ORDER BY ms.arrived_at ASC`,
    [id]
  );

  return {
    mission: {
      id: m.id,
      state: m.state,
      trigger: m.trigger,
      route: Array.isArray(m.route_json) ? m.route_json : [],
      stations_total: m.stations_total,
      stations_done: m.stations_done,
      started_at: m.started_at.toISOString(),
      ended_at: m.ended_at ? m.ended_at.toISOString() : null,
      result_note: m.result_note,
    },
    stops: stopRows.map((s) => ({
      ...s,
      arrived_at: s.arrived_at.toISOString(),
      left_at: s.left_at ? s.left_at.toISOString() : null,
    })),
  };
}

// ---------------------------------------------------------------------------
// Telemetry Ingest (FR-23, §7.1-§7.8)
// ---------------------------------------------------------------------------
export interface TelemetryPayload {
  device_id?: string;
  nav_state: NavState;
  station_index: number;
  mission_id?: number | null;
  ack_seq?: number;
  moving: boolean;
  temp_c: number | null;
  air_humidity_pct: number | null;
  soil_raw: number;
  pump_on: boolean;
  buzzer_on: boolean;
  obstacle_cm?: number | null;
  uptime_s?: number;
  rssi?: number | null;
}

export async function ingestTelemetry(payload: TelemetryPayload) {
  await ensureSchema();
  const [settings, rt, activeMission] = await Promise.all([
    getSettings(),
    getRuntimeRow(),
    getActiveMission(),
  ]);

  const now = new Date();
  const route = activeMission?.route ?? (await getRoute());
  const activePlantCode =
    payload.nav_state === "at_station" &&
    payload.station_index >= 1 &&
    payload.station_index <= route.length
      ? route[payload.station_index - 1]
      : null;

  let activePlantId: number | null = null;
  if (activePlantCode) {
    const pRow = await query<{ id: number }>(`SELECT id FROM plants WHERE code = $1`, [
      activePlantCode,
    ]);
    activePlantId = pRow.rows[0]?.id ?? null;
  }

  // Station arrival tracking
  const enteredNewStation =
    payload.nav_state === "at_station" &&
    (rt.nav_state !== "at_station" || rt.station_index !== payload.station_index);

  const stationArrivedAt =
    payload.nav_state !== "at_station"
      ? null
      : enteredNewStation
        ? now
        : rt.station_arrived_at ?? now;

  if (enteredNewStation && activePlantCode) {
    await logEvent(
      "station_arrived",
      `Robot tiba di ${activePlantCode} untuk pemeriksaan`,
      activePlantId
    );
    if (activeMission && activePlantId) {
      await query(
        `INSERT INTO mission_stops (mission_id, plant_id, arrived_at)
         VALUES ($1, $2, NOW())`,
        [activeMission.id, activePlantId]
      );
    }
  }

  // Compute dwell & valid reading status (§7.6)
  const dwellSec = stationArrivedAt
    ? (now.getTime() - stationArrivedAt.getTime()) / 1000
    : 0;
  const soilValid =
    payload.nav_state === "at_station" &&
    !payload.moving &&
    dwellSec >= settings.inspect_settle_s;

  const validCount =
    payload.nav_state !== "at_station"
      ? 0
      : enteredNewStation
        ? 0
        : soilValid
          ? rt.valid_readings_at_station + 1
          : rt.valid_readings_at_station;

  const soilPct = computeSoilPct(
    payload.soil_raw,
    settings.soil_raw_dry,
    settings.soil_raw_wet
  );

  // Pump interlock & auto control (§7.3)
  let pumpCommand = rt.pump_on;
  let pumpStartedAt = rt.pump_started_at;
  let pumpCooldownUntil = rt.pump_cooldown_until;
  let consecutiveDry = soilValid && soilPct < settings.pump_on_below_pct
    ? rt.consecutive_dry_readings + 1
    : 0;

  if (payload.nav_state !== "at_station" || payload.moving) {
    if (pumpCommand) {
      pumpCommand = false;
      pumpStartedAt = null;
      await logEvent("pump_off", "Pompa dimatikan otomatis (interlock motor bergerak)");
    }
    consecutiveDry = 0;
  } else {
    // Check max run safety timer
    if (
      pumpCommand &&
      pumpStartedAt &&
      (now.getTime() - pumpStartedAt.getTime()) / 1000 >= settings.pump_max_run_s
    ) {
      pumpCommand = false;
      pumpStartedAt = null;
      pumpCooldownUntil = new Date(now.getTime() + settings.pump_cooldown_s * 1000);
      await logEvent(
        "pump_off",
        `Pompa berhenti otomatis (batas durasi ${settings.pump_max_run_s} dtk tercapai)`,
        activePlantId
      );
    }

    if (rt.pump_mode === "auto" && soilValid) {
      const inCooldown =
        pumpCooldownUntil !== null && pumpCooldownUntil.getTime() > now.getTime();
      if (!pumpCommand && consecutiveDry >= 2 && !inCooldown) {
        pumpCommand = true;
        pumpStartedAt = now;
        await logEvent(
          "pump_on",
          `Pompa otomatis menyala untuk ${activePlantCode ?? "tanaman"} (tanah ${soilPct}%)`,
          activePlantId
        );
      } else if (pumpCommand && soilPct >= settings.pump_off_above_pct) {
        pumpCommand = false;
        pumpStartedAt = null;
        pumpCooldownUntil = new Date(now.getTime() + settings.pump_cooldown_s * 1000);
        await logEvent(
          "pump_off",
          `Pompa berhenti otomatis: kelembapan tanah cukup (${soilPct}%)`,
          activePlantId
        );
      }
    }
  }

  // Save reading
  await query(
    `INSERT INTO readings (
       plant_id, device_id, mission_id, nav_state, station_index, moving, soil_valid,
       temp_c, air_humidity_pct, soil_raw, soil_pct, pump_on, buzzer_on, obstacle_cm, rssi
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      soilValid ? activePlantId : null,
      payload.device_id || "woodguard-01",
      activeMission?.id ?? payload.mission_id ?? null,
      payload.nav_state,
      payload.station_index,
      payload.moving,
      soilValid,
      payload.temp_c,
      payload.air_humidity_pct,
      payload.soil_raw,
      soilPct,
      pumpCommand,
      rt.pest_active,
      payload.obstacle_cm ?? null,
      payload.rssi ?? null,
    ]
  );

  // Update plant_state if soilValid & at activePlantId
  if (soilValid && activePlantId && activePlantCode) {
    const prevState = await query<{ soil_low: boolean; pest_detected: boolean | null }>(
      `SELECT soil_low, pest_detected FROM plant_state WHERE plant_id = $1`,
      [activePlantId]
    );
    const wasLow = Boolean(prevState.rows[0]?.soil_low);
    const currentPest = rt.mock_pest_forced
      ? true
      : (prevState.rows[0]?.pest_detected ?? rt.pest_active);
    const isNowLow = soilPct < settings.soil_dry_pct;
    const computed = computePlantStatus({
      lastReadingAt: now.toISOString(),
      pestDetected: currentPest,
      soilPct,
      tempC: payload.temp_c,
      settings,
    });

    await query(
      `INSERT INTO plant_state (
         plant_id, temp_c, air_humidity_pct, soil_pct, soil_low, last_reading_at,
         pest_detected, pest_checked_at, status, reasons_json
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$6,$8,$9::jsonb)
       ON CONFLICT (plant_id) DO UPDATE SET
         temp_c = COALESCE(EXCLUDED.temp_c, plant_state.temp_c),
         air_humidity_pct = COALESCE(EXCLUDED.air_humidity_pct, plant_state.air_humidity_pct),
         soil_pct = EXCLUDED.soil_pct,
         soil_low = EXCLUDED.soil_low,
         last_reading_at = EXCLUDED.last_reading_at,
         pest_detected = EXCLUDED.pest_detected,
         pest_checked_at = EXCLUDED.pest_checked_at,
         status = EXCLUDED.status,
         reasons_json = EXCLUDED.reasons_json`,
      [
        activePlantId,
        payload.temp_c,
        payload.air_humidity_pct,
        soilPct,
        isNowLow,
        now.toISOString(),
        currentPest,
        computed.status,
        JSON.stringify(computed.reasons),
      ]
    );

    if (!wasLow && isNowLow && settings.notify_soil_low) {
      await sendTelegramNotification({
        type: "soil_low",
        plantId: activePlantId,
        message: `⚠️ Kelembapan tanah terlalu rendah pada Tanaman ${activePlantCode} (${Math.round(soilPct)}%)`,
      });
    }
  }

  // Inspection Hold decision (§7.7)
  let hold = false;
  if (payload.nav_state === "at_station") {
    const timedOut = dwellSec >= settings.inspect_max_dwell_s;
    const satisfied =
      dwellSec >= settings.inspect_min_dwell_s &&
      validCount >= 2 &&
      !pumpCommand;

    if (timedOut) {
      hold = false;
      pumpCommand = false;
      await logEvent(
        "inspection_timeout",
        `Batas waktu pemeriksaan di ${activePlantCode ?? "stasiun"} tercapai`,
        activePlantId
      );
      if (activePlantId) {
        await query(`UPDATE plant_state SET incomplete = TRUE WHERE plant_id = $1`, [
          activePlantId,
        ]);
      }
    } else if (satisfied) {
      hold = false;
    } else {
      hold = true;
    }

    // Close active stop & increment stations_done when hold releases
    if (!hold && activeMission && activePlantId) {
      const openStop = await query<{ id: number }>(
        `SELECT id FROM mission_stops
         WHERE mission_id = $1 AND plant_id = $2 AND left_at IS NULL
         ORDER BY id DESC LIMIT 1`,
        [activeMission.id, activePlantId]
      );
      if (openStop.rows.length > 0) {
        await query(
          `UPDATE mission_stops
           SET left_at = NOW(), temp_c = $1, soil_pct = $2, pest_detected = $3,
               pump_ran = $4, complete = $5, status = $6
           WHERE id = $7`,
          [
            payload.temp_c,
            soilPct,
            rt.pest_active,
            pumpCommand || rt.pump_on,
            !timedOut,
            soilPct < settings.soil_dry_pct || rt.pest_active ? "Perlu perhatian" : "Normal",
            openStop.rows[0].id,
          ]
        );
        await query(
          `UPDATE missions
           SET stations_done = LEAST(stations_total, stations_done + 1),
               state = CASE WHEN state = 'starting' THEN 'running' ELSE state END
           WHERE id = $1`,
          [activeMission.id]
        );
      }
    }
  }

  // Mission completion sync when robot reports idle_home
  if (activeMission) {
    if (payload.nav_state === "following" && activeMission.state === "starting") {
      await query(`UPDATE missions SET state = 'running' WHERE id = $1`, [activeMission.id]);
    } else if (
      payload.nav_state === "idle_home" &&
      (activeMission.state === "running" || activeMission.state === "returning")
    ) {
      const finalState: MissionState =
        activeMission.stations_done >= activeMission.stations_total
          ? "completed"
          : "returned";
      await query(
        `UPDATE missions SET state = $1, ended_at = NOW(), result_note = $2 WHERE id = $3`,
        [
          finalState,
          finalState === "completed"
            ? `Semua ${activeMission.stations_total} tanaman berhasil diperiksa`
            : "Robot kembali ke Home sebelum rute selesai",
          activeMission.id,
        ]
      );
      await logEvent(
        finalState === "completed" ? "mission_completed" : "mission_returned",
        `Patroli #${activeMission.id} berakhir (${finalState === "completed" ? "Selesai" : "Kembali ke Home"})`
      );
      if (finalState === "completed" && settings.notify_mission_done) {
        const plants = await getPlantsWithState();
        const attn = plants.filter((p) => p.state.status === "Perlu perhatian");
        const codes = attn.map((p) => p.code).join(", ");
        await sendTelegramNotification({
          type: "mission_done",
          message: `✅ Patroli selesai: ${activeMission.stations_total} tanaman diperiksa, ${attn.length} perlu perhatian${codes ? ` (${codes})` : ""}`,
        });
      }
    }
  }

  // Robot safety alerts
  if (payload.nav_state === "blocked" && rt.nav_state !== "blocked") {
    await logEvent("robot_blocked", `Robot terhalang rintangan di indeks ${payload.station_index}`);
    if (settings.notify_robot_issue) {
      await sendTelegramNotification({
        type: "robot_blocked",
        message: `⚠️ WOODGUARD terhalang rintangan (${activePlantCode ? `di Tanaman ${activePlantCode}` : "di jalur patroli"})`,
      });
    }
  } else if (payload.nav_state === "lost_line" && rt.nav_state !== "lost_line") {
    await logEvent("line_lost", "Robot kehilangan sinyal garis jalur patroli");
    if (settings.notify_robot_issue) {
      await sendTelegramNotification({
        type: "line_lost",
        message: `⚠️ WOODGUARD kehilangan jalur (${activePlantCode ? `dekat Tanaman ${activePlantCode}` : "di lintasan"})`,
      });
    }
  }

  const isMuted =
    rt.buzzer_muted_until !== null && rt.buzzer_muted_until.getTime() > now.getTime();
  const buzzerCommand = rt.pest_active && !isMuted;

  // Persist runtime snapshot
  await query(
    `UPDATE robot_runtime SET
       device_id = $1,
       nav_state = $2,
       station_index = $3,
       active_plant = $4,
       moving = $5,
       temp_c = COALESCE($6, temp_c),
       air_humidity_pct = COALESCE($7, air_humidity_pct),
       soil_raw = $8,
       soil_pct = $9,
       soil_valid = $10,
       obstacle_cm = $11,
       rssi = COALESCE($12, rssi),
       pump_on = $13,
       pump_started_at = $14,
       pump_cooldown_until = $15,
       buzzer_on = $16,
       last_telemetry_at = NOW(),
       station_arrived_at = $17,
       valid_readings_at_station = $18,
       consecutive_dry_readings = $19,
       updated_at = NOW()
     WHERE id = 1`,
    [
      payload.device_id || "woodguard-01",
      payload.nav_state,
      payload.station_index,
      activePlantCode,
      payload.moving,
      payload.temp_c,
      payload.air_humidity_pct,
      payload.soil_raw,
      soilPct,
      soilValid,
      payload.obstacle_cm ?? null,
      payload.rssi ?? null,
      pumpCommand,
      pumpStartedAt,
      pumpCooldownUntil,
      buzzerCommand,
      stationArrivedAt,
      validCount,
      consecutiveDry,
    ]
  );

  const updatedRt = await getRuntimeRow();
  const latestMission = await getActiveMission();

  return {
    ok: true,
    server_time: now.toISOString(),
    active_plant: activePlantCode,
    commands: {
      pump: pumpCommand,
      buzzer: buzzerCommand,
      hold,
      mission: latestMission
        ? {
            id: latestMission.id,
            seq: updatedRt.command_seq,
            action:
              payload.ack_seq && payload.ack_seq >= updatedRt.command_seq
                ? "none"
                : updatedRt.command_action,
            route: latestMission.route,
          }
        : null,
    },
  };
}

// ---------------------------------------------------------------------------
// Pump & Buzzer & Calibration Controls
// ---------------------------------------------------------------------------
export async function controlPump(input: {
  mode?: "auto" | "manual";
  on?: boolean;
}) {
  await ensureSchema();
  const [rt, settings] = await Promise.all([getRuntimeRow(), getSettings()]);
  const now = Date.now();
  const isRobotOnline =
    rt.last_telemetry_at !== null &&
    (now - rt.last_telemetry_at.getTime()) / 1000 <= settings.device_offline_after_s;

  const nextMode = input.mode ?? rt.pump_mode;

  if (input.on === true) {
    if (!isRobotOnline || rt.nav_state !== "at_station" || rt.moving) {
      const err = new Error("Robot tidak sedang memeriksa tanaman") as Error & {
        status?: number;
      };
      err.status = 409;
      throw err;
    }
  }

  let nextPumpOn = rt.pump_on;
  let nextStartedAt = rt.pump_started_at;
  if (input.on !== undefined) {
    nextPumpOn = input.on;
    nextStartedAt = input.on ? new Date() : null;
  }

  await query(
    `UPDATE robot_runtime
     SET pump_mode = $1, pump_on = $2, pump_started_at = $3, updated_at = NOW()
     WHERE id = 1`,
    [nextMode, nextPumpOn, nextStartedAt]
  );
  await updateSettings({ pump_mode: nextMode });

  if (input.on !== undefined) {
    await logEvent(
      input.on ? "pump_on" : "pump_off",
      input.on
        ? `Pompa dinyalakan manual oleh operator (mode ${nextMode})`
        : "Pompa dimatikan manual oleh operator"
    );
  }

  return getPumpStatus();
}

export async function getPumpStatus() {
  const ov = await getOverview();
  return {
    mode: ov.pump_mode,
    on: ov.pump_on,
    remaining_s: ov.pump_remaining_s,
    cooldown_s: ov.pump_cooldown_s,
    blocked_reason: ov.pump_blocked_reason,
  };
}

export async function muteBuzzer(seconds?: number) {
  await ensureSchema();
  const settings = await getSettings();
  const dur = Math.max(5, Math.min(600, seconds ?? settings.buzzer_mute_default_s));
  const until = new Date(Date.now() + dur * 1000);
  await query(
    `UPDATE robot_runtime SET buzzer_muted_until = $1, buzzer_on = FALSE, updated_at = NOW() WHERE id = 1`,
    [until]
  );
  await logEvent("buzzer_muted", `Buzzer dibisukan selama ${dur} detik`);
  return { ok: true, muted_until: until.toISOString(), seconds: dur };
}

export async function calibrateSoil(point: "dry" | "wet") {
  await ensureSchema();
  const rt = await getRuntimeRow();
  if (rt.soil_raw === null) {
    const err = new Error(
      "Belum ada pembacaan sensor soil_raw dari robot. Jalankan robot atau simulator terlebih dahulu."
    ) as Error & { status?: number };
    err.status = 409;
    throw err;
  }
  const settings = await getSettings();
  if (point === "dry") {
    if (rt.soil_raw === settings.soil_raw_wet) {
      throw new Error("Nilai soil_raw sama dengan titik kalibrasi basah");
    }
    await updateSettings({ soil_raw_dry: rt.soil_raw });
    await logEvent("calibration_updated", `Kalibrasi titik KERING diatur ke ${rt.soil_raw}`);
  } else {
    if (rt.soil_raw === settings.soil_raw_dry) {
      throw new Error("Nilai soil_raw sama dengan titik kalibrasi kering");
    }
    await updateSettings({ soil_raw_wet: rt.soil_raw });
    await logEvent("calibration_updated", `Kalibrasi titik BASAH diatur ke ${rt.soil_raw}`);
  }
  return getSettings();
}

// ---------------------------------------------------------------------------
// Detections & Mock Pest Simulation (FR-14, FR-16, §7.4)
// ---------------------------------------------------------------------------
export async function recordDetection(input: {
  detected: boolean;
  label: string | null;
  confidence: number;
  boxes: DetectionBox[];
  imageData?: string | null;
  source: "yolo" | "mock";
  plantCode?: string | null;
}) {
  await ensureSchema();
  const [rt, activeMission, settings] = await Promise.all([
    getRuntimeRow(),
    getActiveMission(),
    getSettings(),
  ]);

  const targetCode = input.plantCode ?? rt.active_plant;
  let plantId: number | null = null;
  if (targetCode) {
    const p = await query<{ id: number }>(`SELECT id FROM plants WHERE code = $1`, [
      targetCode,
    ]);
    plantId = p.rows[0]?.id ?? null;
  }

  const { rows } = await query<{ id: number; created_at: Date }>(
    `INSERT INTO detections (plant_id, mission_id, detected, label, confidence, boxes_json, image_data, source)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)
     RETURNING id, created_at`,
    [
      plantId,
      activeMission?.id ?? null,
      input.detected,
      input.label,
      input.confidence,
      JSON.stringify(input.boxes),
      input.imageData ?? null,
      input.source,
    ]
  );

  const wasActive = rt.pest_active;
  const isMuted =
    rt.buzzer_muted_until !== null && rt.buzzer_muted_until.getTime() > Date.now();

  await query(
    `UPDATE robot_runtime
     SET pest_active = $1,
         pest_label = $2,
         pest_confidence = $3,
         pest_last_at = CASE WHEN $1 THEN NOW() ELSE pest_last_at END,
         buzzer_on = CASE WHEN $1 AND NOT $4 THEN TRUE ELSE FALSE END,
         camera_online = TRUE,
         updated_at = NOW()
     WHERE id = 1`,
    [input.detected, input.label, input.confidence, isMuted]
  );

  if (plantId) {
    const st = await query<{
      soil_pct: number | null;
      temp_c: number | null;
      last_reading_at: Date | null;
    }>(`SELECT soil_pct, temp_c, last_reading_at FROM plant_state WHERE plant_id = $1`, [
      plantId,
    ]);
    const nowIso = new Date().toISOString();
    const computed = computePlantStatus({
      lastReadingAt: st.rows[0]?.last_reading_at?.toISOString() ?? nowIso,
      pestDetected: input.detected,
      soilPct: st.rows[0]?.soil_pct ?? null,
      tempC: st.rows[0]?.temp_c ?? null,
      settings,
    });
    await query(
      `UPDATE plant_state
       SET pest_detected = $1,
           pest_label = $2,
           pest_confidence = $3,
           pest_checked_at = NOW(),
           last_reading_at = COALESCE(last_reading_at, NOW()),
           status = $4,
           reasons_json = $5::jsonb
       WHERE plant_id = $6`,
      [
        input.detected,
        input.label,
        input.confidence,
        computed.status,
        JSON.stringify(computed.reasons),
        plantId,
      ]
    );
  }

  if (input.detected && !wasActive) {
    const msg = targetCode
      ? `⚠️ Hama terdeteksi pada Tanaman ${targetCode}`
      : "⚠️ Hama terdeteksi (robot sedang bergerak)";
    await logEvent("pest_detected", `${msg} (${input.label ?? "hama"} ${Math.round(input.confidence * 100)}%)`, plantId);
    if (settings.notify_pest) {
      await sendTelegramNotification({ type: "pest", message: msg, plantId });
    }
  } else if (!input.detected && wasActive) {
    await logEvent("pest_cleared", "Status hama kembali aman, buzzer dimatikan", plantId);
  }

  return {
    id: rows[0].id,
    created_at: rows[0].created_at.toISOString(),
  };
}

export async function setMockPest(detected: boolean) {
  await ensureSchema();
  const rt = await getRuntimeRow();
  await query(
    `UPDATE robot_runtime SET mock_pest_forced = $1, updated_at = NOW() WHERE id = 1`,
    [detected]
  );

  const targetPlant = rt.active_plant || "P02";
  return recordDetection({
    detected,
    label: detected ? "ulat_daun" : null,
    confidence: detected ? 0.92 : 0.04,
    boxes: detected
      ? [{ label: "ulat_daun", confidence: 0.92, box: [185, 115, 430, 325] }]
      : [],
    source: "mock",
    plantCode: targetPlant,
  });
}

export async function getDetections(params: {
  limit?: number;
  offset?: number;
  plantCode?: string | null;
}) {
  await ensureSchema();
  const safeLimit = Math.max(1, Math.min(100, params.limit ?? 24));
  const safeOffset = Math.max(0, params.offset ?? 0);

  const whereClause = params.plantCode ? `WHERE p.code = $3` : "";
  const queryParams = params.plantCode
    ? [safeLimit, safeOffset, params.plantCode.toUpperCase()]
    : [safeLimit, safeOffset];

  const { rows } = await query<{
    id: number;
    plant_id: number | null;
    plant_code: string | null;
    plant_name: string | null;
    mission_id: number | null;
    detected: boolean;
    label: string | null;
    confidence: number;
    boxes_json: DetectionBox[];
    image_data: string | null;
    source: "yolo" | "mock";
    created_at: Date;
  }>(
    `SELECT d.id, d.plant_id, p.code AS plant_code, p.name AS plant_name,
            d.mission_id, d.detected, d.label, d.confidence, d.boxes_json, d.image_data, d.source, d.created_at
     FROM detections d
     LEFT JOIN plants p ON p.id = d.plant_id
     ${whereClause}
     ORDER BY d.created_at DESC
     LIMIT $1 OFFSET $2`,
    queryParams
  );

  const countRes = params.plantCode
    ? await query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM detections d JOIN plants p ON p.id = d.plant_id WHERE p.code = $1`,
        [params.plantCode.toUpperCase()]
      )
    : await query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM detections`);

  return {
    total: Number(countRes.rows[0]?.total ?? 0),
    items: rows.map(
      (r): DetectionRecord => ({
        id: r.id,
        plant_id: r.plant_id,
        plant_code: r.plant_code,
        plant_name: r.plant_name,
        mission_id: r.mission_id,
        detected: r.detected,
        label: r.label,
        confidence: Number(r.confidence),
        boxes: Array.isArray(r.boxes_json) ? r.boxes_json : [],
        image_data: r.image_data,
        source: r.source,
        created_at: r.created_at.toISOString(),
      })
    ),
  };
}

// ---------------------------------------------------------------------------
// Readings & Time-Series Charts (FR-12, FR-15)
// ---------------------------------------------------------------------------
export async function getReadingsRange(range: "1h" | "24h" | "7d" = "1h"): Promise<ReadingRecord[]> {
  await ensureSchema();
  const intervalMap = {
    "1h": "1 hour",
    "24h": "24 hours",
    "7d": "7 days",
  };
  const interval = intervalMap[range] ?? "1 hour";
  const { rows } = await query<{
    id: number;
    plant_id: number | null;
    plant_code: string | null;
    device_id: string;
    mission_id: number | null;
    nav_state: string;
    station_index: number;
    moving: boolean;
    soil_valid: boolean;
    temp_c: number | null;
    air_humidity_pct: number | null;
    soil_raw: number;
    soil_pct: number;
    pump_on: boolean;
    buzzer_on: boolean;
    obstacle_cm: number | null;
    rssi: number | null;
    created_at: Date;
  }>(
    `SELECT r.*, p.code AS plant_code
     FROM readings r
     LEFT JOIN plants p ON p.id = r.plant_id
     WHERE r.created_at >= NOW() - ($1)::interval
     ORDER BY r.created_at ASC
     LIMIT 400`,
    [interval]
  );

  return rows.map((r) => ({
    ...r,
    created_at: r.created_at.toISOString(),
  }));
}

export async function getPlantReadings(code: string, limit = 120): Promise<ReadingRecord[]> {
  await ensureSchema();
  const safeLimit = Math.max(1, Math.min(500, limit));
  const { rows } = await query<{
    id: number;
    plant_id: number | null;
    plant_code: string | null;
    device_id: string;
    mission_id: number | null;
    nav_state: string;
    station_index: number;
    moving: boolean;
    soil_valid: boolean;
    temp_c: number | null;
    air_humidity_pct: number | null;
    soil_raw: number;
    soil_pct: number;
    pump_on: boolean;
    buzzer_on: boolean;
    obstacle_cm: number | null;
    rssi: number | null;
    created_at: Date;
  }>(
    `SELECT r.*, p.code AS plant_code
     FROM readings r
     JOIN plants p ON p.id = r.plant_id
     WHERE p.code = $1
     ORDER BY r.created_at DESC
     LIMIT $2`,
    [code.trim().toUpperCase(), safeLimit]
  );

  return rows
    .reverse()
    .map((r) => ({
      ...r,
      created_at: r.created_at.toISOString(),
    }));
}

// ---------------------------------------------------------------------------
// Built-in Full-Stack Cloud Simulator Tick (PRD §12.2 for zero-hardware Vercel demos!)
// ---------------------------------------------------------------------------
export async function advanceSimulatorStep() {
  await ensureSchema();
  const [rt, activeMission, settings] = await Promise.all([
    getRuntimeRow(),
    getActiveMission(),
    getSettings(),
  ]);

  const route = activeMission?.route ?? (await getRoute());
  const totalStations = Math.max(1, route.length);

  let nextNav: NavState = rt.nav_state as NavState;
  let nextStation = rt.station_index;
  let moving = rt.moving;

  if (!activeMission) {
    // Heartbeat idle at Home so robot stays online
    nextNav = "idle_home";
    nextStation = 0;
    moving = false;
  } else if (activeMission.state === "paused") {
    nextNav = "paused";
    moving = false;
  } else if (activeMission.state === "returning") {
    if (rt.station_index > 1) {
      nextNav = "returning";
      nextStation = rt.station_index - 1;
      moving = true;
    } else {
      nextNav = "idle_home";
      nextStation = 0;
      moving = false;
    }
  } else {
    // Active patrol progression
    if (rt.nav_state === "idle_home" || rt.nav_state === "offline" || rt.nav_state === "paused") {
      nextNav = "following";
      nextStation = Math.max(1, rt.station_index || 1);
      moving = true;
    } else if (rt.nav_state === "following") {
      nextNav = "at_station";
      nextStation = Math.max(1, Math.min(totalStations, rt.station_index || 1));
      moving = false;
    } else if (rt.nav_state === "at_station") {
      const dwell = rt.station_arrived_at
        ? (Date.now() - rt.station_arrived_at.getTime()) / 1000
        : 0;
      // Stay at station for 2 valid ticks so pump/soil/pest evaluations run visibly
      if (dwell < Math.max(settings.inspect_min_dwell_s, 4) || rt.valid_readings_at_station < 2 || rt.pump_on) {
        nextNav = "at_station";
        moving = false;
      } else if (rt.station_index < totalStations) {
        nextNav = "following";
        nextStation = rt.station_index + 1;
        moving = true;
      } else {
        nextNav = "turning";
        moving = true;
      }
    } else if (rt.nav_state === "turning") {
      nextNav = "returning";
      moving = true;
    } else if (rt.nav_state === "returning") {
      if (rt.station_index > 1) {
        nextStation = rt.station_index - 1;
        nextNav = "returning";
        moving = true;
      } else {
        nextStation = 0;
        nextNav = "idle_home";
        moving = false;
      }
    }
  }

  // Deterministic realistic botanical sensor profiles per station (matching PRD §3 reference!)
  let targetSoilPct = 44;
  let targetTemp = 28.2;
  let targetHumidity = 66;

  if (nextNav === "at_station") {
    if (nextStation === 1) {
      targetSoilPct = 42 + (Math.random() * 2 - 1);
      targetTemp = 28.0 + (Math.random() * 0.6 - 0.3);
      targetHumidity = 65;
    } else if (nextStation === 2) {
      // Simulate dry soil at P02 -> auto-waters smoothly when pump runs
      targetSoilPct = rt.pump_on ? Math.min(50, (rt.soil_pct ?? 21) + 14) : 21;
      targetTemp = 30.2 + (Math.random() * 0.5 - 0.2);
      targetHumidity = 59;
    } else {
      targetSoilPct = 51 + (Math.random() * 3 - 1.5);
      targetTemp = 27.6 + (Math.random() * 0.4 - 0.2);
      targetHumidity = 69;
    }
  } else {
    targetSoilPct = 0;
    targetTemp = 27.8 + (Math.random() * 0.4 - 0.2);
    targetHumidity = 64;
  }

  const soilRaw = moving
    ? settings.soil_raw_dry
    : Math.round(
        settings.soil_raw_wet +
          (settings.soil_raw_dry - settings.soil_raw_wet) * (1 - targetSoilPct / 100)
      );

  const res = await ingestTelemetry({
    device_id: "wogu-sim-01",
    nav_state: nextNav,
    station_index: nextStation,
    mission_id: activeMission?.id ?? null,
    ack_seq: rt.command_seq,
    moving,
    temp_c: Math.round(targetTemp * 10) / 10,
    air_humidity_pct: targetHumidity,
    soil_raw: soilRaw,
    pump_on: rt.pump_on,
    buzzer_on: rt.buzzer_on,
    obstacle_cm: 120 + Math.round(Math.random() * 30),
    rssi: -52 - Math.round(Math.random() * 6),
  });

  // Mark camera online in simulator mode
  await query(`UPDATE robot_runtime SET camera_online = TRUE WHERE id = 1`);

  return res;
}
