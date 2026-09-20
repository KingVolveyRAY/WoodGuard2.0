import { Repository } from 'typeorm';
import { Mission } from '../common/entities/missions.entity.js';
import { Plant } from '../common/entities/plants.entity.js';
import { EventsService } from '../events/events.service.js';
export declare class MissionService {
    private readonly missionRepository;
    private readonly plantRepository;
    private readonly eventsService;
    private currentCommand;
    constructor(missionRepository: Repository<Mission>, plantRepository: Repository<Plant>, eventsService: EventsService);
    getActiveMission(): Promise<Mission | null>;
    startMission(): Promise<{
        state: string;
        trigger: string;
        route_json: string;
        stations_total: number;
        started_at: Date;
    } & Mission>;
    pauseMission(): Promise<Mission>;
    resumeMission(): Promise<Mission>;
    returnHome(): Promise<Mission>;
    getCurrentCommand(): {
        id: number;
        seq: number;
        action: string;
        route: string[];
    } | null;
}
