var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionController } from './mission.controller.js';
import { MissionService } from './mission.service.js';
import { InspectionService } from './inspection.service.js';
import { Mission } from '../common/entities/missions.entity.js';
import { Plant } from '../common/entities/plants.entity.js';
import { EventsModule } from '../events/events.module.js';
import { SettingsModule } from '../settings/settings.module.js';
let MissionModule = class MissionModule {
};
MissionModule = __decorate([
    Module({
        imports: [
            TypeOrmModule.forFeature([Mission, Plant]),
            EventsModule,
            SettingsModule
        ],
        controllers: [MissionController],
        providers: [MissionService, InspectionService],
        exports: [MissionService, InspectionService],
    })
], MissionModule);
export { MissionModule };
//# sourceMappingURL=mission.module.js.map