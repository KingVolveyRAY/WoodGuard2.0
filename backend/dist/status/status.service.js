var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable } from '@nestjs/common';
let StatusService = class StatusService {
    state = {
        temp_c: null,
        air_humidity_pct: null,
        soil_pct: null,
        soil_valid: false,
        pump_on: false,
        pump_mode: 'auto',
        pest_active: false,
        buzzer_on: false,
        robot_connection: 'offline',
        camera_connection: 'offline',
        detector_mode: 'yolov8',
        telegram: 'not_configured'
    };
    updateTelemetry(data) {
        if (data.temp_c !== undefined)
            this.state.temp_c = data.temp_c;
        if (data.air_humidity_pct !== undefined)
            this.state.air_humidity_pct = data.air_humidity_pct;
        if (data.soil_pct !== undefined)
            this.state.soil_pct = data.soil_pct;
        if (data.soil_valid !== undefined)
            this.state.soil_valid = data.soil_valid;
        if (data.pump_on !== undefined)
            this.state.pump_on = data.pump_on;
        if (data.buzzer_on !== undefined)
            this.state.buzzer_on = data.buzzer_on;
        this.state.robot_connection = 'online';
    }
    setPumpMode(mode) {
        this.state.pump_mode = mode;
    }
    setPestActive(active) {
        this.state.pest_active = active;
    }
    setCameraConnection(status) {
        this.state.camera_connection = status;
    }
    setRobotConnection(status) {
        this.state.robot_connection = status;
    }
    setTelegramStatus(status) {
        this.state.telegram = status;
    }
    getOverview() {
        return {
            temp_c: this.state.temp_c,
            air_humidity_pct: this.state.air_humidity_pct,
            soil_pct: this.state.soil_pct,
            soil_valid: this.state.soil_valid,
            pump_on: this.state.pump_on,
            pump_mode: this.state.pump_mode,
            pest_active: this.state.pest_active,
            buzzer_on: this.state.buzzer_on,
            robot_connection: this.state.robot_connection,
            camera_connection: this.state.camera_connection
        };
    }
    getHealth() {
        return {
            ok: true,
            detector_mode: this.state.detector_mode,
            telegram: this.state.telegram,
            robot: this.state.robot_connection,
            camera: this.state.camera_connection
        };
    }
};
StatusService = __decorate([
    Injectable()
], StatusService);
export { StatusService };
//# sourceMappingURL=status.service.js.map