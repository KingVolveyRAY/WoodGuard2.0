import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlantsController } from './plants.controller.js';
import { PlantsService } from './plants.service.js';
import { Plant } from '../common/entities/plants.entity.js';
import { PlantState } from '../common/entities/plant-state.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Plant, PlantState])],
  controllers: [PlantsController],
  providers: [PlantsService],
  exports: [PlantsService],
})
export class PlantsModule {}
