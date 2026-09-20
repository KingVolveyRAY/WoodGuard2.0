import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PlantsModule } from './plants/plants.module.js';
import { TelemetryModule } from './telemetry/telemetry.module.js';
import { RobotModule } from './robot/robot.module.js';
import { MissionModule } from './mission/mission.module.js';
import { StatusModule } from './status/status.module.js';
import { DetectionModule } from './detection/detection.module.js';
import { CameraModule } from './camera/camera.module.js';
import { PumpModule } from './pump/pump.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { EventsModule } from './events/events.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { CommonModule } from './common/common.module.js';

import { Plant } from './common/entities/plants.entity.js';
import { Mission } from './common/entities/missions.entity.js';
import { MissionStop } from './common/entities/mission-stops.entity.js';
import { Reading } from './common/entities/readings.entity.js';
import { PlantState } from './common/entities/plant-state.entity.js';
import { Detection } from './common/entities/detections.entity.js';
import { Event } from './common/entities/events.entity.js';
import { Notification } from './common/entities/notifications.entity.js';
import { Setting } from './common/entities/settings.entity.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: 'data/woodguard.sqlite',
      entities: [Plant, Mission, MissionStop, Reading, PlantState, Detection, Event, Notification, Setting],
      synchronize: true,
    }),
    ScheduleModule.forRoot(),
    PlantsModule, TelemetryModule, RobotModule, MissionModule, StatusModule, DetectionModule, CameraModule, PumpModule, NotificationsModule, EventsModule, SettingsModule, CommonModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
