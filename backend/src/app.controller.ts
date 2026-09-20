import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { StatusService } from './status/status.service.js';

@Controller('api')
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly statusService: StatusService
  ) {}

  @Get('health')
  getHealth() {
    return this.statusService.getHealth();
  }

  @Get('overview')
  getOverview() {
    return this.statusService.getOverview();
  }
}
