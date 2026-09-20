import { SettingsService } from '../settings/settings.service.js';
export declare class InspectionService {
    private readonly settingsService;
    private currentStationIndex;
    private arrivalTime;
    private validReadingsCount;
    constructor(settingsService: SettingsService);
    processTelemetry(payload: any): Promise<boolean>;
}
