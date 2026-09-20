export declare class StatusService {
    private state;
    updateTelemetry(data: any): void;
    setPumpMode(mode: string): void;
    setPestActive(active: boolean): void;
    setCameraConnection(status: string): void;
    setRobotConnection(status: string): void;
    setTelegramStatus(status: string): void;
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
    getHealth(): {
        ok: boolean;
        detector_mode: string;
        telegram: string;
        robot: string;
        camera: string;
    };
}
