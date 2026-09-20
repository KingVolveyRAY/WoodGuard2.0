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
import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';
let Detection = class Detection {
    id;
    plant;
    mission;
    detected;
    label;
    confidence;
    boxes_json;
    image_path;
    source;
    created_at;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], Detection.prototype, "id", void 0);
__decorate([
    ManyToOne(() => Plant, { nullable: true }),
    JoinColumn({ name: 'plant_id' }),
    __metadata("design:type", Object)
], Detection.prototype, "plant", void 0);
__decorate([
    ManyToOne(() => Mission, { nullable: true }),
    JoinColumn({ name: 'mission_id' }),
    __metadata("design:type", Object)
], Detection.prototype, "mission", void 0);
__decorate([
    Column({ type: 'int' }),
    __metadata("design:type", Number)
], Detection.prototype, "detected", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Detection.prototype, "label", void 0);
__decorate([
    Column({ type: 'real' }),
    __metadata("design:type", Number)
], Detection.prototype, "confidence", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Detection.prototype, "boxes_json", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Detection.prototype, "image_path", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Detection.prototype, "source", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], Detection.prototype, "created_at", void 0);
Detection = __decorate([
    Entity('detections')
], Detection);
export { Detection };
//# sourceMappingURL=detections.entity.js.map