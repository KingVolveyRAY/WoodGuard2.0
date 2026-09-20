var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
let Mission = class Mission {
    id;
    state;
    trigger;
    route_json;
    stations_total;
    stations_done;
    started_at;
    ended_at;
    result_note;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], Mission.prototype, "id", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Mission.prototype, "state", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Mission.prototype, "trigger", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Mission.prototype, "route_json", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], Mission.prototype, "stations_total", void 0);
__decorate([
    Column({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], Mission.prototype, "stations_done", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], Mission.prototype, "started_at", void 0);
__decorate([
    Column({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], Mission.prototype, "ended_at", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Mission.prototype, "result_note", void 0);
Mission = __decorate([
    Entity('missions')
], Mission);
export { Mission };
//# sourceMappingURL=missions.entity.js.map