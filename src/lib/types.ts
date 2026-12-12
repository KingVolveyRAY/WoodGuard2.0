export type NavState =
  | "idle_home"
  | "following"
  | "at_station"
  | "turning"
  | "returning"
  | "paused"
  | "blocked"
  | "lost_line"
  | "error"
  | "offline";

export type MissionState =
  | "starting"
  | "running"
  | "paused"
  | "returning"
  | "completed"
  | "returned"
  | "failed";

export type ConnectionState = "online" | "offline";

export type PlantStatusLabel =
  | "Normal"
  | "Perlu perhatian"
  | "Belum diperiksa"
  | "Data lama";

export interface PlantStateData {
  plant_id: number;
  temp_c: number | null;
  air_humidity_pct: number | null;
  soil_pct: number | null;
  soil_low: boolean;
  last_reading_at: string | null;
  pest_detected: boolean | null;
  pest_label: string | null;
  pest_confidence: number | null;
  pest_checked_at: string | null;
  incomplete: boolean;
  status: PlantStatusLabel;
  reasons: string[];
}

export interface PlantWithState {
  id: number;
  code: string;
  name: string;
  location: string | null;
  route_order: number | null;
  created_at: string;
  state: PlantStateData;
}

export interface RouteStopProgress {
  code: string;
  name: string;
  status: "done" | "active" | "pending";
}

export interface ActiveMissionData {
  id: number;
  state: MissionState;
  trigger: "manual" | "schedule";
  route: string[];
  stations_total: number;
  stations_done: number;
  started_at: string;
  ended_at: string | null;
  result_note: string | null;
  stops_progress: RouteStopProgress[];
}

export interface MissionStopRecord {
  id: number;
  mission_id: number;
  plant_id: number;
  plant_code: string;
  plant_name: string;
  arrived_at: string;
  left_at: string | null;
  temp_c: number | null;
  soil_pct: number | null;
  pest_detected: boolean | null;
  pump_ran: boolean;
  complete: boolean;
  status: string | null;
}

export interface OverviewData {
  temp_c: number | null;
  air_humidity_pct: number | null;
  soil_pct: number | null;
  soil_raw: number | null;
  soil_valid: boolean;
  soil_label: "Kering" | "Lembap" | "Basah" | null;
  pump_on: boolean;
  pump_mode: "auto" | "manual";
  pump_remaining_s: number;
  pump_cooldown_s: number;
  pump_blocked_reason: string | null;
  pest_active: boolean;
  pest_label: string | null;
  pest_confidence: number | null;
  pest_last_at: string | null;
  buzzer_on: boolean;
  buzzer_muted_until: string | null;
  robot_connection: ConnectionState;
  camera_connection: ConnectionState;
  nav_state: NavState;
  station_index: number;
  active_plant: string | null;
  obstacle_cm: number | null;
  rssi: number | null;
  last_telemetry_at: string | null;
  sparkline_temp: { time: string; value: number }[];
  sparkline_soil: { time: string; value: number }[];
}

export interface HealthData {
  ok: boolean;
  database: "connected" | "error";
  detector_mode: "yolov8" | "mock";
  telegram: "configured" | "not_configured";
  robot: ConnectionState;
  camera: ConnectionState;
  server_time: string;
}

export interface ReadingRecord {
  id: number;
  plant_id: number | null;
  plant_code?: string | null;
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
  created_at: string;
}

export interface DetectionBox {
  label: string;
  confidence: number;
  box: [number, number, number, number];
}

export interface DetectionRecord {
  id: number;
  plant_id: number | null;
  plant_code: string | null;
  plant_name: string | null;
  mission_id: number | null;
  detected: boolean;
  label: string | null;
  confidence: number;
  boxes: DetectionBox[];
  image_data: string | null;
  source: "yolo" | "mock";
  created_at: string;
}

export interface EventRecord {
  id: number;
  type: string;
  message: string;
  plant_id: number | null;
  plant_code: string | null;
  created_at: string;
}

export interface NotificationRecord {
  id: number;
  type: string;
  plant_id: number | null;
  plant_code: string | null;
  channel: string;
  message: string;
  status: "sent" | "failed" | "dry-run";
  error: string | null;
  created_at: string;
}

export interface WoodGuardSettings {
  soil_dry_pct: number;
  soil_wet_pct: number;
  temp_high_c: number;
  soil_raw_dry: number;
  soil_raw_wet: number;
  pump_mode: "auto" | "manual";
  pump_on_below_pct: number;
  pump_off_above_pct: number;
  pump_max_run_s: number;
  pump_cooldown_s: number;
  inspect_settle_s: number;
  inspect_min_dwell_s: number;
  inspect_max_dwell_s: number;
  detect_frames_required: number;
  patrol_interval_min: number;
  patrol_active_from: string;
  patrol_active_to: string;
  mission_timeout_min: number;
  buzzer_clear_after_s: number;
  buzzer_mute_default_s: number;
  detect_interval_s: number;
  detect_conf_threshold: number;
  cam_host: string;
  device_offline_after_s: number;
  plant_stale_after_s: number;
  reading_retention_days: number;
  notify_enabled: boolean;
  notify_pest: boolean;
  notify_soil_low: boolean;
  notify_robot_issue: boolean;
  notify_mission_done: boolean;
  notify_device_offline: boolean;
  notify_cooldown_s: number;
}

export const DEFAULT_SETTINGS: WoodGuardSettings = {
  soil_dry_pct: 30,
  soil_wet_pct: 60,
  temp_high_c: 35,
  soil_raw_dry: 3200,
  soil_raw_wet: 1400,
  pump_mode: "auto",
  pump_on_below_pct: 30,
  pump_off_above_pct: 45,
  pump_max_run_s: 30,
  pump_cooldown_s: 300,
  inspect_settle_s: 3,
  inspect_min_dwell_s: 5,
  inspect_max_dwell_s: 90,
  detect_frames_required: 3,
  patrol_interval_min: 0,
  patrol_active_from: "06:00",
  patrol_active_to: "18:00",
  mission_timeout_min: 30,
  buzzer_clear_after_s: 5,
  buzzer_mute_default_s: 60,
  detect_interval_s: 2,
  detect_conf_threshold: 0.5,
  cam_host: "192.168.1.50",
  device_offline_after_s: 15,
  plant_stale_after_s: 1800,
  reading_retention_days: 30,
  notify_enabled: true,
  notify_pest: true,
  notify_soil_low: true,
  notify_robot_issue: true,
  notify_mission_done: true,
  notify_device_offline: false,
  notify_cooldown_s: 300,
};
