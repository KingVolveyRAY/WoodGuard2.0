import { AppService } from './app.service.js';
import { StatusService } from './status/status.service.js';
export declare class AppController {
    private readonly appService;
    private readonly statusService;
    constructor(appService: AppService, statusService: StatusService);
    getHealth(): {
        ok: boolean;
        detector_mode: string;
        telegram: string;
        robot: string;
        camera: string;
    };
    getOverview(): {
        temp_c: number | null;
        air_humidity_pct: number | null;
        soil_pct: number | null;
        soil_valid: boolean;
        pump_on: boolean;
        pump_mode: string;
        pest_active: boolean;
        buzzer_on: boolean;
        robot_connection: string;
        camera_connection: string;
    };
}
