var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlantsController } from './plants.controller.js';
import { PlantsService } from './plants.service.js';
import { Plant } from '../common/entities/plants.entity.js';
import { PlantState } from '../common/entities/plant-state.entity.js';
let PlantsModule = class PlantsModule {
};
PlantsModule = __decorate([
    Module({
        imports: [TypeOrmModule.forFeature([Plant, PlantState])],
        controllers: [PlantsController],
        providers: [PlantsService],
        exports: [PlantsService],
    })
], PlantsModule);
export { PlantsModule };
//# sourceMappingURL=plants.module.js.map