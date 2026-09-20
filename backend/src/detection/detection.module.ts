import { Module } from '@nestjs/common';

import { StatusModule } from '../status/status.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { DetectionService } from './detection.service.js';

@Module({
  imports: [StatusModule, NotificationsModule],
  providers: [DetectionService],
})
export class DetectionModule {}
