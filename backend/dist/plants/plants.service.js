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
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Plant } from '../common/entities/plants.entity.js';
import { PlantState } from '../common/entities/plant-state.entity.js';
let PlantsService = class PlantsService {
    plantRepository;
    plantStateRepository;
    constructor(plantRepository, plantStateRepository) {
        this.plantRepository = plantRepository;
        this.plantStateRepository = plantStateRepository;
    }
    async onModuleInit() {
        const defaultPlants = ['P01', 'P02', 'P03'];
        for (let i = 0; i < defaultPlants.length; i++) {
            const code = defaultPlants[i];
            let plant = await this.plantRepository.findOne({ where: { code } });
            if (!plant) {
                plant = await this.plantRepository.save({
                    code,
                    name: `Tanaman ${String(i + 1).padStart(2, '0')}`,
                    route_order: i + 1,
                });
                await this.plantStateRepository.save({
                    plant_id: plant.id,
                    plant,
                    status: 'Belum diperiksa',
                    reasons_json: '[]'
                });
            }
        }
    }
    async getAll() {
        return this.plantRepository.find({ order: { route_order: 'ASC' } });
    }
    async getAllWithState() {
        const plants = await this.plantRepository.find({ order: { route_order: 'ASC' } });
        const states = await this.plantStateRepository.find();
        return plants.map(plant => {
            const state = states.find(s => s.plant_id === plant.id);
            return {
                ...plant,
                state: state || null,
            };
        });
    }
};
PlantsService = __decorate([
    Injectable(),
    __param(0, InjectRepository(Plant)),
    __param(1, InjectRepository(PlantState)),
    __metadata("design:paramtypes", [Repository,
        Repository])
], PlantsService);
export { PlantsService };
//# sourceMappingURL=plants.service.js.map