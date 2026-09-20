import { Controller, Get, Post } from '@nestjs/common';
import { MissionService } from './mission.service.js';

@Controller('api/mission')
export class MissionController {
  constructor(private readonly missionService: MissionService) {}

  @Get()
  async getActiveMission() {
    return this.missionService.getActiveMission();
  }

  @Post('start')
  async start() {
    return this.missionService.startMission();
  }

  @Post('pause')
  async pause() {
    return this.missionService.pauseMission();
  }

  @Post('resume')
  async resume() {
    return this.missionService.resumeMission();
  }

  @Post('return-home')
  async returnHome() {
    return this.missionService.returnHome();
  }
}
