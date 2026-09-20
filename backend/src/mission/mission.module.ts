import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionController } from './mission.controller.js';
import { MissionService } from './mission.service.js';
import { InspectionService } from './inspection.service.js';
import { Mission } from '../common/entities/missions.entity.js';
import { Plant } from '../common/entities/plants.entity.js';
import { EventsModule } from '../events/events.module.js';
import { SettingsModule } from '../settings/settings.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Mission, Plant]),
    EventsModule,
    SettingsModule
  ],
  controllers: [MissionController],
  providers: [MissionService, InspectionService],
  exports: [MissionService, InspectionService],
})
export class MissionModule {}
