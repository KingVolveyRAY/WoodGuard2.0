var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';
let Reading = class Reading {
    id;
    plant;
    device_id;
    mission;
    nav_state;
    station_index;
    moving;
    soil_valid;
    temp_c;
    air_humidity_pct;
    soil_raw;
    soil_pct;
    pump_on;
    buzzer_on;
    obstacle_cm;
    rssi;
    created_at;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], Reading.prototype, "id", void 0);
__decorate([
    ManyToOne(() => Plant, { nullable: true }),
    JoinColumn({ name: 'plant_id' }),
    __metadata("design:type", Object)
], Reading.prototype, "plant", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Reading.prototype, "device_id", void 0);
__decorate([
    ManyToOne(() => Mission, { nullable: true }),
    JoinColumn({ name: 'mission_id' }),
    __metadata("design:type", Object)
], Reading.prototype, "mission", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Reading.prototype, "nav_state", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "station_index", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "moving", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "soil_valid", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], Reading.prototype, "temp_c", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], Reading.prototype, "air_humidity_pct", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "soil_raw", void 0);
__decorate([
    Column({ type: 'real' }),
    __metadata("design:type", Number)
], Reading.prototype, "soil_pct", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "pump_on", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Reading.prototype, "buzzer_on", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], Reading.prototype, "obstacle_cm", void 0);
__decorate([
    Column({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Reading.prototype, "rssi", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], Reading.prototype, "created_at", void 0);
Reading = __decorate([
    Entity('readings'),
    Index(['plant', 'created_at'])
], Reading);
export { Reading };
//# sourceMappingURL=readings.entity.js.map