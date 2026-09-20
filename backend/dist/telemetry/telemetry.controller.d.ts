import { TelemetryService } from './telemetry.service.js';
export declare class TelemetryController {
    private readonly telemetryService;
    constructor(telemetryService: TelemetryService);
    handleTelemetry(payload: any): Promise<{
        ok: boolean;
        server_time: string;
        active_plant: any;
        commands: {
            pump: boolean;
            buzzer: boolean;
            hold: boolean;
            mission: {
                id: number;
                seq: number;
                action: string;
                route: string[];
            } | null;
        };
    }>;
}
