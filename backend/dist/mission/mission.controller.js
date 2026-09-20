var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Controller, Get, Post } from '@nestjs/common';
import { MissionService } from './mission.service.js';
let MissionController = class MissionController {
    missionService;
    constructor(missionService) {
        this.missionService = missionService;
    }
    async getActiveMission() {
        return this.missionService.getActiveMission();
    }
    async start() {
        return this.missionService.startMission();
    }
    async pause() {
        return this.missionService.pauseMission();
    }
    async resume() {
        return this.missionService.resumeMission();
    }
    async returnHome() {
        return this.missionService.returnHome();
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MissionController.prototype, "getActiveMission", null);
__decorate([
    Post('start'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MissionController.prototype, "start", null);
__decorate([
    Post('pause'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MissionController.prototype, "pause", null);
__decorate([
    Post('resume'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MissionController.prototype, "resume", null);
__decorate([
    Post('return-home'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MissionController.prototype, "returnHome", null);
MissionController = __decorate([
    Controller('api/mission'),
    __metadata("design:paramtypes", [MissionService])
], MissionController);
export { MissionController };
//# sourceMappingURL=mission.controller.js.map