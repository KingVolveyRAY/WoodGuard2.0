var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Mission } from '../common/entities/missions.entity.js';
import { Plant } from '../common/entities/plants.entity.js';
import { EventsService } from '../events/events.service.js';
let MissionService = class MissionService {
    missionRepository;
    plantRepository;
    eventsService;
    currentCommand = {
        mission_id: null,
        seq: 0,
        action: 'none',
        route: []
    };
    constructor(missionRepository, plantRepository, eventsService) {
        this.missionRepository = missionRepository;
        this.plantRepository = plantRepository;
        this.eventsService = eventsService;
    }
    async getActiveMission() {
        return this.missionRepository.findOne({ where: { ended_at: IsNull() } });
    }
    async startMission() {
        const active = await this.getActiveMission();
        if (active)
            throw new ConflictException('Misi sudah berjalan');
        const allPlants = await this.plantRepository.find();
        const routePlants = allPlants
            .filter(p => p.route_order !== null)
            .sort((a, b) => a.route_order - b.route_order);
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
        if (!active)
            throw new ConflictException('Tidak ada misi aktif');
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
        if (!active)
            throw new ConflictException('Tidak ada misi aktif');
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
        if (!active)
            throw new ConflictException('Tidak ada misi aktif');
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
};
MissionService = __decorate([
    Injectable(),
    __param(0, InjectRepository(Mission)),
    __param(1, InjectRepository(Plant)),
    __metadata("design:paramtypes", [Repository,
        Repository,
        EventsService])
], MissionService);
export { MissionService };
//# sourceMappingURL=mission.service.js.map