import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';
export declare class Detection {
    id: number;
    plant: Plant | null;
    mission: Mission | null;
    detected: number;
    label: string | null;
    confidence: number;
    boxes_json: string;
    image_path: string | null;
    source: string;
    created_at: Date;
}
