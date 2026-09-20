import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { PlantsService } from './plants.service.js';

@Controller('api/plants')
export class PlantsController {
  constructor(private readonly plantsService: PlantsService) {}

  @Get()
  async getPlants() {
    return this.plantsService.getAllWithState();
  }
  
  // Other endpoints like POST, PATCH, DELETE can be added here
}
