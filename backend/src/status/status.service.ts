import { Injectable } from '@nestjs/common';

@Injectable()
export class StatusService {
  private state = {
    temp_c: null as number | null,
    air_humidity_pct: null as number | null,
    soil_pct: null as number | null,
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

  updateTelemetry(data: any) {
    if (data.temp_c !== undefined) this.state.temp_c = data.temp_c;
    if (data.air_humidity_pct !== undefined) this.state.air_humidity_pct = data.air_humidity_pct;
    if (data.soil_pct !== undefined) this.state.soil_pct = data.soil_pct;
    if (data.soil_valid !== undefined) this.state.soil_valid = data.soil_valid;
    if (data.pump_on !== undefined) this.state.pump_on = data.pump_on;
    if (data.buzzer_on !== undefined) this.state.buzzer_on = data.buzzer_on;
    this.state.robot_connection = 'online';
  }

  setPumpMode(mode: string) {
    this.state.pump_mode = mode;
  }

  setPestActive(active: boolean) {
    this.state.pest_active = active;
  }

  setCameraConnection(status: string) {
    this.state.camera_connection = status;
  }

  setRobotConnection(status: string) {
    this.state.robot_connection = status;
  }

  setTelegramStatus(status: string) {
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
}
