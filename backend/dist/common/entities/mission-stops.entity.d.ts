import { Mission } from './missions.entity.js';
import { Plant } from './plants.entity.js';
export declare class MissionStop {
    id: number;
    mission: Mission;
    plant: Plant;
    arrived_at: Date;
    left_at: Date | null;
    temp_c: number | null;
    soil_pct: number | null;
    pest_detected: number | null;
    pump_ran: number;
    complete: number;
    status: string | null;
}
