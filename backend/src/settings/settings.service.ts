import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from '../common/entities/settings.entity.js';

const DEFAULT_SETTINGS = {
  soil_dry_pct: 30,
  soil_wet_pct: 60,
  temp_high_c: 35,
  soil_raw_dry: 3200,
  soil_raw_wet: 1400,
  pump_mode: "auto",
  pump_on_below_pct: 30,
  pump_off_above_pct: 45,
  pump_max_run_s: 30,
  pump_cooldown_s: 300,
  inspect_settle_s: 3,
  inspect_min_dwell_s: 5,
  inspect_max_dwell_s: 90,
  detect_frames_required: 3,
  patrol_interval_min: 0,
  patrol_active_from: "06:00",
  patrol_active_to: "18:00",
  mission_timeout_min: 30,
  buzzer_clear_after_s: 5,
  buzzer_mute_default_s: 60,
  detect_interval_s: 2,
  detect_conf_threshold: 0.5,
  cam_host: "192.168.1.50",
  device_offline_after_s: 15,
  plant_stale_after_s: 1800,
  reading_retention_days: 30,
  notify_enabled: true,
  notify_pest: true,
  notify_soil_low: true,
  notify_robot_issue: true,
  notify_mission_done: true,
  notify_device_offline: false,
  notify_cooldown_s: 300
};

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
  ) {}

  async onModuleInit() {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      const existing = await this.settingRepository.findOne({ where: { key } });
      if (!existing) {
        await this.settingRepository.save({ key, value_json: JSON.stringify(value) });
      }
    }
  }

  async getAll(): Promise<Record<string, any>> {
    const settings = await this.settingRepository.find();
    const result: Record<string, any> = {};
    for (const setting of settings) {
      result[setting.key] = JSON.parse(setting.value_json);
    }
    return result;
  }

  async get(key: keyof typeof DEFAULT_SETTINGS): Promise<any> {
    const setting = await this.settingRepository.findOne({ where: { key } });
    return setting ? JSON.parse(setting.value_json) : DEFAULT_SETTINGS[key];
  }

  async update(key: string, value: any): Promise<void> {
    await this.settingRepository.save({ key, value_json: JSON.stringify(value) });
  }

  async updateAll(updates: Record<string, any>): Promise<void> {
    for (const [key, value] of Object.entries(updates)) {
      if (key in DEFAULT_SETTINGS) {
        await this.update(key, value);
      }
    }
  }
}
