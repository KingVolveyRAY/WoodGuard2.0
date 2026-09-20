import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';
export declare class Reading {
    id: number;
    plant: Plant | null;
    device_id: string;
    mission: Mission | null;
    nav_state: string;
    station_index: number;
    moving: number;
    soil_valid: number;
    temp_c: number | null;
    air_humidity_pct: number | null;
    soil_raw: number;
    soil_pct: number;
    pump_on: number;
    buzzer_on: number;
    obstacle_cm: number | null;
    rssi: number | null;
    created_at: Date;
}
