import { Injectable } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service.js';

@Injectable()
export class InspectionService {
  private currentStationIndex = -1;
  private arrivalTime = 0;
  private validReadingsCount = 0;

  constructor(private readonly settingsService: SettingsService) {}

  async processTelemetry(payload: any): Promise<boolean> {
    if (payload.nav_state !== 'at_station') {
      this.currentStationIndex = -1;
      this.validReadingsCount = 0;
      return false; // don't hold if not at station
    }

    if (this.currentStationIndex !== payload.station_index) {
      this.currentStationIndex = payload.station_index;
      this.arrivalTime = Date.now();
      this.validReadingsCount = 0;
    }

    const dwellTime = (Date.now() - this.arrivalTime) / 1000;
    const settings = await this.settingsService.getAll();

    // Check hard max dwell
    if (dwellTime > settings.inspect_max_dwell_s) {
      return false; // release hold
    }

    if (dwellTime > settings.inspect_settle_s) {
      this.validReadingsCount++;
    }

    if (
      dwellTime >= settings.inspect_min_dwell_s &&
      this.validReadingsCount >= 2 &&
      !payload.pump_on
    ) {
      // In M4, also check detection frames
      return false; // inspection complete
    }

    return true; // continue hold
  }
}
