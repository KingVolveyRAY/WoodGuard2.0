import { PlantsService } from './plants.service.js';
export declare class PlantsController {
    private readonly plantsService;
    constructor(plantsService: PlantsService);
    getPlants(): Promise<{
        state: import("../common/entities/plant-state.entity.js").PlantState | null;
        id: number;
        code: string;
        name: string;
        location: string;
        route_order: number | null;
        created_at: Date;
    }[]>;
}
