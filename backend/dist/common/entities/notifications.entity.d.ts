import { Plant } from './plants.entity.js';
export declare class Notification {
    id: number;
    type: string;
    plant: Plant | null;
    channel: string;
    message: string;
    status: string;
    error: string | null;
    created_at: Date;
}
