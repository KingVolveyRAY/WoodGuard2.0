import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Mission } from '../common/entities/missions.entity.js';
import { Plant } from '../common/entities/plants.entity.js';
import { EventsService } from '../events/events.service.js';

@Injectable()
export class MissionService {
  // We keep the current command sequence in memory
  private currentCommand = {
    mission_id: null as number | null,
    seq: 0,
    action: 'none',
    route: [] as string[]
  };

  constructor(
    @InjectRepository(Mission)
    private readonly missionRepository: Repository<Mission>,
    @InjectRepository(Plant)
    private readonly plantRepository: Repository<Plant>,
    private readonly eventsService: EventsService,
  ) {}

  async getActiveMission() {
    return this.missionRepository.findOne({ where: { ended_at: IsNull() } });
  }

  async startMission() {
    const active = await this.getActiveMission();
    if (active) throw new ConflictException('Misi sudah berjalan');

    // Let's just fetch all and filter for now
    const allPlants = await this.plantRepository.find();
    const routePlants = allPlants
      .filter(p => p.route_order !== null)
      .sort((a, b) => a.route_order! - b.route_order!);

    if (routePlants.length === 0) {
      throw new ConflictException('Rute kosong');
    }

    const route = routePlants.map(p => p.code);

    const mission = await this.missionRepository.save({
      state: 'starting',
      trigger: 'manual',
      route_json: JSON.stringify(route),
      stations_total: route.length,
      started_at: new Date()
    });

    this.currentCommand = {
      mission_id: mission.id,
      seq: this.currentCommand.seq + 1,
      action: 'start',
      route
    };

    this.eventsService.emit('mission', mission);
    return mission;
  }

  async pauseMission() {
    const active = await this.getActiveMission();
    if (!active) throw new ConflictException('Tidak ada misi aktif');

    active.state = 'paused';
    await this.missionRepository.save(active);

    this.currentCommand = {
      ...this.currentCommand,
      seq: this.currentCommand.seq + 1,
      action: 'pause'
    };

    this.eventsService.emit('mission', active);
    return active;
  }

  async resumeMission() {
    const active = await this.getActiveMission();
    if (!active) throw new ConflictException('Tidak ada misi aktif');

    active.state = 'running';
    await this.missionRepository.save(active);

    this.currentCommand = {
      ...this.currentCommand,
      seq: this.currentCommand.seq + 1,
      action: 'resume'
    };

    this.eventsService.emit('mission', active);
    return active;
  }

  async returnHome() {
    const active = await this.getActiveMission();
    if (!active) throw new ConflictException('Tidak ada misi aktif');

    active.state = 'returning';
    await this.missionRepository.save(active);

    this.currentCommand = {
      ...this.currentCommand,
      seq: this.currentCommand.seq + 1,
      action: 'return_home'
    };

    this.eventsService.emit('mission', active);
    return active;
  }

  getCurrentCommand() {
    return this.currentCommand.mission_id ? {
      id: this.currentCommand.mission_id,
      seq: this.currentCommand.seq,
      action: this.currentCommand.action,
      route: this.currentCommand.route
    } : null;
  }
}
