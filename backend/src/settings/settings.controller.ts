import { Controller, Get, Put, Body } from '@nestjs/common';
import { SettingsService } from './settings.service.js';

@Controller('api/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  async getSettings() {
    return this.settingsService.getAll();
  }

  @Put()
  async updateSettings(@Body() body: Record<string, any>) {
    await this.settingsService.updateAll(body);
    return this.settingsService.getAll();
  }
}
