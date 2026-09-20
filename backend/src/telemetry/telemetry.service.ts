import { Injectable } from '@nestjs/common';
import { MissionService } from '../mission/mission.service.js';
import { InspectionService } from '../mission/inspection.service.js';

@Injectable()
export class TelemetryService {
  constructor(
    private readonly missionService: MissionService,
    private readonly inspectionService: InspectionService
  ) {}

  async processTelemetry(payload: any) {
    const hold = await this.inspectionService.processTelemetry(payload);

    return {
      ok: true,
      server_time: new Date().toISOString(),
      active_plant: payload.nav_state === 'at_station' ? payload.station_index : null,
      commands: {
        pump: false,
        buzzer: false,
        hold,
        mission: this.missionService.getCurrentCommand()
      }
    };
  }
}
