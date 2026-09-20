import { MissionService } from './mission.service.js';
export declare class MissionController {
    private readonly missionService;
    constructor(missionService: MissionService);
    getActiveMission(): Promise<import("../common/entities/missions.entity.js").Mission | null>;
    start(): Promise<{
        state: string;
        trigger: string;
        route_json: string;
        stations_total: number;
        started_at: Date;
    } & import("../common/entities/missions.entity.js").Mission>;
    pause(): Promise<import("../common/entities/missions.entity.js").Mission>;
    resume(): Promise<import("../common/entities/missions.entity.js").Mission>;
    returnHome(): Promise<import("../common/entities/missions.entity.js").Mission>;
}
