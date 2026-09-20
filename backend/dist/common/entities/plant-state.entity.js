var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, Column, PrimaryColumn, OneToOne, JoinColumn } from 'typeorm';
import { Plant } from './plants.entity.js';
let PlantState = class PlantState {
    plant_id;
    plant;
    temp_c;
    air_humidity_pct;
    soil_pct;
    soil_low;
    last_reading_at;
    pest_detected;
    pest_label;
    pest_confidence;
    pest_checked_at;
    incomplete;
    status;
    reasons_json;
};
__decorate([
    PrimaryColumn(),
    __metadata("design:type", Number)
], PlantState.prototype, "plant_id", void 0);
__decorate([
    OneToOne(() => Plant),
    JoinColumn({ name: 'plant_id' }),
    __metadata("design:type", Plant)
], PlantState.prototype, "plant", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "temp_c", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "air_humidity_pct", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "soil_pct", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], PlantState.prototype, "soil_low", void 0);
__decorate([
    Column({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "last_reading_at", void 0);
__decorate([
    Column({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "pest_detected", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "pest_label", void 0);
__decorate([
    Column({ type: 'real', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "pest_confidence", void 0);
__decorate([
    Column({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PlantState.prototype, "pest_checked_at", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], PlantState.prototype, "incomplete", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], PlantState.prototype, "status", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], PlantState.prototype, "reasons_json", void 0);
PlantState = __decorate([
    Entity('plant_state')
], PlantState);
export { PlantState };
//# sourceMappingURL=plant-state.entity.js.map