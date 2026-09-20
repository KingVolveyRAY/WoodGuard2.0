import { AppService } from './app.service.js';
export declare class AppController {
    private readonly appService;
    constructor(appService: AppService);
    getHealth(): {
        ok: boolean;
        detector_mode: string;
        telegram: string;
        robot: string;
        camera: string;
    };
    getOverview(): {
        temp_c: number;
        air_humidity_pct: number;
        soil_pct: number;
        soil_valid: boolean;
        pump_on: boolean;
        pump_mode: string;
        pest_active: boolean;
        buzzer_on: boolean;
        robot_connection: string;
        camera_connection: string;
    };
}
