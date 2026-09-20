import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Plant } from '../common/entities/plants.entity.js';
import { PlantState } from '../common/entities/plant-state.entity.js';
export declare class PlantsService implements OnModuleInit {
    private readonly plantRepository;
    private readonly plantStateRepository;
    constructor(plantRepository: Repository<Plant>, plantStateRepository: Repository<PlantState>);
    onModuleInit(): Promise<void>;
    getAll(): Promise<Plant[]>;
    getAllWithState(): Promise<{
        state: PlantState | null;
        id: number;
        code: string;
        name: string;
        location: string;
        route_order: number | null;
        created_at: Date;
    }[]>;
}
