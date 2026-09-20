import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller('api')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHealth() {
    return {
      ok: true,
      detector_mode: 'mock',
      telegram: 'not_configured',
      robot: 'online', // placeholder
      camera: 'online' // placeholder
    };
  }

  @Get('overview')
  getOverview() {
    return {
      temp_c: 28.0,
      air_humidity_pct: 65,
      soil_pct: 42,
      soil_valid: true,
      pump_on: false,
      pump_mode: 'auto',
      pest_active: false,
      buzzer_on: false,
      robot_connection: 'online',
      camera_connection: 'online'
    };
  }
}
