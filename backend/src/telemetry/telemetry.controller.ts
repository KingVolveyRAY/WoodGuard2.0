import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { TelemetryService } from './telemetry.service.js';
import { DeviceKeyGuard } from './device-key.guard.js';

@Controller('api/telemetry')
@UseGuards(DeviceKeyGuard)
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post()
  async handleTelemetry(@Body() payload: any) {
    return this.telemetryService.processTelemetry(payload);
  }
}
