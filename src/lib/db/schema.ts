import { query } from "./index";
import { DEFAULT_SETTINGS } from "../types";

declare global {
  var __woodguardSchemaReady: Promise<void> | undefined;
}

async function runSchemaInit(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS plants (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      location TEXT,
      route_order INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS plant_state (
      plant_id INTEGER PRIMARY KEY REFERENCES plants(id) ON DELETE CASCADE,
      temp_c DOUBLE PRECISION,
      air_humidity_pct DOUBLE PRECISION,
      soil_pct DOUBLE PRECISION,
      soil_low BOOLEAN NOT NULL DEFAULT FALSE,
      last_reading_at TIMESTAMPTZ,
      pest_detected BOOLEAN,
      pest_label TEXT,
      pest_confidence DOUBLE PRECISION,
      pest_checked_at TIMESTAMPTZ,
      incomplete BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'Belum diperiksa',
      reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb
    );

    CREATE TABLE IF NOT EXISTS missions (
      id SERIAL PRIMARY KEY,
      state TEXT NOT NULL,
      trigger TEXT NOT NULL DEFAULT 'manual',
      route_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      stations_total INTEGER NOT NULL DEFAULT 0,
      stations_done INTEGER NOT NULL DEFAULT 0,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      ended_at TIMESTAMPTZ,
      result_note TEXT
    );

    CREATE TABLE IF NOT EXISTS mission_stops (
      id SERIAL PRIMARY KEY,
      mission_id INTEGER NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
      plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
      arrived_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      left_at TIMESTAMPTZ,
      temp_c DOUBLE PRECISION,
      soil_pct DOUBLE PRECISION,
      pest_detected BOOLEAN,
      pump_ran BOOLEAN NOT NULL DEFAULT FALSE,
      complete BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS readings (
      id SERIAL PRIMARY KEY,
      plant_id INTEGER REFERENCES plants(id) ON DELETE SET NULL,
      device_id TEXT NOT NULL,
      mission_id INTEGER REFERENCES missions(id) ON DELETE SET NULL,
      nav_state TEXT NOT NULL,
      station_index INTEGER NOT NULL DEFAULT 0,
      moving BOOLEAN NOT NULL DEFAULT FALSE,
      soil_valid BOOLEAN NOT NULL DEFAULT FALSE,
      temp_c DOUBLE PRECISION,
      air_humidity_pct DOUBLE PRECISION,
      soil_raw INTEGER NOT NULL,
      soil_pct DOUBLE PRECISION NOT NULL,
      pump_on BOOLEAN NOT NULL DEFAULT FALSE,
      buzzer_on BOOLEAN NOT NULL DEFAULT FALSE,
      obstacle_cm DOUBLE PRECISION,
      rssi INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_readings_plant_created ON readings(plant_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_readings_created ON readings(created_at DESC);

    CREATE TABLE IF NOT EXISTS detections (
      id SERIAL PRIMARY KEY,
      plant_id INTEGER REFERENCES plants(id) ON DELETE SET NULL,
      mission_id INTEGER REFERENCES missions(id) ON DELETE SET NULL,
      detected BOOLEAN NOT NULL,
      label TEXT,
      confidence DOUBLE PRECISION NOT NULL DEFAULT 0,
      boxes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      image_data TEXT,
      source TEXT NOT NULL DEFAULT 'mock',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_detections_created ON detections(created_at DESC);

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      plant_id INTEGER REFERENCES plants(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at DESC);

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      plant_id INTEGER REFERENCES plants(id) ON DELETE SET NULL,
      channel TEXT NOT NULL DEFAULT 'telegram',
      message TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json JSONB NOT NULL
    );

    CREATE TABLE IF NOT EXISTS robot_runtime (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      device_id TEXT NOT NULL DEFAULT 'woodguard-01',
      nav_state TEXT NOT NULL DEFAULT 'idle_home',
      station_index INTEGER NOT NULL DEFAULT 0,
      active_plant TEXT,
      moving BOOLEAN NOT NULL DEFAULT FALSE,
      temp_c DOUBLE PRECISION,
      air_humidity_pct DOUBLE PRECISION,
      soil_raw INTEGER,
      soil_pct DOUBLE PRECISION,
      soil_valid BOOLEAN NOT NULL DEFAULT FALSE,
      obstacle_cm DOUBLE PRECISION,
      rssi INTEGER,
      pump_on BOOLEAN NOT NULL DEFAULT FALSE,
      pump_mode TEXT NOT NULL DEFAULT 'auto',
      pump_started_at TIMESTAMPTZ,
      pump_cooldown_until TIMESTAMPTZ,
      pest_active BOOLEAN NOT NULL DEFAULT FALSE,
      pest_label TEXT,
      pest_confidence DOUBLE PRECISION,
      pest_last_at TIMESTAMPTZ,
      buzzer_on BOOLEAN NOT NULL DEFAULT FALSE,
      buzzer_muted_until TIMESTAMPTZ,
      camera_online BOOLEAN NOT NULL DEFAULT FALSE,
      last_telemetry_at TIMESTAMPTZ,
      station_arrived_at TIMESTAMPTZ,
      valid_readings_at_station INTEGER NOT NULL DEFAULT 0,
      consecutive_dry_readings INTEGER NOT NULL DEFAULT 0,
      consecutive_pest_pos INTEGER NOT NULL DEFAULT 0,
      consecutive_pest_neg INTEGER NOT NULL DEFAULT 0,
      command_mission_id INTEGER,
      command_seq INTEGER NOT NULL DEFAULT 0,
      command_action TEXT NOT NULL DEFAULT 'none',
      command_route_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      mock_pest_forced BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Seed singleton runtime row
  await query(`
    INSERT INTO robot_runtime (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
  `);

  // Seed default settings idempotently
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await query(
      `INSERT INTO settings (key, value_json) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING`,
      [key, JSON.stringify(value)]
    );
  }

  // Seed default plants P01-P03 when table is empty (FR-26)
  const { rows: countRows } = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM plants`
  );
  if (Number(countRows[0]?.count ?? 0) === 0) {
    const defaults = [
      { code: "P01", name: "Tanaman 01", location: "Jalur Utara A1", order: 1 },
      { code: "P02", name: "Tanaman 02", location: "Jalur Utara A2", order: 2 },
      { code: "P03", name: "Tanaman 03", location: "Jalur Utara A3", order: 3 },
    ];
    for (const p of defaults) {
      const inserted = await query<{ id: number }>(
        `INSERT INTO plants (code, name, location, route_order)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO NOTHING
         RETURNING id`,
        [p.code, p.name, p.location, p.order]
      );
      const plantId = inserted.rows[0]?.id;
      if (plantId) {
        await query(
          `INSERT INTO plant_state (plant_id, status, reasons_json)
           VALUES ($1, 'Belum diperiksa', '[]'::jsonb)
           ON CONFLICT (plant_id) DO NOTHING`,
          [plantId]
        );
      }
    }
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.__woodguardSchemaReady) {
    globalThis.__woodguardSchemaReady = runSchemaInit().catch((err) => {
      globalThis.__woodguardSchemaReady = undefined;
      throw err;
    });
  }
  await globalThis.__woodguardSchemaReady;
}
