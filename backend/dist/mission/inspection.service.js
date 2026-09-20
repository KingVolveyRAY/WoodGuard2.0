var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service.js';
let InspectionService = class InspectionService {
    settingsService;
    currentStationIndex = -1;
    arrivalTime = 0;
    validReadingsCount = 0;
    constructor(settingsService) {
        this.settingsService = settingsService;
    }
    async processTelemetry(payload) {
        if (payload.nav_state !== 'at_station') {
            this.currentStationIndex = -1;
            this.validReadingsCount = 0;
            return false;
        }
        if (this.currentStationIndex !== payload.station_index) {
            this.currentStationIndex = payload.station_index;
            this.arrivalTime = Date.now();
            this.validReadingsCount = 0;
        }
        const dwellTime = (Date.now() - this.arrivalTime) / 1000;
        const settings = await this.settingsService.getAll();
        if (dwellTime > settings.inspect_max_dwell_s) {
            return false;
        }
        if (dwellTime > settings.inspect_settle_s) {
            this.validReadingsCount++;
        }
        if (dwellTime >= settings.inspect_min_dwell_s &&
            this.validReadingsCount >= 2 &&
            !payload.pump_on) {
            return false;
        }
        return true;
    }
};
InspectionService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [SettingsService])
], InspectionService);
export { InspectionService };
//# sourceMappingURL=inspection.service.js.map