import { MissionService } from '../mission/mission.service.js';
import { InspectionService } from '../mission/inspection.service.js';
export declare class TelemetryService {
    private readonly missionService;
    private readonly inspectionService;
    constructor(missionService: MissionService, inspectionService: InspectionService);
    processTelemetry(payload: any): Promise<{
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
