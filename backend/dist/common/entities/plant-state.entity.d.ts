import { Plant } from './plants.entity.js';
export declare class PlantState {
    plant_id: number;
    plant: Plant;
    temp_c: number | null;
    air_humidity_pct: number | null;
    soil_pct: number | null;
    soil_low: number;
    last_reading_at: Date | null;
    pest_detected: number | null;
    pest_label: string | null;
    pest_confidence: number | null;
    pest_checked_at: Date | null;
    incomplete: number;
    status: string;
    reasons_json: string;
}
