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
let Notification = class Notification {
    id;
    type;
    plant;
    channel;
    message;
    status;
    error;
    created_at;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], Notification.prototype, "id", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Notification.prototype, "type", void 0);
__decorate([
    ManyToOne(() => Plant, { nullable: true }),
    JoinColumn({ name: 'plant_id' }),
    __metadata("design:type", Object)
], Notification.prototype, "plant", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Notification.prototype, "channel", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Notification.prototype, "message", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Notification.prototype, "status", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Notification.prototype, "error", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], Notification.prototype, "created_at", void 0);
Notification = __decorate([
    Entity('notifications')
], Notification);
export { Notification };
//# sourceMappingURL=notifications.entity.js.map