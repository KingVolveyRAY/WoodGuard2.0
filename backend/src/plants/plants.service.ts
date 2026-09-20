import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Plant } from '../common/entities/plants.entity.js';
import { PlantState } from '../common/entities/plant-state.entity.js';

@Injectable()
export class PlantsService implements OnModuleInit {
  constructor(
    @InjectRepository(Plant)
    private readonly plantRepository: Repository<Plant>,
    @InjectRepository(PlantState)
    private readonly plantStateRepository: Repository<PlantState>,
  ) {}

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
}
