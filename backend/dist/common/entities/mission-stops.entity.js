var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Mission } from './missions.entity.js';
import { Plant } from './plants.entity.js';
let MissionStop = class MissionStop {
    id;
    mission;
    plant;
    arrived_at;
    left_at;
    temp_c;
    soil_pct;
    pest_detected;
    pump_ran;
    complete;
    status;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], MissionStop.prototype, "id", void 0);
__decorate([
    ManyToOne(() => Mission),
    JoinColumn({ name: 'mission_id' }),
    __metadata("design:type", Mission)
], MissionStop.prototype, "mission", void 0);
__decorate([
    ManyToOne(() => Plant),
    JoinColumn({ name: 'plant_id' }),
    __metadata("design:type", Plant)
], MissionStop.prototype, "plant", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], MissionStop.prototype, "arrived_at", void 0);
__decorate([
    Column({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], MissionStop.prototype, "left_at", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], MissionStop.prototype, "temp_c", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], MissionStop.prototype, "soil_pct", void 0);
__decorate([
    Column({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], MissionStop.prototype, "pest_detected", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], MissionStop.prototype, "pump_ran", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], MissionStop.prototype, "complete", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], MissionStop.prototype, "status", void 0);
MissionStop = __decorate([
    Entity('mission_stops')
], MissionStop);
export { MissionStop };
//# sourceMappingURL=mission-stops.entity.js.map