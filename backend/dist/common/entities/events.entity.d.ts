import { Plant } from './plants.entity.js';
export declare class Event {
    id: number;
    type: string;
    message: string;
    plant: Plant | null;
    created_at: Date;
}
